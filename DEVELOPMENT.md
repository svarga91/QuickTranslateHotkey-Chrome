# Development

Notes for building and publishing Quick Translate Hotkey for Chrome. Users only need [README.md](README.md). This file is not included in the extension package.

## Project structure

Manifest V3, plain JavaScript, no runtime dependencies and no build step: Chrome runs the files as they are.

```
manifest.json           name, version, shortcut (commands), permissions
src/
  background.js         service worker (ES module): the Alt+Q command, translation requests, setup
  content.js            injected into the focused frame on Alt+Q: reads the selection, shows the
                        result card and the typing box (closed shadow root), inserts typed translations
  lib/
    text.js             language names and codes, defaults, MAX_CHARS
    google.js           Google Cloud Translation API v2
    service.js          one translation: settings, key, checks, provider; never throws
    storage.js          chrome.storage: languages in sync, API key in local
  pages/
    options.html/.js    API key, languages, test button, shortcut
    popup.html/.js      toolbar popup: type or paste text and translate it
    common.js, page.css shared by the two pages
images/                 icon.svg (source) and icon-16/32/48/128.png rendered from it
test/                   unit tests for src/lib (plain Node, fake fetch)
scripts/package.js      builds the Web Store zip
```

`content.js` is a classic script (injected with `chrome.scripting.executeScript`), so it can't import the modules in `lib/`; it asks `background.js` by message. Everything else uses ES modules.

**How Alt+Q works:** the command grants `activeTab` for that tab. `background.js` finds the frame that has focus (a probe script in all frames), injects `content.js` there, and falls back to the top frame. If the page can't be scripted (`chrome://`, the Web Store, the PDF viewer) it opens the popup with `chrome.action.openPopup()`. `content.js` keeps its state on `globalThis` in the isolated world, so the next press reuses it.

**Security rules:**

- The API key is read only in the service worker and the extension's own pages, never in `content.js`. The page sees nothing: content scripts run in an isolated world.
- `onMessage` accepts only messages from this extension (`sender.id`). There is no `externally_connectable`.
- Everything shown on a web page is set with `textContent`, never `innerHTML`, inside a closed shadow root. Styles use a constructed style sheet, so page CSP doesn't block them.
- The key goes in the `X-Goog-Api-Key` header, never the URL; `fetch` uses `credentials: 'omit'` and a 10 s timeout.
- Text over `MAX_CHARS` (5000) is refused before sending.

## Tests

You need Node.js 22 or newer. In this folder, run:

```
npm test
```

The tests use Node's built-in test runner and don't install anything. They don't call Google.

Manual check before each release: load the folder unpacked (`chrome://extensions` → Developer mode → **Load unpacked**), add a real key, then try `Alt+Q` with a selection on a normal page, in a `<textarea>`, with nothing selected in a text field (inserted), with nothing focused (copied), in a rich editor (for example a Gmail compose window), on `chrome://extensions` (popup opens), and with `From` set to `auto`. After changing files, click the reload icon on the extension's card and reload the test pages.

## Build the package

```
npm run package
```

This creates `quick-translate-hotkey-<version>.zip` with only `manifest.json`, `src/`, the PNG icons and `LICENSE` (an allow-list in `scripts/package.js`). The version in `manifest.json` and `package.json` must match. On Linux, use `zip -r` with the same files.

Raise `version` in `manifest.json` (and `package.json`) and add a `CHANGELOG.md` entry for every release.

## Re-render the icons

`images/icon.svg` is the source (the same as the VS Code extension). Render each size with headless Edge or Chrome on a small HTML page that shows the SVG at that size:

```
msedge --headless=new --hide-scrollbars --default-background-color=00000000 --window-size=128,128 --screenshot=images\icon-128.png page.html
```

Repeat for 48, 32 and 16.

## Publishing to the Chrome Web Store

### Requirements

- **A Chrome Web Store developer account:** <https://chrome.google.com/webstore/devconsole>. It costs a one-time US$5 fee. Verify the contact email; the publisher name you choose is shown publicly.
- **The zip** from `npm run package`.
- **Store listing assets:** the 128×128 icon (in the zip), at least one screenshot of 1280×800 or 640×400 (for example the result card on a page, the typing box, the Options page), and a small promo tile of 440×280 (optional, but needed to be featured).
- **A privacy policy URL:** <https://github.com/svarga91/QuickTranslateHotkey-Chrome/blob/main/PRIVACY.md> (the repository must be public).
- The repository must be public so the README and privacy policy links work.

### Store listing text

- **Name** (from the manifest): `Quick Translate Hotkey`. Don't put "Chrome" or "Google" in the name (Google trademarks). The description can say it uses the Google Cloud Translation API.
- **Summary** (from the manifest `description`, 132 characters max).
- **Description:** the first paragraphs of README.md, the API key warning, and the usage table as plain text.
- **Category:** Tools (or Productivity → Tools). **Language:** English.

### Privacy practices tab

- **Single purpose:** "Translate text the user selects or types, with a keyboard shortcut, using the Google Cloud Translation API and the user's own API key."
- **Permission justifications:**
  - `activeTab`: "Read the selected text and insert the translation only in the tab where the user pressed the shortcut, only at that moment."
  - `scripting`: "Inject the script that reads the selection and shows the result into the active tab when the shortcut is pressed."
  - `storage`: "Store the user's language choices and their Google Cloud Translation API key."
  - Host permission `https://translation.googleapis.com/*`: "Send the text to translate to the Google Cloud Translation API, the only service the extension uses."
- **Remote code:** No.
- **Data usage:** check **Website content** (the selected or typed text, sent to Google to translate) and **Authentication information** (the user's API key, sent only to Google). Then certify that the data is not sold, not used for unrelated purposes, and not used for creditworthiness.

### Steps

1. Run `npm test`, then `npm run package`.
2. Load the folder unpacked and run the manual check above.
3. In the developer console, click **New item** and upload the zip.
4. Fill in **Store listing**, **Privacy practices** and **Distribution** (Public, all regions), then **Submit for review**. Review usually takes from a few days to a couple of weeks.
5. For updates, raise the version, build a new zip and upload it on the item's **Package** page.

After the first publish, the item's ID in the Web Store stays fixed. Put the store link in the README's Install section.

Microsoft Edge Add-ons (<https://partner.microsoft.com/dashboard/microsoftedge>) accepts the same zip for free, if you also want it listed there.
