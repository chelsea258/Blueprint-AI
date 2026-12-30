import { Router } from 'express';
import {
  createProjectHandler,
  deleteProjectHandler,
  exportProjectHandler,
  generateBlueprintHandler,
  getBlueprintHandler,
  listProjectsHandler,
  listTemplatesHandler,
  restoreVersionHandler,
  updateDiagramHandler,
  updateProjectHandler,
  updateSectionHandler,
} from '../controllers/project.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  createProjectSchema,
  updateDiagramSchema,
  updateProjectSchema,
  updateSectionSchema,
} from '../models/validation.js';

export const projectRouter = Router();

projectRouter.get('/templates', listTemplatesHandler);

projectRouter.use(requireAuth);
projectRouter.get('/', listProjectsHandler);
projectRouter.post('/', validateBody(createProjectSchema), createProjectHandler);
projectRouter.get('/:id', getBlueprintHandler);
projectRouter.get('/:id/blueprint', getBlueprintHandler);
projectRouter.patch('/:id', validateBody(updateProjectSchema), updateProjectHandler);
projectRouter.delete('/:id', deleteProjectHandler);
projectRouter.post('/:id/generate', generateBlueprintHandler);
projectRouter.patch('/:id/sections/:sectionNo', validateBody(updateSectionSchema), updateSectionHandler);
projectRouter.post('/:id/versions/:versionId/restore', restoreVersionHandler);
projectRouter.patch('/:id/diagrams/:diagramId', validateBody(updateDiagramSchema), updateDiagramHandler);
projectRouter.get('/:id/export/:format', exportProjectHandler);
