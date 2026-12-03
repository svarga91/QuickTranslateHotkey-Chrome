// Put into the focused frame of the tab each time Alt+Q is pressed (background.js). Runs in the
// extension's isolated world: the page can't see its variables, and it has no API key; it asks
// background.js to translate.
//
//   Text is selected       -> translate it `from` -> `to`, show the result in a card
//   Nothing is selected    -> a box opens; type in `to`, Enter: the `from` translation is inserted
//                             where you were typing (or copied if you weren't typing anywhere)
//
// Everything shown on the page is set with textContent (never innerHTML), so a translation or an
// error message can't add markup or scripts. The UI is in a closed shadow root.
(() => {
  // The script is injected again on every press; the first run keeps its state here.
  if (globalThis.__quickTranslateHotkey) {
    globalThis.__quickTranslateHotkey.run();
    return;
  }

  const TOAST_MS = 10000;
  const TEXT_INPUT_TYPES = new Set(['text', 'search', 'url', 'tel', 'email']);

  const state = {
    host: null,     // element on the page holding the shadow root
    root: null,     // closed shadow root
    toast: null,    // result / error card
    toastTimer: 0,
    prompt: null,   // { box, target } while the typing box is open
    pending: false, // a translation is on its way
  };

  // ---------- Reading the selection and the place being typed in ----------

  /** The focused element, looking inside open shadow roots. */
  function activeElement() {
    let el = document.activeElement;
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
    return el;
  }

  const isTextField = (el) =>
    el instanceof HTMLTextAreaElement ||
    (el instanceof HTMLInputElement && TEXT_INPUT_TYPES.has(el.type));

  const isEditable = (el) => !!el && !el.disabled && !el.readOnly && (isTextField(el) || el.isContentEditable);

  /** Selected text: inside a focused input / textarea, otherwise on the page. */
  function selectedText() {
    const el = activeElement();
    if (isTextField(el) && el.type !== 'password') {
      try {
        const { selectionStart: s, selectionEnd: e } = el;
        if (s != null && e != null && e > s) return el.value.slice(s, e);
      } catch { /* this input type has no selection */ }
    }
    if (el === state.host) return '';
    return String(window.getSelection()?.toString() || '');
  }

  /** Where the typed translation should go: the focused editable element and its cursor. */
  function rememberTarget() {
    const el = activeElement();
    if (!isEditable(el)) return null;
    if (isTextField(el)) {
      let start = null, end = null;
      try { start = el.selectionStart; end = el.selectionEnd; } catch { /* email inputs */ }
      return { el, start, end };
    }
    const sel = window.getSelection();
    const range = sel && sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
    return { el, range };
  }

  /** Puts the cursor back where it was and types `text` there, like pasting. Returns false if it can't. */
  function insertAt(target, text) {
    const { el } = target;
    if (!el.isConnected || !isEditable(el)) return false;
    el.focus({ preventScroll: true });
    if (isTextField(el)) {
      if (target.start != null) {
        try { el.setSelectionRange(target.start, target.end); } catch { /* email inputs */ }
      }
    } else if (target.range) {
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(target.range);
    }
    // insertText goes through the browser's editing, so pages and frameworks (React etc.) see a
    // normal input event, and Ctrl+Z undoes it.
    let ok = false;
    try { ok = document.execCommand('insertText', false, text); } catch { ok = false; }
    if (!ok && isTextField(el) && target.start != null) {
      el.setRangeText(text, target.start, target.end, 'end');
      el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
      ok = true;
    }
    return ok;
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false; // the page isn't focused or doesn't allow it; the card offers a Copy button
    }
  }

  // ---------- Talking to background.js ----------

  async function ask(message) {
    try {
      return await chrome.runtime.sendMessage(message);
    } catch {
      return { ok: false, error: 'Quick Translate Hotkey was updated or reloaded. Reload this page and try again.' };
    }
  }

  // ---------- UI ----------

  const CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; }
    .card {
      position: fixed; pointer-events: auto;
      font: 14px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
      color: #202124; background: #fff; border: 1px solid #dadce0; border-radius: 10px;
      box-shadow: 0 6px 24px rgba(0,0,0,.18); text-align: left; direction: ltr;
    }
    .toast { right: 16px; bottom: 16px; width: min(440px, calc(100vw - 32px)); padding: 10px 12px 10px 14px; }
    .prompt { top: 18vh; left: 50%; transform: translateX(-50%); width: min(560px, calc(100vw - 32px)); padding: 12px 14px; }
    .head { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
    .title { flex: 1; font-size: 12px; color: #5f6368; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .result { white-space: pre-wrap; overflow-wrap: anywhere; max-height: 45vh; overflow: auto; user-select: text; cursor: text; }
    .error .result { color: #b3261e; }
    .muted { color: #5f6368; }
    .actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }
    .actions:empty { display: none; }
    button {
      font: inherit; font-size: 13px; cursor: pointer; border-radius: 6px; padding: 4px 12px;
      border: 1px solid #dadce0; background: #fff; color: #1a73e8;
    }
    button:hover { background: #f1f3f4; }
    button.close { border: 0; padding: 0 6px; font-size: 18px; line-height: 1; color: #5f6368; background: transparent; }
    textarea {
      display: block; width: 100%; min-height: 64px; max-height: 40vh; resize: vertical; margin: 6px 0 4px;
      font: inherit; color: inherit; background: transparent; padding: 8px 10px;
      border: 1px solid #dadce0; border-radius: 6px; outline: none;
    }
    textarea:focus { border-color: #1a73e8; box-shadow: 0 0 0 1px #1a73e8; }
    .hint { font-size: 12px; color: #5f6368; }
    @media (prefers-color-scheme: dark) {
      .card { color: #e8eaed; background: #292a2d; border-color: #5f6368; box-shadow: 0 6px 24px rgba(0,0,0,.5); }
      .title, .muted, .hint, button.close { color: #9aa0a6; }
      .error .result { color: #f2b8b5; }
      button { background: #292a2d; border-color: #5f6368; color: #8ab4f8; }
      button:hover { background: #35363a; }
      textarea { border-color: #5f6368; }
      textarea:focus { border-color: #8ab4f8; box-shadow: 0 0 0 1px #8ab4f8; }
    }
  `;

  function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    }
    for (const c of children) if (c != null) el.append(c); // strings become text nodes
    return el;
  }

  /** Creates the shadow root on first use and keeps it on top of the page. */
  function ensureRoot() {
    if (!state.host || !state.host.isConnected) {
      const host = document.createElement('quick-translate-hotkey');
      const s = host.style;
      for (const [k, v] of Object.entries({
        all: 'initial', position: 'fixed', inset: '0', width: '100vw', height: '100vh',
        margin: '0', padding: '0', border: '0', background: 'transparent', overflow: 'visible',
        'max-width': 'none', 'max-height': 'none', 'pointer-events': 'none', 'z-index': '2147483647',
        display: 'block',
      })) s.setProperty(k, v, 'important');
      const root = host.attachShadow({ mode: 'closed' });
      try {
        // A constructed style sheet is not blocked by a page's Content Security Policy.
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(CSS);
        root.adoptedStyleSheets = [sheet];
      } catch {
        root.append(h('style', {}, CSS));
      }
      // Keys typed in the box must not reach the page's own shortcuts.
      for (const type of ['keydown', 'keyup', 'keypress']) {
        host.addEventListener(type, (e) => e.stopPropagation());
      }
      host.popover = 'manual';
      state.host = host;
      state.root = root;
    }
    const parent = document.fullscreenElement || document.documentElement;
    if (state.host.parentNode !== parent) parent.append(state.host);
    // The top layer keeps the card above the page's own dialogs and popups.
    try {
      if (state.host.matches(':popover-open')) state.host.hidePopover();
      state.host.showPopover();
    } catch { /* older Chrome: z-index is enough on most pages */ }
    return state.root;
  }

  function removeHostIfEmpty() {
    if (state.host && !state.toast && !state.prompt) state.host.remove();
  }

  function closeToast() {
    clearTimeout(state.toastTimer);
    state.toast?.remove();
    state.toast = null;
    removeHostIfEmpty();
  }

  /**
   * The result card in the bottom-right corner. Hides after 10 seconds, but not while the mouse is
   * over it. `buttons`: [{ label, onClick }].
   */
  function showToast({ title, text, error = false, muted = false, buttons = [], sticky = false }) {
    closeToast();
    const root = ensureRoot();
    const actions = h('div', { class: 'actions' });
    for (const b of buttons) actions.append(h('button', { type: 'button', onclick: b.onClick }, b.label));
    const toast = h('div', { class: `card toast${error ? ' error' : ''}`, role: error ? 'alert' : 'status' },
      h('div', { class: 'head' },
        h('div', { class: 'title' }, title || 'Quick Translate Hotkey'),
        h('button', { type: 'button', class: 'close', title: 'Close', 'aria-label': 'Close', onclick: closeToast }, '×')),
      h('div', { class: `result${muted ? ' muted' : ''}` }, text),
      actions);
    const arm = () => {
      clearTimeout(state.toastTimer);
      if (!sticky) state.toastTimer = setTimeout(closeToast, TOAST_MS);
    };
    toast.addEventListener('mouseenter', () => clearTimeout(state.toastTimer));
    toast.addEventListener('mouseleave', arm);
    root.append(toast);
    state.toast = toast;
    arm();
  }

  function showError(res) {
    const buttons = res.setup ? [{ label: res.setup === 'key' ? 'Set API Key' : 'Open Options', onClick: () => { closeToast(); ask({ type: 'openOptions' }); } }] : [];
    showToast({ text: res.error || 'Translation failed.', error: true, buttons });
  }

  function showResult(res, status) {
    const copied = status === 'Copied';
    const buttons = copied ? [] : [{
      label: 'Copy',
      onClick: async (e) => {
        if (await copy(res.result)) e.target.textContent = 'Copied';
      },
    }];
    const title = `${res.fromName} → ${res.toName}${status ? ` · ${status}` : ''}`;
    showToast({ title, text: res.result, buttons });
  }

  // ---------- The two cases ----------

  async function translateSelection(text) {
    state.pending = true;
    showToast({ text: 'Translating…', muted: true, sticky: true });
    try {
      const res = await ask({ type: 'translate', text });
      if (res?.ok) showResult(res);
      else showError(res || {});
    } finally {
      state.pending = false;
    }
  }

  async function openPrompt() {
    const target = rememberTarget();
    const s = await ask({ type: 'settings' });
    if (!s || s.ok === false) return showError(s || {});
    if (s.fromIsAuto) {
      return showError({ setup: 'from', error: 'To translate typed text, set "From" to a language code instead of "auto".' });
    }
    closeToast();
    const root = ensureRoot();
    const input = h('textarea', { rows: '3', placeholder: `${s.toName} text`, 'aria-label': `${s.toName} text`, spellcheck: 'true' });
    const where = target ? 'inserted where you were typing' : 'copied to the clipboard';
    const box = h('div', { class: 'card prompt', role: 'dialog', 'aria-label': 'Quick Translate Hotkey' },
      h('div', { class: 'head' },
        h('div', { class: 'title' }, `Quick Translate Hotkey: ${s.toName} → ${s.fromName}`),
        h('button', { type: 'button', class: 'close', title: 'Cancel (Esc)', 'aria-label': 'Cancel', onclick: () => closePrompt(true) }, '×')),
      input,
      h('div', { class: 'hint' }, `Enter: translate, ${where} · Shift+Enter: new line · Esc: cancel`));
    input.addEventListener('keydown', (e) => {
      if (e.isComposing) return; // typing with an IME
      if (e.key === 'Escape') {
        e.preventDefault();
        closePrompt(true);
      } else if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        const text = input.value.trim();
        if (text) submitPrompt(text);
        else closePrompt(true);
      }
    });
    root.append(box);
    state.prompt = { box, target };
    input.focus();
  }

  function closePrompt(restoreFocus) {
    const p = state.prompt;
    if (!p) return;
    p.box.remove();
    state.prompt = null;
    if (restoreFocus && p.target?.el.isConnected) {
      p.target.el.focus({ preventScroll: true });
      if (isTextField(p.target.el) && p.target.start != null) {
        try { p.target.el.setSelectionRange(p.target.start, p.target.end); } catch { /* email inputs */ }
      }
    }
    removeHostIfEmpty();
  }

  async function submitPrompt(text) {
    const { target } = state.prompt;
    closePrompt(true);
    state.pending = true;
    showToast({ text: 'Translating…', muted: true, sticky: true });
    try {
      const res = await ask({ type: 'translate', text, reverse: true });
      if (!res?.ok) return showError(res || {});
      // Typed where you were typing; if there was no such place (or it's gone), copied instead.
      if (target && insertAt(target, res.result)) return showResult(res, 'Inserted');
      showResult(res, (await copy(res.result)) ? 'Copied' : '');
    } finally {
      state.pending = false;
    }
  }

  function run() {
    if (state.prompt) return closePrompt(true); // Alt+Q again closes the box
    if (state.pending) return;
    const text = selectedText();
    if (text.trim()) translateSelection(text);
    else openPrompt();
  }

  globalThis.__quickTranslateHotkey = { run };
  run();
})();
