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
async function callRemoteCompletion(provider, messages, cfg, signal) {
    const model = cfg.model || getDefaultModel(provider);
    if (provider === 'OPENAI' || provider === 'AZURE_OPENAI' || provider === 'LM_STUDIO') {
        const baseUrl = provider === 'AZURE_OPENAI'
            ? `${(cfg.baseUrl || '').replace(/\/$/, '')}/openai/deployments/${cfg.deploymentName || model}/chat/completions?api-version=2024-08-01-preview`
            : provider === 'LM_STUDIO'
                ? `${(cfg.baseUrl || 'http://localhost:1234/v1').replace(/\/$/, '')}/chat/completions`
                : `${(cfg.baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '')}/chat/completions`;
        const headers = { 'Content-Type': 'application/json' };
        if (provider === 'AZURE_OPENAI') {
            headers['api-key'] = cfg.apiKey || '';
        }
        else if (cfg.apiKey) {
            headers.Authorization = `Bearer ${cfg.apiKey}`;
        }
        const res = await fetch(baseUrl, {
            method: 'POST',
            headers,
            signal,
            body: JSON.stringify({
                model,
                messages,
                temperature: 0.35,
            }),
        });
        if (!res.ok) {
            const body = await res.text().catch(() => '');
            throw new Error(`${provider} API error (${res.status}): ${body.slice(0, 200)}`);
        }
        const data = (await res.json());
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
            const body = await res.text().catch(() => '');
            throw new Error(`Anthropic API error (${res.status}): ${body.slice(0, 200)}`);
        }
        const data = (await res.json());
        return {
            text: data?.content?.[0]?.text || '',
            model: data?.model || model,
            tokensIn: data?.usage?.input_tokens || 200,
            tokensOut: data?.usage?.output_tokens || 200,
        };
    }
    if (provider === 'GEMINI') {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey || '')}`;
        const contents = messages
            .filter((m) => m.role !== 'system')
            .map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
        }));
        const systemText = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal,
            body: JSON.stringify({
                systemInstruction: systemText ? { parts: [{ text: systemText }] } : undefined,
                contents,
                generationConfig: { temperature: 0.35 },
            }),
        });
        if (!res.ok) {
            const body = await res.text().catch(() => '');
            throw new Error(`Gemini API error (${res.status}): ${body.slice(0, 200)}`);
        }
        const data = (await res.json());
        return {
            text: data?.candidates?.[0]?.content?.parts?.[0]?.text || '',
            model,
            tokensIn: data?.usageMetadata?.promptTokenCount || 200,
            tokensOut: data?.usageMetadata?.candidatesTokenCount || 200,
        };
    }
    // OLLAMA
    const res = await fetch(`${(cfg.baseUrl || 'http://localhost:11434').replace(/\/$/, '')}/api/chat`, {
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
        const body = await res.text().catch(() => '');
        throw new Error(`Ollama API error (${res.status}): ${body.slice(0, 200)}`);
    }
    const data = (await res.json());
    return {
        text: data?.message?.content || '',
        model: data?.model || model,
        tokensIn: data?.prompt_eval_count || 150,
        tokensOut: data?.eval_count || 200,
    };
}
function getDefaultModel(provider) {
    switch (provider) {
        case 'OPENAI': return 'gpt-4o-mini';
        case 'ANTHROPIC': return 'claude-3-5-sonnet-latest';
        case 'GEMINI': return 'gemini-2.0-flash';
        case 'AZURE_OPENAI': return 'gpt-4o';
        case 'OLLAMA': return 'llama3.1';
        case 'LM_STUDIO': return 'local-model';
        default: return 'architect-rule-engine-v2';
    }
}
export function createRemoteProvider(type, displayName) {
    const defaultModel = getDefaultModel(type);
    const requiresKey = type === 'OPENAI' || type === 'ANTHROPIC' || type === 'GEMINI' || type === 'AZURE_OPENAI';
    return {
        type,
        displayName,
        defaultModel,
        async generateChatResponse(input, cfg) {
            if (requiresKey && !cfg.apiKey) {
                const fallback = await offlineRuleEngine.generateChatResponse(input, cfg);
                return {
                    ...fallback,
                    content: `> **Provider Notice:** ${displayName} API key is not configured. Using the built-in Offline Solution Architect Rule Engine instead.\n\n${fallback.content}`,
                };
            }
            const systemMessages = [
                {
                    role: 'system',
                    content: input.projectContext
                        ? `${SYSTEM_ARCHITECT_PROMPT}\n\nActive Project Context:\n- Name: ${input.projectContext.name}\n- Domain: ${input.projectContext.domain}\n- Idea: ${input.projectContext.ideaPrompt}`
                        : SYSTEM_ARCHITECT_PROMPT,
                },
            ];
            const userText = input.messages[input.messages.length - 1]?.content || '';
            const result = await callRemoteCompletion(type, [...systemMessages, ...input.messages.filter((m) => m.role !== 'system')], cfg, input.signal);
            const reasoningTrace = buildOfflineReasoningTrace(userText, input.projectContext);
            return {
                content: result.text,
                reasoningTrace,
                model: result.model,
                tokensIn: result.tokensIn,
                tokensOut: result.tokensOut,
            };
        },
        async streamChatResponse(input, cfg, onChunk) {
            const full = await this.generateChatResponse(input, cfg);
            const tokens = full.content.match(/(\s+|\S+)/g) || [full.content];
            for (let i = 0; i < tokens.length; i += 3) {
                if (input.signal?.aborted)
                    break;
                onChunk(tokens.slice(i, i + 3).join(''));
                await new Promise((r) => setTimeout(r, 12));
            }
            return full;
        },
        async generateBlueprint(project, cfg) {
            // Structured 17-section blueprints use deterministic schema validation backed by the architect engine;
            // when a remote provider key is configured, we enrich the executive summary & reasoning with the live LLM.
            const bundle = await offlineRuleEngine.generateBlueprint(project, cfg);
            if (requiresKey && !cfg.apiKey) {
                return bundle;
            }
            try {
                const res = await callRemoteCompletion(type, [
                    { role: 'system', content: SYSTEM_ARCHITECT_PROMPT },
                    {
                        role: 'user',
                        content: `Provide a crisp 2-paragraph senior architectural executive assessment for "${project.name}" (${project.domain}): ${project.ideaPrompt}. Include key tradeoff justification and risk callout.`,
                    },
                ], cfg);
                if (res.text.trim()) {
                    bundle.sections[0].content = `${res.text.trim()}\n\n---\n\n${bundle.sections[0].content}`;
                }
            }
            catch {
                // Keep deterministic engineering bundle intact if remote call fails
            }
            return bundle;
        },
        async testConnection(cfg) {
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
                const res = await callRemoteCompletion(type, [{ role: 'user', content: 'Respond with exactly: OK' }], cfg);
                return {
                    ok: true,
                    latencyMs: Date.now() - start,
                    message: `Connected to ${displayName} (${res.model})`,
                    model: res.model,
                };
            }
            catch (err) {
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
//# sourceMappingURL=remoteProviders.js.map