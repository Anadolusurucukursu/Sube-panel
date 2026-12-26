// Dökme beton kaldırım: her üçgen en yakın bordüre bağlanır, köşelerine bordür boyunca (u) ve bordürden içeri (v) uzaklık yazılır; derzleri dunya.js bununla çizer.
// Ağacın kaldırımdan çıktığı yerler (ağaç dibi) de buradan bulunur. three.js'ten bağımsızdır.
const C = 8;                            // kovanın kenarı (m)
export class Derz {
  constructor(W) {
    this.W = W; this.K = new Map(); this.B = W.curbs.map((b, q) => {
      const p = b.p, n = p.length / 2, L = new Float32Array(n), kap = Math.hypot(p[0] - p[2 * n - 2], p[1] - p[2 * n - 1]) < .05;
      for (let i = 1; i < n; i++) {
        const x0 = p[2 * i - 2], y0 = p[2 * i - 1], x1 = p[2 * i], y1 = p[2 * i + 1]; L[i] = L[i - 1] + Math.hypot(x1 - x0, y1 - y0);
        for (let X = Math.floor(Math.min(x0, x1) / C); X <= Math.floor(Math.max(x0, x1) / C); X++) for (let Y = Math.floor(Math.min(y0, y1) / C); Y <= Math.floor(Math.max(y0, y1) / C); Y++) { const k = X + ',' + Y; (this.K.get(k) || this.K.set(k, []).get(k)).push(q, i); }
      }
      return { p, n, L, kap, u0: q % 61 * 50.4 };      // u0: her bordür kendi beton renklerini alsın
    });
  }
  // en yakın bordür parçası: [uzaklık, bordür no, parça] (R kova uzağa kadar)
  yak(x, y, R = 2) {
    let e = null; const X = Math.floor(x / C), Y = Math.floor(y / C);
    for (let r = 0; r <= R; r++) {
      for (let a = X - r; a <= X + r; a++) for (let b = Y - r; b <= Y + r; b++) { if (Math.max(Math.abs(a - X), Math.abs(b - Y)) !== r) continue; const l = this.K.get(a + ',' + b); if (l) for (let k = 0; k < l.length; k += 2) { const d = this.#uz(this.B[l[k]], l[k + 1], x, y)[0]; if (!e || d < e[0]) e = [d, l[k], l[k + 1]]; } }
      if (e && e[0] < r * C) break;
    }
    return e;
  }
  #uz(b, i, x, y, uc) {                  // i. parçaya uzaklık ve parça içindeki oran; uc: açık uçta çizgi uzatılır
    const p = b.p, x0 = p[2 * i - 2], y0 = p[2 * i - 1], dx = p[2 * i] - x0, dy = p[2 * i + 1] - y0, l = dx * dx + dy * dy || 1e-9; let t = ((x - x0) * dx + (y - y0) * dy) / l; const k = Math.min(1, Math.max(0, t)); if (!uc || b.kap || (i > 1 && t < 0) || (i < b.n - 1 && t > 1)) t = k; return [Math.hypot(x - x0 - dx * t, y - y0 - dy * t), t];
  }
  // parçanın (c) kaldırım üçgenleri: köşeleri bordüre göre çoğaltılmış hâli, dz: [u, v] (bordürü olmayan yerde 0: derz çizilmez)
  bol(c) {
    const { v, i } = c.s, [cx, cy] = c.c, n = v.length / 2, V = [], Z = [], I = new Uint32Array(i.length), M = new Map();
    for (let k = 0; k < i.length; k += 3) {
      const a = 2 * i[k], b = 2 * i[k + 1], e = 2 * i[k + 2], y = this.yak(cx + (v[a] + v[b] + v[e]) / 300, cy + (v[a + 1] + v[b + 1] + v[e + 1]) / 300), q = y && y[0] < 11 ? y[1] : -1;
      for (let o = 0; o < 3; o++) { const j = i[k + o], w = (q + 1) * n + j; let m = M.get(w); if (m === undefined) { M.set(w, m = V.length / 2); V.push(v[2 * j], v[2 * j + 1]); if (q < 0) Z.push(0, 0); else { const [u, d] = this.yer(q, y[2], cx + v[2 * j] / 100, cy + v[2 * j + 1] / 100); Z.push(u, Math.max(.01, d)); } } I[k + o] = m; }
    }
    return { v: Int16Array.from(V), i: I, dz: Float32Array.from(Z) };
  }
  // (x, y)'nin q bordüründeki yeri: i parçasının 14 m çevresinde aranır
  yer(q, i, x, y) {
    const b = this.B[q]; let e = 1e9, u = 0; for (const yon of [1, -1]) for (let k = i; k > 0 && k < b.n && Math.abs(b.L[k] - b.L[i]) < 14; k += yon) { const [d, t] = this.#uz(b, k, x, y, 1); if (d < e) { e = d; u = b.L[k - 1] + (b.L[k] - b.L[k - 1]) * t; } } return [b.u0 + u, e];
  }
}
// kaldırımdan çıkan ağaçlar: kaldırım üçgenlerinin üstündeki gövdeler (x, y, ağaç)
export function agacDibi(H) {
  const A = new Map(), Q = 4, S = new Set(); for (const a of H.W.trees) if (a[2] !== 4) { const k = Math.floor(a[0] / Q) + ',' + Math.floor(a[1] / Q); (A.get(k) || A.set(k, []).get(k)).push(a); }
  for (const c of H.parca.values()) for (const t of 'sk') { const l = c[t]; if (!l) continue; const { v, i } = l, [cx, cy] = c.c;
    for (let k = 0; k < i.length; k += 3) {
      const a = 2 * i[k], b = 2 * i[k + 1], e = 2 * i[k + 2], ax = cx + v[a] / 100, ay = cy + v[a + 1] / 100, bx = cx + v[b] / 100, by = cy + v[b + 1] / 100, ex = cx + v[e] / 100, ey = cy + v[e + 1] / 100;
      for (let X = Math.floor(Math.min(ax, bx, ex) / Q); X <= Math.floor(Math.max(ax, bx, ex) / Q); X++) for (let Y = Math.floor(Math.min(ay, by, ey) / Q); Y <= Math.floor(Math.max(ay, by, ey) / Q); Y++) { const L = A.get(X + ',' + Y); if (L) for (const g of L) { if (S.has(g)) continue; const [x, y] = g, p = (bx - ax) * (y - ay) - (by - ay) * (x - ax), q = (ex - bx) * (y - by) - (ey - by) * (x - bx), r = (ax - ex) * (y - ey) - (ay - ey) * (x - ex); if ((p >= 0 && q >= 0 && r >= 0) || (p <= 0 && q <= 0 && r <= 0)) S.add(g); } }
    } }
  return [...S];
}
// W.yama.yuzey: bölgeye düşen zemin üçgenleri başka türe geçer. { p: çokgen, tur, kim }: tur s beton kaldırım, k taş döşeme, g çim, r kuru toprak, b sararmış otlu kahverengi toprak; kim: hangi türlerden
export function yuzeyler(H) {
  const L = H.W.yama.yuzey.map(q => { const x = q.p.map(a => a[0]), y = q.p.map(a => a[1]); return { ...q, k: [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)] }; }), y2 = H.W.chunk / 2 + 1; if (!L.length) return;
  const ic = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, ay] = p[j], [bx, by] = p[i]; if ((by > y) !== (ay > y) && x < (ax - bx) * (y - by) / (ay - by) + bx) c = !c; } return c; };
  for (const c of H.parca.values()) {
    const [cx, cy] = c.c, B = L.filter(q => q.k[0] < cx + y2 && q.k[2] > cx - y2 && q.k[1] < cy + y2 && q.k[3] > cy - y2), ek = {}; if (!B.length) continue;
    for (const t of 'skgrb') { const l = c[t]; if (!l) continue; const { v, i } = l, kal = []; for (let k = 0; k < i.length; k += 3) { const a = 2 * i[k], b = 2 * i[k + 1], e = 2 * i[k + 2], x = cx + (v[a] + v[b] + v[e]) / 300, y = cy + (v[a + 1] + v[b + 1] + v[e + 1]) / 300; let h = t; for (const q of B) if (q.kim.includes(t) && x > q.k[0] && x < q.k[2] && y > q.k[1] && y < q.k[3] && ic(q.p, x, y)) h = q.tur; if (h === t) kal.push(i[k], i[k + 1], i[k + 2]); else (ek[h] ||= []).push(v[a], v[a + 1], v[b], v[b + 1], v[e], v[e + 1]); } if (kal.length < i.length) l.i = Uint32Array.from(kal); }
    for (const h in ek) { const l = c[h] || { v: new Int16Array(0), i: new Uint32Array(0) }, n = l.v.length, m = l.i.length, e = ek[h], v = new Int16Array(n + e.length), i = new Uint32Array(m + e.length / 2); v.set(l.v); v.set(e, n); i.set(l.i); for (let k = 0; k < e.length / 2; k++) i[m + k] = n / 2 + k; c[h] = { v, i }; }
    for (const t of 'skgrb') if (c[t] && !c[t].i.length) delete c[t];
  }
}
