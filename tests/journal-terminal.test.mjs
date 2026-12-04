import test from 'node:test';
import assert from 'node:assert/strict';
import { parseJournalTerminal } from '../src/lib/journalTerminal.js';

test('a leading +hot is a deterministic Door Potential command', () => {
  assert.deepEqual(parseJournalTerminal('+hot Windsurflehrerlizenz abschließen'), {
    command: 'door.potential.add', trigger: 'hot', title: 'Windsurflehrerlizenz abschließen', invalid: false,
  });
  assert.equal(parseJournalTerminal('   +HOT  Testeintrag  ').title, 'Testeintrag');
});

test('legacy +potential/+door aliases retain the same destination', () => {
  for (const trigger of ['potential', 'door']) {
    const command = parseJournalTerminal('+' + trigger + '  Plan prüfen');
    assert.equal(command.command, 'door.potential.add');
    assert.equal(command.title, 'Plan prüfen');
  }
});

test('ordinary text, embedded tags and other skills are not terminal commands', () => {
  for (const value of ['Heute trainiert +hot', '+fitness Training', '#hot Prüfung', '++hot Test', 'Heute +hot Liste', '+hotline Kein Befehl']) {
    assert.equal(parseJournalTerminal(value), null);
  }
});

test('empty payload or payload with only tags is rejected', () => {
  for (const value of ['+hot', '+hot   ', '+hot +fitness', '+door +relax']) {
    assert.equal(parseJournalTerminal(value).invalid, true);
  }
});

test('payload preserves Unicode and strips optional skill tags', () => {
  assert.equal(parseJournalTerminal('+hot   Äpfel für morgen kaufen +fitness\nDetails dazu').title, 'Äpfel für morgen kaufen');
  assert.equal(parseJournalTerminal('+hot\nErste Zeile\nZweite Zeile').title, 'Erste Zeile');
  assert.equal(parseJournalTerminal('+hot ' + 'x'.repeat(250)).title.length, 200);
});
