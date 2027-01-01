import PDFDocument from 'pdfkit';
import archiver from 'archiver';
import {
  AlignmentType,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import type {
  AdrRecord,
  BlueprintAnalysisRecord,
  BlueprintRecord,
  BlueprintSectionRecord,
  DeveloperPackageRecord,
  DiagramRecord,
  ProjectRecord,
  RequirementSetRecord,
} from '../models/types.js';
import { slugifyProject } from '../providers/devPackageGenerator.js';

export interface BlueprintExportBundle {
  project: ProjectRecord;
  requirements: RequirementSetRecord | null;
  blueprint: BlueprintRecord | null;
  sections: BlueprintSectionRecord[];
  analysis: BlueprintAnalysisRecord | null;
  adrs: AdrRecord[];
  diagrams: DiagramRecord[];
  developerPackage: DeveloperPackageRecord | null;
}

export function buildMarkdownExport(bundle: BlueprintExportBundle): string {
  const { project, blueprint, sections, analysis, adrs, diagrams, developerPackage } = bundle;
  const lines: string[] = [];
  lines.push(`# ${project.name} — Engineering Blueprint`);
  lines.push('');
  lines.push(`> **Blueprint AI — From Idea to Production.**`);
  lines.push('');
  lines.push(`- **Domain:** ${project.domain}`);
  lines.push(`- **Status:** ${project.status} (${project.progress}%)`);
  lines.push(`- **Confidence Score:** ${blueprint?.confidenceScore ?? 'N/A'}/100`);
  lines.push(`- **Generated With:** ${blueprint?.providerUsed ?? 'OFFLINE'}`);
  lines.push(`- **Updated:** ${new Date(project.updatedAt).toUTCString()}`);
  lines.push('');
  lines.push(`**Idea Summary:** ${project.ideaPrompt}`);
  lines.push('');
  lines.push('---');
  lines.push('');

  for (const sec of [...sections].sort((a, b) => a.sectionNo - b.sectionNo)) {
    lines.push(`# ${sec.sectionNo}. ${sec.title}`);
    lines.push('');
    lines.push(sec.content);
    lines.push('');
    lines.push('---');
    lines.push('');
  }

  if (adrs.length) {
    lines.push('# Architecture Decision Records (ADRs)');
    lines.push('');
    for (const adr of adrs) {
      lines.push(`## ${adr.adrCode}: ${adr.title} (${adr.status})`);
      lines.push(`- **Context:** ${adr.context}`);
      lines.push(`- **Decision:** ${adr.decision}`);
      lines.push(`- **Chosen Solution:** ${adr.chosenSolution}`);
      lines.push(`- **Positive Consequences:** ${adr.consequences.positive.join('; ')}`);
      lines.push(`- **Negative Consequences:** ${adr.consequences.negative.join('; ')}`);
      lines.push('');
    }
  }

  if (diagrams.length) {
    lines.push('# Architecture Diagrams (Mermaid)');
    lines.push('');
    for (const d of diagrams) {
      lines.push(`## ${d.title}`);
      lines.push(d.description);
      lines.push('');
      lines.push('```mermaid');
      lines.push(d.mermaidCode);
      lines.push('```');
      lines.push('');
    }
  }

  if (analysis) {
    lines.push('# Cost & Risk Summary');
    lines.push('');
    lines.push(`- **Estimated Monthly Cost (${analysis.costsJson.tier}):** $${analysis.costsJson.monthlyTotal}/mo`);
    lines.push(`- **Estimated Annual Cost:** $${analysis.costsJson.annualTotal}/yr`);
    lines.push(`- **Security control verification:** ${analysis.securityJson.overallScore}/100`);
    lines.push(`- **Review Grade:** ${analysis.reviewJson.grade} (${analysis.reviewJson.overallScore}/100)`);
    lines.push('');
  }

  if (developerPackage) {
    lines.push('# Developer Package');
    lines.push('');
    lines.push('## Folder Structure');
    lines.push('```text');
    lines.push(developerPackage.folderStructure);
    lines.push('```');
    lines.push('');
    lines.push(developerPackage.setupGuide);
    lines.push('');
    lines.push(developerPackage.deploymentGuide);
    lines.push('');
    lines.push(developerPackage.cicdGuide);
  }

  return lines.join('\n');
}

export function buildJsonExport(bundle: BlueprintExportBundle): string {
  return JSON.stringify(
    {
      generator: 'Blueprint AI v1.0',
      tagline: 'From Idea to Production.',
      exportedAt: new Date().toISOString(),
      ...bundle,
    },
    null,
    2,
  );
}

export async function buildPdfExport(bundle: BlueprintExportBundle): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      margin: 50,
      size: 'A4',
      info: {
        Title: `${bundle.project.name} — Engineering Blueprint`,
        Author: 'Blueprint AI',
        Subject: 'Software Architecture Blueprint',
      },
    });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Cover header
    doc.rect(0, 0, doc.page.width, 130).fill('#111827');
    doc.fillColor('#818CF8').fontSize(11).text('BLUEPRINT AI  ·  FROM IDEA TO PRODUCTION', 50, 38);
    doc.fillColor('#FFFFFF').fontSize(26).text(bundle.project.name, 50, 60);
    doc.fillColor('#D1D5DB').fontSize(11).text(`${bundle.project.domain}  |  Confidence: ${bundle.blueprint?.confidenceScore ?? 90}/100  |  Status: ${bundle.project.status}`, 50, 96);

    doc.moveDown(4);
    doc.fillColor('#111827').fontSize(13).text('Project Overview', 50, 155);
    doc.fillColor('#4B5563').fontSize(10).text(bundle.project.ideaPrompt, 50, 176, { width: 495, lineGap: 3 });

    if (bundle.analysis) {
      doc.moveDown(1.5);
      doc.fillColor('#111827').fontSize(12).text('Key Engineering Metrics');
      doc.moveDown(0.3);
      doc.fillColor('#4B5563').fontSize(10);
      doc.text(`• Recommended Frontend: ${bundle.analysis.techStackJson.recommendedFrontend}`);
      doc.text(`• Recommended Backend: ${bundle.analysis.techStackJson.recommendedBackend}`);
      doc.text(`• Recommended Database: ${bundle.analysis.databaseJson.recommended}`);
      doc.text(`• Security control verification: ${bundle.analysis.securityJson.overallScore}/100 (review required)`);
      doc.text(`• Review Grade: ${bundle.analysis.reviewJson.grade} (${bundle.analysis.reviewJson.overallScore}/100)`);
      doc.text(`• Estimated Hosting Cost: $${bundle.analysis.costsJson.monthlyTotal}/mo ($${bundle.analysis.costsJson.annualTotal}/yr)`);
    }

    const sorted = [...bundle.sections].sort((a, b) => a.sectionNo - b.sectionNo);
    for (const sec of sorted) {
      doc.addPage();
      doc.fillColor('#6366F1').fontSize(10).text(`SECTION ${String(sec.sectionNo).padStart(2, '0')} OF ${sorted.length}`);
      doc.fillColor('#111827').fontSize(18).text(sec.title);
      doc.moveTo(50, doc.y + 4).lineTo(545, doc.y + 4).strokeColor('#E5E7EB').stroke();
      doc.moveDown(0.8);
      const cleanText = sec.content
        .replace(/^#+\s*/gm, '')
        .replace(/\*\*/g, '')
        .replace(/`/g, '')
        .replace(/^\|[-|\s]+\|$/gm, '');
      doc.fillColor('#374151').fontSize(10).text(cleanText, { width: 495, lineGap: 3 });
    }

    if (bundle.adrs.length) {
      doc.addPage();
      doc.fillColor('#6366F1').fontSize(10).text('ARCHITECTURE DECISIONS');
      doc.fillColor('#111827').fontSize(18).text('Architecture Decision Records (ADRs)');
      doc.moveDown(0.6);
      for (const adr of bundle.adrs) {
        doc.fillColor('#111827').fontSize(12).text(`${adr.adrCode}: ${adr.title}`);
        doc.fillColor('#4B5563').fontSize(9.5).text(`Status: ${adr.status}`);
        doc.text(`Context: ${adr.context}`);
        doc.text(`Decision: ${adr.chosenSolution}`);
        doc.moveDown(0.6);
      }
    }

    doc.end();
  });
}

export async function buildDocxExport(bundle: BlueprintExportBundle): Promise<Buffer> {
  const children: Paragraph[] = [
    new Paragraph({
      text: `${bundle.project.name} — Engineering Blueprint`,
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.LEFT,
    }),
    new Paragraph({
      children: [
        new TextRun({ text: 'Blueprint AI — From Idea to Production.   |   ', bold: true, color: '6366F1' }),
        new TextRun({ text: `Domain: ${bundle.project.domain}   |   Confidence: ${bundle.blueprint?.confidenceScore ?? 90}/100` }),
      ],
      spacing: { after: 280 },
    }),
    new Paragraph({ text: bundle.project.ideaPrompt, spacing: { after: 300 } }),
  ];

  const sorted = [...bundle.sections].sort((a, b) => a.sectionNo - b.sectionNo);
  for (const sec of sorted) {
    children.push(
      new Paragraph({
        text: `${sec.sectionNo}. ${sec.title}`,
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 280, after: 120 },
      }),
    );
    const lines = sec.content.split('\n');
    for (const line of lines) {
      if (!line.trim()) continue;
      if (line.startsWith('## ')) {
        children.push(new Paragraph({ text: line.replace(/^##\s+/, ''), heading: HeadingLevel.HEADING_2, spacing: { before: 140, after: 60 } }));
      } else if (line.startsWith('### ')) {
        children.push(new Paragraph({ text: line.replace(/^###\s+/, ''), heading: HeadingLevel.HEADING_3, spacing: { before: 100, after: 40 } }));
      } else {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: line.replace(/\*\*/g, '').replace(/`/g, '') })],
            spacing: { after: 60 },
          }),
        );
      }
    }
  }

  if (bundle.adrs.length) {
    children.push(new Paragraph({ text: 'Architecture Decision Records (ADRs)', heading: HeadingLevel.HEADING_1, spacing: { before: 300, after: 120 } }));
    for (const adr of bundle.adrs) {
      children.push(new Paragraph({ text: `${adr.adrCode}: ${adr.title} (${adr.status})`, heading: HeadingLevel.HEADING_2 }));
      children.push(new Paragraph({ text: `Context: ${adr.context}` }));
      children.push(new Paragraph({ text: `Chosen Solution: ${adr.chosenSolution}`, spacing: { after: 120 } }));
    }
  }

  const doc = new Document({
    sections: [{ properties: {}, children }],
  });
  return Packer.toBuffer(doc);
}

export async function buildZipExport(bundle: BlueprintExportBundle): Promise<Buffer> {
  const slug = slugifyProject(bundle.project.name);
  const md = buildMarkdownExport(bundle);
  const json = buildJsonExport(bundle);
  const pdfBuf = await buildPdfExport(bundle);

  return new Promise((resolve, reject) => {
    const archive = archiver('zip', { zlib: { level: 9 } });
    const chunks: Buffer[] = [];
    archive.on('data', (c) => chunks.push(c));
    archive.on('end', () => resolve(Buffer.concat(chunks)));
    archive.on('error', reject);

    archive.append(md, { name: `${slug}/BLUEPRINT.md` });
    archive.append(json, { name: `${slug}/blueprint.json` });
    archive.append(pdfBuf, { name: `${slug}/${slug}-blueprint.pdf` });

    for (const d of bundle.diagrams) {
      archive.append(d.mermaidCode, { name: `${slug}/diagrams/${d.diagramType}.mmd` });
    }

    for (const adr of bundle.adrs) {
      const content = `# ${adr.adrCode}: ${adr.title}\n\n**Status:** ${adr.status}\n\n## Context\n${adr.context}\n\n## Decision\n${adr.decision}\n\n## Chosen Solution\n${adr.chosenSolution}\n\n## Consequences\n- Positive: ${adr.consequences.positive.join(', ')}\n- Negative: ${adr.consequences.negative.join(', ')}\n`;
      archive.append(content, { name: `${slug}/adrs/${adr.adrCode.toLowerCase()}.md` });
    }

    if (bundle.developerPackage) {
      const pkg = bundle.developerPackage;
      for(const [name,content] of Object.entries({
        'database/schema.sql':pkg.databaseSql, 'compose.yaml':pkg.compose,
        '.github/workflows/ci.yml':pkg.pipeline,'docs/tasks.md':pkg.tasks,
      })) if(content)archive.append(content,{name:slug+'/'+name});
      archive.append(pkg.readme, { name: `${slug}/README.md` });
      archive.append(pkg.apiContracts, { name: `${slug}/docs/openapi.yaml` });
      archive.append(pkg.databaseSchema, { name: pkg.databaseSchema.startsWith("Logical ") ? `${slug}/database/model.txt` : `${slug}/prisma/schema.prisma` });
      archive.append(pkg.envVariables, { name: `${slug}/.env.example` });
      archive.append(pkg.folderStructure, { name: `${slug}/docs/folder-structure.txt` });
      archive.append(pkg.setupGuide, { name: `${slug}/docs/SETUP.md` });
      archive.append(pkg.devPlan, { name: `${slug}/docs/DEVELOPMENT_PLAN.md` });
      archive.append(pkg.testingPlan, { name: `${slug}/docs/TESTING_PLAN.md` });
      archive.append(pkg.deploymentGuide, { name: `${slug}/docs/DEPLOYMENT.md` });
      archive.append(pkg.cicdGuide, { name: `${slug}/docs/CICD.md` });
      archive.append(pkg.handoffDoc, { name: `${slug}/docs/HANDOFF.md` });
      archive.append(pkg.technicalDocs, { name: `${slug}/docs/TECHNICAL_DOCS.md` });
      archive.append(JSON.stringify(pkg.sprintBreakdown, null, 2), { name: `${slug}/docs/sprints.json` });
    }

    archive.finalize();
  });
}
