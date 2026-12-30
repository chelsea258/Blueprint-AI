import { PROJECT_TEMPLATES, createProject, deleteProject, listProjectsForUser, updateProject, } from '../services/project.service.js';
import { generateBlueprintForProject, getBlueprintWorkspace, restoreBlueprintVersion, updateBlueprintDiagram, updateBlueprintSection, } from '../services/blueprint.service.js';
import { generateExportArtifact } from '../services/export.service.js';
export function listTemplatesHandler(_req, res) {
    res.json({ templates: PROJECT_TEMPLATES });
}
export function listProjectsHandler(req, res) {
    const result = listProjectsForUser(req.auth.userId, req.auth.role, {
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        filter: typeof req.query.filter === 'string' ? req.query.filter : undefined,
        domain: typeof req.query.domain === 'string' ? req.query.domain : undefined,
    });
    res.json(result);
}
export async function createProjectHandler(req, res) {
    const { autoGenerate, ...input } = req.body;
    const project = createProject(req.auth.userId, input);
    if (autoGenerate !== false) {
        const workspace = await generateBlueprintForProject(project.id, req.auth.userId, req.auth.role);
        res.status(201).json(workspace);
        return;
    }
    res.status(201).json({ project });
}
export function getBlueprintHandler(req, res) {
    const workspace = getBlueprintWorkspace(String(req.params.id), req.auth.userId, req.auth.role);
    res.json(workspace);
}
export function updateProjectHandler(req, res) {
    const project = updateProject(String(req.params.id), req.auth.userId, req.auth.role, req.body);
    res.json({ project });
}
export function deleteProjectHandler(req, res) {
    deleteProject(String(req.params.id), req.auth.userId, req.auth.role);
    res.status(204).send();
}
export async function generateBlueprintHandler(req, res) {
    const workspace = await generateBlueprintForProject(String(req.params.id), req.auth.userId, req.auth.role, req.body?.provider);
    res.json(workspace);
}
export function updateSectionHandler(req, res) {
    const sectionNo = Number(req.params.sectionNo);
    const section = updateBlueprintSection(String(req.params.id), sectionNo, req.auth.userId, req.auth.role, req.body);
    res.json({ section });
}
export function restoreVersionHandler(req, res) {
    const section = restoreBlueprintVersion(String(req.params.id), String(req.params.versionId), req.auth.userId, req.auth.role);
    res.json({ section });
}
export function updateDiagramHandler(req, res) {
    const diagram = updateBlueprintDiagram(String(req.params.id), String(req.params.diagramId), req.auth.userId, req.auth.role, req.body);
    res.json({ diagram });
}
export async function exportProjectHandler(req, res) {
    const artifact = await generateExportArtifact(String(req.params.id), String(req.params.format), req.auth.userId, req.auth.role);
    res.setHeader('Content-Type', artifact.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${artifact.fileName}"`);
    res.setHeader('Content-Length', String(artifact.size));
    res.send(artifact.buffer);
}
//# sourceMappingURL=project.controller.js.map