import { v4 as uuidv4 } from 'uuid';
import { db } from '../lib/dataStore.js';
import { initialAdmin, retiredEmails } from '../lib/initialAdmin.js';
import { logger } from '../lib/logger.js';
import type { UserRecord } from '../models/types.js';
import { logoutEverywhere } from './auth.service.js';

export async function ensureSeedData() {
  db.load();
  const now = new Date().toISOString();
  let retired = false;
  for (const user of db.data.users) {
    if (!retiredEmails.includes(user.email.toLowerCase()) || user.accountStatus === 'retired') continue;
    user.accountStatus = 'retired';
    user.passwordHash = 'disabled';
    user.role = 'USER';
    user.updatedAt = now;
    logoutEverywhere(user.id);
    retired = true;
  }
  if (retired) db.flush(true);
  if (db.data.users.some(user => user.role === 'ADMIN')) return;
  const admin = await initialAdmin();
  if (!admin) {
    logger.warn('No administrator configured. Set INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD to provision one.');
    return;
  }
  if (db.data.users.some(user => user.email.toLowerCase() === admin.email)) {
    throw new Error('Initial administrator email already belongs to an account. Choose a new address.');
  }
  const adminUser: UserRecord = {
    id: uuidv4(),
    ...admin,
    avatarUrl: null,
    jobTitle: 'Platform Admin',
    organization: 'Blueprint AI',
    emailVerifiedAt: now,
    twoFactorEnabled: false,
    twoFactorSecretEnc: null,
    twoFactorPendingEnc: null,
    twoFactorBackupHashes: [],
    preferredProvider: 'OFFLINE',
    themePreference: 'light',
    exportPreferences: {
      defaultFormat: 'ZIP',
      includeDiagrams: true,
      includeAdrs: true,
      includeCostEstimate: true,
      includeReasoningTrace: true,
    },
    lastLoginAt: null,
    createdAt: now,
    updatedAt: now,
  };

  db.data.users.push(adminUser);
  db.flush(true);
  logger.info('Initial administrator created');
}
