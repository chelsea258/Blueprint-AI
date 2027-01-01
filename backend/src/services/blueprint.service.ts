import { expandArchitecture, type GenerationControl } from '../providers/architectureDocument.js';
import { assess } from '../providers/assessment.js';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../lib/dataStore.js';
import { sha256 } from '../lib/crypto.js';
import { NotFoundError } from '../lib/errors.js';
import { getAIProvider, resolveRuntimeConfig } from '../providers/registry.js';
import { enqueueJob } from '../jobs/queue.js';
import type { AIProviderType, Role } from '../models/types.js';
import { createNotification, logActivity } from './activity.service.js';
import { draftProject, getOwnedProject, saveNewProject } from './project.service.js';

export function getBlueprintWorkspace(projectId: string, userId: string, role: Role) {
  const project = getOwnedProject(projectId, userId, role);
  const requirements = db.data.requirementSets.find((r) => r.projectId === project.id) || null;
  const blueprint = db.data.blueprints.find((b) => b.projectId === project.id) || null;
  const sections = blueprint
    ? db.data.blueprintSections
        .filter((s) => s.blueprintId === blueprint.id)
        .sort((a, b) => a.sectionNo - b.sectionNo)
    : [];
  const versions = blueprint
    ? db.data.blueprintVersions
        .filter((v) => v.blueprintId === blueprint.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 40)
    : [];
  const analysis = db.data.analyses.find((a) => a.projectId === project.id) || null;
  const adrs = db.data.adrs.filter((a) => a.projectId === project.id);
  const diagrams = db.data.diagrams.filter((d) => d.projectId === project.id);
  const developerPackage = db.data.developerPackages.find((d) => d.projectId === project.id) || null;
  const exportJobs = db.data.exportJobs
    .filter((e) => e.projectId === project.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 20);
  const sessions = db.data.architectureSessions
    .filter((s) => s.projectId === project.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return {
    project,
    requirements,
    blueprint,
    sections,
    versions,
    analysis,
    adrs,
    diagrams,
    developerPackage,
    exportJobs,
    sessions,
  };
}

export async function generateBlueprintForProject(
  projectId: string | Parameters<typeof draftProject>[1],
  userId: string,
  role: Role,
  requestedProvider?: AIProviderType,
  loginSessionId?: string,
  generation?: GenerationControl & { beforeSave?: () => void; brief?: string },
) {
  const project =
    typeof projectId === 'string'
      ? getOwnedProject(projectId, userId, role)
      : draftProject(userId, projectId);
  const user = db.data.users.find((u) => u.id === userId);
  const providerType = requestedProvider || user?.preferredProvider || 'OFFLINE';
  const provider = getAIProvider(providerType);
  const runtimeCfg = resolveRuntimeConfig(userId, providerType, loginSessionId);

  const extended =
    generation ||
    db.data.blueprints.some(
      (bp) =>
        bp.projectId === project.id &&
        db.data.blueprintSections.some((sec) => sec.blueprintId === bp.id && sec.sectionNo === 52),
    );
  const startedAt = Date.now();
  const { result: bundle } = await enqueueJob(
    'blueprint-generation',
    userId,
    { projectId: project.id, provider: providerType },
    async () => {
      const context = {
        name: project.name,
        description: project.description,
        ideaPrompt: project.ideaPrompt,
        domain: project.domain,
        tags: project.tags,
        ...project.metadata,
      };
      if (generation?.brief) context.ideaPrompt = generation.brief;
      const draft = await provider.generateBlueprint(context, { ...runtimeCfg, signal: generation?.signal });
      return extended ? expandArchitecture(draft, assess(context), generation) : draft;
    },
  );

  if (!bundle) {
    throw new Error('Blueprint generation did not return an output bundle');
  }

  const now = new Date().toISOString();

  generation?.signal?.throwIfAborted();
  generation?.beforeSave?.();
  if (typeof projectId !== 'string') saveNewProject(project);
  else if (generation?.brief) project.ideaPrompt = generation.brief;

  // Upsert requirements
  db.data.requirementSets = db.data.requirementSets.filter((r) => r.projectId !== project.id);
  db.data.requirementSets.push({
    id: uuidv4(),
    projectId: project.id,
    structuredJson: bundle.requirements,
    summary: bundle.requirementsSummary,
    createdAt: now,
    updatedAt: now,
  });

  // Upsert blueprint & sections
  let blueprint = db.data.blueprints.find((b) => b.projectId === project.id);
  if (!blueprint) {
    blueprint = {
      id: uuidv4(),
      projectId: project.id,
      version: 1,
      confidenceScore: bundle.confidenceScore,
      providerUsed: providerType,
      reasoningTrace: bundle.reasoningTrace,
      status: 'in_review',
      createdAt: now,
      updatedAt: now,
    };
    db.data.blueprints.push(blueprint);
  } else {
    blueprint.version += 1;
    blueprint.confidenceScore = bundle.confidenceScore;
    blueprint.providerUsed = providerType;
    blueprint.reasoningTrace = bundle.reasoningTrace;
    blueprint.status = 'in_review';
    blueprint.updatedAt = now;
  }

  // Replace sections & capture version snapshot
  db.data.blueprintSections = db.data.blueprintSections.filter((s) => s.blueprintId !== blueprint!.id);
  for (const sec of bundle.sections) {
    db.data.blueprintSections.push({
      id: uuidv4(),
      blueprintId: blueprint.id,
      ...sec,
      version: blueprint.version,
      createdAt: now,
      updatedAt: now,
    });
  }

  db.data.blueprintVersions.unshift({
    id: uuidv4(),
    blueprintId: blueprint.id,
    version: blueprint.version,
    sectionNo: null,
    note: `Blueprint with executive assessment by ${provider.displayName}`,
    snapshot: { sectionsCount: bundle.sections.length },
    createdById: userId,
    createdAt: now,
  });

  // Replace analysis
  db.data.analyses = db.data.analyses.filter((a) => a.projectId !== project.id);
  db.data.analyses.push({
    id: uuidv4(),
    projectId: project.id,
    ...bundle.analysis,
    createdAt: now,
    updatedAt: now,
  });

  // Replace ADRs
  db.data.adrs = db.data.adrs.filter((a) => a.projectId !== project.id);
  for (const adr of bundle.adrs) {
    db.data.adrs.push({
      id: uuidv4(),
      projectId: project.id,
      ...adr,
      createdAt: now,
      updatedAt: now,
    });
  }

  // Replace diagrams
  db.data.diagrams = db.data.diagrams.filter((d) => d.projectId !== project.id);
  for (const d of bundle.diagrams) {
    db.data.diagrams.push({
      id: uuidv4(),
      projectId: project.id,
      ...d,
      createdAt: now,
      updatedAt: now,
    });
  }

  // Replace developer package
  db.data.developerPackages = db.data.developerPackages.filter((p) => p.projectId !== project.id);
  db.data.developerPackages.push({
    id: uuidv4(),
    projectId: project.id,
    ...bundle.developerPackage,
    createdAt: now,
    updatedAt: now,
  });

  // Advance project progress to review / ready
  project.status = project.status === 'COMPLETED' ? 'COMPLETED' : 'REVIEW';
  project.currentStage = project.status === 'COMPLETED' ? 'COMPLETION' : 'REVIEW';
  project.progress = Math.max(project.progress, 75);
  project.updatedAt = now;

  // Record prompt telemetry
  db.data.promptLogs.unshift({
    id: uuidv4(),
    userId,
    projectId: project.id,
    provider: providerType,
    model: runtimeCfg.model || provider.defaultModel,
    operation: 'blueprint.generate',
    promptHash: sha256(project.ideaPrompt).slice(0, 16),
    tokensIn: Math.ceil(project.ideaPrompt.length / 4) + 320,
    tokensOut: 4200,
    latencyMs: Date.now() - startedAt,
    status: 'success',
    error: null,
    createdAt: now,
  });
  if (db.data.promptLogs.length > 500) db.data.promptLogs.length = 500;

  logActivity(
    userId,
    'blueprint.generated',
    'blueprint',
    `Generated ${bundle.sections.length}-section blueprint v${blueprint.version} for "${project.name}" (confidence ${blueprint.confidenceScore}/100)`,
    project.id,
  );
  createNotification(
    userId,
    'success',
    'Blueprint ready for review',
    `"${project.name}" generated with ${bundle.sections.length} sections, ${bundle.diagrams.length} diagrams, ${bundle.adrs.length} ADRs, and full Developer Package.`,
    `/projects/${project.id}`,
  );
  db.save();

  return getBlueprintWorkspace(project.id, userId, role);
}

export function updateBlueprintSection(
  projectId: string,
  sectionNo: number,
  userId: string,
  role: Role,
  input: { title?: string; content: string; summary?: string; note?: string },
) {
  const project = getOwnedProject(projectId, userId, role);
  const blueprint = db.data.blueprints.find((b) => b.projectId === project.id);
  if (!blueprint) throw new NotFoundError('Blueprint not yet generated for this project');

  const section = db.data.blueprintSections.find(
    (s) => s.blueprintId === blueprint.id && s.sectionNo === sectionNo,
  );
  if (!section) throw new NotFoundError(`Section ${sectionNo} not found`);

  const now = new Date().toISOString();
  // Save previous snapshot before updating
  db.data.blueprintVersions.unshift({
    id: uuidv4(),
    blueprintId: blueprint.id,
    version: section.version,
    sectionNo: section.sectionNo,
    note: input.note || `Edited Section ${section.sectionNo}: ${section.title}`,
    snapshot: {
      sectionNo: section.sectionNo,
      title: section.title,
      content: section.content,
    },
    createdById: userId,
    createdAt: now,
  });

  if (input.title) section.title = input.title;
  section.content = input.content;
  if (section.confidenceScore !== undefined) {
    // Keep structured exports aligned with Markdown edits, including version restores.
    const [summary, reasoning, design, tradeoffs, notes] = input.content.split(
      /\n\n### (?:Reasoning|Design|Trade-offs|Implementation notes)\n\n/,
    );
    section.summary = summary.slice(0, 500);
    section.reasoning = reasoning ?? '';
    section.design = design ?? input.content;
    section.tradeoffs = tradeoffs ?? '';
    section.implementationNotes = notes?.split('\n\n**Confidence**')[0] ?? '';
  }
  if (input.summary) section.summary = input.summary;
  section.version += 1;
  section.updatedAt = now;
  blueprint.updatedAt = now;
  project.updatedAt = now;
  db.save();

  return section;
}

export function restoreBlueprintVersion(projectId: string, versionId: string, userId: string, role: Role) {
  const project = getOwnedProject(projectId, userId, role);
  const blueprint = db.data.blueprints.find((b) => b.projectId === project.id);
  if (!blueprint) throw new NotFoundError('Blueprint not found');

  const ver = db.data.blueprintVersions.find((v) => v.id === versionId && v.blueprintId === blueprint.id);
  if (!ver || !ver.snapshot.sectionNo || !ver.snapshot.content) {
    throw new NotFoundError('Restorable section snapshot not found');
  }

  return updateBlueprintSection(projectId, ver.snapshot.sectionNo, userId, role, {
    title: ver.snapshot.title,
    content: ver.snapshot.content,
    note: `Restored from version v${ver.version}`,
  });
}

export function updateBlueprintDiagram(
  projectId: string,
  diagramId: string,
  userId: string,
  role: Role,
  input: { title?: string; description?: string; mermaidCode: string },
) {
  const project = getOwnedProject(projectId, userId, role);
  const diagram = db.data.diagrams.find((d) => d.id === diagramId && d.projectId === project.id);
  if (!diagram) throw new NotFoundError('Diagram not found');

  if (input.title) diagram.title = input.title;
  if (input.description !== undefined) diagram.description = input.description;
  diagram.mermaidCode = input.mermaidCode;
  diagram.updatedAt = new Date().toISOString();
  project.updatedAt = diagram.updatedAt;
  db.save();
  return diagram;
}
