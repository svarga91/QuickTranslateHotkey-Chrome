import test from 'node:test';
import assert from 'node:assert';
import { translate } from '../src/lib/service.js';
import { MAX_CHARS } from '../src/lib/text.js';

// Fake storage and provider; records what the provider was asked.
function deps({ from = 'en', to = 'sk', key = 'K', result = 'Ahoj', fail } = {}) {
  const calls = [];
  return {
    calls,
    loadSettings: async () => ({ from, to }),
    loadApiKey: async () => key,
    provider: async (text, f, t, opts) => {
      calls.push({ text, from: f, to: t, opts });
      if (fail) throw new Error(fail);
      return result;
    },
  };
}

test('selected text goes from -> to', async () => {
  const d = deps();
  const res = await translate({ text: ' Hello ' }, d);
  assert.deepStrictEqual(d.calls[0], { text: 'Hello', from: 'en', to: 'sk', opts: { apiKey: 'K' } });
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.result, 'Ahoj');
  assert.strictEqual(res.fromName, 'English');
  assert.strictEqual(res.toName, 'Slovak');
});

test('typed text (reverse) goes to -> from', async () => {
  const d = deps();
  await translate({ text: 'Ahoj', reverse: true }, d);
  assert.strictEqual(d.calls[0].from, 'sk');
  assert.strictEqual(d.calls[0].to, 'en');
});

test('typed text with from = auto asks for a real code and sends nothing', async () => {
  const d = deps({ from: 'auto' });
  const res = await translate({ text: 'Ahoj', reverse: true }, d);
  assert.strictEqual(res.ok, false);
  assert.strictEqual(res.setup, 'from');
  assert.strictEqual(d.calls.length, 0);
});

test('selected text with from = auto is allowed', async () => {
  const d = deps({ from: 'auto' });
  assert.strictEqual((await translate({ text: 'Hello' }, d)).ok, true);
  assert.strictEqual(d.calls[0].from, 'auto');
});

test('empty settings use the defaults', async () => {
  const d = deps({ from: '', to: '' });
  await translate({ text: 'Hello' }, d);
  assert.strictEqual(d.calls[0].from, 'en');
  assert.strictEqual(d.calls[0].to, 'sk');
});

test('no API key: setup error, nothing sent', async () => {
  const d = deps({ key: '  ' });
  const res = await translate({ text: 'Hello' }, d);
  assert.strictEqual(res.setup, 'key');
  assert.strictEqual(d.calls.length, 0);
});

test('too long text is refused before sending', async () => {
  const d = deps();
  const res = await translate({ text: 'a'.repeat(MAX_CHARS + 1) }, d);
  assert.match(res.error, /too long/);
  assert.strictEqual(d.calls.length, 0);
  assert.strictEqual((await translate({ text: 'a'.repeat(MAX_CHARS) }, d)).ok, true);
});

test('empty text is not sent', async () => {
  const d = deps();
  assert.strictEqual((await translate({ text: '   ' }, d)).ok, false);
  assert.strictEqual(d.calls.length, 0);
});

test('provider errors are returned, not thrown', async () => {
  const res = await translate({ text: 'Hello' }, deps({ fail: 'Google API 403: forbidden' }));
  assert.deepStrictEqual(res, { ok: false, error: 'Translation failed: Google API 403: forbidden' });
});

test('empty result is an error', async () => {
  const res = await translate({ text: 'Hello' }, deps({ result: '' }));
  assert.strictEqual(res.ok, false);
});
