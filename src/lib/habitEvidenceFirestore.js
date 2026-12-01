import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { projectHabitEvidence, habitActivitySource } from './habitEvidence.js';
const paths = { fitness: ['fitness', 'sessions'], fuel: ['nutrition', 'logs'], relax: ['relax', 'sessions'], journal: ['fitness', 'journal'], memoirs: ['fitness', 'habitJournals'] };
export function activityQueries(db, uid, from, to) {
  return Object.fromEntries(Object.entries(paths).map(([key, [root, child]]) => [key, query(collection(db, root, uid, child), where('date', '>=', from), where('date', '<=', to))]));
}
export function projectActivitySnapshots(habits, snapshots, range) {
  const data = Object.fromEntries(Object.entries(snapshots).map(([key, snap]) => [key, snap.docs.map((d) => ({ ...d.data(), id: d.id }))]));
  data.journal = [...(data.journal || []), ...(data.memoirs || [])];
  return projectHabitEvidence(habits, data, range);
}
export async function readHabitEvidence(db, uid, habits, range, read) {
  if (habits.every((h) => habitActivitySource(h) === 'manual')) return habits;
  const snapshots = await Promise.all(Object.entries(activityQueries(db, uid, range.from, range.to)).map(async ([key, q]) => [key, await read(q)]));
  return projectActivitySnapshots(habits, Object.fromEntries(snapshots), range);
}
export function watchHabitActivity(db, uid, onChange, onError, range) {
  // One listener per source, scoped to this account. Re-read the current view on changes.
  const today = new Date();
  const from = new Date(today); from.setDate(from.getDate() - 119);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  let timer;
  const changed = () => { clearTimeout(timer); timer = setTimeout(onChange, 50); };
  const off = Object.values(activityQueries(db, uid, range?.from || iso(from), range?.to || iso(today))).map((q) => onSnapshot(q, changed, onError));
  return () => { clearTimeout(timer); off.forEach((stop) => stop()); };
}
