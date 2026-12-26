// Karşıdan karşıya geçen yayalar. Kaldırımda bekler, sürücü rahatça durabilecek uzaklıktayken yola iner; yol verilmezse durur, aracın önünde kalırsa hızlanır.
// Işıklı geçitte araçlara kırmızı yanınca geçer. Trafik, örnek sürücü ve sınav aynı bilgiyi kullanır. three.js'ten bağımsızdır.
import { Yol } from './harita.js';
const kis = (v, a, b) => v < a ? a : v > b ? b : v, acf = a => Math.atan2(Math.sin(a), Math.cos(a)), ON = 2.03, EN = .87, ARA = .25;
export const YARI = 1.7;                 // çizgili alanın yarı boyu (yol boyunca)
// s: geçidin ortası (güzergâh metresi); isik: trafik ışığının numarası; yol: sağ kaldırımdan sol kaldırıma yürünen çizgi [ileri, sağa]; bol: refüj aralığında durulan yer (sağa); boya: karşı yola da kırmızı zemin
export const GECIT = [
  { s: 1103.8, isik: 0, boya: 'k', yol: [[-17, 7.3], [-1.2, 7.3], [0, 6.8], [0, -14.7], [-1.2, -16.1], [-10, -16.1]] },
  { s: 2290, isik: 2, yol: [[-28, 5.7], [-1, 5.7], [0, 5.2], [.6, -3.6], [3.4, -5.5], [34, -5.6]] },
  { s: 3795.4, isik: 3, bol: -5.3, boya: 'kz', yol: [[-28, 5.4], [-1, 5.4], [0, 5.1], [0, -15.6], [-1, -16.4], [-34, -16.4]] },
  { s: 4036, boya: 'z', yol: [[34, 5.8], [1, 5.8], [0, 5.4], [0, -5.9], [2.4, -8.4], [8, -18.5], [9.4, -19.4], [32, -15.2]] },
  { s: 4657, boya: 'z', yol: [[-24, 5.8], [-1, 5.8], [0, 5.3], [0, -5], [-.6, -8.4], [-3.2, -18.2], [-4.6, -19], [-36, -20]] },
  { s: 4753, boya: 'z', yol: [[34, 5.8], [1, 5.8], [0, 5.4], [0, -6.2], [2.4, -8.2], [6.4, -20], [5.6, -21], [2, -23.2]] },
  { s: 5459, yol: [[-34, 5.6], [-1, 5.6], [0, 5.2], [0, -5.6], [-1.4, -6.1], [-40, -5.5]] },
  { s: 5663, boya: 'z', yol: [[-34, 5], [-1, 5], [0, 4.8], [0, -14.6], [1, -16.2], [36, -16.2]] },
  { s: 5903, boya: 'z', yol: [[34, 5.7], [1, 5.7], [0, 4.8], [0, -15], [1, -15.9], [30, -15.6]] }];

const uzaklik = (e, x, y) => {              // engelin kenarına uzaklık
  if (e.t === 0) return Math.hypot(e.x - x, e.y - y) - e.r;
  if (e.t === 1) { const dx = e.bx - e.ax, dy = e.by - e.ay, t = kis(((x - e.ax) * dx + (y - e.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - e.ax - dx * t, y - e.ay - dy * t); }
  const c = Math.cos(e.th), s = Math.sin(e.th), dx = x - e.x, dy = y - e.y, u = Math.abs(dx * c + dy * s) - e.a, v = Math.abs(dx * s - dy * c) - e.b; return u < 0 && v < 0 ? Math.max(u, v) : Math.hypot(Math.max(0, u), Math.max(0, v));
};
export class Yayalar {
  constructor(H, T, tohum = 5) {
    let u = (tohum * 48271 + 11) % 2147483647; this.r = () => { u = (u * 48271) % 2147483647; return u / 2147483647; }; for (let i = 0; i < 5; i++) this.r();
    this.H = H; this.liste = []; this.no = 0; this.ilk = true; for (const y of T.yollar) y.gecit = []; this.gecit = GECIT.map((g, i) => this.#kur(g, i, T));
    // her sınavda ışıksız geçitlerin üç ya da dördünde yaya olur, hangileri olduğu değişir
    const L = this.gecit.filter(g => g.isik == null); for (let i = L.length; i > 1; i--) { const j = this.r() * i | 0; [L[i - 1], L[j]] = [L[j], L[i - 1]]; } const n = 3 + (this.r() < .5); L.forEach((g, i) => { g.kisi = i < n; }); for (const g of this.gecit) if (g.isik != null) g.kisi = true;
  }
  // yalnız bu geçitlerde (güzergâh metresi) mutlaka yaya olsun
  sec(L) { for (const g of this.gecit) if (g.isik == null) g.kisi = L.includes(g.s); }

  #kur(t, no, T) {
    const H = this.H, R = H.rota, g = { no, s: t.s, isik: t.isik, boya: t.boya, n: 0, hazir: true, kisi: false, X: [], Y: [], O: [], kesim: [] }, V = [];
    t.yol.forEach((p, i) => { const a = t.yol[i - 1], c = t.yol[i + 1]; if (!a || !c) { V.push(p); return; } for (const q of [a, c]) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(.45, l / 3) / l; V.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } });     // köşeler hafif yuvarlanır
    const ham = []; for (let i = 1; i < V.length; i++) { const [a, b] = [V[i - 1], V[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .1)); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const s = a[0] + (b[0] - a[0]) * k / n, o = a[1] + (b[1] - a[1]) * k / n, p = R.nokta(t.s + s, o); ham.push([p.x, p.y, o]); } }
    let d = 0, son = 0; g.X.push(ham[0][0]); g.Y.push(ham[0][1]); g.O.push(ham[0][2]); for (let i = 1; i < ham.length; i++) { const [a, b] = [ham[i - 1], ham[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); while (son + ARA <= d + l) { son += ARA; const k = (son - d) / l; g.X.push(a[0] + (b[0] - a[0]) * k); g.Y.push(a[1] + (b[1] - a[1]) * k); g.O.push(a[2] + (b[2] - a[2]) * k); } d += l; }
    g.L = (g.X.length - 1) * ARA; const n = g.X.length; this.#dolas(g);
    // yol üstünde kalan bölümler: her birine girmeden önce beklenir
    let bas = -1; const ekle = (i0, i1) => {
      const d0 = i0 * ARA, d1 = i1 * ARA; if (d1 - d0 < 1.5) return; const ax = g.X[i0], ay = g.Y[i0], l = Math.hypot(g.X[i1] - ax, g.Y[i1] - ay), k = { no: g.kesim.length, d0, d1, ax, ay, ux: (g.X[i1] - ax) / l, uy: (g.Y[i1] - ay) / l, o0: g.O[i0], o1: g.O[i1], ana: g.O[i0] > .3 && g.O[i1] < -.3, yol: [] };
      T.yollar.forEach((y, j) => { const z = this.#kesis(y, k); if (!z) return; k.yol.push({ y: j, ...z }); y.gecit.push({ g: no, k: k.no, ...z }); }); g.kesim.push(k); };
    for (let i = 0; i < n; i++) { const a = H.asfalt(g.X[i], g.Y[i]); if (a && bas < 0) bas = i; if (bas >= 0 && a && t.bol != null && g.O[i - 1] > t.bol && g.O[i] <= t.bol) { ekle(bas, i); bas = i; } if (!a && bas >= 0) { if (H.asfalt(g.X[Math.min(n - 1, i + 1)], g.Y[Math.min(n - 1, i + 1)])) continue; ekle(bas, i); bas = -1; } }
    g.ana = g.kesim.find(k => k.ana); const p = R.nokta(t.s, 0); g.x = p.x; g.y = p.y;
    // yan yana yürüme payı: geçitte tam, kaldırımda ve direk yanında az
    const P = g.P = new Float32Array(n), ham2 = P.map((_, i) => { const d = i * ARA; let u = 9; for (const e of H.yakin(g.X[i], g.Y[i], 2)) u = Math.min(u, uzaklik(e, g.X[i], g.Y[i])); return Math.min(kis((u - .32) / 1.2, 0, 1), g.kesim.some(k => d > k.d0 - 1.2 && d < k.d1 + 1.2) ? 1 : .3); }); for (let i = 0; i < n; i++) { let a = 0, m = 0; for (let j = -6; j <= 6; j++) if (i + j >= 0 && i + j < n) { a += ham2[i + j]; m++; } P[i] = Math.min(a / m, ham2[i] + .15); } return g;
  }
  // kaldırımdaki direk, ağaç ve levhanın çevresinden dolaşır
  #dolas(g) {
    const H = this.H, n = g.X.length, PAY = .5; for (let t = 0; t < 8; t++) {
      const L = new Map(); for (let i = 0; i < n; i++) for (const e of H.yakin(g.X[i], g.Y[i], 2)) { if (e.t === 1) continue; const d = uzaklik(e, g.X[i], g.Y[i]); if (d < PAY - .02 && d < (L.get(e)?.d ?? 9)) L.set(e, { d, i }); } if (!L.size) return;
      for (const [e, { d, i }] of L) {
        const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2), dx = g.X[b] - g.X[a], dy = g.Y[b] - g.Y[a], l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l, q = (e.x - g.X[i]) * nx + (e.y - g.Y[i]) * ny; let y = q > 0 ? -1 : 1, m = PAY - d;
        if (e.t === 0 && Math.abs(q) < .35) { const s = y * (m + .3), o = -y * (e.r + PAY + Math.abs(q) + .3); if (H.asfalt(g.X[i] + nx * s, g.Y[i] + ny * s) && !H.asfalt(g.X[i] + nx * o, g.Y[i] + ny * o)) { y = -y; m = e.r + PAY + Math.abs(q); } }      // yola inmek yerine duvar tarafından geçer
        const w = Math.ceil((1.5 + m * 1.6) / ARA); for (let j = Math.max(0, i - w); j <= Math.min(n - 1, i + w); j++) { const k = (.5 + .5 * Math.cos(Math.PI * (j - i) / (w + 1))) * m * y; g.X[j] += nx * k; g.Y[j] += ny * k; }
      }
    }
  }
  // trafik yolunun bu bölümü kestiği yer. s: yoldaki metre, d: yaya çizgisindeki metre, e: yolda sağa kaymanın yaya çizgisindeki yönü
  #kesis(y, k) {
    const l = k.d1 - k.d0; for (let i = 0; i < y.n - 1; i++) {
      const px = y.x[i] - k.ax, py = y.y[i] - k.ay; if (px * px + py * py > 900) continue; const qx = y.x[i + 1] - k.ax, qy = y.y[i + 1] - k.ay, a = px * k.uy - py * k.ux, b = qx * k.uy - qy * k.ux; if (a * b > 0 || a === b) continue;
      const t = a / (a - b), x = px + (qx - px) * t, z = py + (qy - py) * t, d = x * k.ux + z * k.uy; if (d < -1 || d > l + 1) continue; const th = y.yon(i); return { s: y.d[i] + (y.d[i + 1] - y.d[i]) * t, d: k.d0 + d, e: Math.sin(th) * k.ux - Math.cos(th) * k.uy, th };
    } return null;
  }

  // ---- soranlar
  // k bölümünde, yaya çizgisinin dc metresinden geçecek (yarı eni b) aracın beklemesi gereken yaya
  #bekleten(g, k, dc, b) { for (const w of this.liste) if (w.g === g.no && w.k === k.no && w.izin && (dc - w.d) * w.yon > -(b + .9)) return w; return null; }
  trafikte(z, o, b) { const g = this.gecit[z.g]; return g.n ? this.#bekleten(g, g.kesim[z.k], z.d + o * z.e, b) : null; }
  #dc(k, o) { return k.d0 + (o - k.o0) / (k.o1 - k.o0) * (k.d1 - k.d0); }
  // güzergâhta giden araç için
  onunde(g, o) { return g.n && g.ana ? this.#bekleten(g, g.ana, this.#dc(g.ana, o), EN) : null; }
  // önündeki geçitte bekleten yaya varsa durulacak yere kalan yol (araç merkezinden), yoksa null
  dur(s, o) { let en = null; for (const g of this.gecit) { if (!g.n) continue; const x = g.s - YARI - 1.2 - ON - s; if (x > -1 && x < 70 && (en == null || x < en) && this.onunde(g, o)) en = x; } return en; }

  // oyuncunun bu bölüme uzaklığı: {D: ön tampondan çizgiye, dc: geçeceği yer, yolda: güzergâhtan geliyor}. İlgisi yoksa null
  #oyuncu(g, k, oy) {
    const q = this.q; if (k.ana && q.uzak < 8 && Math.cos(q.aci) > .4) return { D: g.s - YARI - ON - q.s, dc: this.#dc(k, q.o), yolda: true };
    const rx = oy.x - k.ax, ry = oy.y - k.ay, c = Math.cos(oy.th), s = Math.sin(oy.th), al = rx * k.ux + ry * k.uy, dik = rx * k.uy - ry * k.ux, hu = c * k.ux + s * k.uy, hn = c * k.uy - s * k.ux, l = k.d1 - k.d0; if (Math.abs(dik) > 60) return null;
    if (Math.abs(dik) < YARI + 1.4 && al > -2.5 && al < l + 2.5) return { D: -1, dc: k.d0 + al }; if (Math.abs(hn) < .3) return null; const t = -dik / hn, yon = oy.vx < -.3 ? -1 : 1; if (t * yon < 0) return null; const dc = al + hu * t; return dc < -2 || dc > l + 2 ? null : { D: Math.abs(t) - (ON + YARI) / Math.abs(hn), dc: k.d0 + dc };
  }
  #izin(w, g, k, oy, T) {
    const v = Math.abs(oy.vx), yv = 7 * T.kos.tut ** .66; if (k.ana && g.isik != null) { const f = T.isik[g.isik].faz; if (f < 23.6 || f > 38.4 - (k.d1 - k.d0) / w.v) return false; }
    for (const z of k.yol) for (const a of T.arac) { if (a.yol !== T.yollar[z.y]) continue; const d = z.s - YARI - a.a - a.s; if (d < -(2 * YARI + 2 * a.a + .4) || d > 70) continue; if (d < -.2 || (a.v > .4 && d < a.v * .8 + a.v * a.v / 6 + .6)) return false; }
    const q = this.#oyuncu(g, k, oy); if (!q || q.D < -(2 * YARI + 2 * ON + .3)) return true; if (q.D < -.4) return false; if (k.ana && T.manevra && q.D < 60) return false; const bek = w.bekler && k.ana && q.yolda && g.isik == null;
    if (v < .6) return !(bek && q.D > 20); const dur = g.isik != null && k.ana ? v * .5 + v * v / yv : v * 1.2 + v * v / yv + 2; return q.D >= dur && !(bek && q.D > dur + 9);
  }

  // ---- akış
  adim(dt, oy, T) {
    const R = this.H.rota; let q = R.izdusum(oy.x, oy.y, T.oyS ?? this.q?.s); if (q.uzak > 20 && !(this.ara = ((this.ara || 0) + 1) % 30)) q = R.izdusum(oy.x, oy.y); this.q = { ...q, aci: acf(oy.th - R.nokta(q.s).th) }; const yak = [];
    for (const g of this.gecit) {
      const uz = Math.hypot(oy.x - g.x, oy.y - g.y); if (g.hazir && uz < 150 && (this.ilk ? uz > 12 : uz > 55)) { g.hazir = false; if (g.kisi) this.#dog(g); } else if (!g.hazir && uz > 200) { g.hazir = true; this.liste = this.liste.filter(w => w.g !== g.no); g.n = 0; if (T.serbest) g.kisi = g.isik != null || this.r() < .65; }
    }
    this.ilk = false; for (const w of this.liste) { this.#yuru(w, dt, oy, T); if (Math.abs(w.x - oy.x) + Math.abs(w.y - oy.y) < 12) yak.push({ t: 0, x: w.x, y: w.y, r: .25, tur: 'yaya', no: 'y' + w.no }); } oy.yayalar = yak;
  }
  #dog(g) {
    const k = g.ana, isikli = g.isik != null, n = isikli ? 1 + (this.r() < .55) + (this.r() < .3) : 1 + (this.r() < .35); let esas = null; if (!k) return;
    for (let i = 0; i < n; i++) {
      const grup = esas && !isikli, yon = grup ? esas.yon : this.r() < .6 ? 1 : -1, once = g.kesim[k.no + 1], ada = once ? once.d0 - k.d1 : 9; let d; if (grup) d = esas.d - yon * (.3 + this.r() * .6); else if (yon > 0) d = Math.max(.3, k.d0 - 1.6 - this.r() * 5); else d = once && this.r() < .4 ? Math.min(g.L - .3, once.d1 + 1 + this.r() * 3) : Math.min(k.d1 + .5 + this.r() * Math.min(4, ada * .5), g.L - .3);
      const tur = this.r() * 8 | 0, w = { no: this.no++, g: g.no, yon, d, v: tur === 7 ? 1 + this.r() * .12 : 1.24 + this.r() * .26, hv: 0, faz: this.r(), yur: 0, bas: 0, tur, boy: .955 + this.r() * .075, yan: yon * (.35 + .65 * this.liste.filter(q => q.g === g.no && q.yon === yon).length), bek: 0, sabir: .35 + this.r() * .9, k: -1, izin: false, bekler: true, t: this.r() * 20 };
      if (grup) { w.v = esas.v * (.97 + this.r() * .05); w.sabir = esas.sabir + .15; if (w.tur === esas.tur) w.tur = (w.tur + 3) % 8; } else esas = w; this.#yer(w, g); w.th = w.yonT; w.h = this.H.zemin(w.x, w.y); this.liste.push(w); g.n++;
    }
  }
  #yer(w, g) {
    const n = g.X.length - 1, u = kis(w.d / ARA, 0, n - .001), i = u | 0, f = u - i, a = Math.max(0, i - 1), b = Math.min(n, i + 2), dx = g.X[b] - g.X[a], dy = g.Y[b] - g.Y[a], l = Math.hypot(dx, dy) || 1;
    const e = w.yan * (g.P[i] + (g.P[i + 1] - g.P[i]) * f); w.x = g.X[i] + (g.X[i + 1] - g.X[i]) * f + dy / l * e; w.y = g.Y[i] + (g.Y[i + 1] - g.Y[i]) * f - dx / l * e; w.yonT = Math.atan2(dy * w.yon, dx * w.yon);
  }
  #yuru(w, dt, oy, T) {
    const g = this.gecit[w.g], K = g.kesim, y = w.yon; let hiz = w.v, k = null, bak = 0; w.t += dt;
    if (y > 0) k = K.find(q => q.d1 > w.d + .02); else for (const q of K) if (q.d0 < w.d - .02) k = q;
    if (w.k !== (k ? k.no : -1)) { w.k = k ? k.no : -1; w.izin = false; w.bek = 0; }
    if (k) {
      const uz = ((y > 0 ? k.d0 : k.d1) - w.d) * y, q = this.#oyuncu(g, k, oy), v = Math.abs(oy.vx);
      if (!w.izin && uz < .6) { hiz = 0; w.bek += dt; if (w.bek > w.sabir && this.#izin(w, g, k, oy, T)) { w.izin = true; w.cik = 0; } }
      if (w.izin) {
        hiz = w.v * 1.04; w.cik += dt; if (q && v > .8 && q.D > -(2 * YARI + 2 * ON)) {
          // f: aracın geçeceği çizgiye, e: aracın süpüreceği yere kalan adım. Yavaşlamayan aracın önüne girmez; önündeyse koşar
          const f = (q.dc - w.d) * y, e = f - EN - .4, ger = v * v / (2 * Math.max(.5, q.D - .4)), gelir = q.D < 0 || (q.D < v * 2.7 && ger > 1.1 && -(oy.ivme || 0) < ger * .6); if (gelir) { if (e > 0) { if (e < (q.D < 0 ? 1 : 2.2)) hiz = 0; } else if (f > -1.6 && q.D > 0) hiz = w.v * 2.4; }
        }
        if (uz < .3 && hiz && this.#onuDolu(w, oy, T)) hiz = 0;
      }
      // başını yaklaşan araca, yoksa iki yana çevirir
      if (uz < 2.5 && (!w.izin || w.cik < 1.6)) { const a = this.#gelen(w, oy, T); bak = a ? kis(acf(Math.atan2(a.y - w.y, a.x - w.x) - w.th), -1.25, 1.25) : Math.sin(w.t * 1.1) * .8; }
    } else if (w.d < .05 || w.d > g.L - .05) { hiz = 0; bak = Math.sin(w.t * .4) * .5; }
    w.hv += kis(hiz - w.hv, -6 * dt, (hiz > 2 ? 6 : 2.6) * dt); w.d = kis(w.d + w.hv * y * dt, 0, g.L); w.faz = (w.faz + w.hv * dt / (1.46 * w.boy * kis(.55 + w.hv * .33, .6, 1.3))) % 1; w.yur += kis((w.hv > .12 ? Math.min(1.25, .35 + w.hv * .5) : 0) - w.yur, -4 * dt, 4 * dt); w.bas += (bak - w.bas) * Math.min(1, dt * 5);
    this.#yer(w, g); w.th += kis(acf(w.yonT - w.th), -4 * dt, 4 * dt); w.h += (this.H.zemin(w.x, w.y) - w.h) * Math.min(1, dt * 14);
  }
  #onuDolu(w, oy, T) {                   // bir adım önünde araç var mı
    const x = w.x + Math.cos(w.yonT) * .7, y = w.y + Math.sin(w.yonT) * .7, ic = (b, A, B) => { const dx = x - b.x, dy = y - b.y; if (dx * dx + dy * dy > 49) return false; const c = Math.cos(b.th), s = Math.sin(b.th); return Math.abs(dx * c + dy * s) < A + .3 && Math.abs(dx * s - dy * c) < B + .3; };
    return ic(oy, ON, EN) || T.arac.some(a => a.yol && ic(a, a.a, a.b));
  }
  #gelen(w, oy, T) { let en = 45, r = null; for (const a of [oy, ...T.arac]) { const v = a === oy ? oy.vx : a.yol ? a.v : 0; if (Math.abs(v) < .8) continue; const dx = w.x - a.x, dy = w.y - a.y, d = Math.hypot(dx, dy); if (d < en && (dx * Math.cos(a.th) + dy * Math.sin(a.th)) * Math.sign(v) > .4 * d) { en = d; r = a; } } return r; }
}

// Karşı yola eklenen geçit çizgileri: W.marks biçiminde (dünya çizerken ekler)
export function gecitCizgi(H) {
  const L = [], Y = new Yayalar(H, { yollar: H.W.paths.map(p => new Yol(p.p)) }); for (const g of Y.gecit) {
    if (!g.boya) continue; for (const k of g.kesim) {
      if (k.ana) continue; const z = k.yol[0]; let tx = -k.uy, ty = k.ux; if (z) { tx = Math.cos(z.th); ty = Math.sin(z.th); if (k.ux * ty - k.uy * tx < 0) { tx = -tx; ty = -ty; } }      // çizgiler o yolun yönünde
      const l = k.d1 - k.d0 - .5, yer = u => [k.ax + k.ux * u, k.ay + k.uy * u]; if (g.boya.includes('k')) { const a = yer(.15), b = yer(l + .35), q = [2, -2]; L.push(['P', [[a[0] + tx * q[0], a[1] + ty * q[0]], [b[0] + tx * q[0], b[1] + ty * q[0]], [b[0] + tx * q[1], b[1] + ty * q[1]], [a[0] + tx * q[1], a[1] + ty * q[1]]], 2]); }
      if (g.boya.includes('z')) { const n = Math.floor(l + .5), p = (l + .5 - n + .5) / 2 + .25; for (let i = 0; i < n; i++) { const [x, y] = yer(p + i + .1), q = [[x - tx * YARI, y - ty * YARI], [x + tx * YARI, y + ty * YARI]]; if (q.every(e => H.asfalt(...e))) L.push([...q[0], ...q[1], .5, 0]); } }
    }
  } return L;
}
