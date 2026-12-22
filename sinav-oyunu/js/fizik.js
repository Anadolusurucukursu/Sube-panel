// Renault Clio 4 (1.5 dCi 90, 5 ileri) sürüş modeli. three.js'ten bağımsızdır.
import { BOYUT } from './harita.js';
export const CLIO = { m: 1290, Iz: 1750, L: 2.589, on: 1.231, arka: 1.358, cg: 0.19, iz: 1.506, R: .309, hx: 2.03, hz: .87, direksiyonTur: 504, oran: 15.3,
  vites: { '-1': -3.545, 0: 0, 1: 3.727, 2: 1.947, 3: 1.29, 4: .914, 5: .702 }, son: 3.87, Cf: 78000, Cr: 92000, mu: .95 };
const TORK = [[0, 0], [600, 70], [900, 110], [1200, 150], [1500, 195], [1750, 220], [2500, 220], [3000, 208], [3500, 185], [4000, 160], [4500, 120], [4900, 40], [5200, 0]];
const tork = r => { for (let i = 1; i < TORK.length; i++) if (r < TORK[i][0]) { const [a, b] = TORK[i - 1], [c, d] = TORK[i]; return b + (d - b) * (r - a) / (c - a); } return 0; };
const sinir = (v, a, b) => v < a ? a : v > b ? b : v, G = 9.81, RPM = 30 / Math.PI;
const yumusak = (x, a, b) => { const t = sinir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export class Araba {
  constructor(H) { this.H = H; this.olay = []; this.kur(0, 0, 0); this.otomatik = true; }
  kur(x, y, th) {
    Object.assign(this, { x, y, th, vx: 0, vy: 0, r: 0, dir: 0, motor: false, we: 0, vites: 0, gaz: 0, fren: 0, kavrama: 0, elfreni: true, ax: 0, ay: 0, sinyal: 0, dortlu: false, kemer: false, kor: 0, kod: 'P', yol: 0, donus: 0, stopSure: 0, vurus: 0, mars: 0, tekerDonus: 0, sonVites: 0, kavramaIc: 1, egim: 0, egimT: 0, kayma: 0, dis: 0, tirman: 0, vCarp: 0, lam: false });
    this.y4 = this.#temas(); const t = this.y4; this.gy = (t[0] + t[1] + t[2] + t[3]) / 4; this.gp = 0; this.gr = 0; this.vyuk = 0; this.vp = 0; this.vr = 0; this.#govde(1, true); this.devrilen = new Set();
  }
  get hiz() { return this.vx * 3.6; }
  get rpm() { return this.we * RPM; }
  get delta() { return this.dir / CLIO.oran * Math.PI / 180; }
  #temas() { const c = Math.cos(this.th), s = Math.sin(this.th), H = this.H, w = CLIO.iz / 2; return [[CLIO.on, w], [CLIO.on, -w], [-CLIO.arka, w], [-CLIO.arka, -w]].map(([a, b]) => H.zemin(this.x + c * a + s * b, this.y + s * a - c * b)); }
  marsBas() { if (this.motor) { this.motor = false; this.olay.push({ t: 'kontak', a: 0 }); return; } if (!this.otomatik && this.vites && this.kavrama < .7) { this.olay.push({ t: 'uyari', m: 'Marş için debriyaja bas ya da vitesi boşa al' }); return; } if (this.otomatik && this.kod !== 'P' && this.kod !== 'N') { this.kod = 'N'; } this.mars = .7; this.olay.push({ t: 'kontak', a: 1 }); }
  vitesAl(g) {                           // elle vites
    if (this.otomatik) return; if (g === this.vites) return;
    if (g && this.motor && this.kavrama < .6) { this.olay.push({ t: 'uyari', m: 'Vites için debriyaja tam bas' }); this.olay.push({ t: 'dis' }); return; }
    if (g === -1 && this.vx > 1) { this.olay.push({ t: 'uyari', m: 'Geri vites için önce dur' }); return; }
    this.vites = g; this.olay.push({ t: 'vites' });
  }
  kodAl(k) { if (!this.otomatik || k === this.kod) return; if ((k === 'R' && this.vx > 1) || ((k === 'D') && this.vx < -1) || (k === 'P' && Math.abs(this.vx) > .5)) { this.olay.push({ t: 'uyari', m: 'Önce tam dur' }); return; } this.kod = k; this.vites = k === 'D' ? 1 : k === 'R' ? -1 : 0; this.sonVites = 0; this.olay.push({ t: 'vites' }); }
  // girdi: {gaz, fren, kavrama, yon(-1..1, + sol) | aci(derece, + sol) , tut}
  adim(dt, g) {
    const n = Math.max(1, Math.round(dt * 240)), h = dt / n; this.#direksiyon(dt, g);
    const yak = (a, b, hiz) => a + sinir(b - a, -hiz * dt, hiz * dt);
    this.gaz = yak(this.gaz, g.gaz, 3.2); this.fren = yak(this.fren, g.fren, g.fren > this.fren ? 4.5 : 7); this.kavrama = g.kavrama >= this.kavrama ? yak(this.kavrama, g.kavrama, 9) : yak(this.kavrama, g.kavrama, g.kavramaHiz || 1.15);
    this.#engelTara(); for (let i = 0; i < n; i++) this.#ic(h);
    this.#carpis(); this.#govde(dt);
  }
  #direksiyon(dt, g) {
    const v = Math.abs(this.vx), M = CLIO.direksiyonTur;
    if (g.aci != null) { this.dir += sinir(g.aci - this.dir, -1100 * dt, 1100 * dt); }
    else if (g.yon) {                    // tuşla: hız arttıkça daha yavaş ve daha az
      const lim = Math.min(M, Math.atan(CLIO.L * 6.2 / Math.max(4, v * v)) * 57.3 * CLIO.oran * 1.25), hiz = 430 / (1 + v / 9) + 60, hedef = g.yon * lim;
      const ters = Math.sign(this.dir) === -Math.sign(g.yon) ? 1.7 : 1; this.dir += sinir(hedef - this.dir, -hiz * ters * dt, hiz * ters * dt);
    } else { const geri = Math.min(420, v * 62) * dt; this.dir += sinir(-this.dir, -geri, geri); }   // kaster: yalnız araç yürürken toplar
    this.dir = sinir(this.dir, -M, M);
  }
  #ic(h) {
    const C = CLIO, dirY = this.th, c = Math.cos(dirY), s = Math.sin(dirY), v = this.vx, H = this.H;
    if (!this.egimT || --this.egimT < 0) { const e = 1.2; this.egim = (H.h(this.x + c * e, this.y + s * e) - H.h(this.x - c * e, this.y - s * e)) / (2 * e); this.egimT = 6; }
    // --- motor
    if (this.mars > 0) { this.mars -= h; this.we = 28 + 6 * Math.sin(this.mars * 40); if (this.mars <= 0) { this.motor = true; this.we = 95; } }
    let kav = 1 - yumusak(this.kavrama, .28, .82), gaz = this.gaz, oto = this.otomatik, rpm = this.rpm;
    if (oto) {
      if (this.kod === 'D' || this.kod === 'R') {
        this.sonVites += h;
        if (this.kod === 'D' && this.sonVites > .55) { const ust = 1750 + gaz * 1900, alt = 1050 + gaz * 500; if (rpm > ust && this.vites < 5) { this.vites++; this.sonVites = 0; } else if (this.vites > 1 && rpm < alt) { this.vites--; this.sonVites = 0; } }
        const dolu = yumusak(rpm, 880, 1500); kav = Math.max(this.fren > .06 && Math.abs(v) < 1.6 ? 0 : .2 * (1 - this.fren * 3), dolu * (gaz > .03 || Math.abs(v) > 2.2 ? 1 : .2)); kav = Math.max(0, kav);
        if (this.sonVites < .22 && this.vites > 1) { kav *= .25; gaz *= .3; } if (this.elfreni && gaz < .05) kav = 0;
      } else kav = 0;
    }
    const oran = C.vites[this.vites] * C.son, wi = this.vites ? v / C.R * oran : this.we;
    let Te = 0; if (this.motor) { const bos = sinir((845 - rpm) * .55, 0, 110); Te = Math.max(tork(rpm) * gaz, bos) - (14 + rpm * .0085) * (gaz > .02 ? .7 : 1); if (rpm > 4900) Te = -40; } else if (this.mars <= 0) Te = -this.we * .9;
    let Tk = 0; if (this.vites) { const kap = 330 * kav * kav; Tk = sinir((this.we - wi) * 9, -kap, kap); }
    this.we = Math.max(0, this.we + (Te - Tk) / .2 * h);
    if (this.motor && this.we * RPM < 430 && this.mars <= 0) { this.stopSure += h; if (this.stopSure > .12) { this.motor = false; this.stopSure = 0; this.olay.push({ t: 'stop' }); } } else this.stopSure = 0;
    this.kavramaIc = kav;
    // --- boyuna
    const Fm = Tk * oran * .93 / C.R, eg = this.egim, Fg = -C.m * G * eg / Math.sqrt(1 + eg * eg);
    const tut = this.fren * 1.02 * C.mu * C.m * G + (this.elfreni ? .42 * C.m * G : 0) + (oto && this.kod === 'P' ? .6 * C.m * G : 0) + this.dis * C.m;
    const surt = .012 * C.m * G + .41 * v * v, it = Fm + Fg, F0 = it + C.m * this.vy * this.r;
    let nv; if (Math.abs(v) < .06 && Math.abs(F0) < tut + surt) nv = 0; else { const yon = Math.abs(v) < 1e-3 ? Math.sign(F0) : Math.sign(v); nv = v + (F0 - yon * (tut + surt)) / C.m * h; if (v && Math.sign(nv) !== Math.sign(v) && Math.abs(F0) < tut + surt) nv = 0; }
    this.ax += ((nv - v) / h - this.ax) * Math.min(1, h * 14);
    // --- yanal: düşük hızda kinematik, yüksekte lastik kuvvetli bisiklet modeli
    const d = this.delta, a = C.on - C.cg, b = C.arka + C.cg, vv = Math.abs(v), kin = 1 - yumusak(vv, 3, 6), rk = v * Math.tan(d) / C.L;
    let r = this.r, vy = this.vy;        // vy sola +, r sola +
    if (kin < 1) {
      const u = Math.max(2.5, vv), sg = Math.sign(v) || 1, af = Math.atan2(vy + a * r, u) - d * sg, ar = Math.atan2(vy - b * r, u);
      const Nf = C.m * G * b / C.L, Nr = C.m * G * a / C.L, uz = Math.min(.92, Math.abs(this.ax) / (C.mu * G)), k = Math.sqrt(1 - uz * uz);
      const doy = (x, N, K) => { const m = C.mu * N * k; return -m * Math.tanh(K * x / m); };
      const Ff = doy(af, Nf, C.Cf), Fr = doy(ar, Nr, C.Cr), rn = r + (a * Ff - b * Fr) / C.Iz * h, vn = vy + ((Ff + Fr) / C.m - v * r) * h;
      this.kayma = Math.max(Math.abs(af), Math.abs(ar)); r = rn; vy = vn;
    } else this.kayma = 0;
    r += (rk - r) * Math.min(1, kin * h * 60); vy += (rk * b - vy) * Math.min(1, kin * h * 60); if (kin >= 1) { r = rk; vy = rk * b; }
    this.vx = nv; this.r = r; this.vy = vy; this.ay = v * r;
    const vc = vy - r * C.cg; this.x += (nv * c - vc * s) * h; this.y += (nv * s + vc * c) * h; this.th += r * h; this.yol += Math.abs(nv) * h; this.tekerDonus += nv / C.R * h;
  }
  #engelTara() { this.dis = 0; if (this.tirman > .02) this.dis = 2.2; }
  #govde(dt, ilk) {                      // yaylanma: 4 teker teması -> yükseklik, kafa sallama, yatma
    const t = this.#temas(), hh = (t[0] + t[1] + t[2] + t[3]) / 4; this.tirman = 0; for (let i = 0; i < 4; i++) this.tirman = Math.max(this.tirman, t[i] - (this.y4 ? this.y4[i] : t[i]));
    this.y4 = t; const p = Math.atan2((t[0] + t[1] - t[2] - t[3]) / 2, CLIO.L), ro = Math.atan2((t[1] + t[3] - t[0] - t[2]) / 2, CLIO.iz);
    const hp = p + sinir(this.ax * .0052, -.05, .035), hr = ro + sinir(-this.ay * .0062, -.06, .06);
    if (ilk) { this.gy = hh; this.gp = p; this.gr = ro; this.yp = p; this.yr = ro; return; }
    const n = 3, h = Math.min(dt, .05) / n; for (let i = 0; i < n; i++) { this.vyuk += ((hh - this.gy) * 150 - this.vyuk * 15) * h; this.gy += this.vyuk * h; this.vp += ((hp - this.gp) * 90 - this.vp * 11) * h; this.gp += this.vp * h; this.vr += ((hr - this.gr) * 90 - this.vr * 11) * h; this.gr += this.vr * h; }
    this.yp = p; this.yr = ro; if (Math.abs(this.gy - hh) > .5) { this.gy = hh; this.vyuk = 0; }
  }
  trafik = [];
  #it(nx, ny, d, tur, e) {               // engelden dışarı it, o yöndeki hızı söndür
    this.x += nx * d; this.y += ny * d; const c = Math.cos(this.th), s = Math.sin(this.th), wx = this.vx * c - this.vy * s, wy = this.vx * s + this.vy * c, vn = wx * nx + wy * ny;
    if (vn < 0) { const sd = -vn; const X = wx - nx * vn * 1.12, Y = wy - ny * vn * 1.12; this.vx = (X * c + Y * s) * (sd > 1 ? .85 : .97); this.vy = 0; this.r *= .4; if (sd > .25 || tur.includes('araç')) this.olay.push({ t: 'carpma', tur, siddet: sd, e }); this.vurus = Math.max(this.vurus, sd); }
  }
  #carpis() {
    this.vCarp = this.vx;               // çarpışma öncesi hız (kusur hesabı için)
    const C = CLIO, k = [...this.H.yakin(this.x, this.y, 4)]; for (const t of this.trafik) if (Math.hypot(t.x - this.x, t.y - this.y) < 9) k.push({ t: 2, x: t.x, y: t.y, th: t.th, a: t.a, b: t.b, tur: 'araç', arac: t });
    for (const e of k) {
      const c = Math.cos(this.th), s = Math.sin(this.th);
      if (e.t === 0) {
        if (this.devrilen.has(e.tur + e.no)) continue; const dx = e.x - this.x, dy = e.y - this.y, lx = dx * c + dy * s, lz = dx * s - dy * c, qx = sinir(lx, -C.hx, C.hx), qz = sinir(lz, -C.hz, C.hz), d = Math.hypot(lx - qx, lz - qz);
        if (d >= e.r) continue;
        if (e.tur === 'duba' || e.tur === 'koni') { this.devrilen.add(e.tur + e.no); this.olay.push({ t: 'devir', tur: e.tur, no: e.no, x: Math.cos(this.th) * Math.sign(this.vx || 1), y: Math.sin(this.th) * Math.sign(this.vx || 1) }); continue; }
        const ex = C.hx - Math.abs(lx), ez = C.hz - Math.abs(lz); let nx, nz, p; if (d > 1e-6) { nx = (qx - lx) / d; nz = (qz - lz) / d; p = e.r - d; } else if (ex < ez) { nx = -Math.sign(lx); nz = 0; p = ex + e.r; } else { nx = 0; nz = -Math.sign(lz); p = ez + e.r; }
        this.#it(nx * c + nz * s, nx * s - nz * c, p, e.tur, e);
      } else if (e.t === 1) {
        const f = (px, py) => { const dx = px - this.x, dy = py - this.y; return [dx * c + dy * s, dx * s - dy * c]; }; let [ax, az] = f(e.ax, e.ay), [bx, bz] = f(e.bx, e.by), t0 = 0, t1 = 1, ok = true; const dx = bx - ax, dz = bz - az;
        for (const [p, q] of [[-dx, ax + C.hx], [dx, C.hx - ax], [-dz, az + C.hz], [dz, C.hz - az]]) { if (Math.abs(p) < 1e-9) { if (q < 0) { ok = false; break; } } else { const u = q / p; if (p < 0) t0 = Math.max(t0, u); else t1 = Math.min(t1, u); } }
        if (!ok || t0 > t1) continue; const l = Math.hypot(dx, dz) || 1; let nx = dz / l, nz = -dx / l, uz = -(ax * nx + az * nz); if (uz < 0) { nx = -nx; nz = -nz; uz = -uz; }
        const yar = Math.abs(nx) * C.hx + Math.abs(nz) * C.hz, p = yar - uz; if (p > 0 && p < 1.2) this.#it(nx * c + nz * s, nx * s - nz * c, p, e.tur, e);
      } else {
        const A = [[c, s], [s, -c]], cb = Math.cos(e.th), sb = Math.sin(e.th), B = [[cb, sb], [sb, -cb]], dx = this.x - e.x, dy = this.y - e.y; let en = 1e9, N = null;
        for (const q of [...A, ...B]) { const m = dx * q[0] + dy * q[1], ra = C.hx * Math.abs(q[0] * A[0][0] + q[1] * A[0][1]) + C.hz * Math.abs(q[0] * A[1][0] + q[1] * A[1][1]), rb = e.a * Math.abs(q[0] * B[0][0] + q[1] * B[0][1]) + e.b * Math.abs(q[0] * B[1][0] + q[1] * B[1][1]), p = ra + rb - Math.abs(m); if (p <= 0) { N = null; en = -1; break; } if (p < en) { en = p; N = [q[0] * Math.sign(m || 1), q[1] * Math.sign(m || 1)]; } }
        if (N && en > 0) this.#it(N[0], N[1], Math.min(en, .6), e.tur, e);
      }
    }
  }
  koseler() { const c = Math.cos(this.th), s = Math.sin(this.th), C = CLIO; return [[C.hx, C.hz], [C.hx, -C.hz], [-C.hx, -C.hz], [-C.hx, C.hz]].map(([a, b]) => [this.x + c * a + s * b, this.y + s * a - c * b]); }
  tekerler() { const c = Math.cos(this.th), s = Math.sin(this.th), w = CLIO.iz / 2; return [[CLIO.on, w], [CLIO.on, -w], [-CLIO.arka, w], [-CLIO.arka, -w]].map(([a, b]) => [this.x + c * a + s * b, this.y + s * a - c * b]); }
}
