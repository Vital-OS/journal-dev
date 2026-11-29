// Clarity Switch · tägliche Leitfragen für Observe (rein, ohne Netz, getestet).
// Quelle: Elliott Hulse, „The Clarity Switch“ Kap. 5 (je vier Fragen zu Truth/Light/The Way)
// und Kap. 7 „Clarity Compass“ (Contemplation morgens, Daily Examen abends).
// Wörtliche deutsche Übertragung der Buchfragen, keine eigene Sprache; Clarity-Begriffe
// (Truth, Light, The Way, Alignment) bleiben im Original.

export const LEITFRAGE_PREFIX = "Leitfrage: ";

export const CLARITY_SWITCH = Object.freeze([
  Object.freeze({ key: "truth", label: "Truth", questions: Object.freeze([
    "Welche Geschichte erzähle ich mir gerade?",
    "Ist diese Geschichte wahr – oder nur meine Interpretation?",
    "Wie fühle ich mich, wenn ich diese Geschichte glaube?",
    "Wenn ich in dieser Geschichte weiterlebe – wird sie mich frei machen?",
  ]) }),
  Object.freeze({ key: "light", label: "Light", questions: Object.freeze([
    "Was fühle ich gerade – ehrlich?",
    "Zieht mich dieses Gefühl ins Licht (Frieden, Klarheit, Mut) oder in den Schatten (Verwirrung, Angst, Scham)?",
    "Welches unerfüllte Bedürfnis zeigt dieses Gefühl?",
    "Wie würde ich mich fühlen, wenn dieses Bedürfnis vollständig erfüllt wäre?",
  ]) }),
  Object.freeze({ key: "way", label: "The Way", questions: Object.freeze([
    "Was ist – mit der Wahrheit, die ich sehe, und dem Licht, das ich fühle – der nächste richtige Schritt?",
    "Bringt mich diese Handlung näher zu Alignment – oder weiter weg?",
    "Wie würde es aussehen, diesen Schritt mit Mut und Frieden zu gehen?",
    "Wenn ich auf diesem Weg bliebe – wohin würde er mich in einem Jahr führen?",
  ]) }),
].map((pillar) => Object.freeze({ ...pillar, prompt: pillar.questions[0] })));

// Clarity Compass, Contemplation (Kap. 7, Schritte 06 und 08).
const CONTEMPLATION = Object.freeze([
  "Was ist heute wahr für mich – Wünsche, Ängste, Verwirrung, Dankbarkeit?",
  "Die Wahrheit für mich heute ist …",
]);

// Clarity Compass, Daily Examen (Kap. 7, Schritte 03, 04 und 07).
const EXAMEN = Object.freeze([
  ["Light", "Drei konkrete Momente des Tages, für die ich dankbar bin:"],
  ["Light", "Was ist passiert? Was habe ich gefühlt? War es Licht (Frieden, Mut, Klarheit) oder Schatten (Verwirrung, Angst, Scham)?"],
  ["The Way", "Fokus für morgen – ein kleiner, konkreter Vorsatz:"],
]);

// Tagesphase nach Clarity Compass: morgens Contemplation (Truth), abends Examen (Light),
// dazwischen der Switch selbst. Stunde = lokale Uhrzeit 0–23.
export function clarityPhase(hour) {
  if (hour >= 4 && hour < 11) return "morgen";
  if (hour >= 18 || hour < 4) return "abend";
  return "tag";
}

// Tagsüber die drei Einstiegsfragen des Switch. Die Vertiefung (Fragen 2–4 je Säule)
// stellt die KI-Rückfrage entlang des Katalogs — Observe bleibt einfach.
export const SWITCH_ENTRY = Object.freeze(CLARITY_SWITCH.map(({ key, label, questions }) => Object.freeze({ key, label, text: questions[0] })));

// Tägliche Leitfragen für den Composer: { phase, title, questions: [{ key, label, text }] }.
export function dailyClarityPrompts(hour) {
  const phase = clarityPhase(hour);
  if (phase === "morgen") {
    return { phase, title: "Morgen · Contemplation", questions: CONTEMPLATION.map((text, i) => ({ key: `morgen-${i}`, label: "Truth", text })) };
  }
  if (phase === "abend") {
    return { phase, title: "Abend · Examen", questions: EXAMEN.map(([label, text], i) => ({ key: `abend-${i}`, label, text })) };
  }
  return { phase, title: "Clarity Switch · Truth → Light → The Way", questions: SWITCH_ENTRY };
}

// Fügt eine Leitfrage als markierte Zeile an den Entwurf an (Antwort folgt darunter).
// Steht dieselbe Frage schon im Text, bleibt der Entwurf unverändert.
export function appendLeitfrage(draft, question) {
  const line = LEITFRAGE_PREFIX + question;
  const text = String(draft || "");
  if (text.split("\n").some((row) => row.trim() === line)) return text;
  const head = text.replace(/\s+$/, "");
  return `${head}${head ? "\n\n" : ""}${line}\n`;
}
