import jwt from 'jsonwebtoken';
import { config } from './config.js';
export function signAccessToken(payload) {
    return jwt.sign({ ...payload, type: 'access' }, config.JWT_ACCESS_SECRET, {
        expiresIn: config.JWT_ACCESS_EXPIRES_IN,
    });
}
export function verifyAccessToken(token) {
    const decoded = jwt.verify(token, config.JWT_ACCESS_SECRET);
    if (decoded.type !== 'access') {
        throw new Error('Invalid token type');
    }
    return decoded;
}
export function signRefreshToken(payload) {
    const expiresIn = payload.rememberMe
        ? config.JWT_REFRESH_REMEMBER_EXPIRES_IN
        : config.JWT_REFRESH_EXPIRES_IN;
    return jwt.sign({ ...payload, type: 'refresh' }, config.JWT_REFRESH_SECRET, {
        expiresIn: expiresIn,
    });
}
export function verifyRefreshToken(token) {
    const decoded = jwt.verify(token, config.JWT_REFRESH_SECRET);
    if (decoded.type !== 'refresh') {
        throw new Error('Invalid token type');
    }
    return decoded;
}
export function signTwoFactorChallengeToken(payload) {
    return jwt.sign({ ...payload, type: '2fa_challenge' }, config.JWT_ACCESS_SECRET, {
        expiresIn: '5m',
    });
}
export function verifyTwoFactorChallengeToken(token) {
    const decoded = jwt.verify(token, config.JWT_ACCESS_SECRET);
    if (decoded.type !== '2fa_challenge') {
        throw new Error('Invalid token type');
    }
    return decoded;
}
//# sourceMappingURL=tokens.js.map