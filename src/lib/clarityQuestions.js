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
    "Bringt mich dieser Schritt näher an die Führung meines inneren Königs – zu meiner Krönung – oder weiter weg?",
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
  ["Light", "Drei, vier Schlüsselmomente: Was geschah, was fühlte ich – Licht oder Schatten?"],
  ["Light", "Welches Gefühl oder welcher Auslöser hat sich wiederholt – worauf zeigt es?"],
  ["Truth", "Ehrlich vor meinem König: Wo bin ich heute von seiner Führung abgewichen – und wo war ich gekrönt?"],
  ["The Way", "Ein kleiner, konkreter Vorsatz für morgen:"],
]);

// Tagesnummer aus "YYYY-MM-DD" (UTC-unabhängig, nur Kalendertag) für die Rotation.
function dayNumber(dateIso) {
  const [y, m, d] = String(dateIso || "").split("-").map(Number);
  if (!y || !m || !d) return 0;
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

// Tagesphase nach Clarity Compass: morgens Contemplation (Truth), abends Examen (Light),
// dazwischen der Switch selbst. Stunde = lokale Uhrzeit 0–23.
export function clarityPhase(hour) {
  if (hour >= 4 && hour < 11) return "morgen";
  if (hour >= 18 || hour < 4) return "abend";
  return "tag";
}

// Je Säule eine Frage des Tages; rotiert täglich durch die vier Fragen, damit sich
// nach und nach alle zwölf Switch-Fragen zeigen, ohne dass alles auf einmal kommt.
export function switchQuestionsFor(dateIso) {
  const n = dayNumber(dateIso);
  return CLARITY_SWITCH.map((pillar) => ({ key: pillar.key, label: pillar.label, text: pillar.questions[((n % 4) + 4) % 4] }));
}

// Tägliche Leitfragen für den Composer: { phase, title, questions: [{ key, label, text }] }.
export function dailyClarityPrompts(dateIso, hour) {
  const phase = clarityPhase(hour);
  if (phase === "morgen") {
    return { phase, title: "Morgen · Contemplation", questions: CONTEMPLATION.map((text, i) => ({ key: `morgen-${i}`, label: "Truth", text })) };
  }
  if (phase === "abend") {
    return { phase, title: "Abend · Examen", questions: EXAMEN.map(([label, text], i) => ({ key: `abend-${i}`, label, text })) };
  }
  return { phase, title: "Clarity Switch · Truth → Light → The Way", questions: switchQuestionsFor(dateIso) };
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
