import { Request, Response } from 'express';

/**
 * Base controller with helper methods for HTTP responses.
 */
export abstract class BaseController {
  protected ok<T>(res: Response, data?: T): Response {
    return res.status(200).json({ success: true, data });
  }

  protected created<T>(res: Response, data?: T): Response {
    return res.status(201).json({ success: true, data });
  }

  protected noContent(res: Response): Response {
    return res.status(204).send();
  }

  protected badRequest(res: Response, message: string): Response {
    return res.status(400).json({ success: false, message });
  }

  protected unauthorized(res: Response, message = 'Unauthorized'): Response {
    return res.status(401).json({ success: false, message });
  }

  protected forbidden(res: Response, message = 'Forbidden'): Response {
    return res.status(403).json({ success: false, message });
  }

  protected notFound(res: Response, message: string): Response {
    return res.status(404).json({ success: false, message });
  }

  protected conflict(res: Response, message: string): Response {
    return res.status(409).json({ success: false, message });
  }

  protected serverError(res: Response, error?: unknown): Response {
    console.error(error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }

  abstract execute(req: Request, res: Response): Promise<void>;
}
