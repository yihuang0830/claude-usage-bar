# Claude Usage Bar

> 非官方扩展，与 Anthropic 无关。

在 claude.ai 页面顶部常驻一个小条，显示 **5 小时用量百分比 + 重置倒计时**。点一下展开，可以看到 7 天额度等其他限额。

## 安装

1. 下载代码：`git clone https://github.com/yihuang0830/claude-usage-bar.git`，或者在 GitHub 页面点 Code → Download ZIP 后解压
2. 打开 `chrome://extensions`
3. 右上角打开 **开发者模式**
4. 点 **加载已解压的扩展程序**，选这个文件夹
5. 打开或刷新 https://claude.ai

## 用法

- **单击**小条：展开或收起详情，里面有刷新按钮
- **拖动**小条：换位置，位置会被记住
- 颜色：绿 < 50%，黄 50–80%，红 ≥ 80%

## 什么时候刷新

- 标签页可见时每 60 秒一次
- 切回标签页时
- 发消息后（按 Enter 或点发送），分别在 4 秒、20 秒、60 秒后各刷新一次

## 原理

扩展用你当前的登录态请求 claude.ai 自己的接口 `/api/organizations/{org}/usage`，也就是 Settings → Usage 页面用的那个。不会把数据发到任何别的地方。

这个接口不是公开 API，Anthropic 改了它，扩展就可能显示「用量获取失败」。到时候改 `content.js` 里的 `refresh()` 和 `limits()` 就行。

## License

MIT
