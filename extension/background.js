"use strict";

const DIRS = { bg: "data", standard: "data_std" };
const banks = {}, pools = {};
let poolStatus = "pas démarré";
const modeOf = (msg) => (msg && msg.mode === "standard" ? "standard" : "bg");

async function loadBank(mode) {
  const dir = DIRS[mode];
  const url = (p) => browser.runtime.getURL(`${dir}/${p}`);
  const [cards, desc, raw] = await Promise.all([
    fetch(url("cards.json")).then((r) => r.json()),
    fetch(url("desc.bin")).then((r) => r.arrayBuffer()),
    fetch(url("raw.bin")).then((r) => r.arrayBuffer()),
  ]);
  let digits = null;
  try {
    const [dj, db] = await Promise.all([fetch(url("digits.json")).then((r) => r.json()), fetch(url("digits.bin")).then((r) => r.arrayBuffer())]);
    digits = { meta: dj, data: db };
  } catch (e) { digits = null; }
  return { meta: cards.meta, cards: cards.cards, desc, raw, digits };
}

let renders = null;
function renderIndex() {
  renders = renders || fetch(browser.runtime.getURL("data/render/index.json")).then((r) => r.json()).catch(() => ({ fetched: null, cards: {} }));
  return renders;
}

function bank(mode) {
  banks[mode] = banks[mode] || loadBank(mode).catch((e) => { banks[mode] = null; throw e; });
  return banks[mode];
}

async function makePool(mode) {
  poolStatus = `chargement de la base (${mode})`;
  const b = await bank(mode);
  const n = b.cards.length, dim = b.meta.dim, per = b.meta.W * b.meta.H * 3;
  const N = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
  const workers = [];
  let seq = 0;
  const call = (w, msg, transfer) => new Promise((resolve, reject) => {
    const id = ++seq;
    w.pending.set(id, { resolve, reject });
    w.worker.postMessage({ ...msg, id }, transfer || []);
  });
  for (let k = 0; k < N; k++) {
    const first = Math.floor(k * n / N), count = Math.floor((k + 1) * n / N) - first;
    poolStatus = `worker ${k + 1}/${N} : création`;
    const worker = new Worker(browser.runtime.getURL("worker.js"));
    const w = { worker, first, count, pending: new Map() };
    worker.onmessage = (e) => { const p = w.pending.get(e.data.id); if (p) { w.pending.delete(e.data.id); p.resolve(e.data); } };
    worker.onerror = (e) => { poolStatus = `erreur worker : ${e.message} (${e.filename}:${e.lineno})`; for (const p of w.pending.values()) p.reject(new Error(e.message)); w.pending.clear(); };
    const desc = b.desc.slice(first * dim * 4, (first + count) * dim * 4), raw = b.raw.slice(first * per, (first + count) * per);
    poolStatus = `worker ${k + 1}/${N} : initialisation`;
    await call(w, { type: "init", meta: b.meta, count, desc, raw }, [desc, raw]);
    workers.push(w);
  }
  poolStatus = `prêt (${mode}, ${N} workers)`;
  const gather = async (type, payload) => {
    const parts = await Promise.all(workers.map((w) => call(w, { type, ...payload })));
    const best = new Float32Array(n);
    parts.forEach((p, k) => best.set(p.best, workers[k].first));
    return best;
  };
  return { size: N, max: (V) => gather("max", { V }), maxHand: (jobs) => gather("maxHand", { jobs }) };
}

function pool(mode) {
  pools[mode] = pools[mode] || makePool(mode).catch((e) => { poolStatus = `échec : ${e && e.message}`; pools[mode] = null; throw e; });
  return pools[mode];
}

browser.runtime.onMessage.addListener((msg) => {
  if (!msg || typeof msg.type !== "string") return undefined;
  const mode = modeOf(msg);
  if (msg.type === "bank") return bank(mode);
  if (msg.type === "thumb" && /^[A-Za-z0-9_]+$/.test(String(msg.id))) {
    return fetch(browser.runtime.getURL(`${DIRS[mode]}/thumbs/${msg.id}.jpg`)).then((r) => r.arrayBuffer());
  }
  if (msg.type === "renderIndex") return renderIndex();
  if (msg.type === "render" && /^[A-Za-z0-9_]+$/.test(String(msg.id)) && (msg.lang === "fr" || msg.lang === "en")) {
    return fetch(browser.runtime.getURL(`data/render/${msg.lang}/${msg.id}${msg.gold ? "_G" : ""}.webp`)).then((r) => (r.ok ? r.arrayBuffer() : null), () => null);
  }
  if (msg.type === "poolStatus") return Promise.resolve(poolStatus);
  if (msg.type === "warm") return pool(mode).then((p) => ({ workers: p.size }));
  if (msg.type === "max" || msg.type === "maxHand") {
    return pool(mode).then((p) => (msg.type === "max" ? p.max(msg.V) : p.maxHand(msg.jobs)));
  }
  return undefined;
});

browser.action.onClicked.addListener(() => browser.runtime.openOptionsPage());
