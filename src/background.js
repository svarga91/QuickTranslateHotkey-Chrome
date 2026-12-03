// Service worker: the Alt+Q command, translation requests from the page, setup.
// The API key is read only here (and in the popup / options page), never by a script in a web page.
import { translateGoogle } from './lib/google.js';
import { translate } from './lib/service.js';
import { langName, isAuto, normalizeSettings } from './lib/text.js';
import { loadSettings, loadApiKey } from './lib/storage.js';

const deps = { loadSettings, loadApiKey, provider: translateGoogle };

chrome.commands.onCommand.addListener((command, tab) => {
  if (command === 'translate') run(tab);
});

// First install: open Options so the user can add the API key right away.
chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === 'install' && !(await loadApiKey())) chrome.runtime.openOptionsPage();
});

/**
 * Alt+Q on a tab: put the overlay script into the frame that has focus. The shortcut grants
 * activeTab, so no host permission for web pages is needed. Pages where extensions can't run
 * (chrome:// pages, the Chrome Web Store, the PDF viewer) get the popup instead.
 */
async function run(tab) {
  if (!tab?.id) return openPopup();
  const frameId = await focusedFrame(tab.id);
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id, frameIds: [frameId] }, files: ['src/content.js'] });
  } catch {
    if (frameId !== 0) {
      try {
        await chrome.scripting.executeScript({ target: { tabId: tab.id, frameIds: [0] }, files: ['src/content.js'] });
        return;
      } catch { /* fall through */ }
    }
    openPopup();
  }
}

/** The frame the user is typing or selecting in: has focus and no focused iframe inside it. 0 = the page. */
async function focusedFrame(tabId) {
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      func: () => ({
        focused: document.hasFocus(),
        inFrame: /^i?frame$/i.test(document.activeElement?.tagName || ''),
      }),
    });
    const hit = results.find((r) => r.result?.focused && !r.result.inFrame);
    return hit ? hit.frameId : 0;
  } catch {
    return 0;
  }
}

function openPopup() {
  // Available since Chrome 127; on older versions the user can click the toolbar icon.
  chrome.action.openPopup?.().catch(() => {});
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  // Only this extension's own scripts can send messages here (no externally_connectable).
  if (sender.id !== chrome.runtime.id) return false;
  handle(msg).then(sendResponse, (e) => sendResponse({ ok: false, error: String(e?.message || e) }));
  return true; // answer asynchronously
});

async function handle(msg) {
  switch (msg?.type) {
    case 'translate':
      return translate({ text: msg.text, reverse: !!msg.reverse }, deps);
    case 'settings': {
      const { from, to } = normalizeSettings(await loadSettings());
      return { from, to, fromName: langName(from), toName: langName(to), fromIsAuto: isAuto(from) };
    }
    case 'openOptions':
      await chrome.runtime.openOptionsPage();
      return { ok: true };
    default:
      return { ok: false, error: 'Unknown request.' };
  }
}
