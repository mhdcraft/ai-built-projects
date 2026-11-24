import { errorResponse } from '@inv/shared';
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createApp } from './app.js';
import { AppError } from './errors/app-error.js';
import { withTransaction } from './lib/db.js';
import { validate } from './middleware/validate.js';

function appWith(configure: (router: express.Router) => void) {
  const router = express.Router();
  configure(router);
  return createApp({ routers: [router] });
}

describe('GET /api/health', () => {
  it('returns { ok: true }', async () => {
    const res = await request(createApp()).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});

describe('error handler', () => {
  it('turns a Zod error into VALIDATION_ERROR with Persian field messages', async () => {
    const app = appWith((r) =>
      r.post(
        '/things',
        validate({ body: z.object({ title: z.string().min(2, 'حداقل ۲ نویسه'), count: z.number() }) }),
        (req, res) => {
          res.json(req.body);
        },
      ),
    );
    const res = await request(app).post('/api/things').send({ title: 'a', count: 'x' });

    expect(res.status).toBe(400);
    const body = errorResponse.parse(res.body);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.fields?.title).toBe('حداقل ۲ نویسه');
    // A default Zod message (no custom text in the schema) is in Persian too.
    expect(body.error.fields?.count).toMatch(/[؀-ۿ]/);
  });

  it('puts parsed values back on req.query', async () => {
    const app = appWith((r) =>
      r.get('/things', validate({ query: z.object({ page: z.coerce.number() }) }), (req, res) => {
        res.json({ page: req.query.page });
      }),
    );
    const res = await request(app).get('/api/things?page=3');
    expect(res.body).toEqual({ page: 3 });
  });

  it('uses the status and Persian message of an AppError', async () => {
    const app = appWith((r) =>
      r.get('/boom', () => {
        throw new AppError('INSUFFICIENT_STOCK');
      }),
    );
    const res = await request(app).get('/api/boom');
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: { code: 'INSUFFICIENT_STOCK', message: 'موجودی کافی نیست' } });
  });

  it('turns an unknown error into a 500 without details', async () => {
    const app = appWith((r) =>
      r.get('/boom', async () => {
        throw new Error('secret connection string mongodb://user:pass@host');
      }),
    );
    const res = await request(app).get('/api/boom');
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(res.body)).not.toContain('secret');
  });

  it('turns a duplicate-key error into the matching DUPLICATE_* code', async () => {
    const app = appWith((r) =>
      r.get('/dup', () => {
        throw Object.assign(new Error('E11000'), { code: 11000, keyPattern: { sku: 1 } });
      }),
    );
    const res = await request(app).get('/api/dup');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_SKU');
    expect(res.body.error.fields).toHaveProperty('sku');
  });

  it('answers unknown routes with NOT_FOUND', async () => {
    const res = await request(createApp()).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('answers malformed JSON with VALIDATION_ERROR', async () => {
    const res = await request(createApp())
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"broken"');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('withTransaction', () => {
  it('commits on success and returns the result', async () => {
    const mongoose = (await import('mongoose')).default;
    const things = mongoose.connection.collection('things');
    const result = await withTransaction(async (session) => {
      await things.insertOne({ n: 1 }, { session });
      return 'done';
    });
    expect(result).toBe('done');
    expect(await things.countDocuments()).toBe(1);
  });

  it('rolls back when the callback throws', async () => {
    const mongoose = (await import('mongoose')).default;
    const things = mongoose.connection.collection('things');
    await things.insertOne({ n: 0 });
    await expect(
      withTransaction(async (session) => {
        await things.insertOne({ n: 1 }, { session });
        throw new AppError('INSUFFICIENT_STOCK');
      }),
    ).rejects.toBeInstanceOf(AppError);
    expect(await things.countDocuments()).toBe(1);
  });
});
