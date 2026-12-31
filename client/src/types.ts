export type Role = 'USER' | 'ADMIN';
export type AIProviderType = 'OPENAI' | 'ANTHROPIC' | 'GEMINI' | 'AZURE_OPENAI' | 'OLLAMA' | 'OPENROUTER' | 'LM_STUDIO' | 'OFFLINE';
export type ExportFormat = 'MARKDOWN' | 'PDF' | 'DOCX' | 'JSON' | 'ZIP';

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
  exportPreferences: {
    defaultFormat: ExportFormat;
    includeDiagrams: boolean;
    includeAdrs: boolean;
    includeCostEstimate: boolean;
    includeReasoningTrace: boolean;
    companyName?: string;
  };
  lastLoginAt: string | null;
  createdAt: string;
}

export interface ProjectSummary {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  description: string;
  ideaPrompt: string;
  domain: string;
  status: string;
  currentStage: string;
  progress: number;
  isPinned: boolean;
  isFavorite: boolean;
  isApproved: boolean;
  approvedAt: string | null;
  tags: string[];
  metadata: Record<string, any>;
  confidenceScore?: number | null;
  blueprintVersion?: number | null;
  sectionsCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReasoningStep {
  step: number;
  name: string;
  status: 'complete' | 'warning';
  summary: string;
  details: string[];
  score?: number;
}

export interface BlueprintSection {
  id: string;
  blueprintId: string;
  sectionNo: number;
  slug: string;
  title: string;
  content: string;
  summary: string;
  version: number;
  updatedAt: string;
}

export interface BlueprintVersion {
  id: string;
  version: number;
  sectionNo: number | null;
  note: string;
  snapshot: { sectionNo?: number; title?: string; content?: string; sectionsCount?: number };
  createdAt: string;
}

export interface AdrItem {
  id: string;
  adrCode: string;
  title: string;
  status: string;
  decision: string;
  context: string;
  options: { name: string; summary: string; selected: boolean }[];
  chosenSolution: string;
  consequences: { positive: string[]; negative: string[]; neutral: string[] };
}

export interface DiagramItem {
  id: string;
  diagramType: string;
  title: string;
  description: string;
  mermaidCode: string;
  updatedAt: string;
}

export interface BlueprintWorkspaceData {
  project: ProjectSummary;
  requirements: { id: string; structuredJson: any; summary: string; updatedAt: string } | null;
  blueprint: {
    id: string;
    version: number;
    confidenceScore: number;
    providerUsed: AIProviderType;
    reasoningTrace: ReasoningStep[];
    status: string;
    updatedAt: string;
  } | null;
  sections: BlueprintSection[];
  versions: BlueprintVersion[];
  analysis: {
    techStackJson: any;
    databaseJson: any;
    securityJson: any;
    performanceJson: any;
    risksJson: any[];
    costsJson: any;
    reviewJson: any;
  } | null;
  adrs: AdrItem[];
  diagrams: DiagramItem[];
  developerPackage: any | null;
  exportJobs: { id: string; format: string; status: string; fileName: string; fileSize: number | null; createdAt: string }[];
  sessions: { id: string; title: string; updatedAt: string }[];
}

export interface SessionSummary {
  id: string;
  projectId: string | null;
  projectName: string | null;
  title: string;
  providerUsed: AIProviderType;
  messageCount: number;
  lastMessagePreview: string;
  updatedAt: string;
}

export interface SessionMessage {
  id: string;
  sessionId: string;
  role: 'USER' | 'ASSISTANT' | 'SYSTEM';
  content: string;
  reasoningTrace: ReasoningStep[] | null;
  model: string | null;
  isEdited: boolean;
  createdAt: string;
}

export interface ProviderConfigView {
  type: AIProviderType;
  displayName: string;
  description: string;
  defaultModel: string;
  requiresApiKey: boolean;
  supportsBaseUrl: boolean;
  defaultBaseUrl?: string;
  isDefault: boolean;
  isEnabled: boolean;
  hasApiKey: boolean;
  maskedApiKey: string | null;
  baseUrl: string;
  model: string;
  deploymentName: string;
  lastTestedAt: string | null;
  lastTestStatus: string | null;
}

export interface NotificationItem {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  isRead: boolean;
  link: string | null;
  createdAt: string;
}
