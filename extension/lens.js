"use strict";

const TAG = "[Tavern Lens]";
const PAUSE_MS = 100;
const MOVE_HIDE_PX = 12;

const LAYOUT = {
  refHeight: 1080,
  rows: [{ zone: "taverne", y: 400 }, { zone: "plateau", y: 582 }],
  band: 55,
  above: { taverne: 100, plateau: 78 }, below: { taverne: 78, plateau: 78 },
  center: 960, pitch: 138,
  xMin: 440, xMax: 1480,
  box: 70,
};

const HAND_ZONE = { yMin: 925, xMin: 380, xMax: 1540 };

const S = {
  timer: 0, stop: null, rec: null, bankLoading: null,
  canvas: null, ctx: null, fiche: null, lastKey: "", lastResult: null,
  debug: false, videoId: null, thumbs: new Map(), arts: new Map(),
  calib: null, calibChannel: null, calibrating: null,
  hand: null, poolReady: false, lastWarm: -Infinity, banks: {}, mode: "bg",
  settings: { ...TavernLensSettings.DEFAULTS }, hud: null,
};
const SET = () => S.settings;
const T = () => TavernLensSettings.UI[S.settings.lang] || TavernLensSettings.UI.fr;
const ZONE_KEY = { taverne: "zoneTavern", adverse: "zoneTavern", plateau: "zoneBoard", main: "zoneHand" };

function gameMode() {
  if (!TavernLensSettings.WITH_STANDARD) return "bg";
  const m = SET().mode;
  if (m === "bg" || m === "standard") return m;
  const t = (document.querySelector("ytd-watch-metadata h1, h1.title") || {}).textContent || document.title || "";
  if (/battle ?grounds?|champs de bataille|\bBG\b|\bHSBG\b/i.test(t)) return "bg";
  if (/\bstandard\b|\bladder\b|\bdeck\b|\blegend\b|\bl[ée]gende\b|\bwild\b|\bconstructed\b/i.test(t)) return "standard";
  return "bg";
}

const video = () => document.querySelector("#movie_player video.html5-main-video") || document.querySelector("video");
const player = () => document.querySelector("#movie_player");

function adShowing() {
  const p = player();
  return !!(p && (p.classList.contains("ad-showing") || p.classList.contains("ad-interrupting")));
}

function contentRect(v) {
  const r = v.getBoundingClientRect();
  const s = Math.min(r.width / v.videoWidth, r.height / v.videoHeight);
  const w = v.videoWidth * s, h = v.videoHeight * s;
  return { left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, width: w, height: h, scale: s };
}

function loadBank() {
  const mode = gameMode();
  if (mode !== S.mode) { S.mode = mode; S.poolReady = false; S.lastWarm = -Infinity; S.lastKey = ""; }
  let b = S.banks[mode];
  if (!b) {
    const t0 = performance.now();
    b = S.banks[mode] = { ready: browser.runtime.sendMessage({ type: "bank", mode }).then((d) => {
      b.rec = new TavernLensRecog.Recognizer(d.meta, d.cards, new Float32Array(d.desc));
      b.hand = new TavernLensHand.Hand(b.rec, new Uint8Array(d.raw));
      b.digits = d.digits ? prepareDigits(d.digits) : null;
      console.info(TAG, `base ${mode} chargée : ${d.cards.length} cartes, build ${d.meta.build}, ${(performance.now() - t0).toFixed(0)} ms`);
      return b;
    }).catch((e) => { delete S.banks[mode]; console.warn(TAG, "base illisible", e); throw e; }) };
  }
  return b.ready.then((bb) => {
    S.rec = bb.rec; S.hand = bb.hand; S.digits = bb.digits;
    warmPool();
    return bb.rec;
  });
}

function geometry(v) {
  const c = S.calib;
  if (c && c.h === v.videoHeight) {
    const s = c.s;
    return { s, rows: [{ zone: "taverne", y: c.yt }, { zone: "plateau", y: c.yb }], xMin: 0, xMax: v.videoWidth, manual: true };
  }
  const s = v.videoHeight / LAYOUT.refHeight;
  return { s, rows: LAYOUT.rows.map((r) => ({ zone: r.zone, y: r.y * s })), xMin: LAYOUT.xMin * s, xMax: LAYOUT.xMax * s, manual: false };
}

const POOL_TIMEOUT_MS = 150;

function warmPool() {
  const now = performance.now();
  if (now - S.lastWarm < 10000) return;
  S.lastWarm = now;
  browser.runtime.sendMessage({ type: "warm", mode: S.mode }).then(() => { S.poolReady = true; S.poolError = null; }, (e) => { S.poolReady = false; S.poolError = String(e && e.message || e); });
}

async function pooled(type, payload, local) {
  if (!S.poolReady) { warmPool(); return local(); }
  let timer;
  const timeout = new Promise((resolve) => { timer = setTimeout(() => resolve(null), POOL_TIMEOUT_MS); });
  try {
    const r = await Promise.race([browser.runtime.sendMessage({ type, mode: S.mode, ...payload }), timeout]);
    if (r instanceof Float32Array) return r;
    S.poolReady = false;
  } catch (e) {
    S.poolReady = false;
    S.poolError = String(e && e.message || e);
  } finally {
    clearTimeout(timer);
  }
  warmPool();
  return local();
}

function slotAt(v, vx, vy) {
  const g = geometry(v);
  if (S.mode === "bg" && !g.manual && vy >= HAND_ZONE.yMin * g.s && vx >= HAND_ZONE.xMin * g.s && vx <= HAND_ZONE.xMax * g.s)
    return { zone: "main", k: Math.round(vx / (6 * g.s)) * 1000 + Math.round(vy / (6 * g.s)), x: vx, y: vy, box: 52 * g.s, s: g.s, manual: false };
  const row = g.manual ? g.rows.find((r) => Math.abs(vy - r.y) <= LAYOUT.band * g.s)
    : g.rows.find((r) => vy >= r.y - LAYOUT.above[r.zone] * g.s && vy <= r.y + LAYOUT.below[r.zone] * g.s);
  if (!row || vx < g.xMin - 50 * g.s || vx > g.xMax + 50 * g.s) return null;
  let xs = [vx];
  if (!g.manual) {
    const c = LAYOUT.center * g.s, p = LAYOUT.pitch * g.s;
    const odd = c + p * Math.round((vx - c) / p), even = c + p / 2 + p * Math.round((vx - c - p / 2) / p);
    xs = [odd, even].sort((a, b) => Math.abs(a - vx) - Math.abs(b - vx)).concat([vx]);
  }
  const k = Math.round(vx / (6 * g.s));
  const zone = S.mode === "standard" && row.zone === "taverne" ? "adverse" : row.zone;
  return { zone, k, x: vx, xs, y: row.y, box: LAYOUT.box * g.s, s: g.s, manual: g.manual };
}

const STATS = { search: 36, step: 2, minGap: 0.15 };
const HALF_PORTRAIT = 52;
const GRID_SHIFT = 16;

function zn(a) {
  let m = 0; for (const v of a) m += v; m /= a.length;
  let q = 0; for (const v of a) q += (v - m) * (v - m);
  const sd = Math.sqrt(q / a.length) || 1;
  return a.map((v) => (v - m) / sd);
}

function prepareDigits(d) {
  const { w, h, off, index } = d.meta, px = new Uint8Array(d.data), out = { w, h, off, ex: new Map() };
  index.forEach(([t, v], i) => {
    const key = `${t}${v}`;
    if (!out.ex.has(key)) out.ex.set(key, []);
    out.ex.get(key).push(zn(Array.from(px.subarray(i * w * h, (i + 1) * w * h))));
  });
  return out;
}

function digitExamples(t, v) {
  const D = S.digits;
  if (v == null || v > 9) return null;
  return D.ex.get(`${t}${v}`) || D.ex.get(`${t === "atk" ? "hp" : "atk"}${v}`) || null;
}

function digitWindow(img, x0, y0, cx, cy, s) {
  const D = S.digits, W = img.width, H = img.height, d = img.data, out = new Array(D.w * D.h);
  let green = 0;
  for (let j = 0; j < D.h; j++) for (let i = 0; i < D.w; i++) {
    const x = Math.round(cx + (i - D.w / 2 + 0.5) * s - x0), y = Math.round(cy + (j - D.h / 2 + 0.5) * s - y0);
    const k = (Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 4;
    const r = d[k], g = d[k + 1], b = d[k + 2];
    out[j * D.w + i] = 0.299 * r + 0.587 * g + 0.114 * b;
    if (g > 150 && g > r * 1.35 && g > b * 1.35) green++;
  }
  return { v: zn(out), green: green / out.length };
}

function pickByStats(img, x0, y0, slot, cards) {
  if (!S.digits || cards.length < 2 || cards.some((c) => c.type !== "serviteur")) return { cards, why: null };
  const s = slot.s, D = S.digits, types = ["atk", "hp"].filter((t) => new Set(cards.map((c) => c[t])).size > 1);
  const hyp = cards.map((c) => ({ c, ex: types.map((t) => digitExamples(t, c[t])) }));
  const usable = types.map((t, ti) => hyp.every((h) => h.ex[ti]));
  if (!usable.some(Boolean)) return { cards, why: "stats à deux chiffres" };
  const best = hyp.map(() => -Infinity);
  let used = 0, greenSeen = false;
  for (let dx = -STATS.search; dx <= STATS.search; dx += STATS.step) {
    const tot = hyp.map(() => 0);
    let n = 0;
    types.forEach((t, ti) => {
      if (!usable[ti]) return;
      let bestW = null;
      for (const dy of [-2, 0, 2]) {
        const w = digitWindow(img, x0, y0, slot.x + (dx + D.off[t][0]) * s, slot.y + (D.off[t][1] + dy) * s, s);
        if (w.green > 0.05) { greenSeen = true; continue; }
        hyp.forEach((h, hi) => {
          let m = -1;
          for (const e of h.ex[ti]) { let q = 0; for (let k = 0; k < e.length; k++) q += e[k] * w.v[k]; q /= e.length; if (q > m) m = q; }
          bestW = bestW || hyp.map(() => -1);
          if (m > bestW[hi]) bestW[hi] = m;
        });
      }
      if (bestW) { bestW.forEach((m, hi) => { tot[hi] += m; }); n++; }
    });
    if (!n) continue;
    tot.forEach((v, hi) => { if (v / n > best[hi]) best[hi] = v / n; });
    used = Math.max(used, n);
  }
  if (!used) return { cards, why: greenSeen ? "stats améliorées" : "stats illisibles" };
  const order = best.map((v, i) => i).sort((a, b) => best[b] - best[a]);
  if (best[order[0]] - best[order[1]] < STATS.minGap) return { cards, why: "stats indécises" };
  const w = hyp[order[0]].c;
  return { cards: cards.filter((c) => c.atk === w.atk && c.hp === w.hp), why: "stats" };
}

const variantCache = new Map();
function variantsOf(rec, cards) {
  const top = rec.cards.indexOf(cards[0]);
  if (top < 0) return cards;
  if (!variantCache.has(top)) {
    const names = new Set(), out = [];
    for (let i = 0; i < rec.n; i++) {
      const c = rec.cards[i];
      if (c.type !== "serviteur" || rec.artSim(i, top) < rec.meta.VARIANT_SIM || names.has(c.name)) continue;
      names.add(c.name); out.push(c);
    }
    out.sort((a, b) => b.pool - a.pool);
    variantCache.set(top, out);
  }
  const v = variantCache.get(top);
  return v.length > 1 ? v : cards;
}

function grabRegion(v, slot) {
  if (!S.canvas || S.canvas.width !== v.videoWidth || S.canvas.height !== v.videoHeight) {
    S.canvas = document.createElement("canvas");
    S.canvas.width = v.videoWidth;
    S.canvas.height = v.videoHeight;
    S.ctx = S.canvas.getContext("2d", { willReadFrequently: true });
  }
  let x0, y0, w, h;
  if (slot.zone === "main") {
    x0 = Math.floor(HAND_ZONE.xMin * slot.s); y0 = Math.floor(TavernLensHand.HAND.y0 * slot.s);
    w = Math.min(v.videoWidth, Math.ceil(HAND_ZONE.xMax * slot.s)) - x0; h = v.videoHeight - y0;
  } else {
    const r = Math.ceil(slot.box * 1.2 + 45 * slot.box / 70 + 75 * slot.s);
    x0 = Math.max(0, Math.floor(slot.x - r)); y0 = Math.max(0, Math.floor(slot.y - r));
    w = Math.min(v.videoWidth, Math.ceil(slot.x + r)) - x0; h = Math.min(v.videoHeight, Math.ceil(slot.y + r)) - y0;
  }
  S.ctx.drawImage(v, x0, y0, w, h, x0, y0, w, h);
  return { img: S.ctx.getImageData(x0, y0, w, h), x0, y0 };
}

async function recognize(clientX, clientY) {
  const v = video();
  if (!v || !v.videoWidth || v.readyState < 2 || adShowing()) return hideFiche();
  const c = contentRect(v);
  const vx = (clientX - c.left) / c.scale, vy = (clientY - c.top) / c.scale;
  if (vx < 0 || vy < 0 || vx >= v.videoWidth || vy >= v.videoHeight) return hideFiche();
  await loadCalibration();
  const t0 = performance.now();
  const rec = await loadBank();
  const slot = slotAt(v, vx, vy);
  if (!slot || !SET()[ZONE_KEY[slot.zone]]) return hideFiche();
  const key = `${S.mode}|${S.videoId}|${v.currentTime.toFixed(2)}|${v.videoHeight}|${slot.zone}|${slot.k}|${slot.manual}`;
  let res = key === S.lastKey ? S.lastResult : null;
  if (!res) {
    const { img, x0, y0 } = grabRegion(v, slot);
    const t1 = performance.now();
    let d;
    if (slot.zone === "main") {
      const prep = S.hand.prepare(img, x0, y0, slot.x, slot.y, slot.s);
      if (!prep.jobs.length) d = { cards: [], info: prep.info };
      else d = S.hand.finish(await pooled("maxHand", { jobs: prep.jobs }, () => S.hand.maxScores(prep.jobs)), prep.info);
    } else {
      let at = slot.x;
      const run = async (x, box) => {
        const V = rec.descriptors(img, x - x0, slot.y - y0, box, rec.meta.HOVER);
        const r = rec.decideScores(await pooled("max", { V }, () => rec.maxScores(V)), slot.zone === "adverse" ? "plateau" : slot.zone);
        return { ...r, V, box };
      };
      const bestShift = (r) => {
        const i = rec.cards.indexOf(r.cards[0]), M = rec.meta, H = M.HOVER, k = r.box / M.REF_BOX_W;
        const st = Math.max(1, Math.round((H.step || M.STEP) * k)), ux = Math.max(1, Math.round(H.jx * k)), uy = Math.max(1, Math.round(H.jy * k));
        const ny = Math.floor(2 * uy / st) + 1;
        let m = -Infinity, at = 0;
        r.V.forEach((v, p) => { let q = 0; for (let d = 0; d < rec.dim; d++) q += rec.D[i * rec.dim + d] * v[d]; if (q > m) { m = q; at = p; } });
        return -ux + Math.floor(at / ny) * st;
      };
      for (const x of slot.xs || [slot.x]) {
        let dx = await run(x, slot.box);
        if (!dx.cards.length && rec.meta.RETRY_SCALE) {
          const d2 = await run(x, slot.box * rec.meta.RETRY_SCALE);
          if (d2.cards.length || d2.info.margin > dx.info.margin) dx = d2;
        }
        if (dx.cards.length && x !== slot.x) {
          const sh = bestShift(dx);
          if (Math.abs(sh) > GRID_SHIFT * slot.s || Math.abs(slot.x - (x + sh)) > HALF_PORTRAIT * slot.s)
            dx = { cards: [], info: { ...dx.info, reason: "carte voisine" } };
        }
        if (!d || dx.cards.length || (!d.cards.length && dx.info.margin > d.info.margin)) { d = dx; at = x; }
        if (d.cards.length) break;
      }
      if (slot.zone === "taverne" && S.mode === "bg" && d.cards.length) {
        const p = pickByStats(img, x0, y0, { ...slot, x: at }, variantsOf(rec, d.cards));
        if (p.why === "stats") d = { cards: p.cards, info: { ...d.info, variante: p.why } };
        else if (d.cards.length > 1) d = { cards: d.cards, info: { ...d.info, variante: p.why } };
      }
    }
    res = { ...d, grabMs: t1 - t0, recogMs: performance.now() - t1 };
    S.lastKey = key;
    S.lastResult = res;
  }
  const ms = performance.now() - t0 + SET().delay;
  if (!S.stop || Math.hypot(S.stop.x - clientX, S.stop.y - clientY) > MOVE_HIDE_PX) return;
  S.lastReport = { video: S.videoId, t: v.currentTime, vx, vy, zone: slot.zone, ids: res.cards.map((c) => c.id),
    score: res.info.score, margin: res.info.margin, reason: res.info.reason || null, ms, w: v.videoWidth, h: v.videoHeight };
  showFiche(res, slot, clientX, clientY, ms);
}

const STYLE = `
#tavern-lens-fiche{position:fixed;z-index:2147483647;pointer-events:none;display:flex;gap:.46em;
  font:13px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;color:#f1ece2}
#tavern-lens-fiche .c{width:18.15em;background:rgba(24,20,16,var(--op,.94));border:1px solid #8a6d3b;border-radius:.62em;
  padding:.62em;box-shadow:0 4px 18px rgba(0,0,0,.55)}
#tavern-lens-fiche .h{display:flex;gap:.62em;align-items:flex-start}
#tavern-lens-fiche canvas{width:4.92em;height:5.69em;border-radius:2.46em/2.85em;flex:none;background:#000}
#tavern-lens-fiche .n{font-weight:700;font-size:1.08em;color:#ffd98a}
#tavern-lens-fiche .m{color:#c9b99a;font-size:.92em}
#tavern-lens-fiche .s{font-weight:700;margin-top:.15em}
#tavern-lens-fiche .t{margin-top:.46em}
#tavern-lens-fiche .g{margin-top:.46em;padding-top:.38em;border-top:1px solid #5a4a30;color:#e8c96a}
#tavern-lens-fiche .x{margin-top:.46em;color:#9a8f7a;font:.85em ui-monospace,Menlo,monospace;white-space:pre-wrap}
#tavern-lens-fiche .rc{display:flex;flex-direction:column;align-items:stretch;width:20em}
#tavern-lens-fiche .rc canvas{flex:none;width:100%;height:auto;display:block;background:none;border-radius:0;filter:drop-shadow(0 .3em .8em rgba(0,0,0,.6))}
#tavern-lens-fiche .rc .gstrip{background:linear-gradient(180deg,rgba(74,56,18,var(--op,.94)),rgba(40,30,10,var(--op,.94)));
  border:1px solid #d6aa3c;border-radius:.6em;padding:.3em .6em;color:#ffe7a8;box-shadow:0 .2em .6em rgba(0,0,0,.5);
  margin:.2em 3% 0;font-size:.9em;line-height:1.3}
#tavern-lens-fiche .rc .gs{font-weight:700;text-align:center}
#tavern-lens-fiche .rc .gt{margin-top:.2em;font-size:.9em;color:#f3e2b6}
`;

function ensureFiche() {
  if (!S.fiche) {
    const f = document.createElement("div");
    f.id = "tavern-lens-fiche";
    const st = document.createElement("style");
    st.textContent = STYLE;
    S.fiche = f;
    S.style = st;
  }
  const host = document.fullscreenElement || document.body;
  if (S.style.parentNode !== host) host.appendChild(S.style);
  if (S.fiche.parentNode !== host) host.appendChild(S.fiche);
  return S.fiche;
}

function richText(el, text) {
  const clean = String(text || "").replace(/\[x\]/g, "").replace(/[$#](\d+)/g, "$1");
  let bold = false, ital = false;
  for (const part of clean.split(/(<\/?[bi]>|\n)/)) {
    if (part === "\n") el.append(document.createElement("br"));
    else if (part === "<b>") bold = true; else if (part === "</b>") bold = false;
    else if (part === "<i>") ital = true; else if (part === "</i>") ital = false;
    else if (part) {
      let node = document.createTextNode(part.replace(/<[^>]*>/g, ""));
      if (ital) { const i = document.createElement("i"); i.append(node); node = i; }
      if (bold) { const b = document.createElement("b"); b.append(node); node = b; }
      el.append(node);
    }
  }
}

function div(cls, text) {
  const d = document.createElement("div");
  d.className = cls;
  if (text !== undefined) d.textContent = text;
  return d;
}

async function drawThumb(canvas, id) {
  try {
    let bmp = S.thumbs.get(S.mode + id);
    if (!bmp) {
      const buf = await browser.runtime.sendMessage({ type: "thumb", id, mode: S.mode });
      bmp = await createImageBitmap(new Blob([buf], { type: "image/jpeg" }));
      S.thumbs.set(S.mode + id, bmp);
    }
    canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
  } catch (e) {
    canvas.style.display = "none";
  }
}

async function renderIndex() {
  S.renderIdx = S.renderIdx || browser.runtime.sendMessage({ type: "renderIndex" }).catch(() => ({ cards: {} }));
  return S.renderIdx;
}

function renderNode(card, idx) {
  const st = SET(), lang = st.lang === "en" ? "en" : "fr", e = idx.cards[card.id];
  const wrap = div("rc");
  const cv = document.createElement("canvas");
  cv.width = 320; cv.height = 451;
  wrap.append(cv);
  const draw = async (gold) => {
    const key = `${lang}|${card.id}|${gold}`;
    let bmp = S.arts.get(key);
    if (bmp === undefined) {
      const buf = await browser.runtime.sendMessage({ type: "render", id: card.id, lang, gold });
      bmp = buf ? await createImageBitmap(new Blob([buf], { type: "image/webp" })) : null;
      if (S.arts.size > 80) S.arts.clear();
      S.arts.set(key, bmp);
    }
    if (bmp) {
      if (cv.width !== bmp.width || cv.height !== bmp.height) { cv.width = bmp.width; cv.height = bmp.height; }
      const g = cv.getContext("2d"); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(bmp, 0, 0);
    }
  };
  draw(false).catch((err) => console.warn(TAG, "image de carte illisible", card.id, err));
  if (st.showGolden && card.golden) {
    const t = T(), en = st.lang === "en" && card.en;
    const g = div("gstrip");
    g.append(div("gs", `${t.golden} : ${card.golden.atk} / ${card.golden.hp}`));
    const base = en ? card.en.text : card.text, gt = en ? card.golden.text_en : card.golden.text;
    if (gt && gt !== base) { const tx = div("gt"); richText(tx, gt); g.append(tx); }
    wrap.append(g);
  }
  return wrap;
}

function cardNode(card) {
  if (SET().style === "carte" && S.renders && S.renders.cards[card.id]) return renderNode(card, S.renders);
  const st = SET(), t = T(), en = st.lang === "en" && card.en;
  const c = div("c");
  const h = div("h");
  if (st.showThumb) {
    const cv = document.createElement("canvas");
    cv.width = 96; cv.height = 111;
    drawThumb(cv, card.id);
    h.append(cv);
  }
  const right = div("r");
  right.append(div("n", en ? card.en.name : card.name));
  if (st.showMeta && card.set) {
    const kind = { serviteur: t.minion, sort: t.spell, arme: t.weapon, lieu: t.location, "héros": t.hero }[card.type] || card.type;
    right.append(div("m", `${card.cost ?? "?"} ${t.mana} · ${kind}${card.rarity && t.rarity[card.rarity] ? " · " + t.rarity[card.rarity] : ""}`));
  } else if (st.showMeta) {
    const kind = card.type === "sort" ? `${t.spell} · ${t.cost} ${card.cost ?? "?"}` : t.minion;
    const tier = card.token ? t.token : `${t.tier} ${card.tier ?? "?"}`;
    right.append(div("m", `${tier} · ${kind}${card.pool || card.token ? "" : " · " + t.offpool}${card.duos ? " · " + t.duos : ""}`));
  }
  if (card.type === "serviteur" || card.type === "arme") right.append(div("s", `${card.atk} / ${card.hp}`));
  else if (card.type === "lieu" && card.hp != null) right.append(div("s", `${card.hp}`));
  h.append(right);
  c.append(h);
  const text = en ? card.en.text : card.text;
  if (st.showText && text) {
    const tx = div("t");
    richText(tx, text);
    c.append(tx);
  }
  if (st.showGolden && card.golden) {
    const g = div("g");
    g.append(document.createTextNode(`${t.golden} : ${card.golden.atk} / ${card.golden.hp}`));
    const gt = en ? card.golden.text_en : card.golden.text;
    if (st.showText && gt && gt !== text) {
      g.append(document.createTextNode(" · "));
      richText(g, gt);
    }
    c.append(g);
  }
  return c;
}

function showFiche(res, slot, clientX, clientY, ms) {
  const f = ensureFiche();
  f.replaceChildren();
  f.dataset.ids = res.cards.map((c) => c.id).join(",");
  f.dataset.zone = slot.zone;
  f.dataset.ms = ms.toFixed(0);
  f.dataset.margin = res.info.margin.toFixed(3);
  f.dataset.grab = res.grabMs.toFixed(0);
  f.dataset.recog = res.recogMs.toFixed(0);
  const st = SET();
  f.style.fontSize = `${13 * st.scale}px`;
  f.style.setProperty("--op", st.opacity);
  const cards = res.cards.length <= st.maxShown ? res.cards : [];
  if (!cards.length && !S.debug) { f.style.display = "none"; return; }
  for (const card of cards) f.append(cardNode(card));
  if (S.debug) {
    const x = div("c");
    x.append(div("x", `${S.mode} · ${slot.zone}${slot.manual ? " (calibrage manuel)" : ""}${slot.zone === "main" ? ` · ${res.info.badges ?? 0} badges${res.info.reason ? " · " + res.info.reason : ""}` : ""} · score ${res.info.score.toFixed(2)} · marge ${res.info.margin.toFixed(2)}\n` +
      `${ms.toFixed(0)} ms (capture ${res.grabMs.toFixed(0)}, reconnaissance ${res.recogMs.toFixed(0)}, attente ${SET().delay}${S.poolReady ? ", workers" : ", calcul local"})${S.poolError ? "\npool : " + S.poolError : ""}`));
    if (!cards.length) x.prepend(div("n", res.cards.length ? `${res.cards.length} > ${st.maxShown}` : T().abstain));
    f.append(x);
  }
  if (S.debug) browser.runtime.sendMessage({ type: "poolStatus" }).then((st) => { f.dataset.pool = st; }, () => {});
  f.style.display = "flex";
  const w = f.offsetWidth, h = f.offsetHeight;
  let left = clientX + 18, top = clientY - h / 2;
  const v = video(), pr = v ? v.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
  if (st.position === "top-left") { left = pr.left + 10; top = pr.top + 10; }
  else if (st.position === "top-right") { left = pr.right - w - 10; top = pr.top + 10; }
  else if (st.position === "bottom-left") { left = pr.left + 10; top = pr.bottom - h - 60; }
  else if (left + w > innerWidth - 4) left = clientX - 18 - w;
  top = Math.max(4, Math.min(innerHeight - h - 4, top));
  f.style.left = `${Math.max(4, left)}px`;
  f.style.top = `${top}px`;
}

function hideFiche() {
  if (S.fiche) S.fiche.style.display = "none";
}

function banner(text) {
  let b = document.getElementById("tavern-lens-banner");
  if (!text) { if (b) b.remove(); return; }
  if (!b) {
    b = document.createElement("div");
    b.id = "tavern-lens-banner";
    b.style.cssText = "position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483647;pointer-events:none;" +
      "background:rgba(24,20,16,.95);color:#ffd98a;border:1px solid #8a6d3b;border-radius:8px;padding:8px 14px;" +
      "font:14px system-ui,sans-serif";
  }
  b.textContent = text;
  (document.fullscreenElement || document.body).appendChild(b);
}

async function loadCalibration() {
  const ch = channelName();
  if (ch === S.calibChannel) return;
  S.calibChannel = ch;
  try {
    const r = await browser.storage.local.get(`calib:${ch}`);
    S.calib = r[`calib:${ch}`] || null;
    if (S.calib) console.info(TAG, `calibrage manuel chargé pour ${ch}`);
  } catch (e) { S.calib = null; }
  S.lastKey = "";
}

function startCalibration() {
  const v = video();
  if (!v || !v.videoWidth) return;
  hideFiche();
  S.calibrating = { points: [] };
  banner("Calibrage : cliquez au centre d'un portrait de la TAVERNE (Échap pour annuler)");
}

function onCalibClick(e) {
  if (!S.calibrating) return;
  const v = video();
  const c = contentRect(v);
  const vx = (e.clientX - c.left) / c.scale, vy = (e.clientY - c.top) / c.scale;
  if (vx < 0 || vy < 0 || vx >= v.videoWidth || vy >= v.videoHeight) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  S.calibrating.points.push({ x: vx, y: vy });
  if (S.calibrating.points.length === 1) return banner("Calibrage : cliquez au centre d'un portrait du PLATEAU");
  const [t, b] = S.calibrating.points;
  S.calibrating = null;
  const s = (b.y - t.y) / (LAYOUT.rows[1].y - LAYOUT.rows[0].y);
  if (!(s > 0.2 && s < 3)) { banner("Calibrage refusé : le plateau doit être sous la taverne"); return setTimeout(() => banner(""), 2500); }
  S.calib = { s, yt: t.y, yb: b.y, h: v.videoHeight };
  S.lastKey = "";
  browser.storage.local.set({ [`calib:${S.calibChannel || channelName()}`]: S.calib }).catch(() => {});
  banner(`Calibrage enregistré pour ${S.calibChannel || channelName()} (échelle ${s.toFixed(2)})`);
  setTimeout(() => banner(""), 2500);
}

function resetCalibration() {
  const ch = S.calibChannel || channelName();
  S.calib = null;
  S.lastKey = "";
  browser.storage.local.remove(`calib:${ch}`).catch(() => {});
  banner(`Calibrage effacé pour ${ch}`);
  setTimeout(() => banner(""), 2000);
}

const HUD_STYLE = `
#tavern-lens-hud{position:fixed;z-index:2147483647;box-sizing:border-box;width:360px;max-height:calc(100vh - 40px);overflow:auto;
  background:rgba(24,20,16,.97);color:#f1ece2;border:1px solid #8a6d3b;border-radius:10px;padding:12px 14px;
  font:13px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.6)}
#tavern-lens-hud .top{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}
#tavern-lens-hud .top b{color:#ffd98a;font-size:14px}
#tavern-lens-hud button{background:#3a2f22;color:#f1ece2;border:1px solid #8a6d3b;border-radius:6px;padding:3px 9px;cursor:pointer;font:inherit}
#tavern-lens-hud button:hover{background:#4b3d2b}
#tavern-lens-hud .grp{margin:10px 0 2px;color:#c9b99a;font-size:11px;text-transform:uppercase;letter-spacing:.06em}
#tavern-lens-hud .row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:3px 0;cursor:pointer}
#tavern-lens-hud .rg{display:flex;align-items:center;gap:6px}
#tavern-lens-hud input[type=range]{width:120px;accent-color:#d8a945}
#tavern-lens-hud input[type=checkbox]{accent-color:#d8a945;width:16px;height:16px}
#tavern-lens-hud select{background:#2a231a;color:#f1ece2;border:1px solid #8a6d3b;border-radius:5px;padding:2px 4px;font:inherit}
#tavern-lens-hud output{min-width:44px;text-align:right;color:#e8c96a;font-variant-numeric:tabular-nums}
#tavern-lens-hud .keys{margin-top:10px;padding-top:8px;border-top:1px solid #5a4a30;color:#c9b99a;font-size:12px;display:grid;grid-template-columns:auto 1fr;gap:1px 10px}
#tavern-lens-hud .keys kbd{font:11px ui-monospace,Menlo,monospace;color:#f1ece2}
#tavern-lens-hud .foot{margin-top:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;color:#9a8f7a;font-size:11px}
`;

let saveTimer = 0;
function setSetting(key, value) {
  S.settings = TavernLensSettings.sanitize({ ...S.settings, [key]: value });
  S.lastKey = "";
  if (key === "lang") renderHud();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => browser.storage.local.set({ settings: S.settings }).catch((e) => console.warn(TAG, e)), 200);
}

function renderHud() {
  if (!S.hud) return;
  const t = T();
  const style = S.hud.querySelector("style");
  S.hud.replaceChildren(style);
  const top = div("top");
  const title = document.createElement("b");
  title.textContent = t.title;
  const close = document.createElement("button");
  close.textContent = "×";
  close.title = t.close;
  close.addEventListener("click", closeHud);
  top.append(title, close);
  const form = div("form");
  TavernLensSettings.buildForm(document, form, S.settings, setSetting);
  const keys = div("keys");
  for (const [k, what] of t.keyList) {
    const kb = document.createElement("kbd");
    kb.textContent = k;
    keys.append(kb, div("", what));
  }
  const foot = div("foot");
  foot.append(div("", t.privacy));
  foot.append(div("", t.credit));
  if (S.renders && S.renders.fetched) {
    const old = Date.now() - Date.parse(S.renders.fetched) > 30 * 86400e3;
    foot.append(div(old ? "warn" : "", t.renderDate(S.renders.fetched, old)));
  }
  const reset = document.createElement("button");
  reset.textContent = t.reset;
  reset.addEventListener("click", () => {
    S.settings = { ...TavernLensSettings.DEFAULTS, lang: S.settings.lang };
    S.lastKey = "";
    browser.storage.local.set({ settings: S.settings }).catch(() => {});
    renderHud();
  });
  foot.append(reset);
  S.hud.append(top, form, keys, foot);
}

function openHud() {
  hideFiche();
  if (!S.hud) {
    const h = document.createElement("div");
    h.id = "tavern-lens-hud";
    const st = document.createElement("style");
    st.textContent = HUD_STYLE;
    h.append(st);
    for (const ev of ["click", "mousedown", "mouseup", "dblclick", "wheel", "keydown", "keyup", "keypress"])
      h.addEventListener(ev, (e) => { if (e.key !== "Escape") e.stopPropagation(); });
    S.hud = h;
  }
  renderHud();
  const host = document.fullscreenElement || document.body;
  host.appendChild(S.hud);
  const v = video();
  const r = v ? v.getBoundingClientRect() : { top: 20, right: innerWidth - 20 };
  S.hud.style.top = `${Math.max(10, r.top + 10)}px`;
  S.hud.style.left = `${Math.max(10, Math.min(innerWidth - 370, r.right - 370))}px`;
}

function closeHud() {
  if (S.hud) S.hud.remove();
}

function toggleHud() {
  if (S.hud && S.hud.isConnected) closeHud(); else openHud();
}

function toggleEnabled() {
  setSetting("enabled", !S.settings.enabled);
  if (!S.settings.enabled) hideFiche();
  banner(S.settings.enabled ? T().on : T().off);
  setTimeout(() => banner(""), 2000);
  if (S.hud && S.hud.isConnected) renderHud();
}

TavernLensSettings.load(browser.storage.local).then((st) => { S.settings = st; });
renderIndex().then((idx) => { S.renders = idx; }, () => {});
browser.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes.settings) return;
  S.settings = TavernLensSettings.sanitize(changes.settings.newValue);
  S.lastKey = "";
  if (S.hud && S.hud.isConnected && !S.hud.contains(document.activeElement)) renderHud();
});

window.addEventListener("keydown", (e) => {
  if (S.hud && S.hud.contains(e.target) && e.key !== "Escape") e.stopImmediatePropagation();
}, { capture: true });

function onMove(e) {
  if (S.calibrating) return;
  if (S.stop && Math.hypot(S.stop.x - e.clientX, S.stop.y - e.clientY) > MOVE_HIDE_PX) { S.stop = null; hideFiche(); }
  clearTimeout(S.timer);
  const v = video();
  if (!v) return;
  const r = v.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return hideFiche();
  if (!SET().enabled || (S.hud && S.hud.contains(e.target))) return hideFiche();
  if (S.rec) warmPool();
  S.timer = setTimeout(() => {
    S.stop = { x: e.clientX, y: e.clientY };
    recognize(e.clientX, e.clientY).catch((err) => console.warn(TAG, err));
  }, SET().delay);
}

function onNavigate() {
  const id = new URLSearchParams(location.search).get("v");
  if (id !== S.videoId) { S.videoId = id; S.lastKey = ""; S.calibChannel = null; hideFiche(); S.modeShown = null; }
}

function channelName() {
  const a = document.querySelector("ytd-watch-metadata ytd-channel-name a, #owner ytd-channel-name a");
  const raw = (a && a.textContent.trim()) || "chaine-inconnue";
  return raw.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9_-]+/g, "-").slice(0, 40);
}

function download(name, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function reportError() {
  const v = video();
  if (!v || !v.videoWidth) return;
  const c = document.createElement("canvas");
  c.width = v.videoWidth;
  c.height = v.videoHeight;
  c.getContext("2d").drawImage(v, 0, 0);
  const base = `signalement_${channelName()}_${S.videoId || "video"}_${Math.floor(v.currentTime)}s`;
  const info = { version: browser.runtime.getManifest().version, channel: channelName(), ...S.lastReport,
    mesures: S.debug, date: new Date().toISOString() };
  c.toBlob((blob) => {
    if (!blob) return;
    download(`${base}.png`, blob);
    download(`${base}.json`, new Blob([JSON.stringify(info, null, 1)], { type: "application/json" }));
    banner("Signalement enregistré dans les téléchargements (image + détails)");
    setTimeout(() => banner(""), 2500);
  }, "image/png");
}

document.addEventListener("keydown", (e) => {
  if (!e.altKey || !e.shiftKey) return;
  if (e.code === "KeyF") { e.preventDefault(); e.stopPropagation(); reportError(); }
  if (e.code === "KeyD") { e.preventDefault(); e.stopPropagation(); S.debug = !S.debug; console.info(TAG, "mesures", S.debug ? "affichées" : "masquées"); }
  if (e.code === "KeyC") { e.preventDefault(); e.stopPropagation(); startCalibration(); }
  if (e.code === "KeyR") { e.preventDefault(); e.stopPropagation(); resetCalibration(); }
  if (e.code === "KeyO") { e.preventDefault(); e.stopPropagation(); toggleHud(); }
  if (e.code === "KeyH") { e.preventDefault(); e.stopPropagation(); toggleEnabled(); }
}, { capture: true });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && S.calibrating) { S.calibrating = null; banner(""); }
  else if (e.key === "Escape" && S.hud && S.hud.isConnected) { e.stopPropagation(); closeHud(); }
}, { capture: true });
for (const t of ["click", "mousedown", "mouseup"])
  document.addEventListener(t, (e) => { if (S.calibrating) { if (t === "click") onCalibClick(e); else { e.preventDefault(); e.stopImmediatePropagation(); } } }, { capture: true });

document.addEventListener("yt-navigate-finish", onNavigate);
document.addEventListener("mousemove", (e) => { onNavigate(); onMove(e); }, { passive: true, capture: true });
document.addEventListener("fullscreenchange", () => { hideFiche(); S.fiche && ensureFiche(); if (S.hud && S.hud.isConnected) openHud(); });
document.addEventListener("mouseleave", hideFiche);
onNavigate();
console.info(TAG, "survol chargé");
