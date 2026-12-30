import { v4 as uuidv4 } from 'uuid';
import { db } from '../lib/dataStore.js';
import { BadRequestError } from '../lib/errors.js';
import { enqueueJob } from '../jobs/queue.js';
import {
  buildDocxExport,
  buildJsonExport,
  buildMarkdownExport,
  buildPdfExport,
  buildZipExport,
} from '../exports/exportGenerators.js';
import { slugifyProject } from '../providers/devPackageGenerator.js';
import type { ExportFormat, Role } from '../models/types.js';
import { getBlueprintWorkspace } from './blueprint.service.js';
import { createNotification, logActivity } from './activity.service.js';

const FORMAT_MAP: Record<string, { enumVal: ExportFormat; ext: string; mime: string }> = {
  markdown: { enumVal: 'MARKDOWN', ext: 'md', mime: 'text/markdown; charset=utf-8' },
  md: { enumVal: 'MARKDOWN', ext: 'md', mime: 'text/markdown; charset=utf-8' },
  pdf: { enumVal: 'PDF', ext: 'pdf', mime: 'application/pdf' },
  docx: {
    enumVal: 'DOCX',
    ext: 'docx',
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  },
  json: { enumVal: 'JSON', ext: 'json', mime: 'application/json; charset=utf-8' },
  zip: { enumVal: 'ZIP', ext: 'zip', mime: 'application/zip' },
};

export async function generateExportArtifact(
  projectId: string,
  rawFormat: string,
  userId: string,
  role: Role,
) {
  const meta = FORMAT_MAP[rawFormat.toLowerCase()];
  if (!meta) {
    throw new BadRequestError(`Unsupported export format "${rawFormat}". Use markdown, pdf, docx, json, or zip.`);
  }

  const workspace = getBlueprintWorkspace(projectId, userId, role);
  const slug = slugifyProject(workspace.project.name);
  const fileName = `${slug}-blueprint.${meta.ext}`;
  const jobRecordId = uuidv4();
  const startedAt = new Date().toISOString();

  db.data.exportJobs.unshift({
    id: jobRecordId,
    projectId: workspace.project.id,
    userId,
    format: meta.enumVal,
    status: 'ACTIVE',
    fileName,
    fileSize: null,
    errorMessage: null,
    createdAt: startedAt,
    completedAt: null,
  });

  const { result: buffer } = await enqueueJob(
    'export-processing',
    userId,
    { projectId, format: meta.enumVal },
    async () => {
      switch (meta.enumVal) {
        case 'MARKDOWN':
          return Buffer.from(buildMarkdownExport(workspace), 'utf8');
        case 'JSON':
          return Buffer.from(buildJsonExport(workspace), 'utf8');
        case 'PDF':
          return buildPdfExport(workspace);
        case 'DOCX':
          return buildDocxExport(workspace);
        case 'ZIP':
          return buildZipExport(workspace);
      }
    },
  );

  const output = buffer!;
  const rec = db.data.exportJobs.find((e) => e.id === jobRecordId);
  if (rec) {
    rec.status = 'COMPLETED';
    rec.fileSize = output.byteLength;
    rec.completedAt = new Date().toISOString();
  }

  if (workspace.project.progress < 95) {
    workspace.project.status = 'EXPORTED';
    workspace.project.currentStage = 'EXPORT';
    workspace.project.progress = 95;
  }
  workspace.project.updatedAt = new Date().toISOString();

  logActivity(
    userId,
    'blueprint.exported',
    'export',
    `Exported "${workspace.project.name}" as ${meta.enumVal} (${Math.round(output.byteLength / 1024)} KB)`,
    workspace.project.id,
  );
  createNotification(
    userId,
    'success',
    `${meta.enumVal} export completed`,
    `${fileName} is ready (${Math.max(1, Math.round(output.byteLength / 1024))} KB).`,
    `/projects/${projectId}?tab=exports`,
  );
  db.save();

  return {
    buffer: output,
    fileName,
    mimeType: meta.mime,
    size: output.byteLength,
  };
}
