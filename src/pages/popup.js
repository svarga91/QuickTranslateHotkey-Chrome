// The toolbar popup: type or paste text and translate it. Also opens when Alt+Q is pressed on a
// page where extensions can't run (chrome:// pages, the Chrome Web Store, the PDF viewer).
import { loadSettings, loadApiKey } from '../lib/storage.js';
import { normalizeSettings, langName, isAuto } from '../lib/text.js';
import { translate } from '../lib/service.js';
import { translateGoogle } from '../lib/google.js';
import { $, currentShortcut } from './common.js';

// Default direction is the same as typing after Alt+Q: your language -> `from`.
let reverse = true;
let settings;

async function init() {
  settings = normalizeSettings(await loadSettings());
  // Typed text can't go into "auto"; start the other way round then.
  if (isAuto(settings.from)) reverse = false;
  showDirection();
  $('swap').addEventListener('click', () => { reverse = !reverse; showDirection(); $('text').focus(); });
  $('go').addEventListener('click', go);
  $('text').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); go(); }
  });
  $('copy').addEventListener('click', async () => {
    await navigator.clipboard.writeText($('result').textContent);
    $('copy').textContent = 'Copied';
  });
  const openOptions = () => { chrome.runtime.openOptionsPage(); window.close(); };
  $('options').addEventListener('click', openOptions);
  $('setupBtn').addEventListener('click', openOptions);
  $('shortcut').textContent = (await currentShortcut()) || 'your shortcut';
  if (!(await loadApiKey())) showError({ setup: 'key', error: 'Add your Google Cloud Translation API key in Options first.' });
  $('text').focus();
}

function showDirection() {
  const [a, b] = reverse ? [settings.to, settings.from] : [settings.from, settings.to];
  $('dir').textContent = `${langName(a)} → ${langName(b)}`;
  $('text').placeholder = `${isAuto(a) ? 'Text in any language' : `${langName(a)} text`}`;
}

function showError(res) {
  $('error').textContent = res?.error || '';
  $('setupBtn').textContent = res?.setup === 'key' ? 'Set API Key' : 'Open Options';
  $('setup').hidden = !res?.setup;
}

async function go() {
  const text = $('text').value.trim();
  if (!text) return;
  showError(null);
  $('go').disabled = true;
  $('go').textContent = 'Translating…';
  try {
    const res = await translate({ text, reverse }, { loadSettings, loadApiKey, provider: translateGoogle });
    if (!res.ok) {
      $('out').hidden = true;
      return showError(res);
    }
    $('result').textContent = res.result;
    $('copy').textContent = 'Copy';
    $('out').hidden = false;
  } finally {
    $('go').disabled = false;
    $('go').textContent = 'Translate';
  }
}

init();
