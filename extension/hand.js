(function (root) {
  "use strict";
  const R = typeof module !== "undefined" && module.exports ? require("./recog.js") : root.TavernLensRecog;

  const HAND = {
    y0: 880,
    pivot: [922, 1790], radius: 840, arcTol: 22, coinRadius: 843, coinTol: 8,
    offset: [48, 37], box: 50, edgeInset: 8, cardWidth: 125,
    angles: [-24, -20, -16, -12, -8, -4, 0, 4, 8, 12, 16, 20, 24], jitter: [-4, 0, 4],
    minScore: 0.40, minMargin: 0.10,
    shape: 5, tmplMin: 0.44,
    minGap: 52,
    tiltK: 1.55, tiltC: 5, tiltMin: 4, tiltAround: [-8, -4, 0, 4, 8],
    coinMinScore: 0.25, coinMinMargin: 0.03,
    coinId: "BG28_810", oneStarGold: 0.045, tier1Max: 0.30, regularGap: 1.35,
  };

  const TMPL_W = 36, TMPL_H = 40;
  const TMPL_B64 = "WWJHU1xCUllCTFM9S087S007Tk89TlA+TU88TlE9T1I+UVQ/SEs3S045TVE7TlM8WF5GVl9EWmhIWGZFWWZFWGNEWmFGV1tCVFU+UlI8VldAWVtDXV9HYGJJY2VMZWhOY2dLY2hMYmdLYWhLVV5ESVE4SE44R0s3TEw7UE9AV1RHW1dKWVRIW1VJX1lNY15RYl5RYl1RZ2NWZWJUa2lZb3FdYmtRXWhMVmBEXWVLY2VQXV1KX1pLY11OXVdIXFZHXllIX1xJYV5KZGJOY2FMZmVPZ2dSX19KUl5CS1Q7SE44SUs4TUs8U05BXVZLYVlPZFxSaV9Xal9XbWJacmdffXJrenBpdW1kbWddbGxcZGlVXmNOVltGYmNRZGBRamNWdWtgfHBnfnJogHNqe25lc2dcdWpddWtecmlacGhacGlbY15OS1k8UFpATVQ9TU48T00+U01BWVJIYFZPXlROX1JPYFNQZVhVaFtYcmRieGpod2pndGhlc2tkdnJnbGlcYV9SX1tPY1xSb2VcgXJsiHdyhnRwhHJtjHp0kYB5iXhwgHBmeGlfbWBVZ1tQW1FFSlo8Tlo/SlI7RUY0SEY4R0A3Rj42SD45PjMwPS4vRDQ2RzU7Sjg+Sjg+Szk+UkFEWktMX1NSZVpYYFVSYldUX1JQXE1MbFtbfWtrgGxsg25uhnFwgWxrjHh0lYJ8koB4jn11g3NqdWZcal5SRFc4RlQ3R1A4PD4sOzosPjcvOzItNigoMSAkNB0oOh8tOxotOBYsORYtNhMqMxAmNBMnNBQnNRcnQCExRSc2Ryk3TC47VjhEWj5IZUdRblJZcVdcblRXeGFhjXd1nYmDlYJ7i3pyfW5ld2xgRVo7RVU5O0YvNzopNDMmOjIsOzAuPywyQSg0TStBTCQ/USJDWCVKXipQVyNJWCNJVyJHXCRLYSlQXiRKVx9EYCZLZS1PXSZGYy1LXylGWylCXTFFXzdGYkNLd11giHJwlYF9kYB5fG1leG5hSF5AQVM3NkMsMTUlMjEmPjYwSDo6UTlDVTVHXjBNaTJWby9bcitcdStfeC1igTJqiDVxkjh6lzl8kDFzkjd0kTl0jDhvhzVok0JzeSxZbyZQbCtOYCZFVSg9YTxKa1BUknt6kH13fGxjcmhbSmNEQlY6NEIrMDQmNzYtRj45V0ZHVTpFWzZLaTNVejljgTVmhTRogS1kiDJshixpjCxwlS12lyh1myh1ozB6pzV+njF1njZ1rEqElDdsjTJmhjFidydXYyRHYzFLYD5IiG1wi3Zyd2ZebWNWTGhHQlg8M0IrMTUnQD40SkA8UkBCVThDYzpPcThZfjpjhDdngjNkiTdojDhqgyhhkCxvkiNvnyV2oCRzpSt3py52ozNynzRurER7oztznDVulTFrjS1mdCdUcDJVZz5Oimpxh3BtdGJbZFlNTmtIQVc6MT4qMDMmRkI6RTs4V0VIUTI9YTdMazJRdjRYfDRdhTxigzheiz1ngChciShklSVtniRyoCRxoCdvoSttnzNroTtto0BwnzpqnjdqlC1ljSpjfClaejdecENWiWdvhm5semhiZFhNS2lGO1A1LTkmNDUpR0M6UURCSzg7UDA+WjBHZS5MdjlZg0BhhENgklFsikZkhjZegyhbjCJjkh9nkyBnkCJhkyxhmztln0homUJjmj1hmztjlDFkiylfeiVXeDRbdURajmt1j3V2emdiXE9FS2pFOEwxKDIgNjYrSkY9VUdGSzY6SSc3XjVLaDZPdD1XgUddlVxuoGZ2l1pujkNhiTNejShiiB9fkipnki9mlDdjoUxspFdtm09km0thl0Fgiy5aiy5ceCZTcS9TeElei2pzkHd4dGJcWk1EUW9KPlE1KjMgNDMoTklAUUJBRTA2RyY4WDFHaDpScj5Vh1BfoWp0n2hunGNqjkxefjVSeidQeyVUiDFeizNdjzxam0xgtW14r2tzn1lmkkRbhTNUhC9WbyNLbzFSe09hjm52jHR0cV9aUEM6UG1GOkwxJy8dOTguVE5HTT0+QSozRyY6VzBGajtTdUBUilNclmBkpXJwo29rnGBpfz1TbydHbyNJfzFVjT1dkUVamFBdqWdqs3JzqGRrjUVWgTVQeCpObSdLajJPdU5diGtxjHZ1dWRfTkI6Um1INkQsIykaQD01VE1HRzc5Qyo0TCk+WTFKYTFLcD1Qf0xThlZamGplmmhgjFVYdTlHfztVcy1MdyxMijxajERXl1FdomNlrm5vo15jk0xbhzpYeixQaiVIbTVQe1VjhWhuhXFuc2JdUEM9VnBKNEEqJSkcQj83UEhERDI2Qyg2Ui1FVyxIWytIajZOfUtXjV1kj2Nfj2RacUFDZi45iEdej0pkbiZAdjBFi0hVhkhPnGJhqGxsmFdciERRhzxadixOZiNGajVOeldigWVrh3RxcmFcTEA6V3BLMj4pJyoeQ0E4UEdERzU5Rio3Uy1EWCxHZjZQfUxejVtiglVTlG5ioX5ygVlUdEBBj1Fhl1ZpgD5SdjlHf0hNh01SkVlZp2xvllVbejdGdSlKeS9RZiRGZjFKe1lkhGluind0alpWSj44VG1JLzwoKi0gSUU9U0lGSjY7Siw7WzJLZDJRcDxYj1lwjVdlhVNZjGBcpX1ylW5miFRTllpnllZlllZmkFlhlWRkhlFRkVpYnF5jn11oejVLfS5Qdy1PYB9AYTBHe1pkhGpthXJwYlJORjk1UGlGKjckKy4hTEhAUkZFSTQ7Sys8YDNRYy1RcDVZdjpZeD5VhExeeERMglJTgk9UcThDiEtekE5gjUxai1FchU5WhUdQklBZm1BhmU9jeSxLeihQcylNXyBAZTZLfl1ngGhqgnBuXE1JPzIvT2dFJzIhLDAkUEtGUEVESzU9Syk8YjFSYypSZypRbzFTfkBdjlFrdjxPcjpHczpJcjhIej5TiUpdg0JTai0+dTVGiEBVk0ddlEJfm0lnhDJYgCpYdSdSXR0/ZDhMf19ofGVmfGpoVkhFQDQyTWRCJS4eMDMmUUtGUERERzA6Tiw/Xy1OZSpSbC1UdzVZi0hqllNye0BYg0peh01fcTdHg0hZjlRlejxNazA/eDdEkEhcnlFrl0BijjddgSdYhipedSZUXiBDZjxQeltkdF9gdWViVkhFST46SmFAJTAfNDcrT0lDUERDRCw1SSc4WShIbDNZeTphgD9hhUJhkVBqd0BSeklWbz5IbThDjVRgmWdyd0ROazc7fENLklBfmU1lmEFkhy5YgidZfiRYcCFQXiJFaUBTd1picV1ealtYUERBS0E+RVo6JjIfPD8yUEtDTkFAQiw0RyY4WitLZy5UcC9aejVdfzlfiERkgEhdilZlgExWgUdTjFJbn2tylGNnhVNThE5TjE1XlkxhlkZnjThggCpYfipZah5MXSREZ0BScVdeb1xdZVdVSDw6TENBRFg6LTklQ0U5UEtDUUJCRS43WDRLYS9VYidScS9dezZgh0Bph0FkgUNcjE5lkVNojUlgk1BknFtpm19nnWRpiU1Zh0NXl0llnEhqmT5qgyhaeyVYaB1KWSRBZkBRblVcaldZYFJQRjs6SUBAQFM2Mj4pQ0M3UEtCUkJDUDlBWzVNZDNaZCpWdDJjfTdlgjpphj5ofjlbgDtdeTFVfzNZl0xtlk5ml1BhiUZZgDtVkEVimERpmUBoljlphytgfihbbiRRXClGYTxNa1JYcF1fYFNRSD49U0tMQlM4QEs1QkI1VE9FSDk5UTtCXzpSbTtiaS9cfTttgjxrgztrgzpnh0BpfzhhgDdbiThjkkNrjUBilEpmjEdiikBgmUhrpEt1mj5tjC9jhClffSpbayRPXy9JYj9PZExTbVtcXE5MU0lIXFVXRVM5QUo0RkU3UUxBSjw6SDQ4WjhKbz9ibzdfejppdzRifDVldS1bhDxqgzlphDZjizhohDFdijxilElsj0loiTxekz9mmUBslDhqii1ihClffSxdaCZPWi1FY0NRZlBVZ1ZXXU9OVEpKWVFTRVQ5PkcxSEc4U01BUkU/QS8wUjZAakJbcT9gbDJdeTlpezRpcileeC5gey5jgDFihDFmfytdgDFdjUJqfjVZhjdekz1nkDZnjzNlhy1ggSpdeS1bYidLVy5DY0ZQZ1JWZFRUX1FQVkxNVU5SOkovPUQxTE09UktAU0lBUUFASTQ4VzhHbUVdbDpdbzVgby1heTBofy9peCNjdR1efB5kfiFifyZheidceCZXiDJkjzZpkDVqhixgfylbgDBfbypUUyE9WzdGZEtRaFRWY1RTXlFQUklLS0ZKL0MkP0cyRUk3UEw/V09FWk5JUUI/TTc8VzlFa0RcazlcbS5cdy9niDZ3hit1hyV0hyJziCNwhyZugiVogSZkjDFujDJsiDFoeytddSxYcjBWXCVEUig9Xj9LZk9TZlNTaFpYWk9NS0NERkNHOFEsN0MqPUQwRUU2T0tAWE9HXVFLWklJV0FFVzlFVzBHYC5QcTNhfzVxgSpyhyZ3iSN3hyBzhSFvhiZuhytuiTBugSxlfC1hbSdUZChMWCZBUiw9WDxFYktQXUtLZ1hVZVlXTENCPjo8T1FWR2c5PVIuM0IlNTwoREM2UUtBW1FKY1ZSa1pYWURGVDhBVi9FaDRYfTtvgjJzhyx3hyd2hiV0gyVvgyptfClmei5jcCtZZClOVyRCVixBVzRCW0BJXUZLW0lKWkxJXlNPTERCPTg4Q0VHXmZtVHxGS2s8P1YwL0AjMjclPT0wU0xEXVNNZFdTcGBebVlaUzlAVDFCZTlVdj5mgT5xgTdwgDNvdilkdSxjbCtbYShOWihGUipAUzNBW0BJWUNHV0VGVkdFVEdFTkI/RTw6NjIxPDw+U1tfaniBVIFGVn5HT24+PFQvLDghMDUjOzcuVU1GYVZSalxZc2NgbFlaXERKVDZEWzNKZDVUaTVZazVbXytPWClIVSxGTis+VDZEVj5FVUBDWEZGWUpJSz48TEA+QDc0Ni8sMC0sOz08TlRXZHJ4cYSOUIBBU4FEW4NKT3FBOE8rJDMaMDQlNzYrT0ZBZltWbF9bcGBeblxdXkpMVDxCSjE5Riw2Riw3SS46SzI8UTpCVUFGWEZJV0ZHU0NDU0ZETUI/OC8sMikmMCooODQ0QUNEVFpcYW1zbn+HcIWRT4BAVoZHXotNVX9HRWM3LEIgIywZKi4hNzMtRT45XFFOaFtYalxaa1taX01NWEZHV0VHVENFUD5AV0ZHU0NEVUZGVUdGVEdGQzc1Oi8tMCYkLyclNS4sQD08UVJRXGJkZG91aXqCa3+KaoGOUIJCVohIY5NTUn5DSGs6N1MrMEAnIikaKSchNzMuQzo3UUZDYFRRZFdTY1VTaFlWaFlWY1VRXU5MVEZDUkVCTkI/SDw6QTUzLiMhLiQiMionPTc1UUxLWVlZY2dpZW5zZnN6Z3iCaX2Ja4GOVYlJWY5NZ5hZU39ESGw6PFkvOksvMj0pJygfJSIdLSYkNy4sST48VkpHXlJOZFZTXlFOWUxHV0pGTkE+RDg0OCwqMSclMCUjLyYjPzc0TUhGXVlYaWdmZWdnZWtuZnF2Z3V9Z3mDaXyIan6LVYlKXJFRZJVXVH9GR2s7QV42P1E1Pkk2OToxLy0nLCQjKyMjLyYmNy4sST88T0JASj48SD05QjYyOCwoLiMgKB4cLiYjQDc1Rj88WFJPY2BdZWNiaWppZGpsZG1xZnR7ZXZ/aXyGa32JZ3uG";
  let TMPL_N = null;
  function tmplNorm() {
    if (TMPL_N) return TMPL_N;
    const bin = typeof atob === "function" ? atob(TMPL_B64) : Buffer.from(TMPL_B64, "base64").toString("binary");
    const v = new Float32Array(bin.length);
    for (let i = 0; i < bin.length; i++) v[i] = bin.charCodeAt(i);
    return (TMPL_N = centerNorm(v));
  }
  function centerNorm(v) {
    let m = 0;
    for (let i = 0; i < v.length; i++) m += v[i];
    m /= v.length;
    let n = 0;
    for (let i = 0; i < v.length; i++) { v[i] -= m; n += v[i] * v[i]; }
    n = Math.sqrt(n) || 1;
    for (let i = 0; i < v.length; i++) v[i] /= n;
    return v;
  }

  function hsv(r, g, b) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d > 0) {
      if (mx === r) h = 60 * (g - b) / d; else if (mx === g) h = 120 + 60 * (b - r) / d; else h = 240 + 60 * (r - g) / d;
      if (h < 0) h += 360;
    }
    return [h / 2, mx ? 255 * d / mx : 0, mx];
  }

  function goldFrac(img, ox, oy, bx, by, s) {
    const r = Math.round(13 * s), W = img.width, H = img.height, d = img.data;
    let n = 0, g = 0;
    for (let y = Math.round(by - oy) - r; y < Math.round(by - oy) + r; y++) for (let x = Math.round(bx - ox) - r; x < Math.round(bx - ox) + r; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const i = (y * W + x) * 4, R0 = d[i], G0 = d[i + 1], B0 = d[i + 2];
      const v = Math.max(R0, G0, B0), mn = Math.min(R0, G0, B0), sat = v ? (v - mn) * 255 / v : 0;
      let h = 0;
      if (v > mn) {
        if (v === R0) h = 60 * (G0 - B0) / (v - mn); else if (v === G0) h = 120 + 60 * (B0 - R0) / (v - mn); else h = 240 + 60 * (R0 - G0) / (v - mn);
        if (h < 0) h += 360;
      }
      h /= 2; n++;
      if ((h <= 45 || h >= 176) && sat >= 25 && v >= 150) g++;
    }
    return n ? g / n : 1;
  }

  function badges(img, ox, oy, s) {
    const { data, width: W, height: H } = img;
    const mag = new Uint8Array(W * H), gold = new Uint8Array(W * H);
    for (let i = 0, p = 0; i < W * H; i++, p += 4) {
      const [h, sa, v] = hsv(data[p], data[p + 1], data[p + 2]);
      if (h >= 140 && h <= 172 && sa >= 110 && v >= 60) mag[i] = 1;
      if ((h <= 45 || h >= 176) && sa >= 25 && v >= 150) gold[i] = 1;
    }
    const dil = new Uint8Array(W * H), clo = new Uint8Array(W * H);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      let m = 0;
      for (let dy = -1; dy <= 1 && !m; dy++) for (let dx = -1; dx <= 1; dx++) if (mag[(y + dy) * W + x + dx]) { m = 1; break; }
      dil[y * W + x] = m;
    }
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      let m = 1;
      for (let dy = -1; dy <= 1 && m; dy++) for (let dx = -1; dx <= 1; dx++) if (!dil[(y + dy) * W + x + dx]) { m = 0; break; }
      clo[y * W + x] = m;
    }
    const lab = new Int32Array(W * H), out = [], stack = [];
    let next = 1;
    for (let i = 0; i < W * H; i++) {
      if (!clo[i] || lab[i]) continue;
      let n = 0, sx = 0, sy = 0, x0 = W, x1 = 0, y0 = H, y1 = 0;
      lab[i] = next; stack.push(i);
      while (stack.length) {
        const j = stack.pop(), x = j % W, y = (j - x) / W;
        n++; sx += x; sy += y;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          const k = yy * W + xx;
          if (clo[k] && !lab[k]) { lab[k] = next; stack.push(k); }
        }
      }
      next++;
      const area = n / (s * s), bw = (x1 - x0 + 1) / s, bh = (y1 - y0 + 1) / s;
      if (area < 150 || area > 1300 || bw < 12 || bw > 48 || bh < 14 || bh > 50) continue;
      let g = 0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g += gold[y * W + x];
      if (g < 6 * s * s) continue;
      const bx = ox + sx / n, by = oy + sy / n;
      const d = Math.hypot(bx / s - HAND.pivot[0], by / s - HAND.pivot[1]);
      if (Math.abs(d - HAND.radius) > HAND.arcTol) continue;
      out.push({ x: bx, y: by, kind: "badge" });
    }
    if (HAND.shape) for (const b of shapeBadges(img, ox, oy, s, mag, gold, out)) out.push(b);
    for (const c of coins(img, ox, oy, s)) if (out.every((b) => Math.abs(c.x - b.x) > 15 * s)) out.push(c);
    out.sort((a, b) => a.x - b.x);
    const kept = [];
    for (const b of out) if (!kept.length || b.x - kept[kept.length - 1].x >= HAND.minGap * s) kept.push(b);
    return kept;
  }

  function morph(src, W, H, r, isMax) {
    const tmp = new Uint8Array(W * H), out = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let m = isMax ? 0 : 1;
      for (let k = Math.max(0, x - r); k <= Math.min(W - 1, x + r); k++) { const v = src[y * W + k]; if (isMax ? v : !v) { m = isMax ? 1 : 0; break; } }
      tmp[y * W + x] = m;
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let m = isMax ? 0 : 1;
      for (let k = Math.max(0, y - r); k <= Math.min(H - 1, y + r); k++) { const v = tmp[k * W + x]; if (isMax ? v : !v) { m = isMax ? 1 : 0; break; } }
      out[y * W + x] = m;
    }
    return out;
  }

  function shapeBadges(img, ox, oy, s, mag, gold, have) {
    const { width: W, height: H } = img;
    const near = morph(mag, W, H, 2, true), m2 = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) m2[i] = mag[i] || (gold[i] && near[i]) ? 1 : 0;
    const r = Math.floor(HAND.shape / 2), clo = morph(morph(m2, W, H, r, true), W, H, r, false);
    const lab = new Int32Array(W * H), out = [], stack = [];
    let next = 1;
    for (let i = 0; i < W * H; i++) {
      if (!clo[i] || lab[i]) continue;
      let n = 0, sx = 0, sy = 0, x0 = W, x1 = 0, y0 = H, y1 = 0;
      lab[i] = next; stack.push(i);
      while (stack.length) {
        const j = stack.pop(), x = j % W, y = (j - x) / W;
        n++; sx += x; sy += y;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          const k = yy * W + xx;
          if (clo[k] && !lab[k]) { lab[k] = next; stack.push(k); }
        }
      }
      next++;
      const area = n / (s * s), bw = (x1 - x0 + 1) / s, bh = (y1 - y0 + 1) / s;
      if (area < 150 || area > 1300 || bw < 12 || bw > 48 || bh < 14 || bh > 50) continue;
      let g = 0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g += gold[y * W + x];
      if (g < 6 * s * s) continue;
      const bx = ox + sx / n, by = oy + sy / n;
      const d = Math.hypot(bx / s - HAND.pivot[0], by / s - HAND.pivot[1]);
      if (Math.abs(d - HAND.radius) > HAND.arcTol) continue;
      if (!have.every((q) => Math.hypot(bx - q.x, by - q.y) > 15 * s)) continue;
      const t = templateScore(img, ox, oy, bx, by, s);
      if (t.score >= HAND.tmplMin) out.push({ x: bx + t.dx * s, y: by + t.dy * s, kind: "forme", tmpl: t.score });
    }
    return out;
  }

  function templateScore(img, ox, oy, x, y, s) {
    const { data, width: W, height: H } = img, T = tmplNorm();
    const a = Math.atan2(x / s - HAND.pivot[0], HAND.pivot[1] - y / s), c = Math.cos(a), sn = Math.sin(a);
    const p = new Float32Array(TMPL_W * TMPL_H * 3);
    let best = { score: -1, dx: 0, dy: 0 };
    for (let dx = -4; dx <= 4; dx += 2) for (let dy = -4; dy <= 4; dy += 2) {
      const cx = x + dx * s - ox, cy = y + dy * s - oy;
      for (let v = 0, k = 0; v < TMPL_H; v++) for (let u = 0; u < TMPL_W; u++) {
        const du = (u - TMPL_W / 2) * s, dv = (v - TMPL_H / 2) * s;
        let sx = cx + c * du - sn * dv, sy = cy + sn * du + c * dv;
        sx = Math.min(W - 1, Math.max(0, sx)); sy = Math.min(H - 1, Math.max(0, sy));
        const x0 = Math.floor(sx), y0 = Math.floor(sy), x1 = Math.min(W - 1, x0 + 1), y1 = Math.min(H - 1, y0 + 1);
        const fx = sx - x0, fy = sy - y0;
        for (let ch = 0; ch < 3; ch++) {
          const a00 = data[(y0 * W + x0) * 4 + ch], a01 = data[(y0 * W + x1) * 4 + ch];
          const a10 = data[(y1 * W + x0) * 4 + ch], a11 = data[(y1 * W + x1) * 4 + ch];
          p[k++] = (a00 * (1 - fx) + a01 * fx) * (1 - fy) + (a10 * (1 - fx) + a11 * fx) * fy;
        }
      }
      const q = centerNorm(p.slice());
      let sc = 0;
      for (let i = 0; i < q.length; i++) sc += q[i] * T[i];
      if (sc > best.score) best = { score: sc, dx, dy };
    }
    return best;
  }

  function coins(img, ox, oy, s) {
    const { data, width: W, height: H } = img;
    const white = new Uint8Array(W * H), gold = new Uint8Array(W * H);
    for (let i = 0, p = 0; i < W * H; i++, p += 4) {
      const [h, sa, v] = hsv(data[p], data[p + 1], data[p + 2]);
      if (sa <= 45 && v >= 225) white[i] = 1;
      if (h >= 8 && h <= 32 && sa >= 90 && v >= 130) gold[i] = 1;
    }
    const lab = new Int32Array(W * H), out = [], stack = [];
    let next = 1;
    for (let i = 0; i < W * H; i++) {
      if (!white[i] || lab[i]) continue;
      let n = 0, sx = 0, sy = 0, x0 = W, x1 = 0, y0 = H, y1 = 0;
      lab[i] = next; stack.push(i);
      while (stack.length) {
        const j = stack.pop(), x = j % W, y = (j - x) / W;
        n++; sx += x; sy += y;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          const k = yy * W + xx;
          if (white[k] && !lab[k]) { lab[k] = next; stack.push(k); }
        }
      }
      next++;
      const w = (x1 - x0 + 1) / s, h = (y1 - y0 + 1) / s;
      if (w < 10 || w > 26 || h < 10 || h > 28 || w / h < 0.6 || w / h > 1.5 || n / (s * s) / (w * h) < 0.5) continue;
      const cx = sx / n, cy = sy / n, r = Math.max(w, h) * s / 2;
      let ring = 0, g = 0;
      for (let y = Math.floor(cy - r - 6 * s); y <= cy + r + 6 * s; y++) for (let x = Math.floor(cx - r - 6 * s); x <= cx + r + 6 * s; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const d = Math.hypot(x - cx, y - cy);
        if (d >= r + s && d <= r + 5 * s) { ring++; g += gold[y * W + x]; }
      }
      if (!ring || g / ring < 0.35) continue;
      const bx = ox + cx, by = oy + cy;
      const d = Math.hypot(bx / s - HAND.pivot[0], by / s - HAND.pivot[1]);
      if (Math.abs(d - HAND.coinRadius) > HAND.coinTol) continue;
      out.push({ x: bx, y: by, kind: "pièce" });
    }
    return out;
  }

  function maskedDesc(v, W, H, nc) {
    const n = H * nc, out = new Float32Array(n * 3 + 2 * (nc - 1) * (H - 1));
    const mean = [0, 0, 0];
    for (let y = 0; y < H; y++) for (let x = 0; x < nc; x++) for (let c = 0; c < 3; c++) mean[c] += v[(y * W + x) * 3 + c];
    for (let c = 0; c < 3; c++) mean[c] /= n;
    let k = 0, m = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < nc; x++) for (let c = 0; c < 3; c++) { out[k] = v[(y * W + x) * 3 + c] - mean[c]; m += out[k++]; }
    m /= n * 3;
    let nc2 = 0;
    for (let i = 0; i < n * 3; i++) { out[i] -= m; nc2 += out[i] * out[i]; }
    nc2 = Math.sqrt(nc2) + 1e-6;
    const g = (x, y) => (v[(y * W + x) * 3] + v[(y * W + x) * 3 + 1] + v[(y * W + x) * 3 + 2]) / 3;
    const e = [];
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < nc - 1; x++) e.push(g(x + 1, y) - g(x, y));
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < nc - 1; x++) e.push(g(x, y + 1) - g(x, y));
    let me = 0;
    for (const t of e) me += t;
    me /= e.length;
    let ne = 0;
    for (const t of e) ne += (t - me) * (t - me);
    ne = Math.sqrt(ne) + 1e-6;
    for (let i = 0; i < n * 3; i++) out[i] /= nc2 * Math.SQRT2;
    for (let i = 0; i < e.length; i++) out[n * 3 + i] = (e[i] - me) / (ne * Math.SQRT2);
    return out;
  }

  class Hand {
    constructor(rec, raw) {
      this.rec = rec;
      this.raw = raw;
      this.cache = new Map();
    }

    bankMasked(nc) {
      let D = this.cache.get(nc);
      if (D) return D;
      const M = this.rec.meta, per = M.W * M.H * 3, n = this.rec.n;
      const first = maskedDesc(this.raw.subarray(0, per), M.W, M.H, nc), dim = first.length;
      D = new Float32Array(n * dim);
      for (let i = 0; i < n; i++) D.set(maskedDesc(this.raw.subarray(i * per, (i + 1) * per), M.W, M.H, nc), i * dim);
      D.dim = dim;
      this.cache.set(nc, D);
      return D;
    }

    prepare(img, ox, oy, x, y, s) {
      const M = this.rec.meta;
      let bs = badges(img, ox, oy, s);
      let left = bs.filter((b) => b.x <= x - 5 * s);
      if (!left.length && bs.length >= 2) {
        const P = [HAND.pivot[0] * s, HAND.pivot[1] * s], ang = (b) => Math.atan2(b.x - P[0], P[1] - b.y);
        const steps = [];
        for (let i = 1; i < bs.length; i++) { const d = ang(bs[i]) - ang(bs[i - 1]); if (d > 0) steps.push(d); }
        steps.sort((p, q) => p - q);
        const step = steps.length ? steps[steps.length >> 1] : 0;
        const fx = Math.atan2(x - P[0], P[1] - 940 * s);
        let f = ang(bs[0]);
        for (let k = 0; k < 2 && step > 0 && fx < f - 0.2 * step; k++) {
          f -= step;
          bs = [{ x: P[0] + HAND.radius * s * Math.sin(f), y: P[1] - HAND.radius * s * Math.cos(f), kind: "virtuel" }, ...bs];
        }
        left = bs.filter((b) => b.x <= x - 5 * s);
      }
      if (!left.length) return { jobs: [], info: { reason: "pas de badge", score: 0, margin: 0, badges: bs.length } };
      const b = left[left.length - 1];
      const nxt = bs.find((q) => q.x > b.x + 10 * s);
      if (x - b.x > HAND.cardWidth * s || y < b.y - 20 * s)
        return { jobs: [], info: { reason: "hors des cartes", score: 0, margin: 0, badges: bs.length } };
      const box = HAND.box * s, pw = Math.max(4, Math.round(box)), ph = Math.max(4, Math.round(box * M.ART_H / M.ART_W));
      const tabX = R.areaTab(pw, M.W), tabY = R.areaTab(ph, M.H);
      const patch = new Float32Array(pw * ph * 3), small = new Float32Array(M.W * M.H * 3);
      const jobs = [];
      let angles = HAND.angles;
      if (bs.length >= HAND.tiltMin) {
        const phi = Math.atan2(b.x / s - HAND.pivot[0], HAND.pivot[1] - b.y / s) * 180 / Math.PI;
        const pred = HAND.tiltK * phi + HAND.tiltC;
        angles = HAND.tiltAround.map((d) => pred + d);
      }
      for (const a of angles) {
        const th = a * Math.PI / 180, ca = Math.cos(th), sa = Math.sin(th);
        const cx = b.x + (ca * HAND.offset[0] - sa * HAND.offset[1]) * s, cy = b.y + (sa * HAND.offset[0] + ca * HAND.offset[1]) * s;
        let nc = M.W;
        if (nxt) {
          const uEdge = (nxt.x - b.x) * ca + (nxt.y - b.y) * sa - HAND.edgeInset * s;
          nc = Math.max(0, Math.min(M.W, Math.floor((uEdge - (HAND.offset[0] * s - box / 2)) / box * M.W)));
        }
        if (nc < 5) continue;
        const V = [];
        for (const dx of HAND.jitter) for (const dy of HAND.jitter) {
          R.rotSubPix(img, pw, ph, cx + dx * s - ox, cy + dy * s - oy, 0, 0, a, patch);
          V.push(maskedDesc(R.resizeArea(patch, pw, ph, M.W, M.H, tabX, tabY, small), M.W, M.H, nc));
        }
        jobs.push({ nc, V });
      }
      if (!jobs.length) return { jobs, info: { reason: "carte trop recouverte", score: 0, margin: 0, badges: bs.length } };
      const gaps = [];
      for (let i = 1; i < bs.length; i++) gaps.push(bs[i].x - bs[i - 1].x);
      const med = gaps.length ? [...gaps].sort((p, q) => p - q)[gaps.length >> 1] : 0;
      const k = bs.indexOf(b);
      const regular = !gaps.length || [k - 1, k].every((j) => j < 0 || j >= gaps.length || gaps[j] <= HAND.regularGap * med);
      const oneStar = b.kind !== "pièce" && b.kind !== "virtuel" && goldFrac(img, ox, oy, b.x, b.y, s) < HAND.oneStarGold;
      return { jobs, info: { badges: bs.length, badge: b, oneStar, regular } };
    }

    maxScores(jobs, first = 0, count = this.rec.n) {
      const best = new Float32Array(count).fill(-1);
      for (const { nc, V } of jobs) {
        const D = this.bankMasked(nc), dim = D.dim;
        for (let c = 0; c < count; c++) {
          const off = (first + c) * dim;
          let bb = best[c];
          for (let p = 0; p < V.length; p += 3) {
            const v0 = V[p], v1 = V[Math.min(p + 1, V.length - 1)], v2 = V[Math.min(p + 2, V.length - 1)];
            let s0 = 0, s1 = 0, s2 = 0;
            for (let d = 0; d < dim; d++) { const w = D[off + d]; s0 += w * v0[d]; s1 += w * v1[d]; s2 += w * v2[d]; }
            if (s0 > bb) bb = s0; if (s1 > bb) bb = s1; if (s2 > bb) bb = s2;
          }
          best[c] = bb;
        }
      }
      return best;
    }

    finish(best, info) {
      const M = this.rec.meta, rec = this.rec;
      const coin = info.badge && info.badge.kind === "pièce";
      const allowed = coin ? (i) => rec.cards[i].cost === 0 : () => true;
      const minScore = coin ? HAND.coinMinScore : HAND.minScore, minMargin = coin ? HAND.coinMinMargin : HAND.minMargin;
      const order = Array.from(best.keys()).filter(allowed).sort((p, q) => best[q] - best[p]);
      if (!order.length) return { cards: [], info: { ...info, score: 0, margin: 0 } };
      const top = order[0];
      let other = -1;
      for (const i of order) if (rec.artSim(i, top) < M.VARIANT_SIM) { other = best[i]; break; }
      const out = { ...info, score: best[top], margin: best[top] - other, coin };
      let cards = [];
      if (best[top] >= minScore && best[top] - other >= minMargin) {
        const names = new Set();
        for (const i of order.slice(0, 30)) {
          if (rec.artSim(i, top) < M.VARIANT_SIM || best[i] < best[top] - M.VARIANT_GAP) continue;
          if (!names.has(rec.cards[i].name)) { names.add(rec.cards[i].name); cards.push(rec.cards[i]); }
        }
        cards.sort((p, q) => q.pool - p.pool);
        if (cards.length > M.MAX_SHOWN) cards = [];
      }
      const strict = !coin && info.oneStar && info.regular;
      if (cards.length && strict && cards.every((c) => c.tier !== 1)) { cards = []; out.reason = "niveau incohérent avec le badge"; }
      if (!cards.length && strict) {
        if (this.tier1 === undefined) {
          this.coinIdx = rec.cards.findIndex((c) => c.id === HAND.coinId);
          this.tier1 = rec.cards.map((c, i) => i).filter((i) => rec.cards[i].tier === 1 && i !== this.coinIdx);
        }
        let t1 = -1;
        for (const i of this.tier1) if (best[i] > t1) t1 = best[i];
        if (this.coinIdx >= 0 && t1 < HAND.tier1Max) return { cards: [rec.cards[this.coinIdx]], info: { ...out, reason: "pièce par élimination", tier1: t1 } };
      }
      return { cards, info: out };
    }

    decide(img, ox, oy, x, y, s) {
      const { jobs, info } = this.prepare(img, ox, oy, x, y, s);
      if (!jobs.length) return { cards: [], info };
      return this.finish(this.maxScores(jobs), info);
    }
  }

  const api = { Hand, HAND, badges, coins, maskedDesc };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TavernLensHand = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
