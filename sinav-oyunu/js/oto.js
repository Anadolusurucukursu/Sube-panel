// Örnek sürücü: güzergâhı kurallara uygun sürer, park manevralarını gösterir ("İzle" modu ve otomatik testler).
import { DONUS } from './sinav.js';
import { CLIO } from './fizik.js';
import { KATILIM, DAR } from './trafik.js';
const TUR = CLIO.direksiyonTur, acf = a => Math.atan2(Math.sin(a), Math.cos(a)), kis = (v, a, b) => v < a ? a : v > b ? b : v;
const KONI = [693, 4597.5, 5446.5];       // şeride dönerken geçilen son koniler (ilki L parktan sonraki kutu)
const LP = { r: 4, sb: 1.65, o: 4.35 };     // L park: geri dönüş yarıçapı, cebin başından aks çizgisine, durma şeridinde yanal konum
export class Oto {
  constructor(H, araba, sinav, trafik) { Object.assign(this, { H, a: araba, S: sinav, trafik, t: 0, bek: 0, asama: '', o: sinav.o - H.kayma(sinav.s) }); araba.otomatik = true; }
  serit(s) { const m = this.H.orta(s), e = this.H.seritEni(s); if ((s > 792 && s < 846) || (s > 952 && s < 1090)) return m + e; if (s > DAR.bas && s < DAR.son + 2) return DAR.o; if (s > 238 && s < 806) return s < 275 ? 1.9 : 1.45; if (s > 5176 && s < 5201) return 3.1; return m; }
  // sürülecek şeridin ortası s0'dan s1'e ne kadar yana kayar (göbekte dış şeride geçerken olduğu gibi); şerit ortası izlenmiyorsa 0
  kayO(s0, s1) { const a = this.H.orta(s0), b = this.H.orta(s1); return Math.abs(this.serit(s0) - a) < .01 && Math.abs(this.serit(s1) - b) < .01 ? b - a : 0; }
  // arka aks yolu üzerinden geri ya da ileri manevra izle: yol = [{x,y,th,k}]
  izle(yol, dt, v0, ileri) {
    const a = this.a, c = Math.cos(a.th), s = Math.sin(a.th), rx = a.x - c * CLIO.arka, ry = a.y - s * CLIO.arka; let i = this.yi || 0, en = 1e9; for (let k = i; k < Math.min(yol.length, i + 40); k++) { const d = Math.hypot(yol[k].x - rx, yol[k].y - ry); if (d < en) { en = d; i = k; } } this.yi = i;
    const p = yol[i], ile = yol[Math.min(yol.length - 1, i + 3)], e = -(rx - p.x) * Math.sin(p.th) + (ry - p.y) * Math.cos(p.th), te = acf(a.th - p.th), k = ile.k + (ileri ? -1.3 : 1.3) * te - .55 * e;
    const kal = (yol.length - 1 - i) * .1, vh = (ileri ? 1 : -1) * Math.min(v0, .25 + kal * .8), aci = kis(Math.atan(k * CLIO.L) * 57.3 * CLIO.oran, -TUR, TUR); const bitti = kal < .06;
    // direksiyon istenen açıya gelene dek bekler (dur, çevir, yürü); eller insan hızıyla çevirir
    const fark = Math.abs(aci - a.dir); return { ...this.hizla(bitti ? 0 : fark < 60 ? vh : fark < 130 ? vh * .4 : 0), aci, elHizi: 390, bitti };
  }
  hizla(vh) {                            // ileri/geri hedef hıza gaz/fren üret; hız en çok 1,5 m/s² artar
    const a = this.a, v = a.vx * Math.sign(vh || a.vx || 1), h = Math.abs(vh); if (h < .02) { this.vr = 0; return { gaz: 0, fren: Math.abs(a.vx) > .02 ? .35 : .5 }; }
    this.vr = Math.min(h, Math.max(this.vr || 0, v - .3) + 1.5 * (this.dt || 1 / 60), v + 1); const e = this.vr - v, egm = a.egim * Math.sign(vh), i = this.int = kis((this.int || 0) + e * .012, -.1, .5); return e > -.15 ? { gaz: kis(e * .34 + i + Math.max(0, egm) * 1.6, 0, .8), fren: e < 0 && h < 1.5 ? .06 : 0 } : { gaz: 0, fren: kis(Math.max(-e * .22, this.ger > .8 ? this.ger / 9.7 : 0), .05, .7) };
  }
  sur(dt, hedefO, vmax, dur) {           // rotayı izleyerek ileri sür; dur: durulacak s (araç merkezi)
    const a = this.a, R = this.H.rota, s = this.S.s, orta = Math.abs(hedefO - this.H.orta(s)) < .01, ds = s - (this.s0 ?? s); this.s0 = s; if (orta && ds > 0 && ds < 2) this.o += kis(this.kayO(s - ds, s), -.6 * ds, .6 * ds);
    const yon = Math.sign(hedefO - this.o); this.bekO = Math.abs(a.vx) < .1 ? (this.bekO || 0) + dt : 0; const sab = kis(1 - (this.bekO - 6) * .05, .45, 1);   // uzun beklerse daha kısa boşluğu kabul eder
    const engel = Math.abs(hedefO - this.o) > .5 ? (this.trafik?.arac || []).map(t => { if (!t.yol) return null; const q = R.izdusum(t.x, t.y, s, 40, 34), f = Math.cos(t.th - R.nokta(q.s).th), ds = q.s - s; return q.uzak < 7 && f > .5 && (q.o - this.o) * yon > .4 && Math.abs(q.o - this.o) < (s < 760 ? 4.8 : 3.6) && (q.o - hedefO) * yon < 2.3 && ds < 8 + Math.max(0, a.vx - t.v) * 2.2 && ds > (t.v < .4 ? -4.7 : -(7 + (Math.max(0, t.v - a.vx) * 4 + t.v * .6) * sab)) ? { ds, v: t.v, bekler: t.dur > 1 && !!t.on?.oyuncu } : null; }).filter(Boolean) : [];
    if (engel.length) { hedefO = yon < 0 && this.o < 1.6 && KONI.some(k => k > s - 3 && k < s + 30) ? Math.min(this.o, .5) : this.o; if (yon > 0) { const L = engel.filter(e => e.ds > -1.5 && e.v > .5); if (L.length) vmax = Math.min(vmax, ...L.map(e => Math.max(7, e.v * 3.6 - 6))); } if (this.o > 1.6 && s < 5470 && yon < 0) { if (this.bekO > 3 && engel.every(e => e.bekler && e.ds < 5)) this.one = s + 9; vmax = engel.every(e => e.ds > 5) ? Math.min(vmax, ...engel.map(e => Math.max(0, e.v * 3.6 - 3))) : s < (this.one || 0) && engel.every(e => e.v < 1) ? 8 : 0; } }      // girilecek şeritte önde ya da yanında yavaş araç varsa yavaşlayıp onun arkasına girer, geride araç varsa bekler; o araç durup bize yol veriyorsa önüne geçer
    const dik = yon < 0 && this.o > .5 && KONI.some(k => k > s && k < s + 24); this.o += kis(hedefO - this.o, -1, 1) * Math.min(1, a.vx * (dik ? .38 : .2)) * dt;   // koni yakınsa daha dik açıyla çık
    const L = kis(2.8 + a.vx * .55, 3, 11), p = R.nokta(s + L, this.o + (orta ? this.kayO(s, s + L) : 0) + this.H.kayma(s + L));      // yol çalışmasında şerit karşı yola kayar
    const c = Math.cos(a.th), sn = Math.sin(a.th), dx = p.x - (a.x - c * CLIO.arka), dy = p.y - (a.y - sn * CLIO.arka), ly = -dx * sn + dy * c, d2 = dx * dx + dy * dy, k = 2 * ly / d2, aci = kis(Math.atan(k * CLIO.L) * 57.3 * CLIO.oran, -TUR, TUR);
    const { fk = 1, vk = 1 } = this; let v = vmax / 3.6; for (let q = 0; q < 60; q += 4)      // fk, vk: kaygan yolda frenin ve viraj hızının payı
      { const f = Math.abs(acf(R.nokta(s + q + 8).th - R.nokta(s + q).th)) / 8; if (f > .01) v = Math.min(v, Math.sqrt(1.9 * vk / f + 2 * 1.1 * fk * Math.max(0, q - 3))); }
    this.ger = 0; const yak = x => { if (x < 60) { v = Math.min(v, x < .15 ? 0 : Math.sqrt(2 * 1.05 * fk * Math.max(0, x)) * .92 + .12); this.ger = Math.max(this.ger, a.vx * a.vx / (2 * Math.max(.4, x - .1))); } };   // ger: durma noktasında durmak için gereken yavaşlama
    if (dur != null) yak(dur - s);
    for (const g of this.trafik?.isik || []) { if (g.es != null) continue; const x = g.s - 4.2 - 2.03 - s; if (g.durum === 'y') { if (this.sariDur === g.s) this.sariDur = null; continue; } if (x > -1 && x < 60 && (g.durum !== 's' || this.sariDur === g.s || x > a.vx * a.vx / 6 / fk)) { this.sariDur = g.s; yak(x); } }   // sarıda durmaya karar verdiyse vazgeçmez
    { const x = this.trafik?.yaya.dur(s, this.S.o); if (x != null) yak(x); }      // yaya geçidinde yol ver
    for (const t of this.trafik?.arac || []) { if (!t.yol) continue; const q = Math.hypot(t.x - a.x, t.y - a.y); if (q > 50) continue; const z = R.izdusum(t.x, t.y, s, 5, 55); const kz = this.H.kayma(z.s); if (z.uzak - Math.abs(kz) > 8 || z.s < s + 1) continue; const f = acf(t.th - R.nokta(z.s).th), sa = Math.abs(Math.sin(f)), yan = t.b * Math.abs(Math.cos(f)) + t.a * sa; if (Math.abs(z.o - this.o - kz) < .87 + yan + .35) { const g = z.s - s - 2.03 - t.a * Math.abs(Math.cos(f)) - t.b * sa - 2.2, vl = Math.max(0, t.v * Math.cos(f)); v = Math.min(v, g < .3 ? 0 : Math.sqrt(vl * vl + 2 * 1.6 * fk * g) * .85); } }
    // direksiyon kırıkken yavaş git, toplandıkça hızlan (yanal ivme en çok 2,4 m/s²); direksiyon yerine gelmeden hızlanma
    const kd = Math.tan(Math.max(Math.abs(a.dir), Math.abs(aci)) / CLIO.oran / 57.3) / CLIO.L; v = Math.min(v, Math.sqrt(2.4 * vk / Math.max(.004, kd)), 1.3 + 9 * kis(1.18 - Math.abs(aci - a.dir) / 170, 0, 1) ** 2); this.gobekYol(s, yak); return { ...this.hizla(v), aci, elHizi: 420 };
  }
  gobekYol(s, yak) {                     // göbekteki ve ana yoldaki araca yol ver; uzun beklerse daha kısa boşluğa girer
    const v0 = Math.abs(this.a.vx); this.bekG = v0 < .3 ? (this.bekG || 0) + this.dt : v0 > 2 ? 0 : this.bekG || 0; const bos = 1.35 - kis((this.bekG - 12) * .012, 0, .5);
    [[804, 0], [1046, 1]].forEach(([ks, k]) => { const x = ks - s, [, , , cx, cy, r] = KATILIM[k]; if (x > -1 && x < 40 && this.trafik?.arac.some(b => b.yol && !b.yol.ana && b.v > .8 && Math.hypot(b.x - cx, b.y - cy) < r + 4)) yak(x); });
    for (const [gs, cx, cy, R] of [[3932, -10, 377, 27.5], [4676, 6, -289, 19], [5477, 425, 274, 27.5], [5966, -10, 377, 27.5]]) { const x = gs - s; if (x < -1 || x > 40) continue; const g = this.H.rota.nokta(gs + 3), ga = Math.atan2(g.y - cy, g.x - cx); if (this.trafik?.arac.some(b => { if (!b.yol) return false; const r = Math.hypot(b.x - cx, b.y - cy); if (r > R + 6) return false; const f = acf(ga - Math.atan2(b.y - cy, b.x - cx)); return f > -.15 && f < bos && b.v > .5; })) yak(x); }
  }
  yolGeri(tur) {                         // görev cebi için geri manevra yolu (arka aks)
    const R = this.H.rota, B = this.H.W.bays, out = [], ek = (s, o, dth, k) => { const p = R.nokta(s, o); out.push({ x: p.x, y: p.y, th: p.th + dth, k }); };
    if (tur === 'dik') {                 // cikis: aynı izin tersi, ucunda 2 m düz
      const b = B.dik, { r, o: o0 } = LP, sb = b.s0 + LP.sb; for (let f = 0; f < Math.PI / 2; f += .1 / r) ek(sb + r - r * Math.sin(f), o0 + r - r * Math.cos(f), f, -1 / r); for (let o = o0 + r; o < b.o0 + 3.8; o += .1) ek(sb, o, Math.PI / 2, 0); const yol = out.splice(0); for (let q = .1; q < 2; q += .1) ek(sb + r + q, o0, 0, 0); return { yol, cikis: [...yol].reverse().concat(out), s: sb + r + CLIO.arka, o: o0 };
    }
    if (tur === 'paralel') { const b = B.paralel, r = 4.55, o0 = .8, o1 = 3.28, se = b.s0 + 1.25, fi = Math.acos(1 - (o1 - o0) / (2 * r)), s0 = se + 2 * r * Math.sin(fi); for (let f = 0; f < fi; f += .1 / r) ek(s0 - r * Math.sin(f), o0 + r - r * Math.cos(f), f, -1 / r); for (let f = fi; f > 0; f -= .1 / r) ek(se + r * Math.sin(f), o1 - r + r * Math.cos(f), f, 1 / r); return { yol: out, s: s0 + CLIO.arka, o: o0 }; }
    const s0 = B.geri.s1 - 4; for (let q = 0; q < 26.6; q += .1) ek(s0 - q - CLIO.arka, 3.15, 0, 0); return { yol: out, s: s0, o: 3.15 };
  }
  // L parkta yoldan dubaların sağındaki durma şeridine giriş (arka aks): direksiyon yumuşakça sağa, sonra sola kırılır
  yolGiris() {
    const R = this.H.rota, b = this.H.W.bays.dik, o0 = DAR.o, km = 1 / 5.5, Lr = 2, son = b.s0 + LP.sb + LP.r, out = [], ds = .1, D = LP.o - o0;
    const iz = Lp => { const T = 2 * Lr + Lp, Y = [], k = x => { const y = x < T ? x : x - T; return (x < T ? 1 : -1) * km * Math.max(0, Math.min(1, y / Lr, (T - y) / Lr)); }; let s = 0, o = 0, t = 0; for (let x = 0; x <= 2 * T; x += ds) { Y.push([s, o, t, k(x)]); t += k(x + ds / 2) * ds; s += Math.cos(t) * ds; o += Math.sin(t) * ds; } return Y; };
    let a = 0, c = 9; for (let i = 0; i < 30; i++) { const m = (a + c) / 2; if (iz(m).at(-1)[1] < D) a = m; else c = m; } const Y = iz(c), bas = son - .35 - Y.at(-1)[0];
    const ek = (s, o, t, k) => { const p = R.nokta(s, o); out.push({ x: p.x, y: p.y, th: p.th - t, k: -k }); }; for (let s = bas - 3; s < bas - .05; s += ds) ek(s, o0, 0, 0); for (const [s, o, t, k] of Y) ek(bas + s, o0 + o, t, k); for (let s = son - .35 + ds; s <= son; s += ds) ek(s, o0 + D, 0, 0);
    return { yol: out, s: bas - 3 };
  }
  // U dönüşü kutusunun yerel çizgisinde yol. p: [X, Y, yön] (arka aks), L: [uzunluk (geri: eksi), baştaki eğrilik, sondaki eğrilik] parçaları; eğrilik sola artı
  parca(p, L) {
    const b = this.H.W.bays.udonus, yon = Math.atan2(b.y[1], b.y[0]), out = []; let [X, Y, f] = p;
    for (const [u, k0, k1] of L) { const n = Math.max(1, Math.round(Math.abs(u) * 10)), d = u / n; for (let i = 0; i < n; i++) { out.push({ x: b.p[0] + X * b.x[0] + Y * b.y[0], y: b.p[1] + X * b.x[1] + Y * b.y[1], th: yon + f, k: k0 + (k1 - k0) * i / n, X, Y, f }); const k = k0 + (k1 - k0) * (i + .5) / n, m = f + k * d / 2; X -= Math.sin(m) * d; Y += Math.cos(m) * d; f += k * d; } }
    out.son = [X, Y, f]; return out;
  }
  yerU(x, y, th) { const b = this.H.W.bays.udonus, dx = x - b.p[0], dy = y - b.p[1]; return [dx * b.x[0] + dy * b.x[1], dx * b.y[0] + dy * b.y[1], acf(th - Math.atan2(b.y[1], b.y[0]))]; }
  // kutudan çıkış: düz, sonra sağa, Oğuzhan Sokak boyunca
  cikU([X, Y, f]) { const C = 1 / 4.15, L = 1.2, don = f - Math.PI / 2; return [[Math.max(.05, (Y - 1.9) / Math.max(.3, -Math.cos(f))), 0, 0], [L, 0, -C], [Math.max(.05, don / C - L), -C, -C], [L, -C, 0], [8, 0, 0]]; }
  // üç hamle: a) sağ boşluktan gir, sola kır  g) sağa kırarak geri  c) sola, sol boşluktan çık, sağa dön. dur: çıkmadan önce yolu kontrol yeri
  yolU() {
    const K = 1 / 4.25, p = this.H.rota.nokta(586, 1.45), P = this.yerU(p.x, p.y, p.th), f0 = P[2], k = -1 / 12, D = [[3, 0, k], [f0 * 12 - 3, k, k], [3, k, 0]], s = this.parca([0, 0, f0], D).son, t = (P[0] + s[0] - 7.457) / Math.sin(f0);
    const a = this.parca(P, [[t, 0, 0], ...D, [1.942 - P[1] - t * Math.cos(f0) - s[1], 0, 0], [1, 0, K], [1.33 / K - .5, K, K]]), g = this.parca(a.son, [[-.454 / K, -K, -K], [-.395, 0, 0]]), q = this.parca(g.son, [[.6, 0, K], [(Math.PI - g.son[2]) / K - .8, K, K], [1, K, 0]]), c = q.concat(this.parca(q.son, this.cikU(q.son)));
    return { a, g, c, dur: c.findIndex(z => z.Y + 3.4 * Math.cos(z.f) < .5) };
  }
  // oyuncuya gösterilen çizgi: aracın o anki yerinden, kutunun içinde kalarak gidebileceği yer
  rehberU(a, k) {
    const b = this.H.W.bays.udonus, K = 1 / 4, p = this.yerU(a.x - Math.cos(a.th) * CLIO.arka, a.y - Math.sin(a.th) * CLIO.arka, a.th), geri = a.vites === -1; if (p[2] < -1) p[2] += 2 * Math.PI; const [, Y, f] = p, sol = Math.PI - f;
    if (!geri && f > 2.6) return this.parca(p, this.cikU(p));
    const kes = L => { const i = L.findIndex(z => [[3.39, .87], [3.39, -.87], [-.67, .87], [-.67, -.87]].some(([u, v]) => { const X = z.X - Math.sin(z.f) * u + Math.cos(z.f) * v, Q = z.Y + Math.cos(z.f) * u + Math.sin(z.f) * v; return Q > .3 && (X < k + .25 || X > k + b.en - .25 || Q > b.boy - .35); })); return i < 0 ? L : L.slice(0, Math.max(2, i)); };
    if (geri) return kes(this.parca(p, [[-3, -K, -K]])); const duz = f < .35 && Y < 1.9 ? (1.9 - Y) / Math.cos(f) : 0, L = this.parca(p, [...(duz > .05 ? [[duz, 0, 0]] : []), [Math.max(.1, sol / K), K, K]]), q = kes(L); return q.length < L.length ? q : L.concat(this.parca(L.son, this.cikU(L.son)));
  }
  man(t) { if (this.mt !== t) { this.mt = t; this.m = this.yolGeri(t); if (t === 'dik') this.m.giris = this.yolGiris(); this.geri = 0; } return this.m; }
  // U dönüşünü üç hamlede sürer. u: 0 yaklaşıyor, 1 giriş, 2 geri, 3 çıkış
  uSur(dt, kav) {
    const a = this.a, m = this.mu ??= this.yolU(), rx = a.x - Math.cos(a.th) * CLIO.arka, ry = a.y - Math.sin(a.th) * CLIO.arka; if (!this.u) { if (this.S.s - CLIO.arka < 587 || this.S.durum.cik) return null; this.u = 1; this.yi = this.int = this.bekU = 0; }
    const yol = [m.a, m.g, m.c][this.u - 1], [, Y] = this.yerU(rx, ry, a.th); let q = this.izle(yol, dt, this.u === 2 ? .9 : Y < -5 && this.u === 1 ? 3.6 : this.u === 1 ? 1.5 : Y < 0 ? 2.4 : 1.3, this.u !== 2);
    if (this.u === 3 && this.yi >= m.dur - 6 && this.yi < m.dur + 6) {      // çıkmadan dur, yoldan geçeni bekle
      const [nx, ny] = [yol.at(-60).x, yol.at(-60).y], gelen = this.trafik?.arac.some(t => { if (!t.yol || t.v < .6) return false; const dx = nx - t.x, dy = ny - t.y, d = Math.hypot(dx, dy), f = dx * Math.cos(t.th) + dy * Math.sin(t.th); return d < 24 ? f > -4 : d < 48 && f > d * .4; }); if (gelen) q = { ...this.hizla(0), aci: q.aci, elHizi: 390 };
    }
    a.sinyal = this.u === 1 ? (Y < .5 ? 1 : 0) : this.u === 3 && this.yi > m.dur - 22 ? 1 : 0;
    if (this.u < 3 && q.bitti && Math.abs(a.vx) < .05 && (this.bekU += dt) > .8) { this.u++; this.yi = this.int = this.bekU = 0; a.kodAl(this.u === 2 ? 'R' : 'D'); } else if (this.u === 3 && this.yi > yol.length - 50) { this.u = 0; this.mu = null; this.o = this.S.o; }
    return { ...q, ...kav };
  }
  girdi(dt) {
    const a = this.a, S = this.S, s = S.s, g = S.sirali[S.gi], id = g?.id; this.t += dt; this.dt = dt; const kav = { kavrama: 0, yon: 0 }; if (S.bitti) return { gaz: 0, fren: 1, ...kav };
    if (!this.haz) { a.kemer = true; a.far = S.k.far; a.silecek = S.k.sil; if (!a.motor && a.mars <= 0) a.marsBas(); if (a.motor) { a.sinyal = S.cal && S.cal !== 'kalkis' ? 0 : -1; this.b0 = (this.b0 || 0) + dt; if (this.b0 > 1.6) { a.kodAl('D'); a.elfreni = false; this.haz = true; } } return { gaz: 0, fren: 1, aci: 0, ...kav }; }
    // sinyal
    let sn = 0; for (const d of DONUS) if (s > d.s - (d.gobek && d.yon > 0 ? 14 : 38) && s < d.son && S.kapi <= d.s) sn = d.yon; if (S.sirali[0]?.id === 'kalkis' && s < 185) sn = -1; if (S.cikis) { if (!this.cik) { this.cik = { ...S.cikis, t: 0, s }; } }
    const birak = () => { a.elfreni = false; a.kodAl('D'); };
    if (this.cik) {                      // park sonrası: sinyal ver, bekle, çık
      this.cik.t += dt; sn = this.cik.yon; const gelen = this.cik.yon < 0 && this.trafik?.arac.some(v => { if (!v.yol || v.v < .6) return false; const q = this.H.rota.izdusum(v.x, v.y, s, 34, 12), f = Math.cos(v.th - this.H.rota.nokta(q.s).th); return q.uzak < (f > 0 ? 3.4 : 1.2) && (f > 0 ? q.s < s + 3 && q.o > -2 : q.s > s - 4) && Math.abs(q.s - s) < 32; }); if (this.cik.t > 1.7 && !this.cik.git) { if (gelen) this.cik.t = 1.7; else this.cik.git = 1; } if (this.cik.t < 1.8) { a.sinyal = sn; if (this.cik.t > 1.2) birak(); return { gaz: 0, fren: 1, aci: a.dir, ...kav }; }
      if (this.cik.yon > 0) { a.sinyal = 1; if (!this.yc) { this.yc = this.yolGeri('dik').cikis; this.yi = this.int = 0; } const q = this.izle(this.yc, dt, 1.4, 1); if (this.yi > this.yc.length - 18) { this.cik = this.yc = null; this.yi = 0; this.o = S.o; } return { ...q, ...kav }; }   // L'den çıkış: girdiği izden geri çıkar
      else if (s > 4805 && s < 4860 && !this.cik.f) { a.sinyal = -1; if (S.aci > .56) this.cik.f = 1; return { ...this.hizla(a.dir > TUR * .86 ? 1.2 : 0), aci: TUR, elHizi: 420, ...kav }; }   // önce tam kır, sonra yürü
      else if (this.cik.f) {             // cepten burun çıktı: yavaşça sağa toplayıp şeride otur
        a.sinyal = -1; const m = this.H.orta(s), p = this.H.rota.nokta(s + 4.4, m), c = Math.cos(a.th), q = Math.sin(a.th), dx = p.x - a.x + c * CLIO.arka, dy = p.y - a.y + q * CLIO.arka, aci = kis(Math.atan(2 * (dy * c - dx * q) / (dx * dx + dy * dy) * CLIO.L) * 57.3 * CLIO.oran, -TUR, TUR), fark = Math.abs(aci - a.dir);
        const on = this.trafik?.arac.some(t => { if (!t.yol) return false; const z = this.H.rota.izdusum(t.x, t.y, s, 5, 20); return z.uzak < 6 && z.s > s + 1 && z.s - s - t.a - 2.03 < 1.6 && Math.abs(z.o - m) < 1.9; });   // önünde duran araç
        if (Math.abs(S.o - m) < .5 && Math.abs(S.aci) < .1) { this.cik = null; this.o = S.o; } return { ...this.hizla(on ? 0 : fark > 140 ? .8 : 1.9), aci, elHizi: 420, ...kav };
      } else { this.o0 ??= (this.o = S.o); if ((Math.abs(S.o - this.H.orta(s)) < .6 && Math.abs(S.aci) < .12) || s > this.cik.s + 45) { this.cik = null; this.o0 = null; } }
    }
    let hO = this.serit(s), vm = 46 * (.25 + .75 * S.k.hiz), dur = null; if (s > 1594 && s < 2230) vm = Math.min(vm, 27); if (s > 262 && s < 640) vm = Math.min(vm, 32); if (s > 4612 && s < 4738) vm = Math.min(vm, 28); this.fk = Math.min(1, S.k.tut / .45); this.vk = Math.min(1, S.k.tut / .6); if (S.k.far && !a.far) a.far = true;
    const L = this.H.W.bays.dik; if (id !== 'dik' && s > L.s0 && s < L.s0 + 28 && S.o > L.ol - .6) { vm = 12; sn = -1; }   // dubaları geçince sola, yola katıl
    if (id === 'udonus' || this.u) { const q = this.uSur(dt, kav); if (q) return q; if (s > 545) { sn = 1; vm = s > 568 ? 17 : 26; } }
    if (id === 'dik' && s > 624) {
      if (s > 640) sn = 1; const m = this.man('dik'), G = m.giris; if (!this.geri) { hO = DAR.o; vm = s > G.s - 12 ? 9 : 18; if (s - CLIO.arka > G.s) { this.geri = .5; this.yi = 0; this.int = 0; this.bekD = 0; } }
      if (this.geri === .5) { const q = this.izle(G.yol, dt, 1.7, 1); a.sinyal = 1; if (q.bitti && Math.abs(a.vx) < .05 && (this.bekD += dt) > .9) { this.geri = 1; this.yi = 0; this.int = 0; a.kodAl('R'); } return { ...q, ...kav }; }
      else if (this.geri) { const q = this.izle(m.yol, dt, .9); if (q.bitti && Math.abs(a.vx) < .05) { a.elfreni = true; a.kodAl('P'); } a.sinyal = 1; return { ...q, ...kav }; }
    } else if (id === 'fren' && s > 4454) { if (s < 4482) sn = 1; else if (s < 4600) { hO = 3.1; sn = s < 4552 ? 1 : 0; vm = Math.min(vm, 37); } if (S.durum.kom) return { gaz: 0, fren: 1, aci: a.dir * .9, ...kav }; }
    else if (id === 'paralel' && s > 4775) {
      sn = 1; const m = this.man('paralel'); if (!this.geri) { hO = m.o; vm = 18; dur = m.s; if (Math.abs(a.vx) < .05 && s > m.s - .5) { this.geri = 1; this.yi = 0; this.int = 0; a.kodAl('R'); } }
      else { const q = this.izle(m.yol, dt, .8); if (q.bitti && Math.abs(a.vx) < .05) { if (Math.abs(S.aci) < .09) { a.elfreni = true; a.kodAl('P'); } } a.sinyal = 1; return { ...q, ...kav }; }
    } else if (id === 'yokus' && s > 5108) {
      if (s < 5135) sn = 1; else if (!S.durum.dur) { hO = 3.1; sn = 1; vm = 25; dur = 5182; } else { this.yk = (this.yk || 0) + dt; if (this.yk < 1.5) { a.elfreni = true; a.sinyal = -1; return { gaz: 0, fren: 1, aci: 0, ...kav }; } a.elfreni = this.yk < 2.4 && a.rpm < 1500; hO = 3.1; sn = -1; if (a.elfreni) return { gaz: .45, fren: 0, aci: 0, ...kav }; vm = 15; }
    } else if (id === 'geri' && s > 5333) {
      const m = this.man('geri'); if (s < 5360) sn = 1; else if (!this.geri) { hO = 3.15; sn = s < 5412 ? 1 : 0; vm = 22; dur = m.s; if (S.durum.dur) { this.geri = 1; this.yi = 0; this.int = 0; a.kodAl('R'); } } else { const q = this.izle(m.yol, dt, 1.4); a.sinyal = 0; if (S.durum.mesafe >= 25) return { gaz: 0, fren: .6, aci: 0, ...kav }; return { ...q, ...kav }; }
    } else if (id === 'bitis' && s > 6372) { hO = s > 6396 ? 3.1 : this.H.orta(s); sn = 1; vm = 25; dur = 6430; if (Math.abs(a.vx) < .05 && s > 6428.5) { this.bt = (this.bt || 0) + dt; if (this.bt > .6) { a.elfreni = true; a.kodAl('P'); } if (this.bt > 1.6 && a.motor) a.marsBas(); return { gaz: 0, fren: 1, aci: 0, ...kav }; } }
    if (id !== 'geri' && id !== 'dik' && id !== 'paralel' && this.geri) this.geri = 0;
    // sg: şerit değiştirmeden 30 m önce sinyal verilir, araç yeni şeridin ortasına oturana kadar açık kalır
    if (s > 2140 && s < 2190) sn = 1; const ile = this.serit(s + 30) - this.serit(s); if (Math.abs(hO - this.o) > .8) this.sg = Math.sign(hO - this.o); else if ((hO - this.S.o + this.H.kayma(s)) * (this.sg || 0) < .45) this.sg = 0; if (!sn && s > 828) sn = this.sg || (Math.abs(ile) > 1.2 ? Math.sign(ile) : 0); a.sinyal = sn; return { ...this.sur(dt, hO, vm, dur), ...kav };
  }
}
