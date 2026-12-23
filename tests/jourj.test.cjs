'use strict';
/* Jour J (build 57): the day's shape from today, the exam date and the mock history. Invented dates only. */
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.window = globalThis;
const mod = require('../jourj.js');
const J = (mod && typeof mod.plan === 'function') ? mod : globalThis.TEF_JOURJ;
const EXAM = '2031-03-20';
const before = n => new Date(Date.parse(EXAM) - n * 864e5).toISOString().slice(0, 10);
const mock = (day, type = 'full') => ({ date: day + 'T12:00:00.000Z', type });

test('no date: nothing changes', () => {
  for (const d of ['', undefined, null, 'bientôt', '2031-13-40']) {
    const p = J.plan('2031-03-01', d, []);
    assert.equal(p.type, 'none');
    assert.equal(p.newTopic, true);
    assert.equal(p.size, null);
    assert.equal(p.mock, null);
  }
  assert.equal(J.label(J.plan('2031-03-01', '', [])), 'Objectif : B2 au TEF IRN');
});

test('30 days out: a normal day, with the countdown', () => {
  const p = J.plan(before(30), EXAM, []);
  assert.deepEqual([p.type, p.daysLeft, p.newTopic, p.size, p.mock], ['normal', 30, true, null, null]);
  assert.equal(J.label(p), 'Examen dans 30 jours : objectif B2');
  assert.equal(J.plan(before(15), EXAM, []).type, 'normal');
});

test('14 days out: the taper starts, smallest size, review first, new subjects still allowed', () => {
  const p = J.plan(before(14), EXAM, []);
  assert.deepEqual([p.type, p.daysLeft, p.size, p.reviewFirst, p.newTopic, p.mock], ['taper', 14, 10, true, true, null]);
  assert.deepEqual(p.mockDays, [before(13), before(10), before(7), before(4)]);
});

test('the taper carries a mock every 3 days: 13, 10, 7 and 4 days before', () => {
  let history = [];
  const mockDays = [];
  for (let n = 14; n >= 2; n--) {
    const p = J.plan(before(n), EXAM, history);
    assert.equal(p.type, 'taper');
    if (p.mock) { mockDays.push(n); assert.equal(p.mock.done, false); history = [mock(before(n), p.mock.kind), ...history]; }
  }
  assert.deepEqual(mockDays, [13, 10, 7, 4]);
});

test('no new subject in the last 7 days', () => {
  assert.equal(J.plan(before(8), EXAM, []).newTopic, true);
  for (const n of [7, 5, 2, 1, 0]) assert.equal(J.plan(before(n), EXAM, []).newTopic, false, `${n} days before`);
});

test('3 days out: a light day, never a mock, even when one was missed', () => {
  const p = J.plan(before(3), EXAM, []);
  assert.deepEqual([p.type, p.mock, p.newTopic, p.size], ['taper', null, false, 10]);
  assert.equal(J.plan(before(2), EXAM, []).mock, null);
});

test('a missed mock moves to the next day, and is settled once done', () => {
  assert.equal(J.plan(before(12), EXAM, []).mock.kind, 'full');
  assert.equal(J.plan(before(12), EXAM, [mock(before(13))]).mock, null);
  assert.equal(J.plan(before(11), EXAM, [mock(before(12))]).mock, null);
  const today = J.plan(before(13), EXAM, [mock(before(13))]);
  assert.deepEqual(today.mock, { kind: 'full', done: true });
});

test('the mini mock when the last full one is under 3 days old; single-skill tests do not count', () => {
  assert.equal(J.plan(before(10), EXAM, [mock(before(12))]).mock.kind, 'mini');
  assert.equal(J.plan(before(10), EXAM, [mock(before(13))]).mock.kind, 'full');
  assert.equal(J.plan(before(10), EXAM, [mock(before(11), 'mini')]).mock.kind, 'full');
  assert.equal(J.plan(before(10), EXAM, [mock(before(11), 'reading')]).mock.kind, 'full');
  assert.equal(J.plan(before(13), EXAM, [mock(before(13), 'reading')]).mock.done, false);
});

test('the eve: a 15-minute warm-up, no new subject, no mock', () => {
  const p = J.plan(before(1), EXAM, []);
  assert.deepEqual([p.type, p.daysLeft, p.warmup, p.newTopic, p.mock], ['eve', 1, 15, false, null]);
  assert.equal(J.label(p), 'Examen demain : échauffement léger');
});

test('the day: no tasks', () => {
  const p = J.plan(EXAM, EXAM, []);
  assert.deepEqual([p.type, p.daysLeft, p.newTopic, p.mock, p.warmup], ['exam', 0, false, null, 0]);
  assert.equal(J.label(p), 'Jour J : c’est aujourd’hui');
});

test('the day after: the date has passed and is never shown as coming', () => {
  for (const n of [-1, -30]) {
    const p = J.plan(before(n), EXAM, []);
    assert.deepEqual([p.type, p.newTopic, p.size, p.mock], ['passed', true, null, null]);
    assert.equal(J.label(p), 'Objectif : B2 au TEF IRN');
    assert.ok(!/Examen dans|demain|aujourd/.test(J.label(p)));
  }
});

test('a date that moves: the same day goes back to normal, or into the taper', () => {
  const today = before(5);
  assert.equal(J.plan(today, EXAM, []).newTopic, false);
  const later = J.plan(today, '2031-05-02', []);
  assert.deepEqual([later.type, later.newTopic, later.size], ['normal', true, null]);
  const sooner = J.plan(before(30), before(20), []);
  assert.deepEqual([sooner.type, sooner.daysLeft, sooner.newTopic], ['taper', 10, true]);
  assert.equal(sooner.mock.kind, 'full');
  assert.equal(J.plan(today, '', []).type, 'none');
});

test('the plan changes nothing it is given', () => {
  const history = Object.freeze([Object.freeze(mock(before(13)))]);
  J.plan(before(10), EXAM, history);
  assert.equal(history.length, 1);
});
