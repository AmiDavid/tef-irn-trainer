'use strict';
// Error reports (build 55): a signed-in learner's report inserts one row into tef_flags; signed out, guest or offline, nothing breaks.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
// package.json says "type": "module", so the browser file is run here as a plain script with its own module object.
const mod = { exports: {} };
new Function('module', fs.readFileSync(path.join(__dirname, '..', 'support.js'), 'utf8'))(mod);
const S = mod.exports;

// A fake Supabase client that records what it is asked to insert.
function fakeStore(result) {
  const calls = [];
  return { calls, from(table) { return { insert: async rowData => { calls.push({ table, row: rowData }); if (result === 'throw') throw new Error('Failed to fetch'); return result || { error: null }; } }; } };
}
const session = { user: { id: '00000000-0000-4000-8000-000000000001' } };
const flag = { sig: 'il faut que tu ___ (venir) | viennes', tid: 'g7', type: 'mcq', ai: false };

test('a report from a signed-in learner inserts exactly one row', async () => {
  const store = fakeStore();
  const r = S.row(flag, 55, '  la réponse B est\n aussi correcte ');
  const out = await S.send({ session, supabase: store }, r);
  assert.deepEqual(out, { sent: true });
  assert.equal(store.calls.length, 1);
  assert.equal(store.calls[0].table, 'tef_flags');
  assert.deepEqual(store.calls[0].row, {
    question_id: 'il faut que tu ___ (venir) | viennes', lesson: 'g7', qtype: 'mcq', ai: false,
    note: 'la réponse B est aussi correcte', build: 55, user_id: session.user.id
  });
});

test('the row holds only the question, the lesson, the note and the build', () => {
  const r = S.row({ ...flag, email: 'x', name: 'y', t: 1 }, '55', undefined);
  assert.deepEqual(Object.keys(r).sort(), ['ai', 'build', 'lesson', 'note', 'qtype', 'question_id']);
  assert.equal(r.note, '');
  assert.equal(r.build, 55);
  assert.equal(S.row({ sig: 'x'.repeat(900) }, 1, 'n'.repeat(900)).question_id.length, 300);
  assert.equal(S.row({ sig: 'x' }, 1, 'n'.repeat(900)).note.length, 500);
});

test('signed out, as a guest or with no client, nothing is sent and nothing throws', async () => {
  const store = fakeStore();
  const r = S.row(flag, 55, '');
  assert.deepEqual(await S.send({ session: null, supabase: store }, r), { sent: false, why: 'local' });
  assert.deepEqual(await S.send({ session, supabase: store, guest: 'Ami' }, r), { sent: false, why: 'local' });
  assert.deepEqual(await S.send({ session, supabase: null }, r), { sent: false, why: 'local' });
  assert.deepEqual(await S.send(undefined, r), { sent: false, why: 'local' });
  assert.deepEqual(await S.send({ session, supabase: store }, S.row({}, 55, 'x')), { sent: false, why: 'empty' });
  assert.equal(store.calls.length, 0);
});

test('offline or refused by the database, the report resolves quietly', async () => {
  const r = S.row(flag, 55, '');
  assert.deepEqual(await S.send({ session, supabase: fakeStore('throw') }, r), { sent: false, why: 'offline' });
  assert.deepEqual(await S.send({ session, supabase: fakeStore({ error: { message: 'new row violates row-level security' } }) }, r), { sent: false, why: 'refused' });
});

test('the contact link stays hidden until a support address is set', () => {
  assert.equal(S.contactHref('Pasko', ''), '');
  assert.equal(S.contactHref('Pasko', 'pas une adresse'), '');
  assert.equal(S.contactHref('Erreur dans une question', 'support@example.org'), 'mailto:support@example.org?subject=Erreur%20dans%20une%20question');
  const links = [{ hidden: false, href: '#' }];
  S.wire({ querySelectorAll: () => links });
  assert.equal(links[0].hidden, !S.validContact(S.CONTACT));
});

test('the migration lets a learner insert own rows and read nothing', () => {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '003_tef_flags.sql'), 'utf8');
  assert.match(sql, /create table if not exists public\.tef_flags/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /for insert to authenticated with check \(\(select auth\.uid\(\)\) = user_id\)/);
  assert.ok(!/for (select|update|delete|all)\b/i.test(sql), 'no read, update or delete policy');
  assert.ok(!/\b(drop|alter table (?!public\.tef_flags))/i.test(sql), 'touches only its own table');
  for (const m of sql.matchAll(/\bpublic\.(\w+)/g)) assert.equal(m[1].startsWith('tef_'), true, m[1]);
});

test('a failed API call logs the route and the status, nothing else', async () => {
  const { errLine, json } = await import('../api/_lib.js');
  assert.equal(errLine('/api/tutor?x=secret', 500), '[api] /api/tutor 500');
  assert.equal(errLine(undefined, 401), '[api] ? 401');
  const seen = []; const real = console.error; console.error = (...a) => seen.push(a.join(' '));
  const res = { req: { url: '/api/analyze-writing?token=abc' }, status() { return this; }, setHeader() {}, end() {} };
  try { json(res, 200, { ok: true }); json(res, 500, { error: 'the learner wrote: bonjour' }); } finally { console.error = real; }
  assert.deepEqual(seen, ['[api] /api/analyze-writing 500']);
});
