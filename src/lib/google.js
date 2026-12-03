// Official Google Cloud Translation API (v2). An API key is required; there is no free fallback.
// No Chrome API here, so it can be unit-tested with plain Node and a fake fetch.
import { isAuto } from './text.js';

export const ENDPOINT = 'https://translation.googleapis.com/language/translate/v2';
export const REQUEST_TIMEOUT_MS = 10000;

export async function translateGoogle(text, from, to, { apiKey }) {
  const body = { q: text, target: to, format: 'text' };
  // Leaving out `source` makes Google detect the language; it rejects source: 'auto'.
  if (!isAuto(from)) body.source = from;

  let res, data;
  try {
    res = await fetch(ENDPOINT, {
      method: 'POST',
      // The key goes in a header, not the URL, so proxies and access logs don't record it.
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': apiKey },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS), // also covers reading the response body
      credentials: 'omit',
    });
    data = await res.json().catch(() => null);
  } catch (e) {
    if (e.name === 'TimeoutError') {
      throw new Error(`Google didn't answer within ${REQUEST_TIMEOUT_MS / 1000} seconds. Check your internet connection or proxy.`);
    }
    throw new Error(`Can't reach Google (${e.cause?.code || e.message}). Check your internet connection or proxy.`);
  }
  if (!res.ok) {
    const detail = data?.error?.message;
    throw new Error(`Google API ${res.status}${detail ? `: ${detail}` : ''}`);
  }
  // With format: 'text' Google returns plain text (apostrophes, quotes and & as-is), so no decoding.
  const translated = data?.data?.translations?.[0]?.translatedText;
  if (typeof translated !== 'string') throw new Error('Unexpected response from Google.');
  return translated;
}
