import { Router } from 'express';
import {
  changePasswordHandler,
  disable2FAHandler,
  forgotPasswordHandler,
  listSessionsHandler,
  loginHandler,
  logoutEverywhereHandler,
  logoutHandler,
  meHandler,
  refreshHandler,
  regenerateBackupCodesHandler,
  registerHandler,
  resendVerificationHandler,
  resetPasswordHandler,
  revokeSessionHandler,
  setup2FAHandler,
  updateProfileHandler,
  verifyEmailHandler,
  verifySetup2FAHandler,
  verifyTwoFactorLoginHandler,
} from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import {
  changePasswordSchema,
  disableTwoFactorSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  twoFactorCodeSchema,
  updateProfileSchema,
  verify2FALoginSchema,
  verifyEmailSchema,
} from '../models/validation.js';

export const authRouter = Router();

authRouter.post('/register', authLimiter, validateBody(registerSchema), registerHandler);
authRouter.post('/login', authLimiter, validateBody(loginSchema), loginHandler);
authRouter.post('/2fa/verify-login', authLimiter, validateBody(verify2FALoginSchema), verifyTwoFactorLoginHandler);
authRouter.post('/refresh', authLimiter, refreshHandler);
authRouter.post('/forgot-password', authLimiter, validateBody(forgotPasswordSchema), forgotPasswordHandler);
authRouter.post('/reset-password', authLimiter, validateBody(resetPasswordSchema), resetPasswordHandler);
authRouter.post('/verify-email', validateBody(verifyEmailSchema), verifyEmailHandler);

authRouter.post('/logout', requireAuth, logoutHandler);
authRouter.post('/logout-everywhere', requireAuth, logoutEverywhereHandler);
authRouter.get('/me', requireAuth, meHandler);
authRouter.patch('/profile', requireAuth, validateBody(updateProfileSchema), updateProfileHandler);
authRouter.post('/change-password', requireAuth, validateBody(changePasswordSchema), changePasswordHandler);
authRouter.post('/resend-verification', requireAuth, resendVerificationHandler);

authRouter.post('/2fa/setup', requireAuth, setup2FAHandler);
authRouter.post('/2fa/verify-setup', requireAuth, validateBody(twoFactorCodeSchema), verifySetup2FAHandler);
authRouter.post('/2fa/backup-codes', requireAuth, validateBody(twoFactorCodeSchema), regenerateBackupCodesHandler);
authRouter.post('/2fa/disable', requireAuth, validateBody(disableTwoFactorSchema), disable2FAHandler);

authRouter.get('/sessions', requireAuth, listSessionsHandler);
authRouter.delete('/sessions/:sessionId', requireAuth, revokeSessionHandler);
