(function (root) {
  "use strict";

  function rectSubPix(img, pw, ph, cx, cy, out) {
    const { data, width, height } = img;
    const x0 = cx - (pw - 1) / 2, y0 = cy - (ph - 1) / 2;
    const ix0 = Math.floor(x0), iy0 = Math.floor(y0);
    const ax = x0 - ix0, ay = y0 - iy0;
    let o = 0;
    for (let j = 0; j < ph; j++) {
      const ya = Math.min(height - 1, Math.max(0, iy0 + j)), yb = Math.min(height - 1, Math.max(0, iy0 + j + 1));
      for (let i = 0; i < pw; i++) {
        const xa = Math.min(width - 1, Math.max(0, ix0 + i)), xb = Math.min(width - 1, Math.max(0, ix0 + i + 1));
        const p00 = (ya * width + xa) * 4, p01 = (ya * width + xb) * 4, p10 = (yb * width + xa) * 4, p11 = (yb * width + xb) * 4;
        for (let c = 0; c < 3; c++) {
          const ch = 2 - c;
          const v = (1 - ay) * ((1 - ax) * data[p00 + ch] + ax * data[p01 + ch]) + ay * ((1 - ax) * data[p10 + ch] + ax * data[p11 + ch]);
          out[o++] = Math.round(v);
        }
      }
    }
    return out;
  }

  function areaTab(src, dst) {
    const scale = src / dst, tab = [];
    for (let d = 0; d < dst; d++) {
      const f1 = d * scale, f2 = f1 + scale;
      let s1 = Math.ceil(f1), s2 = Math.floor(f2);
      s2 = Math.min(s2, src - 1);
      const cell = Math.min(scale, src - f1);
      if (s1 - f1 > 1e-3) tab.push([d, s1 - 1, (s1 - f1) / cell]);
      for (let s = s1; s < s2; s++) tab.push([d, s, 1 / cell]);
      if (f2 - s2 > 1e-3) tab.push([d, s2, Math.min(Math.min(f2 - s2, 1), cell) / cell]);
    }
    return tab;
  }

  function resizeArea(patch, pw, ph, W, H, tabX, tabY, out) {
    const tmp = new Float32Array(W * ph * 3);
    for (const [d, s, w] of tabX)
      for (let j = 0; j < ph; j++)
        for (let c = 0; c < 3; c++) tmp[(j * W + d) * 3 + c] += w * patch[(j * pw + s) * 3 + c];
    out.fill(0);
    for (const [d, s, w] of tabY)
      for (let i = 0; i < W; i++)
        for (let c = 0; c < 3; c++) out[(d * W + i) * 3 + c] += w * tmp[(s * W + i) * 3 + c];
    for (let k = 0; k < out.length; k++) out[k] = Math.round(out[k]);
    return out;
  }

  function describe(v, W, H) {
    const n = W * H, dim = n * 3 + 2 * (W - 1) * (H - 1);
    const out = new Float32Array(dim);
    const mean = [0, 0, 0];
    for (let k = 0; k < n; k++) for (let c = 0; c < 3; c++) mean[c] += v[k * 3 + c];
    for (let c = 0; c < 3; c++) mean[c] /= n;
    let m = 0;
    for (let k = 0; k < n * 3; k++) { out[k] = v[k] - mean[k % 3]; m += out[k]; }
    m /= n * 3;
    let nc = 0;
    for (let k = 0; k < n * 3; k++) { out[k] -= m; nc += out[k] * out[k]; }
    nc = Math.sqrt(nc) + 1e-6;
    const g = new Float32Array(n);
    for (let k = 0; k < n; k++) g[k] = (v[k * 3] + v[k * 3 + 1] + v[k * 3 + 2]) / 3;
    const e = new Float32Array(2 * (W - 1) * (H - 1));
    let t = 0;
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) e[t++] = g[y * W + x + 1] - g[y * W + x];
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) e[t++] = g[(y + 1) * W + x] - g[y * W + x];
    let me = 0;
    for (let k = 0; k < e.length; k++) me += e[k];
    me /= e.length;
    let ne = 0;
    for (let k = 0; k < e.length; k++) { e[k] -= me; ne += e[k] * e[k]; }
    ne = Math.sqrt(ne) + 1e-6;
    const r2 = Math.SQRT2;
    for (let k = 0; k < n * 3; k++) out[k] /= nc * r2;
    for (let k = 0; k < e.length; k++) out[n * 3 + k] = e[k] / (ne * r2);
    return out;
  }

  function rotSubPix(img, pw, ph, rx, ry, dx, dy, deg, out) {
    const { data, width, height } = img;
    const a = deg * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    let o = 0;
    for (let j = 0; j < ph; j++) {
      const v = dy + j - (ph - 1) / 2;
      for (let i = 0; i < pw; i++) {
        const u = dx + i - (pw - 1) / 2;
        const sx = rx + ca * u - sa * v, sy = ry + sa * u + ca * v;
        const ix = Math.floor(sx), iy = Math.floor(sy), ax = sx - ix, ay = sy - iy;
        const xa = Math.min(width - 1, Math.max(0, ix)), xb = Math.min(width - 1, Math.max(0, ix + 1));
        const ya = Math.min(height - 1, Math.max(0, iy)), yb = Math.min(height - 1, Math.max(0, iy + 1));
        const p00 = (ya * width + xa) * 4, p01 = (ya * width + xb) * 4, p10 = (yb * width + xa) * 4, p11 = (yb * width + xb) * 4;
        for (let c = 0; c < 3; c++) {
          const ch = 2 - c;
          out[o++] = Math.round((1 - ay) * ((1 - ax) * data[p00 + ch] + ax * data[p01 + ch]) + ay * ((1 - ax) * data[p10 + ch] + ax * data[p11 + ch]));
        }
      }
    }
    return out;
  }

  class Recognizer {
    constructor(meta, cards, desc) {
      this.meta = meta;
      this.cards = cards;
      this.D = desc;
      this.dim = meta.dim;
      this.n = cards.length;
    }

    descriptors(img, x, y, boxW, o = {}) {
      const M = this.meta, k = boxW / M.REF_BOX_W;
      const pw = Math.max(4, Math.round(boxW)), ph = Math.max(4, Math.round(boxW * M.ART_H / M.ART_W));
      const st = Math.max(1, Math.round((o.step || M.STEP) * k));
      const ux = Math.max(1, Math.round((o.jx || M.JITTER) * k)), uy = Math.max(1, Math.round((o.jy || M.JITTER) * k));
      const tabX = areaTab(pw, M.W), tabY = areaTab(ph, M.H);
      const patch = new Float32Array(pw * ph * 3), small = new Float32Array(M.W * M.H * 3);
      const V = [];
      for (let dx = -ux; dx <= ux; dx += st)
        for (let dy = -uy; dy <= uy; dy += st) {
          rectSubPix(img, pw, ph, x + dx, y + dy, patch);
          V.push(describe(resizeArea(patch, pw, ph, M.W, M.H, tabX, tabY, small), M.W, M.H));
        }
      return V;
    }

    maxScores(V, D = this.D, n = this.n) {
      const dim = this.dim, P = V.length, best = new Float32Array(n);
      for (let c = 0; c < n; c++) {
        const off = c * dim;
        let b = -1;
        for (let p = 0; p < P; p += 4) {
          const v0 = V[p], v1 = V[Math.min(p + 1, P - 1)], v2 = V[Math.min(p + 2, P - 1)], v3 = V[Math.min(p + 3, P - 1)];
          let s0 = 0, s1 = 0, s2 = 0, s3 = 0;
          for (let d = 0; d < dim; d++) {
            const w = D[off + d];
            s0 += w * v0[d]; s1 += w * v1[d]; s2 += w * v2[d]; s3 += w * v3[d];
          }
          if (s0 > b) b = s0;
          if (s1 > b) b = s1;
          if (s2 > b) b = s2;
          if (s3 > b) b = s3;
        }
        best[c] = b;
      }
      return best;
    }

    scores(img, x, y, boxW, o = {}) {
      return this.maxScores(this.descriptors(img, x, y, boxW, o));
    }

    scoresAt(img, x, y, boxW) {
      const M = this.meta;
      const pw = Math.max(4, Math.round(boxW)), ph = Math.max(4, Math.round(boxW * M.ART_H / M.ART_W));
      const patch = new Float32Array(pw * ph * 3), small = new Float32Array(M.W * M.H * 3);
      rectSubPix(img, pw, ph, x, y, patch);
      const v = describe(resizeArea(patch, pw, ph, M.W, M.H, areaTab(pw, M.W), areaTab(ph, M.H), small), M.W, M.H);
      const D = this.D, dim = this.dim, s = new Float32Array(this.n);
      for (let c = 0; c < this.n; c++) { let t = 0; const off = c * dim; for (let d = 0; d < dim; d++) t += D[off + d] * v[d]; s[c] = t; }
      return s;
    }

    variantsOf(i) {
      const out = [];
      for (let c = 0; c < this.n; c++) if (this.artSim(i, c) >= this.meta.VARIANT_SIM) out.push(c);
      return out;
    }

    decideHand(img, x, y, boxes, angles, jx, step, subset, opt) {
      const M = this.meta, D = this.D, dim = this.dim;
      const best = new Map(subset.map((i) => [i, -1]));
      const small = new Float32Array(M.W * M.H * 3);
      for (const b of boxes) {
        const pw = Math.max(4, Math.round(b)), ph = Math.max(4, Math.round(b * M.ART_H / M.ART_W));
        const tabX = areaTab(pw, M.W), tabY = areaTab(ph, M.H), patch = new Float32Array(pw * ph * 3);
        const BW = pw + 2 * jx, BH = ph + 2 * jx, big = new Float32Array(BW * BH * 3);
        for (const a of angles) {
          rotSubPix(img, BW, BH, x, y, 0, 0, a, big);
          for (let dx = -jx; dx <= jx; dx += step)
            for (let dy = -jx; dy <= jx; dy += step) {
              for (let r = 0; r < ph; r++) {
                const src = ((r + jx + dy) * BW + jx + dx) * 3;
                patch.set(big.subarray(src, src + pw * 3), r * pw * 3);
              }
              const v = describe(resizeArea(patch, pw, ph, M.W, M.H, tabX, tabY, small), M.W, M.H);
              for (const i of subset) {
                let t = 0; const off = i * dim;
                for (let d = 0; d < dim; d++) t += D[off + d] * v[d];
                if (t > best.get(i)) best.set(i, t);
              }
            }
        }
      }
      const order = [...best.keys()].sort((p, q) => best.get(q) - best.get(p));
      const top = order[0], s = best.get(top);
      let other = -1;
      for (const i of order) if (this.artSim(i, top) < M.VARIANT_SIM) { other = best.get(i); break; }
      const info = { score: s, margin: s - other, candidates: subset.length };
      if (subset.length < opt.minCandidates || s < opt.minScore || s - other < opt.minMargin) return { cards: [], info };
      const names = new Set(), cards = [];
      for (const i of order) {
        if (this.artSim(i, top) < M.VARIANT_SIM || best.get(i) < s - M.VARIANT_GAP) continue;
        if (!names.has(this.cards[i].name)) { names.add(this.cards[i].name); cards.push(this.cards[i]); }
      }
      return cards.length > M.MAX_SHOWN ? { cards: [], info } : { cards, info };
    }

    artSim(a, b) {
      const D = this.D, dim = this.dim;
      let s = 0;
      for (let d = 0; d < dim; d++) s += D[a * dim + d] * D[b * dim + d];
      return s;
    }

    decide(img, x, y, boxW, zone, o = {}) {
      return this.decideScores(this.scores(img, x, y, boxW, o), zone);
    }

    decideScores(s, zone) {
      const M = this.meta;
      const order = Array.from(s.keys()).sort((a, b) => s[b] - s[a]);
      const topI = order[0], top = s[topI];
      const variant = (i) => this.artSim(i, topI) >= M.VARIANT_SIM;
      let other = -1;
      for (const i of order) if (!variant(i)) { other = s[i]; break; }
      const info = { score: top, margin: top - other };
      if (top < M.MIN_SCORE || top - other < M.MIN_MARGIN) return { cards: [], info };
      const group = order.slice(0, 30).filter((i) => variant(i) && s[i] >= top - M.VARIANT_GAP);
      group.sort((a, b) => (Math.round(s[b] / 0.01) - Math.round(s[a] / 0.01)) || (this.cards[b].pool - this.cards[a].pool));
      let cands = [], names = new Set();
      for (const i of group) if (!names.has(this.cards[i].name)) { names.add(this.cards[i].name); cands.push(this.cards[i]); }
      if (zone === "plateau") { const m = cands.filter((c) => c.type === "serviteur"); if (m.length) cands = m; }
      if (cands.length > M.MAX_SHOWN) return { cards: [], info };
      return { cards: cands, info };
    }
  }

  const api = { Recognizer, describe, rectSubPix, rotSubPix, areaTab, resizeArea };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TavernLensRecog = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
