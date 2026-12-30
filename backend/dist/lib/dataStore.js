import fs from 'node:fs';
import path from 'node:path';
import { isTest } from './config.js';
import { logger } from './logger.js';
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = isTest
    ? path.join(DATA_DIR, `test-db-${process.pid}.json`)
    : path.join(DATA_DIR, 'db.json');
export function createEmptyState() {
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
    state = createEmptyState();
    loaded = false;
    persistTimer = null;
    load() {
        if (this.loaded)
            return this.state;
        try {
            if (!fs.existsSync(DATA_DIR)) {
                fs.mkdirSync(DATA_DIR, { recursive: true });
            }
            if (!isTest && fs.existsSync(DB_FILE)) {
                const raw = fs.readFileSync(DB_FILE, 'utf8');
                const parsed = JSON.parse(raw);
                this.state = { ...createEmptyState(), ...parsed };
            }
            else {
                this.state = createEmptyState();
            }
        }
        catch (err) {
            logger.warn('Failed reading local store; initializing clean state', { err });
            this.state = createEmptyState();
        }
        this.loaded = true;
        return this.state;
    }
    get data() {
        if (!this.loaded)
            this.load();
        return this.state;
    }
    reset() {
        this.state = createEmptyState();
        this.loaded = true;
        if (!isTest) {
            this.flush();
        }
    }
    save() {
        if (isTest)
            return;
        if (this.persistTimer)
            return;
        this.persistTimer = setTimeout(() => {
            this.persistTimer = null;
            this.flush();
        }, 80);
    }
    flush() {
        if (isTest)
            return;
        try {
            if (!fs.existsSync(DATA_DIR)) {
                fs.mkdirSync(DATA_DIR, { recursive: true });
            }
            const tmpFile = `${DB_FILE}.tmp`;
            fs.writeFileSync(tmpFile, JSON.stringify(this.state, null, 2), 'utf8');
            fs.renameSync(tmpFile, DB_FILE);
        }
        catch (err) {
            logger.error('Failed persisting local store', { err });
        }
    }
    getFilePath() {
        return DB_FILE;
    }
}
export const db = new TransactionalDataStore();
export function toSafeUser(user) {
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
//# sourceMappingURL=dataStore.js.map