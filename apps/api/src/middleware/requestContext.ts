import type { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'node:crypto';
import { logger } from '../lib/logger.js';

export interface RequestContext {
  requestId: string;
  startTime: number;
}

declare global {
  namespace Express {
    interface Request {
      context: RequestContext;
    }
  }
}

export function requestContextMiddleware(req: Request, _res: Response, next: NextFunction) {
  req.context = {
    requestId: (req.headers['x-request-id'] as string) || randomUUID(),
    startTime: Date.now(),
  };
  next();
}