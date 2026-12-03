# Privacy policy: Quick Translate Hotkey for Chrome

Last updated: 2026-12-03

Quick Translate Hotkey is a browser extension that translates text with the Google Cloud Translation API, using an API key that you provide. The developer of the extension does not run any server and does not receive any of your data.

## What the extension handles

- **Text you choose to translate.** When you press the shortcut (`Alt+Q` by default) or use the toolbar popup, the selected text or the text you typed is sent to the Google Cloud Translation API (`translation.googleapis.com`) to be translated. Nothing else from the page is read or sent. Text is never sent in the background.
- **Your Google Cloud Translation API key.** It is stored in the extension's local storage on your computer, is not synced, and is sent only to the Google Cloud Translation API, with each translation request.
- **Your language settings** (From / To). They are stored with Chrome's sync storage, so Chrome may sync them across your signed-in devices.

## What it doesn't do

- It doesn't collect analytics or telemetry, and keeps no history of translations.
- It doesn't send data to the developer or to anyone except Google's translation service.
- It doesn't sell or share data, and doesn't use it for advertising, credit or any purpose other than translating the text you asked it to translate.
- It doesn't read your clipboard. It writes to the clipboard only when you click **Copy**, or when a typed translation has no text field to go into.
- It can access a page only at the moment you press the shortcut on it (Chrome's `activeTab` permission).

## Google

Translation requests are processed by Google under your own Google Cloud project and the [Google Cloud terms](https://cloud.google.com/terms) and [privacy notice](https://cloud.google.com/terms/cloud-privacy-notice) that apply to it.

## Removing your data

Remove the API key in the extension's Options, or uninstall the extension, which deletes everything it stored.

## Contact

Questions: open an issue at <https://github.com/svarga91/QuickTranslateHotkey-Chrome/issues>.
