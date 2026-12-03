// Helpers for the extension's own pages (options, popup).

/** The key combination set for Alt+Q's command, or '' if Chrome left it without one. */
export async function currentShortcut() {
  const commands = await chrome.commands.getAll();
  return commands.find((c) => c.name === 'translate')?.shortcut || '';
}

export function setStatus(el, text, kind = '') {
  el.textContent = text;
  el.className = `status${kind ? ` ${kind}` : ''}`;
}

export const $ = (id) => document.getElementById(id);
