import { test } from "node:test";
import assert from "node:assert/strict";
import { CLARITY_SWITCH, LEITFRAGE_PREFIX, appendLeitfrage, clarityPhase, dailyClarityPrompts, switchQuestionsFor } from "../src/lib/clarityQuestions.js";

test("Switch hat je Säule vier Fragen in der Reihenfolge Truth → Light → The Way", () => {
  assert.deepEqual(CLARITY_SWITCH.map((p) => p.key), ["truth", "light", "way"]);
  for (const pillar of CLARITY_SWITCH) assert.equal(pillar.questions.length, 4);
});

test("Fragen des Tages rotieren und decken in vier Tagen alle zwölf ab", () => {
  const seen = new Set();
  for (const date of ["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02"]) {
    const qs = switchQuestionsFor(date);
    assert.deepEqual(qs.map((q) => q.key), ["truth", "light", "way"]);
    qs.forEach((q) => seen.add(q.text));
  }
  assert.equal(seen.size, 12);
  assert.deepEqual(switchQuestionsFor("2026-11-29"), switchQuestionsFor("2026-12-03"));
});

test("Ungültiges Datum fällt auf die Kernfragen zurück", () => {
  assert.deepEqual(switchQuestionsFor("").map((q) => q.text), CLARITY_SWITCH.map((p) => p.questions[0]));
});

test("Tagesphase: Morgen-Contemplation, Tag-Switch, Abend-Examen", () => {
  assert.equal(clarityPhase(6), "morgen");
  assert.equal(clarityPhase(13), "tag");
  assert.equal(clarityPhase(21), "abend");
  assert.equal(clarityPhase(2), "abend");
  assert.equal(dailyClarityPrompts("2026-11-29", 7).title, "Morgen · Contemplation");
  assert.equal(dailyClarityPrompts("2026-11-29", 20).questions.length, 6);
  assert.equal(dailyClarityPrompts("2026-11-29", 14).questions.length, 3);
});

test("Leitfrage wird markiert angehängt und nicht doppelt eingefügt", () => {
  const once = appendLeitfrage("Heute war viel los.  ", "Was fühle ich gerade?");
  assert.equal(once, `Heute war viel los.\n\n${LEITFRAGE_PREFIX}Was fühle ich gerade?\n`);
  assert.equal(appendLeitfrage(once, "Was fühle ich gerade?"), once);
  assert.equal(appendLeitfrage("", "X?"), `${LEITFRAGE_PREFIX}X?\n`);
});
