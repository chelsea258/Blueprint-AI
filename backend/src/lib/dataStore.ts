import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseState, SafeUser, UserRecord } from '../models/types.js';
import { isTest } from './config.js';
import { logger } from './logger.js';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = isTest
  ? path.join(DATA_DIR, `test-db-${process.pid}.json`)
  : path.join(DATA_DIR, 'db.json');

export function createEmptyState(): DatabaseState {
  return {
    users: [],
    sessions: [],
    refreshTokens: [],
    passwordResetTokens: [],
    emailVerificationTokens: [],
    projects: [],
    requirementSets: [],
    blueprints: [],
    blueprintSections: [],
    blueprintVersions: [],
    architectureSessions: [],
    architectureMessages: [],
    adrs: [],
    diagrams: [],
    analyses: [],
    developerPackages: [],
    exportJobs: [],
    providerConfigs: [],
    promptLogs: [],
    activityLogs: [],
    auditLogs: [],
    notifications: [],
  };
}

class TransactionalDataStore {
  private state: DatabaseState = createEmptyState();
  private loaded = false;
  private persistTimer: NodeJS.Timeout | null = null;

  public load(): DatabaseState {
    if (this.loaded) return this.state;
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (!isTest && fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        const parsed = JSON.parse(raw) as Partial<DatabaseState>;
        this.state = { ...createEmptyState(), ...parsed };
      } else {
        this.state = createEmptyState();
      }
    } catch (err) {
      logger.error('Cannot read the account store. Refusing to overwrite it.', { err });
      throw err;
    }
    this.loaded = true;
    return this.state;
  }

  public get data(): DatabaseState {
    if (!this.loaded) this.load();
    return this.state;
  }

  public reset() {
    this.state = createEmptyState();
    this.loaded = true;
    if (!isTest) {
      this.flush();
    }
  }

  public save() {
    if (isTest) return;
    if (this.persistTimer) return;
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      this.flush();
    }, 80);
  }

  public flush(requirePersistence = false) {
    if (isTest) return;
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tmpFile = `${DB_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(this.state, null, 2), 'utf8');
      fs.renameSync(tmpFile, DB_FILE);
    } catch (err) {
      logger.error('Failed persisting local store', { err });
      if (requirePersistence) throw err;
    }
  }

  public getFilePath(): string {
    return DB_FILE;
  }
}

export const db = new TransactionalDataStore();

export function toSafeUser(user: UserRecord): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatarUrl: user.avatarUrl,
    jobTitle: user.jobTitle,
    organization: user.organization,
    emailVerified: user.emailVerified,
    twoFactorEnabled: user.twoFactorEnabled,
    backupCodesRemaining: user.twoFactorBackupHashes?.length ?? 0,
    preferredProvider: user.preferredProvider,
    themePreference: user.themePreference,
    exportPreferences: user.exportPreferences,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };
}
