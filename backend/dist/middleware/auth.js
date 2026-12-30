import { ForbiddenError, UnauthorizedError } from '../lib/errors.js';
import { verifyAccessToken } from '../lib/tokens.js';
import { db } from '../lib/dataStore.js';
export function requireAuth(req, _res, next) {
    const header = req.headers.authorization;
    let token = '';
    if (header && header.startsWith('Bearer ')) {
        token = header.slice(7).trim();
    }
    else if (typeof req.query.token === 'string' && req.query.token) {
        token = req.query.token;
    }
    if (!token) {
        return next(new UnauthorizedError('Missing bearer access token'));
    }
    try {
        const payload = verifyAccessToken(token);
        const user = db.data.users.find((u) => u.id === payload.sub);
        if (!user) {
            return next(new UnauthorizedError('User account no longer exists'));
        }
        const session = db.data.sessions.find((s) => s.id === payload.sessionId);
        if (!session || session.isRevoked) {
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
    }
    catch {
        return next(new UnauthorizedError('Invalid or expired access token'));
    }
}
export function requireRole(...roles) {
    return (req, _res, next) => {
        if (!req.auth)
            return next(new UnauthorizedError());
        if (!roles.includes(req.auth.role)) {
            return next(new ForbiddenError('You do not have permission to perform this action'));
        }
        return next();
    };
}
//# sourceMappingURL=auth.js.map