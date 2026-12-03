// Where things are kept:
//   chrome.storage.sync   { from, to }        languages, synced with your Chrome profile
//   chrome.storage.local  { googleApiKey }    the API key, on this computer only (never synced)
export const API_KEY = 'googleApiKey';

export async function loadSettings() {
  return chrome.storage.sync.get({ from: '', to: '' });
}

export async function saveSettings({ from, to }) {
  await chrome.storage.sync.set({ from, to });
}

export async function loadApiKey() {
  const stored = await chrome.storage.local.get({ [API_KEY]: '' });
  return String(stored[API_KEY] || '').trim();
}

/** An empty key removes the saved one. */
export async function saveApiKey(key) {
  key = String(key || '').trim();
  if (key) await chrome.storage.local.set({ [API_KEY]: key });
  else await chrome.storage.local.remove(API_KEY);
}
