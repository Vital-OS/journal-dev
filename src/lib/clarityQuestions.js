// Clarity Switch · tägliche Leitfragen für Observe (rein, ohne Netz, getestet).
// Quelle: Elliott Hulse, „The Clarity Switch“ Kap. 5 (je vier Fragen zu Truth/Light/The Way)
// und Kap. 7 „Clarity Compass“ (Contemplation morgens, Daily Examen abends).
// Eigene, knappe deutsche Fassung. „God / God's will“ = innerer König / seine Führung (Krönung),
// wie in AlphaOS — Clarity Switch ist dessen vereinfachte Stufe (Observe → Operate).

export const LEITFRAGE_PREFIX = "Leitfrage: ";

export const CLARITY_SWITCH = Object.freeze([
  Object.freeze({ key: "truth", label: "Truth", prompt: "Welche Geschichte erzählst du dir gerade?", questions: Object.freeze([
    "Welche Geschichte erzähle ich mir gerade?",
    "Ist diese Geschichte wahr – oder nur meine Deutung?",
    "Wie fühle ich mich, wenn ich diese Geschichte glaube?",
    "Wenn ich in dieser Geschichte weiterlebe – macht sie mich frei?",
  ]) }),
  Object.freeze({ key: "light", label: "Light", prompt: "Was fühlst du – ehrlich – und welches Bedürfnis zeigt es?", questions: Object.freeze([
    "Was fühle ich gerade – ehrlich, nicht wie ich mich fühlen sollte?",
    "Zieht mich dieses Gefühl ins Licht, zu meinem inneren König (Ruhe, Klarheit, Mut) – oder in den Schatten (Verwirrung, Angst, Scham)?",
    "Welches unerfüllte Bedürfnis zeigt mir dieses Gefühl?",
    "Wie würde ich mich fühlen, wenn dieses Bedürfnis ganz erfüllt wäre?",
  ]) }),
  Object.freeze({ key: "way", label: "The Way", prompt: "Was ist der nächste richtige Schritt?", questions: Object.freeze([
    "Mit der Wahrheit, die ich sehe, und dem Licht, das ich spüre: Was ist der nächste richtige Schritt?",
    "Folgt dieser Schritt der Führung meines inneren Königs – oder entfernt er mich davon?",
    "Wie sähe es aus, diesen Schritt mit Mut und Ruhe zu gehen?",
    "Wenn ich auf diesem Weg bleibe – wohin führt er mich in einem Jahr?",
  ]) }),
]);

const CONTEMPLATION = Object.freeze([
  "Innerer König, zeig mir die Wahrheit: Was ist heute wahr für mich – Wünsche, Sorgen, Verwirrung, Dank?",
  "Die Wahrheit für mich heute ist …",
]);

const EXAMEN = Object.freeze([
  ["Light", "Wie sieht mein innerer König diesen Tag?"],
  ["Light", "Drei Momente von heute, für die ich dankbar bin:"],
  ["Light", "Ehrlich vor meinem König: Welcher Moment war Licht, welcher Schatten – und was habe ich gefühlt?"],
  ["The Way", "Ein kleiner, konkreter Vorsatz für morgen:"],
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
