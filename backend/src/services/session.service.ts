import { discover } from '../providers/assessment.js';
import { generateBlueprintForProject } from './blueprint.service.js';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../lib/dataStore.js';
import { sha256 } from '../lib/crypto.js';
import { ForbiddenError, NotFoundError } from '../lib/errors.js';
import { getAIProvider, resolveRuntimeConfig } from '../providers/registry.js';
import type {
  AIProviderType,
  ArchitectureMessageRecord,
  ArchitectureSessionRecord,
  Role,
} from '../models/types.js';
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
        lastMessagePreview:
          msgs[msgs.length - 1]?.content.slice(0, 120) || 'Start discussing your architecture…',
      };
    });
}

export function createSession(
  userId: string,
  input: { title?: string; projectId?: string | null; provider?: AIProviderType },
) {
  const user = db.data.users.find((u) => u.id === userId);
  const now = new Date().toISOString();
  const project = input.projectId
    ? db.data.projects.find((p) => p.id === input.projectId && p.ownerId === userId)
    : null;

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

  logActivity(
    userId,
    'session.created',
    'session',
    `Started architecture session "${session.title}"`,
    project?.id || null,
  );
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

export function editMessage(
  sessionId: string,
  messageId: string,
  userId: string,
  role: Role,
  content: string,
) {
  getSessionWithMessages(sessionId, userId, role);
  const msg = db.data.architectureMessages.find((m) => m.id === messageId && m.sessionId === sessionId);
  if (!msg) throw new NotFoundError('Message not found');
  msg.content = content;
  msg.isEdited = true;
  msg.updatedAt = new Date().toISOString();
  db.save();
  return msg;
}

const activeTurns = new Set<string>();
export async function runStreamingSessionTurn(...args: Parameters<typeof streamTurn>) {
  const [sessionId] = args;
  if (activeTurns.has(sessionId)) throw new Error('A turn is already running in this session.');
  activeTurns.add(sessionId);
  try {
    return await streamTurn(...args);
  } finally {
    activeTurns.delete(sessionId);
  }
}

async function streamTurn(
  sessionId: string,
  userId: string,
  role: Role,
  input: {
    content: string;
    mode?: 'standard' | 'continue' | 'regenerate';
    targetMessageId?: string;
    provider?: AIProviderType;
  },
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
  signal.throwIfAborted();
  if (!input.mode || input.mode === 'standard') {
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
    db.data.architectureMessages = db.data.architectureMessages.filter(
      (m) => m.sessionId !== session.id || m.role !== 'ASSISTANT' || m.id !== input.targetMessageId,
    );
  }

  const history = db.data.architectureMessages
    .filter((m) => m.sessionId === session.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .slice(-16)
    .map((m) => ({
      role: (m.role === 'USER' ? 'user' : m.role === 'ASSISTANT' ? 'assistant' : 'system') as
        | 'user'
        | 'assistant'
        | 'system',
      content: m.content,
    }));

  if (input.mode === 'continue') {
    history.push({
      role: 'user',
      content: input.content || 'Continue your previous architectural analysis.',
    });
  }

  const turns = db.data.architectureMessages.filter((m) => m.sessionId === session.id && m.role === 'USER');
  const brief = [project?.ideaPrompt, ...turns.map((m) => m.content)].filter(Boolean).join('\n');
  const facts = discover({
    name: project?.name || session.title,
    ideaPrompt: brief,
    description: project?.description || '',
    domain: project?.domain || '',
    tags: project?.tags,
    ...project?.metadata,
  });
  const alreadyGenerated = db.data.projects.some((p) => p.id === session.contextJson.generatedProjectId);
  const ready =
    turns.length > 0 &&
    session.userId === userId &&
    !alreadyGenerated &&
    (facts.confidence >= 90 || facts.criticalQuestions.length === 0);
  const checks = [
    { label: 'Requirements', complete: facts.domain.name !== 'General' || facts.definedWorkflow },
    {
      label: 'Constraints',
      complete: facts.budget !== undefined || facts.local || Boolean(project?.metadata.budget),
    },
    {
      label: 'Security',
      complete:
        !facts.regulated || facts.has(/residency|jurisdiction|data region|stored in|hosted in|must stay in/i),
    },
    { label: 'Storage', complete: !facts.offline || facts.local || facts.has(/sync|conflict/i) },
    {
      label: 'Scalability',
      complete: Boolean(facts.users && (facts.local || facts.concurrent || facts.traffic)),
    },
  ];

  const assistantId = uuidv4();
  onEvent('start', {
    messageId: assistantId,
    provider: providerType,
    model: runtimeCfg.model || provider.defaultModel,
  });

  const startedAt = Date.now();
  let accumulated = '';
  const result = await provider.streamChatResponse(
    {
      messages: history,
      generating: ready,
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
  if (messages.length <= 1 && (!input.mode || input.mode === 'standard')) {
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

  if (ready) {
    signal.throwIfAborted();
    const progress = {
      confidence: facts.confidence,
      checks,
      completed: [] as string[],
      current: 'Architecture recommendation',
    };
    onEvent('generation', { ...progress });
    const existing = project && db.data.blueprints.some((bp) => bp.projectId === project.id);
    const target =
      project && !existing
        ? project.id
        : {
            name: project ? (project.name + ' — architecture draft').slice(0, 120) : session.title,
            description: project?.description,
            ideaPrompt: brief,
            domain: project?.domain || facts.domain.name,
            metadata: project?.metadata,
            tags: project?.tags,
          };
    const workspace = await generateBlueprintForProject(target, userId, role, providerType, loginSessionId, {
      brief,
      signal,
      beforeSave() {
        if (
          !db.data.architectureSessions.includes(session) ||
          (typeof target === 'string' && db.data.blueprints.some((bp) => bp.projectId === target))
        ) {
          throw new Error('The session or target changed. Please retry.');
        }
      },
      progress(stage, complete) {
        if (complete) progress.completed = [...progress.completed, stage];
        progress.current = complete ? '' : stage;
        onEvent('generation', { ...progress });
      },
    });
    const id = workspace.project.id;
    session.projectId ??= id;
    const findings = workspace.analysis!.reviewJson.weaknesses;
    session.contextJson.generatedProjectId = id;
    session.contextJson.generation = {
      ...progress,
      confidence: workspace.blueprint!.confidenceScore,
      projectId: id,
      issues: findings.length,
    };
    assistantMsg.content +=
      '\n\n**Architecture generated** · ' +
      workspace.sections.length +
      ' sections · ' +
      workspace.diagrams.length +
      ' diagrams · ' +
      findings.length +
      ' review findings.\n\n[Open architecture](/projects/' +
      id +
      '?tab=sections) · [Review findings](/projects/' +
      id +
      '?tab=review) · [Developer package](/projects/' +
      id +
      '?tab=devpackage) · [Export](/projects/' +
      id +
      '?tab=exports)';
    db.save();
    onEvent('generation', session.contextJson.generation);
  }

  onEvent('done', { message: assistantMsg, sessionTitle: session.title });
}
