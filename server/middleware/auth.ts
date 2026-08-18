import { Request, Response, NextFunction } from 'express';
import { db, UserProfile, Session, UserId } from '../db.js';

export interface AuthenticatedRequest extends Request {
  user?: UserProfile;
  session?: Session;
  userId?: UserId;
}

export function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;

  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const validation = db.validateSession(token);
  if (!validation.valid || !validation.user || !validation.session) {
    res.status(401).json({ error: 'Session invalid or expired' });
    return;
  }

  req.user = validation.user;
  req.session = validation.session;
  req.userId = validation.user.id;
  next();
}

export function beeOnlyMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (req.user?.role !== 'owner' || req.userId !== 'bee') {
    res.status(403).json({ error: 'Access restricted to Bee (Owner)' });
    return;
  }
  next();
}
