// Claude Usage Bar — content script for https://claude.ai/*
// 用当前登录态请求 claude.ai 自己的用量接口（就是 Settings → Usage 页面用的那个），
// 在页面顶部显示一个可拖动的小条。
(() => {
  if (window.__claudeUsageBarLoaded) return;
  window.__claudeUsageBarLoaded = true;

  const POLL_MS = 60_000;      // 后台轮询间隔
  const TICK_MS = 30_000;      // 倒计时刷新间隔（只重绘，不请求）
  const LABELS = {
    five_hour: "5 小时",
    seven_day: "7 天 · 全部模型",
    seven_day_opus: "7 天 · Opus",
    seven_day_sonnet: "7 天 · Sonnet",
    seven_day_oauth_apps: "7 天 · OAuth 应用",
  };

  let orgId = null;
  let data = null;
  let error = null;
  let lastFetch = 0;
  let loading = false;
  let expanded = false;

  // ---------- 数据 ----------
  function getCookie(name) {
    const m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
    return m ? decodeURIComponent(m[1]) : null;
  }

  async function fetchJson(url) {
    const r = await fetch(url, { credentials: "include", headers: { accept: "application/json" } });
    if (!r.ok) {
      const err = new Error("HTTP " + r.status);
      err.status = r.status;
      throw err;
    }
    return r.json();
  }

  async function resolveOrgId(skipCookie) {
    if (!skipCookie) {
      const c = getCookie("lastActiveOrg");
      if (c) return c;
    }
    const orgs = await fetchJson("/api/organizations");
    if (!Array.isArray(orgs) || !orgs.length) throw new Error("没有找到组织");
    const chat = orgs.find((o) => (o.capabilities || []).includes("chat"));
    return (chat || orgs[0]).uuid;
  }

  async function refresh() {
    if (loading) return;
    loading = true;
    render();
    try {
      orgId = orgId || (await resolveOrgId(false));
      try {
        data = await fetchJson(`/api/organizations/${orgId}/usage`);
      } catch (e) {
        // cookie 里的组织可能过期了，换成接口返回的组织再试一次
        if ([403, 404].includes(e.status)) {
          orgId = await resolveOrgId(true);
          data = await fetchJson(`/api/organizations/${orgId}/usage`);
        } else throw e;
      }
      error = null;
      lastFetch = Date.now();
    } catch (e) {
      error = e.status === 401 ? "未登录" : e.message || String(e);
      if (e.status === 401 || e.status === 403) orgId = null;
    } finally {
      loading = false;
      render();
    }
  }

  // 把接口返回里所有 {utilization, resets_at} 形状的字段都取出来
  function limits() {
    if (!data || typeof data !== "object") return [];
    return Object.entries(data)
      .filter(([, v]) => v && typeof v === "object" && typeof v.utilization === "number")
      .map(([k, v]) => ({
        key: k,
        label: LABELS[k] || k,
        pct: Math.max(0, Math.min(100, v.utilization)),
        resetsAt: v.resets_at ? new Date(v.resets_at) : null,
      }))
      .sort((a, b) => (a.key === "five_hour" ? -1 : b.key === "five_hour" ? 1 : 0));
  }

  // ---------- 格式化 ----------
  function fmtReset(date) {
    if (!date || isNaN(date)) return "";
    let ms = date - Date.now();
    if (ms <= 0) return "即将重置";
    const m = Math.round(ms / 60000);
    const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
    if (d) return `${d}天${h}小时后重置`;
    if (h) return `${h}小时${mm}分后重置`;
    return `${mm}分后重置`;
  }

  function fmtAgo(t) {
    if (!t) return "";
    const s = Math.round((Date.now() - t) / 1000);
    if (s < 60) return "刚刚更新";
    return `${Math.round(s / 60)} 分钟前更新`;
  }

  function level(p) {
    return p >= 80 ? "high" : p >= 50 ? "mid" : "low";
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- UI ----------
  const host = document.createElement("div");
  host.id = "claude-usage-bar-host";
  Object.assign(host.style, { position: "fixed", zIndex: "2147483647", top: "8px", left: "50%", transform: "translateX(-50%)" });
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>
      :host { all: initial; }
      .wrap { font: 12px/1.3 -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif;
              color: #f5f4ef; background: rgba(38,38,36,.92); backdrop-filter: blur(6px);
              border: 1px solid rgba(255,255,255,.12); border-radius: 10px;
              box-shadow: 0 4px 14px rgba(0,0,0,.25); user-select: none; min-width: 220px; }
      .pill { display: flex; align-items: center; gap: 8px; padding: 6px 10px; cursor: grab; }
      .pill:active { cursor: grabbing; }
      .tag { font-weight: 600; opacity: .85; }
      .bar { flex: 1; height: 6px; min-width: 70px; background: rgba(255,255,255,.15); border-radius: 3px; overflow: hidden; }
      .fill { height: 100%; border-radius: 3px; transition: width .4s; }
      .low  { background: #5fb878; } .mid { background: #e0a43a; } .high { background: #e0574a; }
      .pct { font-variant-numeric: tabular-nums; font-weight: 600; min-width: 34px; text-align: right; }
      .sub { opacity: .7; white-space: nowrap; }
      .panel { border-top: 1px solid rgba(255,255,255,.1); padding: 8px 10px; display: grid; gap: 8px; }
      .row .top { display: flex; justify-content: space-between; margin-bottom: 3px; }
      .foot { display: flex; justify-content: space-between; align-items: center; opacity: .7; }
      button { all: unset; cursor: pointer; padding: 2px 8px; border-radius: 6px; background: rgba(255,255,255,.12); }
      button:hover { background: rgba(255,255,255,.2); }
      .err { color: #ff9b8f; }
      .spin { display: inline-block; animation: s 1s linear infinite; }
      @keyframes s { to { transform: rotate(360deg); } }
    </style>
    <div class="wrap"><div class="pill"></div><div class="panel" hidden></div></div>`;
  const pill = root.querySelector(".pill");
  const panel = root.querySelector(".panel");

  function barHtml(p) {
    return `<div class="bar"><div class="fill ${level(p)}" style="width:${p}%"></div></div>`;
  }

  function render() {
    const ls = limits();
    const five = ls.find((l) => l.key === "five_hour");
    const spin = loading ? ` <span class="spin">↻</span>` : "";

    if (five) {
      pill.innerHTML = `<span class="tag">5h</span>${barHtml(five.pct)}<span class="pct">${Math.round(five.pct)}%</span>` +
        `<span class="sub">${esc(fmtReset(five.resetsAt))}${spin}</span>`;
    } else if (error) {
      pill.innerHTML = `<span class="tag">5h</span><span class="err">用量获取失败：${esc(error)}</span>${spin}`;
    } else {
      pill.innerHTML = `<span class="tag">5h</span><span class="sub">加载中…</span>${spin}`;
    }

    panel.hidden = !expanded;
    if (expanded) {
      panel.innerHTML =
        ls.map((l) => `<div class="row"><div class="top"><span>${esc(l.label)}</span>` +
          `<span><b>${Math.round(l.pct)}%</b> <span class="sub">${esc(fmtReset(l.resetsAt))}</span></span></div>${barHtml(l.pct)}</div>`).join("") +
        (error ? `<div class="err">${esc(error)}</div>` : "") +
        `<div class="foot"><span>${esc(fmtAgo(lastFetch))}</span><button data-act="refresh">刷新</button></div>`;
    }
  }

  panel.addEventListener("click", (e) => {
    if (e.target.closest('[data-act="refresh"]')) refresh();
  });

  // 拖动 + 点击展开
  let drag = null;
  pill.addEventListener("mousedown", (e) => {
    const r = host.getBoundingClientRect();
    drag = { sx: e.clientX, sy: e.clientY, ox: r.left, oy: r.top, moved: false };
    e.preventDefault();
  });
  window.addEventListener("mousemove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    place(drag.ox + dx, drag.oy + dy);
  });
  window.addEventListener("mouseup", () => {
    if (!drag) return;
    if (drag.moved) {
      const r = host.getBoundingClientRect();
      chrome.storage?.local.set({ cubPos: { x: r.left, y: r.top } });
    } else {
      expanded = !expanded;
      render();
      if (expanded && Date.now() - lastFetch > 15_000) refresh();
    }
    drag = null;
  });

  function place(x, y) {
    const w = host.offsetWidth, h = host.offsetHeight;
    x = Math.max(0, Math.min(window.innerWidth - w, x));
    y = Math.max(0, Math.min(window.innerHeight - h, y));
    Object.assign(host.style, { left: x + "px", top: y + "px", transform: "none" });
  }

  // ---------- 刷新时机 ----------
  // 1) 定时轮询（只在标签页可见时）
  setInterval(() => { if (!document.hidden) refresh(); }, POLL_MS);
  // 2) 倒计时本地重绘
  setInterval(render, TICK_MS);
  // 3) 切回标签页时
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && Date.now() - lastFetch > 10_000) refresh();
  });
  // 4) 发送消息后分几次刷新（回复生成期间用量会变）
  let burstTimers = [];
  function burst() {
    burstTimers.forEach(clearTimeout);
    burstTimers = [4_000, 20_000, 60_000].map((t) => setTimeout(refresh, t));
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing &&
        e.target.closest?.('[contenteditable="true"], textarea')) burst();
  }, true);
  document.addEventListener("click", (e) => {
    if (e.target.closest?.('button[aria-label*="Send" i], button[aria-label*="发送"]')) burst();
  }, true);

  // ---------- 启动 ----------
  function mount() {
    (document.body || document.documentElement).appendChild(host);
    chrome.storage?.local.get("cubPos", ({ cubPos }) => {
      if (cubPos) requestAnimationFrame(() => place(cubPos.x, cubPos.y));
    });
    window.addEventListener("resize", () => {
      if (host.style.transform === "none") {
        const r = host.getBoundingClientRect();
        place(r.left, r.top);
      }
    });
    render();
    refresh();
  }
  // claude.ai 是 SPA，偶尔会重建 body；保持挂载
  new MutationObserver(() => { if (!host.isConnected && document.body) document.body.appendChild(host); })
    .observe(document.documentElement, { childList: true, subtree: false });
  mount();
})();
