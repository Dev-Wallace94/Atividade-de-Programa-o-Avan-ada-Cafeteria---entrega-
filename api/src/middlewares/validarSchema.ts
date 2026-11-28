import type { RequestHandler } from 'express';
import type { ZodTypeAny } from 'zod';

export function validarBody(schema: ZodTypeAny): RequestHandler {
  return (req, _res, next) => {
    req.body = schema.parse(req.body);
    next();
  };
}
