'use strict';
// The app must work with a profile that belongs to nobody: no name, no diagnostic date, no scores.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const win = {};
vm.runInNewContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8'), { window: win });
const D = win.TEF_DATA, P = win.TEF_PROFILE;
// data.js runs in its own context: copy its lists into this one before comparing.
const personal = data => Array.from(P.personal(data));

const neutral = {
  profile: { skills: [{ id: 'reading', name: 'Compréhension écrite' }, { id: 'writing', name: 'Expression écrite' }], priorities: [] },
  errors: []
};

test('the greeting has no name until the learner gives one', () => {
  assert.equal(P.greeting(9, ''), 'Bonjour');
  assert.equal(P.greeting(9, undefined), 'Bonjour');
  assert.equal(P.greeting(9, '   '), 'Bonjour');
  assert.equal(P.greeting(20, ''), 'Bonsoir');
  assert.equal(P.greeting(3, null), 'Bonsoir');
  assert.equal(P.greeting(9, 'Test'), 'Bonjour, Test');
  assert.equal(P.greeting(19, ' Test '), 'Bonsoir, Test');
});

test('a skill without a score is not scored, and its note says « à évaluer »', () => {
  assert.equal(P.scored({ id: 'reading' }), false);
  assert.equal(P.scored(null), false);
  assert.equal(P.scored({ id: 'reading', readiness: 0 }), true);
  assert.equal(P.scored({ id: 'reading', readiness: 61 }), true);
  assert.equal(P.seedNote({}), 'à évaluer');
  assert.equal(P.seedNote(undefined), 'à évaluer');
  assert.equal(P.seedNote({ diagnosticDate: 'pas une date' }), 'à évaluer');
  assert.match(P.seedNote({ diagnosticDate: '2026-01-15' }), /^Diagnostic du \d/);
});

test('the guard accepts neutral defaults and names every personal field', () => {
  assert.deepEqual(personal(neutral), []);
  assert.deepEqual(personal({}), []);
  const seeded = {
    profile: { name: 'Test', diagnosticDate: '2026-01-15', skills: [{ id: 'reading', level: 'B1', readiness: 50 }], priorities: ['x'] },
    errors: [{ id: 'e1' }]
  };
  assert.deepEqual(personal(seeded), ['profile.name', 'profile.diagnosticDate', 'profile.skills.reading.readiness',
    'profile.skills.reading.level', 'profile.priorities', 'errors']);
});

test('the page itself greets nobody by name before the script runs', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(html, /<h1 id="greeting">Bonjour<\/h1>/);
});

test('the default data keeps four skills with unique ids', () => {
  const ids = D.profile.skills.map(s => s.id);
  assert.equal(ids.length, 4);
  assert.equal(new Set(ids).size, 4);
});

// Switch this on (remove the todo) in the change that takes the seeded profile out of data.js.
// It prints field paths only, never the values.
test('the default data contains no name, no scores, no personal priorities or errors',
  { todo: 'build 49: build 48 copies the seeded profile into saved state first (choice A1)' }, () => {
    assert.deepEqual(personal(D), []);
  });

// Build 48 (choice A1): saved progress keeps a copy of the seeded profile; nobody else gets one.
const plain = x => JSON.parse(JSON.stringify(x));
const seeded = {
  profile: { name: 'Test', diagnosticDate: '2026-01-15', skills: [{ id: 'reading', name: 'CE', level: 'B1', readiness: 50 }], priorities: ['x'] },
  errors: [{ id: 'e1', wrong: 'a', correct: 'b' }]
};

test('a device with saved progress gets its own copy of the seeded profile and errors', () => {
  const c = P.adopt({ minutes: 3, updatedAt: '2026-12-01T10:00:00Z' }, seeded, '');
  assert.deepEqual(plain(c), plain({ profile: seeded.profile, errors: seeded.errors }));
  c.profile.skills[0].readiness = 1;
  assert.equal(seeded.profile.skills[0].readiness, 50, 'the copy is a deep copy');
});

test('no copy for a guest, an empty state, a state that already has a profile, or neutral defaults', () => {
  assert.equal(P.adopt({ minutes: 3 }, seeded, 'Test'), null);
  assert.equal(P.adopt({}, seeded, ''), null);
  assert.equal(P.adopt(null, seeded, ''), null);
  assert.equal(P.adopt([1], seeded, ''), null);
  assert.equal(P.adopt({ minutes: 3, profile: { name: '' } }, seeded, ''), null);
  assert.equal(P.adopt({ minutes: 3 }, neutral, ''), null);
});

test('the first run shows only with no saved state and never for a guest', () => {
  assert.equal(P.firstRunDue(null, ''), true);
  assert.equal(P.firstRunDue('', ''), true);
  assert.equal(P.firstRunDue('{}', ''), true);
  assert.equal(P.firstRunDue('{"minutes":0}', ''), false);
  assert.equal(P.firstRunDue('not json', ''), false, 'unreadable state is kept, not replaced');
  assert.equal(P.firstRunDue(null, 'Test'), false);
});

test('first-run defaults: no answers give a neutral profile', () => {
  const r = P.fromAnswers({}, D);
  assert.equal(r.examDate, '');
  assert.deepEqual(personal({ profile: r.profile, errors: [] }), []);
  assert.deepEqual(plain(r.profile.skills.map(s => s.id)), plain(D.profile.skills.map(s => s.id)));
  assert.ok(r.profile.skills.every(s => !P.scored(s)));
  assert.equal(P.greeting(9, r.profile.name), 'Bonjour');
});

test('first-run answers are kept when valid and dropped when not', () => {
  const r = P.fromAnswers({ name: '  Léa ', level: 'B1', minutes: 20, examDate: '2027-03-15' }, D);
  assert.equal(r.profile.name, 'Léa');
  assert.equal(r.profile.selfLevel, 'B1');
  assert.equal(r.profile.minutesPerDay, 20);
  assert.equal(r.examDate, '2027-03-15');
  const bad = P.fromAnswers({ name: '<b>x</b>', level: 'C2', minutes: 7, examDate: '15/03/2027' }, D);
  assert.equal(bad.profile.name, 'bx/b');
  assert.equal(bad.profile.selfLevel, undefined);
  assert.equal(bad.profile.minutesPerDay, undefined);
  assert.equal(bad.examDate, '');
  assert.equal(P.fromAnswers({ name: 'x'.repeat(50) }, D).profile.name.length, 30);
});

test('the week line shows the target only when the first run set one', () => {
  assert.equal(P.weekLine(12, {}), '🔥 12 min cette semaine');
  assert.equal(P.weekLine(undefined, null), '🔥 0 min cette semaine');
  assert.equal(P.weekLine(12, { minutesPerDay: 20 }), '🔥 12 / 140 min cette semaine');
});
