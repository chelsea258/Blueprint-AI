import { Router } from 'express';
import { createSessionHandler, deleteSessionHandler, editMessageHandler, getSessionHandler, listSessionsHandler, streamSessionHandler, } from '../controllers/session.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createSessionSchema, editMessageSchema, sendMessageSchema } from '../models/validation.js';
export const sessionRouter = Router();
sessionRouter.use(requireAuth);
sessionRouter.get('/', listSessionsHandler);
sessionRouter.post('/', validateBody(createSessionSchema), createSessionHandler);
sessionRouter.get('/:id', getSessionHandler);
sessionRouter.delete('/:id', deleteSessionHandler);
sessionRouter.patch('/:id/messages/:messageId', validateBody(editMessageSchema), editMessageHandler);
sessionRouter.post('/:id/stream', validateBody(sendMessageSchema), streamSessionHandler);
//# sourceMappingURL=session.routes.js.map