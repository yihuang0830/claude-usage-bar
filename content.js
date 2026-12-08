// Claude Usage Bar — content script for https://claude.ai/*
// 用当前登录态请求 claude.ai 自己的用量接口（就是 Settings → Usage 页面用的那个），
// 在聊天输入框「+」按钮右边显示一行用量；页面上没有输入框时退到右下角。
(() => {
  if (window.__claudeUsageBarLoaded) return;
  window.__claudeUsageBarLoaded = true;

  const POLL_MS = 60_000;   // 轮询间隔
  const TICK_MS = 30_000;   // 倒计时重绘间隔（不请求）
  const LAYOUT_MS = 400;    // 跟随输入框位置的检查间隔

  // 可在弹窗里开关的额外限额（5 小时始终显示）
  const EXTRA_LIMITS = ["seven_day", "seven_day_opus", "seven_day_sonnet"];
  const DEFAULT_SETTINGS = { seven_day: false, seven_day_opus: false, seven_day_sonnet: false, lang: "auto" };
  const SHORT = { five_hour: "5h", seven_day: "7d", seven_day_opus: "7d Opus", seven_day_sonnet: "7d Sonnet" };

  const I18N = {
    zh: {
      full: {
        five_hour: "5 小时",
        seven_day: "7 天 · 全部模型",
        seven_day_opus: "7 天 · Opus",
        seven_day_sonnet: "7 天 · Sonnet",
        seven_day_oauth_apps: "7 天 · OAuth 应用",
      },
      reset: { soon: "即将重置", d: (d, h) => `${d}天${h}小时后重置`, h: (h, m) => `${h}小时${m}分后重置`, m: (m) => `${m}分后重置` },
      justNow: "刚刚更新",
      minsAgo: (n) => `${n} 分钟前更新`,
      clickRefresh: "点击刷新",
      clickRetry: "点击重试",
      loading: "用量加载中…",
      failed: "用量获取失败：",
      notLoggedIn: "未登录",
      noOrg: "没有找到组织",
    },
    en: {
      full: {
        five_hour: "5 hours",
        seven_day: "7 days · all models",
        seven_day_opus: "7 days · Opus",
        seven_day_sonnet: "7 days · Sonnet",
        seven_day_oauth_apps: "7 days · OAuth apps",
      },
      reset: { soon: "resets soon", d: (d, h) => `resets in ${d}d ${h}h`, h: (h, m) => `resets in ${h}h ${m}m`, m: (m) => `resets in ${m}m` },
      justNow: "Updated just now",
      minsAgo: (n) => `Updated ${n} min ago`,
      clickRefresh: "click to refresh",
      clickRetry: "click to retry",
      loading: "Loading usage…",
      failed: "Couldn't load usage: ",
      notLoggedIn: "not signed in",
      noOrg: "no organization found",
    },
  };

  let settings = { ...DEFAULT_SETTINGS };
  const T = () => {
    const l = settings.lang === "auto" ? (navigator.language || "").toLowerCase().startsWith("zh") ? "zh" : "en" : settings.lang;
    return I18N[l] || I18N.en;
  };
  let orgId = null;
  let data = null;
  let error = null;
  let lastFetch = 0;
  let loading = false;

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
    if (!Array.isArray(orgs) || !orgs.length) throw Object.assign(new Error("no org"), { code: "noOrg" });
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
      error = e.status === 401 ? { code: "notLoggedIn" } : e.code ? { code: e.code } : { msg: e.message || String(e) };
      if (e.status === 401 || e.status === 403) orgId = null;
    } finally {
      loading = false;
      render();
    }
  }

  // 接口返回里所有 {utilization, resets_at} 形状的字段
  function limits() {
    if (!data || typeof data !== "object") return [];
    return Object.entries(data)
      .filter(([, v]) => v && typeof v === "object" && typeof v.utilization === "number")
      .map(([k, v]) => ({
        key: k,
        pct: Math.max(0, Math.min(100, v.utilization)),
        resetsAt: v.resets_at ? new Date(v.resets_at) : null,
      }));
  }

  // ---------- 格式化 ----------
  function fmtReset(date) {
    if (!date || isNaN(date)) return "";
    const R = T().reset;
    const ms = date - Date.now();
    if (ms <= 0) return R.soon;
    const m = Math.round(ms / 60000);
    const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
    if (d) return R.d(d, h);
    if (h) return R.h(h, mm);
    return R.m(mm);
  }

  function fmtAgo(t) {
    if (!t) return "";
    const s = Math.round((Date.now() - t) / 1000);
    return s < 60 ? T().justNow : T().minsAgo(Math.round(s / 60));
  }

  const errText = () => (error ? (error.code ? T()[error.code] : error.msg) : "");

  const level = (p) => (p >= 80 ? "high" : p >= 50 ? "mid" : "low");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- UI ----------
  const host = document.createElement("div");
  host.id = "claude-usage-bar-host";
  Object.assign(host.style, { position: "fixed", zIndex: "30", pointerEvents: "auto" });
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `
    <style>
      :host { all: initial; }
      .root { display: inline-flex; align-items: center; gap: 10px; box-sizing: border-box;
              font-size: 13px; line-height: 1; white-space: nowrap; overflow: hidden;
              padding: 5px 7px; border-radius: 7px; cursor: pointer; user-select: none;
              transition: background .15s, opacity .15s; }
      .root:hover { background: color-mix(in srgb, currentColor 9%, transparent); }
      .root.loading { opacity: .55; }
      .root.corner { background: rgba(38,38,36,.92); color: #f5f4ef; padding: 7px 10px;
                     box-shadow: 0 4px 14px rgba(0,0,0,.25); border: 1px solid rgba(255,255,255,.12); }
      .it { display: inline-flex; align-items: center; gap: 5px; }
      .k { opacity: .7; }
      .v { font-weight: 600; font-variant-numeric: tabular-nums; }
      .v.high { color: #e0574a; }
      .mini { display: inline-block; width: 30px; height: 4px; border-radius: 2px; overflow: hidden;
              background: color-mix(in srgb, currentColor 20%, transparent); }
      .f { display: block; height: 100%; border-radius: 2px; }
      .low { background: #5fb878; } .mid { background: #e0a43a; } .high-bg { background: #e0574a; }
      .dim { opacity: .6; }
      .sep { opacity: .3; }
      .err { color: #e0574a; }
    </style>
    <div class="root"></div>`;
  const el = shadow.querySelector(".root");

  function item(l, withReset) {
    const lv = level(l.pct);
    const w = l.pct > 0 ? Math.max(l.pct, 7) : 0; // 太小的值也留一点能看见的长度
    return `<span class="it"><span class="k">${esc(SHORT[l.key] || l.key)}</span>` +
      `<span class="mini"><span class="f ${lv === "high" ? "high-bg" : lv}" style="width:${w}%"></span></span>` +
      `<span class="v ${lv === "high" ? "high" : ""}">${Math.round(l.pct)}%</span>` +
      (withReset ? `<span class="dim">${esc(fmtReset(l.resetsAt))}</span>` : "") + `</span>`;
  }

  function tooltip(ls) {
    if (error && !ls.length) return `${T().failed}${errText()}\n${T().clickRetry}`;
    const order = ["five_hour", "seven_day", "seven_day_opus", "seven_day_sonnet", "seven_day_oauth_apps"];
    const lines = ls
      .slice()
      .sort((a, b) => (order.indexOf(a.key) + 99) % 99 - (order.indexOf(b.key) + 99) % 99)
      .map((l) => `${T().full[l.key] || l.key}: ${Math.round(l.pct)}%  ${fmtReset(l.resetsAt)}`);
    lines.push("", `${fmtAgo(lastFetch)} · ${T().clickRefresh}`);
    return lines.join("\n");
  }

  function render() {
    const ls = limits();
    const five = ls.find((l) => l.key === "five_hour");
    let html;
    if (five) {
      html = item(five, true);
      for (const k of EXTRA_LIMITS) {
        const l = settings[k] && ls.find((x) => x.key === k);
        if (l) html += `<span class="sep">·</span>` + item(l, false);
      }
    } else if (error) {
      html = `<span class="err">${esc(T().failed + errText())}</span>`;
    } else {
      html = `<span class="dim">${esc(T().loading)}</span>`;
    }
    el.innerHTML = html;
    el.title = tooltip(ls);
    el.classList.toggle("loading", loading);
  }

  el.addEventListener("click", () => refresh());

  // ---------- 定位：跟着输入框里的「+」按钮 ----------
  function rectOf(node) {
    const r = node.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? r : null;
  }

  // 找到输入框底部那一排按钮，返回「左侧按钮组」右边的空位
  function findSlot() {
    const editors = [...document.querySelectorAll('div.ProseMirror[contenteditable="true"], div[contenteditable="true"]')]
      .map((e) => [e, rectOf(e)])
      .filter(([, r]) => r);
    if (!editors.length) return null;
    // 页面上可能有多个可编辑区（比如正在编辑的旧消息），取最靠下的那个，即主输入框
    const [editor, er] = editors.reduce((a, b) => (b[1].bottom > a[1].bottom ? b : a));

    let box = editor.parentElement;
    for (let i = 0; box && box !== document.body && i < 12; i++, box = box.parentElement) {
      const below = [...box.querySelectorAll("button")]
        .map((b) => [b, rectOf(b)])
        .filter(([, r]) => r && r.top >= er.bottom - 2);
      if (!below.length) continue;

      const br = box.getBoundingClientRect();
      const mid = br.left + br.width / 2;
      const first = below.reduce((a, b) => (b[1].left < a[1].left ? b : a)); // 最左边的就是「+」
      const cy = first[1].top + first[1].height / 2;
      const row = below.filter(([, r]) => Math.abs(r.top + r.height / 2 - cy) < 10);
      const left = row.filter(([, r]) => r.left + r.width / 2 < mid);
      const right = row.filter(([, r]) => r.left + r.width / 2 >= mid);
      if (!left.length) return null;

      const x = Math.max(...left.map(([, r]) => r.right)) + 8;
      const limit = right.length ? Math.min(...right.map(([, r]) => r.left)) : br.right;
      return { x, cy, maxW: Math.max(0, limit - x - 12), styleFrom: first[0] };
    }
    return null;
  }

  function layout() {
    if (!host.isConnected) (document.body || document.documentElement).appendChild(host);
    const s = findSlot();
    if (s && s.maxW >= 60) {
      const cs = getComputedStyle(s.styleFrom);
      Object.assign(host.style, {
        left: s.x + "px", top: s.cy + "px", right: "", bottom: "",
        transform: "translateY(-50%)", color: cs.color, fontFamily: cs.fontFamily,
      });
      el.style.maxWidth = s.maxW + "px";
      el.classList.remove("corner");
    } else {
      Object.assign(host.style, {
        left: "", top: "", right: "16px", bottom: "16px", transform: "", color: "", fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif',
      });
      el.style.maxWidth = "";
      el.classList.add("corner");
    }
  }

  let layoutQueued = false;
  function queueLayout() {
    if (layoutQueued) return;
    layoutQueued = true;
    requestAnimationFrame(() => { layoutQueued = false; layout(); });
  }

  // ---------- 设置 ----------
  function applySettings(s) {
    settings = { ...DEFAULT_SETTINGS, ...(s || {}) };
    render();
  }
  chrome.storage?.sync.get("cubSettings", (r) => applySettings(r && r.cubSettings));
  chrome.storage?.onChanged.addListener((changes, area) => {
    if (area === "sync" && changes.cubSettings) applySettings(changes.cubSettings.newValue);
  });

  // ---------- 刷新时机 ----------
  setInterval(() => { if (!document.hidden) refresh(); }, POLL_MS);
  setInterval(render, TICK_MS);
  setInterval(queueLayout, LAYOUT_MS);
  window.addEventListener("resize", queueLayout);
  window.addEventListener("scroll", queueLayout, true);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && Date.now() - lastFetch > 10_000) refresh();
  });

  // 发送消息后分几次刷新（回复生成期间用量会变）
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
  render();
  layout();
  refresh();
})();
