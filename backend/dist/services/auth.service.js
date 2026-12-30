import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { db, toSafeUser } from '../lib/dataStore.js';
import { buildOtpAuthUri, decryptSecret, encryptSecret, generateBackupCodes, generateQrCodeDataUrl, generateRandomToken, generateTotpSecret, sha256, verifyTotpCode, } from '../lib/crypto.js';
import { BadRequestError, ConflictError, NotFoundError, UnauthorizedError, } from '../lib/errors.js';
import { signAccessToken, signRefreshToken, signTwoFactorChallengeToken, verifyRefreshToken, verifyTwoFactorChallengeToken, } from '../lib/tokens.js';
import { sendEmail } from '../lib/email.js';
import { config } from '../lib/config.js';
import { createNotification, logAudit } from './activity.service.js';
function parseDeviceName(ua) {
    if (!ua)
        return 'Unknown Device';
    if (ua.includes('Edg'))
        return 'Edge Browser';
    if (ua.includes('Chrome'))
        return 'Chrome Browser';
    if (ua.includes('Firefox'))
        return 'Firefox Browser';
    if (ua.includes('Safari'))
        return 'Safari Browser';
    if (ua.includes('curl') || ua.includes('supertest'))
        return 'API Client';
    return ua.slice(0, 40);
}
async function issueSessionAndTokens(user, rememberMe, meta) {
    const now = new Date();
    const refreshDays = rememberMe ? 30 : 7;
    const expiresAt = new Date(now.getTime() + refreshDays * 86_400_000).toISOString();
    const session = {
        id: uuidv4(),
        userId: user.id,
        userAgent: meta.userAgent || null,
        ipAddress: meta.ipAddress || null,
        deviceName: parseDeviceName(meta.userAgent),
        rememberMe,
        isRevoked: false,
        lastSeenAt: now.toISOString(),
        expiresAt,
        createdAt: now.toISOString(),
    };
    db.data.sessions.push(session);
    const jti = uuidv4();
    const refreshToken = signRefreshToken({
        sub: user.id,
        sessionId: session.id,
        jti,
        rememberMe,
    });
    db.data.refreshTokens.push({
        id: jti,
        userId: user.id,
        sessionId: session.id,
        tokenHash: sha256(refreshToken),
        expiresAt,
        revokedAt: null,
        replacedBy: null,
        createdAt: now.toISOString(),
    });
    const accessToken = signAccessToken({
        sub: user.id,
        email: user.email,
        role: user.role,
        sessionId: session.id,
    });
    user.lastLoginAt = now.toISOString();
    user.updatedAt = now.toISOString();
    db.save();
    return { accessToken, refreshToken, session, user: toSafeUser(user) };
}
export async function registerUser(input, meta) {
    const existing = db.data.users.find((u) => u.email.toLowerCase() === input.email.toLowerCase());
    if (existing) {
        throw new ConflictError('An account with this email already exists');
    }
    const now = new Date().toISOString();
    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = {
        id: uuidv4(),
        name: input.name,
        email: input.email.toLowerCase(),
        passwordHash,
        role: 'USER',
        avatarUrl: null,
        jobTitle: input.jobTitle || 'Software Engineer',
        organization: input.organization || null,
        emailVerified: false,
        emailVerifiedAt: null,
        twoFactorEnabled: false,
        twoFactorSecretEnc: null,
        twoFactorPendingEnc: null,
        twoFactorBackupHashes: [],
        preferredProvider: config.DEFAULT_AI_PROVIDER,
        themePreference: 'light',
        exportPreferences: {
            defaultFormat: 'ZIP',
            includeDiagrams: true,
            includeAdrs: true,
            includeCostEstimate: true,
            includeReasoningTrace: true,
        },
        lastLoginAt: now,
        createdAt: now,
        updatedAt: now,
    };
    db.data.users.push(user);
    const verifyRaw = generateRandomToken(24);
    db.data.emailVerificationTokens.push({
        id: uuidv4(),
        userId: user.id,
        tokenHash: sha256(verifyRaw),
        expiresAt: new Date(Date.now() + 24 * 3600_000).toISOString(),
        usedAt: null,
        createdAt: now,
    });
    await sendEmail({
        to: user.email,
        subject: 'Verify your Blueprint AI account',
        text: `Welcome to Blueprint AI! Verify your email using token: ${verifyRaw} or visit ${config.PUBLIC_APP_URL}/verify-email?token=${verifyRaw}`,
    });
    const auth = await issueSessionAndTokens(user, true, meta);
    createNotification(user.id, 'info', 'Welcome to Blueprint AI', 'Enable Two-Factor Authentication (2FA) in Settings → Security to lock down your workspace.', '/settings?tab=security');
    logAudit(user.id, 'auth.register', 'success', meta.ipAddress, meta.userAgent, { email: user.email });
    return { ...auth, verificationTokenDev: config.NODE_ENV !== 'production' ? verifyRaw : undefined };
}
export async function loginUser(input, meta) {
    const user = db.data.users.find((u) => u.email.toLowerCase() === input.email.toLowerCase());
    if (!user) {
        logAudit(null, 'auth.login', 'failure', meta.ipAddress, meta.userAgent, { email: input.email, reason: 'not_found' });
        throw new UnauthorizedError('Invalid email or password');
    }
    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid) {
        logAudit(user.id, 'auth.login', 'failure', meta.ipAddress, meta.userAgent, { reason: 'bad_password' });
        throw new UnauthorizedError('Invalid email or password');
    }
    if (user.twoFactorEnabled && user.twoFactorSecretEnc) {
        const challengeToken = signTwoFactorChallengeToken({
            sub: user.id,
            email: user.email,
            rememberMe: input.rememberMe,
        });
        logAudit(user.id, 'auth.login_2fa_challenge', 'success', meta.ipAddress, meta.userAgent);
        return {
            requiresTwoFactor: true,
            challengeToken,
            userEmail: user.email,
        };
    }
    const auth = await issueSessionAndTokens(user, input.rememberMe, meta);
    logAudit(user.id, 'auth.login', 'success', meta.ipAddress, meta.userAgent, { rememberMe: input.rememberMe });
    return {
        requiresTwoFactor: false,
        ...auth,
    };
}
async function consumeTotpOrBackupCode(user, code) {
    if (!user.twoFactorSecretEnc)
        return null;
    const secret = decryptSecret(user.twoFactorSecretEnc);
    const cleaned = code.trim().toUpperCase();
    if (verifyTotpCode(secret, cleaned, 1)) {
        return 'totp';
    }
    // Try backup recovery codes (hashed with bcrypt)
    for (let i = 0; i < user.twoFactorBackupHashes.length; i++) {
        const hash = user.twoFactorBackupHashes[i];
        const match = await bcrypt.compare(cleaned, hash);
        if (match) {
            user.twoFactorBackupHashes.splice(i, 1);
            user.updatedAt = new Date().toISOString();
            db.save();
            return 'backup';
        }
    }
    return null;
}
export async function verifyTwoFactorLogin(input, meta) {
    let payload;
    try {
        payload = verifyTwoFactorChallengeToken(input.challengeToken);
    }
    catch {
        throw new UnauthorizedError('2FA challenge expired. Please sign in again.');
    }
    const user = db.data.users.find((u) => u.id === payload.sub);
    if (!user || !user.twoFactorEnabled) {
        throw new UnauthorizedError('Invalid 2FA verification request');
    }
    const method = await consumeTotpOrBackupCode(user, input.code);
    if (!method) {
        logAudit(user.id, 'auth.2fa_login_verify', 'failure', meta.ipAddress, meta.userAgent);
        throw new UnauthorizedError('Invalid authentication code or recovery code');
    }
    const auth = await issueSessionAndTokens(user, payload.rememberMe, meta);
    logAudit(user.id, 'auth.2fa_login_verify', 'success', meta.ipAddress, meta.userAgent, { method });
    if (method === 'backup') {
        createNotification(user.id, 'warning', 'Recovery code used', `A single-use backup code was used to sign in. ${user.twoFactorBackupHashes.length} remaining.`, '/settings?tab=security');
    }
    return { ...auth, method };
}
export async function setupTwoFactor(userId) {
    const user = db.data.users.find((u) => u.id === userId);
    if (!user)
        throw new NotFoundError('User not found');
    const secret = generateTotpSecret(20);
    const otpAuthUri = buildOtpAuthUri(secret, user.email, 'Blueprint AI');
    const qrCodeDataUrl = await generateQrCodeDataUrl(otpAuthUri);
    user.twoFactorPendingEnc = encryptSecret(secret);
    user.updatedAt = new Date().toISOString();
    db.save();
    return {
        secret,
        otpAuthUri,
        qrCodeDataUrl,
    };
}
export async function verifyAndEnableTwoFactor(userId, code, meta) {
    const user = db.data.users.find((u) => u.id === userId);
    if (!user)
        throw new NotFoundError('User not found');
    if (!user.twoFactorPendingEnc) {
        throw new BadRequestError('Start 2FA setup first to generate a secret');
    }
    const secret = decryptSecret(user.twoFactorPendingEnc);
    if (!verifyTotpCode(secret, code, 1)) {
        throw new BadRequestError('Invalid 6-digit verification code. Check your authenticator app clock.');
    }
    const backupCodes = generateBackupCodes(8);
    const backupHashes = await Promise.all(backupCodes.map((c) => bcrypt.hash(c, 10)));
    user.twoFactorEnabled = true;
    user.twoFactorSecretEnc = user.twoFactorPendingEnc;
    user.twoFactorPendingEnc = null;
    user.twoFactorBackupHashes = backupHashes;
    user.updatedAt = new Date().toISOString();
    db.save();
    createNotification(user.id, 'success', 'Two-Factor Authentication enabled', 'Your account is now protected with TOTP 2FA. Save your backup recovery codes in a safe place.', '/settings?tab=security');
    logAudit(user.id, 'auth.2fa_enabled', 'success', meta.ipAddress, meta.userAgent);
    return {
        user: toSafeUser(user),
        backupCodes,
    };
}
export async function regenerateBackupCodes(userId, code, meta) {
    const user = db.data.users.find((u) => u.id === userId);
    if (!user || !user.twoFactorEnabled) {
        throw new BadRequestError('2FA must be enabled to regenerate recovery codes');
    }
    const method = await consumeTotpOrBackupCode(user, code);
    if (method !== 'totp') {
        throw new UnauthorizedError('Enter a valid 6-digit authenticator code');
    }
    const backupCodes = generateBackupCodes(8);
    user.twoFactorBackupHashes = await Promise.all(backupCodes.map((c) => bcrypt.hash(c, 10)));
    user.updatedAt = new Date().toISOString();
    db.save();
    logAudit(user.id, 'auth.2fa_backup_regenerated', 'success', meta.ipAddress, meta.userAgent);
    return { backupCodes, backupCodesRemaining: backupCodes.length };
}
export async function disableTwoFactor(userId, password, code, meta) {
    const user = db.data.users.find((u) => u.id === userId);
    if (!user)
        throw new NotFoundError('User not found');
    if (!user.twoFactorEnabled)
        throw new BadRequestError('2FA is not currently enabled');
    const pwOk = await bcrypt.compare(password, user.passwordHash);
    if (!pwOk)
        throw new UnauthorizedError('Current password is incorrect');
    const method = await consumeTotpOrBackupCode(user, code);
    if (!method)
        throw new UnauthorizedError('Invalid 2FA verification or recovery code');
    user.twoFactorEnabled = false;
    user.twoFactorSecretEnc = null;
    user.twoFactorPendingEnc = null;
    user.twoFactorBackupHashes = [];
    user.updatedAt = new Date().toISOString();
    db.save();
    createNotification(user.id, 'warning', 'Two-Factor Authentication disabled', '2FA was removed from your account. We recommend keeping 2FA enabled.', '/settings?tab=security');
    logAudit(user.id, 'auth.2fa_disabled', 'success', meta.ipAddress, meta.userAgent);
    return { user: toSafeUser(user) };
}
export async function refreshAccessToken(rawRefreshToken, meta) {
    let payload;
    try {
        payload = verifyRefreshToken(rawRefreshToken);
    }
    catch {
        throw new UnauthorizedError('Invalid or expired refresh token');
    }
    const tokenHash = sha256(rawRefreshToken);
    const existing = db.data.refreshTokens.find((t) => t.tokenHash === tokenHash);
    if (!existing) {
        throw new UnauthorizedError('Refresh token not recognized');
    }
    // Reuse detection
    if (existing.revokedAt) {
        const session = db.data.sessions.find((s) => s.id === existing.sessionId);
        if (session)
            session.isRevoked = true;
        db.save();
        logAudit(existing.userId, 'auth.refresh_reuse_detected', 'failure', meta.ipAddress, meta.userAgent);
        throw new UnauthorizedError('Refresh token already rotated. Please sign in again.');
    }
    if (new Date(existing.expiresAt).getTime() < Date.now()) {
        throw new UnauthorizedError('Refresh token expired');
    }
    const session = db.data.sessions.find((s) => s.id === existing.sessionId);
    const user = db.data.users.find((u) => u.id === existing.userId);
    if (!session || session.isRevoked || !user) {
        throw new UnauthorizedError('Session is no longer active');
    }
    const newJti = uuidv4();
    const newRefreshToken = signRefreshToken({
        sub: user.id,
        sessionId: session.id,
        jti: newJti,
        rememberMe: payload.rememberMe,
    });
    existing.revokedAt = new Date().toISOString();
    existing.replacedBy = newJti;
    db.data.refreshTokens.push({
        id: newJti,
        userId: user.id,
        sessionId: session.id,
        tokenHash: sha256(newRefreshToken),
        expiresAt: session.expiresAt,
        revokedAt: null,
        replacedBy: null,
        createdAt: new Date().toISOString(),
    });
    session.lastSeenAt = new Date().toISOString();
    db.save();
    const accessToken = signAccessToken({
        sub: user.id,
        email: user.email,
        role: user.role,
        sessionId: session.id,
    });
    return { accessToken, refreshToken: newRefreshToken, user: toSafeUser(user) };
}
export function logoutSession(userId, sessionId) {
    const session = db.data.sessions.find((s) => s.id === sessionId && s.userId === userId);
    if (session) {
        session.isRevoked = true;
    }
    const now = new Date().toISOString();
    for (const rt of db.data.refreshTokens) {
        if (rt.sessionId === sessionId && !rt.revokedAt) {
            rt.revokedAt = now;
        }
    }
    db.save();
    logAudit(userId, 'auth.logout', 'success');
}
export function logoutEverywhere(userId) {
    const now = new Date().toISOString();
    let revokedCount = 0;
    for (const s of db.data.sessions) {
        if (s.userId === userId && !s.isRevoked) {
            s.isRevoked = true;
            revokedCount++;
        }
    }
    for (const rt of db.data.refreshTokens) {
        if (rt.userId === userId && !rt.revokedAt) {
            rt.revokedAt = now;
        }
    }
    db.save();
    logAudit(userId, 'auth.logout_everywhere', 'success', undefined, undefined, { revokedCount });
    return { revokedCount };
}
export function listUserSessions(userId, currentSessionId) {
    return db.data.sessions
        .filter((s) => s.userId === userId && !s.isRevoked && new Date(s.expiresAt).getTime() > Date.now())
        .sort((a, b) => b.lastSeenAt.localeCompare(a.lastSeenAt))
        .map((s) => ({
        ...s,
        isCurrent: s.id === currentSessionId,
    }));
}
export function revokeUserSession(userId, targetSessionId) {
    const session = db.data.sessions.find((s) => s.id === targetSessionId && s.userId === userId);
    if (!session)
        throw new NotFoundError('Session not found');
    session.isRevoked = true;
    const now = new Date().toISOString();
    for (const rt of db.data.refreshTokens) {
        if (rt.sessionId === targetSessionId && !rt.revokedAt) {
            rt.revokedAt = now;
        }
    }
    db.save();
    logAudit(userId, 'auth.session_revoked', 'success', undefined, undefined, { targetSessionId });
}
export async function requestPasswordReset(email) {
    const user = db.data.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
        // Always return uniform success message to prevent email enumeration
        return { message: 'If an account matches that email, a password reset link has been sent.' };
    }
    const raw = generateRandomToken(24);
    db.data.passwordResetTokens.push({
        id: uuidv4(),
        userId: user.id,
        tokenHash: sha256(raw),
        expiresAt: new Date(Date.now() + 3600_000).toISOString(),
        usedAt: null,
        createdAt: new Date().toISOString(),
    });
    db.save();
    await sendEmail({
        to: user.email,
        subject: 'Reset your Blueprint AI password',
        text: `Use this link to reset your password: ${config.PUBLIC_APP_URL}/reset-password?token=${raw}`,
    });
    logAudit(user.id, 'auth.forgot_password', 'success');
    return {
        message: 'If an account matches that email, a password reset link has been sent.',
        resetTokenDev: config.NODE_ENV !== 'production' ? raw : undefined,
    };
}
export async function resetPassword(token, newPassword) {
    const hash = sha256(token);
    const record = db.data.passwordResetTokens.find((t) => t.tokenHash === hash);
    if (!record || record.usedAt || new Date(record.expiresAt).getTime() < Date.now()) {
        throw new BadRequestError('Invalid or expired password reset token');
    }
    const user = db.data.users.find((u) => u.id === record.userId);
    if (!user)
        throw new NotFoundError('User not found');
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.updatedAt = new Date().toISOString();
    record.usedAt = new Date().toISOString();
    // Revoke all existing sessions after password reset
    logoutEverywhere(user.id);
    db.save();
    logAudit(user.id, 'auth.reset_password', 'success');
    return { message: 'Password updated successfully. Please sign in with your new password.' };
}
export async function verifyEmail(token) {
    const hash = sha256(token);
    const record = db.data.emailVerificationTokens.find((t) => t.tokenHash === hash);
    if (!record || record.usedAt || new Date(record.expiresAt).getTime() < Date.now()) {
        throw new BadRequestError('Invalid or expired verification token');
    }
    const user = db.data.users.find((u) => u.id === record.userId);
    if (!user)
        throw new NotFoundError('User not found');
    user.emailVerified = true;
    user.emailVerifiedAt = new Date().toISOString();
    user.updatedAt = new Date().toISOString();
    record.usedAt = new Date().toISOString();
    db.save();
    logAudit(user.id, 'auth.email_verified', 'success');
    return { user: toSafeUser(user) };
}
export async function resendVerificationEmail(userId) {
    const user = db.data.users.find((u) => u.id === userId);
    if (!user)
        throw new NotFoundError('User not found');
    if (user.emailVerified)
        return { message: 'Email is already verified.' };
    const raw = generateRandomToken(24);
    db.data.emailVerificationTokens.push({
        id: uuidv4(),
        userId: user.id,
        tokenHash: sha256(raw),
        expiresAt: new Date(Date.now() + 24 * 3600_000).toISOString(),
        usedAt: null,
        createdAt: new Date().toISOString(),
    });
    db.save();
    await sendEmail({
        to: user.email,
        subject: 'Verify your Blueprint AI email',
        text: `Verification token: ${raw}`,
    });
    return {
        message: 'Verification email dispatched.',
        verificationTokenDev: config.NODE_ENV !== 'production' ? raw : undefined,
    };
}
export async function changePassword(userId, currentPassword, newPassword) {
    const user = db.data.users.find((u) => u.id === userId);
    if (!user)
        throw new NotFoundError('User not found');
    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok)
        throw new UnauthorizedError('Current password is incorrect');
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.updatedAt = new Date().toISOString();
    db.save();
    logAudit(user.id, 'auth.change_password', 'success');
    return { message: 'Password updated successfully.' };
}
export function getSafeUserById(userId) {
    const user = db.data.users.find((u) => u.id === userId);
    if (!user)
        throw new NotFoundError('User not found');
    return toSafeUser(user);
}
export function updateProfile(userId, patch) {
    const user = db.data.users.find((u) => u.id === userId);
    if (!user)
        throw new NotFoundError('User not found');
    if (patch.name !== undefined)
        user.name = patch.name;
    if (patch.jobTitle !== undefined)
        user.jobTitle = patch.jobTitle;
    if (patch.organization !== undefined)
        user.organization = patch.organization;
    if (patch.avatarUrl !== undefined)
        user.avatarUrl = patch.avatarUrl;
    if (patch.themePreference !== undefined)
        user.themePreference = patch.themePreference;
    if (patch.preferredProvider !== undefined)
        user.preferredProvider = patch.preferredProvider;
    if (patch.exportPreferences !== undefined) {
        user.exportPreferences = { ...user.exportPreferences, ...patch.exportPreferences };
    }
    user.updatedAt = new Date().toISOString();
    db.save();
    return toSafeUser(user);
}
//# sourceMappingURL=auth.service.js.map