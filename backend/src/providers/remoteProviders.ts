import { AppError, BadRequestError } from '../lib/errors.js';
import type { AIProviderType, ReasoningStep } from '../models/types.js';
import type {
  AIProvider,
  ChatGenerationInput,
  ChatGenerationResult,
  GeneratedBlueprintBundle,
  ProjectContext,
  ProviderRuntimeConfig,
} from './types.js';
import { buildOfflineReasoningTrace, offlineRuleEngine } from './offlineRuleEngine.js';

const SYSTEM_ARCHITECT_PROMPT = `You are Blueprint AI, a principal Software Solution Architect, Technical Lead, and Systems Analyst combined.
Think systematically before answering:
1. Requirement Analysis
2. Architecture Evaluation
3. Technology Comparison
4. Database Comparison
5. Security Analysis (including 2FA & OWASP Top 10)
6. Performance Analysis
7. Cost Analysis
8. Risk Analysis
9. Tradeoffs
10. Recommendation
11. Confidence Score

Never recommend a technology without explicit justification and tradeoffs. Format responses in crisp, structured Markdown with concrete engineering guidance.`;

async function callRemoteCompletion(...args: Parameters<typeof requestCompletion>) {
  const [provider, , cfg, signal] = args;
  if (provider !== 'OLLAMA' && provider !== 'LM_STUDIO' && !cfg.apiKey) {
    throw new BadRequestError('Configure the ' + provider + ' API key in Settings > AI Providers.');
  }
  if (provider === 'AZURE_OPENAI' && (!cfg.baseUrl || cfg.baseUrl.includes('your-resource') || !cfg.deploymentName)) {
    throw new BadRequestError('Enter your Azure resource endpoint and deployment name in Settings > AI Providers.');
  }
  try {
    const timeout = AbortSignal.timeout(90000);
    const result = await requestCompletion(provider, args[1], cfg, signal ? AbortSignal.any([signal, timeout]) : timeout);
    if (!result.text.trim()) throw new AppError(provider + ' returned no text. Check the model and prompt.', 502);
    return result;
  } catch (err) {
    if (err instanceof AppError || signal?.aborted) throw err;
    throw new AppError('Cannot reach ' + provider + '. Check the endpoint from the backend server.', 502);
  }
}

async function requestCompletion(
  provider: AIProviderType,
  messages: { role: 'user' | 'assistant' | 'system'; content: string }[],
  cfg: ProviderRuntimeConfig,
  signal?: AbortSignal,
): Promise<{ text: string; model: string; tokensIn: number; tokensOut: number }> {
  const model = cfg.model || getDefaultModel(provider);

  if (provider === 'OPENAI' || provider === 'AZURE_OPENAI' || provider === 'LM_STUDIO') {
    const baseUrl =
      provider === 'AZURE_OPENAI'
        ? `${(cfg.baseUrl || '').replace(/\/$/, '')}/openai/v1/chat/completions`
        : provider === 'LM_STUDIO'
          ? `${(cfg.baseUrl || 'http://localhost:1234/v1').replace(/\/$/, '')}/chat/completions`
          : `${(cfg.baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '')}/chat/completions`;

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (provider === 'AZURE_OPENAI') {
      headers.Authorization = 'Bearer ' + cfg.apiKey;
    } else if (cfg.apiKey) {
      headers.Authorization = `Bearer ${cfg.apiKey}`;
    }

    const res = await fetch(baseUrl, {
      redirect: 'error',
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify({
        model: provider === 'AZURE_OPENAI' ? cfg.deploymentName : model,
        messages,
      }),
    });
    if (!res.ok) {
      throw new AppError(provider + ' returned HTTP ' + res.status + '. Check credentials, quota and model in AI Providers.', 502);
    }
    const data = (await res.json()) as any;
    return {
      text: data?.choices?.[0]?.message?.content || '',
      model: data?.model || model,
      tokensIn: data?.usage?.prompt_tokens || Math.ceil(JSON.stringify(messages).length / 4),
      tokensOut: data?.usage?.completion_tokens || 200,
    };
  }

  if (provider === 'ANTHROPIC') {
    const systemText = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
    const chatMessages = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({ role: m.role, content: m.content }));
    const res = await fetch(`${(cfg.baseUrl || 'https://api.anthropic.com').replace(/\/$/, '')}/v1/messages`, {
      redirect: 'error',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': cfg.apiKey || '',
        'anthropic-version': '2023-06-01',
      },
      signal,
      body: JSON.stringify({
        model,
        max_tokens: 2048,
        system: systemText,
        messages: chatMessages,
      }),
    });
    if (!res.ok) {
      throw new AppError(provider + ' returned HTTP ' + res.status + '. Check credentials, quota and model in AI Providers.', 502);
    }
    const data = (await res.json()) as any;
    return {
      text: data?.content?.[0]?.text || '',
      model: data?.model || model,
      tokensIn: data?.usage?.input_tokens || 200,
      tokensOut: data?.usage?.output_tokens || 200,
    };
  }

  if (provider === 'GEMINI') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const contents = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));
    const systemText = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
    const res = await fetch(url, {
      redirect: 'error',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg.apiKey || '' },
      signal,
      body: JSON.stringify({
        systemInstruction: systemText ? { parts: [{ text: systemText }] } : undefined,
        contents,
        generationConfig: { temperature: 0.35 },
      }),
    });
    if (!res.ok) {
      throw new AppError(provider + ' returned HTTP ' + res.status + '. Check credentials, quota and model in AI Providers.', 502);
    }
    const data = (await res.json()) as any;
    return {
      text: data?.candidates?.[0]?.content?.parts?.[0]?.text || '',
      model,
      tokensIn: data?.usageMetadata?.promptTokenCount || 200,
      tokensOut: data?.usageMetadata?.candidatesTokenCount || 200,
    };
  }

  // OLLAMA
  const res = await fetch(`${(cfg.baseUrl || 'http://localhost:11434').replace(/\/$/, '')}/api/chat`, {
      redirect: 'error',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      model,
      messages,
      stream: false,
    }),
  });
  if (!res.ok) {
    throw new AppError(provider + ' returned HTTP ' + res.status + '. Check credentials, quota and model in AI Providers.', 502);
  }
  const data = (await res.json()) as any;
  return {
    text: data?.message?.content || '',
    model: data?.model || model,
    tokensIn: data?.prompt_eval_count || 150,
    tokensOut: data?.eval_count || 200,
  };
}

function getDefaultModel(provider: AIProviderType): string {
  switch (provider) {
    case 'OPENAI': return 'gpt-4o-mini';
    case 'ANTHROPIC': return 'claude-sonnet-4-6';
    case 'GEMINI': return 'gemini-3.5-flash-lite';
    case 'AZURE_OPENAI': return 'gpt-4o';
    case 'OLLAMA': return 'llama3.1';
    case 'LM_STUDIO': return 'local-model';
    default: return 'architect-rule-engine-v2';
  }
}

export function createRemoteProvider(type: Exclude<AIProviderType, 'OFFLINE'>, displayName: string): AIProvider {
  const defaultModel = getDefaultModel(type);
  const requiresKey = type === 'OPENAI' || type === 'ANTHROPIC' || type === 'GEMINI' || type === 'AZURE_OPENAI';

  return {
    type,
    displayName,
    defaultModel,

    async generateChatResponse(input: ChatGenerationInput, cfg: ProviderRuntimeConfig): Promise<ChatGenerationResult> {
      const systemMessages: { role: 'system'; content: string }[] = [
        {
          role: 'system',
          content: input.projectContext
            ? `${SYSTEM_ARCHITECT_PROMPT}\n\nActive Project Context:\n- Name: ${input.projectContext.name}\n- Domain: ${input.projectContext.domain}\n- Idea: ${input.projectContext.ideaPrompt}`
            : SYSTEM_ARCHITECT_PROMPT,
        },
      ];
      const userText = input.messages[input.messages.length - 1]?.content || '';
      const result = await callRemoteCompletion(
        type,
        [...systemMessages, ...input.messages.filter((m) => m.role !== 'system')],
        cfg,
        input.signal,
      );
      const reasoningTrace: ReasoningStep[] = buildOfflineReasoningTrace(userText, input.projectContext);
      return {
        content: result.text,
        reasoningTrace,
        model: result.model,
        tokensIn: result.tokensIn,
        tokensOut: result.tokensOut,
      };
    },

    async streamChatResponse(
      input: ChatGenerationInput,
      cfg: ProviderRuntimeConfig,
      onChunk: (chunk: string) => void,
    ): Promise<ChatGenerationResult> {
      const full = await this.generateChatResponse(input, cfg);
      const tokens = full.content.match(/(\s+|\S+)/g) || [full.content];
      for (let i = 0; i < tokens.length; i += 3) {
        if (input.signal?.aborted) break;
        onChunk(tokens.slice(i, i + 3).join(''));
        await new Promise((r) => setTimeout(r, 12));
      }
      return full;
    },

    async generateBlueprint(project: ProjectContext, cfg: ProviderRuntimeConfig): Promise<GeneratedBlueprintBundle> {
      // Structured 17-section blueprints use deterministic schema validation backed by the architect engine;
      // when a remote provider key is configured, we enrich the executive summary & reasoning with the live LLM.
      const bundle = await offlineRuleEngine.generateBlueprint(project, cfg);
      const res = await callRemoteCompletion(
        type,
        [
          { role: 'system', content: SYSTEM_ARCHITECT_PROMPT },
          {
            role: 'user',
            content: `Provide a crisp 2-paragraph senior architectural executive assessment for "${project.name}" (${project.domain}): ${project.ideaPrompt}. Include key tradeoff justification and risk callout.`,
          },
        ],
        cfg,
      );
      bundle.sections[0].content = res.text.trim() + '\n\n---\n\n' + bundle.sections[0].content;
      return bundle;
    },

    async testConnection(cfg: ProviderRuntimeConfig) {
      const start = Date.now();
      if (requiresKey && !cfg.apiKey) {
        return {
          ok: false,
          latencyMs: Date.now() - start,
          message: `API key required for ${displayName}. Configure it in Settings → AI Providers.`,
          model: cfg.model || defaultModel,
        };
      }
      try {
        const res = await callRemoteCompletion(
          type,
          [{ role: 'user', content: 'Respond with exactly: OK' }],
          cfg,
        );
        return {
          ok: true,
          latencyMs: Date.now() - start,
          message: `Connected to ${displayName} (${res.model})`,
          model: res.model,
        };
      } catch (err) {
        return {
          ok: false,
          latencyMs: Date.now() - start,
          message: err instanceof Error ? err.message : 'Connection failed',
          model: cfg.model || defaultModel,
        };
      }
    },
  };
}
