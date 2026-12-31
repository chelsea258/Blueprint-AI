import { v4 as uuidv4 } from 'uuid';
import { db } from '../lib/dataStore.js';
import { sha256 } from '../lib/crypto.js';
import { ForbiddenError, NotFoundError } from '../lib/errors.js';
import { getAIProvider, resolveRuntimeConfig } from '../providers/registry.js';
import type { AIProviderType, ArchitectureMessageRecord, ArchitectureSessionRecord, Role } from '../models/types.js';
import { logActivity } from './activity.service.js';

export function listSessionsForUser(userId: string) {
  return db.data.architectureSessions
    .filter((s) => s.userId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((s) => {
      const msgs = db.data.architectureMessages.filter((m) => m.sessionId === s.id);
      const project = s.projectId ? db.data.projects.find((p) => p.id === s.projectId) : null;
      return {
        ...s,
        projectName: project?.name || null,
        messageCount: msgs.length,
        lastMessagePreview: msgs[msgs.length - 1]?.content.slice(0, 120) || 'Start discussing your architecture…',
      };
    });
}

export function createSession(
  userId: string,
  input: { title?: string; projectId?: string | null; provider?: AIProviderType },
) {
  const user = db.data.users.find((u) => u.id === userId);
  const now = new Date().toISOString();
  const project = input.projectId ? db.data.projects.find((p) => p.id === input.projectId && p.ownerId === userId) : null;

  const session: ArchitectureSessionRecord = {
    id: uuidv4(),
    projectId: project?.id || null,
    userId,
    title: input.title || (project ? `${project.name} Architecture` : 'New Architecture Session'),
    contextJson: project ? { projectName: project.name, domain: project.domain } : {},
    providerUsed: input.provider || user?.preferredProvider || 'OFFLINE',
    createdAt: now,
    updatedAt: now,
  };
  db.data.architectureSessions.push(session);

  // Welcome architect message
  db.data.architectureMessages.push({
    id: uuidv4(),
    sessionId: session.id,
    role: 'ASSISTANT',
    content: project
      ? `Welcome to the **Architecture Session** for **${project.name}** (${project.domain}).\n\nI have loaded your project context and am ready to think like your Solution Architect, Technical Lead, and Systems Analyst. Ask me to evaluate **tech stacks**, compare **databases**, harden **security & 2FA**, model **100k-user scaling**, or critique **tradeoffs**.`
      : `Welcome to **Blueprint AI Architecture Session**. Describe the software system you want to design — its users, scale, budget, compliance needs, or technical constraints — and I will walk through structured reasoning before recommending an architecture.`,
    reasoningTrace: null,
    tokenCount: null,
    model: null,
    isEdited: false,
    createdAt: now,
    updatedAt: now,
  });

  logActivity(userId, 'session.created', 'session', `Started architecture session "${session.title}"`, project?.id || null);
  db.save();
  return getSessionWithMessages(session.id, userId, user?.role || 'USER');
}

export function getSessionWithMessages(sessionId: string, userId: string, role: Role) {
  const session = db.data.architectureSessions.find((s) => s.id === sessionId);
  if (!session) throw new NotFoundError('Architecture session not found');
  if (session.userId !== userId && role !== 'ADMIN') {
    throw new ForbiddenError('Access denied');
  }
  const messages = db.data.architectureMessages
    .filter((m) => m.sessionId === session.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const project = session.projectId ? db.data.projects.find((p) => p.id === session.projectId) || null : null;
  return { session, messages, project };
}

export function deleteSession(sessionId: string, userId: string, role: Role) {
  const { session } = getSessionWithMessages(sessionId, userId, role);
  db.data.architectureSessions = db.data.architectureSessions.filter((s) => s.id !== session.id);
  db.data.architectureMessages = db.data.architectureMessages.filter((m) => m.sessionId !== session.id);
  db.save();
}

export function editMessage(sessionId: string, messageId: string, userId: string, role: Role, content: string) {
  getSessionWithMessages(sessionId, userId, role);
  const msg = db.data.architectureMessages.find((m) => m.id === messageId && m.sessionId === sessionId);
  if (!msg) throw new NotFoundError('Message not found');
  msg.content = content;
  msg.isEdited = true;
  msg.updatedAt = new Date().toISOString();
  db.save();
  return msg;
}

export async function runStreamingSessionTurn(
  sessionId: string,
  userId: string,
  role: Role,
  input: { content: string; mode?: 'standard' | 'continue' | 'regenerate'; targetMessageId?: string; provider?: AIProviderType },
  signal: AbortSignal,
  onEvent: (event: string, data: unknown) => void,
  loginSessionId?: string,
) {
  const { session, messages, project } = getSessionWithMessages(sessionId, userId, role);
  const providerType = input.provider || session.providerUsed || 'OFFLINE';
  const provider = getAIProvider(providerType);
  const runtimeCfg = resolveRuntimeConfig(userId, providerType, loginSessionId);
  session.providerUsed = providerType;

  let userMsg: ArchitectureMessageRecord | null = null;
  if (input.mode === 'standard') {
    const now = new Date().toISOString();
    userMsg = {
      id: uuidv4(),
      sessionId: session.id,
      role: 'USER',
      content: input.content,
      reasoningTrace: null,
      tokenCount: Math.ceil(input.content.length / 4),
      model: null,
      isEdited: false,
      createdAt: now,
      updatedAt: now,
    };
    db.data.architectureMessages.push(userMsg);
    onEvent('user_message', userMsg);
  } else if (input.mode === 'regenerate' && input.targetMessageId) {
    db.data.architectureMessages = db.data.architectureMessages.filter((m) => m.id !== input.targetMessageId);
  }

  const history = db.data.architectureMessages
    .filter((m) => m.sessionId === session.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .slice(-16)
    .map((m) => ({
      role: (m.role === 'USER' ? 'user' : m.role === 'ASSISTANT' ? 'assistant' : 'system') as 'user' | 'assistant' | 'system',
      content: m.content,
    }));

  if (input.mode === 'continue') {
    history.push({ role: 'user', content: input.content || 'Continue your previous architectural analysis.' });
  }

  const assistantId = uuidv4();
  onEvent('start', { messageId: assistantId, provider: providerType, model: runtimeCfg.model || provider.defaultModel });

  const startedAt = Date.now();
  let accumulated = '';
  const result = await provider.streamChatResponse(
    {
      messages: history,
      projectContext: project
        ? {
            name: project.name,
            description: project.description,
            ideaPrompt: project.ideaPrompt,
            domain: project.domain,
              tags: project.tags,
              ...project.metadata,
          }
        : null,
      mode: input.mode,
      signal,
    },
    runtimeCfg,
    (chunk) => {
      accumulated += chunk;
      onEvent('chunk', { text: chunk });
    },
  );

  const now = new Date().toISOString();
  const assistantMsg: ArchitectureMessageRecord = {
    id: assistantId,
    sessionId: session.id,
    role: 'ASSISTANT',
    content: accumulated || result.content,
    reasoningTrace: result.reasoningTrace,
    tokenCount: result.tokensOut,
    model: result.model,
    isEdited: false,
    createdAt: now,
    updatedAt: now,
  };
  db.data.architectureMessages.push(assistantMsg);
  session.updatedAt = now;
  if (messages.length <= 1 && input.mode === 'standard') {
    session.title = input.content.slice(0, 56) + (input.content.length > 56 ? '…' : '');
  }

  db.data.promptLogs.unshift({
    id: uuidv4(),
    userId,
    projectId: session.projectId,
    provider: providerType,
    model: result.model,
    operation: `session.${input.mode || 'standard'}`,
    promptHash: sha256(input.content).slice(0, 16),
    tokensIn: result.tokensIn,
    tokensOut: result.tokensOut,
    latencyMs: Date.now() - startedAt,
    status: 'success',
    error: null,
    createdAt: now,
  });
  db.save();

  onEvent('done', { message: assistantMsg, sessionTitle: session.title });
}
