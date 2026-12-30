import os from 'node:os';
import { db, toSafeUser } from '../lib/dataStore.js';
import { isPostgresConnected } from '../lib/prisma.js';
import { isRedisConnected } from '../lib/redis.js';
import { getQueueStats } from '../jobs/queue.js';
import { PROVIDER_CATALOG } from '../providers/registry.js';
export function getAdminOverview() {
    const users = db.data.users;
    const projects = db.data.projects;
    const logs = db.data.promptLogs;
    const exports = db.data.exportJobs;
    const totalTokensIn = logs.reduce((s, l) => s + l.tokensIn, 0);
    const totalTokensOut = logs.reduce((s, l) => s + l.tokensOut, 0);
    const avgLatencyMs = logs.length
        ? Math.round(logs.reduce((s, l) => s + l.latencyMs, 0) / logs.length)
        : 0;
    const providerStats = PROVIDER_CATALOG.map((p) => {
        const pLogs = logs.filter((l) => l.provider === p.type);
        const errors = pLogs.filter((l) => l.status === 'error').length;
        return {
            provider: p.type,
            displayName: p.displayName,
            defaultModel: p.defaultModel,
            calls: pLogs.length,
            errors,
            avgLatencyMs: pLogs.length
                ? Math.round(pLogs.reduce((s, l) => s + l.latencyMs, 0) / pLogs.length)
                : 0,
            tokensUsed: pLogs.reduce((s, l) => s + l.tokensIn + l.tokensOut, 0),
            status: errors > 0 && errors === pLogs.length ? 'degraded' : 'operational',
        };
    });
    // Group project counts by domain for Recharts
    const domainCountsMap = new Map();
    for (const p of projects) {
        domainCountsMap.set(p.domain, (domainCountsMap.get(p.domain) || 0) + 1);
    }
    const domainBreakdown = Array.from(domainCountsMap.entries()).map(([domain, count]) => ({
        domain,
        count,
    }));
    const mem = process.memoryUsage();
    return {
        summary: {
            totalUsers: users.length,
            verifiedUsers: users.filter((u) => u.emailVerified).length,
            twoFactorAdopted: users.filter((u) => u.twoFactorEnabled).length,
            totalProjects: projects.length,
            totalBlueprints: db.data.blueprints.length,
            totalSessions: db.data.architectureSessions.length,
            totalExports: exports.length,
            totalPromptCalls: logs.length,
            totalTokens: totalTokensIn + totalTokensOut,
            avgLatencyMs,
        },
        providerStats,
        domainBreakdown,
        recentPromptLogs: logs.slice(0, 40),
        recentAuditLogs: db.data.auditLogs.slice(0, 40),
        users: users.map(toSafeUser),
        systemHealth: {
            status: 'healthy',
            uptimeSeconds: Math.round(process.uptime()),
            nodeVersion: process.version,
            platform: os.platform(),
            storageMode: isPostgresConnected() ? 'postgresql-prisma' : 'local-transactional-json',
            redisConnected: isRedisConnected(),
            queue: getQueueStats(),
            memoryMb: {
                rss: Math.round(mem.rss / 1024 / 1024),
                heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
                heapTotal: Math.round(mem.heapTotal / 1024 / 1024),
            },
            checkedAt: new Date().toISOString(),
        },
    };
}
//# sourceMappingURL=admin.service.js.map