// Habits are a read model of the original activity records, never copied DONE writes.
export const ACTIVITY_SOURCES = Object.freeze({ manual: 'Manuell', fitness: 'Fitness', fuel: 'Fuel', relax: 'Relax (Meditation, Yoga, Qigong, Gebet, Journal)', journal: 'Journal / Memoirs' });
const aliases = {
  fitness: ['training', 'fitness', 'workout'],
  fuel: ['ernährung', 'ernaehrung', 'fuel'],
  relax: ['meditation', 'meditieren', 'meditate or pray everyday', 'yoga', 'qigong', 'qi gong', 'beten', 'gebet', 'relax', 'entspannung'],
  journal: ['journal', 'memoirs', 'tagebuch', 'journal schreiben', 'tagebuch schreiben'],
};
export function habitActivitySource(habit) {
  if (Object.hasOwn(ACTIVITY_SOURCES, habit?.activitySource)) return habit.activitySource;
  // Only known exact legacy names; arbitrary goals (e.g. 60 minutes) need an explicit assignment.
  const name = String(habit?.name || '').trim().toLocaleLowerCase();
  return Object.entries(aliases).find(([, names]) => names.includes(name))?.[0] || 'manual';
}
function nonempty(value) { return typeof value === 'string' && value.trim().length > 0; }
export function activityHasEvidence(source, record) {
  if (!record || record.deleted || record.status === 'planned' || record.status === 'cancelled') return false;
  if (source === 'fitness') return (record.exercises?.length > 0 || Number(record.duration || record.duration_minutes || record.activity?.duration) > 0 || record.activityAddons?.length > 0);
  if (source === 'fuel') return record.meals?.length > 0 || Number(record.water_ml) > 0;
  if (source === 'journal') return nonempty(record.text ?? record.content);
  if (source === 'relax') return record.items?.some((item) => item && !item.deleted && item.status !== 'planned' && item.status !== 'cancelled' && (nonempty(item.technique) || Number(item.minutes) > 0));
  return false;
}
export function projectHabitEvidence(habits, activity, { from, to, today }) {
  return habits.map((habit) => {
    const source = habitActivitySource(habit);
    if (source === 'manual') return habit;
    const sources = source === 'relax' ? ['relax', 'journal', 'fitness'] : [source];
    const byDate = new Map();
    for (const kind of sources) for (const record of activity[kind] || []) {
      if (!record.date || record.date < from || record.date > to || record.date > today || !activityHasEvidence(kind, record)) continue;
      if (source === 'relax' && kind === 'fitness' && !['yoga', 'qigong', 'qi gong'].includes(String(record.activity?.type || '').toLowerCase())) continue;
      const evidence = { source: kind, recordId: record.id, date: record.date };
      byDate.set(record.date, [...(byDate.get(record.date) || []), evidence]);
    }
    const records = [...byDate].map(([date, evidence]) => ({ habitId: habit.uuid, date, completion: 'DONE', derived: true, evidence }));
    return { ...habit, activitySource: source, records, hasRecord: (date) => byDate.has(date) };
  });
}
