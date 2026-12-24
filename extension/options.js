"use strict";
let settings = { ...TavernLensSettings.DEFAULTS };
let timer = 0;

function render() {
  const t = TavernLensSettings.UI[settings.lang];
  document.documentElement.lang = settings.lang;
  document.title = t.title;
  document.getElementById("title").textContent = t.title;
  document.getElementById("privacy").textContent = t.privacy;
  document.getElementById("reset").textContent = t.reset;
  TavernLensSettings.buildForm(document, document.getElementById("form"), settings, (key, value) => {
    settings = TavernLensSettings.sanitize({ ...settings, [key]: value });
    clearTimeout(timer);
    timer = setTimeout(save, 200);
    if (key === "lang") render();
  });
  const keys = document.getElementById("keys");
  keys.replaceChildren();
  for (const [k, what] of t.keyList) {
    const kb = document.createElement("kbd");
    kb.textContent = k;
    const d = document.createElement("div");
    d.textContent = what;
    keys.append(kb, d);
  }
  const credit = document.getElementById("credit");
  if (credit) {
    credit.replaceChildren();
    const sp = document.createElement("p");
    const link = document.createElement("a");
    link.href = "https://ko-fi.com/skardev"; link.target = "_blank"; link.rel = "noopener"; link.textContent = "ko-fi.com/skardev";
    sp.append(t.support + " ", link); credit.append(sp);
    const c = document.createElement("p"); c.textContent = t.credit; credit.append(c);
    browser.runtime.sendMessage({ type: "renderIndex" }).then((idx) => {
      if (!idx || !idx.fetched) return;
      const old = Date.now() - Date.parse(idx.fetched) > 30 * 86400e3;
      const p = document.createElement("p"); p.textContent = t.renderDate(idx.fetched, old); credit.append(p);
    }, () => {});
  }
}

function save() {
  browser.storage.local.set({ settings }).then(() => {
    const s = document.getElementById("saved");
    s.textContent = TavernLensSettings.UI[settings.lang].saved;
    s.style.opacity = 1;
    setTimeout(() => { s.style.opacity = 0; }, 1200);
  });
}

document.getElementById("reset").addEventListener("click", () => {
  settings = { ...TavernLensSettings.DEFAULTS, lang: settings.lang };
  save();
  render();
});

TavernLensSettings.load(browser.storage.local).then((s) => { settings = s; render(); });
browser.storage.onChanged.addListener((c, area) => {
  if (area === "local" && c.settings && !document.hasFocus()) { settings = TavernLensSettings.sanitize(c.settings.newValue); render(); }
});
