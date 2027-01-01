import { beforeEach, describe, it, expect } from 'vitest';
import { db } from '../lib/dataStore.js';
import { createSession, runStreamingSessionTurn } from '../services/session.service.js';
import {
  getBlueprintWorkspace,
  generateBlueprintForProject,
  updateBlueprintSection,
} from '../services/blueprint.service.js';
import {
  buildZipExport,
  buildMarkdownExport,
  buildPdfExport,
  buildDocxExport,
} from '../exports/exportGenerators.js';
import { assess } from '../providers/assessment.js';
import { buildBlueprint } from '../providers/blueprint.js';
import { inspectArchitecture } from '../providers/review.js';
import { stages } from '../providers/architectureDocument.js';

const brief =
  'Build a tourism booking service for 20,000 users, 500 concurrent, with 4 developers on AWS. $1000 per month. Release in 12 weeks.';
function turn(
  id: string,
  content: string,
  controller = new AbortController(),
  observe?: (e: string, p: any) => void,
) {
  return runStreamingSessionTurn(
    id,
    'user',
    'USER',
    { content, mode: 'standard', provider: 'OFFLINE' },
    controller.signal,
    (e, p) => observe?.(e, p),
  );
}
describe('Automatic session handoff', () => {
  beforeEach(() => db.reset());
  it('waits for critical evidence, streams each stage and persists exactly one editable architecture', async () => {
    const { session } = createSession('user', {});
    await turn(session.id, 'Design a tourism booking portal.');
    expect(db.data.projects).toHaveLength(0);
    const completed: string[] = [];
    const events: string[] = [];
    await turn(session.id, 'We expect 20,000 users and 500 concurrent.', undefined, (e, p) => {
      events.push(e);
      if (e === 'generation' && !p.current && !p.projectId) completed.push(p.completed.at(-1));
    });
    expect(completed).toEqual(stages);
    expect(events.at(-1)).toBe('done');
    const id = session.projectId!;
    const w = getBlueprintWorkspace(id, 'user', 'USER');
    expect(w.sections).toHaveLength(52);
    expect(new Set(w.sections.map((s) => s.slug)).size).toBe(52);
    for (const section of w.sections) {
      for (const value of [
        section.summary,
        section.design,
        section.reasoning,
        section.tradeoffs,
        section.implementationNotes,
        section.confidenceScore,
      ])
        expect(value).toBeTruthy();
    }
    expect(w.sections[0].content).toContain('tourism');
    expect(w.sections[48].content).toContain('1,000,000');
    expect(w.analysis!.reviewJson.weaknesses.length).toBeGreaterThan(0);
    expect(JSON.parse(w.developerPackage!.apiContracts).openapi).toBe('3.1.0');
    expect(w.developerPackage!.databaseSql).toContain('CREATE INDEX');
    expect(buildMarkdownExport(w)).toContain('52. Future Improvements');
    const zip = await buildZipExport(w);
    for (const file of ['database/schema.sql', 'compose.yaml', 'workflows/ci.yml', 'docs/tasks.md'])
      expect(zip.includes(Buffer.from(file))).toBe(true);
    expect((await buildPdfExport(w)).length).toBeGreaterThan(1000);
    expect((await buildDocxExport(w)).length).toBeGreaterThan(1000);
    updateBlueprintSection(id, 52, 'user', 'USER', { content: 'Keep my changes' });
    await turn(session.id, 'What are the costs?');
    expect(db.data.projects).toHaveLength(1);
    expect(w.sections[51].content).toBe('Keep my changes');
    expect(w.sections[51].design).toBe('Keep my changes');
    expect(w.sections[5].design).toContain('Architecture review');
  }, 20000);
  it('leaves linked project edits intact and publishes a separate design', async () => {
    const initial = await generateBlueprintForProject(
      { name: 'Bookings', domain: 'Tourism', ideaPrompt: brief },
      'user',
      'USER',
    );
    const { session } = createSession('user', { projectId: initial.project.id });
    await turn(session.id, 'Generate the architecture.');
    expect(session.contextJson.generatedProjectId).toBeTruthy();
    expect(session.contextJson.generatedProjectId).not.toBe(initial.project.id);
    expect(getBlueprintWorkspace(initial.project.id, 'user', 'USER').sections).toHaveLength(17);
  });
  it('does not publish a partial project on cancellation and permits retry', async () => {
    const { session } = createSession('user', {});
    const ctrl = new AbortController();
    await expect(
      turn(session.id, brief, ctrl, (e, p) => {
        if (e === 'generation' && p.current === 'Database') ctrl.abort();
      }),
    ).rejects.toThrow();
    expect(db.data.projects).toHaveLength(0);
    await turn(session.id, 'Retry');
    expect(db.data.blueprints).toHaveLength(1);
  });
  it('flags missing indexes, broken permissions and cost violations', () => {
    const p = { name: 'Test', description: '', domain: 'Banking', ideaPrompt: 'Payments on $1/month' };
    const b = buildBlueprint(p);
    b.requirements.roles[0].permissions = ['*'];
    expect(inspectArchitecture(assess(p), b, '', '').map((x) => x.area)).toEqual(
      expect.arrayContaining(['Index strategy', 'RBAC', 'Cost', 'Compliance', 'API security']),
    );
  });
});
