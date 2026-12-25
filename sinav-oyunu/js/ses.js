// Oyunun bütün sesleri kodla üretilir: dizel motor, yol ve rüzgâr, lastik, yağmur, dolu, gök gürültüsü, silecek, sinyal rölesi, park sensörü, uyarılar.
const kis = (v, a, b) => v < a ? a : v > b ? b : v;

export class Ses {
  constructor() { this.acik = true; this.ctx = null; this.sens = 0; this.kon = false; }

  // yalnızca bir tıklama içinden çağrılır
  baslat() {
    if (this.ctx) { this.ctx.resume?.().catch(() => { }); return; }
    try {
      const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.ana = C.createGain(); this.ana.gain.value = this.acik ? .8 : 0;
      const sik = C.createDynamicsCompressor(); sik.threshold.value = -16; sik.ratio.value = 5; this.ana.connect(sik).connect(C.destination);
      this.#motor(); this.#zemin(); C.resume?.().catch(() => { });
    } catch { this.ctx = null; }
  }

  sus(kapali) { this.acik = !kapali; if (this.ana) this.ana.gain.setTargetAtTime(kapali ? 0 : .8, this.ctx.currentTime, .05); }
  beklet(b) { if (this.ctx) (b ? this.ctx.suspend?.() : this.ctx.resume?.())?.catch?.(() => { }); }

  #gurultu(sn = 2, renk = 0) {                 // renk: 0 beyaz, 1 pembemsi
    const C = this.ctx, b = C.createBuffer(1, C.sampleRate * sn, C.sampleRate), d = b.getChannelData(0); let p = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; p = p * .97 + w * .03; d[i] = renk ? p * 6 : w; }
    const s = C.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s;
  }

  // tavana düşen yağmur: her damla kısa, tok bir vuruş. say: saniyede kaç, f0-f1: perde, uz: vuruşun uzunluğu (dolu daha seyrek, tiz ve kısa)
  #damla(sn = 3.7, say = 260, f0 = 330, f1 = 1830, uz = .0022) {
    const C = this.ctx, n = C.sampleRate * sn | 0, b = C.createBuffer(1, n, C.sampleRate), d = b.getChannelData(0); for (let k = sn * say | 0; k--;) { let i = Math.random() * n | 0; const g = .12 + .88 * Math.random() ** 3, f = (f0 + (f1 - f0) * Math.random()) * 6.283 / C.sampleRate, s = 1 / (C.sampleRate * uz * (1 + 2.27 * Math.random())); for (let j = 0, e = 1; e > .01; j++, e *= 1 - s) { d[i] += g * e * Math.sin(f * j) * .5; if (++i === n) i = 0; } }
    const s = C.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s;
  }

  #motor() {
    const C = this.ctx, M = this.m = {};
    // yanma darbeleri: yarım mertebe temel, dört silindir baskın
    const n = 40, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) { const g = (k % 4 === 0 ? 1 : k % 2 === 0 ? .62 : .2) / Math.pow(k, .82), f = Math.sin(k * 12.9898) * 43758.5453 % 6.283; re[k] = g * Math.cos(f); im[k] = g * Math.sin(f); }
    M.o = C.createOscillator(); M.o.setPeriodicWave(C.createPeriodicWave(re, im)); M.o.frequency.value = 14;
    M.f = C.createBiquadFilter(); M.f.type = 'lowpass'; M.f.frequency.value = 300; M.f.Q.value = .6; M.g = C.createGain(); M.g.gain.value = 0;
    M.o.connect(M.f).connect(M.g).connect(this.ana); M.o.start();
    // dizel tıkırtısı: darbeyle açılıp kapanan bant geçiren gürültü
    const nz = this.#gurultu(1.7), bp = M.bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = .9;
    const dar = C.createGain(); dar.gain.value = 0; M.lo = C.createOscillator(); M.lo.type = 'sawtooth'; M.lo.frequency.value = 28; const sh = C.createWaveShaper(), eg = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 127.5 - 1; eg[i] = Math.pow(Math.max(0, (x + 1) / 2), 5); } sh.curve = eg; M.lo.connect(sh).connect(dar.gain); M.lo.start();
    M.tg = C.createGain(); M.tg.gain.value = 0; nz.connect(bp).connect(dar).connect(M.tg).connect(this.ana);
    // turbo ıslığı
    M.tu = C.createOscillator(); M.tu.type = 'sine'; M.tu.frequency.value = 2000; M.tug = C.createGain(); M.tug.gain.value = 0; M.tu.connect(M.tug).connect(this.ana); M.tu.start();
  }

  #zemin() {
    const C = this.ctx, Z = this.z = {}, zin = (kaynak, tip, fr, q = .7) => { const f = C.createBiquadFilter(), g = C.createGain(); f.type = tip; f.frequency.value = fr; f.Q.value = q; g.gain.value = 0; kaynak.connect(f).connect(g).connect(this.ana); return { f, g }; };
    const p = this.#gurultu(3.1, 1), w = this.#gurultu(2.3);
    Z.yol = zin(p, 'lowpass', 300); Z.ruzgar = zin(w, 'bandpass', 900, .4); Z.lastik = zin(w, 'bandpass', 1050, 7); Z.lastik2 = zin(w, 'bandpass', 1530, 9); Z.sehir = zin(p, 'lowpass', 190); Z.surt = zin(w, 'bandpass', 560, 1.3);
    // yağmur: içeride tavana vuran damlalar, dışarıda sokağın hışırtısı; ıslak yolda tekerin savurduğu su
    Z.tavan = zin(this.#damla(), 'lowpass', 2100, .4); Z.hisir = zin(w, 'highpass', 2500, .4); Z.su = zin(w, 'bandpass', 2300, .45); Z.dolu = zin(this.#damla(2.9, 85, 900, 4300, .0011), 'highpass', 600, .4); Z.yel = zin(p, 'bandpass', 420, 1.4);
    // elektrikli direksiyonun ince uğultusu
    Z.eps = C.createOscillator(); Z.eps.type = 'triangle'; Z.eps.frequency.value = 240; Z.epsg = C.createGain(); Z.epsg.gain.value = 0; Z.eps.connect(Z.epsg).connect(this.ana); Z.eps.start();
    Z.gecen = zin(p, 'bandpass', 420, .5); if (C.createStereoPanner) { Z.pan = C.createStereoPanner(); Z.gecen.g.disconnect(); Z.gecen.g.connect(Z.pan).connect(this.ana); }
  }

  // her karede: a araç, d {ic, durdu, gecen:{d,v,yan}, sensor (m), k: Kosul}
  guncelle(a, dt, d) {
    const C = this.ctx; if (!C || !this.m) return; const K = d.k, t = C.currentTime, M = this.m, Z = this.z, v = Math.abs(a.vx), rpm = Math.max(0, a.rpm), cal = a.motor || a.mars > 0, k = (p, x, s = .05) => { if (Number.isFinite(x)) p.setTargetAtTime(x, t, s); }, sus = d.durdu ? 0 : 1, ic = d.ic;
    const yuk = a.motor ? a.gaz : 0, f = Math.max(6, rpm / 60);
    k(M.o.frequency, f, .02); k(M.lo.frequency, f * 2, .02);
    k(M.f.frequency, (ic ? 170 : 330) + yuk * (ic ? 420 : 900) + rpm * (ic ? .06 : .13)); k(M.g.gain, sus * (cal ? (ic ? .2 : .3) * (.62 + yuk * .55 + rpm / 9000) : 0), .06);
    k(M.bp.frequency, 1250 + rpm * .22); k(M.tg.gain, sus * (a.motor ? (ic ? .035 : .16) * (.75 + yuk * .7) * kis(1.25 - rpm / 6000, .4, 1.2) : 0), .06);
    k(M.tu.frequency, 1400 + rpm * .9); k(M.tug.gain, sus * (a.motor ? .0035 * yuk * kis((rpm - 1400) / 1800, 0, 1) : 0), .15);
    const h = v / 14; k(Z.yol.f.frequency, 160 + v * 26); k(Z.yol.g.gain, sus * Math.min(.5, .3 * Math.pow(h, 1.25)) * (ic ? 1 : .8) * (1 - .4 * K.ort)); k(Z.ruzgar.g.gain, sus * Math.min(.05, .012 * h * h));
    // lastik: tutunmanın üçte ikisinden sonra ötmeye başlar, ABS çalışınca kesik kesik öter; dururken direksiyon çevrilince asfalta sürter
    const kay = v > 1.5 ? kis(((a.kayma || 0) - .64) * 3.2, 0, 1) + (a.abs ? (Math.sin(t * 69) > 0 ? .55 : .15) : 0) : 0, cev = kis(Math.abs(a.dirV || 0) / 420, 0, 1), sur = cev * kis(1 - v / 1.3, 0, 1);
    k(Z.surt.g.gain, sus * sur * (ic ? .055 : .1), .03); k(Z.surt.f.frequency, 420 + cev * 320); k(Z.eps.frequency, 190 + cev * 210, .04); k(Z.epsg.gain, sus * (a.motor ? cev * (ic ? .011 : .003) : 0), .04); k(Z.lastik.g.gain, sus * Math.min(1, kay) * .22, .04); k(Z.lastik2.g.gain, sus * Math.min(1, kay) * .12, .04); k(Z.lastik.f.frequency, 880 + v * 16);
    k(Z.sehir.g.gain, sus * (ic ? .05 : .1) * (1 - .45 * K.ort), .4); { const y = sus * (K.yag / .62) ** 1.2, su = sus * K.isl * (1 - .7 * K.ort), es = .55 + .45 * Math.sin(t * .9 + 2 * Math.sin(t * .37)); k(Z.yel.f.frequency, 300 + 260 * es, .3); k(Z.yel.g.gain, sus * Math.max(0, K.ruz - .4) * es * (ic ? .3 : .55), .3); k(Z.dolu.g.gain, sus * K.dolu * (ic ? .42 : .12), .3); k(Z.tavan.g.gain, y * (ic ? .3 : .02), .3); k(Z.hisir.g.gain, y * (ic ? .006 : .034), .3); k(Z.su.g.gain, su * Math.min(.13, .085 * Math.pow(h, 1.4)) * (ic ? .55 : 1), .1); }
    const g = d.gecen; k(Z.gecen.f.frequency, 420 + 1080 * K.isl, .3); k(Z.gecen.g.gain, sus * (g ? kis((.32 + .48 * K.isl) * g.v / 10 * Math.pow(4 / Math.max(3, g.d), 1.5), 0, .35) * (ic ? .55 : 1) : 0), .08); if (Z.pan && g) k(Z.pan.pan, kis(g.yan / 8, -.9, .9), .08);
    // park sensörü
    if (d.sensor != null && d.sensor < 1.5 && sus) { this.sens -= dt; if (this.sens <= 0) { this.#bip(1180, .05, .1); this.sens = d.sensor < .3 ? .07 : .1 + (d.sensor - .3) * .42; } } else this.sens = 0;
  }

  #bip(fr, sn, g, tip = 'sine', son) { const C = this.ctx; if (!C) return; const o = C.createOscillator(), e = C.createGain(), t = C.currentTime; o.type = tip; o.frequency.setValueAtTime(fr, t); if (son) o.frequency.exponentialRampToValueAtTime(son, t + sn); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + .006); e.gain.setValueAtTime(g, t + sn * .7); e.gain.linearRampToValueAtTime(0, t + sn); o.connect(e).connect(this.ana); o.start(t); o.stop(t + sn + .02); }
  #vur(fr, q, sn, g, ge = 0) { const C = this.ctx; if (!C) return; const n = Math.ceil(C.sampleRate * sn), b = C.createBuffer(1, n, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); const s = C.createBufferSource(), f = C.createBiquadFilter(), e = C.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = fr; f.Q.value = q; e.gain.value = g; s.connect(f).connect(e).connect(this.ana); s.start(C.currentTime + ge); }

  // gök gürültüsü: yakına düşen şimşek çatlar, uzaktaki yuvarlanarak gelir. u: uzaklığı (m)
  gok(u, ic) {
    const C = this.ctx; if (!C || !this.acik) return; if (!this.gokB) { const n = C.sampleRate * 6 | 0, d = (this.gokB = C.createBuffer(1, n, C.sampleRate)).getChannelData(0); let p = 0, z = 0, h = 1; for (let i = 0; i < n; i++) { if (i % 2400 === 0) h = .35 + Math.random() * 1.1; z += (h - z) * .0006; p = p * .985 + (Math.random() * 2 - 1) * .015; d[i] = p * 9 * z * Math.exp(-4.2 * i / n); } }
    const s = C.createBufferSource(), f = C.createBiquadFilter(), e = C.createGain(), t = C.currentTime, ya = u < 900; s.buffer = this.gokB; s.playbackRate.value = .8 + Math.random() * .35; f.type = 'lowpass'; f.frequency.setValueAtTime(Math.max(140, Math.min(2600, 9e5 / u)), t); f.frequency.exponentialRampToValueAtTime(90, t + 2.6); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(Math.min(1.35, 900 / u) * (ic ? .8 : 1.1), t + (ya ? .015 : .35)); s.connect(f).connect(e).connect(this.ana); s.start(t);
    if (ya) for (let i = 0; i < 5; i++) this.#vur(1400 + Math.random() * 1800, .8, .09 + Math.random() * .1, ic ? .3 : .55, i * .05);
  }

  cal(ad, g = 1) {
    if (!this.ctx) return; const v = (...x) => this.#vur(...x), b = (...x) => this.#bip(...x);
    switch (ad) {
      case 'tik': v(2300, 5, .018, .5); v(900, 3, .02, .22); break;
      case 'tak': v(1700, 5, .02, .42); v(700, 3, .02, .2); break;
      case 'vites': v(420, 2, .05, .8); v(1900, 3, .02, .35, .05); break;
      case 'disli': for (let i = 0; i < 9; i++) v(1500 + i * 60, 3, .035, .5, i * .035); break;
      case 'elfreni': for (let i = 0; i < 6; i++) v(2500, 6, .016, .4, i * .045); break;
      case 'elinik': v(700, 2, .05, .6); v(300, 1.5, .07, .5, .03); break;
      case 'kemer': v(2600, 5, .02, .6); v(1500, 4, .03, .5, .06); break;
      case 'mars': for (let i = 0; i < 6; i++) { v(320, 1.6, .09, .9, i * .11); v(900, 2, .05, .3, i * .11 + .03); } break;
      case 'stop': v(140, 1, .25, 1.4); v(90, 1, .3, 1.2, .08); break;
      case 'carp': v(170, .8, .3, 2.2 * g); v(1100, .8, .18, .8 * g); v(2600, 1.2, .25, .35 * g, .02); break;
      case 'dayandi': v(130, 1, .09, .55); v(520, 2, .03, .16); break;
      case 'duba': v(520, 1.6, .1, 1.1); v(1500, 2, .05, .4, .05); break;
      case 'bordur': v(110, .9, .16, 1.6 * g); break;
      case 'hata': b(330, .16, .13, 'triangle'); setTimeout(() => b(247, .26, .13, 'triangle'), 150); break;
      case 'tamam': b(660, .1, .1); setTimeout(() => b(990, .2, .1), 100); break;
      case 'dur': b(980, .5, .22, 'square', 860); break;
      case 'gecti': [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => b(f, .24, .1), i * 130)); break;
      case 'kaldi': [392, 330, 262].forEach((f, i) => setTimeout(() => b(f, .3, .11, 'triangle'), i * 190)); break;
      case 'dugme': v(1800, 3, .015, .25); break;
      case 'silecek': v(620, .7, .5, .11 * g); v(95, 1.1, .09, .85 * g); v(210, 1.4, .06, .36 * g, .04); break;
      case 'korna': b(420, .45, .16, 'sawtooth'); b(525, .45, .13, 'sawtooth'); break;
    }
  }
}

// tarayıcının kendi Türkçe sesi varsa talimatları okur
export class Anlatici {
  constructor() { this.acik = true; this.ses = null; try { const s = this.s = window.speechSynthesis; const bul = () => { const v = s.getVoices(); this.ses = v.find(q => /^tr/i.test(q.lang) && /google|natural|premium|enhanced/i.test(q.name)) || v.find(q => /^tr/i.test(q.lang)) || null; }; bul(); s.addEventListener?.('voiceschanged', bul); } catch { this.s = null; } }
  oku(m, hemen) { if (!this.acik || !this.s || !this.ses) return; try { if (hemen || this.s.pending) this.s.cancel(); const u = new SpeechSynthesisUtterance(m); u.lang = 'tr-TR'; u.voice = this.ses; u.rate = 1.04; u.pitch = 1; this.s.speak(u); } catch { } }
  sus() { try { this.s?.cancel(); } catch { } }
}
