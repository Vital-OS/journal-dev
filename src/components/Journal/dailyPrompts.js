// Daily Prompts des v1-Composers: die zwölf Fragen aus Elliott Hulse,
// „The Clarity Switch“ Kap. 5, im englischen Original und in Buchreihenfolge
// (Truth → Light → The Way). Deutsche Übertragung optional: dailyPrompts.de.json.
import DE from "./dailyPrompts.de.json" with { type: "json" };

export const DAILY_PROMPTS = Object.freeze([
  "What story am I telling myself right now?",
  "Is this story true — or just my interpretation?",
  "How do I feel when I believe this story?",
  "If I continue inside this story, will it set me free?",
  "What am I feeling right now — honestly?",
  "Is this feeling drawing me into light (peace, clarity, courage) or pulling me into shadow (confusion, fear, shame)?",
  "What unmet need is this feeling revealing?",
  "How would I feel if this need was fully met?",
  "Given the truth I see and the light I feel, what is the next right step?",
  "Does this action move me closer to alignment — or further away?",
  "What would it look like to take this step with courage and peace?",
  "If I stayed on this path, where would it lead me in a year?",
]);

// Ein Prompt pro Kalendertag, über den Tag stabil. lang "de" nutzt die Übertragung.
export function promptForDate(dateStr, lang = "en", prompts = DAILY_PROMPTS) {
  const [y, m, d] = String(dateStr || "").split("-").map(Number);
  const dayOfYear = y && m && d ? Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000) : 0;
  const prompt = prompts[dayOfYear % prompts.length];
  return lang === "de" && typeof DE[prompt] === "string" ? DE[prompt] : prompt;
}
