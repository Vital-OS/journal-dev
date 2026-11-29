import { useEffect, useState } from "react";
import { useGoogle } from "../../lib/google/useGoogle.js";
import { googleErrorText } from "../../lib/google/tokens.js";
import { startPlanningSync, watchPlanning } from "../../lib/google/planningSync.js";

export default function PlanningGooglePanel({ uid }) {
  const google = useGoogle({ prepare: !!uid });
  const [live, setLive] = useState({ uid: null, data: {}, error: "" });
  useEffect(() => {
    if (!uid) return undefined;
    const stop = startPlanningSync(uid);
    const off = watchPlanning(uid, data => setLive({ uid, data, error: "" }), e => setLive({ uid, data: {}, error: e.message }));
    return () => { stop(); off(); };
  }, [uid]);
  if (!uid) return null;
  const data = live.uid === uid ? live.data : {};
  const state = data.state || {};
  const files = Object.entries(data).filter(([key, f]) => key !== "state" && f.id && ["doc", "sheet"].includes(f.type));
  return (
    <details className="gv2-frame">
      <summary><b>Google · Planungsbuch</b><span>{google.connected ? state.error ? "Abgleich offen" : state.syncedAt ? "Verbunden" : "Wird angelegt …" : "Nicht verbunden"}</span></summary>
      <p className="gv2-epi">Journal-dev speichert zuerst. Frame und IPW stehen in Docs, Jahresziel und Quartalsfokus im Jahres-Doc, Monthly Missions in Sheets. Der erste Schritt erscheint in Google Tasks; sein Erledigt-Status wird zurück übernommen. Freie Notizen im Doc und im Sheet-Tab „Freie Notizen“ bleiben erhalten.</p>
      <div className="dv2-src">
        <button type="button" className="dv2-link" disabled={google.busy} onClick={google.connect}>{google.busy ? "Verbinde …" : google.connected ? "Google neu verbinden" : "Google verbinden"}</button>
        {google.connected && <span>Abgleich im Hintergrund, solange Game geöffnet ist.</span>}
      </div>
      {(google.error || state.error || (live.uid === uid && live.error)) && <p className="dv2-empty" role="status">{google.error || googleErrorText(new Error(state.error || live.error))}</p>}
      {files.map(([key, f]) => <p className="gv2-epi" key={key}><a className="dv2-link" href={`https://docs.google.com/${f.type === "doc" ? "document" : "spreadsheets"}/d/${encodeURIComponent(f.id)}/edit`} target="_blank" rel="noreferrer">{f.title} ↗</a>{f.error && <small> · Abgleich offen</small>}</p>)}
    </details>
  );
}
