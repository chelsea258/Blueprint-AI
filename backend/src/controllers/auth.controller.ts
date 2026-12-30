import type { Request, Response } from 'express';
import { config } from '../lib/config.js';
import {
  changePassword,
  disableTwoFactor,
  getSafeUserById,
  listUserSessions,
  loginUser,
  logoutEverywhere,
  logoutSession,
  refreshAccessToken,
  regenerateBackupCodes,
  registerUser,
  requestPasswordReset,
  resendVerificationEmail,
  resetPassword,
  revokeUserSession,
  setupTwoFactor,
  updateProfile,
  verifyAndEnableTwoFactor,
  verifyEmail,
  verifyTwoFactorLogin,
} from '../services/auth.service.js';
import { UnauthorizedError } from '../lib/errors.js';

function getMeta(req: Request) {
  return {
    ipAddress: req.ip || req.socket.remoteAddress || undefined,
    userAgent: req.headers['user-agent'],
  };
}

function setRefreshCookie(res: Response, token: string, rememberMe = true) {
  res.cookie('bp_refresh_token', token, {
    httpOnly: true,
    secure: config.COOKIE_SECURE,
    sameSite: 'lax',
    path: '/api/v1/auth',
    maxAge: (rememberMe ? 30 : 7) * 86_400_000,
  });
}

export async function registerHandler(req: Request, res: Response) {
  const result = await registerUser(req.body, getMeta(req));
  setRefreshCookie(res, result.refreshToken, true);
  res.status(201).json({
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
    user: result.user,
    verificationTokenDev: result.verificationTokenDev,
  });
}

export async function loginHandler(req: Request, res: Response) {
  const result = await loginUser(req.body, getMeta(req));
  if (result.requiresTwoFactor) {
    res.json(result);
    return;
  }
  setRefreshCookie(res, result.refreshToken, req.body.rememberMe);
  res.json({
    requiresTwoFactor: false,
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
    user: result.user,
  });
}

export async function verifyTwoFactorLoginHandler(req: Request, res: Response) {
  const result = await verifyTwoFactorLogin(req.body, getMeta(req));
  setRefreshCookie(res, result.refreshToken, true);
  res.json({
    accessToken: result.accessToken,
    refreshToken: result.refreshToken,
    user: result.user,
    method: result.method,
  });
}

export async function refreshHandler(req: Request, res: Response) {
  const raw = req.body?.refreshToken || req.cookies?.bp_refresh_token;
  if (!raw) throw new UnauthorizedError('Missing refresh token');
  const result = await refreshAccessToken(raw, getMeta(req));
  setRefreshCookie(res, result.refreshToken, true);
  res.json(result);
}

export async function logoutHandler(req: Request, res: Response) {
  if (req.auth) {
    logoutSession(req.auth.userId, req.auth.sessionId);
  }
  res.clearCookie('bp_refresh_token', { path: '/api/v1/auth' });
  res.json({ message: 'Signed out successfully' });
}

export async function logoutEverywhereHandler(req: Request, res: Response) {
  const result = logoutEverywhere(req.auth!.userId);
  res.clearCookie('bp_refresh_token', { path: '/api/v1/auth' });
  res.json({ message: 'All active sessions revoked', ...result });
}

export async function meHandler(req: Request, res: Response) {
  res.json({ user: getSafeUserById(req.auth!.userId) });
}

export async function updateProfileHandler(req: Request, res: Response) {
  const user = updateProfile(req.auth!.userId, req.body);
  res.json({ user });
}

export async function changePasswordHandler(req: Request, res: Response) {
  const result = await changePassword(req.auth!.userId, req.body.currentPassword, req.body.newPassword);
  res.json(result);
}

export async function forgotPasswordHandler(req: Request, res: Response) {
  const result = await requestPasswordReset(req.body.email);
  res.json(result);
}

export async function resetPasswordHandler(req: Request, res: Response) {
  const result = await resetPassword(req.body.token, req.body.newPassword);
  res.json(result);
}

export async function verifyEmailHandler(req: Request, res: Response) {
  const result = await verifyEmail(req.body.token);
  res.json(result);
}

export async function resendVerificationHandler(req: Request, res: Response) {
  const result = await resendVerificationEmail(req.auth!.userId);
  res.json(result);
}

export async function setup2FAHandler(req: Request, res: Response) {
  const result = await setupTwoFactor(req.auth!.userId);
  res.json(result);
}

export async function verifySetup2FAHandler(req: Request, res: Response) {
  const result = await verifyAndEnableTwoFactor(req.auth!.userId, req.body.code, getMeta(req));
  res.json(result);
}

export async function regenerateBackupCodesHandler(req: Request, res: Response) {
  const result = await regenerateBackupCodes(req.auth!.userId, req.body.code, getMeta(req));
  res.json(result);
}

export async function disable2FAHandler(req: Request, res: Response) {
  const result = await disableTwoFactor(req.auth!.userId, req.body.password, req.body.code, getMeta(req));
  res.json(result);
}

export async function listSessionsHandler(req: Request, res: Response) {
  const sessions = listUserSessions(req.auth!.userId, req.auth!.sessionId);
  res.json({ sessions });
}

export async function revokeSessionHandler(req: Request, res: Response) {
  revokeUserSession(req.auth!.userId, String(req.params.sessionId));
  res.json({ message: 'Session revoked' });
}
