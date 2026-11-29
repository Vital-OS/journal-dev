import { test } from "node:test";
import assert from "node:assert/strict";
import { DAILY_PROMPTS, promptForDate } from "../src/components/Journal/dailyPrompts.js";
import DE from "../src/components/Journal/dailyPrompts.de.json" with { type: "json" };

test("Zwölf Clarity-Switch-Fragen, englisch, jede mit deutscher Übertragung", () => {
  assert.equal(DAILY_PROMPTS.length, 12);
  assert.equal(DAILY_PROMPTS[0], "What story am I telling myself right now?");
  for (const p of DAILY_PROMPTS) assert.equal(typeof DE[p], "string", p);
  assert.equal(Object.keys(DE).length, 12);
});

test("Ein stabiler Prompt pro Tag, zwölf Tage ergeben alle Fragen", () => {
  assert.equal(promptForDate("2026-01-01"), DAILY_PROMPTS[0]);
  assert.equal(promptForDate("2026-01-13"), DAILY_PROMPTS[0]);
  const seen = new Set(Array.from({ length: 12 }, (_, i) => promptForDate(`2026-02-${String(i + 1).padStart(2, "0")}`)));
  assert.equal(seen.size, 12);
});

test("Deutsch nur auf Wunsch", () => {
  assert.equal(promptForDate("2026-01-01", "de"), "Welche Geschichte erzähle ich mir gerade?");
  assert.equal(promptForDate("", "en"), DAILY_PROMPTS[0]);
});
