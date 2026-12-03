import test from 'node:test';
import assert from 'node:assert';
import { translateGoogle, ENDPOINT } from '../src/lib/google.js';

// Replaces fetch for one test. `respond` gets (url, options) and returns a fake response or throws.
function fakeFetch(t, respond) {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, options) => { calls.push({ url, options }); return respond(url, options); };
  t.after(() => { globalThis.fetch = original; });
  return calls;
}
const ok = (body) => ({ ok: true, status: 200, json: async () => body });
const translated = (text) => ok({ data: { translations: [{ translatedText: text }] } });

test('sends the key in a header, never in the URL', async (t) => {
  const calls = fakeFetch(t, () => translated('Ahoj'));
  assert.strictEqual(await translateGoogle('Hello', 'en', 'sk', { apiKey: 'SECRET' }), 'Ahoj');
  assert.strictEqual(calls[0].url, ENDPOINT);
  assert.ok(!calls[0].url.includes('SECRET'));
  assert.strictEqual(calls[0].options.headers['X-Goog-Api-Key'], 'SECRET');
  assert.ok(!calls[0].options.body.includes('SECRET'));
  assert.deepStrictEqual(JSON.parse(calls[0].options.body), { q: 'Hello', target: 'sk', format: 'text', source: 'en' });
});

test('from = auto leaves out source (Google rejects source: auto)', async (t) => {
  const calls = fakeFetch(t, () => translated('Ahoj'));
  await translateGoogle('Hello', 'auto', 'sk', { apiKey: 'K' });
  assert.ok(!('source' in JSON.parse(calls[0].options.body)));
});

test('Google error message is passed on', async (t) => {
  fakeFetch(t, () => ({ ok: false, status: 400, json: async () => ({ error: { message: 'API key not valid.' } }) }));
  await assert.rejects(translateGoogle('Hello', 'en', 'sk', { apiKey: 'K' }), { message: 'Google API 400: API key not valid.' });
});

test('timeout gives a plain message', async (t) => {
  fakeFetch(t, () => { throw new DOMException('timed out', 'TimeoutError'); });
  await assert.rejects(translateGoogle('Hello', 'en', 'sk', { apiKey: 'K' }), /didn't answer within 10 seconds/);
});

test('network error gives a plain message', async (t) => {
  fakeFetch(t, () => { throw Object.assign(new TypeError('fetch failed'), { cause: { code: 'ENOTFOUND' } }); });
  await assert.rejects(translateGoogle('Hello', 'en', 'sk', { apiKey: 'K' }), /Can't reach Google \(ENOTFOUND\)/);
});

test('unexpected response shape is reported', async (t) => {
  fakeFetch(t, () => ok({ something: 'else' }));
  await assert.rejects(translateGoogle('Hello', 'en', 'sk', { apiKey: 'K' }), /Unexpected response/);
});
