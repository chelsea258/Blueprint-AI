import { Router } from 'express';
import {
  adminOverviewHandler,
  eventsStreamHandler,
  listNotificationsHandler,
  listProvidersHandler,
  listProviderOptionsHandler,
  personalProviderHandler,
  setSuspensionHandler,
  markNotificationsReadHandler,
  testProviderHandler,
  upsertProviderHandler,
} from '../controllers/system.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { upsertProviderConfigSchema } from '../models/validation.js';

export const settingsRouter = Router();
settingsRouter.use(requireAuth);
settingsRouter.put('/personal-gemini', personalProviderHandler);
settingsRouter.delete('/personal-gemini', personalProviderHandler);
settingsRouter.put('/personal-providers/:provider', personalProviderHandler);
settingsRouter.delete('/personal-providers/:provider', personalProviderHandler);
settingsRouter.get('/provider-options', listProviderOptionsHandler);
settingsRouter.use('/providers', requireRole('ADMIN'));
settingsRouter.get('/providers', listProvidersHandler);
settingsRouter.put('/providers', validateBody(upsertProviderConfigSchema), upsertProviderHandler);
settingsRouter.post('/providers/:provider/test', testProviderHandler);

export const notificationRouter = Router();
notificationRouter.use(requireAuth);
notificationRouter.get('/', listNotificationsHandler);
notificationRouter.post('/read', markNotificationsReadHandler);
notificationRouter.post('/:id/read', markNotificationsReadHandler);
notificationRouter.get('/stream', eventsStreamHandler);

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole('ADMIN'));
adminRouter.get('/overview', adminOverviewHandler);
adminRouter.patch('/users/:id/suspension', setSuspensionHandler);
