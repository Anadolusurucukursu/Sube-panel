// Çevre trafiği: gerçek yollar üzerinde ilerleyen, öndekini takip eden, ışıkta duran, göbekte yol veren araçlar. three.js'ten bağımsızdır.
// Her araçta bir sürücü vardır: kimi sakin kimi aceleci (huy). Direksiyonla döner (ön dingil çizgiyi izler, arka dingil ardından gelir, araç yana kaymaz),
// hızını gaz ve frenle değiştirir (ivme birden değil, ayakla artar), gövdesi frende öne, virajda dışa yatar.
import { Yol, BOYUT } from './harita.js';
import { Yayalar, YARI } from './yaya.js';
export const GOBEK = [[6, -289, 19], [-10, 377, 27.5], [425, 274, 27.5]];
// [durma x, y, yön, bakılan bölge x, y, yarıçap, yalnız bu yol: refüj aralığından U dönüşü, karşıdan gelene yol verir]
export const KATILIM = [[-364.5, -438, -1.45, -338, -449, 24], [-577, -440, 2.6, -597, -462, 20], [-84, -90, .5, -76, -52, 22], [-569.8, -190, 1.48, -585, -181, 15, 11], [-569.8, -190, 1.48, -585, -181, 15, 5]];
export const DAR = { o: -.05, bas: 590, son: 717 };      // Oğuzhan Sokak sınav alanı: gidiş yönünün dubalardan uzak çizgisi ve kesimi (güzergâh metresi)
const acf = a => Math.atan2(Math.sin(a), Math.cos(a)), kis = (v, a, b) => v < a ? a : v > b ? b : v;
// Araç türleri (sıra BOYUT ile aynı). on, ar: dingillerin gövde ortasından yeri; R: tekerlek yarıçapı; A: kalkış ivmesi (sakin, aceleci); hiz: istenen hızın katsayısı; yan: virajda rahat yanal ivme;
// vit: vites büyütülen hızlar; ara: vites geçişinin süresi; yay: 1 m/sn² ivmede gövdenin baş ve yan eğimi (radyan), yayın sertliği, sönümü
const TUR = [
  { on: 1.178, ar: -1.411, R: .309, A: [1.1, 1.6], hiz: .94, yan: 1.8, vit: [4.2, 8.2, 12.2], ara: .46, yay: [.0052, .0078, 86, 6.2] },
  { on: 1.33, ar: -1.31, R: .315, A: [1.3, 2.1], hiz: 1, yan: 2.1, vit: [4.6, 8.8, 13], ara: .38, yay: [.005, .0074, 90, 6.4] },
  { on: 1.36, ar: -1.36, R: .315, A: [1.15, 1.8], hiz: .97, yan: 1.9, vit: [4.2, 8.2, 12.4], ara: .42, yay: [.0058, .0096, 76, 5.8] },
  { on: 3.05, ar: -2.4, R: .48, A: [.7, 1], hiz: .84, yan: 1.35, vit: [2.2, 4.4, 6.8, 9.4], ara: .6, yay: [.0056, .0105, 46, 4.4] },
  { on: 2, ar: -1.75, R: .35, A: [1.1, 1.7], hiz: .97, yan: 1.75, vit: [3.8, 7.4, 11.2], ara: .45, yay: [.0062, .0112, 62, 5.2] },
  { on: 1.33, ar: -1.31, R: .315, A: [1.45, 2.2], hiz: 1.03, yan: 2.2, vit: [4.8, 9, 13.2], ara: .36, yay: [.005, .0076, 88, 6.2] },
  { on: 2.9, ar: -2.6, R: .48, A: [.8, 1.05], hiz: .86, yan: 1.3, vit: [3, 6, 9.5], ara: .3, yay: [.005, .0118, 42, 4.4] }];
export const DINGIL = TUR.map(t => [t.on, t.ar]);
const DON = .62;                         // ön tekerleğin en büyük açısı (radyan)
// köşeler bir aracın dönebileceği yarıçapa getirilir: çizginin sağında gidildiği için sağa dönüş daha geniş ister
function yumusat(p, w) {
  const q = Float64Array.from(p), n = q.length / 2; for (let t = 0; t < 300; t++) {
    let v = false; for (let i = 1; i < n - 1; i++) {
      const ax = q[2 * i] - q[2 * i - 2], ay = q[2 * i + 1] - q[2 * i - 1], bx = q[2 * i + 2] - q[2 * i], by = q[2 * i + 3] - q[2 * i + 1], e = Math.atan2(ax * by - ay * bx, ax * bx + ay * by) * 2 / (Math.hypot(ax, ay) + Math.hypot(bx, by));
      if (Math.abs(e) * (e < 0 ? 8.3 : w[i] === '1' ? 5 : 3.6) < 1) continue; v = true; for (let j = Math.max(1, i - 1); j < Math.min(n - 1, i + 2); j++) for (const k of [2 * j, 2 * j + 1]) q[k] += .3 * ((q[k - 2] + q[k + 2]) / 2 - q[k]);
    } if (!v) break;
  }
  // kısa kırıklar (yol çalışmasında şeridin kayması gibi) çizgi en çok 35 cm oynatılarak yumuşatılır; uzun virajlara dokunulmaz
  const e = new Float32Array(n), im = new Uint8Array(n); for (let i = 1; i < n - 1; i++) { const ax = q[2 * i] - q[2 * i - 2], ay = q[2 * i + 1] - q[2 * i - 1], bx = q[2 * i + 2] - q[2 * i], by = q[2 * i + 3] - q[2 * i + 1]; e[i] = Math.atan2(ax * by - ay * bx, ax * bx + ay * by); }
  for (let i = 1; i < n - 1; i++) { if (Math.abs(e[i]) < .045) continue; let j = i, f = 0; while (j < n - 1 && Math.abs(e[j]) > .03) f += e[j++]; if (j - i < 8 && Math.abs(f) < .6) for (let k = Math.max(0, i - 13); k < Math.min(n, j + 13); k++) im[k] = 1; i = j; }
  const q0 = q.slice(); for (let t = 0; t < 260; t++) { const z = q.slice(); for (let i = 2; i < n - 2; i++) if (im[i] && im[i - 1] && im[i + 1]) { const D = k => z[k - 4] - 4 * z[k - 2] + 6 * z[k] - 4 * z[k + 2] + z[k + 4]; let X = z[2 * i] - .07 * D(2 * i) - q0[2 * i], Y = z[2 * i + 1] - .07 * D(2 * i + 1) - q0[2 * i + 1]; const u = Math.hypot(X, Y); if (u > .35) { X *= .35 / u; Y *= .35 / u; } q[2 * i] = q0[2 * i] + X; q[2 * i + 1] = q0[2 * i + 1] + Y; } }
  return q;
}
// trafik yolu: konum köşeli çizgiden değil, noktalardan düzgün geçen eğriden okunur. T: yön (birikimli), K: eğrilik (sola artı)
class Cizgi extends Yol {
  constructor(p, w) {
    super(yumusat(p, w)); const n = this.n, T = new Float64Array(n), K = this.K = new Float32Array(n); for (let i = 0; i < n; i++) { const a = super.yon(i); T[i] = i ? T[i - 1] + acf(a - T[i - 1]) : a; } this.T = T; this.tw = w;
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); K[i] = (T[b] - T[a]) / (this.d[b] - this.d[a] || 1); }
  }
  yon(i) { return this.T ? this.T[i] : super.yon(i); }
  nokta(s, o = 0) {
    const i = this.ara(s), { x, y, d, T } = this, l = d[i + 1] - d[i] || 1, t = (s - d[i]) / l, a = T[i], b = T[i + 1], th = a + (b - a) * kis(t, 0, 1); let X, Y;
    if (t < 0 || t > 1) { const k = t < 0 ? i : i + 1, u = (t < 0 ? t : t - 1) * l; X = x[k] + Math.cos(th) * u; Y = y[k] + Math.sin(th) * u; }
    else { const t2 = t * t, t3 = t2 * t, h = 3 * t2 - 2 * t3, m0 = (t3 - 2 * t2 + t) * l, m1 = (t3 - t2) * l; X = x[i] + (x[i + 1] - x[i]) * h + Math.cos(a) * m0 + Math.cos(b) * m1; Y = y[i] + (y[i + 1] - y[i]) * h + Math.sin(a) * m0 + Math.sin(b) * m1; }
    return { x: X + Math.sin(th) * o, y: Y - Math.cos(th) * o, th };
  }
  oku(A, s) { const i = this.ara(s), t = kis((s - this.d[i]) / (this.d[i + 1] - this.d[i] || 1), 0, 1); return A[i] + (A[i + 1] - A[i]) * t; }      // nokta başına verilmiş bir değeri ara değerle okur
}
export class Trafik {
  constructor(H, W, n = 22, tohum = 5) { this.kos = { tut: 1, hiz: 1 };      // kos: yolun tutuşu ve trafiğin temposu (Kosul)
    const ilkTohum = tohum; this.H = H; this.r = () => { tohum = (tohum * 16807) % 2147483647; return tohum / 2147483647; }; this.t = 0; this.zorla = 0;
    this.yollar = W.paths.map((p, k) => { const y = new Cizgi(p.p, p.w); y.no = k; y.ana = k === 0; return y; });
    this.isik = W.signals.map((g, i) => ({ ...g, i, faz: i * 11, durum: 'y' })); const KARE = new Map(), BOS = []; for (const p of W.parked) { const k = Math.floor(p[0] / 10) * 4096 + Math.floor(p[1] / 10); (KARE.get(k) || KARE.set(k, []).get(k)).push([p[0], p[1], p[2], ...BOYUT[p[3]]]); }
    for (const y of this.yollar) {
      y.isik = []; for (const g of this.isik) { const q = y.izdusum(g.p[0], g.p[1]); if (q.uzak < 3 && Math.cos(y.nokta(q.s).th - Math.atan2(g.t[1], g.t[0])) > .8) y.isik.push([q.s, g]); }
      y.giris = []; GOBEK.forEach(([cx, cy, R], k) => { let ic = true; for (let i = 0; i < y.n; i++) { const d = Math.hypot(y.x[i] - cx, y.y[i] - cy), v = d < R + 6; if (v && !ic) y.giris.push([y.d[i] - 3, k]); ic = v; } });
      // şerit ortaları (yolun çizgisine göre): sg sağdaki sürüş şeridi, sl solu. Güzergâhla aynı giden yolda güzergâhın şeritleri; iki şeritli yolda çizginin iki yanı
      { y.sg = new Float32Array(y.n); y.sl = new Float32Array(y.n); const h = new Yol(W.paths[y.no].p), G = new Float32Array(y.n), L = new Float32Array(y.n); let q = null; const iki = i => { if (y.tw[i] !== '2') return false; let a = i, b = i; while (a > 0 && y.tw[a - 1] === '2') a--; while (b < y.n - 1 && y.tw[b + 1] === '2') b++; return y.d[b] - y.d[a] > 40; }; for (let i = 0; i < y.n; i++) { if (q || i % 4 === 0) { q = q ? H.rota.izdusum(h.x[i], h.y[i], q.s, 10, 14) : H.rota.izdusum(h.x[i], h.y[i]); if (q.uzak > 2.4 || Math.cos(h.yon(i) - H.rota.nokta(q.s).th) < .9) q = null; } const h4 = W.serit.halka?.length && Math.hypot(h.x[i] - GOBEK[2][0], h.y[i] - GOBEK[2][1]) < 29.5; if (h4) { G[i] = 0; L[i] = -2.95; continue; } const m = q ? H.orta(q.s) - q.o : 0, z = !q && iki(i); G[i] = z ? 1.5 : m; L[i] = z ? -1.5 : m - (q ? H.seritEni(q.s) : 2.92); }
        for (let i = 0; i < y.n; i++) { let a = 0, b = 0, n = 0; for (let k = Math.max(0, i - 6); k <= Math.min(y.n - 1, i + 6); k++) { a += G[k]; b += L[k]; n++; } y.sg[i] = a / n; y.sl[i] = b / n; } }
      // göbekten çıkacak araç önce dış şeride geçer; ilk sağdan dönecek olan daha girmeden sağ şeride geçer. cik: [başı, sonu]
      y.cik = []; y.goster = []; y.ic = []; for (const [cx, cy, R] of GOBEK) { let g = null; for (let i = 0; i < y.n; i++) { const ic = Math.hypot(y.x[i] - cx, y.y[i] - cy) < R + 6; if (ic) g ??= y.d[i]; else if (g != null) { const b = y.d[i], ilk = b - g < 45; y.cik.push([ilk ? g - 42 : b - 36, b + 4]); let aci = 0; for (let j = i; j > 0 && y.d[j] > g; j--) aci += Math.atan2((y.x[j - 1] - cx) * (y.y[j] - cy) - (y.y[j - 1] - cy) * (y.x[j] - cx), (y.x[j - 1] - cx) * (y.x[j] - cx) + (y.y[j - 1] - cy) * (y.y[j] - cy)); if (ilk) y.goster.push([g - 30, b - 2, 1, 1]); else y.goster.push([g - 30, b - 25, -1, aci > 3.4 ? 1 : .5], [b - 25, b - 2, 1, 1]); if (aci > 2.4) y.ic.push([g - 46, b - 37]); g = null; } } }
      // köşeden dönecek araç sinyalini önceden verir. goster: [başı, sonu, yön, sürücülerin ne kadarı]
      for (let i = 0; i < y.n; i++) { if (Math.abs(y.K[i]) < .035 || GOBEK.some(([cx, cy, R]) => Math.hypot(y.x[i] - cx, y.y[i] - cy) < R + 12)) continue; let j = i; while (j < y.n - 2 && Math.max(Math.abs(y.K[j + 1]), Math.abs(y.K[j + 2])) > .035) j++; const f = y.T[Math.min(y.n - 1, j + 1)] - y.T[Math.max(0, i - 1)]; if (Math.abs(f) > 1.05) y.goster.push([y.d[i] - 34, y.d[j] - 1, -Math.sign(f), 1]); i = j; }
      // U dönüşü ve L park boyunca yol daralır: gidiş yönü dubaların soluna, karşı yön kendi sağına toplanır. dar: [başı, sonu, yanal konum]
      for (let i = 0; i < y.n; i += 2) { const q = H.rota.izdusum(y.x[i], y.y[i], 654, 70, 70); if (q.uzak > 4 || q.s < DAR.bas || q.s > DAR.son) continue; const karsi = Math.cos(y.yon(i) - H.rota.nokta(q.s).th) < 0; y.dar ??= [y.d[i] - (karsi ? 18 : 26), 0, karsi ? q.o + 3.1 : DAR.o - q.o]; y.dar[1] = y.d[i]; }
      // U dönüşünden çıkan oyuncuya yol verirken kavşaktan önce beklenen yer
      for (const [s, yn] of [[576, 1], [644, -1]]) { const p = H.rota.nokta(s), q = y.izdusum(p.x, p.y); if (q.uzak < 4 && Math.cos(y.nokta(q.s).th - p.th) * yn > .8) y.kavsak = q.s; }
      // paralel parkın hemen yanındaki şerit araçlara kapalı: göbekten çıkan araç cepten önce sol şeride geçer, alan bitince yayılır. bosalt: [başı, bekleme yeri, alanın başı, sonu]
      const P = W.bays.paralel, Pm = H.rota.nokta(P.bas), Ps = Math.max(...P.es) + P.s1 - P.s0; for (let i = 0; i < y.n; i++) { if (Math.hypot(y.x[i] - Pm.x, y.y[i] - Pm.y) > 90) continue; const q = H.rota.izdusum(y.x[i], y.y[i], P.bas, 64, 72); if (q.uzak > 2 || q.s < P.bas - 62 || q.s > Ps + 22 || Math.cos(y.yon(i) - H.rota.nokta(q.s).th) < .8) continue; const b = y.bosalt ??= [y.d[i], 0, 0, 0]; if (q.s < P.bas - 22) b[1] = y.d[i]; if (q.s < P.bas - 6) b[2] = y.d[i]; b[3] = y.d[i]; }
      // tali yoldan katılım: durma noktası ve bakılacak bölge
      y.yolver = []; for (const [px, py, th, cx, cy, r, no] of KATILIM) { if (no != null && no !== y.no) continue; const q = y.izdusum(px, py); if (q.uzak < 5 && Math.cos(y.nokta(q.s).th - th) > .8) { y.yolver.push([q.s, cx, cy, r, no != null]); if (no != null) { y.udonus = q.s; y.goster.push([q.s - 128, q.s - 70, 1, 1]); } } }      // 2660. Sokak ışığı: dönecekler sağa, yan şeride ayrılır; ışığa kadar ve dönüşte yolun çizgisini izler
      // sağda park etmiş araca değmeden geçilecek en sağ yer (gövdenin sağ yanı)
      { const G = new Float32Array(y.n).fill(9), E = y.sagS = new Float32Array(y.n); for (let i = 0; i < y.n; i++) { const X = Math.floor(y.x[i] / 10), Y = Math.floor(y.y[i] / 10); let th, c, s; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const [px, py, pt, pa, pb] of KARE.get((X + u) * 4096 + Y + v) || BOS) { if (th == null) { th = y.T[i]; c = Math.cos(th); s = Math.sin(th); } const dx = px - y.x[i], dy = py - y.y[i]; if (dx * dx + dy * dy > 90) continue; const f = dx * c + dy * s, g = dx * s - dy * c, e = pt - th, ce = Math.abs(Math.cos(e)), se = Math.abs(Math.sin(e)); if (g > 1.6 && Math.abs(f) < pa * ce + pb * se + 3) G[i] = Math.min(G[i], g - pb * ce - pa * se - .4); } } for (let i = 0; i < y.n; i++) { let m = G[i]; for (let k = i + 1; k < y.n && y.d[k] - y.d[i] < 25; k++) if (G[k] < m) m = G[k]; E[i] = m; } }
      // minibüs ve otobüsün yanaşacağı duraklar: yalnız sağında cep bulunanlar. [durma yeri (aracın ortası), bordürün yanal konumu, durak]
      y.durak = []; W.stops.forEach(([px, py], k) => { const q = y.izdusum(px, py); if (q.uzak > 9 || q.o < 4 || y.isik.some(([s]) => q.s > s - 8 && q.s - s < 45)) return; let en = 9; for (let u = -24; u <= 12; u += 3) { let o = 2; while (o < 9) { const p = y.nokta(q.s + u, o + .1); if (!H.asfalt(p.x, p.y)) break; o += .1; } en = Math.min(en, o); if (y.oku(y.sagS, q.s + u) < 8) en = 0; } if (en > 4.2) y.durak.push([q.s, en, k]); });
    }
    // yol çalışması: karşı yön, bize ayrılan şeridi boş bırakır. enaz: yolun her noktasında en az bu kadar sağdan gidilir (daralmadan 36 m önce başlar)
    const G = W.gecis, son = G.s0 + G.o.length - 1; this.yc = [G.s0, son]; for (const y of this.yollar) { const E = new Float32Array(y.n).fill(-9); let var_ = false; for (let i = 0; i < y.n; i++) { const q = H.rota.izdusum(y.x[i], y.y[i], (G.s0 + son) / 2, (son - G.s0) / 2 + 20, (son - G.s0) / 2 + 60); if (q.uzak > 32 || q.o > -4 || q.s < G.s0 + 6 || q.s > son + 45 || Math.cos(y.yon(i) - H.rota.nokta(q.s).th) > 0) continue; E[i] = q.o - H.kayma(Math.min(q.s, son - 1), 'd') + 2; var_ ||= E[i] > -3; } if (var_) { y.dara = E.slice(); for (let i = 0; i < y.n; i++) for (let k = 1; k < 19 && i + k < y.n; k++) E[i] = Math.max(E[i], E[i + k]); y.enaz = E; } }
    // ucu başka bir yolun üstünde biten yol: araç orada kaybolmaz, o yola geçip devam eder
    for (const y of this.yollar) { const p = y.nokta(y.L - 5); y.sonra = this.yollar.filter(z => { if (z === y) return false; const q = z.izdusum(p.x, p.y); return q.uzak < (z.udonus ? 3.2 : 1.6) && Math.cos(z.nokta(q.s).th - p.th) > .985 && z.L - q.s > 120; }); if (y.sonra.some(z => z.udonus)) y.sola = y.L - 75; }      // sola: ucunda yan şerit ayrılıyor, araçlar önceden sağ şeride geçer
    for (const y of this.yollar) this.#hizlar(y);
    this.top = this.yollar.reduce((a, y) => a + y.L, 0); this.arac = []; this.n = n; this.yaya = new Yayalar(H, this, ilkTohum);
  }
  // yol boyunca hız sınırları: w virajın izin verdiği (1 m/sn² yanal ivmeye göre hız kare), u kesimin sınırı (hız kare). İkisi de virajdan ve kesimden önce yumuşakça iner
  #hizlar(y) {
    const n = y.n, w = y.w = new Float32Array(n), u = y.u = new Float32Array(n).fill(400); for (let i = 0; i < n; i++) { let k = 0, m = 0; for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) { k += y.K[j]; m++; } k /= m; w[i] = Math.min(400, Math.abs(1 + k * (y.tw[i] === '1' ? 2.1 : y.sg[i])) / Math.max(.0008, Math.abs(k))); }
    { const e = w.slice(); for (let i = 0; i < n; i++) { const r = Math.min(14, .85 * Math.sqrt(2 * e[i])); for (let s = -1; s < 2; s += 2) for (let j = i + s; j >= 0 && j < n && Math.abs(y.d[j] - y.d[i]) < r; j += s) w[j] = Math.min(w[j], e[i]); } }      // eğriliğin pürüzü hızı titretmesin
    const sin = (a, b, v) => { for (let i = 0; i < n; i++) if (y.d[i] >= a && y.d[i] <= b) u[i] = Math.min(u[i], v * v); }; if (y.ana) sin(this.yc[0] - 56, this.yc[1] + 34, 8); if (y.dar) sin(y.dar[0], y.dar[1], 7.5); if (y.enaz && !y.ana) for (let i = 0; i < n; i++) if (y.enaz[i] > -2.8) u[i] = Math.min(u[i], 81); for (const [s] of y.giris) sin(s - 9, s + 3, 6.2); for (const [s] of y.yolver) sin(s - 5, s + 2, 4.4);
    for (let i = n - 2; i >= 0; i--) { const d = y.d[i + 1] - y.d[i]; w[i] = Math.min(w[i], w[i + 1] + 1.25 * d); u[i] = Math.min(u[i], u[i + 1] + 2.3 * d); }
    { const e = w.slice(); for (let i = 0; i < n; i++) { let t = 0, m = 0; for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) { t += e[j]; m++; } w[i] = t / m; } }
  }
  isikGuncelle(dt, oyS, zorla) {         // yeşil 20, sarı 3, kırmızı 16, kırmızı+sarı 2
    this.oyS = oyS;
    for (const g of this.isik) {
      if (g.es != null) { const f = g.faz = this.isik[g.es].faz; g.durum = !g.ters ? this.isik[g.es].durum : f < 23.6 ? 'k' : f < 25 ? 'ks' : f < 34 ? 'y' : f < 36.6 ? 's' : 'k'; continue; }      // aynı kavşağın öteki kolları; ters: ana yol kırmızıyken yeşil yanar
      g.faz = (g.faz + dt) % 41; if (zorla === g.i && g.durum === 'y') g.faz = 20; const f = g.faz; g.durum = f < 20 ? 'y' : f < 23 ? 's' : f < 39 ? 'k' : 'ks';
    }
  }
  // s metresinde hangi şerit çizgisinde gider (iki yönlü yola girmeden önce sağa toplanır). duz: bu kesimde şerit seçimi yoktur, çizgi izlenir
  kaymaHedef(a, s = a.s) {
    const y = a.yol, i = y.ara(s), sag = y.sg[i], sol = y.sl[i]; this.duz = true; if (y.dar && s > y.dar[0] && s < y.dar[1]) return y.dar[2]; if (y.udonus && s < y.udonus + 26) return 0; const tek = u => y.tw[y.ara(Math.min(y.L - 1, s + u))] === '1'; if (tek(0) || tek(30)) return Math.min(2.1, y.sagS[i] - a.b); this.duz = false; if (tek(68)) return sag; if (y.cik.some(([p, q]) => s > p && s < q)) return sag; if (this.bosalt(y, s)) return sol; if (y.sola && s > y.sola) return sag; if (y.ana && s > this.yc[0] - 61 && s < this.yc[1] + 6) { this.duz = true; return .1; } const sola = !a.serit || a.a < 3.5 && a.gost < .8 && y.ic.some(([p, q]) => s > p && s < q); return Math.max(sola ? sol : sag, y.enaz ? y.enaz[i] : -9);
  }
  bosalt(y, s) { const b = y.bosalt; return b && s > b[0] && s < b[3] ? b : null; }   // paralel park alanının yanında mı
  // şerit seçimi serbest mi: önünde yol daralmıyor, göbek, köşe ya da kapalı şerit yok
  serbestYer(y, s) {
    const e = s + 85; if (e > y.L - 10 || y.udonus && s < y.udonus + 60 || y.sola && e > y.sola || y.dar && e > y.dar[0] - 40 && s < y.dar[1] + 10 || y.ana && e > this.yc[0] - 106 && s < this.yc[1] + 19 || y.bosalt && e > y.bosalt[0] && s < y.bosalt[3]) return false; for (const u of [0, 45, 90, 120]) if (y.tw[y.ara(Math.min(y.L - 1, s + u))] !== '0') return false;
    return !y.cik.some(([p, q]) => e > p && s < q + 12) && !y.giris.some(([g]) => e > g && s < g + 4) && !(y.enaz && (y.enaz[y.ara(s)] > -4 || y.enaz[y.ara(e)] > -4));
  }
  // sürücünün huyu (h: 0 sakin, 1 aceleci) ve aracın hareket durumu
  #huy(a) {
    const r = this.r, T = TUR[a.tip], h = a.h = r(), m = Math.max(.04, 1.46 - a.b - .16); a.v0 = (9.6 + 3.5 * h) * T.hiz + r() * .5; a.T = 1.7 - .6 * h + r() * .25; a.s0 = 2.7 - .8 * h + r() * .5; a.A = T.A[0] + (T.A[1] - T.A[0]) * h; a.B = 1.15 + .45 * h + r() * .25; a.yanI = T.yan * (.85 + .3 * h); a.jk = (a.tip === 3 || a.tip === 6 ? .9 : 1.5) + .9 * h;
    a.sab = 4 - 2.4 * h + r(); a.sn = 1.1 + r() * 1.1; a.per = .62 + r() * .16; a.pay = r() * .9; a.sap = (r() - .5) * .75 * m; a.gez = m * (.16 + .2 * r()); a.f = r() * 6.28; a.birak = r() < .22; a.gost = r(); a.tepki = .5 + r() * .5;
    a.iv = a.psi = a.pv = a.kir = a.gp = a.gpv = a.gr = a.grv = a.gy = a.kay = a.ist = a.bk = a.sk = a.st = a.vs = a.ft = a.tp = a.lam = a.don = 0; a.vit = 1; a.gec = a.sollar = a.frb = false; a.tek = a.dm = 1e9; a.tut = a.sari = a.hd = null; a.yanas = r() < .8; a.oh = a.o;
  }
  dogur(a, oy) {
    for (let k = 0; k < 14; k++) {
      let u = this.r() * this.top, y = this.yollar[0]; for (const q of this.yollar) { if (u < q.L) { y = q; break; } u -= q.L; }
      if (u > y.L - 30) continue; const p = y.nokta(u), d = Math.hypot(p.x - oy.x, p.y - oy.y); if (d < (a.ilk ? 45 : 130) || d > 260) continue;
      const on = Math.cos(oy.th) * (p.x - oy.x) + Math.sin(oy.th) * (p.y - oy.y); if (!a.ilk && d < 190 && on > 0 && d < 150) continue;
      const m = this.r(); a.tip = m < .3 ? 0 : m < .62 ? 1 : m < .78 ? 2 : m < .88 ? 5 : m < .95 ? 4 : m < .985 ? 3 : 6; if (a.tip === 4 && y.udonus && u < y.udonus + 30) a.tip = 2; if ((a.tip === 3 || a.tip === 6) && (y.tw[y.ara(u)] === '1' || y.udonus || y.sola)) a.tip = 2;      // kamyon ve otobüs dar sokağa girmez, uzun araçlar refüj aralığından U dönüşü yapmaz
      [a.a, a.b] = BOYUT[a.tip]; a.yol = y; a.s = u; a.serit = this.r() < .5 && a.tip !== 3 && a.tip !== 6 ? 0 : 1; a.o = this.kaymaHedef(a); const q = y.nokta(u, a.o);
      if (this.arac.some(b => b !== a && b.yol && Math.hypot(b.x - q.x, b.y - q.y) < 16)) continue;
      this.#huy(a); const T = TUR[a.tip], f = y.nokta(Math.min(y.L, u + T.on), a.o); a.v = Math.min(a.v0 * .85, Math.sqrt(a.yanI * y.oku(y.w, u)), Math.sqrt(y.oku(y.u, u))); while (a.v > T.vit[a.vit - 1]) a.vit++; a.renk = this.r() * 8 | 0; a.dur = 0; a.th = q.th; a.fx = f.x; a.fy = f.y; a.x = f.x - T.on * Math.cos(a.th); a.y = f.y - T.on * Math.sin(a.th); a.fren = false; a.ilk = false; a.sin = 0; a.on = null; return;
    }
    a.yol = null; a.x = 1e6; a.y = 1e6; a.a = 2; a.b = 1; a.th = 0; a.tip = 1;
  }
  // oyuncunun aracıyla kısa süre içinde kesişecek mi (oyuncu yanında ya da önündeyse): kesişmeye kalan süre, yoksa -1
  tehlike(a, oy) {
    const c = Math.cos(a.th), s = Math.sin(a.th), dx = oy.x - a.x, dy = oy.y - a.y, f = dx * c + dy * s, g = dx * s - dy * c; if (f < -1.6 || f > 30) return -1;
    const v = Math.max(a.v, 1.2), ov = oy.vx, ot = oy.th, A = a.a + .35, B = a.b + .32;
    for (let t = 0; t < 1.8; t += .25) {
      const q = a.yol.nokta(a.s + v * t, kis(a.o + a.kay * t, Math.min(a.o, a.oh), Math.max(a.o, a.oh))), ox = oy.x + Math.cos(ot + oy.r * t * .5) * ov * t, oy2 = oy.y + Math.sin(ot + oy.r * t * .5) * ov * t, th = ot + oy.r * t, X = ox - q.x, Y = oy2 - q.y; if (X * X + Y * Y > 60) continue;
      let ayri = false; for (const e of [q.th, q.th + Math.PI / 2, th, th + Math.PI / 2]) { const ex = Math.cos(e), ey = Math.sin(e), ra = A * Math.abs(Math.cos(q.th - e)) + B * Math.abs(Math.sin(q.th - e)), rb = 2.03 * Math.abs(Math.cos(th - e)) + .87 * Math.abs(Math.sin(th - e)); if (Math.abs(X * ex + Y * ey) > ra + rb) { ayri = true; break; } }
      if (!ayri) return t < .01 && Math.abs(g) > a.b + .75 && f < 1 ? -1 : t;
    }
    return -1;
  }
  // şerit değiştirirken süpüreceği aralıkta biri var mı; en yakınını döndürür. zor: yol daraldığı için geçmek zorunda
  yaninda(a, h, oyC, zor) {
    const q = a.yol.nokta(a.s, 0), c = Math.cos(q.th), s = Math.sin(q.th), d = Math.sign(h - a.o), gen = Math.abs(h - a.o); let en = null;
    const bak = b => {
      const dx = b.x - q.x, dy = b.y - q.y; if (dx * dx + dy * dy > 2500 || Math.cos(b.th - q.th) < .3) return; const f = dx * c + dy * s, u = (dx * s - dy * c - a.o) * d; if (u < 1 || u > gen + a.b + b.b + .5) return;
      const boy = a.a + b.a, hiz = Math.max(0, b.v - a.v) * 2.4, arka = a.gec ? boy + (b.oyuncu ? 2.5 + hiz * .6 : .8) : zor ? boy + (b.oyuncu ? 3 + hiz : a.ist > 9 ? 1.8 : 2.2 + hiz * .8) : b.oyuncu ? 14 + Math.max(0, b.v) * 2 : boy + 3.5 + hiz; if (f > -arka && f < (a.gec && !b.oyuncu ? boy + .8 : (b.oyuncu ? 12 : boy + 3) + Math.max(0, a.v - b.v) * 2.4) && (!en || Math.abs(f) < Math.abs(en.f))) en = { b, f, u };
    };
    for (const b of this.arac) if (b !== a && b.yol) bak(b); bak(oyC); return en;
  }
  // h çizgisinde önündeki ilk araca kalan yol ve onun hızı
  onBosluk(a, h, oyC) {
    const q = a.yol.nokta(a.s, 0), c = Math.cos(q.th), s = Math.sin(q.th); let g = 99, v = 99; const bak = b => { const dx = b.x - q.x, dy = b.y - q.y, f = dx * c + dy * s; if (f < 0 || f > 70 || Math.cos(b.th - q.th) < .5 || Math.abs(dx * s - dy * c - h) > 1.7 + f * .02) return; const u = f - a.a - b.a; if (u < g) { g = u; v = b.v; } }; for (const b of this.arac) if (b !== a && b.yol) bak(b); bak(oyC); return { g, v };
  }
  // önündeki cisim: gideceği şeridi (ve değiştirirken geçeceği arayı) kapatan en yakın araç
  #ondeki(a, i0, oyC) {
    const y = a.yol, c = Math.cos(a.th), s = Math.sin(a.th), lo = a.gec ? Math.min(a.o, a.oh) : a.o, hi = a.gec ? Math.max(a.o, a.oh) : a.o; a.bos = a.duran = 1e9; a.vl = 0; a.on = null; a.gen = 0; a.solB = a.sagB = 9;
    const cis = b => {
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), ile = dx * c + dy * s; if (d > 62 || ile < -a.a - b.a - 1) return;
      let en = 1e9, S = 0, O = 0, T = 0; for (let k = i0; k < Math.min(y.n - 1, i0 + 32); k++) { const ex = b.x - y.x[k], ey = b.y - y.y[k], e = ex * ex + ey * ey; if (e < en) { en = e; T = y.T[k]; const p = Math.cos(T), r = Math.sin(T); S = y.d[k] + ex * p + ey * r; O = ex * r - ey * p; } }
      const f = acf(b.th - T), ca = Math.abs(Math.cos(f)), sa = Math.abs(Math.sin(f)), yan = b.b * ca + b.a * sa, boy = b.a * ca + b.b * sa;
      const mn = b.oyuncu && this.manevra && (Math.cos(f) > 0 || sa > .3), pay = a.b + yan + (mn ? (y.tw[i0] === '1' ? 2.6 : .7) : a.dur > 5 ? .05 : S - a.s < a.a + boy ? (b.oyuncu ? .12 : -.05) : b.oyuncu ? .45 : .14), ac = O < lo ? lo - O : O > hi ? O - hi : 0; if (Math.abs(S - a.s) < a.a + boy + .8) { const u = O - a.o, k = Math.abs(u) - a.b - yan; if (u > 0) a.sagB = Math.min(a.sagB, k); else a.solB = Math.min(a.solB, k); } if (S < a.s || ile < -1) return;
      if (ac > pay) {      // yandan önümüze katılıyorsa (bir buçuk saniye sonra yolumuzda) şimdiden ona göre yavaşlar
        if (b.oyuncu || b.yol === y && Math.abs(b.s - a.s) < 60 || b.v < .8 || d > 26 || S < a.s + 1.5 || Math.abs(f) > 1.7 || b.on === a) return; const X = b.x + Math.cos(b.th) * b.v * 1.5, Y = b.y + Math.sin(b.th) * b.v * 1.5; let e2 = 1e9, o2 = 0, s2 = 0; for (let k = i0; k < Math.min(y.n - 1, i0 + 32); k++) { const ex = X - y.x[k], ey = Y - y.y[k], e = ex * ex + ey * ey; if (e < e2) { e2 = e; const p = Math.cos(y.T[k]), r = Math.sin(y.T[k]); s2 = y.d[k] + ex * p + ey * r; o2 = ex * r - ey * p; } }
        if ((o2 < lo ? lo - o2 : o2 > hi ? o2 - hi : 0) > pay || s2 < a.s + a.a) return;
      }
      if (!b.oyuncu && b.on === a && sa > .3 && b.no > a.no) return; if (!b.oyuncu && a.dur > 7 && b.dur > 5 && sa > .25 && a.no < b.no) return;
      let g = S - a.s - a.a - boy; if (mn) g = Math.max(g - 11, Math.min(g - 1.5, a.v * a.v / 3.4 + 4.2)); if (b.v < .3 && g < a.duran) a.duran = g; if (g < a.bos) { a.bos = g; a.vl = Math.max(0, b.v * Math.cos(f)); a.on = b; a.gen = yan + .75 * a.b + .1 - Math.abs(O - a.o); }
    };
    for (const b of this.arac) if (b !== a && b.yol) cis(b); cis(oyC);
  }
  // göbeğe girerken: dönen araç biz geçmeden girişe varır mı (bizden önce çıkacak olanı beklemez)
  #gobekDolu(a, s, k, oyC) {
    const [cx, cy, R] = GOBEK[k], p = a.yol.nokta(s), ga = Math.atan2(p.y - cy, p.x - cx), iv = .85 + .4 * a.h, v = a.on && a.bos < 12 ? Math.min(a.v, a.vl + .5) : a.v, sure = (Math.sqrt(v * v + 2 * iv * (Math.max(0, s - a.s - a.a) + 5)) - v) / iv + 1.7 - .6 * a.h + (a.o < -1.5 ? .8 : 0);      // sure: araya girip hızlanana dek geçecek süre ve payı
    const dolu = b => { const r = Math.hypot(b.x - cx, b.y - cy); if (r > R + 7 || b.v < .4) return false; const f = acf(ga - Math.atan2(b.y - cy, b.x - cx)); if (b.oyuncu) return f > -.1 && f < 1.25; if (f < -.1 || f > 2) return false; const yol = f * r, z = b.yol.cik.find(q => b.s > q[0] - 60 && b.s < q[1] - 4); if (z && b.lamba === 1 && z[1] - 4 - b.s < yol - 3) return false; return f < .3 || yol / Math.max(b.v, 3) < sure; };
    return this.arac.some(b => b !== a && b.yol && dolu(b)) || dolu(oyC);
  }
  // yavaş gidenin solundan geçer, geçince sağa döner; duranın yanından dolanır
  #seritSec(a, dt, y, i0, oyC, tekte) {
    if ((a.sk -= dt) > 0) return; const d = .25; a.sk = d; if (a.gec || a.hd) return; const serbest = !tekte && this.serbestYer(y, a.s), on = a.on, iste = a.v0 * this.kos.hiz;
    if (on && a.dur > 2.5 && a.dm > 1e8 && a.bos > 3.4 && (on.oyuncu || on.dur > 6) && y.tw[i0] !== '1' && !this.bosalt(y, a.s)) { const h = a.serit ? y.sl[i0] : y.sg[i0]; if (this.onBosluk(a, h, oyC).g > 9 && !this.yaninda(a, h, oyC)) { a.serit ^= 1; a.sollar = a.serit === 0; } return; }
    if (!serbest || y.isik.some(([s, g]) => s > a.s && s - a.s < 60 && g.durum !== 'y')) { a.bk = 0; return; }
    if (a.serit === 1) {
      a.bk = on && a.vl > 1 && a.vl < iste - 2.4 && a.bos < 9 + a.v * 1.9 ? a.bk + d : Math.max(0, a.bk - d); if (a.bk < a.sab || a.tip === 3 || a.tip === 6) return;
      const q = this.onBosluk(a, y.sl[i0], oyC); if ((q.g > 14 + a.v * 1.4 || q.v > a.vl + 1.6 && q.g > 8 + a.v * .8) && !this.yaninda(a, y.sl[i0], oyC)) { a.serit = 0; a.sollar = true; a.bk = -3; } else a.bk = a.sab - 1;
    } else if (a.sollar && (a.bk += d) > 0) { const q = this.onBosluk(a, y.sg[i0], oyC); if ((q.g > 26 + a.v || q.v > a.v + .5 && q.g > 16) && !this.yaninda(a, y.sg[i0], oyC)) { a.serit = 1; a.sollar = false; a.bk = -2; } }
  }
  // yanında araç varken yol ayrımı: soldaki araç göbeği dolanır, sağdaki yakın çıkıştan çıkar; yolları kesişmez
  #ayrim(a, Z, p, oyC) {
    if (Z.length < 2) return Z; const c = Math.cos(a.th), s = Math.sin(a.th); let yan = 0;
    for (const b of [oyC, ...this.arac]) { if (b === a || !b.oyuncu && !b.yol) continue; const dx = b.x - a.x, dy = b.y - a.y, g = dx * s - dy * c; if (Math.abs(dx * c + dy * s) < a.a + b.a + 6 && Math.abs(g) > 1.4 && Math.abs(g) < 5 && Math.cos(b.th - a.th) > .7) yan = Math.sign(g); }
    if (!yan) return Z; const U = Z.map(z => { const k = z.izdusum(p.x, p.y).s, q = z.cik.find(q => q[1] > k && q[1] < k + 150); return q ? q[1] - k : 150; }), h = yan > 0 ? Math.max(...U) : Math.min(...U); return Z.filter((z, i) => Math.abs(U[i] - h) < 4);
  }
  adim(dt, oy) {
    this.t += dt; while (this.arac.length < this.n) this.arac.push({ no: this.arac.length, yol: null, ilk: true, x: 1e6, y: 1e6, a: 2, b: 1, th: 0, tip: 1, v: 0 });
    // oyuncu sol sinyalle kenarda uzun süre beklerse arkadan gelen araç yavaşlayıp yol verir
    if (oy.sinyal < 0 && Math.abs(oy.vx) < .5 && oy.vites !== -1 && oy.motor) { this.bek = (this.bek || 0) + dt; if (this.bek > 6) this.nez = 5; } else { this.bek = 0; this.nez = Math.max(0, (this.nez || 0) - dt); }
    const oyC = { x: oy.x, y: oy.y, th: oy.th, a: 2.03, b: .87, v: oy.vx, oyuncu: true }; this.yaya.adim(dt, oy, this);
    for (const a of this.arac) {
      if (!a.yol) { if (this.r() < .2) this.dogur(a, oy); continue; }
      if (a.s > a.yol.L - 9 && a.yol.sonra.length) { const p = a.yol.nokta(a.s + TUR[a.tip].on), Z = this.#ayrim(a, a.yol.sonra.filter(z => a.a < 2.9 || !(z.udonus || a.a > 3.5 && z.sola)), p, oyC), z = Z[this.r() * Z.length | 0]; if (z) { const q = z.izdusum(a.fx, a.fy), f = z.nokta(q.s).th; a.psi = kis(acf(a.psi + f - p.th), -.6, .6); a.tek = 1e9; a.tut = null; a.yol = z; a.s = q.s - TUR[a.tip].on; a.o = q.o; a.oh = a.o; a.gec = false; a.ist = 0; } }
      // bekleyen araç göz önünde silinmez: öndeyse en az 150 m uzakta olmalı ya da gerçekten kilitlenmiş (45 sn) olmalı
      const uz = Math.hypot(a.x - oy.x, a.y - oy.y), gz = uz < 150 && (a.x - oy.x) * Math.cos(oy.th) + (a.y - oy.y) * Math.sin(oy.th) > -8; if (uz > 280 || a.s > a.yol.L - 6 || (a.dur > (gz ? 70 : 25) && uz > 70) || (a.dur > (gz ? 45 : 18) && a.on && !a.on.oyuncu && uz > (a.dur > 30 && a.on.on === a ? 9 : 30) && a.on.dur > 12)) { this.dogur(a, oy); continue; }
      this.#sur(a, dt, oy, oyC, uz);
    }
  }
  #sur(a, dt, oy, oyC, uz) {
    const y = a.yol, i0 = y.ara(a.s), v = a.v, th0 = a.th, c = Math.cos(a.th), n = Math.sin(a.th), { tut, hiz } = this.kos; this.#ondeki(a, i0, oyC); const on = a.on; let durma = 1e9;
    // istenen hız: kendi temposu, virajın ve kesimin sınırı
    let vh = Math.min(a.v0 * hiz * (1 + .03 * Math.sin(this.t * .21 + a.f)), Math.sqrt(a.yanI * tut ** .643 * y.oku(y.w, a.s + v * .4)), Math.sqrt(y.oku(y.u, a.s + v * .4)));

    // ---- şerit: gideceği çizgi, sinyal, yanı doluysa bekleme (sağa açılır ve hafif yavaşlayıp arkasına girer)
    const dar = (y.ana && a.s > this.yc[0] - 86 && a.s < this.yc[1] + 6) || (y.enaz?.[i0] ?? -9) > -2.8, bz = this.bosalt(y, a.s), tekte = dar || !!bz || y.cik.some(([p, q]) => a.s > p && a.s < q) || y.tw[y.ara(Math.min(y.L - 1, a.s + 68))] === '1'; this.#seritSec(a, dt, y, i0, oyC, tekte);
    let ho = this.kaymaHedef(a, a.s + v * .7), ozel = this.duz, sinyal = 0; if (this.duz) a.tek = a.s; const yeni = a.s >= a.tek && a.s - a.tek < 34; if (yeni) ozel = true; const du = this.#durak(a, dt, y, oy, oyC); if (du) { if (du.o != null) ho = du.o; durma = du.d; sinyal = du.sin; ozel = true; }
    for (const b of this.arac) if (b !== a && b.yol === y && b.bekler && (b.sin > 0 ? b.o < a.o - 1.2 : b.o > a.o + 1.2) && Math.abs(b.o - a.o) < 4.4) { const f = b.s - a.s; if (f > a.a + b.a - 2.5 && f < a.a + b.a + 14 && (b.s < a.s + 6 || !this.arac.some(k => k !== a && k !== b && k.yol === y && k.s > a.s + 2 && k.s < b.s + 1 && Math.abs(k.o - a.o) < 1.4))) vh = Math.min(vh, Math.max(1.2, b.v - .7)); }
    a.bekler = false; const niyet = ho - a.o; let oh = ho, tutan = false; if (Math.abs(niyet) > .55) {
      if (a.tut == null || a.gec) { a.tutS = Math.abs(a.o - y.oku(y.sl, a.s)) < Math.abs(a.o - y.oku(y.sg, a.s)); a.tut = a.o - y.oku(a.tutS ? y.sl : y.sg, a.s); } const kal = () => { tutan = true; return y.oku(a.tutS ? y.sl : y.sg, a.s + v * .4) + kis(a.tut, -.6, a.tutS ? .6 : 2.2); };      // beklerken kendi şeridinde kalır
      const e = this.yaninda(a, ho, oyC, tekte); a.ist += dt; if (Math.abs(niyet) > .9 && !sinyal && !(yeni && Math.abs(niyet) < 2.5 && !y.dar)) sinyal = Math.sign(niyet);
      if (e) { a.gec = false; a.bekler = tekte && a.ist > .7; const fo = niyet < 0 && a.o > 1.4 && e.u < 3 ? 3 - a.o : 0; oh = fo ? Math.min(3, y.sagS[i0] - a.b) : kal(); if (e.f > -3) vh = Math.min(vh, Math.max(1.5, e.b.v - (tekte ? 3 : 1.5))); if (bz && a.o > ho + .9) { const u = a.s + a.a, d = (u < bz[1] + 1 ? bz[1] : bz[2]) - u; if (d > -1 && d < 40) durma = Math.min(durma, Math.max(.01, d)); }      // sol şerit doluysa park alanına varmadan bekler
        if (dar || y.dara) { let u = 1e9; if (y.ana) { if (a.o < -1.1 && a.s < this.yc[0] - 1) u = this.yc[0] - 8; } else for (let k = i0; k < Math.min(y.n, i0 + 24); k++) if (y.dara?.[k] > a.o + .5) { u = y.d[k] - 2; break; } const d = u - a.s - a.a; if (d > -1.5 && d < 45) durma = Math.min(durma, Math.max(.01, d)); } }      // kapanan şeridin sonunda yer açılmasını bekler
      else if (!a.gec && !ozel && a.ist < (tekte ? Math.min(.7, a.sn) : a.sn)) oh = kal(); else a.gec = true;
    } else { a.tut = null; if (Math.abs(niyet) < .3) { a.ist = 0; a.gec = false; } }
    // şeridinin ortasında cetvelle çizilmiş gibi gitmez: kendi alıştığı yerde, hafifçe gezinerek
    const serp = a.sap + a.gez * (Math.sin(a.s * .043 + a.f) + .5 * Math.sin(a.s * .101 + 2 * a.f)); if (!du && !tutan && !(y.dar && a.s > y.dar[0] - 30 && a.s < y.dar[1] + 5)) oh += serp * (uz < 15 ? .25 : dar || bz ? .4 : this.duz ? .6 : 1);

    // ---- duracağı yerler
    // oyuncu şerit değiştirmek için sinyal verince girilecek şeritte arkadan gelen araç yavaşlayıp yer açar
    if (oy.sinyal && oy.vx > 2 && uz < 26 && !y.giris.some(([s]) => Math.abs(s - a.s) < 25)) { const dx = oy.x - a.x, dy = oy.y - a.y, f = dx * c + dy * n, g = (dx * n - dy * c) * oy.sinyal; if (f > 3 && f < 24 && g < -1.5 && g > -4.6 && Math.cos(oy.th - a.th) > .85) vh = Math.min(vh, Math.max(3, oy.vx - 2)); }
    if (this.kapat && y.kavsak != null) { const d = y.kavsak - a.a - a.s; if (d > -1 && d < 45 && d > v * v / 8 - 1 && a.dur < 60) durma = Math.min(durma, Math.max(.01, d)); }
    for (const [s, g] of y.isik) { const d = s - 4.6 - a.a - a.s; if (d < -1.5 || d > 75) { if (a.sari === g) a.sari = null; continue; } if (g.durum === 'y') { a.sari = null; continue; } if (g.durum === 's' && a.sari !== g && d < v * .35 + v * v / 6.4) a.sari = g; if (a.sari === g && (g.durum === 's' || d < v * v / 11)) continue; durma = Math.min(durma, Math.max(.01, d - Math.min(a.pay, Math.max(0, d - .4)))); }      // sarıda rahat duramayacak olan geçer
    for (const z of y.gecit) { const d = z.s - YARI - .5 - a.a - a.s; if (d > -1.4 && d < 50 && this.yaya.trafikte(z, a.o, a.b)) durma = Math.min(durma, Math.max(.01, d)); }      // yaya geçidi
    for (const [s, k] of y.giris) { const d = s - a.a - a.s; if (d > -1 && d < 24 && (v < .3 || d > v * v / 5.5) && this.#gobekDolu(a, s, k, oyC)) durma = Math.min(durma, Math.max(.01, d)); }
    for (const [cx, cy, R] of GOBEK) if (uz < 13 && oy.vx > .5 && Math.hypot(a.x - cx, a.y - cy) < R + 12 && Math.hypot(oy.x - cx, oy.y - cy) < R + 12) { const f = (oy.x - a.x) * c + (oy.y - a.y) * n; if (f > -1 && f < 11) vh = Math.min(vh, Math.max(1.2, oy.vx - 1.6)); }
    if (this.manevra && uz < 70 && Math.abs(oy.vx) < 3 && (oy.x - a.x) * c + (oy.y - a.y) * n > -2 && Math.cos(y.oku(y.T, a.s + uz) - oy.th) > -.2) vh = Math.min(vh, uz < 40 ? 5.2 : 7.5);
    if (this.nez > 0 && uz < 48 && a.dur < 14) { const f = (oy.x - a.x) * c + (oy.y - a.y) * n, g = (oy.x - a.x) * n - (oy.y - a.y) * c; if (f > 9 && g > 1.2 && g < 4.6 && Math.cos(oy.th - a.th) > .6 && (v < .3 || f - 10.5 > v * v / 4.4)) durma = Math.min(durma, Math.max(.01, f - 10.5)); }
    for (const [s, cx, cy, r, u] of y.yolver) { const d = s - a.a - a.s, gelir = b => Math.hypot(b.x - cx, b.y - cy) < r && b.v > .8 && (!u || Math.cos(b.th - a.th) < 0); if (d > -1.5 && d < 20 && a.dur < 14 && (v < .3 || d > v * v / 5.5) && (this.arac.some(b => b !== a && b.yol && b.yol !== y && gelir(b)) || gelir(oyC))) durma = Math.min(durma, Math.max(.01, d)); }

    a.dm = durma;

    // ---- ayaklar: gaz, gazdan çekme, fren
    let ac = v < vh ? a.A * (1 - v / 27) * (1 - (v / Math.max(.5, vh)) ** 4) : -Math.min(2.2, 1.7 * (v - vh));
    let dolan = false; if (on) {      // duranın arkasında durur, gidenle arasını süreyle korur
      const s0 = a.s0 + (on.oyuncu ? 1.2 : 0), g = a.bos; dolan = a.gec && a.vl < .5 && g < 8 && v < 3.4 && Math.abs(oh - a.o) > .4 && a.gen < Math.max(0, g + .75) * .6;      // dolan: duranın yanından geçecek kadar açılabilir
      if (dolan) vh = 2.4, ac = Math.min(ac, 1.2 * (vh - v)); else if (a.vl < .3) durma = Math.min(durma, Math.max(.01, g - (a.gec ? .8 : s0))); else { if (a.duran < 1e8) durma = Math.min(durma, Math.max(.01, a.duran - s0)); const st = s0 + Math.max(0, v * (a.T + (1 - tut) * 1.25) + v * (v - a.vl) / (2 * Math.sqrt(a.A * 2.1))); const dv = v - a.vl, g1 = Math.max(.4, g), al = Math.min(on.iv || 0, a.A), ci = a.vl * dv <= -2 * g1 * al ? v * v * al / Math.max(.1, a.vl * a.vl - 2 * g1 * al) : al - dv * Math.max(0, dv) / (2 * g1), ai = a.A * (1 - (st / Math.max(.3, g)) ** 2); ac = Math.min(ac, ai >= ci ? ai : ci + 1.8 * Math.tanh((ai - ci) / 1.8)); }
    }
    if (durma < 1e8) { const b = v * v / (2 * Math.max(.12, durma)) * 1.2; if (b > a.B || a.iv < -.35 && b > .3) a.frb = true; else if (v < .05 || b < .2) a.frb = false; if (a.frb) ac = Math.min(ac, -b); else if (b > a.B * .5) ac = Math.min(ac, -.3); if (durma < .5) ac = Math.min(ac, v > .05 ? -.7 : 0); } else a.frb = false;
    if (uz < 36 && !(dolan && Math.abs(oy.vx) < .5)) { const t = this.tehlike(a, oy); if (t >= 0) ac = Math.min(ac, v > .1 ? -kis(v * v / (2 * Math.max(.4, v * t - .8)) * 1.15, 2, 8) : 0); }
    const T = TUR[a.tip]; if (a.vs > 0) { a.vs -= dt; ac = Math.min(ac, -.15); } else if (a.iv > .4 && v > T.vit[a.vit - 1]) { a.vit++; a.vs = T.ara; } else if (a.vit > 1 && v < T.vit[a.vit - 2] * .6) a.vit--;      // vites geçerken itiş kesilir
    if (v === 0) { if (ac > a.A * .4) { a.tp -= dt; if (a.tp > 0) ac = 0; } else { ac = 0; a.tp = a.tepki * (on && a.bos < 7 ? .8 : 1.25 - .5 * a.h); } }      // önü açılınca kalkana dek geçen süre
    ac = Math.max(-8, ac); const hd = ac < a.iv ? (ac < -4 ? 60 : ac < -2.4 ? 11 : 3.6) : a.iv < -.2 ? 5.5 : a.jk; a.iv += kis(ac - a.iv, -hd * dt, hd * dt); a.v = v + a.iv * dt; if (a.v <= 0 || ac <= 0 && a.v < .07) { a.v = 0; a.iv = 0; } a.dur = a.v < .3 ? a.dur + dt : 0; if (a.v === 0 && v > 0) a.tepki = .45 + this.r() * .55;
    const bas = a.v < .05 ? !(a.birak && a.dur > 4) : ac < -.55 || a.fren && ac < -.25; a.ft = bas ? .28 : a.ft - dt; a.fren = bas || a.ft > 0;

    // ---- direksiyon: ön dingil çizgiye yumuşakça yanaşır, arka dingil onu izler
    const L = T.on - T.ar, sf = a.s + T.on, K = y.oku(y.K, sf), Ki = y.oku(y.K, sf + 2.5); oh = Math.min(oh + kis(Ki * L * L * .22, -.7, .7), y.oku(y.sagS, sf) - a.b); oh = kis(oh, a.solB > .3 ? a.o - a.solB + .3 : a.o + Math.min(.4, .3 - a.solB), Math.max(a.o - .3, a.o + a.sagB - .3)); a.oh = oh; const e = oh - a.o, zor = tekte && Math.abs(e) > 1.2, am = zor ? 1.35 : .85, vy = Math.sign(e) * Math.min(zor ? 1.5 : 1.15, Math.sqrt(1.1 * am * Math.abs(e)), Math.abs(e) / .9), eg = dolan ? .54 : .3, ps = a.v < .05 && !a.gec ? a.psi : Math.asin(kis(vy / Math.max(a.v, Math.abs(e) > .5 ? .5 : 3), -eg, eg)), hr = Math.min(.55, (Math.abs(a.psi) > .05 && (ps - a.psi) * a.psi < 0 ? 2 : am) / Math.max(a.v, .5));
    a.pv += kis(kis((ps - a.psi) / .28, -hr, hr) - a.pv, -hr / .28 * dt, hr / .28 * dt); a.psi = kis(a.psi + a.pv * dt, -.6, .6); const sp = Math.sin(a.psi), ds = a.v * dt; a.s += ds * Math.cos(a.psi) / Math.max(.45, 1 + K * a.o); a.o += ds * sp; a.kay = a.v * sp;
    const f = y.nokta(a.s + T.on, a.o), rx = a.fx - L * c, ry = a.fy - L * n; a.th = Math.atan2(f.y - ry, f.x - rx); a.fx = f.x; a.fy = f.y; a.x = f.x - T.on * Math.cos(a.th); a.y = f.y - T.on * Math.sin(a.th); a.kir += kis(kis(acf(f.th - a.psi - a.th), -DON, DON) - a.kir, -2.4 * dt, 2.4 * dt); a.don += ds / T.R;

    // ---- gövde: frende öne, virajda dışa yatar; durunca bir kez geri yaylanır
    const [kp, kr, sert, son] = T.yay, ay = kis(a.v * acf(a.th - th0) / dt, -5, 5), pz = Math.min(1, a.v / 7) * (dar || y.enaz && y.enaz[i0] > -4 ? 2.6 : 1) * (.35 + .65 * Math.sin(a.s * .071 + a.f) ** 2) * Math.sin(a.s * .39 + 3 * a.f), q1 = a.s * .83 + a.f, q2 = a.s * .47 + 2 * a.f; a.gpv += ((kis(a.iv * kp, -.042, .024) + pz * .001 * Math.sin(q1 * 1.7) - a.gp) * sert - a.gpv * son) * dt; a.gp += a.gpv * dt; a.grv += ((kis(ay * kr, -.055, .055) + pz * .0014 * Math.sin(q2 * 2.3) - a.gr) * sert - a.grv * son) * dt; a.gr += a.grv * dt; a.gy = pz * .004 * Math.sin(q1 + q2);

    // ---- sinyal: dönüşten ve göbekten çıkmadan önce, şerit değiştirirken; her aracın kendi ritminde yanıp söner
    if (!sinyal) for (const [p, q, yn, pay] of y.goster) if (a.s > p - a.h * 6 && a.s < q && a.gost < pay) sinyal = yn; if (!sinyal && a.sin && a.st < a.per * 2.6 && a.sin !== 2) sinyal = a.sin; if (sinyal !== a.sin) { a.sin = sinyal; a.st = 0; } else a.st += dt; a.lamba = a.sin; a.lam = a.sin && a.st % a.per < a.per * .52 ? a.sin : 0;
  }
  // minibüs ve otobüs durağa yanaşır: sağa sinyal, cebe giriş, yolcu alma (dörtlüler), sola sinyal, boşlukta yola çıkış
  #durak(a, dt, y, oy, oyC) {
    const z = a.hd; if (!z) { if ((a.tip !== 4 && a.tip !== 6) || !a.yanas) return null; for (const q of y.durak) { const d = q[0] - a.s; if (d < 34 || d > 80 || q[2] === a.sonD) continue; if (Math.hypot(oy.x - y.x[y.ara(q[0])], oy.y - y.y[y.ara(q[0])]) < 34 && Math.abs(oy.vx) < 2) continue; if (a.o < y.oku(y.sg, a.s) - 1) { a.serit = 1; continue; } a.hd = { q, t: 0, sure: a.tip === 6 ? 12 : 7 + 6 * a.gost, asama: 0 }; a.sonD = q[2]; } return null; }
    const [s, bor] = z.q, d = s - a.s, o = bor - a.b - .32; if (z.asama === 0) { if (d > 27) return { o: null, d: 1e9, sin: 1 }; if (a.v === 0 && d < 1.5) { z.asama = 1; } return { o: d < 27 ? o : null, d: Math.max(.01, d), sin: 1 }; }
    if (z.asama === 1) { if ((z.t += dt) > z.sure) { z.asama = 2; z.t = 0; } return { o, d: .01, sin: 2 }; }
    z.t += dt; const ho = y.oku(y.sg, a.s), e = this.yaninda(a, ho, oyC); if (z.asama === 2) { if (z.t < 1.8 || e) return { o, d: .01, sin: -1 }; z.asama = 3; } if (Math.abs(a.o - ho) < .5) { a.hd = null; a.serit = 1; return null; } return { o: ho, d: 1e9, sin: -1 };
  }
}
