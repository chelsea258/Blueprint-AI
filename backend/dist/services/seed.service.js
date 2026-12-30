import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../lib/dataStore.js';
import { config } from '../lib/config.js';
import { logger } from '../lib/logger.js';
import { createProject, updateProject } from './project.service.js';
import { generateBlueprintForProject } from './blueprint.service.js';
import { createSession } from './session.service.js';
import { createNotification } from './activity.service.js';
export async function ensureSeedData() {
    db.load();
    if (db.data.users.length > 0) {
        return;
    }
    logger.info('Seeding initial Blueprint AI workspace data...');
    const now = new Date().toISOString();
    const demoUser = {
        id: uuidv4(),
        name: 'Rufaro Zidenga',
        email: config.SEED_DEMO_USER_EMAIL.toLowerCase(),
        passwordHash: await bcrypt.hash(config.SEED_DEMO_USER_PASSWORD, 10),
        role: 'USER',
        avatarUrl: null,
        jobTitle: 'Founder & Lead Architect',
        organization: 'Blueprint AI Studio',
        emailVerified: true,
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
            companyName: 'Blueprint AI Studio',
        },
        lastLoginAt: now,
        createdAt: now,
        updatedAt: now,
    };
    const adminUser = {
        id: uuidv4(),
        name: 'System Administrator',
        email: config.SEED_DEMO_ADMIN_EMAIL.toLowerCase(),
        passwordHash: await bcrypt.hash(config.SEED_DEMO_ADMIN_PASSWORD, 10),
        role: 'ADMIN',
        avatarUrl: null,
        jobTitle: 'Platform Admin',
        organization: 'Blueprint AI',
        emailVerified: true,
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
        lastLoginAt: now,
        createdAt: now,
        updatedAt: now,
    };
    db.data.users.push(demoUser, adminUser);
    // Seed Momentum (matching screenshot 2)
    const momentum = createProject(demoUser.id, {
        name: 'Momentum',
        domain: 'Education',
        description: 'An adaptive learning progress, habit tracking, and cohort analytics platform for students and educators.',
        ideaPrompt: 'Build Momentum, an Education SaaS platform that helps university students track weekly learning milestones, study streaks, course deadlines, and peer accountability groups with educator cohort dashboards, automated reminders, and progress exports.',
        tags: ['Education', 'Analytics', 'SaaS'],
        metadata: {
            targetUsers: 'University students, lecturers, and academic advisors',
            expectedScale: '25,000 active students across 12 campuses',
            budget: '$150–$400/mo',
            timelineWeeks: 10,
            compliance: ['FERPA', 'GDPR', 'OWASP Top 10'],
            deploymentTarget: 'Docker + Managed PostgreSQL + Redis',
        },
    });
    await generateBlueprintForProject(momentum.id, demoUser.id, 'USER', 'OFFLINE');
    updateProject(momentum.id, demoUser.id, 'USER', {
        status: 'COMPLETED',
        currentStage: 'COMPLETION',
        progress: 100,
        isApproved: true,
        isPinned: true,
    });
    // Seed CampusHub (matching screenshot 1)
    const campusHub = createProject(demoUser.id, {
        name: 'CampusHub',
        domain: 'Education',
        description: 'A student engagement, societies, events, and peer community platform for universities.',
        ideaPrompt: 'Create CampusHub, a multi-university student engagement platform with clubs and societies, event RSVPs with QR check-in, course study communities, announcements, moderation workflows, real-time notifications, and campus leadership analytics.',
        tags: ['Education', 'Events', 'Multi-tenant'],
        metadata: {
            targetUsers: 'Students, student clubs, and campus administrators',
            expectedScale: '50,000 students',
            budget: '$200–$600/mo',
            timelineWeeks: 12,
            compliance: ['FERPA', 'GDPR'],
            deploymentTarget: 'Managed Cloud Containers',
        },
    });
    await generateBlueprintForProject(campusHub.id, demoUser.id, 'USER', 'OFFLINE');
    updateProject(campusHub.id, demoUser.id, 'USER', {
        status: 'REVIEW',
        currentStage: 'REVIEW',
        progress: 57,
        isFavorite: true,
    });
    createSession(demoUser.id, {
        title: 'CampusHub Database & Scaling Review',
        projectId: campusHub.id,
        provider: 'OFFLINE',
    });
    createNotification(demoUser.id, 'info', 'Enable Two-Factor Authentication', 'Protect your Blueprint AI workspace by enabling TOTP 2FA in Settings → Security.', '/settings?tab=security');
    db.flush();
    logger.info('Seed completed: demo user + admin + Momentum + CampusHub');
}
//# sourceMappingURL=seed.service.js.map