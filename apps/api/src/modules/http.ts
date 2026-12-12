import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { randomUUID } from 'node:crypto';
import { models } from '../database/models';
declare global {
  namespace Express {
    interface Request {
      user: any;
      sessionId: string;
      requestId: string;
    }
  }
}
export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: unknown,
  ) {
    super(message);
  }
}
export const fail = (status: number, code: string, message: string): never => {
  throw new AppError(status, code, message);
};
export function requestContext(req: Request, res: Response, next: NextFunction) {
  req.requestId = randomUUID();
  res.setHeader('X-Request-ID', req.requestId);
  res.setHeader('Cache-Control', 'no-store');
  next();
}
export async function audit(
  userId: string | null,
  action: string,
  resource?: string,
  requestId?: string,
) {
  await models.logs.create({
    utilizador_id: userId,
    accao: action,
    recurso_id: resource,
    request_id: requestId,
  });
}
export function errorHandler(err: any, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    res.status(422).json({
      error: {
        code: 'VALIDATION',
        message: 'Verifique os campos indicados.',
        fieldErrors: err.flatten().fieldErrors,
        requestId: req.requestId,
      },
    });
    return;
  }
  if (err.name === 'SequelizeUniqueConstraintError') {
    res.status(409).json({
      error: { code: 'CONFLICT', message: 'Este registo já existe.', requestId: req.requestId },
    });
    return;
  }
  if (!(err instanceof AppError))
    console.error(
      JSON.stringify({
        requestId: req.requestId,
        error: err.name ?? 'Error',
        code: err.original?.code ?? 'INTERNAL',
      }),
    );
  res.status(err.status ?? 500).json({
    error: {
      code: err.code ?? 'INTERNAL',
      message: err instanceof AppError ? err.message : 'Ocorreu um erro. Tente novamente.',
      fieldErrors: err.fields,
      requestId: req.requestId,
    },
  });
}
export const payload = (res: Response, data: unknown, status = 200, meta?: unknown) =>
  res.status(status).json({ data, ...(meta ? { meta } : {}) });
export function paginate<T>(items: T[], page = 1, size = 10) {
  page = Math.max(1, Math.trunc(page) || 1);
  size = Math.min(50, Math.max(1, Math.trunc(size) || 10));
  return {
    data: items.slice((page - 1) * size, page * size),
    meta: { page, pageSize: size, total: items.length },
  };
}
