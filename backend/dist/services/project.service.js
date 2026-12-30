import { v4 as uuidv4 } from 'uuid';
import { db } from '../lib/dataStore.js';
import { ForbiddenError, NotFoundError } from '../lib/errors.js';
import { slugifyProject } from '../providers/devPackageGenerator.js';
import { WORKFLOW_STAGES } from '../models/types.js';
import { logActivity } from './activity.service.js';
export const PROJECT_TEMPLATES = [
    {
        id: 'tpl-campushub',
        name: 'CampusHub',
        domain: 'Education',
        description: 'A student engagement, societies, events, and peer study platform for universities.',
        ideaPrompt: 'Build a multi-university student engagement platform called CampusHub with student profiles, club/society management, event RSVPs with QR check-in, course study groups, announcements, notifications, moderation tools, and analytics for campus administrators.',
        tags: ['Education', 'Events', 'Multi-tenant'],
        estimatedWeeks: 10,
    },
    {
        id: 'tpl-finledger',
        name: 'FinLedger',
        domain: 'Fintech',
        description: 'Automated invoicing, reconciliation, and real-time cashflow analytics for growing SMBs.',
        ideaPrompt: 'Build a B2B SaaS fintech platform for automated invoicing, expense tracking, double-entry ledger reconciliation, recurring subscriptions, role-based finance approvals, PCI-DSS compliant payment tokenization, SOC 2 audit logs, and real-time cashflow dashboards.',
        tags: ['Fintech', 'SOC 2', 'B2B SaaS'],
        estimatedWeeks: 14,
    },
    {
        id: 'tpl-medsync',
        name: 'MedSync Clinic',
        domain: 'Healthcare',
        description: 'HIPAA-ready telehealth scheduling, patient intake, and clinician notes portal.',
        ideaPrompt: 'Design a telehealth and clinic operations system supporting patient registration, appointment scheduling, encrypted intake forms, clinician video consult links, prescription history, billing invoices, HIPAA audit trails, and strict 2FA access control.',
        tags: ['Healthcare', 'HIPAA', 'Scheduling'],
        estimatedWeeks: 16,
    },
    {
        id: 'tpl-shipflow',
        name: 'ShipFlow Commerce',
        domain: 'E-Commerce',
        description: 'Multi-vendor marketplace with inventory sync, checkout orchestration, and order tracking.',
        ideaPrompt: 'Create a scalable multi-vendor e-commerce marketplace featuring vendor onboarding, product catalogs, inventory reservations, cart and checkout, order fulfillment tracking, reviews, payout ledgers, discount rules, and admin fraud monitoring.',
        tags: ['E-Commerce', 'Marketplace', 'Payments'],
        estimatedWeeks: 12,
    },
];
export function listProjectsForUser(userId, role, opts = {}) {
    let items = db.data.projects.filter((p) => (role === 'ADMIN' && opts.filter === 'all_users' ? true : p.ownerId === userId));
    if (opts.filter === 'favorites')
        items = items.filter((p) => p.isFavorite);
    if (opts.filter === 'pinned')
        items = items.filter((p) => p.isPinned);
    if (opts.filter === 'completed')
        items = items.filter((p) => p.status === 'COMPLETED' || p.progress === 100);
    if (opts.domain && opts.domain !== 'All')
        items = items.filter((p) => p.domain.toLowerCase() === opts.domain.toLowerCase());
    if (opts.search?.trim()) {
        const q = opts.search.trim().toLowerCase();
        items = items.filter((p) => p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.domain.toLowerCase().includes(q) ||
            p.tags.some((t) => t.toLowerCase().includes(q)));
    }
    items.sort((a, b) => {
        if (a.isPinned !== b.isPinned)
            return a.isPinned ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
    });
    const userProjects = db.data.projects.filter((p) => p.ownerId === userId);
    const userBpConfidence = userProjects
        .map((p) => db.data.blueprints.find((b) => b.projectId === p.id)?.confidenceScore)
        .filter((v) => typeof v === 'number');
    const avgConfidence = userBpConfidence.length
        ? Math.round(userBpConfidence.reduce((s, n) => s + n, 0) / userBpConfidence.length)
        : 0;
    return {
        projects: items.map((p) => {
            const bp = db.data.blueprints.find((b) => b.projectId === p.id);
            return {
                ...p,
                confidenceScore: bp?.confidenceScore ?? null,
                blueprintVersion: bp?.version ?? null,
                sectionsCount: bp ? db.data.blueprintSections.filter((s) => s.blueprintId === bp.id).length : 0,
            };
        }),
        stats: {
            total: userProjects.length,
            favorites: userProjects.filter((p) => p.isFavorite).length,
            pinned: userProjects.filter((p) => p.isPinned).length,
            completed: userProjects.filter((p) => p.status === 'COMPLETED' || p.progress >= 100).length,
            inProgress: userProjects.filter((p) => p.status !== 'COMPLETED' && p.progress < 100).length,
            avgConfidence,
            sessions: db.data.architectureSessions.filter((s) => s.userId === userId).length,
            exports: db.data.exportJobs.filter((e) => e.userId === userId).length,
        },
        recentActivity: db.data.activityLogs
            .filter((a) => a.userId === userId)
            .slice(0, 10),
    };
}
export function getOwnedProject(projectId, userId, role) {
    const project = db.data.projects.find((p) => p.id === projectId);
    if (!project)
        throw new NotFoundError('Project not found');
    if (project.ownerId !== userId && role !== 'ADMIN') {
        throw new ForbiddenError('You do not have access to this project');
    }
    return project;
}
export function createProject(userId, input) {
    const now = new Date().toISOString();
    const project = {
        id: uuidv4(),
        ownerId: userId,
        name: input.name,
        slug: slugifyProject(input.name),
        description: input.description ||
            input.ideaPrompt.slice(0, 140) + (input.ideaPrompt.length > 140 ? '…' : ''),
        ideaPrompt: input.ideaPrompt,
        domain: input.domain,
        status: 'DRAFT',
        currentStage: 'CREATE_PROJECT',
        progress: 10,
        isPinned: false,
        isFavorite: false,
        isApproved: false,
        approvedAt: null,
        tags: input.tags || [input.domain],
        metadata: input.metadata || {},
        createdAt: now,
        updatedAt: now,
    };
    db.data.projects.push(project);
    logActivity(userId, 'project.created', 'project', `Created blueprint project "${project.name}"`, project.id);
    db.save();
    return project;
}
export function updateProject(projectId, userId, role, patch) {
    const project = getOwnedProject(projectId, userId, role);
    if (patch.name !== undefined) {
        project.name = patch.name;
        project.slug = slugifyProject(patch.name);
    }
    if (patch.description !== undefined)
        project.description = patch.description;
    if (patch.ideaPrompt !== undefined)
        project.ideaPrompt = patch.ideaPrompt;
    if (patch.domain !== undefined)
        project.domain = patch.domain;
    if (patch.isPinned !== undefined)
        project.isPinned = patch.isPinned;
    if (patch.isFavorite !== undefined)
        project.isFavorite = patch.isFavorite;
    if (patch.tags !== undefined)
        project.tags = patch.tags;
    if (patch.currentStage !== undefined) {
        project.currentStage = patch.currentStage;
        const meta = WORKFLOW_STAGES.find((w) => w.key === patch.currentStage);
        if (meta) {
            project.progress = patch.progress ?? meta.progress;
            project.status = patch.status ?? meta.status;
        }
    }
    else {
        if (patch.status !== undefined)
            project.status = patch.status;
        if (patch.progress !== undefined)
            project.progress = patch.progress;
    }
    if (patch.isApproved !== undefined) {
        project.isApproved = patch.isApproved;
        project.approvedAt = patch.isApproved ? new Date().toISOString() : null;
        if (patch.isApproved) {
            project.status = 'APPROVED';
            project.currentStage = 'APPROVAL';
            project.progress = Math.max(project.progress, 80);
            const bp = db.data.blueprints.find((b) => b.projectId === project.id);
            if (bp)
                bp.status = 'approved';
            logActivity(userId, 'blueprint.approved', 'blueprint', `Approved architecture blueprint for "${project.name}"`, project.id);
        }
    }
    project.updatedAt = new Date().toISOString();
    db.save();
    return project;
}
export function deleteProject(projectId, userId, role) {
    const project = getOwnedProject(projectId, userId, role);
    const bp = db.data.blueprints.find((b) => b.projectId === project.id);
    db.data.projects = db.data.projects.filter((p) => p.id !== project.id);
    db.data.requirementSets = db.data.requirementSets.filter((r) => r.projectId !== project.id);
    db.data.adrs = db.data.adrs.filter((a) => a.projectId !== project.id);
    db.data.diagrams = db.data.diagrams.filter((d) => d.projectId !== project.id);
    db.data.analyses = db.data.analyses.filter((a) => a.projectId !== project.id);
    db.data.developerPackages = db.data.developerPackages.filter((p) => p.projectId !== project.id);
    db.data.exportJobs = db.data.exportJobs.filter((e) => e.projectId !== project.id);
    if (bp) {
        db.data.blueprints = db.data.blueprints.filter((b) => b.id !== bp.id);
        db.data.blueprintSections = db.data.blueprintSections.filter((s) => s.blueprintId !== bp.id);
        db.data.blueprintVersions = db.data.blueprintVersions.filter((v) => v.blueprintId !== bp.id);
    }
    logActivity(userId, 'project.deleted', 'project', `Deleted project "${project.name}"`);
    db.save();
}
//# sourceMappingURL=project.service.js.map