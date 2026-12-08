<div align="center">

<img src="assets/banner.en.svg" alt="Claude Usage Bar" width="100%">

<p>
  <img src="https://img.shields.io/badge/Chrome-Extension-4285F4?logo=googlechrome&logoColor=white" alt="Chrome Extension">
  <img src="https://img.shields.io/badge/Manifest-V3-34A853" alt="Manifest V3">
  <img src="https://img.shields.io/badge/dependencies-0-success" alt="Zero dependencies">
  <a href="LICENSE"><img src="https://img.shields.io/github/license/yihuang0830/claude-usage-bar?color=blue" alt="MIT License"></a>
</p>

<p><a href="README.md">中文</a> · <b>English</b></p>

<p>Shows your <b>5-hour usage</b> and <b>when it resets</b> right inside the claude.ai chat box.<br>No more digging into Settings → Usage.</p>

</div>

---

## Preview

<p align="center">
  <img src="assets/preview.en.svg" alt="Usage in the chat box, and the settings popup (illustration)" width="88%">
</p>
<p align="center"><sub>Illustration with made-up numbers. The UI can be switched to English in the settings.</sub></p>

## Features

- **Inside the chat box**: 5-hour usage %, a mini progress bar and a reset countdown, right next to the "+" button. It picks up Claude's own font and colors, in both light and dark mode
- **Details on hover**: every limit and when each one resets
- **Optional 7-day limits**: choose in the settings whether to also show 7-day usage (all models / Opus / Sonnet)
- **English / Chinese**: switch in the settings; defaults to your browser language
- **Color-coded**: green under 50%, yellow 50–80%, red 80% and above
- **Auto-refresh**: on a timer, plus a few times after you send a message
- **Tiny**: plain JavaScript, zero dependencies, and the only permission it asks for is `storage`

## Install

<p align="center">
  <img src="assets/install.en.svg" alt="Install steps: download and unzip, turn on Developer mode, Load unpacked, reload claude.ai" width="100%">
</p>

1. `git clone https://github.com/yihuang0830/claude-usage-bar.git`, or **Code → Download ZIP** and unzip it
2. Open `chrome://extensions` and turn on **Developer mode**
3. Click **Load unpacked** and pick the folder (`claude-usage-bar-main` if you used the ZIP, the level that contains `manifest.json`)
4. Open or reload <https://claude.ai>. Your usage appears to the right of the "+" in the chat box

Click the extension icon in the toolbar to open the settings. Pin it via the puzzle icon so it stays in the toolbar.

To update later: download again or `git pull`, then hit the reload button on the extension card in `chrome://extensions`.

It installs the same way in Edge, Brave and Arc.

## Privacy

The extension runs only on `https://claude.ai/*`. It calls claude.ai's own `/api/organizations/{org}/usage` endpoint (the same one the Settings → Usage page uses) with your existing session. Nothing is sent to any third party.

## Disclaimer

This is an unofficial personal project. It is not affiliated with Anthropic. "Claude" is a trademark of Anthropic.

## License

[MIT](LICENSE)
