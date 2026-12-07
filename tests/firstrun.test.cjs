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
  { todo: 'waits for the decision on how the owner keeps his profile' }, () => {
    assert.deepEqual(personal(D), []);
  });
