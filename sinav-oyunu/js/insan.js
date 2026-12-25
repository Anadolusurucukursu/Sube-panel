// İnsanlar: kesit eğrileriyle kurulan gövde ve giysi, boyanmış yüz, 15 kemik ve yere gerçekten basan adım.
// Karşıya geçen yayalar da kaldırımda duranlar da aynı modeli kullanır. x ileri, y yukarı, z sağ.
import * as THREE from '../vendor/three.module.min.js';
import { tuval, doku, gurultu, normalden, rs } from './doku.js';
import { KATMAN } from './golge.js';
const kis = (v, a, b) => v < a ? a : v > b ? b : v, yum = (x, a, b) => { const t = kis((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, PI = Math.PI, DER = PI / 180;
// kemikler: [bağlı olduğu, eklem yeri]. Sağ ve sol için sıra numaraları aşağıda
const KEMIK = [[-1, 0, .95, 0], [0, 0, 1.07, 0], [1, -.008, 1.475, 0], [1, -.01, 1.405, .182], [3, -.018, 1.13, .222], [1, -.01, 1.405, -.182], [5, -.018, 1.13, -.222], [0, 0, .925, .088], [7, 0, .5, .088], [8, 0, .072, .088], [9, .115, .02, .088], [0, 0, .925, -.088], [11, 0, .5, -.088], [12, 0, .072, -.088], [13, .115, .02, -.088]];
const KOL = [3, 5], ONKOL = [4, 6], UYLUK = [7, 11], BALDIR = [8, 12], AYAK = [9, 13], PARMAK = [10, 14], CENE = 1.515;
// kişiler. ust/alt/ayk: giysi renkleri, tip: üst giysi, sac: saç ya da başlık
const KISI = [
  { ten: '#b98a6c', ust: '#2a3546', ic: '#c9ccd0', alt: '#343d4c', ayk: '#dcdcd8', tab: '#f2f2ee', tip: 'mont', sac: 'kisa', sr: '#1d1613', sakal: .5 },
  { kadin: 1, ten: '#c99e82', ust: '#a8947a', ic: '#e9e4da', alt: '#24252a', ayk: '#1c1a1a', tip: 'manto', sac: 'uzun', sr: '#3b2418', canta: 'omuz' },
  { ten: '#bd8e70', ust: '#6d737a', ic: '#e8e8e6', alt: '#23262c', ayk: '#30343a', tab: '#e8e8e4', tip: 'kapson', sac: 'kisa', sr: '#2a1d15', sakal: .2, canta: 'sirt', cr: '#27405f' },
  { kadin: 1, ten: '#c99f84', ust: '#3c4744', ic: '#3c4744', alt: '#2b2d31', ayk: '#26211f', tip: 'uzunmanto', sac: 'ortu', sr: '#c9b3a4' },
  { ten: '#b48568', ust: '#dfe4ea', ic: '#dfe4ea', alt: '#30343c', ayk: '#2b1d15', tip: 'gomlek', sac: 'kisa', sr: '#17120f', sakal: .35, canta: 'evrak', cr: '#3b2a20' },
  { kadin: 1, ten: '#c4987c', ust: '#76343d', ic: '#76343d', alt: '#404c60', ayk: '#e9e7e2', tab: '#f4f3ef', tip: 'kazak', sac: 'topuz', sr: '#231814' },
  { ten: '#b08264', ust: '#4e5545', ic: '#2a2c2e', alt: '#8a7c64', ayk: '#4a3626', tab: '#d8d2c4', tip: 'mont', sac: 'bere', sr: '#2a2f38', sakal: .7 },
  { ten: '#be937b', ust: '#5a4a3b', ic: '#d8d3c6', alt: '#55585c', ayk: '#2a211b', tip: 'ceket', sac: 'kasket', sr: '#57524a', yasli: 1, sakal: 0 }];
export const KISI_SAYISI = KISI.length;

/* ------------------------------------------------------------------- gövde örgüsü */
const renkB = new Map(), renk = c => { let q = renkB.get(c); if (!q) { const k = new THREE.Color(c); renkB.set(c, q = [k.r, k.g, k.b]); } return q; };
class Orgu {
  constructor(k, bey) { this.k = k; this.bey = bey; this.P = []; this.C = []; this.U = []; this.V = []; this.I = []; this.si = []; this.sw = []; this.dikis = []; }
  nokta(x, y, z, c, f, uy, vy, A, uv) {
    this.P.push(x, y, z); this.C.push(c[0] * f, c[1] * f, c[2] * f); this.U.push(...(uv || this.bey)); this.V.push(uy, vy); let t = 0, n = 0; if (A.length > 4) A.sort((p, q) => q[1] - p[1]); for (const q of A) if (q[1] > .004 && n < 4) { this.si.push(q[0]); this.sw.push(q[1]); t += q[1]; n++; } for (let i = 1, l = this.sw.length; i <= n; i++) this.sw[l - i] /= t; for (; n < 4; n++) { this.si.push(0); this.sw.push(0); }
  }
  ag(b, m, n, ters) { for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const q = b + j * (n + 1) + i, u = q + n + 1; if (ters) this.I.push(q, q + 1, u, q + 1, u + 1, u); else this.I.push(q, u, q + 1, q + 1, u, u + 1); } }
  // kesitlerden tüp. R: [[y, x, z, rx, rz, renk]…]; o.yatay: [[x, y, z, ry, rz, renk]…]. agir(x, y, z): [[kemik, pay]…]
  tup(R, n, c0, agir, o = {}) {
    n = Math.max(6, Math.round(n * this.k)); const b = this.P.length / 3, us = o.us || 1; let v = 0;
    R.forEach((r, j) => { if (j) v += Math.hypot(r[0] - R[j - 1][0], r[1] - R[j - 1][1], r[2] - R[j - 1][2], r[3] - R[j - 1][3]); const c = renk(r[5] || c0), cev = (r[3] + r[4]) * PI;
      for (let i = 0; i <= n; i++) { const t = PI + i / n * 2 * PI, co = Math.cos(t), si = Math.sin(t), p = Math.sign(co) * Math.abs(co) ** us, q = Math.sign(si) * Math.abs(si) ** us, x = o.yatay ? r[0] : r[1] + p * r[3], y = o.yatay ? Math.max(o.taban ?? -9, r[1] + p * r[3]) : r[0], z = r[2] + q * r[4], k = o.boya?.(x, y, z); this.nokta(x, y, z, k ? renk(k) : c, o.ao ? o.ao(x, y, z) : 1, i / n * cev * 2, v * 1.3, agir(x, y, z)); }
      this.dikis.push([b + j * (n + 1), b + j * (n + 1) + n]); });
    this.ag(b, R.length, n, (R.at(-1)[0] > R[0][0]) === !!o.yatay);
  }
  // baş yüzeyi: kabart(y, φ) dışa doğru kalınlık (null: yüzün kendisi). φ: önden arkaya açı
  bas(n, Y, c0, agir, kabart, uv, ao) {
    n = Math.max(12, Math.round(n * this.k / 2) * 2); const b = this.P.length / 3, c = renk(c0);
    Y.forEach((y, j) => { for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, f = PI * (t * .56 + .44 * t * t * t), p = yuzey(y, f); let [x, h, z] = p; const d = kabart ? kabart(y, Math.abs(f), f) : 0; if (d) { const l = Math.hypot(x, (y - .1) * .9, z) || 1; x += x / l * d; h += (y - .1) * .9 / l * d; z += z / l * d; } this.nokta(x, CENE + h, z, c, ao ? ao(y, f) : 1, f * 1.2, y * 9, agir(x, CENE + h, z), uv && uv(y, f)); } this.dikis.push([b + j * (n + 1), b + j * (n + 1) + n]); }); this.ag(b, Y.length, n, false);
  }
  bitir() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(this.V, 2)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4)); g.setIndex(this.I); g.computeVertexNormals(); const N = g.attributes.normal.array;
    for (const [p, q] of this.dikis) { let l = 0; const v = [0, 1, 2].map(k => { const e = N[3 * p + k] + N[3 * q + k]; l += e * e; return e; }); l = Math.sqrt(l) || 1; for (let k = 0; k < 3; k++) N[3 * p + k] = N[3 * q + k] = v[k] / l; } return g;
  }
}
// baş ölçüleri: [çeneden yükseklik, ön, arka, yarı en]
const BAS = [[0, .064, -.014, .018], [.010, .079, -.034, .038], [.028, .083, -.048, .051], [.045, .0845, -.057, .0575], [.060, .083, -.064, .062], [.075, .0835, -.071, .0655], [.095, .082, -.079, .0695], [.118, .0795, -.087, .0725], [.138, .086, -.093, .0745], [.160, .0855, -.096, .075], [.185, .078, -.092, .072], [.208, .060, -.079, .061], [.225, .034, -.052, .040], [.2335, .012, -.028, .019], [.235, -.008, -.010, .001]];
const BY = [0, .005, .012, .02, .029, .038, .044, .049, .055, .061, .067, .073, .079, .087, .096, .106, .117, .128, .138, .15, .163, .176, .19, .204, .216, .226, .2325, .235];
const tablo = (T, y, k) => { let i = 1; while (i < T.length - 1 && y > T[i][0]) i++; const [a, b] = [T[i - 1], T[i]], t = kis((y - a[0]) / (b[0] - a[0] || 1), 0, 1); return a[k] + (b[k] - a[k]) * t; };
const BURUN = [[.058, 0, .012], [.064, .008, .013], [.070, .020, .0125], [.076, .0225, .011], [.084, .019, .0095], [.096, .0135, .0085], [.108, .009, .008], [.120, .005, .008], [.134, 0, .009]];
const g2 = (x, s) => Math.exp(-(x * x) / (s * s));
function yuzey(y, f) {                   // başın yüzeyinde bir nokta
  const c = Math.cos(f), s = Math.sin(f), e = .92, on = tablo(BAS, y, 1), ar = tablo(BAS, y, 2), en = tablo(BAS, y, 3), p = Math.sign(c) * Math.abs(c) ** e, z = en * Math.sign(s) * Math.abs(s) ** e; let x = p > 0 ? on * p : -ar * p;
  if (c > .2) { const az = Math.abs(z); x += tablo(BURUN, y, 1) * g2(z, tablo(BURUN, y, 2)) + .006 * g2(az - .0135, .006) * g2(y - .0715, .006) - .0065 * g2(az - .031, .014) * g2(y - .117, .0095) + .0035 * g2(z, .019) * (g2(y - .0425, .0045) + g2(y - .053, .004)) - .003 * g2(z, .02) * g2(y - .0475, .002) + .003 * g2(az - .042, .016) * g2(y - .09, .014); } return [x, y, z];
}
const SAC = { kisa: [[0, .193], [.55, .19], [.9, .168], [1.12, .105], [1.38, .1], [1.52, .132], [1.8, .122], [2.05, .065], [3.2, .034]], uzun: [[0, .196], [.3, .19], [.75, .165], [1.0, .1], [1.3, .05], [1.6, .02], [3.2, 0]], topuz: [[0, .19], [.6, .185], [.95, .15], [1.2, .11], [1.5, .13], [1.8, .115], [2.1, .07], [3.2, .045]], ortu: [[0, .186], [.45, .178], [.8, .14], [.98, .08], [1.06, .0], [1.1, -.02], [3.2, -.02]], bere: [[0, .166], [.8, .16], [1.4, .142], [2.1, .11], [3.2, .092]] };

function giydir(no, k, bey) {
  const T = KISI[no], O = new Orgu(k, bey), kd = !!T.kadin, ince = kd ? .9 : 1, manto = T.tip === 'manto' ? .56 : T.tip === 'uzunmanto' ? .3 : 0, sag = z => yum(z, -.09, .09);
  // gövde ağırlıkları: etek ucu bacaklarla birlikte oynar
  const gw = (x, y, z) => { const c = yum(y, 1.0, 1.15), u = (1 - yum(y, manto ? .62 : .74, .95)) * (manto ? .92 : .55), b = manto ? 1 - yum(y, .3, .56) : 0; return [[1, c], [0, (1 - c) * (1 - u)], [UYLUK[0], u * sag(z) * (1 - b)], [UYLUK[1], u * (1 - sag(z)) * (1 - b)], [BALDIR[0], u * sag(z) * b], [BALDIR[1], u * (1 - sag(z)) * b]]; };
  const G = kd ? [[.82, 0, 0, .124, .174], [.89, 0, 0, .127, .176], [.96, 0, 0, .121, .162], [1.07, .003, 0, .106, .14], [1.16, .009, 0, .112, .15], [1.25, .017, 0, .126, .166], [1.33, .008, 0, .115, .174], [1.39, -.002, 0, .1, .168], [1.43, -.009, 0, .08, .13], [1.455, -.012, 0, .064, .086], [1.47, -.012, 0, .055, .062]]
    : [[.81, 0, 0, .126, .18], [.87, 0, 0, .129, .181], [.95, 0, 0, .127, .175], [1.06, .004, 0, .122, .167], [1.17, .007, 0, .127, .177], [1.28, .007, 0, .131, .192], [1.36, .002, 0, .125, .198], [1.41, -.004, 0, .108, .184], [1.44, -.01, 0, .088, .144], [1.462, -.013, 0, .071, .094], [1.478, -.013, 0, .062, .069]];
  const kal = { mont: .009, kapson: .007, manto: .008, uzunmanto: .009, ceket: .006 }[T.tip] || 0, gv = G.map(r => [r[0], r[1], r[2], r[3] + kal, r[4] + kal]); if (T.yasli) for (const r of gv) if (r[0] > .95 && r[0] < 1.2) { r[1] += .012; r[3] += .012; }
  if (manto) gv.unshift(...(manto < .4 ? [[.2, 0, 0, .165, .2], [.21, 0, 0, .172, .207], [.4, 0, 0, .165, .205], [.6, 0, 0, .15, .197]] : [[.47, 0, 0, .15, .198], [.48, 0, 0, .157, .205], [.62, 0, 0, .149, .199]])); else gv.unshift([gv[0][0] + .004, 0, 0, gv[0][3] - .02, gv[0][4] - .02, T.alt]);
  O.tup(gv, 28, T.ust, gw, { us: .86, ao: (x, y, z) => 1 - .3 * yum(Math.abs(z), .15, .19) * yum(y, 1.1, 1.25) * (1 - yum(y, 1.33, 1.38)) - .12 * (1 - yum(y, .8, .9)) });
  { const on = (y, d) => tablo(gv.filter(r => !r[5]), y, 1) + tablo(gv.filter(r => !r[5]), y, 3) + d, Y = [manto ? .5 : .83, .95, 1.06, 1.17, 1.28, 1.36, 1.41, 1.44]; if (T.tip === 'mont' || T.tip === 'gomlek' || manto) O.tup(Y.map(y => [y, on(y, -.0015), manto ? -.012 : 0, .0035, T.tip === 'mont' ? .005 : .012]), 6, T.tip === 'mont' ? '#15181c' : T.ust, gw, { ao: () => T.tip === 'mont' ? 1 : .88 });
    if (T.tip === 'ceket') { O.tup([1.08, 1.17, 1.28, 1.36, 1.41, 1.45].map((y, i) => [y, on(y, -.004), 0, .006, .012 + i * .0085]), 8, T.ic, gw); } }
  // yaka, kapüşon, boyun
  const bw = (x, y) => { const b = yum(y, 1.455, 1.525); return [[2, b], [1, 1 - b]]; }, yk = T.tip === 'gomlek' || T.tip === 'ceket' ? T.ic : T.ust;
  O.tup([[1.43, -.012, 0, .056, .058], [1.47, -.012, 0, .053 * ince, .056 * ince], [1.515, -.012, 0, .052 * ince, .053 * ince], [1.56, -.014, 0, .055, .056]], 16, T.ten, bw, { ao: (x, y) => .62 + .3 * (1 - yum(y, 1.47, 1.53)) });
  if (T.sac !== 'ortu') { const h = T.tip === 'kazak' ? .012 : 0; O.tup([[1.448, -.012, 0, .075, .088], [1.488 - h, -.012, 0, .067, .071], [1.497 - h, -.012, 0, .061, .064], [1.47, -.012, 0, .055, .057]], 18, yk, bw, { ao: () => .94 }); }
  if (T.tip === 'kapson') O.tup([[1.385, -.04, 0, .108, .135], [1.43, -.05, 0, .112, .132], [1.48, -.052, 0, .096, .11], [1.502, -.045, 0, .08, .09], [1.49, -.03, 0, .064, .07], [1.45, -.015, 0, .055, .06]], 20, T.ust, bw, { ao: (x, y) => .82 + .15 * yum(y, 1.4, 1.49) });
  // kollar ve eller
  [1, -1].forEach((s, i) => {
    const kw = (x, y) => { const d = 1 - yum(y, 1.08, 1.18), o = yum(y, 1.36, 1.46) * .55; return [[ONKOL[i], d], [KOL[i], (1 - d) * (1 - o)], [1, (1 - d) * o]]; }, e = kd ? .86 : 1, dz = kd ? -.016 : 0, K = [[1.438, -.01, .13, .02, .02], [1.428, -.01, .152, .046, .036], [1.395, -.01, .18, .062, .049], [1.33, -.012, .196, .061, .051], [1.24, -.016, .21, .055, .048], [1.18, -.019, .217, .053, .047], [1.13, -.019, .222, .052, .046], [1.08, -.014, .227, .05, .044], [1, -.006, .234, .046, .041], [.925, .002, .24, .042, .037], [.905, .004, .241, .043, .038], [.9, .004, .241, .034, .029], [.93, .004, .24, .024, .02]].map(r => [r[0], r[1], s * (r[2] + dz), (r[3] + kal * .6) * e, (r[4] + kal * .6) * e]);
    O.tup(K, 14, T.ust, kw, { ao: (x, y, z) => 1 - .25 * yum(-(z * s - .2), 0, .05) * (1 - yum(y, 1.36, 1.42)) });
    const el = kd ? .88 : 1, m = r => [r[0], r[1], s * (r[2] + dz), r[3] * el, r[4] * el], hw = () => [[ONKOL[i], 1]]; O.tup([[.935, .003, .241, .023, .018], [.9, .005, .241, .0245, .0175], [.875, .01, .242, .036, .0165], [.845, .015, .243, .0405, .015], [.812, .02, .242, .038, .013], [.782, .027, .24, .032, .0115], [.755, .035, .238, .023, .0095], [.74, .039, .237, .009, .005]].map(m), 12, T.ten, hw, { ao: (x, y, z) => .9 + .1 * yum(z * s, .235, .25) }); O.tup([[.885, .03, .238, .012, .011], [.858, .046, .234, .0115, .0105], [.832, .054, .23, .0105, .0095], [.812, .057, .228, .004, .004]].map(m), 7, T.ten, hw);
    // bacaklar ve ayakkabılar
    const lw = (x, y) => { const u = yum(y, .42, .58), p = yum(y, .86, 1) * .7, a = 1 - yum(y, .06, .13); return [[0, p], [UYLUK[i], (1 - p) * u], [BALDIR[i], (1 - u) * (1 - a)], [AYAK[i], a]]; }, le = kd ? .9 : 1;
    O.tup([[.98, -.004, .078, .07, .062], [.92, -.006, .087, .1, .087], [.84, -.004, .091, .098, .088], [.74, 0, .092, .088, .08], [.62, .003, .091, .078, .07], [.54, .005, .09, .071, .065], [.5, .005, .09, .07, .064], [.45, 0, .09, .068, .062], [.34, -.008, .09, .067, .059], [.21, -.006, .09, .062, .056], [.12, -.002, .09, .062, .057], [.068, .002, .09, .068, .061], [.062, .002, .09, .056, .05], [.09, 0, .09, .04, .038]].map(r => [r[0], r[1], s * r[2], r[3] * le, r[4] * le]), 16, T.alt, lw, { ao: (x, y, z) => 1 - .35 * yum(y, .6, .8) * (1 - yum(z * s, .01, .07)) - .2 * (1 - yum(z * s, .03, .08)) * yum(y, .1, .3) });
    const aw = x => { const p = yum(x, .085, .14); return [[PARMAK[i], p], [AYAK[i], 1 - p]]; }, t = T.tab; O.tup([[.186, .02, .092, .005, .012], [.18, .026, .092, .021, .029], [.155, .031, .093, .031, .04], [.115, .037, .093, .038, .0465], [.065, .047, .091, .047, .043], [.02, .056, .089, .055, .037], [-.03, .052, .088, .051, .035], [-.058, .043, .088, .041, .029], [-.068, .038, .088, .012, .012]].map(r => [r[0], r[1], s * r[2], r[3] * le, r[4] * le]), 14, T.ayk, aw, { yatay: 1, taban: .003, boya: (x, y) => y < .022 ? t || '#141210' : null });
  });
  // baş
  const hw = () => [[2, 1]], uv = (y, f) => [((no % 4) + .5 + f / (2 * PI)) / 4, 1 - ((no / 4 | 0) + 1 - kis(y / .235, .004, .996)) / 3]; O.bas(40, BY, '#ffffff', hw, null, uv);
  for (const s of [1, -1]) O.tup([[1.588, -.006, s * .07, .009, .005], [1.594, -.009, s * .074, .014, .009], [1.615, -.012, s * .0785, .019, .009], [1.64, -.014, s * .08, .019, .009], [1.652, -.012, s * .077, .012, .007], [1.655, -.01, s * .075, .003, .003]], 8, T.ten, hw, { ao: () => .9 });
  const r = rs(no * 31 + 7), dal = Array.from({ length: 5 }, () => r() * 6.28), L = SAC[T.sac === 'kasket' ? 'kisa' : T.sac], ort = T.sac === 'ortu', bere = T.sac === 'bere', D = ort ? .013 : bere ? .017 : T.sac === 'kasket' ? .008 : T.sac === 'uzun' ? .02 : T.sac === 'topuz' ? .013 : .018, sr = T.sac === 'bere' ? '#2a1d15' : T.sr;
  const kab = (A, kk, puf) => (y, f, i) => { const u = y - tablo(A, f, 1); return -.005 + (kk + .005) * yum(u, -.002, kk > .012 ? .03 : .016) * (1 + puf * (.12 * Math.sin(7 * i + dal[0]) * Math.sin(y * 60 + dal[1]) + .1 * Math.sin(13 * i + dal[2]))) + puf * .006 * yum(y, .15, .22) * (1 - yum(f, .3, 1.6)); }, ton = (y, f) => .82 + .22 * Math.sin(23 * f + dal[3]) * Math.sin(y * 45 + dal[4]) + .1 * yum(y, .1, .2);
  if (bere) O.bas(32, BY, sr, hw, kab(SAC.kisa, .009, .5), null, ton); if (T.sac === 'kasket') O.bas(32, BY, '#a8a39b', hw, kab(SAC.kisa, .009, .6), null, ton); else O.bas(36, ort ? [-.03, -.015, ...BY] : BY, T.sr, hw, kab(L, D, ort || bere ? 0 : 1), null, ort ? (y, f) => .9 + .1 * Math.sin(f * 9) : bere ? (y, f) => .9 + .08 * Math.sin(f * 40) : ton);
  if (T.sac === 'uzun') O.tup([[1.33, -.112, 0, .018, .06], [1.36, -.108, 0, .034, .088], [1.42, -.092, 0, .042, .1], [1.48, -.07, 0, .046, .1], [1.55, -.045, 0, .05, .094], [1.62, -.03, 0, .058, .086], [1.66, -.02, 0, .05, .07]], 22, T.sr, (x, y) => { const b = yum(y, 1.36, 1.52); return [[2, .35 + .65 * b], [1, .65 * (1 - b)]]; }, { ao: (x, y, z) => .8 + .2 * Math.sin(z * 160) });
  if (T.sac === 'topuz') O.tup([[1.45, -.15, 0, .008, .008], [1.5, -.158, 0, .02, .02], [1.57, -.155, 0, .026, .026], [1.63, -.135, 0, .03, .03], [1.665, -.115, 0, .022, .024], [1.675, -.1, 0, .01, .012]], 12, T.sr, (x, y) => [[2, .5 + .5 * yum(y, 1.45, 1.6)], [1, .5 - .5 * yum(y, 1.45, 1.6)]], { ao: (x, y, z) => .85 + .2 * Math.sin(z * 260) });
  if (ort) O.tup([[1.345, .004, 0, .132, .186], [1.355, .004, 0, .14, .196], [1.4, -.002, 0, .132, .187], [1.44, -.006, 0, .108, .148], [1.475, -.006, 0, .088, .104], [1.51, -.006, 0, .079, .083], [1.545, -.012, 0, .08, .08], [1.6, -.03, 0, .07, .083]], 26, T.sr, (x, y) => { const b = yum(y, 1.44, 1.54); return [[2, b], [1, 1 - b]]; }, { ao: (x, y, z) => .84 + .14 * yum(y, 1.36, 1.5) + .06 * Math.sin(Math.atan2(z, x) * 11 + y * 20) });
  if (T.sac === 'kasket') { O.tup([[1.682, .002, 0, .094, .08], [1.69, .006, 0, .106, .09], [1.712, .008, 0, .112, .094], [1.735, 0, 0, .1, .086], [1.752, -.008, 0, .064, .056], [1.758, -.01, 0, .008, .008]], 24, T.sr, hw, { ao: (x, y) => .8 + .25 * yum(y, 1.69, 1.74) }); O.tup([[1.684, .07, 0, .052, .056], [1.69, .078, 0, .058, .062], [1.697, .074, 0, .05, .056], [1.703, .06, 0, .02, .03]], 18, T.sr, hw, { ao: () => .8 }); }
  // çanta
  if (T.canta === 'sirt') { O.tup([[1.0, -.18, 0, .02, .1], [1.012, -.195, 0, .06, .135], [1.12, -.205, 0, .076, .145], [1.28, -.2, 0, .068, .142], [1.38, -.185, 0, .05, .12], [1.405, -.175, 0, .02, .07]], 18, T.cr, () => [[1, 1]], { us: .7 }); for (const s of [1, -1]) O.tup([[1.02, .06, .168, .02], [1.12, .115, .13, .012], [1.25, .136, .105, .012], [1.36, .124, .095, .014], [1.43, .06, .094, .012], [1.45, -.01, .092, .014], [1.41, -.11, .09, .016]].map(([y, x, z, q]) => [y, x, s * z, .008, q]).slice(0, 5), 6, '#191c20', () => [[1, 1]]); }
  if (T.canta === 'omuz') { O.tup([[.86, .0, .232, .1, .04], [.87, 0, .236, .13, .05], [.96, 0, .235, .128, .048], [1.04, 0, .228, .1, .03], [1.045, 0, .227, .02, .01]], 14, '#5b2f22', () => [[0, .75], [1, .25]], { us: .7 }); for (const x0 of [.05, -.05]) O.tup([[1.03, x0, .226, .006, .006], [1.2, x0 * .7, .262, .006, .009], [1.36, x0 * .4 - .005, .23, .006, .012], [1.448, x0 * .3 - .01, .16, .006, .014]], 6, '#4a261b', (x, y) => { const c = yum(y, 1.0, 1.3); return [[1, .25 + .75 * c], [0, .75 * (1 - c)]]; }); }
  if (T.canta === 'evrak') O.tup([[.42, .03, -.243, .16, .03], [.43, .03, -.243, .185, .045], [.7, .03, -.243, .183, .043], [.715, .03, -.243, .15, .03]], 14, T.cr, () => [[ONKOL[1], 1]], { us: .5 });
  return O.bitir();
}

/* ------------------------------------------------------------- yüzler ve kumaş */
function yuzAtlas(N = 256) {
  const [c, x] = tuval(4 * N, 3 * N); x.fillStyle = '#fff'; x.fillRect(0, 0, 4 * N, 3 * N); const px = N / 256;
  KISI.forEach((T, no) => {
    const X0 = (no % 4) * N, Y0 = (no / 4 | 0) * N, X = z => X0 + N * (.5 + Math.asin(kis(z / .0735, -1, 1)) / (2 * PI)), Y = y => Y0 + N * (1 - y / .235), r = rs(no * 97 + 3); x.save(); x.beginPath(); x.rect(X0, Y0, N, N); x.clip(); x.fillStyle = T.ten; x.fillRect(X0, Y0, N, N);
    const leke = (z, y, a, b, renk, d = 1) => { x.save(); x.translate(X(z), Y(y)); x.scale(a * px, b * px); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, renk.replace('A', d)); g.addColorStop(.5, renk.replace('A', d * .55)); g.addColorStop(1, renk.replace('A', 0)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); };
    for (let i = 0; i < 420; i++) { x.fillStyle = r() < .5 ? 'rgba(120,60,40,.05)' : 'rgba(255,225,200,.05)'; x.fillRect(X0 + r() * N, Y0 + r() * N, (1 + r() * 4) * px, (1 + r() * 4) * px); }
    for (const s of [1, -1]) { leke(s * .045, .083, 24, 18, 'rgba(196,84,62,A)', T.kadin ? .3 : .2); leke(s * .031, .117, 17, 13, 'rgba(70,34,26,A)', .3); leke(s * .013, .085, 5, 22, 'rgba(90,45,32,A)', .22); } leke(0, .076, 9, 9, 'rgba(205,95,72,A)', .22); leke(0, .15, 40, 24, 'rgba(255,230,205,A)', .16); leke(0, .004, 60, 14, 'rgba(60,28,20,A)', .35); leke(0, .033, 13, 6, 'rgba(80,38,28,A)', .22);
    if (T.sakal) { x.save(); x.globalAlpha = T.sakal; for (let i = 0; i < 2600; i++) { const z = (r() - .5) * .146, y = r() * .098, d = Math.abs(z); if (y > .03 + d * .95 && !(d < .03 && y > .052 && y < .066) || d < .024 && y > .036 && y < .056) continue; x.fillStyle = r() < .7 ? 'rgba(28,20,17,.5)' : 'rgba(80,60,50,.4)'; x.fillRect(X(z), Y(y), 1.2 * px, 1.8 * px); } x.restore(); }
    // ağız
    { const w = 13 * px, a = X(0), b = Y(.048), k = T.kadin ? '#a8453f' : '#94574a'; x.fillStyle = k; x.beginPath(); x.moveTo(a - w, b); x.quadraticCurveTo(a - w * .4, b - 5.4 * px, a - w * .12, b - 4.2 * px); x.quadraticCurveTo(a, b - 3.2 * px, a + w * .12, b - 4.2 * px); x.quadraticCurveTo(a + w * .4, b - 5.4 * px, a + w, b); x.quadraticCurveTo(a, b + 9.5 * px, a - w, b); x.fill(); x.strokeStyle = 'rgba(50,16,14,.75)'; x.lineWidth = 1.3 * px; x.beginPath(); x.moveTo(a - w, b); x.quadraticCurveTo(a, b + 1.8 * px, a + w, b); x.stroke(); leke(0, .0425, 7, 2.4, 'rgba(255,200,185,A)', .35); }
    for (const s of [1, -1]) {
      x.fillStyle = 'rgba(38,14,12,.7)'; x.beginPath(); x.ellipse(X(s * .0075), Y(.0685), 2.6 * px, 1.5 * px, s * .3, 0, 7); x.fill();
      const a = X(s * .031), b = Y(.117); x.save(); x.translate(a, b); x.beginPath(); x.moveTo(-8.5 * px, .6 * px); x.quadraticCurveTo(0, -5.6 * px, 8.5 * px, 0); x.quadraticCurveTo(0, 4.6 * px, -8.5 * px, .6 * px); x.save(); x.clip(); x.fillStyle = '#e8e0d8'; x.fillRect(-10 * px, -8 * px, 20 * px, 16 * px); x.fillStyle = '#3a2416'; x.beginPath(); x.arc(0, -.6 * px, 3.5 * px, 0, 7); x.fill(); x.fillStyle = '#0c0807'; x.beginPath(); x.arc(0, -.6 * px, 1.7 * px, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(1 * px, -2.4 * px, 1.3 * px, 1.3 * px); x.fillStyle = 'rgba(20,10,8,.35)'; x.fillRect(-10 * px, -8 * px, 20 * px, 5.4 * px); x.restore();
      x.strokeStyle = T.kadin ? '#120b09' : '#2a1a14'; x.lineWidth = (T.kadin ? 1.9 : 1.3) * px; x.beginPath(); x.moveTo(-8.5 * px, .6 * px); x.quadraticCurveTo(0, -5.6 * px, 8.8 * px, 0); x.stroke(); x.strokeStyle = 'rgba(80,40,30,.45)'; x.lineWidth = px; x.beginPath(); x.moveTo(-8 * px, -3.4 * px); x.quadraticCurveTo(0, -8.4 * px, 8 * px, -3.4 * px); x.stroke();
      x.strokeStyle = T.yasli ? 'rgba(120,112,104,.8)' : T.sac === 'ortu' ? 'rgba(58,40,30,.8)' : 'rgba(32,22,17,.82)'; x.lineWidth = (T.kadin ? 2.3 : 3.4) * px; x.lineCap = 'round'; x.beginPath(); x.moveTo(-s * 8.5 * px, -11 * px); x.quadraticCurveTo(s * 1 * px, -15.5 * px, s * 10.5 * px, -11.2 * px); x.stroke(); x.restore();
      if (T.yasli) { x.strokeStyle = 'rgba(95,50,36,.4)'; x.lineWidth = 1.2 * px; for (const q of [[.022, .072, .034, .044], [.044, .108, .058, .1], [.02, .104, .04, .1]]) { x.beginPath(); x.moveTo(X(s * q[0]), Y(q[1])); x.quadraticCurveTo(X(s * (q[0] + q[2]) / 2) + s * 2 * px, Y((q[1] + q[3]) / 2), X(s * q[2]), Y(q[3])); x.stroke(); } }
    }
    if (T.yasli) { for (const y of [.158, .168, .178]) { x.strokeStyle = 'rgba(95,50,36,.32)'; x.lineWidth = 1.2 * px; x.beginPath(); x.moveTo(X(-.045), Y(y)); x.quadraticCurveTo(X(0), Y(y + .004), X(.045), Y(y)); x.stroke(); } x.fillStyle = '#b9b3a9'; x.beginPath(); x.moveTo(X(-.027), Y(.05)); x.quadraticCurveTo(X(-.012), Y(.066), X(0), Y(.062)); x.quadraticCurveTo(X(.012), Y(.066), X(.027), Y(.05)); x.quadraticCurveTo(X(0), Y(.056), X(-.027), Y(.05)); x.fill(); }
    // saç altında kalan deri: saç rengine yakın
    if (T.sac !== 'ortu') { const A = SAC[T.sac === 'bere' || T.sac === 'kasket' ? 'kisa' : T.sac]; x.fillStyle = T.sac === 'kasket' ? '#8d877f' : T.sac === 'bere' ? '#2a1d15' : T.sr; x.globalAlpha = .75; for (const s of [1, -1]) { x.beginPath(); x.moveTo(X0 + N * .5, Y0 - 2); for (let f = 0; f <= 3.2; f += .1) x.lineTo(X0 + N * (.5 + s * f / (2 * PI)), Y(tablo(A, f, 1) + .006)); x.lineTo(X0 + N * (.5 + s * .52), Y0 - 2); x.fill(); } x.globalAlpha = 1; }
    x.restore();
  }); return c;
}
function kumasTuval(n = 256) {           // kıvrım ve dokuma
  const a = gurultu(n, 4, rs(41), 4, .5), b = gurultu(n, 64, rs(43), 2, .5), h = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const e = a[((j + (i >> 1)) % n) * n + ((i * 2) % n)]; h[j * n + i] = Math.abs(e - .5) * 2.2 + b[j * n + i] * .07; } return normalden(h, n, 7);
}
export function insanMalzeme(N = 256) {
  const k = doku(kumasTuval(N), { veri: true }); k.channel = 1; return new THREE.MeshStandardMaterial({ map: doku(yuzAtlas(N), { clamp: true }), normalMap: k, normalScale: new THREE.Vector2(.42, .42), vertexColors: true, roughness: .86, side: THREE.DoubleSide });
}

/* ------------------------------------------------------------------------- adım */
const U1 = .425, U2 = .428, HJ = .925, ADIM = 1.46;
function bacak(x, y, H) { const dy = H - y, d = Math.min(U1 + U2 - .0015, Math.hypot(x, dy)), al = Math.atan2(x, dy); return [al + Math.acos(kis((U1 * U1 + d * d - U2 * U2) / (2 * U1 * d), -1, 1)), al - Math.acos(kis((U2 * U2 + d * d - U1 * U1) / (2 * U2 * d), -1, 1))]; }
// ayağın yörüngesi. p: adım evresi (0 topuk basar, 0,6 parmak ucu kalkar). [bilek x, bilek y, ayak açısı, parmak açısı]
const don = (cx, f, ox, oy) => [cx + ox * Math.cos(f) - oy * Math.sin(f), ox * Math.sin(f) + oy * Math.cos(f)];
function basan(p, A) { const X = (.325 - ADIM * p) * A, g = Math.min(1, A), f = p < .075 ? 20 * DER * g * (1 - p / .075) : p < .3 ? 0 : -60 * DER * g * ((p - .3) / .3) ** 1.8; return [...(f > 0 ? don(X - .05, f, .05, .072) : don(X + .115, f, -.115, .072)), f, f < 0 ? -f : 0]; }
function ayakYolu(p, A) {
  if (p < .6) return basan(p, A); const u = (p - .6) / .4, a = basan(.6, A), b = basan(0, A), g = Math.min(1, A), u2 = u * u, u3 = u2 * u, x = a[0] * (2 * u3 - 3 * u2 + 1) + b[0] * (3 * u2 - 2 * u3) - .24 * A * (u3 - 2 * u2 + u) - ADIM * .4 * A * (u3 - u2);
  return [x, a[1] + (b[1] - a[1]) * yum(u, 0, 1) + .085 * A * Math.sin(PI * Math.min(1, u / .5)), g * DER * (-60 * (1 - yum(u, 0, .62)) + 20 * yum(u, .55, 1)), a[3] * (1 - yum(u, 0, .3))];
}
export class Insan {                      // tek kişi: iskelet ve onu saran örgü
  constructor(geo, mal, no) {
    this.no = no; this.T = KISI[no]; this.grup = new THREE.Group(); const K = this.K = KEMIK.map(() => new THREE.Bone()); KEMIK.forEach(([u, x, y, z], i) => { if (u < 0) { K[i].position.set(x, y, z); this.grup.add(K[i]); } else { const p = KEMIK[u]; K[i].position.set(x - p[1], y - p[2], z - p[3]); K[u].add(K[i]); } }); for (const i of UYLUK) K[i].rotation.order = 'YXZ'; this.grup.updateMatrixWorld(true);
    this.isk = new THREE.Skeleton(K); this.ag = new THREE.SkinnedMesh(geo, mal); this.ag.bind(this.isk, new THREE.Matrix4()); this.ag.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.35); this.ag.receiveShadow = true; this.grup.add(this.ag);
  }
  // w: {faz, yur: adım büyüklüğü (0 duruyor), hv: hız, bas: başın dönüşü, t}
  poz(w) {
    const K = this.K, f = w.faz, A = w.yur, dur = 1 - Math.min(1, A), kos = yum(w.hv, 1.9, 2.8), ko = 2 * PI * f, T = this.T, yas = T.yasli ? 1 : 0, sal = Math.sin(w.t * .7 + this.no) * dur; const H = HJ - A * (.022 + .022 * Math.cos(2 * ko - .5)) - kos * .03 - yas * .008, yaw = 5 * DER * Math.cos(ko) * A, rol = -3 * DER * Math.sin(ko - .12) * A + sal * .02;
    K[0].position.set(sal * .004, KEMIK[0][2] + H - HJ, .016 * Math.sin(ko - .3) * A + sal * .014); K[0].rotation.set(rol, yaw, 0);
    for (let i = 0; i < 2; i++) { const [x, y, q, p] = ayakYolu((f + i * .5) % 1, A), dx = dur * (i ? -.022 : .03) - K[0].position.x, [a, b] = bacak(x + dx, y, H); K[UYLUK[i]].rotation.set(-rol, -yaw, a); K[BALDIR[i]].rotation.z = b - a; K[AYAK[i]].rotation.z = q - b; K[PARMAK[i]].rotation.z = p; }
    const eg = (2.5 + 2.5 * A + 9 * kos + yas * 9) * DER, bk = w.bas || 0; K[1].rotation.set(-rol * .9, -yaw - 5 * DER * Math.cos(ko) * A + bk * .18, -eg); K[2].rotation.set(0, 5 * DER * Math.cos(ko) * A + bk * .78, eg * .75 - yas * .02);
    for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, yuk = i && T.canta === 'evrak' ? .35 : !i && T.canta === 'omuz' ? .5 : 1, sw = s * Math.cos(ko) * A * (20 + 18 * kos) * yuk; K[KOL[i]].rotation.set(s * (!i && T.canta === 'omuz' ? .16 : -.022), 0, (2 + sw + dur * 3) * DER + eg * .6); K[ONKOL[i]].rotation.set(s * (i && T.canta === 'evrak' ? .03 : -.07), 0, (9 + 9 * Math.min(1, A) + Math.max(0, sw) * .55 + kos * 58) * DER * (yuk < .4 ? .3 : 1)); }
  }
}
// yürüyenler: her biri için bir iskelet, gölgesi trafiğin gölge haritasında
export class Insanlar {
  constructor(sahne, golge, mal, k = 1) {
    this.s = sahne; this.g = golge; this.m = mal; this.k = k; this.gm = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); this.geo = []; this.bos = KISI.map(() => []); this.var = new Map(); this.n = 0; for (let i = 0; i < KISI.length; i++) this.geometri(i);      // hepsi yüklemede kurulur, sürerken takılma olmaz
    this.al(0, -1).grup.scale.setScalar(1e-4);      // yer altında duran küçücük kişi: ilk yaya görününce gölgelendirici derlenip oyun takılmasın
  }
  geometri(no) { return this.geo[no] ??= giydir(no, this.k, BEYAZ); }
  al(tur, w) {
    let q = this.bos[tur].pop(); if (!q) { q = new Insan(this.geometri(tur), this.m, tur); q.ag.layers.enable(KATMAN.AYNA); const g = q.golge = new THREE.SkinnedMesh(q.ag.geometry, this.gm); g.bind(q.isk, new THREE.Matrix4()); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); g.castShadow = true; g.layers.set(KATMAN.TRAFIK); this.s.add(q.grup); this.g.add(g); } q.grup.visible = q.golge.visible = true; this.var.set(w, q); return q;
  }
  // L: yürüyenler; F: araç filosu (ayak altındaki yumuşak gölge onun lekeleriyle çizilir); cx, cz: kamera
  guncelle(L, F, cx, cz) {
    const gor = this.gor ??= new Set(); gor.clear(); this.n = 0;
    for (const w of L) { gor.add(w.no); const q = this.var.get(w.no) || this.al(w.tur % KISI.length, w.no), u = (w.x - cx) ** 2 + (w.y + cz) ** 2; q.grup.position.set(w.x, w.h, -w.y); q.grup.rotation.y = w.th; q.grup.scale.setScalar(w.boy); q.poz(w); q.grup.updateMatrixWorld(true); if (q.golge.visible = u < 3600) this.n++; if (u < 1600) F?.lekeKoy(w.x, w.h, -w.y, w.th, .62, .5); }
    for (const [no, q] of this.var) if (no !== -1 && !gor.has(no)) { this.var.delete(no); q.grup.visible = q.golge.visible = false; this.bos[q.no].push(q); }
  }
}
const BEYAZ = [.125, .16];
export function insanTopla(L) {            // tek örgüde toplar
  const g = new THREE.BufferGeometry(), I = []; let n = 0; for (const q of L) { for (let i = 0; i < q.index.count; i++) I.push(n + q.index.getX(i)); n += q.attributes.position.count; }
  for (const ad of ['position', 'normal', 'color', 'uv', 'uv1']) { const b = L[0].attributes[ad].itemSize, A = new Float32Array(n * b); let k = 0; for (const q of L) { A.set(q.attributes[ad].array, k); k += q.attributes[ad].array.length; } g.setAttribute(ad, new THREE.BufferAttribute(A, b)); } g.setIndex(I); taban.clear(); return g;
}
// kaldırımda duran kişi: verilen duruşla sabitlenmiş geometri (giysili gövde her kişi için bir kez kurulur)
const taban = new Map();
export function duranInsan(no, w, k) {
  const ham = taban.get(no) || giydir(no, k, BEYAZ), g = ham.clone(), q = new Insan(g, null, no); taban.set(no, ham); q.poz(w); if (w.son) w.son(q.K); q.grup.updateMatrixWorld(true); q.isk.update();
  const P = g.attributes.position.array, N = g.attributes.normal.array, S = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, B = q.isk.boneMatrices;
  for (let i = 0, n = P.length / 3; i < n; i++) {
    const u = 3 * i, x = P[u], y = P[u + 1], z = P[u + 2], a = N[u], b = N[u + 1], c = N[u + 2]; let X = 0, Y = 0, Z = 0, A = 0, C = 0, D = 0;
    for (let j = 4 * i; j < 4 * i + 4; j++) { const p = W[j]; if (!p) continue; const e = S[j] * 16; X += p * (B[e] * x + B[e + 4] * y + B[e + 8] * z + B[e + 12]); Y += p * (B[e + 1] * x + B[e + 5] * y + B[e + 9] * z + B[e + 13]); Z += p * (B[e + 2] * x + B[e + 6] * y + B[e + 10] * z + B[e + 14]); A += p * (B[e] * a + B[e + 4] * b + B[e + 8] * c); C += p * (B[e + 1] * a + B[e + 5] * b + B[e + 9] * c); D += p * (B[e + 2] * a + B[e + 6] * b + B[e + 10] * c); }
    const l = Math.hypot(A, C, D) || 1; P[u] = X; P[u + 1] = Y; P[u + 2] = Z; N[u] = A / l; N[u + 1] = C / l; N[u + 2] = D / l;
  }
  g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); return g;
}
