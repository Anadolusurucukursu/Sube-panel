// Çevre trafiği: gerçek yollar üzerinde ilerleyen, öndekini takip eden, ışıkta duran, göbekte yol veren araçlar.
import { Yol, BOYUT } from './harita.js';
import { Yayalar, YARI } from './yaya.js';
export const GOBEK = [[6, -289, 19], [-10, 377, 27.5], [425, 274, 27.5]];
// [durma x, y, yön, bakılan bölge x, y, yarıçap, yalnız bu yol: refüj aralığından U dönüşü, karşıdan gelene yol verir]
export const KATILIM = [[-364.5, -438, -1.45, -338, -449, 24], [-577, -440, 2.6, -597, -462, 20], [-84, -90, .5, -76, -52, 22], [-578.8, -184.9, 1.48, -583, -155, 26, 11], [-526.4, 231.4, 2.93, -539.4, 215, 21]];
export const DAR = { o: -.05, bas: 590, son: 717 };      // Oğuzhan Sokak sınav alanı: gidiş yönünün dubalardan uzak çizgisi ve kesimi (güzergâh metresi)
const acf = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Trafik {
  constructor(H, W, n = 22, tohum = 5) {
    const ilkTohum = tohum; this.H = H; this.r = () => { tohum = (tohum * 16807) % 2147483647; return tohum / 2147483647; }; this.t = 0; this.zorla = 0;
    this.yollar = W.paths.map((p, k) => { const y = new Yol(p.p); y.tw = p.w; y.no = k; y.ana = k === 0; return y; });
    this.isik = W.signals.map((g, i) => ({ ...g, i, faz: i * 11, durum: 'y' }));
    for (const y of this.yollar) {
      y.isik = []; for (const g of this.isik) { const q = y.izdusum(g.p[0], g.p[1]); if (q.uzak < 3 && Math.cos(y.nokta(q.s).th - Math.atan2(g.t[1], g.t[0])) > .8) y.isik.push([q.s, g]); }
      y.giris = []; GOBEK.forEach(([cx, cy, R], k) => { let ic = true; for (let i = 0; i < y.n; i++) { const d = Math.hypot(y.x[i] - cx, y.y[i] - cy), v = d < R + 6; if (v && !ic) y.giris.push([y.d[i] - 3, k]); ic = v; } });
      // şerit ortaları (yolun çizgisine göre): sg sağdaki sürüş şeridi, sl solu. Güzergâhla aynı giden yolda güzergâhın şeritleri; iki şeritli yolda çizginin iki yanı
      { y.sg = new Float32Array(y.n); y.sl = new Float32Array(y.n); const G = new Float32Array(y.n), L = new Float32Array(y.n); let q = null; for (let i = 0; i < y.n; i++) { if (q || i % 4 === 0) { q = q ? H.rota.izdusum(y.x[i], y.y[i], q.s, 10, 14) : H.rota.izdusum(y.x[i], y.y[i]); if (q.uzak > 2.4 || Math.cos(y.yon(i) - H.rota.nokta(q.s).th) < .9) q = null; } const h4 = W.serit.halka?.length && Math.hypot(y.x[i] - GOBEK[2][0], y.y[i] - GOBEK[2][1]) < 29.5; if (h4) { G[i] = 0; L[i] = -2.95; continue; } const m = q ? H.orta(q.s) - q.o : 0; G[i] = y.tw[i] === '2' ? m + 1.5 : m; L[i] = y.tw[i] === '2' ? m - 1.5 : m - (q ? H.seritEni(q.s) : 2.92); }
        for (let i = 0; i < y.n; i++) { let a = 0, b = 0, n = 0; for (let k = Math.max(0, i - 6); k <= Math.min(y.n - 1, i + 6); k++) { a += G[k]; b += L[k]; n++; } y.sg[i] = a / n; y.sl[i] = b / n; } }
      // göbekten çıkacak araç önce dış şeride geçer; ilk sağdan dönecek olan daha girmeden sağ şeride geçer. cik: [başı, sonu]
      y.cik = []; for (const [cx, cy, R] of GOBEK) { let g = null; for (let i = 0; i < y.n; i++) { const ic = Math.hypot(y.x[i] - cx, y.y[i] - cy) < R + 6; if (ic) g ??= y.d[i]; else if (g != null) { y.cik.push([y.d[i] - g < 45 ? g - 42 : y.d[i] - 36, y.d[i] + 4]); g = null; } } }
      // U dönüşü ve L park boyunca yol daralır: gidiş yönü dubaların soluna, karşı yön kendi sağına toplanır. dar: [başı, sonu, yanal konum]
      for (let i = 0; i < y.n; i += 2) { const q = H.rota.izdusum(y.x[i], y.y[i], 654, 70, 70); if (q.uzak > 4 || q.s < DAR.bas || q.s > DAR.son) continue; const karsi = Math.cos(y.yon(i) - H.rota.nokta(q.s).th) < 0; y.dar ??= [y.d[i] - (karsi ? 18 : 26), 0, karsi ? q.o + 3.1 : DAR.o - q.o]; y.dar[1] = y.d[i]; }
      // U dönüşünden çıkan oyuncuya yol verirken kavşaktan önce beklenen yer
      for (const [s, yn] of [[576, 1], [644, -1]]) { const p = H.rota.nokta(s), q = y.izdusum(p.x, p.y); if (q.uzak < 4 && Math.cos(y.nokta(q.s).th - p.th) * yn > .8) y.kavsak = q.s; }
      // paralel parkın hemen yanındaki şerit araçlara kapalı: göbekten çıkan araç cepten önce sol şeride geçer, alan bitince yayılır. bosalt: [başı, bekleme yeri, alanın başı, sonu]
      const P = W.bays.paralel, Pm = H.rota.nokta(P.bas), Ps = Math.max(...P.es) + P.s1 - P.s0; for (let i = 0; i < y.n; i++) { if (Math.hypot(y.x[i] - Pm.x, y.y[i] - Pm.y) > 90) continue; const q = H.rota.izdusum(y.x[i], y.y[i], P.bas, 64, 72); if (q.uzak > 2 || q.s < P.bas - 62 || q.s > Ps + 22 || Math.cos(y.yon(i) - H.rota.nokta(q.s).th) < .8) continue; const b = y.bosalt ??= [y.d[i], 0, 0, 0]; if (q.s < P.bas - 22) b[1] = y.d[i]; if (q.s < P.bas - 6) b[2] = y.d[i]; b[3] = y.d[i]; }
      // tali yoldan katılım: durma noktası ve bakılacak bölge
      y.yolver = []; for (const [px, py, th, cx, cy, r, no] of KATILIM) { if (no != null && no !== y.no) continue; const q = y.izdusum(px, py); if (q.uzak < 5 && Math.cos(y.nokta(q.s).th - th) > .8) { y.yolver.push([q.s, cx, cy, r, no != null]); if (no != null) y.udonus = q.s; } }
    }
    // yol çalışması: karşı yön, bize ayrılan şeridi boş bırakır. enaz: yolun her noktasında en az bu kadar sağdan gidilir (daralmadan 36 m önce başlar)
    const G = W.gecis, son = G.s0 + G.o.length - 1; for (const y of this.yollar) { const E = new Float32Array(y.n).fill(-9); let var_ = false; for (let i = 0; i < y.n; i++) { const q = H.rota.izdusum(y.x[i], y.y[i], 2100, 130, 170); if (q.uzak > 32 || q.o > -4 || q.s < G.s0 + 6 || q.s > son + 45 || Math.cos(y.yon(i) - H.rota.nokta(q.s).th) > 0) continue; E[i] = q.o - H.kayma(Math.min(q.s, son - 1), 'd') + 2; var_ ||= E[i] > -3; } if (var_) { for (let i = 0; i < y.n; i++) for (let k = 1; k < 19 && i + k < y.n; k++) E[i] = Math.max(E[i], E[i + k]); y.enaz = E; } }
    // ucu başka bir yolun üstünde biten yol: araç orada kaybolmaz, o yola geçip devam eder
    for (const y of this.yollar) { const p = y.nokta(y.L - 5); y.sonra = this.yollar.filter(z => { if (z === y) return false; const q = z.izdusum(p.x, p.y); return q.uzak < (z.udonus ? 3.2 : 1.6) && Math.cos(z.nokta(q.s).th - p.th) > .93 && z.L - q.s > 120; }); if (y.sonra.some(z => z.udonus)) y.sola = y.L - 75; }      // sola: ucunda U dönüşü var, araçlar önceden sol şeride geçer
    this.top = this.yollar.reduce((a, y) => a + y.L, 0); this.arac = []; this.n = n; this.yaya = new Yayalar(H, this, ilkTohum);
  }
  isikGuncelle(dt, oyS, zorla) {         // yeşil 20, sarı 3, kırmızı 16, kırmızı+sarı 2
    this.oyS = oyS;
    for (const g of this.isik) {
      g.faz = (g.faz + dt) % 41; if (zorla === g.i && g.durum === 'y') g.faz = 20; const f = g.faz; g.durum = f < 20 ? 'y' : f < 23 ? 's' : f < 39 ? 'k' : 'ks';
    }
  }
  // sireni duyan araç: 1 aynı yönde önde, 2 karşıdan geliyor (ikisi de sağa yanaşıp yavaşlar), 3 yandan geliyor (bekler)
  yolAc(a) {
    const A = this.amb; if (!A) return 0; const dx = a.x - A.x, dy = a.y - A.y; if (dx * dx + dy * dy > 6400) return 0; const c = Math.cos(A.th), s = Math.sin(A.th), f = dx * c + dy * s, g = Math.abs(dx * s - dy * c), k = Math.cos(a.th - A.th);
    const y = a.yol, i = y.ara(a.s); if (k > .6) return f > -8 && f < 75 && g < 14 && !(y.dar && a.s > y.dar[0] && a.s < y.dar[1]) && !(y.ana && a.s > 1900 && a.s < 2216) && !this.bosalt(a) && !y.cik.some(([p, q]) => a.s > p - 8 && a.s < q) && !GOBEK.some(([x, z, R]) => Math.hypot(a.x - x, a.y - z) < R + 16) ? 1 : 0;      // dar yerde yanaşacak yer yok, yoluna devam eder
    if (k < -.6) return f > -4 && f < 60 && g < 9 && y.tw[i] === '1' ? 2 : 0; return f > 2 && f < 50 && g > 5 && g < 30 && (A.x - a.x) * Math.cos(a.th) + (A.y - a.y) * Math.sin(a.th) > 0 ? 3 : 0;
  }
  kaymaHedef(a) {                        // bulunduğu kesimde hangi şerit çizgisinde gider (iki yönlü yola girmeden önce sağa toplanır)
    const y = a.yol, i = y.ara(a.s), sag = y.sg[i], sol = y.sl[i]; if (a.ac && a.ac < 3) return y.tw[i] === '1' ? 2.95 : sag + .9; if (y.dar && a.s > y.dar[0] && a.s < y.dar[1]) return y.dar[2]; const tek = u => y.tw[y.ara(Math.min(y.L - 1, a.s + u))] === '1'; if (tek(0) || tek(30)) return 2.1; if (tek(68)) return sag; if (y.cik.some(([p, q]) => a.s > p && a.s < q)) return sag; if (this.bosalt(a) || (y.sola && a.s > y.sola)) return sol; if (y.udonus && a.s < y.udonus + 26) return 0; if (y.ana && a.s > 1925 && a.s < 2212) return .1; return Math.max(a.serit ? sag : sol, y.enaz ? y.enaz[i] : -9);
  }
  bosalt(a) { const b = a.yol.bosalt; return b && a.s > b[0] && a.s < b[3] ? b : null; }   // paralel park alanının yanında mı
  dogur(a, oy) {
    for (let k = 0; k < 14; k++) {
      let u = this.r() * this.top, y = this.yollar[0]; for (const q of this.yollar) { if (u < q.L) { y = q; break; } u -= q.L; }
      if (u > y.L - 30) continue; const p = y.nokta(u), d = Math.hypot(p.x - oy.x, p.y - oy.y); if (d < (a.ilk ? 45 : 130) || d > 260) continue;
      const on = Math.cos(oy.th) * (p.x - oy.x) + Math.sin(oy.th) * (p.y - oy.y); if (!a.ilk && d < 190 && on > 0 && d < 150) continue;
      const m = this.r(); a.tip = m < .3 ? 0 : m < .62 ? 1 : m < .78 ? 2 : m < .88 ? 5 : m < .95 ? 4 : m < .985 ? 3 : 6; if ((a.tip === 3 || a.tip === 6) && (y.tw[y.ara(u)] === '1' || y.udonus || y.sola)) a.tip = 2;      // kamyon ve otobüs dar sokağa girmez, refüj aralığından U dönüşü yapmaz
      [a.a, a.b] = BOYUT[a.tip]; a.yol = y; a.s = u; a.serit = this.r() < .5 ? 0 : 1; a.o = this.kaymaHedef(a); const q = y.nokta(u, a.o);
      if (this.arac.some(b => b !== a && b.yol && Math.hypot(b.x - q.x, b.y - q.y) < 16)) continue;
      a.v0 = 9.5 + this.r() * 4; a.v = a.v0 * .8; a.renk = this.r() * 8 | 0; a.dur = 0; a.x = q.x; a.y = q.y; a.th = q.th; a.fren = false; a.ilk = false; a.don = 0; a.yeni = true; a.sin = 0; return;
    }
    a.yol = null; a.x = 1e6; a.y = 1e6; a.a = 2; a.b = 1; a.th = 0; a.tip = 1;
  }
  // oyuncunun aracıyla kısa süre içinde kesişecek mi (oyuncu yanında ya da önündeyse)
  tehlike(a, oy, i0) {
    const c = Math.cos(a.th), s = Math.sin(a.th), dx = oy.x - a.x, dy = oy.y - a.y, f = dx * c + dy * s, g = dx * s - dy * c; if (f < -1.6 || f > 30) return false;
    const v = Math.max(a.v, 1.2), ov = oy.vx, ot = oy.th, A = a.a + .35, B = a.b + .32;
    for (let t = 0; t < 1.5; t += .25) {
      const q = a.yol.nokta(a.s + v * t, a.o), ox = oy.x + Math.cos(ot + oy.r * t * .5) * ov * t, oy2 = oy.y + Math.sin(ot + oy.r * t * .5) * ov * t, th = ot + oy.r * t, X = ox - q.x, Y = oy2 - q.y; if (X * X + Y * Y > 60) continue;
      let ayri = false; for (const e of [q.th, q.th + Math.PI / 2, th, th + Math.PI / 2]) { const ex = Math.cos(e), ey = Math.sin(e), ra = A * Math.abs(Math.cos(q.th - e)) + B * Math.abs(Math.sin(q.th - e)), rb = 2.03 * Math.abs(Math.cos(th - e)) + .87 * Math.abs(Math.sin(th - e)); if (Math.abs(X * ex + Y * ey) > ra + rb) { ayri = true; break; } }
      if (!ayri) return t < .01 && Math.abs(g) > a.b + .75 && f < 1 ? false : true;
    }
    return false;
  }
  // şerit kaydırırken süpüreceği aralıkta biri var mı; en yakınını döndürür. zor: yol daraldığı için geçmek zorunda
  yaninda(a, h, oyC, zor) {
    const q = a.yol.nokta(a.s, 0), c = Math.cos(q.th), s = Math.sin(q.th), d = Math.sign(h - a.o), gen = Math.abs(h - a.o); let en = null;
    const bak = b => {
      const dx = b.x - q.x, dy = b.y - q.y; if (dx * dx + dy * dy > 2500 || Math.cos(b.th - q.th) < .3) return; const f = dx * c + dy * s, u = (dx * s - dy * c - a.o) * d; if (u < 1 || u > gen + a.b + b.b + .5) return;
      const boy = a.a + b.a, hiz = Math.max(0, b.v - a.v) * 2, arka = zor && b.tip !== 7 ? boy + (b.oyuncu ? 3 + hiz : 1.5) : b.oyuncu ? 14 + Math.max(0, b.v) * 2 : boy + 3 + hiz; if (f > -arka && f < (b.oyuncu ? 12 : boy + 3) && (!en || Math.abs(f) < Math.abs(en.f))) en = { b, f, u };
    };
    for (const b of this.arac) if (b !== a && b.yol) bak(b); bak(oyC); return en;
  }
  adim(dt, oy) {
    this.t += dt; while (this.arac.length < this.n) this.arac.push({ no: this.arac.length, yol: null, ilk: true, x: 1e6, y: 1e6, a: 2, b: 1, th: 0, tip: 1, v: 0 });
    // oyuncu sol sinyalle kenarda uzun süre beklerse arkadan gelen araç yavaşlayıp yol verir
    if (oy.sinyal < 0 && Math.abs(oy.vx) < .5 && oy.vites !== -1 && oy.motor) { this.bek = (this.bek || 0) + dt; if (this.bek > 6) this.nez = 5; } else { this.bek = 0; this.nez = Math.max(0, (this.nez || 0) - dt); }
    const oyC = { x: oy.x, y: oy.y, th: oy.th, a: 2.03, b: .87, v: oy.vx, oyuncu: true }; this.yaya.adim(dt, oy, this);
    for (const a of this.arac) {
      if (a.tip === 7) continue;         // ambulansı egitmen.js yürütür
      if (!a.yol) { if (this.r() < .2) this.dogur(a, oy); continue; }
      if (a.s > a.yol.L - 9 && a.yol.sonra.length) { const y = a.yol, p = y.nokta(a.s), Z = y.sonra.filter(z => a.a < 3.5 || !(z.udonus || z.sola)), z = Z[this.r() * Z.length | 0]; if (z) { const q = z.izdusum(p.x, p.y); a.yol = z; a.s = q.s; a.o += q.o; } }
      // bekleyen araç göz önünde silinmez: öndeyse en az 150 m uzakta olmalı ya da gerçekten kilitlenmiş (45 sn) olmalı
      const uz = Math.hypot(a.x - oy.x, a.y - oy.y), gz = uz < 150 && (a.x - oy.x) * Math.cos(oy.th) + (a.y - oy.y) * Math.sin(oy.th) > -8; if (!a.emir && uz > 280 || a.s > a.yol.L - 6 || (a.dur > (gz ? 70 : 25) && uz > 70) || (a.dur > (gz ? 45 : 18) && a.on && !a.on.oyuncu && uz > (a.dur > 30 && a.on.on === a ? 9 : 30) && a.on.dur > 12)) { this.dogur(a, oy); continue; }
      const y = a.yol, i0 = y.ara(a.s); let bos = 1e9, vl = 0, on = null;
      // önündeki cisimler
      const cis = b => {
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d > 48) return; const c = Math.cos(a.th), s = Math.sin(a.th); if (dx * c + dy * s < -1) return;
        let en = 1e9, S = 0, O = 0, T = 0; for (let k = i0; k < Math.min(y.n - 1, i0 + 24); k++) { const ex = b.x - y.x[k], ey = b.y - y.y[k], e = ex * ex + ey * ey; if (e < en) { en = e; T = y.yon(k); const f = ex * Math.cos(T) + ey * Math.sin(T); S = y.d[k] + f; O = ex * Math.sin(T) - ey * Math.cos(T); } }
        const f = acf(b.th - T), ca = Math.abs(Math.cos(f)), sa = Math.abs(Math.sin(f)), yan = b.b * ca + b.a * sa, boy = b.a * ca + b.b * sa, hedef = a.o;
        const mn = b.oyuncu && this.manevra && (Math.cos(f) > 0 || sa > .3); if (Math.abs(O - hedef) > a.b + yan + (mn ? (y.tw[i0] === '1' ? 2.6 : .7) : a.dur > 5 ? .05 : b.oyuncu ? .45 : .3)) return; if (S < a.s) return;
        if (!b.oyuncu && b.on === a && sa > .3 && b.no > a.no) return; if (!b.oyuncu && a.dur > 7 && b.dur > 5 && sa > .25 && a.no < b.no) return;
        const g = S - a.s - a.a - boy - (mn ? 11 : 0); if (g < bos) { bos = g; vl = Math.max(0, b.v * Math.cos(f)); on = b; }
      };
      for (const b of this.arac) if (b !== a && b.yol) cis(b); cis(oyC); a.on = on;
      a.ac = this.yolAc(a); let vh = a.emir?.vh ?? a.v0; if (a.ac) vh = Math.min(vh, a.ac === 3 ? .1 : a.ac === 2 ? 3 : 4); const k6 = Math.min(y.n - 1, i0 + 6), ev = Math.abs(acf(y.yon(k6) - y.yon(i0))); vh = Math.min(vh, Math.sqrt(2.1 * 12 / Math.max(.02, ev))); if (y.ana && a.s > 1930 && a.s < 2240) vh = Math.min(vh, 8); if (y.dar && a.s > y.dar[0] && a.s < y.dar[1]) vh = Math.min(vh, 7.5);
      // şerit kaydırma: yanı doluysa sinyalle bekler, sağa açılır ve hafif yavaşlayıp arkasına girer
      const dar = (y.ana && a.s > 1900 && a.s < 2212) || (y.enaz?.[i0] ?? -9) > -2.8, bz = this.bosalt(a); let durma = 1e9; if (dar && !y.ana) vh = Math.min(vh, 9); const tekte = dar || !!bz || y.cik.some(([p, q]) => a.s > p && a.s < q) || y.tw[y.ara(Math.min(y.L - 1, a.s + 68))] === '1', ho = this.kaymaHedef(a), niyet = ho - a.o; let fo = niyet; if (Math.abs(niyet) > .5) { const e = this.yaninda(a, ho, oyC, tekte); if (e) { fo = niyet < 0 && a.o > 1.4 && e.u < 3 ? 3 - a.o : 0; if (e.f > -3) vh = Math.min(vh, Math.max(1.5, e.b.v - (tekte ? 3 : 1.5))); if (bz && a.o > ho + .9) { const u = a.s + a.a, d = (u < bz[1] + 1 ? bz[1] : bz[2]) - u; if (d > -1 && d < 40) durma = Math.max(.01, d); } } }      // sol şerit doluysa park alanına varmadan bekler
      // oyuncu şerit değiştirmek için sinyal verince girilecek şeritte arkadan gelen araç yavaşlayıp yer açar
      if (oy.sinyal && oy.vx > 2 && uz < 26 && !y.giris.some(([s]) => Math.abs(s - a.s) < 25)) { const c = Math.cos(a.th), n = Math.sin(a.th), dx = oy.x - a.x, dy = oy.y - a.y, f = dx * c + dy * n, g = (dx * n - dy * c) * oy.sinyal; if (f > 3 && f < 24 && g < -1.5 && g > -4.6 && Math.cos(oy.th - a.th) > .85) vh = Math.min(vh, Math.max(3, oy.vx - 2)); }
      if (this.kapat && y.kavsak != null) { const d = y.kavsak - a.a - a.s; if (d > -1 && d < 45 && d > a.v * a.v / 8 - 1 && a.dur < 60) durma = Math.min(durma, Math.max(.01, d)); }
      for (const [s, g] of y.isik) { const d = s - 4.6 - a.a - a.s; if (d > -1.5 && d < 60 && (g.durum === 'k' || g.durum === 'ks' || (g.durum === 's' && d > a.v * a.v / 7))) durma = Math.min(durma, Math.max(.01, d)); }
      for (const z of y.gecit) { const d = z.s - YARI - .5 - a.a - a.s; if (d > -1.4 && d < 50 && this.yaya.trafikte(z, a.o, a.b)) durma = Math.min(durma, Math.max(.01, d)); }      // yaya geçidi
      for (const [s, k] of y.giris) { const d = s - a.a - a.s; if (d > -1 && d < 22) { const [cx, cy, R] = GOBEK[k], ga = Math.atan2(y.nokta(s).y - cy, y.nokta(s).x - cx); const dolu = b => { const r = Math.hypot(b.x - cx, b.y - cy); if (r > R + 7) return false; const f = acf(ga - Math.atan2(b.y - cy, b.x - cx)); return f > -.1 && f < 1.25 && b.v > .4; }; if (this.arac.some(b => b !== a && b.yol && dolu(b)) || dolu(oyC)) durma = Math.min(durma, Math.max(.01, d)); vh = Math.min(vh, 6.5); } }
      for (const [cx, cy, R] of GOBEK) if (Math.hypot(a.x - cx, a.y - cy) < R + 12 && Math.hypot(oy.x - cx, oy.y - cy) < R + 12 && uz < 13 && oy.vx > .5) { const f = (oy.x - a.x) * Math.cos(a.th) + (oy.y - a.y) * Math.sin(a.th); if (f > -1 && f < 11) vh = Math.min(vh, Math.max(1.2, oy.vx - 1.6)); }
      if (this.nez > 0 && uz < 48 && a.dur < 14) { const c = Math.cos(a.th), n = Math.sin(a.th), f = (oy.x - a.x) * c + (oy.y - a.y) * n, g = (oy.x - a.x) * n - (oy.y - a.y) * c; if (f > 9 && g > 1.2 && g < 4.6 && Math.cos(oy.th - a.th) > .6) durma = Math.min(durma, Math.max(.01, f - 10.5)); }
      for (const [s, cx, cy, r, u] of y.yolver) { const d = s - a.a - a.s, gelir = b => Math.hypot(b.x - cx, b.y - cy) < r && b.v > .8 && (!u || Math.cos(b.th - a.th) < 0); if (d > -1.5 && d < 20) { vh = Math.min(vh, 5); if (a.dur < 14 && (this.arac.some(b => b !== a && b.yol && b.yol !== y && gelir(b)) || gelir(oyC))) durma = Math.min(durma, Math.max(.01, d)); } }
      const idm = (g, v) => { const s0 = 2.2, st = s0 + Math.max(0, a.v * 1.3 + a.v * (a.v - v) / (2 * Math.sqrt(1.6 * 2.4))); return (st / Math.max(.3, g)) ** 2; };
      let ac = 1.6 * (1 - (a.v / Math.max(.5, vh)) ** 4 - Math.max(bos < 1e8 ? idm(bos, vl) : 0, durma < 1e8 ? idm(durma + 1.4, 0) : 0)); ac = Math.max(-8, ac);
      if (a.emir?.dur) ac = Math.min(ac, a.v > .1 ? -7.5 : 0);      // eğitmen istedi: aniden durur
      if (uz < 34 && this.tehlike(a, oy, i0)) ac = Math.min(ac, a.v > .1 ? -7.5 : 0);
      a.v = Math.max(0, a.v + ac * dt); a.fren = ac < -.7 || a.v < .3; a.dur = a.v < .3 ? a.dur + dt : 0; if (ac < -4.5 && on === oyC) this.sertFren = a;
      // uzun süre duran bir aracın arkasında kalınca yan şeride geç
      if (on && a.dur > 2.5 && durma > 1e8 && !bz && (on.oyuncu || on.dur > 6) && y.tw[i0] !== '1') { const h = a.serit ? y.sl[i0] : y.sg[i0]; if (!this.arac.some(b => b !== a && b.yol === y && Math.abs(b.o - h) < 1.6 && b.s > a.s - 14 && b.s < a.s + 14) && !this.yaninda(a, h, oyC)) { a.serit ^= 1; a.dur = 0; } }
      a.s += a.v * dt; a.kay = Math.max(-1, Math.min(1, fo)) * Math.min(1, a.v / 4) * 1.1; if (a.dur === 0 && Math.abs(fo) > .4 && a.v < 1.5) a.kay += Math.sign(fo) * .8; a.o += a.kay * dt;
      a.sin = Math.abs(niyet) > .5 ? Math.sign(niyet) : ev > .3 && y.giris.length === 0 ? -Math.sign(acf(y.yon(k6) - y.yon(i0))) : 0;
      // ön ve arka dingil yolun üstünde: gövde dönüşte arkasını dışarı savurmaz, içeriden keser
      const w = a.a * .63, f = y.nokta(Math.min(y.L, a.s + w), a.o), k = y.nokta(Math.max(0, a.s - w), a.o); a.x = (f.x + k.x) / 2; a.y = (f.y + k.y) / 2; a.th = Math.atan2(f.y - k.y, f.x - k.x); a.don += a.v * dt / .31;
    }
  }
}
