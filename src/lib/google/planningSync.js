// Background while Journal is open: server-committed Firestore data → app-owned Google artifacts.
// No UI save waits for Google. A renewable transaction lease serializes devices/tabs.
import { collection, doc, getDocFromServer, getDocsFromServer, onSnapshot, runTransaction, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase.js";
import { google } from "./auth.js";
import { projectPlanning } from "./planningModel.js";
import { createPlanningApi } from "./planningApi.js";
import { syncPlanning } from "./planningSyncCore.js";

const LEASE_MS = 90_000;
const stateRef = uid => doc(db, "journal", uid, "googlePlanning", "state");
const artifactRef = (uid, key) => doc(db, "journal", uid, "googlePlanning", key);
export const watchPlanning = (uid, next, fail) => onSnapshot(collection(db, "journal", uid, "googlePlanning"), snapshot => {
  next(Object.fromEntries(snapshot.docs.map(d => [d.id, d.data()])));
}, fail);

export function startPlanningSync(uid) {
  if (!uid || typeof window === "undefined") return () => {};
  let stopped = false, busy = false, timer, rerun = false, generation = 0, runGeneration = 0;
  const nonce = crypto.randomUUID();
  const active = () => !stopped && (!busy || generation === runGeneration) && auth.currentUser?.uid === uid && google.snapshot() !== "off";
  const assertActive = () => { if (!active()) throw new Error("google-account-changed"); };
  async function lease(acquire = false) {
    assertActive();
    return runTransaction(db, async tx => {
      const ref = stateRef(uid);
      const current = (await tx.get(ref)).data() || {};
      assertActive();
      if (acquire ? current.leaseUntil > Date.now() && current.leaseOwner !== nonce : current.leaseOwner !== nonce) throw new Error("planning-busy");
      const installation = current.installation || crypto.randomUUID().slice(0, 8);
      tx.set(ref, { leaseOwner: nonce, leaseUntil: Date.now() + LEASE_MS, installation }, { merge: true });
      return installation;
    });
  }
  const store = {
    async read(key) {
      const snap = await getDocFromServer(artifactRef(uid, key));
      assertActive();
      return snap.data();
    },
    async write(key, value) {
      assertActive();
      await runTransaction(db, async tx => {
        const state = (await tx.get(stateRef(uid))).data();
        assertActive();
        if (state?.leaseOwner !== nonce) throw new Error("planning-busy");
        tx.set(artifactRef(uid, key), value, { merge: true });
      });
    },
  };
  async function run() {
    if (!active() || navigator.onLine === false) return;
    if (busy) { rerun = true; return; }
    runGeneration = generation;
    busy = true;
    let acquired = false;
    try {
      const installation = await lease(true);
      acquired = true;
      const sources = {};
      for (const kind of ["frame", "freedom", "focus"]) {
        const snapshot = await getDocsFromServer(collection(db, "journal", uid, kind));
        assertActive();
        if (snapshot.metadata.hasPendingWrites) throw new Error("Firestore speichert noch; Google folgt danach.");
        sources[kind] = snapshot.docs.map(d => ({ ...d.data(), ...(kind === "frame" ? { domain: d.id } : {}) }));
      }
      const api = createPlanningApi({ uid, beforeRequest: () => lease(), authFetch: (...args) => { assertActive(); return google.authFetch(...args); } });
      const errors = await syncPlanning({ projection: projectPlanning(sources, new Date().getFullYear()), api, store, installation, isActive: active,
        digest: async value => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))), b => b.toString(16).padStart(2, "0")).join(""),
        onTaskCompletion: async (task, completed) => {
          assertActive();
          // Compare with a fresh Firestore snapshot so a simultaneous Journal edit always wins.
          return runTransaction(db, async tx => {
            const ref = doc(db, "journal", uid, "focus", `month_${task.period}_${task.domain}`);
            const current = (await tx.get(ref)).data()?.answers || {};
            assertActive();
            if ((current.first_action || "").trim() !== task.title || !!current.first_action_done !== task.completed) return false;
            tx.set(ref, { answers: { first_action_done: completed } }, { merge: true });
            return true;
          });
        },
      });
      assertActive();
      await setDoc(stateRef(uid), { error: errors.map(e => e.message).filter((v, i, all) => all.indexOf(v) === i).join(" · "), checkedAt: Date.now(), ...(errors.length ? {} : { syncedAt: Date.now() }) }, { merge: true });
    } catch (e) {
      if (active() && e.message !== "planning-busy") await setDoc(stateRef(uid), { error: e.message }, { merge: true }).catch(() => {});
    } finally {
      if (acquired) await runTransaction(db, async tx => {
        const ref = stateRef(uid);
        if ((await tx.get(ref)).data()?.leaseOwner === nonce) tx.set(ref, { leaseUntil: 0 }, { merge: true });
      }).catch(() => {});
      busy = false;
      if (rerun && !stopped) { rerun = false; schedule(); }
    }
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(run, 2000); }
  const offs = ["frame", "freedom", "focus"].map(kind => onSnapshot(collection(db, "journal", uid, kind), { includeMetadataChanges: true }, snap => {
    if (!snap.metadata.hasPendingWrites && !snap.metadata.fromCache) schedule();
  }, () => {}));
  offs.push(google.subscribe(() => { generation += 1; schedule(); }));
  const visible = () => { if (document.visibilityState === "visible") schedule(); };
  window.addEventListener("online", schedule);
  document.addEventListener("visibilitychange", visible);
  const interval = setInterval(schedule, 60_000);
  schedule();
  return () => { stopped = true; clearTimeout(timer); clearInterval(interval); offs.forEach(off => off()); window.removeEventListener("online", schedule); document.removeEventListener("visibilitychange", visible); };
}
