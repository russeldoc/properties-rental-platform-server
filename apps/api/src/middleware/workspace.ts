import type { Request, Response, NextFunction } from 'express';

export interface WorkspaceContext {
  orgId: string;
  role: string;
}

declare global {
  namespace Express {
    interface Request {
      workspace?: WorkspaceContext;
    }
  }
}

/**
 * Reads X-Org-Id header and verifies the user is a member.
 * In a real implementation, this would query the member collection.
 * For now, we trust the header (we'll add verification when we build the member model).
 */
export function workspaceMiddleware(req: Request, res: Response, next: NextFunction) {
  const orgId = req.headers['x-org-id'];
  if (typeof orgId !== 'string' || !orgId) {
    return res.status(400).json({
      error: { code: 'MISSING_WORKSPACE', message: 'X-Org-Id header is required' },
    });
  }

  // TODO: Verify membership and load role from member collection
  // For now, we'll default to 'admin' for testing
  req.workspace = {
    orgId,
    role: 'admin',
  };
  next();
}