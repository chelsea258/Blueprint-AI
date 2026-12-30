import { z } from 'zod';
export const passwordSchema = z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[a-z]/, 'Password must contain a lowercase letter')
    .regex(/[0-9]/, 'Password must contain a number');
export const registerSchema = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().toLowerCase(),
    password: passwordSchema,
    organization: z.string().trim().max(100).optional(),
    jobTitle: z.string().trim().max(100).optional(),
});
export const loginSchema = z.object({
    email: z.string().trim().email().toLowerCase(),
    password: z.string().min(1),
    rememberMe: z.boolean().optional().default(false),
});
export const verify2FALoginSchema = z.object({
    challengeToken: z.string().min(10),
    code: z.string().trim().min(6).max(16),
});
export const forgotPasswordSchema = z.object({
    email: z.string().trim().email().toLowerCase(),
});
export const resetPasswordSchema = z.object({
    token: z.string().min(10),
    newPassword: passwordSchema,
});
export const verifyEmailSchema = z.object({
    token: z.string().min(10),
});
export const twoFactorCodeSchema = z.object({
    code: z.string().trim().min(6).max(16),
});
export const disableTwoFactorSchema = z.object({
    password: z.string().min(1),
    code: z.string().trim().min(6).max(16),
});
export const changePasswordSchema = z.object({
    currentPassword: z.string().min(1),
    newPassword: passwordSchema,
});
export const updateProfileSchema = z.object({
    name: z.string().trim().min(2).max(80).optional(),
    jobTitle: z.string().trim().max(100).nullable().optional(),
    organization: z.string().trim().max(100).nullable().optional(),
    avatarUrl: z.string().max(500_000).nullable().optional(),
    themePreference: z.enum(['light', 'dark', 'system']).optional(),
    preferredProvider: z
        .enum(['OPENAI', 'ANTHROPIC', 'GEMINI', 'AZURE_OPENAI', 'OLLAMA', 'LM_STUDIO', 'OFFLINE'])
        .optional(),
    exportPreferences: z
        .object({
        defaultFormat: z.enum(['MARKDOWN', 'PDF', 'DOCX', 'JSON', 'ZIP']),
        includeDiagrams: z.boolean(),
        includeAdrs: z.boolean(),
        includeCostEstimate: z.boolean(),
        includeReasoningTrace: z.boolean(),
        companyName: z.string().max(120).optional(),
    })
        .optional(),
});
export const createProjectSchema = z.object({
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().min(5).max(500).optional(),
    ideaPrompt: z.string().trim().min(10, 'Describe your software idea in at least 10 characters').max(8000),
    domain: z.string().trim().min(2).max(60).default('SaaS'),
    tags: z.array(z.string().trim().max(32)).max(10).optional(),
    metadata: z
        .object({
        targetUsers: z.string().max(200).optional(),
        expectedScale: z.string().max(200).optional(),
        budget: z.string().max(120).optional(),
        timelineWeeks: z.coerce.number().int().min(1).max(200).optional(),
        compliance: z.array(z.string().max(50)).optional(),
        deploymentTarget: z.string().max(120).optional(),
    })
        .optional(),
    autoGenerate: z.boolean().optional().default(true),
});
export const updateProjectSchema = z.object({
    name: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().min(5).max(500).optional(),
    ideaPrompt: z.string().trim().min(10).max(8000).optional(),
    domain: z.string().trim().min(2).max(60).optional(),
    isPinned: z.boolean().optional(),
    isFavorite: z.boolean().optional(),
    isApproved: z.boolean().optional(),
    status: z
        .enum([
        'DRAFT',
        'DISCOVERY',
        'UNDERSTANDING',
        'ARCHITECTURE',
        'GENERATING',
        'REVIEW',
        'APPROVED',
        'PACKAGE_READY',
        'EXPORTED',
        'COMPLETED',
    ])
        .optional(),
    currentStage: z
        .enum([
        'CREATE_PROJECT',
        'REQUIREMENT_DISCOVERY',
        'PROJECT_UNDERSTANDING',
        'ARCHITECTURE_SESSION',
        'BLUEPRINT_GENERATION',
        'REVIEW',
        'APPROVAL',
        'DEVELOPER_PACKAGE',
        'EXPORT',
        'COMPLETION',
    ])
        .optional(),
    progress: z.coerce.number().int().min(0).max(100).optional(),
    tags: z.array(z.string().trim().max(32)).max(10).optional(),
});
export const updateSectionSchema = z.object({
    title: z.string().trim().min(2).max(160).optional(),
    content: z.string().min(1).max(100_000),
    summary: z.string().max(500).optional(),
    note: z.string().max(240).optional(),
});
export const updateDiagramSchema = z.object({
    title: z.string().trim().min(2).max(160).optional(),
    description: z.string().max(500).optional(),
    mermaidCode: z.string().min(5).max(50_000),
});
export const createSessionSchema = z.object({
    title: z.string().trim().min(2).max(140).default('Architecture Consultation'),
    projectId: z.string().uuid().nullable().optional(),
    provider: z
        .enum(['OPENAI', 'ANTHROPIC', 'GEMINI', 'AZURE_OPENAI', 'OLLAMA', 'LM_STUDIO', 'OFFLINE'])
        .optional(),
});
export const sendMessageSchema = z.object({
    content: z.string().trim().min(1).max(12_000),
    mode: z.enum(['standard', 'continue', 'regenerate']).optional().default('standard'),
    targetMessageId: z.string().uuid().optional(),
    provider: z
        .enum(['OPENAI', 'ANTHROPIC', 'GEMINI', 'AZURE_OPENAI', 'OLLAMA', 'LM_STUDIO', 'OFFLINE'])
        .optional(),
});
export const editMessageSchema = z.object({
    content: z.string().trim().min(1).max(12_000),
});
export const upsertProviderConfigSchema = z.object({
    provider: z.enum(['OPENAI', 'ANTHROPIC', 'GEMINI', 'AZURE_OPENAI', 'OLLAMA', 'LM_STUDIO', 'OFFLINE']),
    apiKey: z.string().max(500).optional(),
    clearApiKey: z.boolean().optional(),
    baseUrl: z.string().max(300).optional().nullable(),
    model: z.string().max(120).optional().nullable(),
    deploymentName: z.string().max(120).optional().nullable(),
    isEnabled: z.boolean().optional(),
});
//# sourceMappingURL=validation.js.map