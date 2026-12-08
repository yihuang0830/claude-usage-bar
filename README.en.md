<div align="center">

<img src="assets/banner.svg" alt="Claude Usage Bar" width="100%">

<p>
  <img src="https://img.shields.io/badge/Chrome-Extension-4285F4?logo=googlechrome&logoColor=white" alt="Chrome Extension">
  <img src="https://img.shields.io/badge/Manifest-V3-34A853" alt="Manifest V3">
  <img src="https://img.shields.io/badge/dependencies-0-success" alt="Zero dependencies">
  <a href="LICENSE"><img src="https://img.shields.io/github/license/yihuang0830/claude-usage-bar?color=blue" alt="MIT License"></a>
</p>

<p><a href="README.md">中文</a> · <b>English</b></p>

<p>A small bar pinned to the top of claude.ai that shows your <b>5-hour usage</b> and <b>when it resets</b>.<br>No more digging into Settings → Usage.</p>

</div>

---

## ✨ Preview

<p align="center">
  <img src="assets/preview.svg" alt="Expanded usage panel (illustration)" width="88%">
</p>
<p align="center"><sub>Illustration. The UI text is in Chinese and the numbers are made up.</sub></p>

## 🚀 Features

- **Always visible**: 5-hour usage %, a progress bar and a reset countdown at the top of the page
- **Details on click**: 7-day limits (all models / Opus / Sonnet …), whatever the API returns
- **Color-coded**: 🟢 under 50%, 🟡 50–80%, 🔴 80% and above
- **Auto-refresh**: on a timer, plus a few times after you send a message
- **Draggable**: put it anywhere; the position is remembered
- **Tiny**: one JS file, zero dependencies, and the only permission it asks for is `storage`

## 📦 Install

1. `git clone https://github.com/yihuang0830/claude-usage-bar.git`, or **Code → Download ZIP** and unzip it
2. Open `chrome://extensions` and turn on **Developer mode**
3. Click **Load unpacked** and pick the folder
4. Open or reload <https://claude.ai>

It installs the same way in Edge, Brave and Arc.

## 🔒 Privacy

The extension runs only on `https://claude.ai/*`. It calls claude.ai's own `/api/organizations/{org}/usage` endpoint (the same one the Settings → Usage page uses) with your existing session. Nothing is sent to any third party.

## ⚠️ Disclaimer

This is an unofficial personal project. It is not affiliated with Anthropic. "Claude" is a trademark of Anthropic.

## 📄 License

[MIT](LICENSE)
