export const openApiSpec = {
    openapi: '3.1.0',
    info: {
        title: 'Blueprint AI API',
        version: '1.0.0',
        description: 'Production API for Blueprint AI — From Idea to Production. AI-powered Software Solution Architect SaaS platform with JWT auth, 2FA (TOTP), multi-provider AI orchestration, 17-section blueprints, ADRs, Mermaid diagrams, developer packages, and exports.',
    },
    servers: [
        { url: '/api/v1', description: 'API v1' },
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT',
            },
        },
    },
    security: [{ bearerAuth: [] }],
    tags: [
        { name: 'Health', description: 'System health and readiness checks' },
        { name: 'Auth', description: 'Registration, login, 2FA (TOTP), sessions, refresh tokens' },
        { name: 'Projects', description: 'Project lifecycle & 10-stage workflow' },
        { name: 'Blueprints', description: '17-section blueprint generation, editing, versioning & engines' },
        { name: 'Sessions', description: 'Streaming AI architecture consultation sessions' },
        { name: 'Exports', description: 'Markdown, PDF, DOCX, JSON, and ZIP exports' },
        { name: 'Settings', description: 'User preferences, AI provider configs & API keys' },
        { name: 'Admin', description: 'Usage analytics, prompt logs, provider monitoring & health' },
    ],
    paths: {
        '/health': {
            get: { tags: ['Health'], security: [], summary: 'Liveness probe', responses: { '200': { description: 'OK' } } },
        },
        '/auth/register': {
            post: { tags: ['Auth'], security: [], summary: 'Register a new user', responses: { '201': { description: 'Registered' } } },
        },
        '/auth/login': {
            post: { tags: ['Auth'], security: [], summary: 'Login (returns tokens or 2FA challenge)', responses: { '200': { description: 'Authenticated or 2FA required' } } },
        },
        '/auth/2fa/verify-login': {
            post: { tags: ['Auth'], security: [], summary: 'Complete login with TOTP or recovery code', responses: { '200': { description: 'Authenticated' } } },
        },
        '/auth/2fa/setup': {
            post: { tags: ['Auth'], summary: 'Generate TOTP secret and QR code for 2FA enrollment', responses: { '200': { description: 'Setup payload' } } },
        },
        '/auth/2fa/verify-setup': {
            post: { tags: ['Auth'], summary: 'Verify TOTP code and enable 2FA with backup codes', responses: { '200': { description: '2FA enabled' } } },
        },
        '/auth/2fa/disable': {
            post: { tags: ['Auth'], summary: 'Disable 2FA with password and current TOTP code', responses: { '200': { description: '2FA disabled' } } },
        },
        '/auth/refresh': {
            post: { tags: ['Auth'], security: [], summary: 'Rotate refresh token and issue new access token', responses: { '200': { description: 'Tokens rotated' } } },
        },
        '/auth/sessions': {
            get: { tags: ['Auth'], summary: 'List active user sessions', responses: { '200': { description: 'Session list' } } },
        },
        '/auth/logout-everywhere': {
            post: { tags: ['Auth'], summary: 'Revoke all sessions and refresh tokens', responses: { '200': { description: 'Logged out everywhere' } } },
        },
        '/projects': {
            get: { tags: ['Projects'], summary: 'List projects with filters & stats', responses: { '200': { description: 'Project list' } } },
            post: { tags: ['Projects'], summary: 'Create project and optionally generate complete blueprint', responses: { '201': { description: 'Project created' } } },
        },
        '/projects/{id}/blueprint': {
            get: { tags: ['Blueprints'], summary: 'Fetch complete blueprint workspace payload', responses: { '200': { description: 'Full blueprint bundle' } } },
        },
        '/projects/{id}/generate': {
            post: { tags: ['Blueprints'], summary: 'Run full AI architect pipeline to generate blueprint', responses: { '200': { description: 'Generated' } } },
        },
        '/projects/{id}/sections/{sectionNo}': {
            patch: { tags: ['Blueprints'], summary: 'Update and version a blueprint section', responses: { '200': { description: 'Section updated' } } },
        },
        '/projects/{id}/export/{format}': {
            get: { tags: ['Exports'], summary: 'Generate and download export (markdown, pdf, docx, json, zip)', responses: { '200': { description: 'File download' } } },
        },
        '/sessions': {
            get: { tags: ['Sessions'], summary: 'List architecture consultation sessions', responses: { '200': { description: 'Sessions' } } },
            post: { tags: ['Sessions'], summary: 'Create new architecture consultation session', responses: { '201': { description: 'Session created' } } },
        },
        '/sessions/{id}/stream': {
            post: { tags: ['Sessions'], summary: 'Stream senior solution architect response via SSE', responses: { '200': { description: 'text/event-stream' } } },
        },
        '/settings/providers': {
            get: { tags: ['Settings'], summary: 'List AI provider configs (keys masked)', responses: { '200': { description: 'Providers' } } },
            put: { tags: ['Settings'], summary: 'Update AI provider config with encrypted API key', responses: { '200': { description: 'Updated' } } },
        },
        '/admin/overview': {
            get: { tags: ['Admin'], summary: 'Admin usage analytics, provider health & system metrics', responses: { '200': { description: 'Admin metrics' } } },
        },
    },
};
//# sourceMappingURL=openapi.js.map