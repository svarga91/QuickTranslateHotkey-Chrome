import test from 'node:test';
import assert from 'node:assert';
import { isAuto, isValidLang, langName, normalizeSettings } from '../src/lib/text.js';

test('isAuto only for the word auto', () => {
  assert.ok(isAuto('auto'));
  assert.ok(isAuto(' AUTO '));
  assert.ok(!isAuto(''));
  assert.ok(!isAuto('en'));
});

test('isValidLang accepts codes Google uses', () => {
  for (const c of ['en', 'sk', 'haw', 'pt-BR', 'zh-TW', 'zh-CN']) assert.ok(isValidLang(c), c);
  for (const c of ['', 'english', 'e', 'en_US', '<b>', 'en-', 'constructor']) assert.ok(!isValidLang(c), c);
  assert.ok(!isValidLang('auto'));
  assert.ok(isValidLang('auto', { allowAuto: true }));
});

test('langName gives readable names and keeps unknown codes', () => {
  assert.strictEqual(langName('sk'), 'Slovak');
  assert.strictEqual(langName('en'), 'English');
  assert.strictEqual(langName('auto'), 'detected language');
  assert.strictEqual(langName('not a code'), 'not a code');
  assert.strictEqual(langName('constructor'), 'constructor');
});

test('normalizeSettings applies defaults', () => {
  assert.deepStrictEqual(normalizeSettings({}), { from: 'en', to: 'sk' });
  assert.deepStrictEqual(normalizeSettings({ from: ' de ', to: '' }), { from: 'de', to: 'sk' });
  assert.deepStrictEqual(normalizeSettings(), { from: 'en', to: 'sk' });
});
