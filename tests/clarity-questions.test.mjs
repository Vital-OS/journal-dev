import { test } from "node:test";
import assert from "node:assert/strict";
import { CLARITY_SWITCH, LEITFRAGE_PREFIX, appendLeitfrage, clarityPhase, dailyClarityPrompts, SWITCH_ENTRY } from "../src/lib/clarityQuestions.js";

test("Switch hat je Säule vier Fragen in der Reihenfolge Truth → Light → The Way", () => {
  assert.deepEqual(CLARITY_SWITCH.map((p) => p.key), ["truth", "light", "way"]);
  for (const pillar of CLARITY_SWITCH) assert.equal(pillar.questions.length, 4);
});

test("Tagsüber stehen die drei Einstiegsfragen, unabhängig vom Datum", () => {
  assert.deepEqual(SWITCH_ENTRY.map((q) => q.text), CLARITY_SWITCH.map((p) => p.questions[0]));
  assert.deepEqual(dailyClarityPrompts(14).questions, SWITCH_ENTRY);
});

test("Tagesphase: Morgen-Contemplation, Tag-Switch, Abend-Examen", () => {
  assert.equal(clarityPhase(6), "morgen");
  assert.equal(clarityPhase(13), "tag");
  assert.equal(clarityPhase(21), "abend");
  assert.equal(clarityPhase(2), "abend");
  assert.equal(dailyClarityPrompts(7).title, "Morgen · Contemplation");
  assert.equal(dailyClarityPrompts(20).questions.length, 4);
  assert.equal(dailyClarityPrompts(14).questions.length, 3);
});

test("Leitfrage wird markiert angehängt und nicht doppelt eingefügt", () => {
  const once = appendLeitfrage("Heute war viel los.  ", "Was fühle ich gerade?");
  assert.equal(once, `Heute war viel los.\n\n${LEITFRAGE_PREFIX}Was fühle ich gerade?\n`);
  assert.equal(appendLeitfrage(once, "Was fühle ich gerade?"), once);
  assert.equal(appendLeitfrage("", "X?"), `${LEITFRAGE_PREFIX}X?\n`);
});
