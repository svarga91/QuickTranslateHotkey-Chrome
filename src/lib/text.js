// Text helpers. No Chrome API here, so they can be unit-tested with plain Node.

/** Longest text sent in one go. Protects against translating (and paying for) a whole page selected by mistake. */
export const MAX_CHARS = 5000;

export const DEFAULT_FROM = 'en';
export const DEFAULT_TO = 'sk';

/** Only the word "auto" means "detect the language". */
export const isAuto = (code) => String(code || '').trim().toLowerCase() === 'auto';

/** A language code Google could accept: "en", "pt-BR", "zh-TW", "haw", or "auto" when `allowAuto`. */
export function isValidLang(code, { allowAuto = false } = {}) {
  const c = String(code || '').trim();
  if (allowAuto && isAuto(c)) return true;
  return /^[a-z]{2,3}(-[a-z0-9]{2,4})?$/i.test(c);
}

let displayNames;
/** Readable name of a language code ("sk" -> "Slovak"); unknown codes are returned as they are. */
export function langName(code) {
  const c = String(code || '').trim();
  if (isAuto(c)) return 'detected language';
  try {
    displayNames ??= new Intl.DisplayNames(['en'], { type: 'language' });
    const name = displayNames.of(c);
    if (name && name.toLowerCase() !== c.toLowerCase()) return name;
  } catch {
    // Not a well-formed code: show it as it is.
  }
  return c;
}

/** The settings with defaults applied. `stored` is what chrome.storage.sync returned. */
export function normalizeSettings(stored = {}) {
  const from = String(stored.from || '').trim() || DEFAULT_FROM;
  const to = String(stored.to || '').trim() || DEFAULT_TO;
  return { from, to };
}
