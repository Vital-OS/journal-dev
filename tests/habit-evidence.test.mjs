import test from 'node:test';
import assert from 'node:assert/strict';
import { projectHabitEvidence, habitActivitySource, activityHasEvidence } from '../src/lib/habitEvidence.js';
import { createSmartJournalApplier } from '../src/lib/smartJournalApplyCore.js';
import { mergeSmartRelaxItems } from '../src/lib/smartSkillReplay.js';
const range = { from: '2026-11-01', to: '2026-12-02', today: '2026-12-01' };
const habit = { uuid: 'meditation', name: 'Meditation', records: [{ date: '2026-11-30', completion: 'DONE' }] };
const project = (activity) => projectHabitEvidence([habit], activity, range)[0];
test('direct Relax and Smart Log sessions feed the same view, without habit writes', async () => {
  const stored = { date: '2026-12-01', id: '2026-12-01', items: [{ id: 'direct', technique: 'Yoga', minutes: 15 }] };
  let habitWrites = 0;
  const apply = createSmartJournalApplier({
    saveJournal: async () => {}, updateJournal: async () => {},
    recordHabit: async () => { habitWrites++; },
    applyRelax: async ({ sessions, requestId, sourceJournalId }) => {
      const merged = mergeSmartRelaxItems(stored.items, sessions.map((s, i) => ({ ...s, _smartIndex: i })), { requestId, sourceJournalId });
      stored.items = merged.items; return merged.created;
    },
  });
  const analysis = { request_id: 'request_1234567890ab', original_text: 'Ich habe meditiert.', source_tags: [], journal_entry: 'Meditiert.', meals: [], water_ml: 0, habits_done: [{ name: 'Meditation', evidence: 'meditiert' }], relax_sessions: [{ technique: 'Meditation', minutes: 10 }] };
  assert.equal(project({ relax: [stored] }).hasRecord('2026-12-01'), true);
  await apply({ date: '2026-12-01', analysis, habits: [habit] });
  await apply({ date: '2026-12-01', analysis, habits: [habit] });
  assert.equal(stored.items.length, 2);
  assert.equal(habitWrites, 0);
  assert.equal(project({ relax: [stored] }).records.length, 1);
  assert.equal(project({ relax: [stored] }).hasRecord('2026-11-30'), false);
  assert.equal(project({ relax: [] }).hasRecord('2026-12-01'), false);
});
test('Relax includes written Journal/Memoirs and Yoga, excludes empty or future practice', () => {
  assert.equal(project({ journal: [{ id: 'memoir', date: '2026-12-01', text: 'Reflexion' }] }).hasRecord('2026-12-01'), true);
  assert.equal(project({ fitness: [{ id: 'yoga', date: '2026-12-01', activity: { type: 'yoga', duration: '20' } }] }).hasRecord('2026-12-01'), true);
  assert.equal(project({ fitness: [{ date: '2026-12-01', duration: 30, activity: { type: 'running' } }] }).hasRecord('2026-12-01'), false);
  assert.equal(project({ relax: [{ date: '2026-12-02', items: [{ technique: 'Meditation' }] }] }).hasRecord('2026-12-02'), false);
  assert.equal(project({ relax: [{ date: '2026-12-01', items: [{ note: 'Vielleicht morgen' }] }] }).hasRecord('2026-12-01'), false);
  assert.equal(activityHasEvidence('relax', { items: [{ technique: 'Yoga', status: 'planned' }] }), false);
  assert.equal(activityHasEvidence('journal', { text: '  ' }), false);
});
test('manual habits retain their own records; names with extra constraints are never guessed', () => {
  const manual = { ...habit, activitySource: 'manual' };
  assert.equal(projectHabitEvidence([manual], {}, range)[0], manual);
  assert.equal(habitActivitySource({ name: '60 Minuten Meditation' }), 'manual');
  assert.equal(habitActivitySource({ name: 'Meditation', activitySource: 'manual' }), 'manual');
  for (const [source, record] of [['fitness', { duration: 30 }], ['fuel', { meals: [{ description: 'Essen' }] }]]) {
    const [result] = projectHabitEvidence([{ uuid: source, activitySource: source }], { [source]: [{ ...record, id: 'record', date: '2026-12-01' }] }, range);
    assert.equal(result.hasRecord('2026-12-01'), true);
    assert.equal(result.records[0].evidence[0].recordId, 'record');
  }
});
