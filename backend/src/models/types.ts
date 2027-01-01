export type Role = 'USER' | 'ADMIN';

export type AIProviderType =
  | 'OPENAI'
  | 'ANTHROPIC'
  | 'GEMINI'
  | 'AZURE_OPENAI'
  | 'OLLAMA'
  | 'OPENROUTER' | 'LM_STUDIO'
  | 'OFFLINE';

export type ProjectStatus =
  | 'DRAFT'
  | 'DISCOVERY'
  | 'UNDERSTANDING'
  | 'ARCHITECTURE'
  | 'GENERATING'
  | 'REVIEW'
  | 'APPROVED'
  | 'PACKAGE_READY'
  | 'EXPORTED'
  | 'COMPLETED';

export type WorkflowStage =
  | 'CREATE_PROJECT'
  | 'REQUIREMENT_DISCOVERY'
  | 'PROJECT_UNDERSTANDING'
  | 'ARCHITECTURE_SESSION'
  | 'BLUEPRINT_GENERATION'
  | 'REVIEW'
  | 'APPROVAL'
  | 'DEVELOPER_PACKAGE'
  | 'EXPORT'
  | 'COMPLETION';

export type ExportFormat = 'MARKDOWN' | 'PDF' | 'DOCX' | 'JSON' | 'ZIP';

export type JobStatus = 'QUEUED' | 'ACTIVE' | 'COMPLETED' | 'FAILED';

export type MessageRole = 'USER' | 'ASSISTANT' | 'SYSTEM';

export const WORKFLOW_STAGES: { key: WorkflowStage; label: string; progress: number; status: ProjectStatus }[] = [
  { key: 'CREATE_PROJECT', label: 'Create Project', progress: 10, status: 'DRAFT' },
  { key: 'REQUIREMENT_DISCOVERY', label: 'Requirement Discovery', progress: 20, status: 'DISCOVERY' },
  { key: 'PROJECT_UNDERSTANDING', label: 'Project Understanding', progress: 30, status: 'UNDERSTANDING' },
  { key: 'ARCHITECTURE_SESSION', label: 'Architecture Session', progress: 45, status: 'ARCHITECTURE' },
  { key: 'BLUEPRINT_GENERATION', label: 'Blueprint Generation', progress: 60, status: 'GENERATING' },
  { key: 'REVIEW', label: 'Review', progress: 72, status: 'REVIEW' },
  { key: 'APPROVAL', label: 'Approval', progress: 80, status: 'APPROVED' },
  { key: 'DEVELOPER_PACKAGE', label: 'Developer Package', progress: 88, status: 'PACKAGE_READY' },
  { key: 'EXPORT', label: 'Export', progress: 95, status: 'EXPORTED' },
  { key: 'COMPLETION', label: 'Completion', progress: 100, status: 'COMPLETED' },
];

export interface ExportPreferences {
  defaultFormat: ExportFormat;
  includeDiagrams: boolean;
  includeAdrs: boolean;
  includeCostEstimate: boolean;
  includeReasoningTrace: boolean;
  companyName?: string;
}

export interface UserRecord {
  accountStatus?: 'suspended' | 'retired';
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  avatarUrl: string | null;
  jobTitle: string | null;
  organization: string | null;
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  twoFactorEnabled: boolean;
  twoFactorSecretEnc: string | null;
  twoFactorPendingEnc: string | null;
  twoFactorBackupHashes: string[];
  preferredProvider: AIProviderType;
  themePreference: 'light' | 'dark' | 'system';
  exportPreferences: ExportPreferences;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl: string | null;
  jobTitle: string | null;
  organization: string | null;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  backupCodesRemaining: number;
  preferredProvider: AIProviderType;
  themePreference: 'light' | 'dark' | 'system';
  exportPreferences: ExportPreferences;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface SessionRecord {
  id: string;
  userId: string;
  userAgent: string | null;
  ipAddress: string | null;
  deviceName: string | null;
  rememberMe: boolean;
  isRevoked: boolean;
  lastSeenAt: string;
  expiresAt: string;
  createdAt: string;
}

export interface RefreshTokenRecord {
  id: string;
  userId: string;
  sessionId: string;
  tokenHash: string;
  expiresAt: string;
  revokedAt: string | null;
  replacedBy: string | null;
  createdAt: string;
}

export interface PasswordResetTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  usedAt: string | null;
  createdAt: string;
}

export interface EmailVerificationTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  usedAt: string | null;
  createdAt: string;
}

export interface ReasoningStep {
  step: number;
  name: string;
  status: 'complete' | 'warning';
  summary: string;
  details: string[];
  score?: number;
}

export interface StructuredRequirements {
  users: string[];
  roles: { name: string; permissions: string[]; description: string }[];
  businessRules: string[];
  functionalRequirements: { id: string; title: string; priority: 'P0' | 'P1' | 'P2'; description: string }[];
  nonFunctionalRequirements: { category: string; requirement: string; target: string }[];
  security: string[];
  performance: string[];
  scalability: string[];
  compliance: string[];
  budget: { tier: string; monthlyRange: string; notes: string };
  timeline: { targetWeeks: number; mvpWeeks: number; phases: { name: string; weeks: number }[] };
  deployment: { strategy: string; regions: string[]; environments: string[] };
}

export interface RequirementSetRecord {
  id: string;
  projectId: string;
  structuredJson: StructuredRequirements;
  summary: string;
  createdAt: string;
  updatedAt: string;
}

export interface BlueprintSectionRecord {
  reasoning?: string;
  design?: string;
  tradeoffs?: string;
  implementationNotes?: string;
  confidenceScore?: number;
  id: string;
  blueprintId: string;
  sectionNo: number;
  slug: string;
  title: string;
  content: string;
  summary: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface BlueprintVersionRecord {
  id: string;
  blueprintId: string;
  version: number;
  sectionNo: number | null;
  note: string;
  snapshot: { sectionNo?: number; title?: string; content?: string; sectionsCount?: number };
  createdById: string | null;
  createdAt: string;
}

export interface BlueprintRecord {
  id: string;
  projectId: string;
  version: number;
  confidenceScore: number;
  providerUsed: AIProviderType;
  reasoningTrace: ReasoningStep[];
  status: 'draft' | 'in_review' | 'approved';
  createdAt: string;
  updatedAt: string;
}

export interface TechStackOption {
  name: string;
  layer: 'Frontend' | 'Backend' | 'Full-stack';
  fitScore: number;
  developerVelocity: number;
  scalability: number;
  ecosystem: number;
  learningCurve: number;
  maintenanceCost: number;
  pros: string[];
  cons: string[];
  recommended: boolean;
  justification: string;
}

export interface DatabaseOption {
  name: string;
  type: 'Relational' | 'Document' | 'Embedded' | 'BaaS' | 'Vector' | 'Graph' | 'Key-value' | 'Wide-column';
  fitScore: number;
  pros: string[];
  cons: string[];
  scaling: string;
  cost: string;
  complexity: 'Low' | 'Medium' | 'High';
  recommended: boolean;
  justification: string;
}

export interface SecurityAudit {
  overallScore: number;
  authentication: string;
  authorization: string;
  owaspTop10: { id: string; risk: string; severity: 'High' | 'Medium' | 'Low'; mitigation: string; status: 'Covered' | 'Planned' }[];
  rateLimiting: string;
  encryption: string;
  validation: string;
  secrets: string;
  sessions: string;
  recommendations: string[];
}

export interface PerformancePlan {
  estimatedLatencyP50Ms: number;
  estimatedLatencyP95Ms: number;
  estimatedLatencyP99Ms: number;
  targetThroughputRps: number;
  cachingStrategy: { layer: string; technology: string; ttl: string; purpose: string }[];
  indexes: { table: string; columns: string[]; type: string; reason: string }[];
  queues: { name: string; purpose: string; concurrency: number; retryPolicy: string }[];
  backgroundJobs: string[];
  horizontalScaling: string[];
}

export interface RiskItem {
  id: string;
  category: 'Technical' | 'Business' | 'Deployment' | 'Security';
  title: string;
  description: string;
  likelihood: 'Low' | 'Medium' | 'High';
  impact: 'Low' | 'Medium' | 'High';
  score: number;
  mitigation: string;
}

export interface CostEstimate {
  currency: 'USD';
  tier: 'Startup' | 'Growth' | 'Enterprise';
  monthlyTotal: number;
  annualTotal: number;
  breakdown: { category: string; monthly: number; annual: number; notes: string }[];
  optimizationTips: string[];
}

export interface ReviewCritique {
  overallScore: number;
  grade: 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C';
  summary: string;
  strengths: string[];
  weaknesses: { area: string; severity: 'High' | 'Medium' | 'Low'; detail: string; suggestion: string }[];
  scalabilityPrediction: { users1k: string; users100k: string; users1m: string; bottleneck: string };
  suggestedImprovements: string[];
  readinessChecklist: { item: string; passed: boolean }[];
}

export interface BlueprintAnalysisRecord {
  id: string;
  projectId: string;
  techStackJson: {
    recommendedFrontend: string;
    recommendedBackend: string;
    whyItWins: string;
    options: TechStackOption[];
  };
  databaseJson: {
    recommended: string;
    whyItWins: string;
    options: DatabaseOption[];
  };
  securityJson: SecurityAudit;
  performanceJson: PerformancePlan;
  risksJson: RiskItem[];
  costsJson: CostEstimate;
  reviewJson: ReviewCritique;
  createdAt: string;
  updatedAt: string;
}

export interface AdrRecord {
  id: string;
  projectId: string;
  adrCode: string;
  title: string;
  status: 'Accepted' | 'Proposed' | 'Superseded';
  decision: string;
  context: string;
  options: { name: string; summary: string; selected: boolean }[];
  chosenSolution: string;
  consequences: { positive: string[]; negative: string[]; neutral: string[] };
  createdAt: string;
  updatedAt: string;
}

export interface DiagramRecord {
  id: string;
  projectId: string;
  diagramType: 'flowchart' | 'sequence' | 'erd' | 'deployment' | 'architecture' | 'component' | 'context' | 'level1' | 'level2' | 'state' | 'classes' | 'api' | 'auth' | 'infra';
  title: string;
  description: string;
  mermaidCode: string;
  createdAt: string;
  updatedAt: string;
}

export interface DeveloperPackageRecord {
  id: string;
  projectId: string;
  databaseSql?: string;
  compose?: string;
  pipeline?: string;
  tasks?: string;
  folderStructure: string;
  apiContracts: string;
  databaseSchema: string;
  envVariables: string;
  readme: string;
  setupGuide: string;
  devPlan: string;
  sprintBreakdown: { sprint: number; title: string; duration: string; goals: string[]; deliverables: string[] }[];
  testingPlan: string;
  deploymentGuide: string;
  cicdGuide: string;
  handoffDoc: string;
  technicalDocs: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectRecord {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  description: string;
  ideaPrompt: string;
  domain: string;
  status: ProjectStatus;
  currentStage: WorkflowStage;
  progress: number;
  isPinned: boolean;
  isFavorite: boolean;
  isApproved: boolean;
  approvedAt: string | null;
  tags: string[];
  metadata: {
    targetUsers?: string;
    expectedScale?: string;
    budget?: string;
    timelineWeeks?: number;
    compliance?: string[];
    deploymentTarget?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface ArchitectureSessionRecord {
  id: string;
  projectId: string | null;
  userId: string;
  title: string;
  contextJson: Record<string, unknown>;
  providerUsed: AIProviderType;
  createdAt: string;
  updatedAt: string;
}

export interface ArchitectureMessageRecord {
  id: string;
  sessionId: string;
  role: MessageRole;
  content: string;
  reasoningTrace: ReasoningStep[] | null;
  tokenCount: number | null;
  model: string | null;
  isEdited: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ExportJobRecord {
  id: string;
  projectId: string;
  userId: string;
  format: ExportFormat;
  status: JobStatus;
  fileName: string;
  fileSize: number | null;
  errorMessage: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface ProviderConfigRecord {
  id: string;
  userId: string;
  provider: AIProviderType;
  apiKeyEnc: string | null;
  baseUrl: string | null;
  model: string | null;
  deploymentName: string | null;
  isEnabled: boolean;
  lastTestedAt: string | null;
  lastTestStatus: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PromptLogRecord {
  id: string;
  userId: string | null;
  projectId: string | null;
  provider: AIProviderType;
  model: string;
  operation: string;
  promptHash: string;
  tokensIn: number;
  tokensOut: number;
  latencyMs: number;
  status: 'success' | 'error';
  error: string | null;
  createdAt: string;
}

export interface ActivityLogRecord {
  id: string;
  userId: string;
  projectId: string | null;
  action: string;
  entity: string;
  message: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  userId: string | null;
  action: string;
  ipAddress: string | null;
  userAgent: string | null;
  status: 'success' | 'failure';
  details: Record<string, unknown>;
  createdAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  isRead: boolean;
  link: string | null;
  createdAt: string;
}

export interface DatabaseState {
  users: UserRecord[];
  sessions: SessionRecord[];
  refreshTokens: RefreshTokenRecord[];
  passwordResetTokens: PasswordResetTokenRecord[];
  emailVerificationTokens: EmailVerificationTokenRecord[];
  projects: ProjectRecord[];
  requirementSets: RequirementSetRecord[];
  blueprints: BlueprintRecord[];
  blueprintSections: BlueprintSectionRecord[];
  blueprintVersions: BlueprintVersionRecord[];
  architectureSessions: ArchitectureSessionRecord[];
  architectureMessages: ArchitectureMessageRecord[];
  adrs: AdrRecord[];
  diagrams: DiagramRecord[];
  analyses: BlueprintAnalysisRecord[];
  developerPackages: DeveloperPackageRecord[];
  exportJobs: ExportJobRecord[];
  providerConfigs: ProviderConfigRecord[];
  promptLogs: PromptLogRecord[];
  activityLogs: ActivityLogRecord[];
  auditLogs: AuditLogRecord[];
  notifications: NotificationRecord[];
}
