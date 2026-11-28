import { useState } from "react";
const STEPS = [["truth", "Truth", "Welche Geschichte zeigt sich?"], ["light", "Light", "Was ist gerade in dir los?"], ["way", "The Way", "Was ist dein nächster stimmiger Schritt?"]];

export default function ClarityReflection({ value, readOnly = false, onChange, onExplore }) {
  const [editing, setEditing] = useState(false);
  return <section className="jv2-clarity" aria-label="Clarity Switch">
    {STEPS.filter(([key]) => editing || value[key]).map(([key, label, prompt]) => <div key={key} className="jv2-clarity-step">
      <label><b>{label}</b><small>{prompt}</small>
        {!editing || readOnly ? <p>{value[key] || "Noch offen."}</p> : <textarea rows={2} maxLength={500} value={value[key] || ""} onChange={event => onChange(key, event.target.value)} aria-label={label} placeholder="Noch offen – du kannst es ergänzen." />}
      </label>
    </div>)}
    {!readOnly && <button type="button" className="jv2-link" onClick={() => setEditing(!editing)}>{editing ? "Korrektur schließen" : "Spiegelung korrigieren"}</button>}
    {value.question && <div className="jv2-clarity-question"><p>{value.question}</p>{onExplore && !readOnly && <button type="button" className="jv2-link" onClick={onExplore}>Hier weiterdenken</button>}</div>}
    {!readOnly && <small>Eine Spiegelung zum Prüfen. Ein vorgeschlagener Schritt wird nicht automatisch zum Termin oder Tracker-Eintrag.</small>}
  </section>;
}
