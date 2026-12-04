import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

test('Habits routes belong to Journal; the old worker URL remains a worker', () => {
  const config = JSON.parse(readFileSync(new URL('../firebase.json', import.meta.url)));
  const journal = config.hosting.find(h => h.target === 'v2');
  for (const path of ['/habits', '/habits/', '/mini/habits', '/mini/habits/']) {
    assert.equal(journal.redirects.find(r => r.source === path)?.destination, '/#v2/habits');
  }
  assert.ok(!journal.redirects.some(r => r.source.includes('**')));
  const legacy = config.hosting.find(h => h.target === 'habits');
  assert.equal(legacy.public, 'hosting/habits-redirect');
  assert.ok(!legacy.redirects.some(r => r.source.includes('**')), 'legacy worker URLs must serve JavaScript rather than follow a cross-origin redirect');
  assert.equal(readFileSync(new URL('../hosting/habits-redirect/retire-habits.js', import.meta.url), 'utf8'), readFileSync(new URL('../public/mini/habits/sw.js', import.meta.url), 'utf8'));
  assert.equal(config.hosting.find(h => h.target === 'habits').redirects[0].destination, 'https://vos-journal.web.app/#v2/habits');
});

test('the retired Habits worker unregisters itself without deleting account data or other workers', async () => {
  const handlers = {};
  let unregistered = 0;
  const context = vm.createContext({ self: {
    addEventListener(type, fn) { handlers[type] = fn; },
    skipWaiting: async () => {},
    registration: { unregister: async () => { unregistered++; } },
  }});
  vm.runInContext(readFileSync(new URL('../public/mini/habits/sw.js', import.meta.url), 'utf8'), context);
  let done;
  handlers.activate({ waitUntil(promise) { done = promise; } });
  await done;
  assert.equal(unregistered, 1);
  assert.equal(handlers.fetch, undefined);
  assert.equal(handlers.push, undefined);
});
