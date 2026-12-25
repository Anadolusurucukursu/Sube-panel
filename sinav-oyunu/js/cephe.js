// Bina yüzleri: bütün cepheler tek dizi dokuda durur (renk + maske), tek malzemeyle çizilir. Pencereler gölgelendiricide gerçekten içeri
// gömülür (söve yüzleri ve güneş gölgesi dahil), camın arkasındaki perde ve oda her pencerede başkadır. Dış kaynak kullanılmaz, hepsi kodla çizilir.
import * as THREE from '../vendor/three.module.min.js';
import { tuval, rs, gurultu, doku, kayit } from './doku.js';
const TW = 32;                           // tablo genişliği: 0-23 pencere yerleri, 24-26 katman bilgisi
const hex = c => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; };

// Bir katman: HU x HV hücre. Ölçüler metre; X hücrenin solundan, Y katın döşemesinden. maske: 0 duvar (binanın rengiyle boyanır), .4 doğrama ve metal, 1 cam
class Cizer {
  constructor(N, s, r) {
    Object.assign(this, { N, r, HU: 2, HV: 2, ak: 3.3, kt: 3.1, der: .17, tane: .07, ...s }); [this.c, this.x] = tuval(N); [this.m, this.y] = tuval(N); this.sx = N / this.HU / this.ak; this.sy = N / this.HV / this.kt; this.pen = [];
  }
  R(i, j, X, Y, w, h, f, a = 0) { const p = (i * this.ak + X) * this.sx, q = this.N - (j * this.kt + Y + h) * this.sy, W = w * this.sx, H = h * this.sy; this.x.fillStyle = f; this.x.fillRect(p, q, W, H); if (a != null) { const k = Math.round(a * 255); this.y.fillStyle = `rgb(${k},${k},${k})`; this.y.fillRect(p, q, W, H); } }
  dolgu(f, a = 0) { this.R(0, 0, 0, 0, this.HU * this.ak, this.HV * this.kt, f, a); }
  hepsi(f) { for (let j = 0; j < this.HV; j++) for (let i = 0; i < this.HU; i++) f(i, j); }
  gir(i, j, X, Y, w, h) { this.pen[i + this.HU * j] = [X / this.ak, Y / this.kt, (X + w) / this.ak, (Y + h) / this.kt]; }
  cam(i, j, X, Y, w, h, f = '#27313a') { this.R(i, j, X, Y, w, h, f, 1); }
  // doğramalı pencere: b dikey kayıtlar (0-1), y yatay kayıt, k kasa kalınlığı, f renk; den: denizlik rengi
  pencere(i, j, X, Y, w, h, o = {}) {
    const { b = [.5], y = 0, k = .065, f = '#efeee9', den = '#d6d2c8', sove, cam = '#27313a' } = o; if (sove) this.R(i, j, X - .13, Y - .13, w + .26, h + .28, sove, .3); if (den) { this.R(i, j, X - .1, Y - .1, w + .2, .1, den, .3); this.R(i, j, X - .1, Y - .16, w + .2, .06, 'rgba(30,24,18,.34)', null); }
    this.cam(i, j, X, Y, w, h, cam); for (const [a, c, d, e] of [[X, Y, w, k], [X, Y + h - k, w, k], [X, Y, k, h], [X + w - k, Y, k, h], ...b.map(u => [X + w * u - k * .7, Y, k * 1.4, h]), ...(y ? [[X, Y + h * y, w, k]] : [])]) this.R(i, j, a, c, d, e, f, .42);
    this.R(i, j, X, Y + h - k - .03, w, .03, 'rgba(0,0,0,.35)', null); this.gir(i, j, X, Y, w, h);
  }
  // balkon kapısı ve yanındaki pencere (pencerenin altı duvar)
  kapi(i, j, X, Y, w, h, o = {}) {
    const { f = '#efeee9', k = .07, sag = 0, dolu = this.zem || '#e9e5da' } = o, d = .36, px = sag ? X : X + w * d; this.pencere(i, j, X, Y, w, h, { b: [sag ? 1 - d : d], f, k, den: null }); if (!o.boy) { this.R(i, j, px + (sag ? 0 : k), Y, w * (1 - d) - k, .82, dolu, 0); this.R(i, j, px, Y + .82, w * (1 - d), .07, '#d2cec3', .3); }
    this.R(i, j, px + w * (1 - d) / 2 - k * .6, Y + (o.boy ? 0 : .88), k * 1.2, h - (o.boy ? 0 : .88), f, .42);
  }
  derz(dx, dy, f = 'rgba(40,36,30,.3)', w = .02) { for (let X = 0; X < this.HU * this.ak - .01; X += dx) this.R(0, 0, X, 0, w, this.HV * this.kt, f, null); for (let Y = 0; Y < this.HV * this.kt - .01; Y += dy) this.R(0, 0, 0, Y, this.HU * this.ak, w, f, null); }
  yazi(i, j, X, Y, w, h, t, f, yazi = '700') { const x = this.x; x.save(); x.fillStyle = f; x.font = `${yazi} ${h * this.sy}px "Barlow Semi Condensed", Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; const g = x.measureText(t).width, q = Math.min(1, w * this.sx / g); x.translate((i * this.ak + X + w / 2) * this.sx, this.N - (j * this.kt + Y + h / 2) * this.sy); x.scale(q, 1); x.fillText(t, 0, 0); x.restore(); }
}

const SIVA = '#f1eee7';                  // boyanacak sıva: rengi binanın kendi rengi verir
const katCizgi = (g, h = .07) => { for (let j = 0; j < g.HV; j++) { g.R(0, j, 0, 0, 99, h, 'rgba(70,60,48,.22)', null); g.R(0, j, 0, h, 99, .02, 'rgba(255,255,255,.35)', null); } };
const camYuz = (t, c, kapak) => g => { g.dolgu(t, 1); for (let j = 0; j < 2; j++) { g.R(0, j, 0, 0, 99, .95, kapak, 1); for (let i = 0; i < 4; i++) g.R(0, j, i * 1.65 - .035, 0, .07, 3.1, c, .45); g.R(0, j, 0, -.04, 99, .08, c, .45); g.R(0, j, 0, .93, 99, .05, c, .45); } };
const raf = (g, i, j, X, Y, w, h) => { const r = g.r; g.cam(i, j, X, Y, w, h, '#3a3631'); for (let s = 0; s < 4; s++) { const y = Y + .18 + s * h * .23; g.R(i, j, X, y, w, .035, '#8c8377', 1); for (let q = X + .05; q < X + w - .16;) { const e = .08 + r() * .16; g.R(i, j, q, y + .035, e, h * (.08 + r() * .1), `hsl(${r() < .6 ? r() * 60 | 0 : r() * 360 | 0},${18 + r() * 30 | 0}%,${36 + r() * 26 | 0}%)`, 1); q += e + .02 + r() * .06; } } g.R(i, j, X, Y + h - .2, w, .05, '#fff3d2', 1); };
const dukkan = (i, j, ad, zem, yz, tip) => g => {
  g.R(i, j, 0, 0, 3.3, 3.7, '#b9b4aa', .25); g.R(i, j, 0, 0, .1, 3.7, '#8f8a81', .3); g.R(i, j, 3.2, 0, .1, 3.7, '#8f8a81', .3); g.R(i, j, .05, 2.92, 3.2, .7, zem, .42); g.R(i, j, .05, 2.88, 3.2, .05, 'rgba(0,0,0,.45)', null); g.yazi(i, j, .2, 2.98, 2.9, .56, ad, yz);
  if (tip === 'kepenk' || tip === 'yarim') { const y0 = tip === 'yarim' ? 1.5 : .08; if (tip === 'yarim') raf(g, i, j, .14, .08, 3.02, 1.45); for (let k = 0; k * .1 < 2.8 - y0; k++) g.R(i, j, .14, y0 + k * .1, 3.02, .1, k % 2 ? '#9fa5a8' : '#b4babc', .42); g.gir(i, j, .14, .08, 3.02, 2.76); return; }
  raf(g, i, j, .14, .3, 3.02, 2.52); const f = tip === 'koyu' ? '#2c2f33' : '#dfe1e1'; for (const X of [.14, 1.16, 2.2, 3.1]) g.R(i, j, X, .1, .06, 2.72, f, .42); g.R(i, j, .14, .08, 3.02, .24, f, .42); g.R(i, j, .14, 2.76, 3.02, .07, f, .42); g.R(i, j, 1.22, .32, .98, 2.2, 'rgba(20,24,28,.35)', null); g.R(i, j, 2.08, 1.1, .05, .34, '#d8dadb', .42); g.gir(i, j, .14, .08, 3.02, 2.76);
};
const zemin4 = L => g => L.forEach((f, k) => f(g, k % 2, k >> 1));

// ad: [ayar, çizim]
const KATMAN = {
  apt1: [{ sove: SIVA }, g => { g.zem = SIVA; g.dolgu(SIVA); katCizgi(g); for (const j of [0, 1]) { g.pencere(0, j, .86, .92, 1.58, 1.42); g.kapi(1, j, .52, .1, 2.26, 2.24); } }],
  apt2: [{ sove: SIVA }, g => { g.zem = '#e4dccd'; g.dolgu(SIVA); for (const j of [0, 1]) { g.R(0, j, 0, .0, 99, .78, 'rgba(120,84,52,.2)', null); g.R(0, j, 0, .78, 99, .05, 'rgba(255,255,255,.5)', null); g.pencere(0, j, .62, .9, 2.06, 1.46, { b: [.33, .67] }); g.kapi(1, j, .42, .1, 2.46, 2.26, { sag: 1 }); } }],
  apt3: [{ sove: '#e6e6e1', der: .2 }, g => { g.zem = '#dcdcd6'; g.dolgu('#ecebe6'); g.derz(1.1, .775, 'rgba(40,40,40,.16)', .015); for (const j of [0, 1]) { const f = '#3a3f45'; g.pencere(0, j, .95, .55, 1.4, 1.86, { b: [.5], f, den: '#9a9d9e' }); g.kapi(1, j, .4, .08, 2.5, 2.4, { f, boy: 1 }); } }],
  orange: [{ sove: SIVA }, g => { g.zem = SIVA; g.dolgu(SIVA); katCizgi(g, .12); for (const j of [0, 1]) { g.pencere(0, j, .9, .92, 1.5, 1.4, { sove: '#efe7d8' }); g.kapi(1, j, .55, .1, 2.2, 2.24); } }],
  white: [{ sove: '#dfe0dc', der: .22, ofis: 1 }, g => { g.dolgu('#dfe0dc'); g.derz(1.65, 1.55, 'rgba(50,55,60,.28)', .025); g.hepsi((i, j) => g.pencere(i, j, .38, .82, 2.54, 1.62, { b: i ? [.33, .67] : [.5], f: '#4b525a', den: null })); }],
  band: [{ sove: '#d9dcdc', der: .2, ofis: 1 }, g => { g.dolgu('#e2e4e3'); g.derz(1.65, 3.1, 'rgba(50,55,60,.25)', .02); g.hepsi((i, j) => { g.pencere(i, j, 0, .95, 3.3, 1.6, { b: [.25, .5, .75], f: '#e8eaea', k: .06, den: null }); }); }],
  grid: [{ sove: '#e3e3df', der: .34, ofis: 1 }, g => { g.dolgu('#e7e7e3'); g.hepsi((i, j) => g.pencere(i, j, .26, .26, 2.78, 2.58, { b: [.34, .67], y: .3, f: '#3c444c', den: null })); }],
  grid2: [{ sove: '#8f8478', der: .42 }, g => { g.dolgu('#978b7d'); g.derz(3.3, .52, 'rgba(40,30,20,.2)', .02); g.hepsi((i, j) => g.pencere(i, j, .3, .22, 2.7, 2.56, { b: i ? [.38] : [.62], y: .36, f: '#3a332d', den: null })); }],
  frame: [{ sove: '#eceeed', der: .36, yans: .75 }, g => { g.dolgu('#f0f1ef'); g.hepsi((i, j) => g.pencere(i, j, .2, .2, 2.9, 2.7, { b: [.33, .67], y: .34, f: '#e8eaea', den: null, cam: '#7ea3bf' })); }],
  balcony: [{ sove: '#d9cfc0', der: 1.15 }, g => { g.dolgu('#ece5d8'); g.hepsi((i, j) => { g.R(i, j, .12, 0, 3.06, 1.02, i ? '#f2eee4' : '#c99a75', i ? .28 : .3); g.R(i, j, .12, .98, 3.06, .06, '#fbf9f4', .35); g.R(i, j, .16, 1.04, 2.98, 1.84, '#b9ab98', .3); g.pencere(i, j, .5, 1.04, 2.1, 1.38, { b: [.36, .68], f: '#eceae4', den: null }); g.gir(i, j, .16, 1.04, 2.98, 1.84); }); }],
  tower: [{ sove: '#9aa1a7', der: .4, ofis: 1 }, g => { g.dolgu('#a7adb2'); g.hepsi((i, j) => { g.pencere(i, j, .62, 0, 2.06, 3.1, { b: [.5], f: '#40474f', k: .06, den: null }); g.R(i, j, .62, 0, 2.06, .62, '#4a525b', .42); }); }],
  dark: [{ HU: 4, ak: 1.65, sove: '#33373d', der: .2 }, g => { g.dolgu('#3a3f46'); g.hepsi((i, j) => { g.R(i, j, .28, .26, 1.1, 2.6, '#c4c9cc', .42); g.pencere(i, j, .36, .34, .94, 2.44, { b: [], y: .3, f: '#a9afb3', k: .05, den: null }); }); }],
  raw: [{ sove: '#8f8a80', der: 2.2, ic: 2 }, g => { g.dolgu('#a39e94'); g.hepsi((i, j) => { g.R(i, j, 0, 0, 3.3, .32, '#8d887d', 0); if (i ^ j) { g.R(i, j, .34, .32, 2.96, 2.78, '#a9684a', .28); for (let k = 0; k < 14; k++) g.R(i, j, .34, .32 + k * .2, 2.96, .025, '#cdbfae', .28); } else { g.R(i, j, .34, .32, 2.96, 2.6, '#26272a', .42); g.R(i, j, .34, .32, 2.96, .7, '#3b3936', .42); g.gir(i, j, .34, .32, 2.96, 2.6); } }); }],
  blue: [{ yans: .8, sove: '#8fb0c8' }, camYuz('#6f9ec4', '#cfdbe4', '#4f7ea6')], glass: [{ yans: .72, sove: '#5c6c74' }, camYuz('#7f98a5', '#39454d', '#5d7480')], teal: [{ yans: .74, sove: '#9fb9b6' }, camYuz('#6fa9a8', '#dfe5e3', '#4f8786')],
  // fabrika: satırlar 0 kapı ve kaide, 1 düz, 2 pencere şeridi, 3 mavi üst bant
  factory: [{ HV: 4, kt: 3.6, sove: '#c9cdce', der: .14, ofis: 1 }, g => {
    g.dolgu('#cfd3d3'); for (let X = 0; X < 6.6; X += .22) { g.R(0, 0, X, 0, .05, 14.4, 'rgba(60,70,78,.26)', null); g.R(0, 0, X + .05, 0, .04, 14.4, 'rgba(255,255,255,.4)', null); } g.R(0, 0, 0, 0, 6.6, .9, '#96948d', .25); g.R(1, 0, .3, 0, 2.7, 3.1, '#5f7f9c', .42); for (let k = 0; k < 15; k++) g.R(1, 0, .3, k * .21, 2.7, .03, '#48647d', .42); g.gir(1, 0, .3, 0, 2.7, 3.1);
    for (const i of [0, 1]) g.pencere(i, 2, 0, 1.2, 3.3, 1.35, { b: [.33, .67], f: '#e3e6e6', den: null, k: .055 }); g.R(0, 3, 0, .5, 6.6, 3.1, '#3b69a4', .3); for (let X = 0; X < 6.6; X += .22) g.R(0, 3, X, .5, .05, 3.1, 'rgba(10,25,60,.35)', null); g.R(0, 3, 0, 3.44, 6.6, .16, '#dfe3e4', .42); }],
  // zemin katlar: 3,7 m yüksekliğinde dörder birim
  zem0: [{ kt: 3.7, der: .3, sove: '#a59d90' }, zemin4([
    (g, i, j) => { g.R(i, j, 0, 0, 3.3, 3.7, '#c2b7a5', 0); for (let k = 0; k < 7; k++) for (let q = 0; q < 4; q++) g.R(i, j, q * .85 + (k % 2) * .4, k * .53, .8, .5, `rgba(${90 + g.r() * 60 | 0},${70 + g.r() * 50 | 0},50,.16)`, null); g.R(i, j, .72, 0, 1.86, 2.75, '#5b4a3a', .42); g.pencere(i, j, .85, .06, 1.6, 2.5, { b: [.5], y: .78, f: '#3c3128', k: .09, den: null }); g.R(i, j, 2.75, 1.25, .24, .42, '#9b9ea0', .42); g.R(i, j, .5, 2.86, 2.3, .16, '#7c7467', .3); },
    (g, i, j) => { g.R(i, j, 0, 0, 3.3, 3.7, SIVA, 0); g.R(i, j, 0, 0, 3.3, .75, '#a89f91', .25); g.pencere(i, j, .8, 1.15, 1.7, 1.45, {}); for (let X = .9; X < 2.5; X += .15) g.R(i, j, X, 1.15, .025, 1.45, '#30343a', .42); for (const y of [1.55, 2.15]) g.R(i, j, .8, y, 1.7, .03, '#30343a', .42); },
    (g, i, j) => { g.R(i, j, 0, 0, 3.3, 3.7, SIVA, 0); for (let k = 0; k * .14 < 2.55; k++) g.R(i, j, .3, .02 + k * .14, 2.7, .14, k % 2 ? '#8f9598' : '#a7adb0', .42); g.gir(i, j, .3, .02, 2.7, 2.56); g.R(i, j, .22, 2.58, 2.86, .1, '#7f7a70', .3); },
    (g, i, j) => { g.R(i, j, 0, 0, 3.3, 3.7, SIVA, 0); g.R(i, j, 0, 0, 3.3, .75, '#a89f91', .25); g.R(i, j, .6, .9, .55, .62, '#8d9294', .42); g.R(i, j, .66, .96, .43, .5, '#a9aeb0', .42); g.R(i, j, .84, 1.52, .05, 2.18, '#d2a51e', .42); g.R(i, j, 2.5, 0, .1, 3.7, '#cfcac0', .3); }])],
  zem1: [{ kt: 3.7, der: .24, sove: '#8f8a81', ic: 2 }, zemin4([[0, 0, 'MARKET', '#b5352c', '#ffffff'], [1, 0, 'ECZANE', '#f2f3f1', '#c22a25'], [0, 1, 'FIRIN', '#6d4526', '#ffe9bd', 'koyu'], [1, 1, 'KAFE', '#24443a', '#f3ead4', 'koyu']].map(a => g => dukkan(...a)(g)))],
  zem2: [{ kt: 3.7, der: .24, sove: '#8f8a81', ic: 2 }, zemin4([[0, 0, 'KUAFÖR', '#2b2730', '#f0d9ee', 'koyu'], [1, 0, 'OTO SERVİS', '#1f4f8f', '#ffffff', 'yarim'], [0, 1, 'EMLAK', '#e2b21c', '#1c1f22'], [1, 1, 'LOKANTA', '#7c2320', '#ffeccb', 'koyu']].map(a => g => dukkan(...a)(g)))],
  zem3: [{ kt: 3.7, der: .24, sove: '#8f8a81', ic: 2 }, zemin4([[0, 0, 'KIRTASİYE', '#d9762a', '#ffffff'], [1, 0, 'TERZİ', '#50697d', '#ffffff'], [0, 1, 'MANAV', '#3c7a3a', '#fff6cf'], [1, 1, '', '#8f9496', '#fff', 'kepenk']].map(a => g => dukkan(...a)(g)))],
  lobi: [{ kt: 3.7, der: .5, sove: '#6d7378', ofis: 1 }, g => { g.dolgu('#83888c', .25); g.derz(1.65, 1.85, 'rgba(20,20,20,.4)', .02); g.hepsi((i, j) => { g.pencere(i, j, .12, .12, 3.06, 3.1, { b: i ? [.33, .67] : [.5], y: .74, f: '#2f353b', den: null }); g.R(i, j, 0, 3.3, 3.3, .4, '#5b6167', .42); }); }],
  // balkon önleri (alt 1,15 m: döşeme alnı ve korkuluk): 0 dolu, 1 cam, 2 demir, 3 kapatılmış balkon. Boş kalan yerlerde klima, tente ve çanak
  balk: [{ der: .06, tane: .04 }, g => {
    g.dolgu(SIVA); const alin = (i, j) => { g.R(i, j, 0, 0, 3.3, .15, '#cfcabf', .3); g.R(i, j, 0, .15, 3.3, .02, 'rgba(40,34,28,.4)', null); };
    alin(0, 0); g.R(0, 0, 0, 1.08, 3.3, .08, '#e4e0d6', .3); g.R(0, 0, 0, 1.05, 3.3, .03, 'rgba(40,34,28,.3)', null);
    alin(1, 0); g.R(1, 0, 0, .15, 3.3, 1.02, '#8fa6ab', 1); g.R(1, 0, 0, .15, 3.3, .34, '#7a9095', 1); for (const X of [0, .82, 1.64, 2.46, 3.25]) g.R(1, 0, X, .15, .05, 1.0, '#a9afb3', .42); g.R(1, 0, 0, 1.1, 3.3, .06, '#c6cbce', .42);
    alin(0, 1); g.R(0, 1, 0, .15, 3.3, 1.0, '#8f897e', .42); for (let X = 0; X < 3.3; X += .11) g.R(0, 1, X, .2, .03, .92, '#23272a', .42); for (const y of [.2, 1.09]) g.R(0, 1, 0, y, 3.3, .05, '#1d2124', .42);
    alin(1, 1); g.R(1, 1, 0, 1.0, 3.3, .08, '#d9d5ca', .3); g.pencere(1, 1, 0, 1.08, 3.3, 1.86, { b: [.25, .5, .75], f: '#e6e7e5', k: .05, den: null }); g.R(1, 1, 0, 2.94, 3.3, .16, '#cfcabf', .3);
    g.R(0, 0, .2, 1.4, .85, .58, '#e3e4e1', .3); g.R(0, 0, .26, 1.46, .5, .46, '#5b6063', .3); for (let k = 0; k < 6; k++) g.R(0, 0, .26, 1.49 + k * .075, .5, .02, '#c9cccb', .3); g.R(0, 0, .8, 1.5, .2, .1, '#9aa0a2', .3); g.R(0, 0, 1.2, 1.4, .3, .58, '#c4c6c3', .3); g.R(0, 0, 1.7, 1.4, 1.4, 1.4, '#c9cccd', .3); g.R(0, 0, 2.3, 1.4, .06, 1.4, '#9b9fa1', .3);
    for (let k = 0; k < 11; k++) g.R(0, 1, k * .3, 1.4, .3, 1.6, k % 2 ? '#f0ece2' : '#ffffff', k % 2 ? .3 : 0); g.R(1, 0, 0, 1.4, 3.3, 1.6, '#ffffff', 0); }],
  // düz yüzeyler
  duz: [{ der: 0, tane: .1, ak: 2, kt: 2 }, g => { g.dolgu(SIVA); g.R(0, 0, 0, 0, 4, .02, 'rgba(70,60,50,.25)', null); }],
  cati: [{ der: 0, tane: .22, ak: 3, kt: 3 }, g => { g.dolgu('#a39e94'); const r = g.r; for (let k = 0; k < 90; k++) g.R(0, 0, r() * 6, r() * 6, .2 + r() * 1.4, .2 + r() * 1.1, `rgba(${r() < .5 ? '40,38,34' : '225,220,208'},${.03 + r() * .07})`, null); for (const k of [0, 2, 4]) g.R(0, 0, k, 0, .05, 6, 'rgba(40,38,34,.35)', null); }],
  kiremit: [{ der: 0, tane: .12, ak: 1.2, kt: 1.2 }, g => { const r = g.r; for (let j = 0; j < 7; j++) for (let i = 0; i < 12; i++) { const v = r(), X = i * .2, Y = j * .343; g.R(0, 0, X, Y, .2, .343, `rgb(${196 + v * 38 | 0},${190 + v * 30 | 0},${184 + v * 28 | 0})`, 0); g.R(0, 0, X, Y, .05, .343, 'rgba(40,16,8,.42)', null); g.R(0, 0, X + .09, Y, .05, .343, 'rgba(255,240,225,.3)', null); g.R(0, 0, X, Y, .2, .06, 'rgba(30,12,6,.5)', null); } }],
  // ---- bilinen yapılar. Göbekteki turuncu panelli bloklar: ts taş kaplı uç (Fransız balkon), ty panelli uzun yüz
  ts: [{ sove: '#d3c8b8', der: .22 }, g => { g.dolgu('#ddd3c5', .22); for (let Y = 0; Y < 6.2; Y += .62) g.R(0, 0, 0, Y, 6.6, .02, 'rgba(90,75,60,.32)', null); [0, 1].forEach(j => { const i = 0; g.pencere(i, j, .95, .2, 1.4, 2.35, { b: [.5], f: '#3a4048', den: null }); g.R(i, j, .88, .1, 1.54, .95, '#2f353c', .42); for (let k = 0; k < 8; k++) g.R(i, j, .95 + k * .18, .22, .1, .7, '#4a525b', .42); }); }],
  ty: [{ HU: 4, ak: 1.65, sove: '#4b535d', der: .34 }, g => { g.dolgu('#4c5560', .42); g.hepsi((i, j) => { const sol = (i + j) % 3 !== 1; g.R(i, j, 0, 0, 1.65, .3, '#3a424c', .42); const X = sol ? .6 : .1, w = sol ? 1.0 : 1.45; g.pencere(i, j, X, .3, w, 2.62, { b: [.5], y: .34, f: '#333b44', k: .06, den: null }); if (sol) { g.R(i, j, .08, .3, .46, 2.62, i % 2 ? '#c97a3a' : '#b96a30', .32); g.R(i, j, .08, .3, .03, 2.62, 'rgba(0,0,0,.35)', null); } g.R(i, j, X, .3, w, .1, '#59636e', .42); }); }],
  neo: [{ HU: 4, ak: 1.65, kt: 3.5, sove: '#e4dac3', der: .2 }, g => { g.dolgu('#eae1cb', .22); for (const j of [0, 1]) { g.R(0, j, 0, 0, 6.6, .22, '#f3ecda', .25); g.R(0, j, 0, 0, 6.6, .04, 'rgba(70,55,35,.4)', null); for (let i = 0; i < 4; i++) g.pencere(i, j, i % 2 ? .14 : .69, .95, .82, 1.62, { b: [.5], y: .66, f: '#5d5346', k: .05, sove: '#f5efdf', den: '#efe7d4' }); } }],
  cerceve: [{ HU: 4, ak: 1.65, sove: '#c9bfae', der: .22 }, g => { g.dolgu('#cdc3b2', .24); g.hepsi((i, j) => { g.R(i, j, 0, 0, 1.65, .16, '#b9ae9c', .3); g.pencere(i, j, .38, .7, .95, 1.72, { b: [.5], f: '#3d434a', k: .05, den: null }); if ((i * 3 + j * 2) % 4 < 2) { for (const X of [.08, 1.46]) g.R(i, j, X, 0, .15, 3.1, '#f6f5f0', .34); if (j) g.R(i, j, 0, 2.95, 1.65, .15, '#f6f5f0', .34); } }); }],
  // üniversite kampüsü: alt = kule (0 kare pencere, 1 uzun cam), cam yüzü yesil; gri = arkadaki koyu bantlı blok; krem = alçak yapılar
  alt: [{ sove: '#d9ccb2', der: .3, yans: .5 }, g => { g.dolgu('#e2d7c0', .22); g.derz(1.65, .775, 'rgba(100,80,50,.26)', .018); for (const j of [0, 1]) { g.pencere(0, j, 1.0, .85, 1.3, 1.36, { b: [], f: '#c7b899', k: .1, den: '#cfc1a4', cam: '#6fa08d' }); g.pencere(1, j, .72, .34, 1.86, 2.36, { b: [.5], f: '#c9d2c6', k: .05, den: '#cfc1a4', cam: '#7fb39c' }); } }],
  yesil: [{ yans: .7, sove: '#8fb5a6' }, camYuz('#8fbfae', '#cfd9d0', '#6b9c8b')],
  gri: [{ HV: 2, kt: 3.5, sove: '#5b5e64', der: .2, ofis: 1 }, g => { g.dolgu('#d8cbb2', .24); g.hepsi((i, j) => { g.R(i, j, 0, .95, 3.3, 2.4, '#5e6167', .3); for (let k = 0; k < 6; k++) g.R(i, j, 0, .95 + k * .4, 3.3, .02, 'rgba(0,0,0,.3)', null); g.pencere(i, j, .5, 1.35, 2.3, 1.3, { b: [.25, .5, .75], f: '#5e6167', k: .13, den: null, cam: '#6c8f86' }); }); }],
  krem: [{ kt: 3.6, sove: '#dccfb4', der: .24 }, g => { g.dolgu('#e6dbc2', .24); for (let Y = 0; Y < 7.2; Y += .9) g.R(0, 0, 0, Y, 6.6, .022, 'rgba(80,62,36,.26)', null); for (const j of [0, 1]) { g.pencere(0, j, 1.0, 1.05, 1.3, 1.6, { b: [.5], y: .45, f: '#4c453b', den: '#efe6d2', sove: '#efe6d2' }); g.R(1, j, 1.65, 0, .02, 3.6, 'rgba(80,62,36,.18)', null); } }],
  bahce: [{ ak: 4, kt: 2.4, tane: .1 }, g => {
    const r = g.r, kare = (i, j, y0, y1) => { for (let X = 0; X < 4; X += .333) g.R(i, j, X, y0, .018, y1 - y0, 'rgba(70,64,54,.42)', null); for (let Y = y0; Y < y1; Y += .3) g.R(i, j, 0, Y, 4, .018, 'rgba(70,64,54,.42)', null); for (let k = 0; k < 26; k++) g.R(i, j, r() * 3.6, y0 + r() * (y1 - y0 - .4), .1 + r() * .5, .2 + r() * .5, `rgba(${r() < .6 ? '120,104,80' : '250,248,240'},${.05 + r() * .09})`, null); };
    for (const i of [0, 1]) { g.R(i, 0, 0, 0, 4, 1.72, '#dcd8cc', .3); kare(i, 0, 0, 1.72); g.R(i, 0, 0, 1.72, 4, .36, '#5a5148', .3); for (let X = .06; X < 4; X += .3) { g.R(i, 0, X, 1.76, .24, .28, '#a58f79', .3); g.R(i, 0, X + .06, 1.82, .12, .16, '#4a4038', .3); } g.R(i, 0, 0, 2.08, 4, .32, '#aaa397', .3); g.R(i, 0, 0, 2.06, 4, .03, 'rgba(30,24,18,.5)', null); g.R(i, 0, 0, 0, .3, 2.4, '#a19a8d', .3); g.R(i, 0, .3, 0, .03, 2.1, 'rgba(30,24,18,.4)', null); }
    for (let k = 0; k < 950; k++) { const X = r() * 4, q = r(), Y = 2.4 - q * (.95 + .35 * Math.sin(X * 2.3) + .2 * Math.sin(X * 7)); g.R(1, 0, X, Y, .05 + r() * .07, .05 + r() * .07, ['#38512a', '#4a6a33', '#5d7d3c', '#2c4122', '#7c8f45'][r() * 5 | 0], .3); }
    g.R(0, 1, 0, 0, 4, 2.4, '#2f2723', .42); for (let X = .05; X < 4; X += .2) { g.R(0, 1, X, .08, .05, 2.2, '#584638', .42); if ((X * 5 | 0) % 2) { g.R(0, 1, X - .03, 1.0, .11, .16, '#7a624a', .42); g.R(0, 1, X - .03, 1.75, .11, .12, '#7a624a', .42); } } for (const y of [.06, .8, 1.5, 2.24]) g.R(0, 1, 0, y, 4, .08, '#4a3a2f', .42);
    g.R(1, 1, 0, 0, 4, 2.4, '#e2d6ba', .3); g.R(1, 1, 0, 0, .5, 2.4, '#ebe1c9', .3); for (const X of [.5, 3.97]) g.R(1, 1, X, 0, .03, 2.4, 'rgba(80,62,36,.4)', null); for (let Y = .5; Y < 2.1; Y += .5) g.R(1, 1, .5, Y, 3.5, .02, 'rgba(80,62,36,.28)', null); g.R(1, 1, 0, 2.12, 4, .28, '#d8cbad', .3); g.R(1, 1, 0, 2.1, 4, .03, 'rgba(60,46,26,.45)', null); }],
  // budanmış çit ve sarmaşık (rengi kullanan verir); koyu ahşap latalar
  cit: [{ ak: 1.5, kt: 1.5, tane: .16 }, g => { g.dolgu('#5c5c5c'); const r = g.r; for (let k = 0; k < 5200; k++) { const v = 96 + r() * 159 | 0, e = .035 + r() * .05; g.R(0, 0, r() * 3, r() * 3, e, e * (.6 + r() * .8), `rgb(${v},${v},${v - 12})`, 0); } }],
  ahsap: [{ ak: 1.5, kt: 3, tane: .12 }, g => { g.dolgu('#2c211a', .3); const r = g.r; for (let X = 0; X < 3; X += .15) { const v = r() * 26 | 0; g.R(0, 0, X, 0, .115, 6, `rgb(${104 + v},${70 + v * .7 | 0},${50 + v * .5 | 0})`, .3); g.R(0, 0, X, 0, .02, 6, 'rgba(255,225,190,.18)', null); } }],
  // traverten levha ve kayrak
  tas: [{ ak: 2, kt: 2, tane: .08 }, g => { g.dolgu('#cfc3b0', .3); const r = g.r; for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const v = r() * 20 - 10; g.R(0, 0, i, j * .5, 1, .5, `rgb(${207 + v | 0},${195 + v | 0},${176 + v | 0})`, .3); for (let k = 0; k < 5; k++) g.R(0, 0, i, j * .5 + r() * .48, 1, .012, `rgba(120,96,66,${.08 + r() * .16})`, null); g.R(0, 0, i, j * .5, 1, .012, 'rgba(70,56,38,.5)', null); g.R(0, 0, i, j * .5, .012, .5, 'rgba(70,56,38,.35)', null); } }],
  komur: [{ sove: '#33363b', der: 0 }, g => { g.dolgu('#3d4147', .3); g.derz(1.65, 1.55, 'rgba(0,0,0,.45)', .025); }], mavi: [{ yans: .8, sove: '#3558b8' }, camYuz('#5f86e0', '#2c3a63', '#4a6fcb')],
  beyaz: [{ sove: '#eceae6', der: 1.1 }, g => { g.dolgu('#f0efec', .24); for (const j of [0, 1]) { g.pencere(0, j, 1.05, .85, 1.2, 1.5, { f: '#454b52', den: null }); g.R(1, j, .1, .1, 3.1, 2.8, '#8d8a85', .3); g.pencere(1, j, .5, .1, 2.3, 2.3, { b: [.33, .67], f: '#3d434a', den: null }); g.gir(1, j, .1, 1.02, 3.1, 1.9); g.R(1, j, .1, 0, 3.1, 1.02, '#33383e', .42); g.R(1, j, .1, .98, 3.1, .05, '#6b7178', .42); } }],
  // ---- videolardaki yüksek yapılar. delik: beyaz, yer yer boşluklu kule; dik: gri panel sütunlu, koyu pencere şeritli; lamel: kömür rengi düşey kanatlar
  delik: [{ HU: 6, HV: 4, ak: 1.65, sove: '#cfcbc2', der: .3 }, g => { g.dolgu('#f1eee7', 0); g.derz(1.65, 3.1, 'rgba(60,55,48,.2)', .03); const r = g.r; g.hepsi((i, j) => { const z = r(); if (z < .12) return; const w = z < .3 ? 1.24 : .62 + r() * .3, h = z > .8 ? 2.3 : 1.25 + r() * .45, X = z < .3 ? .2 : .14 + r() * (1.36 - w), Y = h > 2 ? .38 : .72 + r() * .3; g.pencere(i, j, X, Y, w, h, { b: w > 1 ? [.5] : [], f: '#59616a', k: .05, den: null }); }); }],
  dik: [{ HU: 6, HV: 2, ak: 1.65, kt: 3.4, sove: '#4a4f56', der: .26 }, g => { g.dolgu('#4b5058', .3); const D = ['#c3c6c9', '#b3b7bb', '#cdd0d2']; g.hepsi((i, j) => { if (i % 3 === 0) { g.R(i, j, 0, 0, 1.65, 3.4, D[(i / 3 + j) % 3 | 0], .2); g.R(i, j, 0, 0, 1.65, .025, 'rgba(30,34,40,.45)', null); g.R(i, j, .8, 0, .02, 3.4, 'rgba(30,34,40,.3)', null); } else { const acik = (i + j * 2) % 4 === 1; g.R(i, j, acik ? 1.2 : 0, 0, .45, 3.4, D[(i + j) % 3], .2); g.pencere(i, j, acik ? .1 : .52, .3, 1.02, 2.7, { b: [], y: .34, f: '#30353b', k: .06, den: null }); } }); }],
  lamel: [{ HU: 8, HV: 2, ak: .55, kt: 3.4, sove: '#23272c', der: .42, ofis: 1 }, g => { g.dolgu('#2f343a', .34); g.hepsi((i, j) => { g.pencere(i, j, .15, .34, .4, 3.0, { b: [], f: '#252a30', k: .03, den: null, cam: '#2c3a47' }); g.R(i, j, 0, 0, .15, 3.4, i % 2 ? '#3b4149' : '#343a41', .42); g.R(i, j, .1, 0, .05, 3.4, 'rgba(0,0,0,.4)', null); }); }],
  panjur: [{ HU: 2, HV: 2, kt: 3.9, sove: '#59626b', der: .5, ofis: 1 }, g => { g.dolgu('#6b747c', .42); g.hepsi((i, j) => { g.cam(i, j, 0, .5, 3.3, 3.2, '#33414d'); for (let k = 0; k < 8; k++) { g.R(i, j, 0, .55 + k * .4, 3.3, .17, k % 2 ? '#a7aeb3' : '#959da3', .42); g.R(i, j, 0, .52 + k * .4, 3.3, .04, 'rgba(0,0,0,.5)', null); } g.R(i, j, 0, 0, .14, 3.9, '#7b848b', .42); g.R(i, j, 1.6, .5, .07, 3.2, '#7b848b', .42); g.gir(i, j, 0, .5, 3.3, 3.2); }); }],
  cubuk: [{ HU: 4, HV: 2, ak: .95, sove: '#e4e7e8', der: .24, yans: .3 }, g => { g.dolgu('#f0f1f0', .22); g.hepsi((i, j) => { g.pencere(i, j, .3, 0, .65, 3.1, { b: [], f: '#8d979f', k: .03, den: null, cam: '#47586a' }); g.R(i, j, .3, 0, .65, .55, '#5a6a7a', .42); }); }],
  kucuk: [{ sove: SIVA, der: .2 }, g => { g.dolgu(SIVA); g.derz(3.3, 3.1, 'rgba(60,56,50,.2)', .025); g.hepsi((i, j) => g.pencere(i, j, .98, .88, 1.34, 1.5, { b: [.5], f: '#4d545b', k: .055, den: '#c3beb3' })); }],
  lacivert: [{ yans: .74, sove: '#3d5674' }, camYuz('#41618a', '#26384d', '#304b6d')], acik: [{ yans: .72, sove: '#b9cfdc' }, camYuz('#a3c4da', '#f1f5f6', '#cfdde5')],
  // ---- Dilmenler göbeğinin çevresi. karo: derzli taş ya da metal levha (rengi binadan); vitrin: yüksek dükkân camı; ayna: ayna cam kat, üstünde çift kuşak; izgara: beyaz beton ızgara, gömük koyu pencere
  karo: [{ ak: 1.2, kt: 1.6, der: 0, tane: .06 }, g => { g.dolgu(SIVA); g.derz(1.2, .8, 'rgba(46,38,28,.42)', .016); }],
  vitrin: [{ HV: 1, kt: 5.5, sove: '#8d8474', der: .34, ofis: 1, yans: .56 }, g => { g.dolgu('#a59a88', .3); g.hepsi((i, j) => { g.pencere(i, j, .04, .22, 3.22, 5.2, { b: [.5], f: '#867d6e', k: .055, den: null, cam: i ? '#1d2825' : '#263330' }); g.R(i, j, .04, 3.55, 3.22, .06, '#867d6e', .42); g.R(i, j, 0, 0, 3.3, .22, '#6d675d', .3); }); }],
  ayna: [{ HU: 6, ak: 1.1, kt: 4, yans: .8, sove: '#8fb0b4' }, g => { g.dolgu('#93b3b9', 1); for (const j of [0, 1]) { for (const [y, h, f, a] of [[3, .4, '#8f8070', .3], [3.4, .16, '#2b2723', .42], [3.56, .4, '#8f8070', .3], [3.96, .04, '#2b2723', .42]]) g.R(0, j, 0, y, 99, h, f, a); for (const y of [.74, 2.26]) g.R(0, j, 0, y, 99, .05, '#40525a', .45); for (let i = 0; i < 6; i++) { g.R(i, j, -.03, 0, .06, 3, '#40525a', .45); if (i % 3 === 2) for (const [X, Y, w, h] of [[0, .74, 1.1, .1], [0, 2.2, 1.1, .1], [0, .74, .1, 1.5], [1, .74, .1, 1.5]]) g.R(i, j, X, Y, w, h, '#40525a', .45); } } }],
  izgara: [{ HU: 1, ak: 7, kt: 3.8, sove: '#d8d7d2', der: .6, ofis: 1, yans: .5 }, g => { g.dolgu('#e6e5e0', .24); g.hepsi((i, j) => { g.pencere(i, j, .5, .42, 6, 2.96, { b: [1, 2, 3, 4, 5].map(q => q / 6), f: '#24282d', k: .07, den: null, cam: '#2a333b' }); g.R(i, j, .5, .42, 6, .72, '#2c3036', .42); g.R(i, j, .5, 1.12, 6, .06, '#15181b', .42); }); }],
  // AVM: açık gri metal kaplama, uzun cam bantlar; satır 1 üst kat
  avm: [{ kt: 5, sove: '#c8cccd', der: .3, ofis: 1 }, g => { g.dolgu('#dfe2e2', .24); g.derz(1.65, .625, 'rgba(60,66,72,.3)', .03); g.hepsi((i, j) => { if (!j) { g.pencere(i, j, 0, .5, 3.3, 3.6, { b: [.5], y: .7, f: '#59626a', k: .08, den: null }); } }); }],
};

function icTuval(N) {                     // camın arkası: 0-7 ev (perde, panjur, karanlık oda), 8-15 iş yeri (jaluzi, tavan ışığı)
  const [c, x] = tuval(N), k = N / 4, r = rs(77), R = (i, X, Y, w, h, f) => { x.fillStyle = f; x.fillRect((i % 4 + X) * k, (3 - (i >> 2) + Y) * k, w * k, h * k); };
  for (let i = 0; i < 16; i++) { const g = x.createLinearGradient(0, (3 - (i >> 2)) * k, 0, (4 - (i >> 2)) * k); g.addColorStop(0, '#1b2126'); g.addColorStop(.55, '#2d343a'); g.addColorStop(1, '#23211e'); x.fillStyle = g; x.fillRect((i % 4) * k, (3 - (i >> 2)) * k, k, k); }
  const kivrim = (i, X, Y, w, h, t, l) => { const n = Math.round(w * 34); for (let q = 0; q < n; q++) { const v = l + Math.sin(q * 1.9 + i) * 7 + (r() - .5) * 9; R(i, X + q * w / n, Y, w / n + .004, h, `hsl(${t[0]},${t[1]}%,${v}%)`); } }, slat = (i, h, l) => { for (let q = 0; q * .045 < h; q++) { R(i, 0, q * .045, 1, .046, `hsl(40,5%,${l + (q % 2) * 8}%)`); } };
  R(0, .62, .2, .2, .8, '#15191c'); kivrim(1, 0, 0, 1, 1, [48, 8], 74); kivrim(2, 0, 0, .3, 1, [42, 16], 64); kivrim(2, .7, 0, .3, 1, [42, 16], 62); kivrim(3, 0, 0, 1, 1, [34, 24], 52); slat(4, .46, 66); for (let q = 0; q < 26; q++) R(5, r() * .9, .72 + r() * .2, .05 + r() * .08, .05 + r() * .12, `hsl(${95 + r() * 30},38%,${18 + r() * 16}%)`); kivrim(6, 0, .42, 1, .58, [48, 6], 76); kivrim(6, 0, 0, .16, .42, [30, 30], 40); slat(7, 1, 58);
  slat(8, .58, 70); R(8, .1, .78, .5, .22, '#3b3a38'); for (const X of [.1, .56]) { R(9, X, .12, .32, .04, '#f4f1e2'); R(13, X, .16, .3, .035, '#efeedd'); } R(9, .3, .74, .3, .26, '#34383b'); slat(10, 1, 66); R(11, .48, 0, .05, 1, '#3a4146'); slat(12, .3, 78); R(13, .12, .66, .2, .16, '#10161c'); R(13, .55, .68, .22, .16, '#10161c'); R(13, 0, .84, 1, .16, '#4a4138'); R(14, 0, .55, .4, .45, '#26201b'); slat(15, .72, 72);
  return c;
}

const PARS = `
uniform sampler2DArray cDizi; uniform sampler2D cTablo, cIc, cMak; varying vec2 vCu; varying vec4 vRenk; varying vec3 vCT, vCB, vBina;
float cCam, cYans, cGol; vec3 cNor, cIsik;
float cHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 cLamba(float a) { return a > .93 ? vec3(.62, .8, 1.) : mix(vec3(1., .62, .3), vec3(1., .84, .6), fract(a * 7.3)); }      // odanın ışığı: çoğu sarı, birkaçı mavimsi (televizyon)`;
const RENK = `
{
  int kat = int(vBina.z + .5); vec4 b1 = texelFetch(cTablo, ivec2(24, kat), 0) * 255., b2 = texelFetch(cTablo, ivec2(25, kat), 0); vec2 cN = b1.xy, gx = dFdx(vCu), gy = dFdy(vCu), q = vCu * cN, h = floor(q), f = q - h, ay = (abs(gx) + abs(gy)) * cN + 1e-5;
  float kt = b1.w * .025, tohum = floor(vRenk.a * 255. + .5); cNor = normalize(vNormal); cYans = b2.g; cGol = 1.; cCam = 0.; cIsik = vec3(0.); vec4 pen = b1.z > .5 ? texelFetch(cTablo, ivec2(int(mod(h.x, cN.x) + .5) + int(mod(h.y, cN.y) + .5) * int(cN.x + .5), kat), 0) : vec4(1., 1., 0., 0.);
  vec2 ke = min(f - pen.xy, pen.zw - f) / ay; bvec2 tam = greaterThan(pen.zw - pen.xy, vec2(.985)); if (tam.x) ke.x = 9.; if (tam.y) ke.y = 9.; float kap = b1.z > .5 ? clamp(min(ke.x, ke.y) + .5, 0., 1.) : 0.; vec4 r = kap < 1. ? textureGrad(cDizi, vec3(vCu, float(kat)), gx, gy) : vec4(0.); float cam0 = smoothstep(.55, .9, r.a), boya0 = max(1. - smoothstep(.1, .2, r.a), step(.6, b2.g) * cam0), ny = 0.; vec3 k0 = r.rgb * mix(vec3(1.), vRenk.rgb, boya0);
  float hz = vBina.y; vec2 du = vec2(q.x * vBina.x + tohum * 3.7, hz); float kir = (texture2D(cMak, du * vec2(.043, .037)).r - .5) * .3 + (texture2D(cMak, du * vec2(.31, .013)).g - .5) * .24, taban = mix(.8, 1., smoothstep(-.5, 3.4, hz));
  if (kap > 0.) {
    vec3 V = normalize(vViewPosition), B = normalize(vCB), T = normalize(vCT), L = directionalLights[0].direction; vec2 cm = vec2(vBina.x, kt); float d = max(b2.r * 2.55 * (1. - smoothstep(.045, .13, max(ay.x, ay.y))), 1e-4);
    vec2 k = -vec2(dot(V, T), dot(V, B)) / max(.1, dot(V, cNor)) / cm, kd = k * d; kd += (step(vec2(0.), kd) * 2. - 1.) * 1e-6; vec2 t2 = (mix(pen.xy, pen.zw, step(vec2(0.), kd)) - f) / kd; if (tam.x) t2.x = 1e6; if (tam.y) t2.y = 1e6; bool yatay = t2.x < t2.y; float tt = min(t2.x, t2.y), t = clamp(tt, 0., 1.), e = d * t; vec2 p = f + kd * t;
    ny = clamp((1. - tt) * abs(yatay ? kd.x : kd.y) / (yatay ? ay.x : ay.y) + .5, 0., 1.); if (tt > 1.5) ny = 0.; vec3 yn = yatay ? -sign(kd.x) * T : -sign(kd.y) * B; float ln = dot(L, cNor), isik = 1.;
    if (ln > .02 && e > .004) { vec2 g = p + vec2(dot(L, T), dot(L, B)) / ln * e / cm, u = min(g - pen.xy, pen.zw - g) / (ay * .8 + .006); if (tam.x) u.x = 9.; if (tam.y) u.y = 9.; isik = clamp(min(u.x, u.y) + .5, 0., 1.); }
    vec4 s = textureGrad(cDizi, vec3((h + p) / cN, float(kat)), gx, gy); float cam = smoothstep(.55, .9, s.a), boya = 1. - smoothstep(.1, .2, s.a); vec3 k1 = s.rgb * mix(vec3(1.), vRenk.rgb, boya); float z = cHash(h + vec2(tohum * 1.7, tohum * .37 + float(kat)));
    if (b2.b < .9 && cam > 0.) {      // camın arkası, biraz daha geride durur
      vec2 bo = pen.zw - pen.xy, g = clamp((p - pen.xy + k * (.12 + .5 * fract(z * 7.)) * step(.02, d)) / bo, .03, .97); float no = floor(z * 7.999) + (b2.b > .3 ? 8. : 0.); vec2 gc = cN / bo * .25; vec3 ic = textureGrad(cIc, (vec2(mod(no, 4.), floor(no / 4.)) + g) * .25, gx * gc, gy * gc).rgb;
      if (havaV[0].x > .5) { bool ev = b2.b < .3; float a = cHash(vec2(floor(h.x * (ev ? .5 : .34)), h.y) + vec2(tohum * 3.1, tohum * .71 + 5.)), y = cHash(h * 1.7 + tohum + 3.); cIsik = (ic * 1.15 + .05) * cLamba(ev ? cHash(vec2(a * 91., tohum)) : .5 + a * .1) * step(a, ev ? .46 : .2) * step(.24, y) * (.34 + .5 * y) * mix(.7, 1.25, g.y) * (1. - .7 * cYans) * cam * kap; }
      k1 = mix(k1, mix(ic * (.62 + .3 * fract(z * 13.)), k1, cYans), cam); }
    vec3 so = texelFetch(cTablo, ivec2(26, kat), 0).rgb; so = so * so * mix(vec3(1.), vRenk.rgb, 1. - step(.5, texelFetch(cTablo, ivec2(26, kat), 0).a)) * .92; k1 = mix(k1, so, ny); cam *= 1. - ny; cIsik *= 1. - ny;
    k0 = mix(k0, k1, kap); cam0 = mix(cam0, cam, kap); cGol = mix(1., isik, kap); cNor = normalize(mix(cNor, yn, ny * kap));
  }
  float hz2 = cHash(floor(q * vec2(2., 1.)) + tohum); cYans *= cam0; k0 *= mix(taban * (1. + kir), 1. + (hz2 - .5) * .22 * step(.6, b2.g), cam0); if (b2.g > .6) cNor = normalize(cNor + (vec3(hz2, cHash(floor(q * vec2(2., 1.)) + tohum + 9.), .5) - .5) * .035 * cam0);
  if (havaV[0].x > .5 && cam0 > 0.) { if (b2.b > .9) cIsik = (k0 * 1.5 + .05) * vec3(1., .86, .66) * cam0 * (.35 + .65 * step(.3, cHash(vec2(floor(q.x * .25), tohum)))); else if (b1.z < .5) { float a = cHash(vec2(floor(q.x * 2.), floor(q.y)) + vec2(tohum * 1.3, tohum + 2.)); cIsik = cLamba(.4 + a * .5) * step(a, .13) * (.12 + a) * cam0; } }
  cCam = cam0; diffuseColor.rgb = k0;
}`;

// K.cephe: katman çözünürlüğü. Döner: { m: malzeme, no: ad → katman, ayar }
export function cepheler(K, makro) {
  const ad = Object.keys(KATMAN), N = K.cephe, V = new Uint8Array(N * N * 4 * ad.length), tab = new Uint8Array(TW * ad.length * 4), no = {}, ayar = {}, r0 = rs(5), gr = gurultu(128, 6, r0, 4), ince = new Float32Array(4096); for (let i = 0; i < 4096; i++) ince[i] = r0() - .5;
  ad.forEach((a, l) => {
    const [s, ciz] = KATMAN[a], g = new Cizer(N, s, rs(a.length * 91 + a.charCodeAt(0) * 7 + a.charCodeAt(a.length - 1))); ciz(g); no[a] = l; ayar[a] = { HU: g.HU, HV: g.HV, ak: g.ak, kt: g.kt };
    const c = g.x.getImageData(0, 0, N, N).data, m = g.y.getImageData(0, 0, N, N).data, tane = g.tane;
    for (let j = 0; j < N; j++) { let o = (l * N + (N - 1 - j)) * N * 4, i4 = j * N * 4; const gy = (j * 128 / N | 0) * 128; for (let i = 0; i < N; i++, o += 4, i4 += 4) { const w = m[i4], k = w > 150 ? 1 : 1 + ((gr[gy + (i * 128 / N | 0)] - .5) * 1.1 + ince[(i * 37 + j * 101 + (i * j >> 3)) & 4095] * .7) * tane; V[o] = Math.min(255, c[i4] * k); V[o + 1] = Math.min(255, c[i4 + 1] * k); V[o + 2] = Math.min(255, c[i4 + 2] * k); V[o + 3] = w; } }
    const T = (x, v) => v.forEach((q, i) => tab[(l * TW + x) * 4 + i] = Math.max(0, Math.min(255, Math.round(q)))); g.pen.forEach((p, i) => p && T(i, p.map(q => q * 255))); for (let i = 0; i < g.HU * g.HV; i++) if (!g.pen[i]) T(i, [255, 255, 0, 0]);
    T(24, [g.HU, g.HV, g.der && g.pen.length ? 1 : 0, g.kt * 40]); T(25, [g.der * 100, (g.yans || 0) * 255, g.ic === 2 ? 255 : g.ofis ? 128 : 0, 255]); const sv = new THREE.Color(g.sove || '#ddd').getRGB({}, THREE.SRGBColorSpace); T(26, [sv.r * 255, sv.g * 255, sv.b * 255, g.sove === SIVA ? 0 : 255]);
  });
  const dizi = kayit(new THREE.DataArrayTexture(V, N, N, ad.length)); dizi.colorSpace = THREE.SRGBColorSpace; dizi.wrapS = dizi.wrapT = THREE.RepeatWrapping; dizi.minFilter = THREE.LinearMipmapLinearFilter; dizi.magFilter = THREE.LinearFilter; dizi.generateMipmaps = true; dizi.anisotropy = K.an; dizi.needsUpdate = true;
  const tablo = kayit(new THREE.DataTexture(tab, TW, ad.length)); tablo.needsUpdate = true; const ic = doku(icTuval(N)); ic.anisotropy = 2;
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.defines.GOLGE_DIS = '';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { cDizi: { value: dizi }, cTablo: { value: tablo }, cIc: { value: ic }, cMak: { value: makro } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cuv; attribute vec4 renk; attribute vec3 bina; varying vec2 vCu; varying vec4 vRenk; varying vec3 vCT, vCB, vBina;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCu = cuv; vRenk = renk; vBina = bina; vCB = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; vCT = (viewMatrix * vec4(normal.z, 0., -normal.x, 0.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + PARS).replace('#include <map_fragment>', RENK).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.94, .07, cCam);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = cYans * .95;')
      .replace('#include <normal_fragment_maps>', 'normal = cNor;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += cIsik;').replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nif (havaV[0].x > .5) { radiance = min(radiance, vec3(.05)); reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(.35)); }').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = mix(material.specularColor, vec3(.16), cCam * (1. - step(.01, cYans)));')
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= cGol;'));
  };
  return { m, no, ayar, dizi };
}

// Tek ağda toplanan bina yüzleri. Dörtgenler dizinli tutulur; her köşede: konum, normal, doku yeri, renk + tohum, (aks eni, yerden yükseklik, katman)
export class Yuzler {
  constructor(C) { this.C = C; this.P = []; this.N = []; this.U = []; this.R = []; this.B = []; this.I = []; }
  kose(x, y, z, n, u, v, c, t, ak, h, k) { this.P.push(x, y, z); this.N.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); this.U.push(u, v); this.R.push(c[0] * 255, c[1] * 255, c[2] * 255, t); this.B.push(ak, h, k); return this.P.length / 3 - 1; }
  // düşey duvar parçası: a → b (dışarıdan bakınca soldan sağa), hücre cinsinden u0..u1 ve v0..v1
  duvar(a, b, y0, y1, n, ad, u0, u1, v0, v1, c, t, h0 = 0) {
    const q = this.C.ayar[ad], k = this.C.no[ad], ak = u1 - u0 > .3 ? Math.hypot(b[0] - a[0], b[1] - a[1]) / (u1 - u0) : 3, U0 = u0 / q.HU, U1 = u1 / q.HU, V0 = v0 / q.HV, V1 = v1 / q.HV, h1 = h0 + y1 - y0, i = this.kose(a[0], y0, -a[1], n, U0, V0, c, t, ak, h0, k); this.kose(b[0], y0, -b[1], n, U1, V0, c, t, ak, h0, k); this.kose(b[0], y1, -b[1], n, U1, V1, c, t, ak, h1, k); this.kose(a[0], y1, -a[1], n, U0, V1, c, t, ak, h1, k); this.I.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  // düz yüzey (çatı): Q köşeleri [x, y, z] (y yükseklik), doku yeri W metre cinsinden
  yuz(Q, W, ad, c, t, h = 9) { const u = new THREE.Vector3(...Q[1]).sub(new THREE.Vector3(...Q[0])), v = new THREE.Vector3(...Q[2]).sub(new THREE.Vector3(...Q[0])), n = u.cross(v).normalize().toArray(), q = this.C.ayar[ad], k = this.C.no[ad], e = [q.HU * q.ak, q.HV * q.kt], i = this.P.length / 3; Q.forEach((p, j) => this.kose(p[0], p[1], p[2], n, W[j][0] / e[0], W[j][1] / e[1], c, t, 3, h, k)); for (let j = 2; j < Q.length; j++) this.I.push(i, i + j - 1, i + j); }
  geo() {
    const g = new THREE.BufferGeometry(), A = (ad, T, L, n, z) => g.setAttribute(ad, new THREE.BufferAttribute(new T(L), n, z)); A('position', Float32Array, this.P, 3); A('normal', Int8Array, this.N, 4, true); A('cuv', Float32Array, this.U, 2); A('renk', Uint8ClampedArray, this.R, 4, true); A('bina', Float32Array, this.B, 3); g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.I), 1)); return g;
  }
}
export const kenarlar = p => p.map((a, i) => { const b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-6; return { a, b, l, dx: dx / l, dy: dy / l, n: [dy / l, 0, dx / l] }; });
export const parca = (k, s0, s1) => ({ ...k, a: [k.a[0] + k.dx * s0, k.a[1] + k.dy * s0], b: [k.a[0] + k.dx * s1, k.a[1] + k.dy * s1], l: s1 - s0 });
// çokgeni dışa (e > 0) ya da içe öteler; köşeler saat yönünün tersine sıralı
export const otele = (p, e) => { const K = kenarlar(p), n = p.length; return p.map((q, i) => { const u = K[(i + n - 1) % n].n, v = K[i].n, k = e / Math.max(.35, 1 + u[0] * v[0] + u[2] * v[2]); return [q[0] + (u[0] + v[0]) * k, q[1] - (u[2] + v[2]) * k]; }); };
export const alan = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
// kutu tabanı: (x, y) ortası, th yönünde w, ona dik d
export const taban = (x, y, th, w, d) => { const c = Math.cos(th), s = Math.sin(th); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + c * u * w / 2 - s * v * d / 2, y + s * u * w / 2 + c * v * d / 2]); };
// ---- tanınan yapıların ortak parçaları (nirengi.js ve cadde.js)
export const AK = [1, 1, 1], BEYAZ = hex('#f6f5f1'), KAIDE = hex('#a49c8f');
export const uz = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), ort = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], cember = (x, y, r, n) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.28319) * r, y + Math.sin(i / n * 6.28319) * r]);
// yüzü soldan sağa böler; parça: [en (m), katman, aks, kat, ilk aks, ilk kat, renk]. Enler yüzün boyuna ölçeklenir
export const bol = (Y, k, y0, y1, P, t, h0 = 0) => { const top = P.reduce((a, p) => a + p[0], 0); let s = 0; for (const [w, ad, nu, nv, ku = 0, kv = 0, c = AK] of P) { const e = k.l * w / top; Y.hucre(parca(k, s, s + e), y0, y1, ad, nu, nv, c, t, { ku, kv, h0 }); s += e; } };
export const aks = (k, a = 3.3) => Math.max(1, Math.round(k.l / a));
// taban eğimliyse kaide; döner: [en alçak, en yüksek zemin]
export const otur = (Y, p, c = KAIDE) => { const [dip, mx] = Y.yer(p); if (mx - dip > .05) Y.duzler(p, dip - 1, mx, c, 90, { h0: dip - 1 - mx }); return [dip, mx]; };
// k yüzünden u0..u1 arasında e0..e1 kadar dışarı taşan parçanın tabanı
export const on = (k, u, e) => [k.a[0] + k.dx * u + k.n[0] * e, k.a[1] + k.dy * u - k.n[2] * e], cikma = (k, u0, u1, e0, e1) => [on(k, u0, e1), on(k, u1, e1), on(k, u1, e0), on(k, u0, e0)];
export { hex };
