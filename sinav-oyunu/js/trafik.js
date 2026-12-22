// Çevre trafiği: gerçek yollar üzerinde ilerleyen, öndekini takip eden, ışıkta duran, göbekte yol veren araçlar.
import { Yol, BOYUT } from './harita.js';
export const GOBEK = [[6, -289, 19], [-10, 377, 27.5], [425, 274, 27.5]];
// [durma x, y, yön, bakılan bölge x, y, yarıçap, yalnız bu yol: refüj aralığından U dönüşü, karşıdan gelene yol verir]
export const KATILIM = [[-364.5, -438, -1.45, -338, -449, 24], [-577, -440, 2.6, -597, -462, 20], [-84, -90, .5, -76, -52, 22], [-576.3, -189, 1.48, -583, -155, 26, 2]];
const acf = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Trafik {
  constructor(H, W, n = 22, tohum = 5) {
    this.H = H; this.r = () => { tohum = (tohum * 16807) % 2147483647; return tohum / 2147483647; }; this.t = 0; this.zorla = 0;
    this.yollar = W.paths.map((p, k) => { const y = new Yol(p.p); y.tw = p.w; y.no = k; y.ana = k === 0; return y; });
    this.isik = W.signals.map((g, i) => ({ ...g, i, faz: i * 11, durum: 'y' }));
    for (const y of this.yollar) {
      y.isik = []; for (const g of this.isik) { const q = y.izdusum(g.p[0], g.p[1]); if (q.uzak < 3 && Math.cos(y.nokta(q.s).th - Math.atan2(g.t[1], g.t[0])) > .8) y.isik.push([q.s, g]); }
      y.giris = []; GOBEK.forEach(([cx, cy, R], k) => { let ic = true; for (let i = 0; i < y.n; i++) { const d = Math.hypot(y.x[i] - cx, y.y[i] - cy), v = d < R + 6; if (v && !ic) y.giris.push([y.d[i] - 3, k]); ic = v; } });
      // L park boyunca yol daralır: gidiş yönü dubaların soluna, karşı yön kendi sağına toplanır. dar: [başı, sonu, yanal konum]
      const L = W.bays.dik; for (let i = 0; i < y.n; i += 2) { const q = H.rota.izdusum(y.x[i], y.y[i], L.s0 - 22, 60, 60); if (q.uzak > 4 || q.s < L.bas - 14 || q.s > L.s0 + 24) continue; const karsi = Math.cos(y.yon(i) - H.rota.nokta(q.s).th) < 0; y.dar ??= [y.d[i] - (karsi ? 18 : 24), 0, karsi ? q.o + 3.15 : .15 - q.o]; y.dar[1] = y.d[i] + (karsi ? 14 : 0); }
      // tali yoldan katılım: durma noktası ve bakılacak bölge
      y.yolver = []; for (const [px, py, th, cx, cy, r, no] of KATILIM) { if (no != null && no !== y.no) continue; const q = y.izdusum(px, py); if (q.uzak < 5 && Math.cos(y.nokta(q.s).th - th) > .8) { y.yolver.push([q.s, cx, cy, r, no != null]); if (no != null) y.udonus = q.s; } }
    }
    this.top = this.yollar.reduce((a, y) => a + y.L, 0); this.arac = []; this.n = n;
  }
  isikGuncelle(dt, oyS, zorla) {         // yeşil 20, sarı 3, kırmızı 16, kırmızı+sarı 2
    for (const g of this.isik) {
      g.faz = (g.faz + dt) % 41; if (zorla === g.i && g.durum === 'y') g.faz = 20; const f = g.faz; g.durum = f < 20 ? 'y' : f < 23 ? 's' : f < 39 ? 'k' : 'ks';
    }
  }
  kaymaHedef(a) {                        // bulunduğu kesimde hangi şerit çizgisinde gider (iki yönlü yola girmeden önce sağa toplanır)
    const y = a.yol; if (y.dar && a.s > y.dar[0] && a.s < y.dar[1]) return y.dar[2]; const tek = u => y.tw[y.ara(Math.min(y.L - 1, a.s + u))] === '1'; if (tek(0) || tek(30)) return 2.1; if (tek(68)) return .1; if (y.udonus && a.s > y.udonus - 65 && a.s < y.udonus + 2) return -2.9; if (y.ana && a.s > 1940 && a.s < 2250) return -1.6; return a.serit ? .1 : -2.9;
  }
  dogur(a, oy) {
    for (let k = 0; k < 14; k++) {
      let u = this.r() * this.top, y = this.yollar[0]; for (const q of this.yollar) { if (u < q.L) { y = q; break; } u -= q.L; }
      if (u > y.L - 30) continue; const p = y.nokta(u), d = Math.hypot(p.x - oy.x, p.y - oy.y); if (d < (a.ilk ? 45 : 130) || d > 260) continue;
      const on = Math.cos(oy.th) * (p.x - oy.x) + Math.sin(oy.th) * (p.y - oy.y); if (!a.ilk && d < 190 && on > 0 && d < 150) continue;
      const m = this.r(); a.tip = m < .3 ? 0 : m < .62 ? 1 : m < .78 ? 2 : m < .88 ? 5 : m < .95 ? 4 : m < .985 ? 3 : 6; if ((a.tip === 3 || a.tip === 6) && y.tw[y.ara(u)] === '1') a.tip = 2;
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
      const boy = a.a + b.a, hiz = Math.max(0, b.v - a.v) * 2, arka = zor ? boy + (b.oyuncu ? 3 + hiz : 1.5) : b.oyuncu ? 14 + Math.max(0, b.v) * 2 : boy + 3 + hiz; if (f > -arka && f < (b.oyuncu ? 12 : boy + 3) && (!en || Math.abs(f) < Math.abs(en.f))) en = { b, f, u };
    };
    for (const b of this.arac) if (b !== a && b.yol) bak(b); bak(oyC); return en;
  }
  adim(dt, oy) {
    this.t += dt; while (this.arac.length < this.n) this.arac.push({ no: this.arac.length, yol: null, ilk: true, x: 1e6, y: 1e6, a: 2, b: 1, th: 0, tip: 1, v: 0 });
    // oyuncu sol sinyalle kenarda uzun süre beklerse arkadan gelen araç yavaşlayıp yol verir
    if (oy.sinyal < 0 && Math.abs(oy.vx) < .5 && oy.vites !== -1 && oy.motor) { this.bek = (this.bek || 0) + dt; if (this.bek > 6) this.nez = 5; } else { this.bek = 0; this.nez = Math.max(0, (this.nez || 0) - dt); }
    const oyC = { x: oy.x, y: oy.y, th: oy.th, a: 2.03, b: .87, v: oy.vx, oyuncu: true };
    for (const a of this.arac) {
      if (!a.yol) { if (this.r() < .2) this.dogur(a, oy); continue; }
      const uz = Math.hypot(a.x - oy.x, a.y - oy.y); if (uz > 280 || a.s > a.yol.L - 6 || (a.dur > 25 && uz > 70) || (a.dur > 18 && a.on && !a.on.oyuncu && uz > (a.dur > 30 && a.on.on === a ? 9 : 30) && a.on.dur > 12)) { this.dogur(a, oy); continue; }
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
      let vh = a.v0; const k6 = Math.min(y.n - 1, i0 + 6), ev = Math.abs(acf(y.yon(k6) - y.yon(i0))); vh = Math.min(vh, Math.sqrt(2.1 * 12 / Math.max(.02, ev))); if (y.ana && a.s > 1930 && a.s < 2240) vh = Math.min(vh, 8); if (y.dar && a.s > y.dar[0] && a.s < y.dar[1]) vh = Math.min(vh, 7.5);
      // şerit kaydırma: yanı doluysa sinyalle bekler, sağa açılır ve hafif yavaşlayıp arkasına girer
      const tekte = y.tw[y.ara(Math.min(y.L - 1, a.s + 68))] === '1', ho = this.kaymaHedef(a), niyet = ho - a.o; let fo = niyet; if (Math.abs(niyet) > .5) { const e = this.yaninda(a, ho, oyC, tekte); if (e) { fo = niyet < 0 && a.o > 1.4 && e.u < 3 ? 3 - a.o : 0; if (e.f > -3) vh = Math.min(vh, Math.max(1.5, e.b.v - (tekte ? 3 : 1.5))); } }
      // oyuncu şerit değiştirmek için sinyal verince girilecek şeritte arkadan gelen araç yavaşlayıp yer açar
      if (oy.sinyal && oy.vx > 2 && uz < 26 && !y.giris.some(([s]) => Math.abs(s - a.s) < 25)) { const c = Math.cos(a.th), n = Math.sin(a.th), dx = oy.x - a.x, dy = oy.y - a.y, f = dx * c + dy * n, g = (dx * n - dy * c) * oy.sinyal; if (f > 3 && f < 24 && g < -1.5 && g > -4.6 && Math.cos(oy.th - a.th) > .85) vh = Math.min(vh, Math.max(3, oy.vx - 2)); }
      let durma = 1e9; for (const [s, g] of y.isik) { const d = s - 4.6 - a.a - a.s; if (d > -1.5 && d < 60 && (g.durum === 'k' || g.durum === 'ks' || (g.durum === 's' && d > a.v * a.v / 7))) durma = Math.min(durma, Math.max(.01, d)); }
      for (const [s, k] of y.giris) { const d = s - a.a - a.s; if (d > -1 && d < 22) { const [cx, cy, R] = GOBEK[k], ga = Math.atan2(y.nokta(s).y - cy, y.nokta(s).x - cx); const dolu = b => { const r = Math.hypot(b.x - cx, b.y - cy); if (r > R + 7) return false; const f = acf(ga - Math.atan2(b.y - cy, b.x - cx)); return f > -.1 && f < 1.25 && b.v > .4; }; if (this.arac.some(b => b !== a && b.yol && dolu(b)) || dolu(oyC)) durma = Math.min(durma, Math.max(.01, d)); vh = Math.min(vh, 6.5); } }
      for (const [cx, cy, R] of GOBEK) if (Math.hypot(a.x - cx, a.y - cy) < R + 12 && Math.hypot(oy.x - cx, oy.y - cy) < R + 12 && uz < 13 && oy.vx > .5) { const f = (oy.x - a.x) * Math.cos(a.th) + (oy.y - a.y) * Math.sin(a.th); if (f > -1 && f < 11) vh = Math.min(vh, Math.max(1.2, oy.vx - 1.6)); }
      if (this.nez > 0 && uz < 48 && a.dur < 14) { const c = Math.cos(a.th), n = Math.sin(a.th), f = (oy.x - a.x) * c + (oy.y - a.y) * n, g = (oy.x - a.x) * n - (oy.y - a.y) * c; if (f > 9 && g > 1.2 && g < 4.6 && Math.cos(oy.th - a.th) > .6) durma = Math.min(durma, Math.max(.01, f - 10.5)); }
      for (const [s, cx, cy, r, u] of y.yolver) { const d = s - a.a - a.s, gelir = b => Math.hypot(b.x - cx, b.y - cy) < r && b.v > .8 && (!u || Math.cos(b.th - a.th) < 0); if (d > -1.5 && d < 20) { vh = Math.min(vh, 5); if (a.dur < 14 && (this.arac.some(b => b !== a && b.yol && b.yol !== y && gelir(b)) || gelir(oyC))) durma = Math.min(durma, Math.max(.01, d)); } }
      const idm = (g, v) => { const s0 = 2.2, st = s0 + Math.max(0, a.v * 1.3 + a.v * (a.v - v) / (2 * Math.sqrt(1.6 * 2.4))); return (st / Math.max(.3, g)) ** 2; };
      let ac = 1.6 * (1 - (a.v / Math.max(.5, vh)) ** 4 - Math.max(bos < 1e8 ? idm(bos, vl) : 0, durma < 1e8 ? idm(durma + 1.4, 0) : 0)); ac = Math.max(-8, ac);
      if (uz < 34 && this.tehlike(a, oy, i0)) ac = Math.min(ac, a.v > .1 ? -7.5 : 0);
      a.v = Math.max(0, a.v + ac * dt); a.fren = ac < -.7 || a.v < .3; a.dur = a.v < .3 ? a.dur + dt : 0; if (ac < -4.5 && on === oyC) this.sertFren = a;
      // uzun süre duran bir aracın arkasında kalınca yan şeride geç
      if (on && a.dur > 2.5 && durma > 1e8 && (on.oyuncu || on.dur > 6) && y.tw[i0] !== '1') { const h = a.serit ? -2.9 : .1; if (!this.arac.some(b => b !== a && b.yol === y && Math.abs(b.o - h) < 1.6 && b.s > a.s - 14 && b.s < a.s + 14) && !this.yaninda(a, h, oyC)) { a.serit ^= 1; a.dur = 0; } }
      a.s += a.v * dt; a.kay = Math.max(-1, Math.min(1, fo)) * Math.min(1, a.v / 4) * 1.1; if (a.dur === 0 && Math.abs(fo) > .4 && a.v < 1.5) a.kay += Math.sign(fo) * .8; a.o += a.kay * dt;
      a.sin = Math.abs(niyet) > .5 ? Math.sign(niyet) : ev > .3 && y.giris.length === 0 ? -Math.sign(acf(y.yon(k6) - y.yon(i0))) : 0;
      const p = y.nokta(a.s, a.o); a.x = p.x; a.y = p.y; a.th = p.th; a.don += a.v * dt / .31;
    }
  }
}
