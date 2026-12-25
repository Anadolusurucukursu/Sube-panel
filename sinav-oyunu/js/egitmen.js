// Eğitmenin yönettikleri: ikinci fren, öndeki aracın aniden durması, arkadan gelen ambulans. three.js'ten ve sayfadan bağımsızdır.
import { BOYUT } from './harita.js';
import { GOBEK } from './trafik.js';
const kis = (v, a, b) => v < a ? a : v > b ? b : v, acf = a => Math.atan2(Math.sin(a), Math.cos(a)), ON = 2.03;
export const AMBULANS = 7;               // araç türü numarası

export class Egitmen {
  constructor(H, T, a, S) { Object.assign(this, { H, T, a, S, on: null, amb: null, ara: 0, basti: false }); T.amb = null; }
  // istenen ama daha gelmeyen: eğitmenin göstergesi için
  get beklenen() { return this.ara ? 'ambulans' : this.on && this.on.f !== 'dur' ? 'araç' : ''; }
  adim(dt) {
    const a = this.a, S = this.S; if (!a.egitmen) this.basti = false; else if (!this.basti && Math.abs(a.vx) > .4) { this.basti = true; S.hata('Eğitmen frene bastı', 25, 'egit', 4); }
    if (this.on) this.#onAdim(dt); if (this.ara && !this.#alanda()) { this.ara = Math.max(0, this.ara - dt); if (this.ara * 2 % 1 < dt * 2 && this.#ambKoy()) this.ara = 0; } if (this.amb) this.#ambAdim(dt);
  }
  // oyuncunun üstünde gittiği trafik yolu ve o yoldaki yeri
  #yol() {
    const { a, T, S } = this; let en = null; for (const y of T.yollar) { let q = y.ana ? y.izdusum(a.x, a.y, S.s, 80, 80) : null; if (!q || q.uzak > 6.5) q = y.izdusum(a.x, a.y); if (q.uzak > 6.5 || Math.cos(y.nokta(q.s).th - a.th) < .5) continue; const p = q.uzak - (y.ana ? 4 : 0); if (!en || p < en.p) en = { p, y, s: q.s, o: q.o }; } return en;
  }
  // binaların arkasında kalıp oyuncunun göremediği yer mi
  #gizli(x, y) {
    const { x: x0, y: y0 } = this.a, dx = x - x0, dy = y - y0, n = Math.ceil(Math.hypot(dx, dy) / 14), G = new Set(); for (let i = 1; i <= n; i++) for (const e of this.H.yakin(x0 + dx * i / n, y0 + dy * i / n, 8)) if (e.t === 1 && e.tur === 'bina') G.add(e);
    for (const e of G) { const ex = e.bx - e.ax, ey = e.by - e.ay, d = dx * ey - dy * ex; if (Math.abs(d) < 1e-6) continue; const t = ((e.ax - x0) * ey - (e.ay - y0) * ex) / d, u = ((e.ax - x0) * dy - (e.ay - y0) * dx) / d; if (t > 0 && t < 1 && u >= 0 && u <= 1) return true; } return false;
  }
  #bos(x, y, r) { return !this.T.arac.some(b => b.yol && Math.hypot(b.x - x, b.y - y) < r); }
  #gobekte(x, y, pay) { return GOBEK.some(([cx, cy, R]) => Math.hypot(x - cx, y - cy) < R + pay); }
  // sınavın park, ani fren gibi alanında mı (orada araya girilmez)
  #alanda() { const S = this.S, D = S.durum, g = S.sirali[S.gi]; return !!(D.park || D.alan || D.kom || this.T.manevra) || !!g && !['isik', 'yaya', 'kalkis', 'gobek'].includes(g.id) && S.s > g.s - 30 && S.s < g.son; }

  /* ------------------------------------------------ öndeki araç aniden durur */
  // ikinci basış, daha gelmemiş aracı iptal eder
  ondur() {
    if (this.on) { if (this.on.f !== 'dur') this.#birak(); return; } const a = this.a, v = this.#onde(56); if (v && v.v > 3 && a.vx > 3 && Math.hypot(v.x - a.x, v.y - a.y) - v.a - ON < 1.7 * a.vx + 14) { v.emir = { dur: 1 }; this.on = { f: 'dur', v, t: 0, en: 99 }; } else this.on = { f: 'ara', t: 0, b: 0 };
  }
  // aynı şeritte, önündeki ilk araç
  #onde(uz) {
    const { a, T } = this, Y = this.#yol(); if (!Y) return null; let en = null;
    for (const v of T.arac) { if (!v.yol || v.tip === AMBULANS || Math.hypot(v.x - a.x, v.y - a.y) > uz) continue; const q = Y.y.izdusum(v.x, v.y, Y.s, 0, uz + 25); if (q.uzak > 7 || Math.abs(q.o - Y.o) > 1.5 || q.s < Y.s + 3 || Math.cos(Y.y.nokta(q.s).th - v.th) < .5) continue; if (!en || q.s < en.s) en = { v, s: q.s }; } return en?.v ?? null;
  }
  // önünde kimse yoksa: en uzaktaki araç, görünmeyen ya da çok ileri bir yerden aynı şeride girer
  #one() {
    const { a, T } = this, Y = this.#yol(); if (!Y) return null; const y = Y.y, U = v => v.yol ? Math.hypot(v.x - a.x, v.y - a.y) : 1e6, i = y.ara(Y.s), serit = Math.abs(Y.o - y.sl[i]) < Math.abs(Y.o - y.sg[i]) ? 0 : 1;
    for (let d = 70; d <= 170; d += 10) {
      const s = Y.s + d; if (s > y.L - 60) return null; const p = y.nokta(s); if (d < 150 && !this.#gizli(p.x, p.y) || this.#gobekte(p.x, p.y, 16) || !this.#bos(p.x, p.y, 15)) continue;
      let v = T.arac.filter(q => q.tip !== AMBULANS && !q.emir && U(q) > 130).sort((p, q) => U(q) - U(p))[0]; if (!v) T.arac.push(v = { no: T.arac.length }); const tip = [1, 0, 2, 5][T.r() * 4 | 0];
      Object.assign(v, { yol: y, s, serit, tip, a: BOYUT[tip][0], b: BOYUT[tip][1], renk: T.r() * 8 | 0, v: 6, v0: 9.5 + T.r() * 3, dur: 0, on: null, fren: false, don: 0, sin: 0, kay: 0, ilk: false, th: p.th }); v.o = T.kaymaHedef(v); const q = y.nokta(s, v.o); v.x = q.x; v.y = q.y; return v;
    } return null;
  }
  #birak() { const v = this.on?.v; if (v) v.emir = null; this.on = null; }
  #onAdim(dt) {
    const N = this.on, a = this.a, S = this.S, hiz = Math.max(0, a.vx);
    if (N.f !== 'dur') {
      if (this.#alanda()) { if (N.v) N.v.emir = null; N.v = null; return; }      // park gibi bir görev varken bekler, sonra devam eder
      if ((N.t += dt) > 90) return this.#birak();
      if ((N.b -= dt) <= 0) { N.b = .5; const v = this.#onde(170) || N.v && N.v.yol && N.v || this.#one(); if (v !== N.v) { if (N.v) N.v.emir = null; N.v = v; } if (v) v.emir ??= { vh: 6 }; } if (!N.v) return;
    }
    const v = N.v; if (!v.yol || !v.emir) return this.#birak(); const y = v.yol, q = y.izdusum(a.x, a.y, v.s, 230, 30), ara = v.s - q.s - v.a - ON;
    if (N.f !== 'dur') {
      // araç ağırdan alır, oyuncu yaklaşınca onun hızında önünden gider; iki üç saniye sonra durur
      if (q.uzak > 9 || ara < -8 || ara > 215) { v.emir = null; N.v = null; return; } if (ara > 14) { const i = y.ara(v.s); v.serit = Math.abs(q.o - y.sl[i]) < Math.abs(q.o - y.sg[i]) ? 0 : 1; }
      v.emir.vh = ara > 60 ? 3.5 : ara > 36 ? kis(hiz - 4, 4, 8) : ara > 22 ? kis(hiz - 1.5, 4, 10) : kis(hiz - .3, 4, 12.5); N.yakin = ara < 45 && hiz > 4 ? (N.yakin || 0) + dt : 0;
      if (hiz > 4.5 && v.v > 3 && ara > 5 && ara < 1.7 * hiz + 3 + Math.min(16, N.yakin * 3) && Math.abs(q.o - v.o) < 1.5 && !this.#gobekte(v.x, v.y, 14)) { N.f = 'dur'; N.t = 0; N.en = 99; v.emir = { dur: 1 }; } return;
    }
    // durdu: oyuncunun tepkisi ve kalan ara ölçülür; oyuncu durunca ya da yandan geçince yoluna devam eder
    N.t += dt; N.fren0 ??= a.fren; if (N.tepki == null && a.fren > Math.max(.2, N.fren0 + .1)) N.tepki = N.t; if (ara > -1 && Math.abs(q.o - v.o) < 1.7) N.en = Math.min(N.en, ara); if (hiz < .3 && v.v < .3 && ara > -1) N.durdu = (N.durdu || 0) + dt;
    if (N.durdu > 2.2 || N.t > 12 || ara < -6) { if (N.durdu && N.en > .05 && N.en < 40 && !S.elendi) S.olay.push({ t: 'onfren', tepki: N.tepki, ara: N.en }); this.#birak(); }
  }

  /* ---------------------------------------------------- arkadan gelen ambulans */
  ambulans() { if (this.amb) return; if (this.ara) { this.ara = 0; return; } if (!this.#ambKoy()) this.ara = 90; }
  // 120 m geriden, aynı yoldan girer; yol çalışmasına yakınken ve yolun sonunda bekler. Önünde araç varsa onun hızına yakın gelir
  #ambKoy() {
    const { T, a } = this, Y = this.#yol(); if (!Y || this.#alanda()) return false; const y = Y.y; if (Y.s > y.L - (y.sonra.length || y.ana ? 120 : 330) || y.ana && Y.s > 1680 && Y.s < 2260) return false;
    for (let d = 120; d >= 76; d -= 11) { const s = Y.s - d; if (s < 6 || y.ana && s > 1890 && s < 2225) continue; const p = y.nokta(s), hiz = Math.min(19, ...T.arac.filter(b => b.yol && Math.cos(b.th - p.th) > .3 && (b.x - p.x) * Math.cos(p.th) + (b.y - p.y) * Math.sin(p.th) > 0 && Math.hypot(b.x - p.x, b.y - p.y) < 48).map(b => b.v + 5)); if (!this.#bos(p.x, p.y, 15) || Math.hypot(p.x - a.x, p.y - a.y) < 95 && !this.#gizli(p.x, p.y)) continue; this.amb = T.amb = { no: 900, tip: AMBULANS, yol: y, s, o: y.sg[y.ara(s)], serit: 0, a: BOYUT[AMBULANS][0], b: BOYUT[AMBULANS][1], v: hiz, v0: 23, x: p.x, y: p.y, th: p.th, renk: 0, dur: 0, on: null, fren: false, don: 0, sin: 0, kay: 0, t: 0, bek: 0 }; T.arac.push(T.amb); return true; } return false;
  }
  #ambSil() { const T = this.T; T.arac = T.arac.filter(v => v !== this.amb); this.amb = T.amb = null; }
  // siren sesi için: uzaklık, yaklaşma hızı, sağda mı solda mı
  siren() { const A = this.amb, a = this.a; if (!A) return null; const dx = A.x - a.x, dy = A.y - a.y, d = Math.hypot(dx, dy) || 1; return { d, yaklas: -((A.v * Math.cos(A.th) - a.vx * Math.cos(a.th)) * dx + (A.v * Math.sin(A.th) - a.vx * Math.sin(a.th)) * dy) / d, yan: (dx * Math.sin(a.th) - dy * Math.cos(a.th)) / d }; }
  #ambAdim(dt) {
    const A = this.amb, { T, a, S } = this; let y = A.yol; A.t += dt; const uz = Math.hypot(A.x - a.x, A.y - a.y);
    if (A.s > y.L - 9 && y.sonra.length) { const p = y.nokta(A.s), z = y.sonra[0], q = z.izdusum(p.x, p.y); A.yol = y = z; A.s = q.s; A.o += q.o; }
    if (y.ana && A.s > y.L - 14) { const q = y.izdusum(A.x, A.y, y.L / 2, y.L / 2, y.L / 2 - 400); if (q.uzak < 2.5 && Math.cos(y.nokta(q.s).th - A.th) > .9) { A.s = q.s; A.o += q.o - y.izdusum(A.x, A.y, y.L - 14, 20, 14).o; } }
    if (A.s > y.L - 8 || uz > 330 || A.t > 200 || A.gecti && uz > 95 && (uz > 170 || this.#gizli(A.x, A.y))) return this.#ambSil();
    const i0 = y.ara(A.s), sg = y.sg[i0], sl = y.sl[i0], tekMi = u => y.tw[y.ara(Math.min(y.L - 1, Math.max(0, A.s + u)))] === '1', tek = tekMi(0) || tekMi(24), gb = this.#gobekte(A.x, A.y, 13), ins = !!y.ana && A.s > 1915 && A.s < 2216, dar = !!y.dar && A.s > y.dar[0] - 14 && A.s < y.dar[1];
    // göbeğe ve daralan yere yaklaşırken sollamaz, tek sıra girer
    const ile = [14, 28, 42].some(d => { const p = y.nokta(Math.min(y.L, A.s + d)); return this.#gobekte(p.x, p.y, 5); }) || y.cik.some(([p, q]) => A.s > p - 40 && A.s < q), tekSira = gb || ile || ins || dar;
    const C = dar ? [y.dar[2]] : ins ? [.1] : gb || ile ? [sg] : tek ? [2.1, .6, -.5, -1.4] : T.bosalt(A) ? [sl] : [sl, (sl + sg) / 2, sg];
    // çevredeki araçlar yolun üstünde: ileri uzaklık (ds), yanal yer (o), yarı en (w), yarı boy (l), aynı yöndeki hız (v). Yandan gelen araç, geleceği yer kadar geniş sayılır
    const c = Math.cos(A.th), s = Math.sin(A.th), E = [], bak = (b, ben) => {
      const dx = b.x - A.x, dy = b.y - A.y, f = dx * c + dy * s; if (f < -14 || f > 95 || Math.abs(dx * s - dy * c) > 45) return null; const q = y.izdusum(b.x, b.y, A.s + f, 28, 28); if (q.uzak > 14) return null;
      const k = acf(b.th - y.nokta(q.s).th), ca = Math.abs(Math.cos(k)), sa = Math.abs(Math.sin(k)), e = { b, ben, ds: q.s - A.s, o: q.o, w: b.b * ca + b.a * sa + (sa > .5 ? Math.abs(b.v) * 1.1 : 0), l: b.a * ca + b.b * sa, v: b.v * Math.cos(k), uzak: q.uzak }; E.push(e); return e;
    };
    for (const b of T.arac) if (b !== A && b.yol) bak(b); const P = bak({ x: a.x, y: a.y, th: a.th, a: ON, b: .87, v: a.vx }, true);
    // oyuncu yol verdi mi: sağa çekildi, sağ kenarda gidiyor, durdu ya da kırmızıda bekliyor
    A.yakin = !!P && P.ds > -6 && P.ds < 60; if (P && P.ds > 0) {
      const hiz = Math.abs(a.vx), kirmizi = T.isik.some(g => g.durum !== 'y' && S.s < g.s && S.s > g.s - 32) && hiz < 3; A.yv = hiz < 2.5 ? (A.yv || 0) + dt : 0; const ip = y.ara(A.s + P.ds), yer = P.o - (y.tw[ip] === '1' ? 1.45 : y.sg[ip]); if (yer < -1.9) A.solda = true;      // yer: normal sürüş çizgisinden ne kadar sağda
      A.ver = yer > (A.solda ? -.7 : .65) || yer < -3.3 || A.yv > .8 || kirmizi || P.uzak > 6.5;
      if (P.ds < 50 && !A.ver && !gb && !ins && !dar && !this.#alanda() && !this.#gobekte(a.x, a.y, 14)) { A.bek += dt; if (A.bek > 3.5 && !A.soz) { A.soz = true; S.soyle('Arkanda ambulans var. Sağa yanaş, yol ver.'); } if (A.bek > 9.5 && !A.ceza) { A.ceza = true; S.hata('Ambulansa yol vermedin', 25, 'amb', 30); } }
      if (!A.ver && !A.ceza) P.w = 9;      // yol verilene dek arkasında bekler
    }
    if (P ? P.ds < -(A.a + ON + 1.5) : uz < 60 && (a.x - A.x) * c + (a.y - A.y) * s < -9) { if (!A.gecti) { A.gecti = true; if (!A.ceza && S.mod !== 'serbest') S.olay.push({ t: 'iyi', ad: 'Ambulansa yol verdin' }); } }
    // geçilecek yer: en uzun boş çizgi, yerinden az oynamak koşuluyla
    let hedef = A.o, en = -1e9, no = 0; for (const [i, h] of C.entries()) { let bos = 75; for (const e of E) { if (e.ds + e.l < -A.a || Math.abs(e.o - h) > e.w + A.b + .2) continue; bos = Math.min(bos, Math.max(0, e.ds - e.l - A.a) + Math.max(-30, e.v * 1.2)); } const p = bos - Math.abs(h - A.o) * 2.5 + (C.length === A.cn && i === A.hi ? 6 : 0); if (p > en) { en = p; hedef = h; no = i; } } A.hi = no; A.cn = C.length;
    // hız: viraj, göbek, ışık, yaya geçidi, öndekiler
    let vh = A.v0, bos = 1e9, vl = 0, durma = 1e9; for (const d of [4, 10, 18, 28, 40]) { const k = Math.abs(acf(y.yon(y.ara(Math.min(y.L - 1, A.s + d + 4))) - y.yon(y.ara(Math.min(y.L - 1, A.s + d - 4))))) / 8; vh = Math.min(vh, Math.sqrt(3 / Math.max(.004, k) + 2 * 2.4 * Math.max(0, d - 6))); } if (gb) vh = Math.min(vh, 8); if (ins || dar) vh = Math.min(vh, 9);
    for (const [q, g] of y.isik) { const d = q - 4.6 - A.a - A.s; if (d > -9 && d < 30 && g.durum !== 'y') vh = Math.min(vh, 7); } for (const z of y.gecit) { const d = z.s - 2.2 - A.a - A.s; if (d > -1.4 && d < 60 && T.yaya.trafikte(z, A.o, A.b)) durma = Math.min(durma, Math.max(.01, d)); }
    for (const e of E) if (e.ds > -4 && e.ds < 16 && e.w < 3) vh = Math.min(vh, tekSira && e.v > -1 && Math.abs(e.o - hedef) < e.w + A.b + .3 && Math.abs(e.o - A.o) > e.w + A.b ? Math.max(1.5, e.v - 3) : Math.max(8, e.v + 8));      // yanından geçerken; tek sıraya girecekse arkasına düşer
    for (const e of E) { if (e.ds < 0 || Math.abs(e.o - A.o) > e.w + A.b + .12 && !(Math.abs(e.o - hedef) < e.w + A.b + .12 && Math.abs(hedef - A.o) < 1)) continue; const g = e.ds - e.l - A.a; if (g < bos) { bos = g; vl = Math.max(0, e.v); } }
    const idm = (g, v, s0) => ((s0 + Math.max(0, A.v * .8 + A.v * (A.v - v) / 6.3)) / Math.max(.3, g)) ** 2, gec = Math.abs(hedef - A.o) > .3 ? 1.3 : P?.w === 9 ? 5 : 2.4; let ac = 2.6 * (1 - (A.v / Math.max(.5, vh)) ** 4 - Math.max(bos < 1e8 ? idm(bos, vl, gec) : 0, durma < 1e8 ? idm(durma + 1.4, 0, 1.4) : 0)); ac = kis(ac, -8, 2.6); if (uz < 26 && T.tehlike(A, a, i0)) ac = A.v > .1 ? -8 : 0;
    A.v = Math.max(0, A.v + ac * dt); A.fren = ac < -.9 || A.v < .3; A.dur = A.v < .3 ? A.dur + dt : 0; A.s += A.v * dt; const kh = Math.min(1.7, A.v * .13); A.kay = kis((hedef - A.o) * 1.6, -kh, kh); if (E.some(e => e.ds + e.l > -A.a - 1 && e.ds - e.l < A.a + 1 && e.w < 3 && (e.o - A.o) * A.kay > 0 && Math.abs(e.o - A.o) < e.w + A.b + .32)) A.kay = 0; A.o += A.kay * dt; A.don += A.v * dt / .35;
    const w = A.a * .63, f = y.nokta(Math.min(y.L, A.s + w), A.o), k = y.nokta(Math.max(0, A.s - w), A.o); A.x = (f.x + k.x) / 2; A.y = (f.y + k.y) / 2; A.th = Math.atan2(f.y - k.y, f.x - k.x) - Math.atan2(A.kay, Math.max(4, A.v));
  }
}
