// Hatayı tekrar izleme: sürüşün son saniyeleri bellekte tutulur, her hatanın çevresi saklanır ve sonuç ekranından oynatılır. Kayıt yalnız bellektedir.
import { Araba } from './fizik.js';
const ARA = .05, ONCE = 10, SONRA = 2.4, $ = q => document.querySelector(q), kis = (v, a, b) => v < a ? a : v > b ? b : v, acf = a => Math.atan2(Math.sin(a), Math.cos(a)), kar = (a, b, f) => a + (b - a) * f;
// araç: ara değeri hesaplanan sayılar (ilk açı th) ve olduğu gibi alınan durumlar
const SAYI = ['th', 'x', 'y', 'gy', 'yr', 'yp', 'gr', 'gp', 'dir', 'tekerDonus', 'we', 'gaz', 'fren', 'kavrama', 'vx', 'vy', 'ax', 'ay'], AYRIK = ['motor', 'lam', 'sinyal', 'dortlu', 'vites', 'kod', 'otomatik', 'elfreni', 'kemer', 'kontak', 'mars', 'abs', 'ust', 'far', 'silecek', 'egitmen'];
const TRAFIK = ['th', 'x', 'y', 'v', 'don', 'no', 'tip', 'renk', 'a', 'b', 'fren', 'sin', 'ozel'], YAYA = ['th', 'x', 'y', 'h', 'yur', 'hv', 'bas', 't', 'faz', 'no', 'tur', 'boy'];      // ilk beşi ve sekizi ara değerle

export class Kayitci {
  constructor() { this.temizle(); }
  temizle() { this.h = []; this.t = 0; this.b = 0; this.n = 0; this.acik = []; this.K = new Map(); this.devrik = []; }
  // her sürüş adımında: yeni hata varsa çevresi saklanmak üzere işaretlenir
  adim(dt, a, T, S) {
    this.t += dt; while (this.n < S.hatalar.length) { const h = S.hatalar[this.n++], k = { an: this.t, kare: [...this.h] }; this.K.set(h, k); this.acik.push(k); }
    if ((this.b -= dt) > 0) return; this.b = Math.max(0, this.b + ARA); const yk = (q, u) => Math.abs(q.x - a.x) < u && Math.abs(q.y - a.y) < u;
    const q = { t: this.t, s: S.s, o: S.o, sure: S.sure, n: SAYI.map(k => a[k] || 0), d: AYRIK.map(k => a[k]), v: T.arac.filter(v => v.yol && yk(v, 110)).map(v => TRAFIK.map(k => v[k])), y: T.yaya.liste.filter(w => yk(w, 70)).map(w => YAYA.map(k => w[k])), i: T.isik.map(g => g.durum) };
    this.h.push(q); while (this.h[0].t < this.t - ONCE) this.h.shift(); for (const k of this.acik) k.kare.push(q); if (this.acik.length) this.acik = this.acik.filter(k => this.t < k.an + SONRA);
  }
  devir(e) { this.devrik.push({ t: this.t, e }); }
  klip(h) { const k = this.K.get(h); return k && k.kare.length > 8 ? k : null; }
}

export class Oynatici {
  // koniler(L): verilenler devrik, ötekiler dik dursun; kapandi: sonuca dön; kamera: içeriden dışarıdan; sonraki: sıradaki hata
  constructor(is) {
    this.is = is; this.a = Object.create(Araba.prototype); this.T = { arac: [], isik: [], yaya: { liste: [] } }; this.t = 0; this.oynuyor = false; this.yavas = false; const c = $('#r-cubuk');
    $('#r-oy').onclick = () => { if (this.t >= this.son - .01) this.git(this.bas); this.oynuyor = !this.oynuyor; this.#yaz(); }; $('#r-yavas').onclick = () => { this.yavas = !this.yavas; this.#yaz(); }; $('#r-sonuc').onclick = () => is.kapandi(); $('#r-kam').onclick = () => is.kamera(); $('#r-sonra').onclick = () => is.sonraki();
    c.oninput = () => { this.oynuyor = false; this.git(this.bas + +c.value); this.#yaz(); };
  }
  ac(k, ad, yer, S, devrik, sonra) {
    const q = this.k = k.kare; this.devrik = devrik; this.an = k.an; this.bas = q[0].t; this.son = q.at(-1).t; this.S = Object.assign(Object.create(S), { durum: {}, uzak: 0 }); this.a.H = S.H; this.a.devrilen = new Set(); this.agir = /değdin|çarptın|yol vermedin|ışıkta|çizgi/.test(ad); this.yavas = false; this.ks = -1;
    $('#r-ad').textContent = ad; $('#r-yer').textContent = yer; const c = $('#r-cubuk'); c.max = (this.son - this.bas).toFixed(2); $('#r-iz').style.setProperty('--h', kis((this.an - this.bas) / (this.son - this.bas), 0, 1)); $('#r-sonra').hidden = !sonra; this.oynuyor = true; this.git(this.bas); this.#yaz();
  }
  git(t) { this.t = kis(t, this.bas, this.son); this.#uygula(); }
  adim(dt) {                              // gösterilecek süreyi döndürür: devrilen koniler de aynı hızla düşsün
    if (!this.oynuyor) return 0; const u = this.t - this.an, d = dt * (this.yavas || this.agir && u > -1.1 && u < .5 ? .4 : 1); this.git(this.t + d); if (this.t >= this.son - .001) { this.oynuyor = false; this.#yaz(); } return d;
  }
  #uygula() {
    const L = this.k; let i = 0, j = L.length - 1; while (j - i > 1) { const m = (i + j) >> 1; if (L[m].t <= this.t) i = m; else j = m; } const p = L[i], q = L[j], f = kis((this.t - p.t) / (q.t - p.t || 1), 0, 1), a = this.a, z = f < .5 ? p : q, T = this.T;
    SAYI.forEach((k, n) => { a[k] = n ? kar(p.n[n], q.n[n], f) : p.n[0] + acf(q.n[0] - p.n[0]) * f; }); AYRIK.forEach((k, n) => { a[k] = p.d[n]; }); Object.assign(this.S, { s: kar(p.s, q.s, f), o: kar(p.o, q.o, f), sure: kar(p.sure, q.sure, f) });
    const es = (A, B, no, AD, n, faz) => A.map(u => { const v = B.find(e => e[no] === u[no]) || u, r = {}; AD.forEach((k, m) => { r[k] = m === 0 ? u[0] + acf(v[0] - u[0]) * f : m < n ? kar(u[m], v[m], f) : u[m]; }); if (faz) { let d = v[8] - u[8]; if (d < -.5) d += 1; r.faz = (u[8] + d * f + 1) % 1; } return r; });
    T.arac = es(p.v, q.v, 5, TRAFIK, 5); for (const v of T.arac) v.yol = true; T.yaya.liste = es(p.y, q.y, 9, YAYA, 8, true); T.isik = z.i.map(durum => ({ durum }));
    let n = 0; for (const e of this.devrik) if (e.t <= this.t) n++; if (n !== this.ks) { this.is.koniler(this.devrik.slice(0, n).map(e => e.e), n < this.ks || this.ks < 0); this.ks = n; }
    $('#r-cubuk').value = this.t - this.bas; const v = Math.round(Math.abs(a.vx) * 3.6), yz = (id, m) => { const e = $(id); if (e._m !== m) { e._m = m; e.textContent = m; } }; yz('#r-hiz', v + ' km/sa'); yz('#r-sinyal', a.dortlu ? 'Dörtlüler açık' : a.sinyal ? (a.sinyal > 0 ? 'Sağ' : 'Sol') + ' sinyal açık' : 'Sinyal yok'); yz('#r-pedal', a.egitmen ? 'Eğitmen frende' : a.fren > .06 ? 'Frene basıyor' : a.gaz > .06 ? 'Gaza basıyor' : 'Pedala basmıyor'); $('#tekrar').classList.toggle('oldu', this.t >= this.an - .02);
  }
  #yaz() { const b = this.t >= this.son - .01; $('#r-oy').textContent = this.oynuyor ? 'Duraklat' : b ? 'Baştan izle' : 'Oynat'; $('#r-yavas').setAttribute('aria-pressed', this.yavas); }
  tus(c) { if (c === 'Space') $('#r-oy').onclick(); else if (c === 'ArrowLeft' || c === 'ArrowRight') { this.oynuyor = false; this.git(this.t + (c === 'ArrowLeft' ? -.5 : .5)); this.#yaz(); } else if (c === 'KeyC') this.is.kamera(); else if (c === 'Escape') this.is.kapandi(); else return false; return true; }
}
