'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const mod = require('../errmap.js');
const M = (mod && typeof mod.rank === 'function') ? mod : (mod && mod.default && mod.default.rank) ? mod.default : globalThis.TEF_ERRMAP;

/* Invented subjects: every question index maps to one fiche line. kind 'fu' is a usage line; null is no match. */
const LINES = {
  ga: {0: {key: 'fl:a1', text: 'Ligne A1', head: 'Section A'}, 1: {key: 'fl:a1', text: 'Ligne A1', head: 'Section A'},
       2: {key: 'ftr:a2', text: 'x | y', head: 'Section A'}, 3: {key: 'fu:a3', text: 'Usage', kind: 'fu'}, 4: null,
       5: {key: 'ftr:a2', text: 'x | y', head: 'Section A'}, 6: {key: 'ftr:a2', text: 'x | y', head: 'Section A'}},
  gb: {0: {key: 'fl:b1', text: 'Ligne B1', head: 'Section B'}, 1: {key: 'fl:b1', text: 'Ligne B1', head: 'Section B'},
       2: {key: 'fl:b1', text: 'Ligne B1', head: 'Section B'}, 3: {key: 'fl:b2', text: 'Ligne B2', head: 'Section B'}},
};
const lineOf = (tid, i) => (LINES[tid] || {})[i] || null;
const titleOf = tid => ({ga: 'Sujet A', gb: 'Sujet B'}[tid]);
const e = (ok, a, m, t) => ({t: t || 1, d: '2026-01-01', ok: ok ? 1 : 0, n: ok ? 1 : 0, ...(a ? {a, m} : {})});

test('counts: an entry saved before build 53 is one answer, a miss when its last result was wrong', () => {
  assert.deepEqual(M.counts({t: 1, d: 'x', ok: 0, n: 0}), {a: 1, m: 1});
  assert.deepEqual(M.counts({t: 1, d: 'x', ok: 1, n: 3}), {a: 1, m: 0});
  assert.deepEqual(M.counts({ok: 1, a: 5, m: 2}), {a: 5, m: 2});
  assert.deepEqual(M.counts({ok: 1, a: 2, m: 9}), {a: 2, m: 2}, 'never more misses than answers');
  assert.deepEqual(M.counts(null), {a: 0, m: 0});
});
test('bump: one more answer, one more miss when wrong; an old entry keeps its one answer', () => {
  assert.deepEqual(M.bump(undefined, false), {a: 1, m: 1});
  assert.deepEqual(M.bump({ok: 0, n: 0}, true), {a: 2, m: 1});
  assert.deepEqual(M.bump({ok: 1, a: 4, m: 1}, false), {a: 5, m: 2});
});
test('rank: lines by miss rate, over every subject, with the counts', () => {
  const log = {
    'ga:0': e(false, 3, 2), 'ga:1': e(true, 1, 0),           // A1: 4 answers, 2 misses → 50 %
    'ga:2': e(false, 2, 2), 'ga:5': e(false), 'ga:6': e(true), // A2: 4 answers, 3 misses → 75 % (two old entries)
    'gb:0': e(false, 4, 1), 'gb:1': e(true, 4, 0),           // B1: 8 answers, 1 miss → 12.5 %
  };
  const r = M.rank(log, lineOf, {titleOf});
  assert.deepEqual(r.map(x => [x.tid, x.key, x.n, x.miss]), [['ga', 'ftr:a2', 4, 3], ['ga', 'fl:a1', 4, 2], ['gb', 'fl:b1', 8, 1]]);
  assert.equal(r[0].rate, .75); assert.equal(M.pct(r[2].rate), 13);
  assert.equal(r[0].subject, 'Sujet A'); assert.equal(r[0].head, 'Section A'); assert.equal(r[0].text, 'x | y');
  assert.deepEqual(r[0].qs, [2, 5, 6]);
});
test('rank: thin data, lines never missed, usage lines and unmatched questions stay out', () => {
  const log = {
    'gb:3': e(false, 2, 2),                    // 2 answers only
    'gb:0': e(true, 5, 0),                     // never missed
    'ga:3': e(false, 6, 6),                    // usage line
    'ga:4': e(false, 6, 6),                    // no fiche line
    'gz:0': e(false, 6, 6), 'bad': e(false, 6, 6), 'ga:x': e(false, 6, 6), // unknown subject, broken keys
  };
  assert.deepEqual(M.rank(log, lineOf, {titleOf}), []);
  assert.deepEqual(M.rank({}, lineOf), []); assert.deepEqual(M.rank(null, lineOf), []);
  assert.equal(M.rank({'gb:3': e(false, 3, 2)}, lineOf).length, 1, 'three answers are enough');
});
test('rank: ties go to more misses, then more answers, then subject and line; the log order never matters', () => {
  const log = {
    'gb:0': e(false, 4, 2),                     // B1 50 %, 2 misses
    'ga:0': e(false, 8, 4),                     // A1 50 %, 4 misses
    'gb:3': e(false, 4, 2),                     // B2 50 %, 2 misses, same counts as B1
    'ga:2': e(false, 4, 2),                     // A2 50 %, 2 misses, same counts
  };
  const want = [['ga', 'fl:a1'], ['ga', 'ftr:a2'], ['gb', 'fl:b1'], ['gb', 'fl:b2']];
  assert.deepEqual(M.rank(log, lineOf).map(x => [x.tid, x.key]), want);
  const back = Object.fromEntries(Object.entries(log).reverse());
  assert.deepEqual(M.rank(back, lineOf).map(x => [x.tid, x.key]), want);
});
test('rank: only the top ten', () => {
  const log = {}, lines = (tid, i) => ({key: 'fl:' + i, text: 'L' + i});
  for (let i = 0; i < 14; i++) log['gq:' + i] = e(false, 20, i + 1);
  const r = M.rank(log, lines);
  assert.equal(r.length, 10); assert.equal(r[0].key, 'fl:13'); assert.equal(r[9].key, 'fl:4');
  assert.equal(M.rank(log, lines, {top: 3}).length, 3);
});
test('pick: last wrong first (latest first), then never seen, then right ones (oldest first)', () => {
  const log = {'ga:1': e(true, 1, 0, 50), 'ga:2': e(false, 1, 1, 10), 'ga:5': e(false, 1, 1, 90), 'ga:6': e(true, 1, 0, 20)};
  assert.deepEqual(M.pick(log, 'ga', [0, 1, 2, 5, 6, 7], 10), [5, 2, 0, 7, 6, 1]);
  assert.deepEqual(M.pick(log, 'ga', [0, 1, 2, 5, 6, 7], 3), [5, 2, 0]);
  assert.deepEqual(M.pick({}, 'ga', [3, 3, 4]), [3, 4]);
  assert.equal(M.pick({}, 'ga', Array.from({length: 30}, (_, i) => i)).length, 10);
});
