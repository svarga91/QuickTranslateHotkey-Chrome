# Quick Translate Hotkey for Chrome

One shortcut for translating in Chrome. Select text on any page and press **`Alt+Q`** to see it in your language. With nothing selected, `Alt+Q` opens a small box: type in your language, press Enter, and the translation is **typed where you were typing** (a chat box, an email, a comment field).

> ⚠️ **Important: this extension requires your own Google Cloud Translation API key.**
> It does not translate anything until you add one. The key is free to create, but Google requires a billing account (the first 500,000 characters each month are free). See [Get a Google API key](#get-a-google-api-key).

The two languages are **From** (the language of text you select) and **To** (your language). The defaults are English (`en`) and Slovak (`sk`). Change them in the extension's Options to any language codes Google Translate supports.

Also available for VS Code: [Quick Translate Hotkey for VS Code](https://github.com/svarga91/QuickTranslateHotkey-VSCode).

## Requirements

- **Google Chrome 116 or newer** (or another Chromium browser such as Microsoft Edge or Brave).
- **A Google Cloud Translation API key.** See [Get a Google API key](#get-a-google-api-key).
- **Internet access to `translation.googleapis.com`.** Firewalls or proxies sometimes block it.

## Privacy

- The text you translate is sent to the Google Cloud Translation API, under your own Google Cloud project and its terms. That is the only connection the extension makes.
- Text is sent only when you press `Alt+Q` (or use the toolbar popup): the selection or the text you typed, nothing else from the page.
- The extension can read a page only at the moment you press `Alt+Q` on it (Chrome's `activeTab` permission). It has no access to your other tabs or your browsing history.
- No telemetry, no history, no ads. The API key is stored on your computer in the extension's local storage, isn't synced to your other devices, and is sent only to Google.
- The clipboard is written only when you click **Copy**, or when a typed translation has nowhere to go (see [Usage](#usage)). The extension never reads your clipboard.

Full text: [Privacy policy](PRIVACY.md).

## Get a Google API key

1. Open the [Google Cloud Console](https://console.cloud.google.com) and create a project (or pick an existing one).
2. Link a **billing account** to the project. Google requires one even for the free tier. The first 500,000 characters each month are free; after that it costs about $20 per million characters.
3. Under **APIs & Services → Library**, find **Cloud Translation API** and click **Enable**.
4. Under **APIs & Services → Credentials**, click **Create credentials → API key** and copy the key.
5. Click the new key and, under **API restrictions**, choose **Restrict key** → **Cloud Translation API** → **Save**. A restricted key can't be misused for other Google services if it leaks.
6. Open the extension's **Options** (right-click the toolbar icon → **Options**; it also opens by itself right after installing), paste the key, click **Save**, then **Test translation**.

Optional: under **Billing → Budgets & alerts**, create a small budget (for example €1) to get an email if usage ever gets close to costing money. A budget only sends alerts; it doesn't stop usage.

The same key can be used in the VS Code extension. To change or remove it, open Options again.

## Usage

| When you press `Alt+Q` | What happens |
|---|---|
| Text is selected on the page (or inside a text field) | The selection is translated from **From** into **To**. The result appears in a card in the bottom-right corner. |
| Nothing is selected, and you are typing in a text field | A box opens. Type in your language (**To**) and press Enter. The translation into **From** is **inserted at your cursor**, as if you had typed it (`Ctrl+Z` undoes it). |
| Nothing is selected, and you aren't typing anywhere | The same box opens; the translation is shown and copied to the clipboard. |
| The page doesn't allow extensions (`chrome://` pages, the Chrome Web Store, PDFs) | The toolbar popup opens instead, where you can type or paste text. |

In the box, **Shift+Enter** starts a new line and **Esc** (or `Alt+Q` again) closes it.

The result card hides after about 10 seconds, but **stays open while your mouse is over it**. It has a **Copy** button, and you can select its text.

**The toolbar popup:** click the extension's icon to type or paste text and translate it in either direction (the ⇄ button swaps the direction).

## Options

Right-click the toolbar icon → **Options**.

| Option | Default | What it does |
|---|---|---|
| API key | (none) | Your Google Cloud Translation API key. Stored only on this computer. |
| From | `en` | Language of the text you select. Typed text is translated into it. Use `auto` to let Google detect the language of selected text; typing text then needs a real code here. |
| To | `sk` | Your language. Selected text is translated into it, and the box expects text in it. |

**From** and **To** are synced to your other computers with your Chrome profile; the API key is not, so add it on each computer.

## Install

1. Open the extension's page in the Chrome Web Store and click **Add to Chrome**.
2. Options opens: add your API key (see [Get a Google API key](#get-a-google-api-key)).

**From source instead:** download or clone this repository, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose the folder. It doesn't update automatically.

## Changing the shortcut

`Alt+Q` isn't used by Chrome. If another extension already uses it, Chrome leaves this one without a shortcut; the Options page tells you so. To pick another key, open `chrome://extensions/shortcuts` (or **Options → Change shortcut…**) and set **Translate the selection, or type text to translate**.

## Known limitations

- Pages that draw their own text instead of using normal text (for example Google Docs and Google Sheets, some online editors) don't expose the selection; copy the text and use the toolbar popup.
- Inserting the typed translation works in normal text fields, text areas and most rich editors. If an editor doesn't accept it, the card's **Copy** button lets you paste it with `Ctrl+V`.
- Inside some embedded frames from other sites (for example an embedded comment box), the extension may not be allowed to read the selection or insert text.
- At most 5,000 characters are translated at a time. Longer text is refused with a message, so a whole page selected by mistake isn't sent to Google (or billed).

## Feedback

Found a bug or have an idea? Open an issue on [GitHub](https://github.com/svarga91/QuickTranslateHotkey-Chrome/issues).

Chrome is a trademark of Google LLC. This extension is not made or endorsed by Google.
