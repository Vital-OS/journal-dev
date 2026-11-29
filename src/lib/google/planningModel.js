// Pure projection: Journal is authoritative; free notes never enter this projection.
export const MANAGED_RANGE = "journal_dev_planning_v1";
export const FREE_NOTES = "\n── Freie Notizen · bleibt bei Synchronisierung erhalten ──\n\n";
const domains = ["body", "being", "balance", "business"];
const labels = {
  where_am_i_now: "Wo stehe ich?", how_did_i_get_here: "Wie bin ich hierher gekommen?",
  how_do_i_feel_about_where_i_am: "Wie fühle ich mich damit?",
  what_is_working_about_where_i_am_now: "Was funktioniert?", what_is_not_working_about_where_i_am: "Was funktioniert nicht?",
  lens: "Domain Lens", vision: "Vision", chosen_man: "Identität", chosen_life: "Mein Alltag", meaning: "Bedeutung",
  horizon: "Horizont", sacrifice: "Sacrifice", law: "Law", annual_game: "Jahresergebnis", annual_evidence: "Belege",
  quarter_game: "Quartalsergebnis", quarter_evidence: "Belege",
};
const text = (v) => typeof v === "string" ? v : "";
function section(title, records, fields) {
  return [title, ...domains.flatMap(domain => ["", domain.toUpperCase(), ...fields.flatMap(key => [labels[key], text(records.find(r => r.domain === domain)?.answers?.[key]) || "—"])])].join("\n");
}
export function projectPlanning({ frame = [], freedom = [], focus = [] }, year) {
  const intro = "Journal-dev · Planungsstand\nDiesen Bereich in Journal-dev bearbeiten. Eigene Notizen unterhalb des Trenners.\n\n";
  const frameRecords = frame.map(r => ({ ...r, answers: r.questions }));
  const artifacts = [
    { key: "frame", type: "doc", title: "Journal · Frame Map", text: intro + section("Frame Map", frameRecords, Object.keys(labels).slice(0, 5)) + "\n" },
    { key: "ipw", type: "doc", title: "Journal · Ideal Parallel World", text: intro + section("Ideal Parallel World", freedom.filter(r => r.view === "ipw"), ["lens", "vision", "chosen_man", "chosen_life", "meaning", "horizon", "sacrifice", "law"]) + "\n" },
  ];
  const years = new Set([String(year), ...freedom.map(r => String(r.period).match(/^\d{4}/)?.[0]), ...focus.map(r => String(r.period).match(/^\d{4}/)?.[0])].filter(Boolean));
  for (const y of [...years].sort()) {
    const annual = freedom.filter(r => r.view === "annual" && r.period === y);
    const sections = [section(`Annual Freedom Map · ${y}`, annual, ["annual_game", "annual_evidence"])];
    for (let q = 1; q <= 4; q++) sections.push(section(`Quarterly Focus Map · ${y}-Q${q}`, freedom.filter(r => r.view === "quarterly" && r.period === `${y}-Q${q}`), ["quarter_game", "quarter_evidence"]));
    artifacts.push({ key: `annual-${y}`, type: "doc", title: `Journal · Freedom & Focus · ${y}`, text: intro + sections.join("\n\n") + "\n" });
    const rows = [["Monat", "Quartal", "Domain", "Jahresziel", "Quartalsfokus", "Monthly Mission", "Ergebnisse", "Engpass", "Kapazität", "Habits", "Routinen", "Hinzunehmen", "Streichen", "Erster Schritt", "Erledigt"]];
    for (let m = 1; m <= 12; m++) for (const domain of domains) {
      const month = `${y}-${String(m).padStart(2, "0")}`;
      const quarter = `${y}-Q${Math.ceil(m / 3)}`;
      const a = focus.find(r => r.view === "month" && r.period === month && r.domain === domain)?.answers || {};
      rows.push([month, quarter, domain, text(annual.find(r => r.domain === domain)?.answers?.annual_game), text(freedom.find(r => r.view === "quarterly" && r.period === quarter && r.domain === domain)?.answers?.quarter_game), ...["mission", "outcomes", "bottleneck", "capacity", "habits", "routines", "additions", "eliminations", "first_action"].map(k => text(a[k])), a.first_action_done ? "Ja" : "Nein"]);
    }
    artifacts.push({ key: `missions-${y}`, type: "sheet", title: `Journal · Monthly Missions · ${y}`, rows });
  }
  const tasks = focus.filter(r => r.view === "month" && /^\d{4}-\d{2}$/.test(r.period) && domains.includes(r.domain)).map(r => ({
    key: `mission:${r.period}:${r.domain}`, period: r.period, domain: r.domain,
    title: text(r.answers?.first_action).trim(), mission: text(r.answers?.mission), completed: !!r.answers?.first_action_done,
  }));
  return { artifacts, tasks };
}

// Refuse a lost/split range rather than guess and overwrite a user's notes.
// JS string lengths are UTF-16 code units, as required by Docs indexes.
export function documentUpdate(document, content) {
  if (!document.revisionId) throw new Error("Dokumentrevision fehlt; Abgleich pausiert.");
  const tab = document.tabs?.[0];
  const body = tab?.documentTab || document;
  const named = body.namedRanges?.[MANAGED_RANGE]?.namedRanges || [];
  const requests = [];
  let start = 1;
  const tabId = tab?.documentTab ? tab.documentProperties?.tabId || tab.tabProperties?.tabId : undefined;
  const location = tabId ? { tabId } : {};
  if (named.length) {
    if (named.length !== 1 || named[0].ranges?.length !== 1) throw new Error("Synchronisierter Dokumentbereich wurde verändert; bitte prüfen.");
    const range = named[0].ranges[0];
    start = range.startIndex;
    if (!(start >= 1 && range.endIndex > start)) throw new Error("Synchronisierter Dokumentbereich fehlt.");
    requests.push({ deleteNamedRange: { namedRangeId: named[0].namedRangeId, ...(tabId ? { tabsCriteria: { tabIds: [tabId] } } : {}) } }, { deleteContentRange: { range: { ...range, ...location } } });
    requests.push({ insertText: { location: { index: start, ...location }, text: content } });
  } else {
    const elements = body.body?.content || [];
    const blank = elements.length <= 2 && elements.every(e => e.sectionBreak || (e.paragraph && e.paragraph.elements?.every(p => p.textRun?.content === "\n")));
    if (!blank) throw new Error("Synchronisierter Dokumentbereich fehlt. Freie Notizen bleiben unverändert.");
    requests.push({ insertText: { location: { index: start, ...location }, text: content + FREE_NOTES } });
  }
  requests.push({ createNamedRange: { name: MANAGED_RANGE, range: { startIndex: start, endIndex: start + content.length, ...location } } });
  return { writeControl: { requiredRevisionId: document.revisionId }, requests };
}
