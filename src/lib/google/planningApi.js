import { documentUpdate } from "./planningModel.js";

const DRIVE = "https://www.googleapis.com/drive/v3";
const DOCS = "https://docs.googleapis.com/v1/documents";
const SHEETS = "https://sheets.googleapis.com/v4/spreadsheets";
const TASKS = "https://tasks.googleapis.com/tasks/v1";
const enc = encodeURIComponent;
const quote = s => String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
const MIME = { doc: "application/vnd.google-apps.document", sheet: "application/vnd.google-apps.spreadsheet" };

// One owner-scoped instance per run. beforeRequest checks identity AND renews the Firestore lease.
export function createPlanningApi({ authFetch, beforeRequest, uid }) {
  async function api(method, url, body) {
    await beforeRequest();
    const response = await authFetch(url, {
      method, headers: body ? { "Content-Type": "application/json" } : {},
      ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(20_000),
    });
    const data = response.status === 204 ? null : await response.json().catch(() => ({}));
    if (!response.ok) {
      const reason = data?.error?.errors?.[0]?.reason;
      const message = response.status === 403
        ? "Google-Berechtigung fehlt oder API ist deaktiviert. Google neu verbinden; Drive-, Docs- und Sheets-API müssen aktiviert sein."
        : data?.error?.message || `Google ${response.status}`;
      throw Object.assign(new Error(message), { status: response.status, reason });
    }
    return data;
  }
  async function pages(url, field) {
    const out = [];
    let pageToken;
    do {
      const data = await api("GET", url + (pageToken ? `&pageToken=${enc(pageToken)}` : ""));
      out.push(...(data[field] || []));
      pageToken = data.nextPageToken;
    } while (pageToken);
    return out;
  }
  const properties = key => ({ journalApp: "planning-v1", journalOwner: uid, journalArtifact: key });
  const isOwned = (f, a) => f.mimeType === MIME[a.type] && Object.entries(properties(a.key)).every(([k, v]) => f.appProperties?.[k] === v);
  async function ensureFile(artifact, saved) {
    if (saved?.id) {
      try {
        const f = await api("GET", `${DRIVE}/files/${enc(saved.id)}?fields=id,mimeType,trashed,appProperties`);
        if (!f.trashed && isOwned(f, artifact)) return f.id;
        if (!f.trashed) throw new Error("Dateizuordnung wurde verändert. Abgleich pausiert.");
      } catch (e) { if (e.status !== 404) throw e; }
    }
    // Only app-created files with exact ownership markers; never adopt a similarly named document.
    const q = "trashed = false and " + Object.entries(properties(artifact.key)).map(([k, v]) => `appProperties has { key='${quote(k)}' and value='${quote(v)}' }`).join(" and ");
    const matches = (await pages(`${DRIVE}/files?${new URLSearchParams({ q, fields: "nextPageToken,files(id,mimeType,appProperties)", pageSize: "100" })}`, "files"))
      .filter(f => isOwned(f, artifact)).sort((a, b) => a.id.localeCompare(b.id));
    if (matches.length) return matches[0].id;
    const file = await api("POST", `${DRIVE}/files?fields=id`, { name: artifact.title, mimeType: MIME[artifact.type], appProperties: properties(artifact.key) });
    return file.id;
  }
  async function writeDoc(id, text) {
    const document = await api("GET", `${DOCS}/${enc(id)}?includeTabsContent=true`);
    await api("POST", `${DOCS}/${enc(id)}:batchUpdate`, documentUpdate(document, text));
  }
  async function writeSheet(id, rows) {
    const sheet = await api("GET", `${SHEETS}/${enc(id)}?fields=sheets(properties(sheetId,title),developerMetadata)`);
    // Fixed, app-reserved tabs. Notes and every other tab are never written after creation.
    const managed = sheet.sheets?.find(s => s.developerMetadata?.some(m => m.metadataKey === "journalPlanning" && m.metadataValue === "missions-v1"));
    let sheetId = managed?.properties.sheetId;
    if (sheetId === undefined) {
      const existing = sheet.sheets || [];
      if (existing.some(s => s.properties.title === "Monthly Missions · Journal")) throw new Error("Sheet-Zuordnung fehlt; vorhandene Daten bleiben unverändert.");
      sheetId = Math.max(0, ...existing.map(s => s.properties.sheetId)) + 1;
      const requests = [
        { addSheet: { properties: { sheetId, title: "Monthly Missions · Journal", gridProperties: { frozenRowCount: 1, columnCount: 15, rowCount: 49 } } } },
        { createDeveloperMetadata: { developerMetadata: { metadataKey: "journalPlanning", metadataValue: "missions-v1", visibility: "DOCUMENT", location: { sheetId } } } },
      ];
      if (!existing.some(s => s.properties.title === "Freie Notizen")) requests.push({ addSheet: { properties: { title: "Freie Notizen" } } });
      await api("POST", `${SHEETS}/${enc(id)}:batchUpdate`, { requests });
    }
    await api("POST", `${SHEETS}/${enc(id)}:batchUpdate`, { requests: [{ updateCells: {
      range: { sheetId, startRowIndex: 0, endRowIndex: 49, startColumnIndex: 0, endColumnIndex: 15 },
      // stringValue prevents formulas from user-entered strings (including =, +, @).
      rows: rows.map(row => ({ values: row.map(value => ({ userEnteredValue: { stringValue: String(value) } })) })), fields: "userEnteredValue",
    } }] });
  }
  async function ensureTaskList(installation) {
    const title = `Journal · Monthly Missions · ${installation}`;
    const lists = await pages(`${TASKS}/users/@me/lists?maxResults=100`, "items");
    const found = lists.filter(l => l.title === title).sort((a, b) => a.id.localeCompare(b.id))[0];
    return found?.id || (await api("POST", `${TASKS}/users/@me/lists`, { title })).id;
  }
  const taskMarker = key => `[journal-dev:${uid}:${key}]`;
  async function listMissionTasks(listId) {
    return pages(`${TASKS}/lists/${enc(listId)}/tasks?maxResults=100&showCompleted=true&showHidden=true`, "items");
  }
  async function writeTask(listId, task, existing) {
    const marker = taskMarker(task.key);
    const body = { title: `${task.period} · ${task.domain} · ${task.title}`.slice(0, 1024), notes: `${marker}\nMonthly Mission: ${task.mission}\nPlanung und nächste Schritte in Journal-dev.`, status: task.completed ? "completed" : "needsAction" };
    // Clearing the first action retires only the matching app-managed task.
    if (!task.title) {
      if (existing) await api("DELETE", `${TASKS}/lists/${enc(listId)}/tasks/${enc(existing.id)}`);
      return null;
    }
    return api(existing ? "PATCH" : "POST", `${TASKS}/lists/${enc(listId)}/tasks${existing ? `/${enc(existing.id)}` : ""}`, body);
  }
  return { ensureFile, writeDoc, writeSheet, ensureTaskList, listMissionTasks, writeTask, taskMarker };
}
