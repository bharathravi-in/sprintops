import type { NextFunction, Request, Response } from 'express';
import type { ApiError } from '@sprintops/shared';
import { AppError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

/** Terminal error middleware — maps AppError to its status/code, else 500. */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    const body: ApiError = {
      error: { code: err.code, message: err.message, details: err.details },
    };
    res.status(err.statusCode).json(body);
    return;
  }

  logger.error({ err }, 'Unhandled error');
  const body: ApiError = {
    error: { code: 'internal_error', message: 'Something went wrong' },
  };
  res.status(500).json(body);
}

/** 404 for unmatched routes. */
export function notFoundHandler(_req: Request, res: Response): void {
  const body: ApiError = { error: { code: 'not_found', message: 'Route not found' } };
  res.status(404).json(body);
}
