<div align="center">

<img src="assets/banner.svg" alt="Claude Usage Bar" width="100%">

<p>
  <img src="https://img.shields.io/badge/Chrome-Extension-4285F4?logo=googlechrome&logoColor=white" alt="Chrome Extension">
  <img src="https://img.shields.io/badge/Manifest-V3-34A853" alt="Manifest V3">
  <img src="https://img.shields.io/badge/dependencies-0-success" alt="Zero dependencies">
  <a href="LICENSE"><img src="https://img.shields.io/github/license/yihuang0830/claude-usage-bar?color=blue" alt="MIT License"></a>
  <a href="https://github.com/yihuang0830/claude-usage-bar/stargazers"><img src="https://img.shields.io/github/stars/yihuang0830/claude-usage-bar?style=social" alt="GitHub stars"></a>
</p>

<p><b>中文</b> · <a href="README.en.md">English</a></p>

<p>在 claude.ai 的聊天输入框里显示 <b>5 小时用量</b>和<b>重置倒计时</b>，打字时一眼就能看到。<br>不用再一遍遍点进 Settings → Usage。</p>

</div>

---

## 预览

<p align="center">
  <img src="assets/preview.svg" alt="输入框里的用量和设置窗口（示意图）" width="88%">
</p>
<p align="center"><sub>示意图，图里的数字是编的</sub></p>

## 功能

- **嵌在输入框里**：5 小时用量百分比、迷你进度条和重置倒计时，显示在「+」按钮右边，字体和颜色跟着 Claude 的界面走，深色和浅色模式都适配
- **悬停看详情**：鼠标移上去，能看到全部限额和各自的重置时间
- **7 天额度可选**：在设置里勾选要不要一起显示 7 天（全部模型 / Opus / Sonnet）
- **中英双语**：设置里可以切换中文或 English，默认跟随浏览器语言
- **颜色提醒**：绿色低于 50%，黄色 50–80%，红色 80% 以上
- **自动刷新**：定时刷新；发完消息后也会接着刷几次，回复生成完就能看到新数字
- **轻**：纯原生 JS，没有任何依赖，只申请了 `storage` 一个权限
- **对中文输入法友好**：用输入法选字时按 Enter 不会被当成发送

## 安装

> 还没上架 Chrome 应用商店，现在用「加载已解压的扩展程序」安装，大约 30 秒。

<p align="center">
  <img src="assets/install.svg" alt="安装步骤：下载解压、打开开发者模式、加载已解压的扩展程序、刷新 claude.ai" width="100%">
</p>

1. 下载代码

   ```bash
   git clone https://github.com/yihuang0830/claude-usage-bar.git
   ```

   也可以在本页点 **Code → Download ZIP**，下载后解压。

2. 打开 `chrome://extensions`，在右上角打开 **开发者模式**
3. 点 **加载已解压的扩展程序**，选第 1 步得到的文件夹（ZIP 解压后叫 `claude-usage-bar-main`，选里面直接有 `manifest.json` 的那一层）
4. 打开或刷新 <https://claude.ai>，聊天框的「+」右边就会出现用量
5. （可选）点工具栏的拼图图标，把扩展固定到工具栏，之后点它就能打开设置

以后更新：重新下载或 `git pull`，然后在 `chrome://extensions` 里点这个扩展卡片上的刷新按钮。

Edge、Brave、Arc 这些基于 Chromium 的浏览器也是一样的装法。

## 用法

| 操作 | 效果 |
| --- | --- |
| 鼠标悬停在用量上 | 显示全部限额和重置时间 |
| 单击用量 | 立刻重新拉取一次 |
| 点浏览器工具栏里的扩展图标 | 打开设置：选择显示哪些 7 天额度，切换中文 / English |

页面上没有聊天输入框时（比如设置页），用量会显示在右下角。

## 什么时候刷新

| 时机 | 说明 |
| --- | --- |
| 每 60 秒 | 只在标签页可见时刷新，切到后台就不请求 |
| 切回标签页 | 距离上次刷新超过 10 秒就刷一次 |
| 发送消息后 | 在第 4 秒、20 秒、60 秒各刷一次 |

## 隐私

- 扩展只在 `https://claude.ai/*` 上运行
- 它用你当前的登录状态，请求 claude.ai 自己的 `/api/organizations/{org}/usage` 接口，也就是 Settings → Usage 页面用的那个
- **不会把任何数据发到第三方**：没有统计、没有埋点、没有外部服务器。整个逻辑在 [`content.js`](content.js) 里，几百行，可以自己看

## 常见问题

<details>
<summary><b>显示「用量获取失败」怎么办？</b></summary>

<br>

- 显示 `未登录`：先在 claude.ai 登录，再刷新页面
- 显示 `HTTP 4xx/5xx`：多半是 Anthropic 改了内部接口。这个接口不是公开 API，随时可能变。欢迎提 Issue，或者直接改 `content.js` 里的 `refresh()` 和 `limits()`

</details>

<details>
<summary><b>显示的数字和设置页对不上？</b></summary>

<br>

先单击用量刷新一次。还是对不上的话，提个 Issue，附上两边的数字（截图里记得遮住个人信息）。

</details>

<details>
<summary><b>会影响 claude.ai 的正常使用吗？</b></summary>

<br>

不会。用量放在 Shadow DOM 里，样式和页面完全隔开；它是浮在输入框上方的一层，不往 Claude 的页面结构里插东西，只读数据。

</details>

## 项目结构

```
claude-usage-bar/
├── manifest.json   # 扩展配置（MV3）
├── content.js      # 取数据、渲染、跟随输入框定位
├── popup.html/js   # 设置窗口（显示项、语言）
├── _locales/       # 扩展名称和描述的中英文
└── assets/         # README 里用的图
```

## 参与贡献

欢迎提 Issue 和 PR。想改什么，先开个 Issue 说一下就行。

## 免责声明

这是个人做的非官方扩展，与 Anthropic 没有任何关系。「Claude」是 Anthropic 的商标。

## License

[MIT](LICENSE)
