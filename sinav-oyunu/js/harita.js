// Harita sorguları: yükseklik, zemin türü, rota izdüşümü ve sabit engeller. three.js'ten bağımsızdır.
import { ekYerler, EK_BOY } from './yerler.js';
import { yamala, icinde } from './yama.js';
import { yuzeyler } from './kaldirim.js';
const b64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
export const coz = { i16: s => new Int16Array(b64(s)), u16: s => new Uint16Array(b64(s)), u32: s => new Uint32Array(b64(s)) };
export const BORDUR = 0.13;
const GOVDE = { 5: .07, 6: .16, 7: .16, 8: .12, 9: .12, 10: .06 };      // ağaç türüne göre gövde yarıçapı

export class Yol {                       // yay uzunluğuna göre örneklenmiş çizgi
  constructor(duz) {
    const n = duz.length / 2; this.n = n; this.x = new Float64Array(n); this.y = new Float64Array(n); this.d = new Float64Array(n);
    for (let i = 0; i < n; i++) { this.x[i] = duz[2 * i]; this.y[i] = duz[2 * i + 1]; if (i) this.d[i] = this.d[i - 1] + Math.hypot(this.x[i] - this.x[i - 1], this.y[i] - this.y[i - 1]); }
    this.L = this.d[n - 1]; this.adim = this.L / (n - 1);
  }
  ara(s) { let i = Math.min(this.n - 2, Math.max(0, Math.floor(s / this.adim))); while (i > 0 && this.d[i] > s) i--; while (i < this.n - 2 && this.d[i + 1] < s) i++; return i; }
  nokta(s, o = 0) {                      // s: ilerleme, o: sağa kayma
    const i = this.ara(s), l = this.d[i + 1] - this.d[i] || 1, t = (s - this.d[i]) / l;
    const a = this.yon(i), b = this.yon(i + 1), w = Math.min(1, Math.max(0, t));
    let f = b - a; if (f > Math.PI) f -= 2 * Math.PI; if (f < -Math.PI) f += 2 * Math.PI;
    const th = a + f * w, x = this.x[i] + (this.x[i + 1] - this.x[i]) * t, y = this.y[i] + (this.y[i + 1] - this.y[i]) * t;
    return { x: x + Math.sin(th) * o, y: y - Math.cos(th) * o, th };
  }
  yon(i) { const a = Math.max(0, i - 1), b = Math.min(this.n - 1, i + 1); return Math.atan2(this.y[b] - this.y[a], this.x[b] - this.x[a]); }
  izdusum(x, y, s0, geri = 40, ileri = 60) {
    let i0 = 0, i1 = this.n - 2; if (s0 != null) { i0 = this.ara(Math.max(0, s0 - geri)); i1 = this.ara(Math.min(this.L, s0 + ileri)); }
    let en = 1e18, S = 0, O = 0;
    for (let i = i0; i <= i1; i++) {
      const dx = this.x[i + 1] - this.x[i], dy = this.y[i + 1] - this.y[i], l2 = dx * dx + dy * dy || 1;
      const t = Math.min(1, Math.max(0, ((x - this.x[i]) * dx + (y - this.y[i]) * dy) / l2)), px = x - this.x[i] - dx * t, py = y - this.y[i] - dy * t, d = px * px + py * py;
      if (d < en) { en = d; const l = Math.sqrt(l2); S = this.d[i] + l * t; O = (px * dy - py * dx) / l; }
    }
    return { s: S, o: O, uzak: Math.sqrt(en) };
  }
}

export class Harita {
  constructor(W) {
    this.W = W; const g = this.g = W.grid; this.H = coz.i16(g.h); this.rota = new Yol(W.route);
    this.parca = new Map();
    for (const c of W.chunks) {
      const k = {}; for (const t of 'asgr') if (c[t]) k[t] = { v: coz.i16(c[t].v), i: c[t].w ? coz.u32(c[t].i) : coz.u16(c[t].i) };
      k.c = c.c; this.parca.set(Math.floor(c.c[0] / W.chunk) + ',' + Math.floor(c.c[1] / W.chunk), k);
      if (k.a) k.hucre = this.#hucrele(k.a);
    }
    yamala(this); yuzeyler(this);        // fotoğraflardan ve kayıtlardan gelen sokak ayrıntıları
    for (const [x, y, th] of W.stops) for (const a of W.trees) { const c = Math.cos(th), s = Math.sin(th), u = (a[0] - x) * c + (a[1] - y) * s, v = (a[1] - y) * c - (a[0] - x) * s; if (Math.abs(u) < 1.8 && Math.abs(v) < 3.4) { const k = (v < 0 ? -4.4 : 4.4) - v; a[0] -= s * k; a[1] += c * k; } }      // durağın içine düşen ağaç yana kayar
    this.kova = new Map(); this.#engeller(); this.#kolKur(); this.ek = ekYerler(this); for (const [t, x, y, th] of this.ek) if (EK_BOY[t]) this.kutu(x, y, th, ...EK_BOY[t], 'engel');
  }
  #hucrele(l) {                          // asfalt üçgenlerini 10 m'lik hücrelere ayır
    const H = Array.from({ length: 256 }, () => []), { v, i } = l;
    for (let k = 0; k < i.length; k += 3) {
      const cx = (v[2 * i[k]] + v[2 * i[k + 1]] + v[2 * i[k + 2]]) / 300 + 80, cy = (v[2 * i[k] + 1] + v[2 * i[k + 1] + 1] + v[2 * i[k + 2] + 1]) / 300 + 80;
      H[Math.min(15, Math.max(0, cx / 10 | 0)) + 16 * Math.min(15, Math.max(0, cy / 10 | 0))].push(k);
    }
    return H;
  }
  h(x, y) {
    const { x: gx, y: gy, s, nx, ny } = this.g, H = this.H; let u = (x - gx) / s, v = (y - gy) / s;
    u = Math.min(nx - 1.001, Math.max(0, u)); v = Math.min(ny - 1.001, Math.max(0, v));
    const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * nx + i;
    return ((H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + nx] * (1 - a) + H[k + nx + 1] * a) * b) / 100;
  }
  asfalt(x, y) {
    for (const { p, k } of this.W.yama?.ada || []) if (x > k[0] && x < k[2] && y > k[1] && y < k[3] && icinde(p, x, y)) return false;      // sonradan eklenen ada
    const C = this.W.chunk, p = this.parca.get(Math.floor(x / C) + ',' + Math.floor(y / C)); if (!p || !p.a) return false;
    const lx = (x - p.c[0]) * 100, ly = (y - p.c[1]) * 100, { v, i } = p.a;
    for (const k of p.hucre[Math.min(15, Math.max(0, (lx / 100 + 80) / 10 | 0)) + 16 * Math.min(15, Math.max(0, (ly / 100 + 80) / 10 | 0))]) {
      const a = 2 * i[k], b = 2 * i[k + 1], c = 2 * i[k + 2];
      if ((v[b] - v[a]) * (ly - v[a + 1]) - (v[b + 1] - v[a + 1]) * (lx - v[a]) >= -30 && (v[c] - v[b]) * (ly - v[b + 1]) - (v[c + 1] - v[b + 1]) * (lx - v[b]) >= -30 && (v[a] - v[c]) * (ly - v[c + 1]) - (v[a + 1] - v[c + 1]) * (lx - v[c]) >= -30) return true;
    }
    return false;
  }
  zemin(x, y) { return this.h(x, y) + (this.asfalt(x, y) ? 0 : BORDUR); }
  // dingilleri on ve ar metrede olan aracın yola oturuşu: [yükseklik, boyuna eğim, yana eğim]
  egim(x, y, th, on, ar) { const c = Math.cos(th), s = Math.sin(th), h0 = this.h(x + c * ar, y + s * ar), p = Math.atan2(this.h(x + c * on, y + s * on) - h0, on - ar); return [h0 - ar * Math.tan(p), p, Math.atan2(this.h(x - s * .8, y + c * .8) - this.h(x + s * .8, y - c * .8), 1.6)]; }
  // orta şeridin ortası (güzergâh çizgisine göre sağa artı) ve şerit eni. Çizgiler, örnek sürüş ve trafik aynı yeri kullanır
  orta(s) { const q = this.W.serit.o, u = Math.min(q.length - 1.001, Math.max(0, s / 2)), i = u | 0; return (q[i] + (q[i + 1] - q[i]) * (u - i)) / 100; }
  seritEni(s) { const { dar: [a, b, e], en } = this.W.serit; return s > a && s < b ? e : en; }
  // yol çalışması: güzergâhın s metresinde sürülen şeridin yana kayması (eksi: sola, karşı yola). Kesim dışında 0
  kayma(s, k = 'o') { const g = this.W.gecis, u = s - g.s0, n = g.o.length - 1; if (u <= 0 || u >= n) return 0; const i = u | 0; return g[k][i] + (g[k][i + 1] - g[k][i]) * (u - i); }
  // ---- engeller
  ekle(e, x0, y0, x1, y1) {
    for (let i = Math.floor(x0 / 20); i <= Math.floor(x1 / 20); i++) for (let j = Math.floor(y0 / 20); j <= Math.floor(y1 / 20); j++) { const k = i * 4096 + j; (this.kova.get(k) || this.kova.set(k, []).get(k)).push(e); }
  }
  daire(x, y, r, tur, no) { this.ekle({ t: 0, x, y, r, tur, no }, x - r, y - r, x + r, y + r); }
  dogru(ax, ay, bx, by, tur) { this.ekle({ t: 1, ax, ay, bx, by, tur }, Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)); }
  kutu(x, y, th, a, b, tur) { const r = Math.hypot(a, b); const e = { t: 2, x, y, th, a, b, tur }; this.ekle(e, x - r, y - r, x + r, y + r); return e; }
  #engeller() {
    const W = this.W;
    W.posts.forEach((p, i) => this.daire(p[0], p[1], .05, 'duba', i)); W.cones.forEach((p, i) => this.daire(p[0], p[1], .16, 'koni', i));
    for (const p of W.lamps) this.daire(p[0], p[1], .11, 'direk'); for (const p of W.trees) this.daire(p[0], p[1], GOVDE[p[2]] ?? .14, 'ağaç'); for (const [x, y, r] of W.engel || []) this.daire(x, y, r, 'direk');
    for (const p of W.signs) this.daire(p[0], p[1], .05, 'levha'); for (const p of W.people) this.daire(p[0], p[1], .28, 'yaya');
    for (const [x, y, th] of W.yastik || []) this.kutu(x - Math.cos(th) * .85, y - Math.sin(th) * .85, th, 1.5, .5, 'bariyer'); for (const d of W.decks) for (const [x, y] of d.c || []) this.daire(x, y, .62, 'kolon');
    for (const [p, , k] of W.walls) for (let i = 1; i < p.length; i++) this.dogru(p[i - 1][0], p[i - 1][1], p[i][0], p[i][1], k === 4 ? 'bariyer' : 'duvar');
    for (const b of W.bld) if (b.d < 90) { const p = b.p, n = p.length; for (let i = 0; i < n; i += 2) this.dogru(p[i], p[i + 1], p[(i + 2) % n], p[(i + 3) % n], 'bina'); }
    for (const [tur, x, y, th, r] of W.santiye.esya) if (tur === 'yigin') this.daire(x, y, r * .85, 'engel'); else { const [a, b] = { bariyer: [.6, .24], tablo: [.1, .8], kazici: [2.2, 1.25] }[tur]; this.kutu(x, y, th, a, b, tur === 'bariyer' ? tur : 'engel'); }
    for (const { p, t, o = 5.5, sol = -5.6, yan, egri } of W.signals) for (const [e, i, r] of yan ? yan.map(([e]) => [e, -.8, .08]) : egri === 'sol' ? [[o, -.8, .08], [sol, -.76, .12]] : [[o, -.76, .12], [sol, -.8, .08]]) this.daire(p[0] + t[1] * e + t[0] * i, p[1] - t[0] * e + t[1] * i, r, 'direk');
    for (const [x, y, th] of W.stops) this.kutu(x - Math.cos(th) * .1, y - Math.sin(th) * .1, th, .58, 2.02, 'durak'); for (const [x, y, th, l, w] of W.baraka) this.kutu(x, y, th, l / 2, w / 2, 'bina');
    for (const i of [-1, 1]) for (const j of [-1, 1]) { this.daire(W.tent[0] + i * 1.92, W.tent[1] + j * 1.92, .05, 'direk'); for (const [x, y, k = 1] of W.pylons) this.daire(x + i * 3.2 * k, y + j * 3.2 * k, .4 * k, 'direk'); } this.kutu(W.tent[0] + .3, W.tent[1] + .1, 0, .85, .42, 'engel');
    for (const [t, ...e] of W.yama.engel) if (t === 'd') this.daire(...e); else if (t === 'c') this.dogru(...e); else this.kutu(...e);
    for (const p of W.parked) { const [a, b] = BOYUT[p[3]]; this.kutu(p[0], p[1], p[2], a, b, 'park hâlindeki araç'); }
  }
  // üstünde sürülebilen köprü (Taşocağı ayrımında sağdan yükselen kol): yüksekliği ve korkulukları ayrı bir kat olarak tutulur
  #kolKur() {
    const d = this.W.decks.find(q => q.n); if (!d) return; const { p, z } = d, n = p.length - 1, w = d.w / 2 + .9, X = p.map(q => q[0]), Y = p.map(q => q[1]), x0 = Math.min(...X) - w, x1 = Math.max(...X) + w, y0 = Math.min(...Y) - w, y1 = Math.max(...Y) + w, K = [];
    const yer = (x, y) => {
      if (x < x0 || x > x1 || y < y0 || y > y1) return null; let en = w, r = null;
      for (let i = 1; i <= n; i++) { const [ax, ay] = p[i - 1], dx = p[i][0] - ax, dy = p[i][1] - ay, t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy); if (t < (i === 1 ? 0 : -.3) || t > (i === n ? 1 : 1.3)) continue; const k = Math.min(1, Math.max(0, t)), D = Math.hypot(x - ax - dx * k, y - ay - dy * k); if (D < en) { en = D; r = z[i - 1] + (z[i] - z[i - 1]) * k + .03; } } return r;
    };
    for (const s of [1, -1]) { const q = p.map((c, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [c[0] + dy / l * s * (w - .28), c[1] - dx / l * s * (w - .28)]; }); for (let i = 2; i <= n; i++) K.push({ t: 1, ax: q[i - 1][0], ay: q[i - 1][1], bx: q[i][0], by: q[i][1], tur: 'bariyer' }); }
    const h = (x, y) => yer(x, y) ?? this.h(x, y); this.kol = { yer, h, zemin: (x, y) => yer(x, y) ?? this.zemin(x, y), yakin: (x, y, r = 4) => K.filter(e => Math.hypot((e.ax + e.bx) / 2 - x, (e.ay + e.by) / 2 - y) < r + 4) };
  }
  yakin(x, y, r = 4) {
    const S = new Set(); for (let i = Math.floor((x - r) / 20); i <= Math.floor((x + r) / 20); i++) for (let j = Math.floor((y - r) / 20); j <= Math.floor((y + r) / 20); j++) for (const e of this.kova.get(i * 4096 + j) || []) S.add(e);
    return S;
  }
}
// yarım uzunluk, yarım genişlik: 0 Clio, 1 sedan, 2 kombi/van, 3 kamyon, 4 minibüs, 5 taksi, 6 otobüs
export const BOYUT = [[2.03, .87], [2.28, .89], [2.2, .91], [3.9, 1.15], [3.0, 1.02], [2.28, .89], [5.4, 1.25]];
