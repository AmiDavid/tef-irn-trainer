'use strict';
// Server-side input size limits (api/_limits.js): oversized learner input is refused with 413 before any paid AI call.
const test = require('node:test');
const assert = require('node:assert/strict');

const load = () => import('../api/_limits.js');

test('limitText and limitJSON accept normal input and refuse oversized input with 413', async () => {
  const { LIMITS, limitText, limitJSON } = await load();
  assert.equal(limitText('Bonjour', 10, 'texte'), 'Bonjour');
  assert.equal(limitText(undefined, 10, 'texte'), '');
  assert.throws(() => limitText('x'.repeat(11), 10, 'texte'), e => e.status === 413 && /texte/.test(e.message));
  const errs = [{ original: 'a', correction: 'b' }];
  assert.equal(limitJSON(errs, 1000, 'erreurs'), errs);
  assert.throws(() => limitJSON(['x'.repeat(100)], 50, 'erreurs'), e => e.status === 413);
  const loop = {}; loop.self = loop;
  assert.throws(() => limitJSON(loop, 50, 'profil'), e => e.status === 400);
  // Generous: a long TEF writing (about 450 words) is far under the cap.
  assert.ok('mot '.repeat(450).length < LIMITS.text / 5);
});

/* Calls a route handler with a fake signed-in user. Any request to a paid AI API fails the test. */
async function call(route, payload) {
  process.env.SUPABASE_URL = 'https://example.invalid';
  process.env.SUPABASE_ANON_KEY = 'test';
  process.env.ALLOWED_EMAILS = 'a@b.c'; // the owner tier: no quota, as before build 50
  delete process.env.OPEN_ACCESS;
  const paid = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).endsWith('/auth/v1/user')) return { ok: true, json: async () => ({ id: 'u1', email: 'a@b.c' }) };
    paid.push(String(url));
    throw new Error('paid API must not be called');
  };
  const res = { statusCode: 0, headers: {}, out: '',
    status(c) { this.statusCode = c; return this; }, setHeader(k, v) { this.headers[k] = v; }, end(s) { this.out = s || ''; } };
  const req = { method: 'POST', headers: { authorization: 'Bearer t' }, body: payload };
  try { await (await import(route)).default(req, res); } finally { globalThis.fetch = realFetch; }
  return { status: res.statusCode, body: res.out ? JSON.parse(res.out) : null, paid };
}

test('each paid route refuses an oversized field with 413 and calls no AI API', async () => {
  const { LIMITS } = await load();
  const big = n => 'x'.repeat(n + 1);
  const cases = [
    ['../api/analyze-writing.js', { text: big(LIMITS.text), task: 'T' }],
    ['../api/analyze-writing.js', { text: 'ok', errors: [big(LIMITS.errors)] }],
    ['../api/analyze-notes.js', { image: 'data:image/png;base64,' + big(LIMITS.image) }],
    ['../api/analyze-notes.js', { text: big(LIMITS.text) }],
    ['../api/analyze-speech.js', { audio: 'data:audio/webm;base64,' + big(LIMITS.audio) }],
    ['../api/tutor.js', { message: big(LIMITS.message) }],
    ['../api/tutor.js', { message: 'ok', profile: { notes: big(LIMITS.profile) } }],
    ['../api/realtime-token.js', { mode: 'exam', prompt: big(LIMITS.task) }],
    ['../api/generate-exercises.js', { topic: { id: 'g1', title: 'T', rule: [big(LIMITS.topic)] } }],
  ];
  process.env.OPENAI_API_KEY = 'test';
  for (const [route, payload] of cases) {
    const r = await call(route, payload);
    assert.equal(r.status, 413, route + ' ' + JSON.stringify(r.body));
    assert.match(r.body.error, /trop volumineux/);
    assert.deepEqual(r.paid, [], route);
  }
});

test('a normal-sized request passes the limits and reaches the AI call', async () => {
  process.env.ANTHROPIC_API_KEY = 'sk-ant-test';
  const r = await call('../api/analyze-writing.js', { text: 'Je voudrais vous informer que…', task: 'Lettre', errors: [] });
  assert.equal(r.paid.length, 1);
  assert.match(r.paid[0], /api\.anthropic\.com/);
});
