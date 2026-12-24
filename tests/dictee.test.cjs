'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.window = globalThis;
require('../errcount.js');
require('../content/listening.js');
const mod = require('../dictee.js');
const T = (mod && typeof mod.pick === 'function') ? mod : globalThis.TEF_DICTEE;
const BANK = globalThis.TEF_BANK.listening;
const POOL = T.sentences(BANK);
const DAY = 864e5;
const words = s => s.split(/\s+/).map(w => w.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '')).filter(Boolean);

test('the pool comes from the app’s own transcripts and is large enough', () => {
  assert.ok(POOL.length >= 100, `only ${POOL.length} sentences`);
  for (const L of ['A2', 'B1', 'B2', 'C1']) assert.ok(POOL.filter(s => s.level === L).length >= 10, L);
  const texts = BANK.map(x => x.text + ' ' + (x.lines || []).map(l => l[1]).join(' '));
  for (const s of POOL) assert.ok(texts.some(t => t.includes(s.text)), s.text);
  assert.equal(new Set(POOL.map(s => s.id)).size, POOL.length, 'sentence ids are unique');
});
test('no sentence has a digit, an abbreviation or a proper name; all have 6 to 14 words', () => {
  for (const s of POOL) {
    assert.ok(!/\d/.test(s.text), 'digit: ' + s.text);
    const w = words(s.text);
    assert.ok(w.length >= 6 && w.length <= 14, `${w.length} words: ${s.text}`);
    assert.ok(!w.slice(1).some(x => /^\p{Lu}/u.test(x.replace(/^\p{L}{1,2}[’']/u, ''))), 'capital inside: ' + s.text);
    assert.ok(!/\b[A-ZÀ-Ý]{2,}\b|\b(M|Mme|Dr|etc)\./.test(s.text), 'abbreviation: ' + s.text);
  }
});
test('a made-up bank: digits, abbreviations and names are skipped', () => {
  const pool = T.sentences([{ id: 'x1', level: 'B1', text: 'Le train de 17 h 15 partira avec vingt minutes de retard. Mme Durand vous attend au premier étage du bâtiment. Votre fils Adam a un peu de fièvre ce matin. Adam ne veut pas rester à l’école cet après-midi. Le cabinet reste fermé toute la semaine prochaine. Merci.' }]);
  assert.deepEqual(pool.map(s => s.text), ['Le cabinet reste fermé toute la semaine prochaine.']);
});
test('the picker never returns a sentence with digits, whatever the level and the draw', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const level of ['A2', 'B1', 'B2', 'C1', 'all', undefined]) for (let k = 0; k < 200; k++) {
    const got = T.pick(POOL, { level, rnd });
    assert.equal(got.length, 5);
    assert.equal(new Set(got.map(s => s.id)).size, 5);
    for (const s of got) assert.ok(!/\d/.test(s.text), s.text);
  }
});
test('the picker stays near the level and gives one sentence per transcript', () => {
  for (const level of ['A2', 'B1', 'B2', 'C1']) {
    const got = T.pick(POOL, { level });
    assert.ok(got.every(s => s.level === level), level);
    assert.equal(new Set(got.map(s => s.item)).size, 5);
  }
});
test('a sentence done right comes back only after 7 days', () => {
  const now = Date.UTC(2026, 11, 23), a2 = POOL.filter(s => s.level === 'A2');
  const done = Object.fromEntries(a2.map(s => [s.id, now - 6 * DAY]));
  for (let k = 0; k < 50; k++) assert.ok(T.pick(POOL, { level: 'A2', done, now }).every(s => !done[s.id]));
  const old = Object.fromEntries(a2.map(s => [s.id, now - 8 * DAY]));
  assert.ok(T.pick(POOL, { level: 'A2', done: old, now }).every(s => s.level === 'A2'));
  const all = Object.fromEntries(POOL.map(s => [s.id, now - DAY]));
  assert.deepEqual(T.pick(POOL, { level: 'B1', done: all, now }), []);
});
test('on every sentence, one wrong word and a forgotten last word are both marked', () => {
  // French « ? » and « ! » follow a no-break space: they are not words, so the last word is the one before them.
  assert.ok(POOL.some(s => /\s[?!]$/.test(s.text)), 'the pool has sentences ending in « ? »');
  for (const s of POOL) {
    const w = s.text.replace(/[\s.!?]+$/, '').split(/\s+/);
    const d = T.diff([...w.slice(0, 2), 'zzz', ...w.slice(3, -1)].join(' '), s.text);
    assert.ok(d.parts.some(p => p.t === 'wrong') && d.parts.some(p => p.t === 'missing'), s.text);
  }
});
test('the diff marks wrong, missing and extra words and counts the right ones', () => {
  const right = 'Il faut prendre l’escalier à gauche.';
  assert.equal(T.diff("il faut prendre l'escalier à gauche", right).ok, true);
  let d = T.diff('Il faut prendre l’escalier gauche', right);
  assert.deepEqual(d.parts.map(p => p.t), ['ok', 'missing', 'ok']);
  assert.deepEqual([d.ok, d.right, d.total], [false, 5, 6]);
  d = T.diff('Il faut prendre l’escalier a gauche', right);
  assert.deepEqual(d.parts.filter(p => p.t !== 'ok'), [{ t: 'wrong', typed: ['a'], right: ['à'] }]);
  d = T.diff('Il faut bien prendre l’escalier à gauche', right);
  assert.deepEqual(d.parts.filter(p => p.t !== 'ok'), [{ t: 'extra', typed: ['bien'], right: [] }]);
  assert.deepEqual([d.right, d.total, d.extra], [6, 6, 1]);
  d = T.diff('', right);
  assert.deepEqual([d.ok, d.right], [false, 0]);
});
test('the record starts empty on an old saved state, drops old entries and never touches S.items', () => {
  const now = Date.UTC(2026, 11, 23), S = { items: [{ k: 'listening', lv: 'B2', ok: 1 }] };
  const r = T.record(S, now);
  assert.deepEqual(r, { done: {}, n: 0, ok: 0, replays: 0, series: 0 });
  assert.equal(S.dictee, r);
  r.done.a = now - 40 * DAY; r.done.b = now - 2 * DAY;
  assert.deepEqual(Object.keys(T.record(S, now).done), ['b']);
  assert.deepEqual(T.record({ dictee: 'broken' }, now).n, 0);
  assert.deepEqual(S.items, [{ k: 'listening', lv: 'B2', ok: 1 }]);
});
