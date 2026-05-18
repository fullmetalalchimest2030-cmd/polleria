import { Request, Response, NextFunction } from 'express';
import { NotFoundError, ValidationError, ConflictError } from '../../domain/errors/DomainError';

/**
 * Global Express error handler middleware.
 */
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ValidationError) {
    res.status(400).json({ success: false, message: err.message });
    return;
  }

  if (err instanceof NotFoundError) {
    res.status(404).json({ success: false, message: err.message });
    return;
  }

  if (err instanceof ConflictError) {
    res.status(409).json({ success: false, message: err.message });
    return;
  }

  console.error('[Unhandled Error]', err);
  res.status(500).json({ success: false, message: 'Internal server error' });
}
