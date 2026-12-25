// Renault Clio 4 (1.5 dCi 90) sürüş modeli. three.js'ten bağımsızdır.
export const CLIO = { m: 1290, Iz: 1750, L: 2.589, on: 1.178, arka: 1.411, cg: .137, yuk: .54, iz: 1.506, R: .309, hx: 2.03, hz: .87, direksiyonTur: 486, oran: 14.4,
  vites: { '-1': -3.545, 0: 0, 1: 3.727, 2: 1.947, 3: 1.29, 4: .914, 5: .702 }, son: 3.87, Cf: 78000, Cr: 92000, muOn: .93, muArka: 1.06 };
export const ISLAK = .6;      // ıslak asfaltta tutunma, kuruya göre
const TORK = [[0, 0], [600, 70], [900, 110], [1200, 150], [1500, 195], [1750, 220], [2500, 220], [3000, 208], [3500, 185], [4000, 160], [4500, 120], [4900, 40], [5200, 0]];
const tork = r => { for (let i = 1; i < TORK.length; i++) if (r < TORK[i][0]) { const [a, b] = TORK[i - 1], [c, d] = TORK[i]; return b + (d - b) * (r - a) / (c - a); } return 0; };
const sinir = (v, a, b) => v < a ? a : v > b ? b : v, G = 9.81, RPM = 30 / Math.PI;
const yumusak = (x, a, b) => { const t = sinir((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const A = CLIO.on - CLIO.cg, B = CLIO.arka + CLIO.cg;            // ağırlık merkezinden ön ve arka dingile
const YON = CLIO.m * G * B / CLIO.L, YARKA = CLIO.m * G * A / CLIO.L;   // duran aracın dingil yükleri (N)
// lastiğin yan kuvveti: al kayma açısı, kap tutunma sınırı, Fx aynı lastikteki itme ya da fren kuvveti
const yanal = (al, kap, Fx, K) => { const u = Math.min(.92, Math.abs(Fx) / kap), D = kap * Math.sqrt(1 - u * u), x = K * al / D; return -D * Math.tanh(x) * (1 - .1 * yumusak(Math.abs(x), 1.6, 5)); };
// asfaltın birkaç milimetrelik dalgası
const puruz = (s, f) => .0021 * Math.sin(s * .83 + f) + .0015 * Math.sin(s * 1.97 + f * 2.3) + .001 * Math.sin(s * 4.3 + f * 3.7);

export class Araba {
  constructor(H) { this.H = H; this.olay = []; this.tut = 1; this.kur(0, 0, 0); this.otomatik = true; }      // tut: yolun tutuşu (1 kuru)
  kur(x, y, th) {
    Object.assign(this, { x, y, th, vx: 0, vy: 0, r: 0, dir: 0, dirV: 0, topla: false, yonO: 0, dayali: false, motor: false, we: 0, vites: 0, gaz: 0, fren: 0, kavrama: 0, elfreni: true, ax: 0, ay: 0, sinyal: 0, dortlu: false, far: false, silecek: false, kemer: false, kor: 0, kod: 'P', yol: 0, donus: 0, stopSure: 0, vurus: 0, mars: 0, tekerDonus: 0, sonVites: 0, kavramaIc: 1, egim: 0, egimT: 0, kayma: 0, dis: 0, tirman: 0, vCarp: 0, lam: false, turbo: 0, bos: 0, asr: 0, abs: false, esp: 0, ivme: 0, sf: 0, sr: 0, Ff: 0, deO: 0, ust: false });
    this.y4 = this.#temas(); this.vyuk = 0; this.vp = 0; this.vr = 0; this.#govde(1, true); this.devrilen = new Set();
  }
  get hiz() { return this.vx * 3.6; }
  get rpm() { return this.we * RPM; }
  get delta() { return this.dir / CLIO.oran * Math.PI / 180; }
  // köprü koluna başından giren araç üst kata geçer; yükseklik ve engeller oradan alınır
  get kat() { return this.ust ? this.H.kol : this.H; }
  #katBak() { const z = this.H.kol?.yer(this.x, this.y) ?? null; if (z === null) this.ust = false; else if (!this.ust && z - this.H.h(this.x, this.y) < .4) this.ust = true; }
  #temas() { const c = Math.cos(this.th), s = Math.sin(this.th), H = this.kat, w = CLIO.iz / 2; return [[CLIO.on, w], [CLIO.on, -w], [-CLIO.arka, w], [-CLIO.arka, -w]].map(([a, b]) => H.zemin(this.x + c * a + s * b, this.y + s * a - c * b)); }
  marsBas() { if (this.motor) { this.motor = false; this.olay.push({ t: 'kontak', a: 0 }); return; } if (!this.otomatik && this.vites && this.kavrama < .7) { this.olay.push({ t: 'uyari', m: 'Marş için debriyaja bas ya da vitesi boşa al' }); return; } if (this.otomatik && this.kod !== 'P' && this.kod !== 'N') { this.kod = 'N'; this.vites = 0; } this.mars = .7; this.olay.push({ t: 'kontak', a: 1 }); }
  vitesAl(g) {                           // elle vites
    if (this.otomatik) return; if (g === this.vites) return;
    if (g && this.motor && this.kavrama < .6) { this.olay.push({ t: 'uyari', m: 'Vites için debriyaja tam bas' }); this.olay.push({ t: 'dis' }); return; }
    if (g === -1 && this.vx > 1) { this.olay.push({ t: 'uyari', m: 'Geri vites için önce dur' }); return; }
    this.vites = g; this.olay.push({ t: 'vites' });
  }
  kodAl(k) { if (!this.otomatik || k === this.kod) return; if ((k === 'R' && this.vx > 1) || ((k === 'D') && this.vx < -1) || (k === 'P' && Math.abs(this.vx) > .5)) { this.olay.push({ t: 'uyari', m: 'Önce tam dur' }); return; } this.kod = k; this.vites = k === 'D' ? 1 : k === 'R' ? -1 : 0; this.sonVites = 0; this.olay.push({ t: 'vites' }); }
  // girdi: {gaz, fren, kavrama, kavramaHiz, yon: -1..1 (+ sol, 0 bırakıldı), kol: oyun kolu | aci: tutulan direksiyonun açısı (derece, + sol), elHizi: en çok derece/sn, ham: gerçek direksiyon seti (el ve ayak zaten gerçek, gecikme eklenmez)}
  adim(dt, g) {
    const n = Math.max(1, Math.round(dt * 240)), h = dt / n, yak = (a, b, hiz) => a + sinir(b - a, -hiz * dt, hiz * dt);
    this.gaz = yak(this.gaz, g.gaz, g.ham ? 14 : 3.2); this.fren = yak(this.fren, g.fren, g.ham ? 16 : g.fren > this.fren ? 5.5 : 6); this.kavrama = g.kavrama >= this.kavrama ? yak(this.kavrama, g.kavrama, g.ham ? 16 : 9) : yak(this.kavrama, g.kavrama, g.kavramaHiz || 1.15);
    this.#katBak(); this.#engelTara(); for (let i = 0; i < n; i++) { this.#direksiyon(h, g); this.#ic(h); }
    this.#carpis(); this.#govde(dt);
  }
  // Direksiyon: önce elin ya da lastiğin istediği dönme hızı bulunur, direksiyon o hıza kendi ataletiyle ulaşır.
  #direksiyon(h, g) {
    const M = CLIO.direksiyonTur, v = Math.abs(this.vx), ileri = this.vx > 0, d = this.dir, ad = Math.abs(d), w = this.dirV; let hedef, tepki, iv;
    if (g.aci != null) {                 // tutulan direksiyon elle birlikte döner; dururken daha ağırdır
      const en = g.elHizi || (g.ham ? 2400 : v < .3 ? 560 : 820); hedef = sinir((g.aci - d) * (g.ham ? 38 : 16), -en, en); tepki = g.ham ? 90 : 34; iv = g.ham ? 9e4 : 14000; this.topla = false;
    } else if (g.yon || g.kol) {         // tuş ya da oyun kolu (kol ortadayken de tutulur): kollar hızlanarak çevirir, araç hızlandıkça daha yavaş ve daha az
      const y = Math.sign(g.yon), ters = d * y < 0; if (y !== this.yonO) this.topla = ters && ad > 70;
      const lim = Math.min(M, Math.atan(CLIO.L * 6.2 / Math.max(4, v * v)) * 57.3 * CLIO.oran * 1.15), en = 460 / (1 + v / 8.5) * (v < .3 ? .8 : 1);
      hedef = sinir((g.yon * lim - d) * 9, -en, en); tepki = 30; iv = 3600 / (1 + (v / 5) ** 1.5) * (w * y < 0 ? 3.5 : ters ? 1.8 : 1);   // dönen direksiyonu önce yakalar
    } else {                             // bırakıldı: ön lastiğin yan kuvveti ve dingil eğimi toplar. Dururken ve geri giderken kalır.
      let en = v < .25 ? 0 : Math.max(ileri ? 340 * yumusak(v, .9, 2.9) : 0, 130 * (1 - yumusak(ad, 35, 60))); if (this.topla && ad < 75) en = Math.max(en, 260);
      hedef = sinir(-d * (this.topla ? 6.5 : 3.8), -en, en);
      if (v > .25) { const u = Math.min(1, Math.abs(this.Ff) / (CLIO.muOn * this.tut * YON)), t = -this.Ff / (CLIO.m * B / CLIO.L) * 1260 * (1 - .6 * u * u) * (ileri ? 1 : -.2) - Math.sin(this.delta) * 1640 * v / (v + 1) * (ileri ? 1 : .3), dog = Math.sign(t) * Math.max(0, Math.abs(t) - 220) / (9 + .5 * v); if (dog * d < 0 && Math.abs(dog) > Math.abs(hedef)) hedef = sinir(dog, -ad * 11 - 8, ad * 11 + 8); }
      tepki = w * d > 0 ? 24 : 12; iv = 9000;
    }
    this.yonO = g.aci != null ? 0 : Math.sign(g.yon); this.dirV += sinir((hedef - w) * Math.min(1, tepki * h), -iv * h, iv * h); let y = d + this.dirV * h;
    if (Math.abs(y) >= M) { if (!this.dayali && Math.abs(this.dirV) > 60) this.olay.push({ t: 'dayandi' }); this.dayali = true; y = Math.sign(y) * M; this.dirV = 0; } else if (Math.abs(y) < M - 25) this.dayali = false;
    this.dir = y;
  }
  // Motor, debriyaj ve vites: ön tekerlerdeki itme kuvveti (N). vt: ön tekerin kendi yönündeki hızı, tutun: tutunma sınırı
  #guc(h, vt, tutun) {
    const C = CLIO, vv = Math.abs(this.vx), rpm = this.rpm, oto = this.otomatik; let kav = 1 - yumusak(this.kavrama, .28, .82), gaz = this.gaz;
    if (this.mars > 0) { this.mars -= h; this.we = 28 + 6 * Math.sin(this.mars * 40); if (this.mars <= 0) { this.motor = true; this.we = 95; } }
    if (oto) {
      if (this.kod === 'D' || this.kod === 'R') {
        this.sonVites += h;
        if (this.kod === 'D' && this.sonVites > .55) {   // bir üst vitese ancak motor orada boğulmayacaksa geçer
          const alt = 980 + gaz * 480, ust = Math.max(1750 + gaz * 1900, (alt + 170) * C.vites[this.vites] / (C.vites[this.vites + 1] || 1));
          if (rpm > ust && this.vites < 5) { this.vites++; this.sonVites = 0; } else if (this.vites > 1 && rpm < alt) { this.vites--; this.sonVites = 0; }
        }
        const dolu = yumusak(rpm, 880, 1500); kav = Math.max(0, this.fren > .06 && vv < 1.6 ? 0 : .235 * (1 - this.fren * 3), dolu * (gaz > .03 || vv > 2.2 ? 1 : .2));
        if (this.elfreni && gaz < .05) kav = 0;
      } else kav = 0;
    }
    const oran = C.vites[this.vites] * C.son, wi = this.vites ? vt / C.R * oran : this.we;
    const dol = yumusak(rpm, 1050, 1800) * gaz; this.turbo += (dol - this.turbo) * Math.min(1, h * (dol > this.turbo ? 1.2 + rpm / 1400 : 4));   // turbo dolana dek torkun yarısı
    this.bos += (sinir((845 - rpm) * .55, 0, 110) - this.bos) * Math.min(1, h * 10);   // rölanti düzenleyicisi biraz geç yetişir
    const ist = gaz > .01 && (!oto || !this.vites) ? Math.min(1, .16 + 1.05 * gaz) * sinir((900 + 4600 * gaz - rpm) / (250 + 500 * gaz), 0, 1) : gaz;   // düz viteste pedal devir ister: hafif basınca 1500 dolayında tutar, yük binince torku artırır
    let Te = 0; if (this.motor) { const pd = tork(rpm) * Math.min(ist, .55 + .45 * this.turbo) * (1 - .8 * this.asr); Te = Math.max(oto ? pd : Math.min(pd + this.bos, 1.35 * tork(rpm)), this.bos) - (14 + rpm * .0085) * (gaz > .02 ? .7 : 1); if (rpm > 4900) Te = -40; } else if (this.mars <= 0) Te = -this.we * .9;
    // otomatik vites geçişi: motor yeni devrine inerken torku kısılır, itme kesilmeden el değiştirir
    const gecis = oto && this.kod === 'D' && this.sonVites < .35 && vv > 1 && this.we > wi + 4, cek = Math.max(18, Te); if (gecis) Te = Math.min(Te, -35);
    let Tk = 0, patin = 0; if (this.vites) { const kap = gecis ? Math.min(330 * kav * kav, cek * 1.15) : 330 * kav * kav, en = tutun * C.R / (Math.abs(oran) * .93); Tk = sinir((this.we - wi) * 9, -kap, kap); if (Math.abs(Tk) > en) { Tk = Math.sign(Tk) * en; patin = 1; } }
    this.asr += (patin - this.asr) * Math.min(1, h * (patin ? 10 : 4)); this.we = Math.max(0, this.we + (Te - Tk) / .2 * h);
    if (this.motor && this.we * RPM < 430 && this.mars <= 0) { this.stopSure += h; if (this.stopSure > .12) { this.motor = false; this.stopSure = 0; this.olay.push({ t: 'stop' }); } } else this.stopSure = 0;
    this.kavramaIc = kav; return Tk * oran * .93 / C.R;
  }
  #ic(h) {
    const C = CLIO, H = this.kat, c = Math.cos(this.th), s = Math.sin(this.th), v = this.vx, vv = Math.abs(v), y = v < 0 ? -1 : 1; let r = this.r, vy = this.vy;   // vy ve r sola +
    if (!this.egimT || --this.egimT < 0) { const e = 1.2; this.egim = (H.h(this.x + c * e, this.y + s * e) - H.h(this.x - c * e, this.y - s * e)) / (2 * e); this.egimT = 6; }
    const d = this.delta, sd = Math.sin(d), cd = Math.cos(d), td = sd / cd, ce = 1 / Math.sqrt(1 + this.egim * this.egim), se = this.egim * ce, Fg = -C.m * G * se;
    // --- dingil yükleri: frende ağırlık öne, gazda arkaya biner
    const akt = C.m * C.yuk / C.L * (this.ax + G * se), Nf = Math.max(1500, YON * ce - akt), Nr = Math.max(1000, YARKA * ce + akt), kf = C.muOn * this.tut * Nf, kr = C.muArka * this.tut * Nr, yf = Math.min(.95, this.Ff / kf);
    const Fm = this.#guc(h, v * cd + (vy + A * r) * sd, kf * Math.sqrt(1 - yf * yf));
    // --- fren: iki dingile yüküne göre paylaşılır, tekerler kilitlenmez (ABS)
    const Fp = this.fren * C.m * G * .99, N = Nf + Nr; this.abs = vv > 1.4 && Fp * Nf / N > kf * .955;
    const Bf = Math.min(kf * .96, Fp * Nf / N) + (this.otomatik && this.kod === 'P' ? .6 * C.m * G : 0), Br = Math.min(kr * .96, Fp * Nr / N + (this.elfreni ? .3 * C.m * G : 0)), yuv = C.m * G * (.012 + .03 * d * d) + .41 * v * v + this.dis * C.m;
    // --- yanal: yürüme hızında lastik kaymaz, tekerin gösterdiği yere gider; hızlanınca lastik kuvvetli bisiklet modeli
    const top = Math.hypot(v, vy - B * r), kin = 1 - yumusak(top, 1.2, 3); let Me = C.m, itki, direnc;   // top: yana kayma hızı dahil toplam hız
    if (kin < 1) {
      const vb = Math.max(1, vv), rk = v * td / C.L, k = Math.min(1, Math.max(16, vv / .38) * h), Fx = Fm - y * Bf; let dF = 0;
      this.sf += (Math.atan2((vy + A * r) * cd - v * sd, vb) - this.sf) * k; this.sr += (Math.atan2(vy - B * r, vb) - this.sr) * k;   // lastik yanağının esnemesi: kuvvet biraz gecikir
      const Ff = yanal(this.sf, kf, Fx, C.Cf * (.3 + .7 * Nf / YON)), Fr = yanal(this.sr, kr, Br, C.Cr * (.3 + .7 * Nr / YARKA)), Yf = Ff * cd + Fx * sd;
      const sav = Math.abs(this.sr) - .07; this.esp = vv > 4 && sav > 0 ? Math.min(1, sav * 9) : 0; const Mesp = Math.sign(this.sr) * this.esp * 5200;   // ESP: arka savrulursa tek tekere fren yapıp burnu geri çevirir
      itki = Fm * cd + Fg - Ff * sd + C.m * vy * r; direnc = Bf * cd + Br + yuv + Math.abs(Mesp) * .8; let rn = r + (A * Yf - B * Fr + Mesp) / C.Iz * h, vn = vy + ((Yf + Fr) / C.m - v * r) * h;
      if (kin > 0) { const p = Math.min(1, kin * h * 60), dr = (rk - rn) * p, dv = (rk * B - vn) * p; dF = (B * C.m * dv + C.Iz * dr) / (C.L * h); rn += dr; vn += dv; itki -= dF * td; }
      this.Ff = Ff + dF / cd; this.kayma = Math.max(Math.abs(Ff) / kf, Math.abs(Fr) / kr) * yumusak(top, 1.2, 3); r = rn; vy = vn;
    } else {
      const q = (B * B + C.Iz / C.m) / (C.L * C.L); Me = C.m * (1 + q * td * td); itki = Fm / cd + Fg - C.m * q * td / (cd * cd) * (d - this.deO) / h * v; direnc = Bf / cd + Br + yuv;
      this.Ff = C.m * B / C.L * v * v * td / C.L / cd; this.sf = -this.Ff / C.Cf; this.sr = -C.m * A / C.L * v * v * td / C.L / C.Cr; this.kayma = this.esp = 0;
    }
    let nv; if (vv < .06 && Math.abs(itki) < direnc) nv = 0; else { const yon = vv < 1e-3 ? Math.sign(itki) : y; nv = v + (itki - yon * direnc) / Me * h; if (v && Math.sign(nv) !== y && Math.abs(itki) < direnc) nv = 0; }
    if (kin >= 1) { r = nv * td / C.L; vy = r * B; }
    // ivme: hızın değişimi, ax ve ay: gövdenin hissettiği kuvvet
    this.ivme += ((nv - v) / h - this.ivme) * Math.min(1, h * 14); this.ax += ((nv - v) / h - this.vy * this.r - this.ax) * Math.min(1, h * 14); this.ay += ((vy - this.vy) / h + nv * r - this.ay) * Math.min(1, h * 24); this.vx = nv; this.r = r; this.vy = vy; this.deO = d;
    const vc = vy - r * C.cg; this.x += (nv * c - vc * s) * h; this.y += (nv * s + vc * c) * h; this.th += r * h; this.yol += Math.abs(nv) * h; this.tekerDonus += nv / C.R * h;
  }
  #engelTara() { this.dis = 0; if (this.tirman > .02) this.dis = 2.2; }
  #govde(dt, ilk) {                      // yaylanma: 4 teker teması ve ağırlık aktarımı -> yükseklik, burun, yatma
    const t = this.#temas(), hh = (t[0] + t[1] + t[2] + t[3]) / 4; this.tirman = 0; for (let i = 0; i < 4; i++) this.tirman = Math.max(this.tirman, t[i] - (this.y4 ? this.y4[i] : t[i]));
    this.y4 = t; const p = Math.atan2((t[0] + t[1] - t[2] - t[3]) / 2, CLIO.L), ro = Math.atan2((t[1] + t[3] - t[0] - t[2]) / 2, CLIO.iz); this.yp = p; this.yr = ro;
    if (ilk) { this.gy = this.zy = hh; this.gp = this.zp = p; this.gr = this.zr = ro; return; }
    const s = this.yol, q = [puruz(s, 0), puruz(s, 1.9), puruz(s - CLIO.L, 0), puruz(s - CLIO.L, 1.9)], k = (1 - Math.exp(-dt * 28)), zy = this.zy, zp = this.zp, zr = this.zr;   // lastik zemindeki basamağı yumuşatır
    this.zy += (hh + (q[0] + q[1] + q[2] + q[3]) / 4 - zy) * k; this.zp += (p + (q[0] + q[1] - q[2] - q[3]) / 2 / CLIO.L - zp) * k; this.zr += (ro + (q[1] + q[3] - q[0] - q[2]) / 2 / CLIO.iz - zr) * k;
    const hy = (this.zy - zy) / dt, hp = (this.zp - zp) / dt, hr = (this.zr - zr) / dt, n = 4, h = Math.min(dt, .05) / n, bp = this.zp + sinir(this.ax * .0046, -.05, .035), br = this.zr + sinir(-this.ay * .0074, -.07, .07);
    for (let i = 0; i < n; i++) { this.vyuk += ((this.zy - this.gy) * 80 - (this.vyuk - hy) * 6) * h; this.gy += this.vyuk * h; this.vp += ((bp - this.gp) * 92 - (this.vp - hp) * 6.4) * h; this.gp += this.vp * h; this.vr += ((br - this.gr) * 105 - (this.vr - hr) * 6.8) * h; this.gr += this.vr * h; }
    if (Math.abs(this.gy - hh) > .5) { this.gy = this.zy = hh; this.vyuk = 0; }
  }
  trafik = []; yayalar = [];
  #it(nx, ny, d, tur, e) {               // engelden dışarı it, o yöndeki hızı söndür
    this.x += nx * d; this.y += ny * d; const c = Math.cos(this.th), s = Math.sin(this.th), wx = this.vx * c - this.vy * s, wy = this.vx * s + this.vy * c, vn = wx * nx + wy * ny;
    if (vn < 0) { const sd = -vn; const X = wx - nx * vn * 1.12, Y = wy - ny * vn * 1.12; this.vx = (X * c + Y * s) * (sd > 1 ? .85 : .97); this.vy = 0; this.r *= .4; if (sd > .25 || tur.includes('araç')) this.olay.push({ t: 'carpma', tur, siddet: sd, e }); this.vurus = Math.max(this.vurus, sd); }
  }
  #carpis() {
    this.vCarp = this.vx;               // çarpışma öncesi hız (kusur hesabı için)
    const C = CLIO, k = [...this.kat.yakin(this.x, this.y, 4)]; if (!this.ust) for (const t of this.trafik) if (Math.hypot(t.x - this.x, t.y - this.y) < 9) k.push({ t: 2, x: t.x, y: t.y, th: t.th, a: t.a, b: t.b, tur: 'araç', arac: t }); if (!this.ust) k.push(...this.yayalar);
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
