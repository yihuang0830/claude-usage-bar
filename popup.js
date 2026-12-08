const I18N = {
  zh: {
    showTitle: "显示哪些用量",
    fiveHour: "5 小时（始终显示）",
    sevenDay: "7 天 · 全部模型",
    sevenDayOpus: "7 天 · Opus",
    sevenDaySonnet: "7 天 · Sonnet",
    langTitle: "语言",
    langLabel: "界面语言",
    langAuto: "跟随浏览器",
    note: "Opus / Sonnet 只有在你的账号有这项单独限额时才会显示。改完立即生效，不用刷新页面。",
  },
  en: {
    showTitle: "Show",
    fiveHour: "5 hours (always shown)",
    sevenDay: "7 days · all models",
    sevenDayOpus: "7 days · Opus",
    sevenDaySonnet: "7 days · Sonnet",
    langTitle: "Language",
    langLabel: "Display language",
    langAuto: "Same as browser",
    note: "Opus / Sonnet appear only if your plan has a separate limit for them. Changes apply right away, no reload needed.",
  },
};

const boxes = [...document.querySelectorAll("input[data-key]")];
const langSel = document.getElementById("lang");

function resolveLang(lang) {
  if (lang === "zh" || lang === "en") return lang;
  return (navigator.language || "").toLowerCase().startsWith("zh") ? "zh" : "en";
}

function translate(lang) {
  const t = I18N[resolveLang(lang)];
  document.documentElement.lang = resolveLang(lang) === "zh" ? "zh-CN" : "en";
  for (const n of document.querySelectorAll("[data-i18n]")) n.textContent = t[n.dataset.i18n];
}

function save() {
  const cubSettings = Object.fromEntries(boxes.map((x) => [x.dataset.key, x.checked]));
  cubSettings.lang = langSel.value;
  chrome.storage.sync.set({ cubSettings });
}

chrome.storage.sync.get("cubSettings", ({ cubSettings = {} }) => {
  for (const b of boxes) b.checked = !!cubSettings[b.dataset.key];
  langSel.value = cubSettings.lang || "auto";
  translate(langSel.value);
});

for (const b of boxes) b.addEventListener("change", save);
langSel.addEventListener("change", () => {
  translate(langSel.value);
  save();
});
