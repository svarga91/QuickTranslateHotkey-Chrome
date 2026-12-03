import { loadSettings, saveSettings, loadApiKey, saveApiKey } from '../lib/storage.js';
import { isValidLang, langName, normalizeSettings, isAuto } from '../lib/text.js';
import { translate } from '../lib/service.js';
import { translateGoogle } from '../lib/google.js';
import { $, setStatus, currentShortcut } from './common.js';

// Suggestions for the language boxes; any code Google supports can be typed.
const COMMON = ['auto', 'ar', 'bg', 'cs', 'da', 'de', 'el', 'en', 'es', 'et', 'fi', 'fr', 'he', 'hi', 'hr', 'hu',
  'id', 'it', 'ja', 'ko', 'lt', 'lv', 'nl', 'no', 'pl', 'pt', 'pt-BR', 'ro', 'ru', 'sk', 'sl', 'sr', 'sv', 'th',
  'tr', 'uk', 'vi', 'zh-CN', 'zh-TW'];

async function init() {
  const list = $('codes');
  for (const code of COMMON) {
    const o = document.createElement('option');
    o.value = code;
    o.label = isAuto(code) ? 'detect the language' : langName(code);
    list.append(o);
  }

  const { from, to } = normalizeSettings(await loadSettings());
  $('from').value = from;
  $('to').value = to;
  showNames();
  for (const id of ['from', 'to']) {
    $(id).addEventListener('input', showNames);
    $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') saveLangs(); });
  }
  $('saveLangs').addEventListener('click', saveLangs);
  $('test').addEventListener('click', test);

  await showKeyState();
  $('saveKey').addEventListener('click', () => saveKey($('key').value));
  $('key').addEventListener('keydown', (e) => { if (e.key === 'Enter') saveKey($('key').value); });
  $('removeKey').addEventListener('click', () => saveKey(''));

  const shortcut = await currentShortcut();
  for (const id of ['shortcut1', 'shortcut2', 'shortcut3']) $(id).textContent = shortcut || 'no shortcut';
  $('shortcutNote').textContent = shortcut ? '' : 'Chrome left it without a shortcut, probably because another extension uses Alt+Q. Set one below.';
  $('shortcuts').addEventListener('click', () => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' }));
}

function showNames() {
  for (const id of ['from', 'to']) {
    const v = $(id).value.trim();
    const valid = !v || isValidLang(v, { allowAuto: id === 'from' });
    $(id).classList.toggle('invalid', !valid);
    $(`${id}Name`).textContent = v && valid ? `(${langName(v)})` : '';
  }
}

function readLangs() {
  const from = $('from').value.trim();
  const to = $('to').value.trim();
  if (from && !isValidLang(from, { allowAuto: true })) return { error: `"${from}" doesn't look like a language code.` };
  if (to && !isValidLang(to)) return { error: `"${to}" doesn't look like a language code${isAuto(to) ? ' ("auto" works only for From)' : ''}.` };
  return normalizeSettings({ from, to });
}

async function saveLangs() {
  const langs = readLangs();
  if (langs.error) return setStatus($('langStatus'), langs.error, 'error');
  await saveSettings(langs);
  $('from').value = langs.from;
  $('to').value = langs.to;
  showNames();
  setStatus($('langStatus'), `Saved: ${langName(langs.from)} → ${langName(langs.to)}.`, 'ok');
}

/** Translates a short sentence with the languages in the boxes (saved or not) and the saved key. */
async function test() {
  const langs = readLangs();
  if (langs.error) return setStatus($('langStatus'), langs.error, 'error');
  setStatus($('langStatus'), 'Translating…');
  const res = await translate({ text: 'Good morning, how are you?' }, {
    loadSettings: async () => ({ from: isAuto(langs.from) ? 'en' : langs.from, to: langs.to }),
    loadApiKey,
    provider: translateGoogle,
  });
  if (res.ok) setStatus($('langStatus'), `It works. "Good morning, how are you?" in ${res.toName}: ${res.result}`, 'ok');
  else setStatus($('langStatus'), res.error, 'error');
}

async function showKeyState() {
  const has = !!(await loadApiKey());
  $('keyState').textContent = has ? '(a key is saved)' : '(not set)';
  $('key').placeholder = has ? 'Paste a new key to replace the saved one' : 'Paste your API key';
  $('removeKey').disabled = !has;
}

async function saveKey(value) {
  const had = !!(await loadApiKey());
  await saveApiKey(value);
  $('key').value = '';
  await showKeyState();
  if (value.trim()) setStatus($('keyStatus'), 'API key saved. Use "Test translation" below to check it.', 'ok');
  else setStatus($('keyStatus'), had ? 'API key removed.' : 'Nothing to save: paste a key first.', had ? 'ok' : 'error');
}

init();
