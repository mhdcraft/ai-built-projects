import type { RequestHandler } from 'express';
import type { z } from 'zod';

interface ValidateSchemas {
  body?: z.ZodType;
  query?: z.ZodType;
  params?: z.ZodType;
}

/**
 * Parses `body`, `query` and `params` with shared schemas and puts the parsed values back on `req`,
 * so handlers only ever see validated, normalised data. A ZodError goes to the error handler.
 */
export function validate(schemas: ValidateSchemas): RequestHandler {
  return (req, _res, next) => {
    if (schemas.params) setOnRequest(req, 'params', schemas.params.parse(req.params));
    if (schemas.query) setOnRequest(req, 'query', schemas.query.parse(req.query));
    if (schemas.body) req.body = schemas.body.parse(req.body);
    next();
  };
}

// Express 5 exposes `req.query` as a getter, so it is redefined rather than assigned.
function setOnRequest(req: object, key: 'params' | 'query', value: unknown) {
  Object.defineProperty(req, key, { value, writable: true, enumerable: true, configurable: true });
}
