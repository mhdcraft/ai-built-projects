import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express, { type Express, type Router } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { z } from 'zod';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { apiRouter } from './routes/index.js';

// Default Zod messages (for issues a shared schema has no custom text for) in Persian.
z.config(z.locales.fa());

export const UPLOADS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../uploads');

export interface CreateAppOptions {
  /** Extra routers mounted under /api before the 404 handler. Tests only; features register in routes/index.ts. */
  routers?: Router[];
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet());
  if (env.NODE_ENV !== 'test') {
    // One short line per request; full headers would also log the auth cookies.
    app.use(
      pinoHttp({
        logger,
        serializers: {
          req: (req: { method: string; url: string }) => ({ method: req.method, url: req.url }),
          res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
        },
      }),
    );
  }
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.use('/uploads', express.static(UPLOADS_DIR, { fallthrough: false, maxAge: '7d' }));

  app.use('/api', apiRouter);
  // Test-only routers (e.g. a route that throws) mounted after the real ones.
  for (const router of options.routers ?? []) app.use('/api', router);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
