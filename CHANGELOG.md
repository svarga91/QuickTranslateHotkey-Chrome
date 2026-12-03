# Changelog

## 1.0.0

First public release.

- One shortcut, `Alt+Q`: translate the selected text on any page into your language, or type in your language and get the translation inserted where you were typing.
- Toolbar popup for typing or pasting text, also opened by `Alt+Q` on pages where extensions can't run.
- Uses the official Google Cloud Translation API with your own API key, stored only on this computer.
- Options: API key (with a test button), From and To languages, current shortcut.
- Security: the page can't see the API key; results are shown as plain text in a closed shadow root; text over 5,000 characters is refused before it is sent.
