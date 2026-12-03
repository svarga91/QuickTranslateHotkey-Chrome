# CLAUDE.md

Chrome extension "Quick Translate Hotkey" (Manifest V3), the Chrome version of [QuickTranslateHotkey-VSCode](https://github.com/svarga91/QuickTranslateHotkey-VSCode). One shortcut (`Alt+Q`) translates between two configurable languages (`from` / `to`, defaults en / sk) with the official Google Cloud Translation API v2 and the user's own key. Plain JavaScript, no dependencies, no build step. File map, how it works, security rules and publishing steps: DEVELOPMENT.md. `README.md` is for users; `PRIVACY.md` is the Web Store privacy policy; add a `CHANGELOG.md` entry per version.

## Names (never change after publishing)

Store name `Quick Translate Hotkey` (no "Chrome" or "Google" in the name: trademarks), repo `svarga91/QuickTranslateHotkey-Chrome`, command `translate`, storage keys `from` / `to` (sync) and `googleApiKey` (local).

## Product rules

- Keep it **simple**, the same behaviour as the VS Code extension: one shortcut, few options.
- **Language-neutral:** don't name a specific language in user-facing text other than the defaults; use From / To / "your language", and `langName()` at runtime.
- Never the unofficial `translate_a/single?client=gtx` endpoint.
- The repo is public: no personal details in tracked files.

## Checks

- `npm test` (Node 22+), unit tests for `src/lib`. Tests never call Google.
- `npm run package` builds the zip (allow-list in `scripts/package.js`); keep `manifest.json` and `package.json` versions equal.
- Real-browser check: branded Chrome ignores `--load-extension`; load it with CDP `Extensions.loadUnpacked` over `--remote-debugging-pipe` with `--enable-unsafe-extension-debugging` (path with forward slashes). `content.js` can also be exercised on a plain page by stubbing `chrome.runtime.sendMessage`.
- **Windows PowerShell 5.1 corrupts UTF-8**; edit with the Edit tool or Node. `.gitattributes` / `.editorconfig` keep LF and UTF-8.
