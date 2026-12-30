import jwt, { type SignOptions } from 'jsonwebtoken';
import { config } from './config.js';
import type { Role } from '../models/types.js';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: Role;
  sessionId: string;
  type: 'access';
}

export interface RefreshTokenPayload {
  sub: string;
  sessionId: string;
  jti: string;
  rememberMe: boolean;
  type: 'refresh';
}

export interface TwoFactorChallengePayload {
  sub: string;
  email: string;
  rememberMe: boolean;
  type: '2fa_challenge';
}

export function signAccessToken(payload: Omit<AccessTokenPayload, 'type'>): string {
  return jwt.sign({ ...payload, type: 'access' }, config.JWT_ACCESS_SECRET, {
    expiresIn: config.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, config.JWT_ACCESS_SECRET) as AccessTokenPayload;
  if (decoded.type !== 'access') {
    throw new Error('Invalid token type');
  }
  return decoded;
}

export function signRefreshToken(payload: Omit<RefreshTokenPayload, 'type'>): string {
  const expiresIn = payload.rememberMe
    ? config.JWT_REFRESH_REMEMBER_EXPIRES_IN
    : config.JWT_REFRESH_EXPIRES_IN;
  return jwt.sign({ ...payload, type: 'refresh' }, config.JWT_REFRESH_SECRET, {
    expiresIn: expiresIn as SignOptions['expiresIn'],
  });
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  const decoded = jwt.verify(token, config.JWT_REFRESH_SECRET) as RefreshTokenPayload;
  if (decoded.type !== 'refresh') {
    throw new Error('Invalid token type');
  }
  return decoded;
}

export function signTwoFactorChallengeToken(payload: Omit<TwoFactorChallengePayload, 'type'>): string {
  return jwt.sign({ ...payload, type: '2fa_challenge' }, config.JWT_ACCESS_SECRET, {
    expiresIn: '5m',
  });
}

export function verifyTwoFactorChallengeToken(token: string): TwoFactorChallengePayload {
  const decoded = jwt.verify(token, config.JWT_ACCESS_SECRET) as TwoFactorChallengePayload;
  if (decoded.type !== '2fa_challenge') {
    throw new Error('Invalid token type');
  }
  return decoded;
}
