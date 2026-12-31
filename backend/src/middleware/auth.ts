import type { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../lib/errors.js';
import { verifyAccessToken } from '../lib/tokens.js';
import { db } from '../lib/dataStore.js';
import type { Role } from '../models/types.js';

export interface AuthContext {
  userId: string;
  email: string;
  role: Role;
  sessionId: string;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  let token = '';
  if (header && header.startsWith('Bearer ')) {
    token = header.slice(7).trim();
  } else if (typeof req.query.token === 'string' && req.query.token) {
    token = req.query.token;
  }

  if (!token) {
    return next(new UnauthorizedError('Missing bearer access token'));
  }

  try {
    const payload = verifyAccessToken(token);
    const user = db.data.users.find((u) => u.id === payload.sub);
    if (!user || user.accountStatus) {
      return next(new UnauthorizedError('User account no longer exists'));
    }
    const session = db.data.sessions.find((s) => s.id === payload.sessionId);
    if (!session || session.userId !== user.id || session.isRevoked || Date.parse(session.expiresAt) <= Date.now()) {
      return next(new UnauthorizedError('Session has been revoked or expired'));
    }
    session.lastSeenAt = new Date().toISOString();
    req.auth = {
      userId: user.id,
      email: user.email,
      role: user.role,
      sessionId: session.id,
    };
    return next();
  } catch {
    return next(new UnauthorizedError('Invalid or expired access token'));
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) return next(new UnauthorizedError());
    if (!roles.includes(req.auth.role)) {
      return next(new ForbiddenError('You do not have permission to perform this action'));
    }
    return next();
  };
}
