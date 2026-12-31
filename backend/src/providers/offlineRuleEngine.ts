import type {
  GeneratedBlueprintBundle,
  AIProvider,
  ChatGenerationInput,
  ChatGenerationResult,
  ProviderRuntimeConfig,
  ProjectContext,
} from './types.js';
import { consultation } from './guidance.js';
import { buildBlueprint } from './blueprint.js';

export const offlineRuleEngine: AIProvider = {
  type: 'OFFLINE',
  displayName: 'Offline Architect Engine',
  defaultModel: 'architect-v3',

  async generateChatResponse(input: ChatGenerationInput): Promise<ChatGenerationResult> {
    const { content, d } = consultation(input);
    const reasoningTrace = d.trace;
    return {
      content,
      reasoningTrace,
      model: 'architect-v3',
      tokensIn: Math.max(20, Math.ceil(input.messages.reduce((total, m) => total + m.content.length, 0) / 4)),
      tokensOut: Math.ceil(content.length / 4),
    };
  },

  async streamChatResponse(
    input: ChatGenerationInput,
    cfg: ProviderRuntimeConfig,
    onChunk: (chunk: string) => void,
  ): Promise<ChatGenerationResult> {
    const full = await this.generateChatResponse(input, cfg);
    const parts = full.content.match(/(\s+|\S+)/g) || [full.content];
    for (let i = 0; i < parts.length; i += 24) {
      if (input.signal?.aborted) break;
      onChunk(parts.slice(i, i + 24).join(''));
      await new Promise((r) => setTimeout(r, 10));
    }
    return full;
  },

  async generateBlueprint(project: ProjectContext): Promise<GeneratedBlueprintBundle> {
    return buildBlueprint(project);
  },

  async testConnection() {
    return {
      ok: true,
      latencyMs: 2,
      message: 'Offline Architect Engine is ready (local deterministic reasoning).',
      model: 'architect-v3',
    };
  },
};
