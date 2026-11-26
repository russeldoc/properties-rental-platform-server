import type { Request, Response, NextFunction } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import { getAuth } from '../auth/auth.js';

export interface SessionInfo {
  userId: string;
  userEmail: string;
}

declare global {
  namespace Express {
    interface Request {
      session?: SessionInfo;
    }
  }
}

export function sessionMiddleware(req: Request, res: Response, next: NextFunction) {
  const auth = getAuth();
  
  auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  }).then((session) => {
    if (!session?.user) {
      return res.status(401).json({
        error: { code: 'UNAUTHORIZED', message: 'Not signed in' },
      });
    }

    req.session = {
      userId: session.user.id,
      userEmail: session.user.email,
    };
    next();
  }).catch((err) => {
    res.status(500).json({
      error: { code: 'SESSION_ERROR', message: 'Failed to verify session' },
    });
  });
}