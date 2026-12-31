import type { Request, Response } from 'express';
import {
  PROJECT_TEMPLATES,
  createProject,
  deleteProject,
  listProjectsForUser,
  updateProject,
} from '../services/project.service.js';
import {
  generateBlueprintForProject,
  getBlueprintWorkspace,
  restoreBlueprintVersion,
  updateBlueprintDiagram,
  updateBlueprintSection,
} from '../services/blueprint.service.js';
import { generateExportArtifact } from '../services/export.service.js';

export function listTemplatesHandler(_req: Request, res: Response) {
  res.json({ templates: PROJECT_TEMPLATES });
}

export function listProjectsHandler(req: Request, res: Response) {
  const result = listProjectsForUser(req.auth!.userId, req.auth!.role, {
    search: typeof req.query.search === 'string' ? req.query.search : undefined,
    filter: typeof req.query.filter === 'string' ? req.query.filter : undefined,
    domain: typeof req.query.domain === 'string' ? req.query.domain : undefined,
  });
  res.json(result);
}

export async function createProjectHandler(req: Request, res: Response) {
  const { autoGenerate, provider, ...input } = req.body;
  if (autoGenerate !== false) {
    const workspace = await generateBlueprintForProject(input, req.auth!.userId, req.auth!.role, provider, req.auth!.sessionId);
    res.status(201).json(workspace);
    return;
  }
  const project = createProject(req.auth!.userId, input);
  res.status(201).json({ project });
}

export function getBlueprintHandler(req: Request, res: Response) {
  const workspace = getBlueprintWorkspace(String(req.params.id), req.auth!.userId, req.auth!.role);
  res.json(workspace);
}

export function updateProjectHandler(req: Request, res: Response) {
  const project = updateProject(String(req.params.id), req.auth!.userId, req.auth!.role, req.body);
  res.json({ project });
}

export function deleteProjectHandler(req: Request, res: Response) {
  deleteProject(String(req.params.id), req.auth!.userId, req.auth!.role);
  res.status(204).send();
}

export async function generateBlueprintHandler(req: Request, res: Response) {
  const workspace = await generateBlueprintForProject(
    String(req.params.id),
    req.auth!.userId,
    req.auth!.role,
    req.body?.provider,
    req.auth!.sessionId,
  );
  res.json(workspace);
}

export function updateSectionHandler(req: Request, res: Response) {
  const sectionNo = Number(req.params.sectionNo);
  const section = updateBlueprintSection(
    String(req.params.id),
    sectionNo,
    req.auth!.userId,
    req.auth!.role,
    req.body,
  );
  res.json({ section });
}

export function restoreVersionHandler(req: Request, res: Response) {
  const section = restoreBlueprintVersion(
    String(req.params.id),
    String(req.params.versionId),
    req.auth!.userId,
    req.auth!.role,
  );
  res.json({ section });
}

export function updateDiagramHandler(req: Request, res: Response) {
  const diagram = updateBlueprintDiagram(
    String(req.params.id),
    String(req.params.diagramId),
    req.auth!.userId,
    req.auth!.role,
    req.body,
  );
  res.json({ diagram });
}

export async function exportProjectHandler(req: Request, res: Response) {
  const artifact = await generateExportArtifact(
    String(req.params.id),
    String(req.params.format),
    req.auth!.userId,
    req.auth!.role,
  );
  res.setHeader('Content-Type', artifact.mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${artifact.fileName}"`);
  res.setHeader('Content-Length', String(artifact.size));
  res.send(artifact.buffer);
}
