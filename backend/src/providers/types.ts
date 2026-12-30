import type {
  AIProviderType,
  AdrRecord,
  BlueprintAnalysisRecord,
  DeveloperPackageRecord,
  DiagramRecord,
  ReasoningStep,
  StructuredRequirements,
} from '../models/types.js';

export interface ProjectContext {
  name: string;
  description: string;
  ideaPrompt: string;
  domain: string;
  tags?: string[];
  targetUsers?: string;
  expectedScale?: string;
  budget?: string;
  timelineWeeks?: number;
  compliance?: string[];
  deploymentTarget?: string;
}

export interface GeneratedSection {
  sectionNo: number;
  slug: string;
  title: string;
  summary: string;
  content: string;
}

export interface GeneratedBlueprintBundle {
  confidenceScore: number;
  reasoningTrace: ReasoningStep[];
  requirements: StructuredRequirements;
  requirementsSummary: string;
  sections: GeneratedSection[];
  analysis: Omit<BlueprintAnalysisRecord, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>;
  adrs: Omit<AdrRecord, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>[];
  diagrams: Omit<DiagramRecord, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>[];
  developerPackage: Omit<DeveloperPackageRecord, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>;
}

export interface ChatGenerationInput {
  messages: { role: 'user' | 'assistant' | 'system'; content: string }[];
  projectContext?: ProjectContext | null;
  mode?: 'standard' | 'continue' | 'regenerate';
  signal?: AbortSignal;
}

export interface ChatGenerationResult {
  content: string;
  reasoningTrace: ReasoningStep[];
  model: string;
  tokensIn: number;
  tokensOut: number;
}

export interface ProviderRuntimeConfig {
  provider: AIProviderType;
  apiKey?: string | null;
  baseUrl?: string | null;
  model?: string | null;
  deploymentName?: string | null;
}

export interface AIProvider {
  readonly type: AIProviderType;
  readonly displayName: string;
  readonly defaultModel: string;
  generateChatResponse(input: ChatGenerationInput, config: ProviderRuntimeConfig): Promise<ChatGenerationResult>;
  streamChatResponse(
    input: ChatGenerationInput,
    config: ProviderRuntimeConfig,
    onChunk: (chunk: string) => void,
  ): Promise<ChatGenerationResult>;
  generateBlueprint(project: ProjectContext, config: ProviderRuntimeConfig): Promise<GeneratedBlueprintBundle>;
  testConnection(config: ProviderRuntimeConfig): Promise<{ ok: boolean; latencyMs: number; message: string; model: string }>;
}
