// The translation step shared by the page overlay (via background.js) and the popup.
// Storage and the provider are passed in, so it can be unit-tested with plain Node.
import { MAX_CHARS, isAuto, langName, normalizeSettings } from './text.js';

/**
 * Translates `text` from `from` into `to` (or the other way round when `reverse` is set: typed text
 * in your language). Never throws; returns one of:
 *   { ok: true, result, from, to }
 *   { ok: false, error, setup }   setup: 'key' or 'from' when the user has to change something
 *                                 in Options first, otherwise undefined
 */
export async function translate({ text, reverse = false }, { loadSettings, loadApiKey, provider }) {
  const { from: f, to: t } = normalizeSettings(await loadSettings());
  const [from, to] = reverse ? [t, f] : [f, t];

  text = String(text ?? '').trim();
  if (!text) return { ok: false, error: 'Nothing to translate.' };
  if (text.length > MAX_CHARS) {
    return {
      ok: false,
      error: `The text is too long (${text.length.toLocaleString('en')} characters). ` +
        `Select at most ${MAX_CHARS.toLocaleString('en')} characters.`,
    };
  }
  if (isAuto(to)) {
    // Typed text is translated into `from`, so it needs a real language, not "auto".
    return { ok: false, setup: 'from', error: `To translate typed text, set "From" to a language code instead of "auto".` };
  }

  const apiKey = String((await loadApiKey()) || '').trim();
  if (!apiKey) {
    return { ok: false, setup: 'key', error: 'Quick Translate Hotkey needs a Google Cloud Translation API key.' };
  }
  try {
    const result = await provider(text, from, to, { apiKey });
    if (!result) return { ok: false, error: 'Translation failed: empty result.' };
    return { ok: true, result, from, to, fromName: langName(from), toName: langName(to) };
  } catch (e) {
    return { ok: false, error: `Translation failed: ${e.message}` };
  }
}
