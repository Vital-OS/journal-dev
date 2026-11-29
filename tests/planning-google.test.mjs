import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { documentUpdate, FREE_NOTES, MANAGED_RANGE, projectPlanning } from "../src/lib/google/planningModel.js";
import { createPlanningApi } from "../src/lib/google/planningApi.js";
import { syncPlanning } from "../src/lib/google/planningSyncCore.js";

const digest = async s => createHash("sha256").update(s).digest("hex");
test("annual and quarterly context follows each monthly mission, including historical years", () => {
  const projection = projectPlanning({ freedom: [
    { view: "annual", period: "2027", domain: "body", answers: { annual_game: "Marathon" } },
    { view: "quarterly", period: "2027-Q2", domain: "body", answers: { quarter_game: "Halbmarathon" } },
  ], focus: [{ view: "month", period: "2027-04", domain: "body", answers: { mission: "Trainingsplan", first_action: "Schuhe kaufen" } },
    { view: "month", period: "2025-11", domain: "being", answers: { mission: "Rückblick" } }] }, 2026);
  assert.equal(projection.artifacts.length, 8); // frame, ipw, three annual docs and sheets
  const row = projection.artifacts.find(a => a.key === "missions-2027").rows.find(r => r[0] === "2027-04" && r[2] === "body");
  assert.deepEqual(row.slice(0, 6), ["2027-04", "2027-Q2", "body", "Marathon", "Halbmarathon", "Trainingsplan"]);
  assert.equal(row[13], "Schuhe kaufen");
  assert.match(projection.artifacts.find(a => a.key === "annual-2027").text, /2027-Q2/);
  assert.equal(projection.tasks[0].key, "mission:2027-04:body");
});

const blank = { revisionId: "r1", body: { content: [{ sectionBreak: {} }, { paragraph: { elements: [{ textRun: { content: "\n" } }] } }] } };
test("initial document has a managed range ending before the free notes", () => {
  const text = "Frame 🧭\n";
  const body = documentUpdate(blank, text);
  assert.equal(body.writeControl.requiredRevisionId, "r1");
  assert.equal(body.requests[0].insertText.text, text + FREE_NOTES);
  assert.equal(body.requests[1].createNamedRange.range.endIndex, 1 + text.length);
});

test("updating moved managed content preserves notes before and after, using tab id and revision guard", () => {
  let actual = "Vorwort\nAlter Plan\nMeine Notizen 📝\n";
  const start = "Vorwort\n".length + 1;
  const end = start + "Alter Plan\n".length;
  const document = { revisionId: "r2", tabs: [{ tabProperties: { tabId: "tab-1" }, documentTab: {
    namedRanges: { [MANAGED_RANGE]: { namedRanges: [{ namedRangeId: "range-1", ranges: [{ startIndex: start, endIndex: end, tabId: "tab-1" }] }] } },
  } }] };
  const update = documentUpdate(document, "Neuer Plan 🧭\n");
  for (const r of update.requests) {
    if (r.deleteContentRange) { const v = r.deleteContentRange.range; actual = actual.slice(0, v.startIndex - 1) + actual.slice(v.endIndex - 1); }
    if (r.insertText) { const i = r.insertText.location.index - 1; actual = actual.slice(0, i) + r.insertText.text + actual.slice(i); }
  }
  assert.equal(actual, "Vorwort\nNeuer Plan 🧭\nMeine Notizen 📝\n");
  assert.equal(update.requests.at(-1).createNamedRange.range.tabId, "tab-1");
  assert.deepEqual(update.requests[0].deleteNamedRange.tabsCriteria, { tabIds: ["tab-1"] });
  assert.equal(update.writeControl.requiredRevisionId, "r2");
});

test("lost or split managed ranges never cause a whole-document overwrite", () => {
  assert.throws(() => documentUpdate({ revisionId: "r", body: { content: [{ paragraph: { elements: [{ textRun: { content: "Meine Notizen\n" } }] } }] } }, "x"), /Notizen/);
  assert.throws(() => documentUpdate({ revisionId: "r", namedRanges: { [MANAGED_RANGE]: { namedRanges: [{ ranges: [{ startIndex: 1, endIndex: 3 }, { startIndex: 5, endIndex: 7 }] }] } } }, "x"), /verändert/);
});

function fakeRun(artifacts = [{ key: "frame", type: "doc", title: "Frame", text: "v1\n" }], tasks = []) {
  const saved = new Map(), files = new Map(), remote = [];
  let creates = 0, writes = 0, failWrite = false, completions = [], patches = 0;
  const store = { read: async key => saved.get(key), write: async (key, value) => saved.set(key, { ...saved.get(key), ...value }) };
  const api = {
    ensureFile: async a => { if (!files.has(a.key)) { creates++; files.set(a.key, "id-" + creates); } return files.get(a.key); },
    writeDoc: async () => { writes++; if (failWrite) throw new Error("offline"); }, writeSheet: async () => { writes++; },
    ensureTaskList: async () => "list", listMissionTasks: async () => remote,
    taskMarker: key => `[${key}]`,
    writeTask: async (_list, task, existing) => {
      patches++;
      if (!task.title) { if (existing) remote.splice(remote.indexOf(existing), 1); return null; }
      const result = { id: existing?.id || `task-${remote.length}`, notes: `[${task.key}]`, status: task.completed ? "completed" : "needsAction" };
      if (existing) Object.assign(existing, result); else remote.push(result);
      return result;
    },
  };
  return { saved, files, remote, artifacts, tasks,
    fail: value => { failWrite = value; }, counts: () => ({ creates, writes, patches }), completions: () => completions,
    run: (options = {}) => syncPlanning({ projection: { artifacts, tasks }, api, store, digest, installation: "test", onTaskCompletion: async (t, completed) => { completions.push({ key: t.key, completed }); return true; }, ...options }),
  };
}

test("failed initialization resumes the same file and unchanged content is not rewritten", async () => {
  const f = fakeRun(); f.fail(true);
  assert.equal((await f.run()).length, 1);
  assert.equal(f.saved.get("frame").id, "id-1");
  assert.equal(f.saved.get("frame").fingerprint, undefined);
  f.fail(false); await f.run(); await f.run();
  assert.deepEqual(f.counts(), { creates: 1, writes: 2, patches: 0 });
  assert.equal(f.saved.get("frame").error, "");
  f.artifacts[0].text = "v2\n"; await f.run();
  assert.equal(f.counts().writes, 3);
});

test("deleted app-owned file is recreated even when the Firestore projection did not change", async () => {
  const f = fakeRun(); await f.run(); f.files.clear(); await f.run();
  assert.equal(f.counts().creates, 2); assert.equal(f.counts().writes, 2);
});

test("a failing document does not block other artifacts", async () => {
  const f = fakeRun([{ key: "frame", type: "doc", text: "x" }, { key: "missions-2026", type: "sheet", rows: [["month"]] }]);
  f.fail(true); assert.equal((await f.run()).length, 1);
  assert.ok(f.saved.get("missions-2026").fingerprint);
});

test("task completion returns only for an unchanged action; local edits win", async () => {
  const task = { key: "mission:2026-11:body", period: "2026-11", domain: "body", title: "Laufen", mission: "Fitness", completed: false };
  const f = fakeRun([], [task]); await f.run();
  f.remote[0].status = "completed"; await f.run();
  assert.deepEqual(f.completions(), [{ key: task.key, completed: true }]);
  assert.equal(f.counts().patches, 1);
  task.title = "Schwimmen"; await f.run();
  assert.equal(f.remote.length, 1); assert.equal(f.remote[0].status, "needsAction");
  task.title = ""; await f.run(); assert.equal(f.remote.length, 0);
});

test("task insert with lost response is recovered by ownership marker", async () => {
  const task = { key: "mission:2026-11:body", period: "2026-11", domain: "body", title: "Laufen", completed: false };
  const f = fakeRun([], [task]); await f.run(); f.saved.clear(); await f.run();
  assert.equal(f.remote.length, 1);
});

test("account switch aborts before any side effect", async () => {
  const f = fakeRun(); await assert.rejects(f.run({ isActive: () => false }), /account-changed/);
  assert.equal(f.counts().creates, 0);
});

function httpApi(handler) {
  const calls = [];
  let guards = 0;
  const api = createPlanningApi({ uid: "owner", beforeRequest: async () => { guards++; }, authFetch: async (url, init) => {
    const call = { url: new URL(url), method: init.method, body: init.body ? JSON.parse(init.body) : undefined };
    calls.push(call); const reply = await handler(call);
    return new Response(reply.status === 204 ? null : JSON.stringify(reply.body || {}), { status: reply.status || 200 });
  } });
  return { api, calls, guards: () => guards };
}
test("file discovery paginates and selects only exact application ownership, not titles", async () => {
  const f = httpApi(c => c.url.searchParams.get("pageToken") ? { body: { files: [{ id: "owned", mimeType: "application/vnd.google-apps.document", appProperties: { journalApp: "planning-v1", journalOwner: "owner", journalArtifact: "frame" } }] } } : { body: { nextPageToken: "p2", files: [{ id: "unrelated", name: "Frame", mimeType: "application/vnd.google-apps.document" }] } });
  assert.equal(await f.api.ensureFile({ key: "frame", type: "doc", title: "Frame" }), "owned");
  assert.equal(f.calls.length, 2); assert.equal(f.guards(), 2);
  assert.ok(f.calls[0].url.searchParams.get("q").includes("journalOwner"));
  assert.ok(f.calls.every(c => c.method === "GET"));
});

test("a permission failure never creates a replacement file", async () => {
  const f = httpApi(() => ({ status: 403 }));
  await assert.rejects(f.api.ensureFile({ key: "frame", type: "doc" }, { id: "known" }), e => e.status === 403);
  assert.equal(f.calls.length, 1);
});

test("Sheets writes only the managed grid and treats formula-looking input as text", async () => {
  const f = httpApi(c => c.method === "GET" ? { body: { sheets: [{ properties: { sheetId: 8, title: "Monthly Missions · Journal" }, developerMetadata: [{ metadataKey: "journalPlanning", metadataValue: "missions-v1" }] }, { properties: { sheetId: 9, title: "Freie Notizen" } }] } } : {});
  await f.api.writeSheet("sheet", [["=IMPORTXML(secret)"]]);
  const request = f.calls[1].body.requests[0].updateCells;
  assert.equal(request.range.sheetId, 8);
  assert.equal(request.rows[0].values[0].userEnteredValue.stringValue, "=IMPORTXML(secret)");
  assert.equal(request.fields, "userEnteredValue");
  assert.equal(f.calls.length, 2);
});
