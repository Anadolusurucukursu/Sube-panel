// Videolarda ve fotoğraflarda tanınan yapılar: göbekteki turuncu panelli bloklar, üniversite kampüsü ve köşesi, çevredeki kuleler, AVM.
// Tabanlar haritadan, kat sayısı, renk ve ayrıntılar görüntülerden alındı. AVM'nin cephesi görüntülerde yok; yeri ve tabanı gerçek, yüzü tahmindir.
import * as THREE from '../vendor/three.module.min.js';
import { hex, kenarlar, parca, otele, taban, AK, BEYAZ, uz, ort, bol, aks, otur, on, cikma } from './cephe.js';
import { CADDE, cadde } from './cadde.js';
import { DILMENLER, dilmenler, dilmenlerPano } from './dilmenler.js';
import { ORDU, orduEk } from './ordu.js';
import { sokak, sokakPano } from './sokak.js';
import { KULELER } from './kuleler.js';
import { SAFA } from './safa.js';
import { TASOCAGI } from './tasocagi.js';
import { KO, KN, universite } from './universite.js';
import { Pano, metin } from './pano.js';
import { birlestir, renkli, kutuG } from './arac.js';
const KREM = hex('#efe4cb'), KOYU = hex('#59636d');
const duz = (w, h, c) => [w, 'duz', w / 2, h / 2, 0, 0, c];

function panolar(P) {
  const ok = (x, X, Y, s, yon) => { x.save(); x.translate(X, Y); x.scale(s * yon, s); x.fillStyle = '#15181b'; x.beginPath(); for (const [a, b] of [[-1, 0], [.05, -.85], [.05, -.3], [1, -.3], [1, .3], [.05, .3], [.05, .85]]) x.lineTo(a, b); x.fill(); x.restore(); }, ucak = (x, X, Y, s) => { x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = '#fff'; x.beginPath(); for (const [a, b] of [[-1, 0], [-.7, -.14], [-.15, -.14], [.35, -.85], [.55, -.85], [.3, -.14], [.75, -.14], [.95, -.4], [1.08, -.4], [.98, 0], [1.08, .4], [.95, .4], [.75, .14], [.3, .14], [.55, .85], [.35, .85], [-.15, .14], [-.7, .14]]) x.lineTo(a, b); x.fill(); x.restore(); };
  const levha = (ad, X, Y, S, yon) => P.ciz(ad, X, Y, 512, 192, (x, w, h) => { x.fillStyle = '#23282c'; x.fillRect(0, 0, w, h); x.fillStyle = '#e9ecec'; x.fillRect(7, 7, w - 14, h - 14); const x0 = yon < 0 ? 92 : 20, e = yon < 0 ? w - 112 : w - 112; S.forEach(([s, zemin, uc], i) => { const y = 14 + i * 84; if (zemin) { x.fillStyle = zemin; x.fillRect(x0 - 8, y, e + 14, 80); } metin(x, s, x0 + 4, y + 43, 70, zemin ? '#fff' : '#15181b', e - (uc ? 84 : 4), '600'); if (uc) ucak(x, x0 + e - 30, y + 41, 32); }); ok(x, yon < 0 ? 48 : w - 48, h / 2, 34, yon < 0 ? 1 : -1); });
  levha('hava', 0, 0, [['Havalimanı', '#1f52a8', 1], ['Edirne', '#0f7a45']], -1); levha('aksaray', 512, 0, [['Aksaray'], ['Ankara', '#0f7a45']], -1); levha('gunesli', 0, 192, [['Güneşli'], ['Bağcılar']], 1);
  P.ciz('mavi', 512, 192, 256, 288, (x, w, h) => { x.fillStyle = '#e9ecec'; x.fillRect(0, 0, w, h); x.fillStyle = '#1f5cb0'; x.fillRect(7, 7, w - 14, h - 14); metin(x, 'Mahmutbey', 24, 64, 50, '#fff', w - 48, '600'); metin(x, 'Otoyol', 24, 140, 50, '#fff', w - 48, '600'); x.save(); x.translate(w / 2, 224); x.rotate(Math.PI / 2); x.scale(38, 38); x.fillStyle = '#fff'; x.beginPath(); for (const [a, b] of [[-1, 0], [.05, -.85], [.05, -.3], [1, -.3], [1, .3], [.05, .3], [.05, .85]]) x.lineTo(a, b); x.fill(); x.restore(); });
  P.ciz('ok', 768, 192, 112, 288, (x, w, h) => { x.fillStyle = '#17191b'; x.fillRect(0, 0, w, h); x.strokeStyle = '#f2c21c'; x.lineWidth = 27; for (let y = -10; y < h + 60; y += 74) { x.beginPath(); x.moveTo(-14, y + 78); x.lineTo(w / 2, y + 22); x.lineTo(w + 14, y + 78); x.stroke(); } });
  P.ciz('donme', 880, 192, 144, 144, (x, w) => { x.fillStyle = '#c8201e'; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 2, 0, 7); x.fill(); x.fillStyle = '#f5f5f2'; x.beginPath(); x.arc(w / 2, w / 2, w * .37, 0, 7); x.fill(); x.strokeStyle = x.fillStyle = '#16181a'; x.lineWidth = 11; x.beginPath(); x.moveTo(88, 108); x.lineTo(88, 72); x.quadraticCurveTo(88, 56, 72, 56); x.lineTo(60, 56); x.stroke(); x.beginPath(); x.moveTo(64, 38); x.lineTo(38, 56); x.lineTo(64, 74); x.fill(); x.strokeStyle = '#c8201e'; x.lineWidth = 12; x.beginPath(); x.moveTo(32, 32); x.lineTo(112, 112); x.stroke(); });
  P.ciz('ayna', 0, 384, 512, 256, (x, w, h) => {      // kayrak yarım daire
    x.fillStyle = '#33363b'; x.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},${.02 + (i * 37 % 10) / 260})`; x.fillRect((i * 97) % w, (i * 53) % h, 20 + i % 60, 2); } for (let y = 150; y < h; y += 9) { x.fillStyle = 'rgba(0,0,0,.34)'; x.fillRect(0, y, w, 3); x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(0, y + 3, w, 2); }
    x.textAlign = 'center'; metin(x, 'ÜNİVERSİTE', w / 2, 106, 58, '#e8e6e0', 300); });
  P.ciz('avm', 512, 480, 512, 160, (x, w, h) => { x.clearRect(0, 0, w, h); x.textAlign = 'center'; metin(x, 'AVM', w / 2, h / 2 + 6, 176, '#f7f7f5', w - 16); });
  P.ciz('kule', 0, 640, 512, 80, (x, w, h) => { x.fillStyle = '#23272c'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; metin(x, 'ÜNİVERSİTE', w / 2, h / 2 + 3, 62, '#eef0ef', w - 36); });
  P.ciz('kapi', 512, 640, 512, 80, (x, w, h) => { x.fillStyle = '#f3f3ef'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; metin(x, 'ÜNİVERSİTE', w / 2, h / 2 + 3, 62, '#2b3036', w - 36); });
}

// ---- göbeğin karşısındaki iki blok: uzun yüzleri turuncu panelli, ucu taş kaplı, üstünde kavisli metal çatı ve ahşap latalı teras
function blok(Y, q, t) {
  const p = q.length > 4 ? q.filter((_, i) => i !== 2) : q, [B, C, , A] = p, L = uz(A, B), W = uz(B, C), N = (u, v) => [A[0] + (B[0] - A[0]) * u / L + (C[0] - B[0]) * v / W, A[1] + (B[1] - A[1]) * u / L + (C[1] - B[1]) * v / W];
  const T = [N(0, 0), N(L, 0), N(L, W), N(0, W)], [dip, z0] = otur(Y, T), F = 3.95, z1 = z0 + 5, zV = z1 + 11 * F, zM = zV + F, vs = .74 * W, cu = 5, tas = (w, k) => [w, 'ts', .96, k, 1.02], pen = (k, w = 3.3) => [w, 'ts', 1, k], pan = (w, k) => [w, 'ty', Math.round(w / 1.65), k];
  const M = [N(0, 0), N(L - cu, 0), N(L - cu, vs), N(L, vs), N(L, W), N(0, W)], K = kenarlar(M), V = [N(L - cu, 0), N(L, 0), N(L, vs), N(L - cu, vs)], E = kenarlar(V), e0 = K[0].l - 6, e4 = K[4].l - 6, wk = W - 11.8;
  bol(Y, K[0], z1, zV, [tas(1.4, 11), pan(e0, 11), tas(4.6, 11)], t, 5); bol(Y, K[0], zV, zM, [tas(1.4, 1), [e0, 'ts', Math.round(e0 / 3.3) * 2, 1], tas(4.6, 1)], t, 48); bol(Y, K[4], z1, zV, [tas(4.6, 11), pan(e4, 11), tas(1.4, 11)], t, 5); bol(Y, K[4], zV, zM, [tas(4.6, 1), [e4, 'ts', Math.round(e4 / 3.3) * 2, 1], tas(1.4, 1)], t, 48);
  for (const i of [1, 2]) bol(Y, K[i], zV, zM, [tas(1, 1)], t, 48); bol(Y, K[3], z1, zM, [tas(.5, 12), pen(12), tas(1.2, 12)], t, 5); bol(Y, K[5], z1, zM, [tas(1.4, 12), pen(12), tas(1.2, 12), pan(wk, 12), tas(1.2, 12), pen(12), tas(1.4, 12)], t, 5);
  bol(Y, E[0], z1, zV, [tas(1, 11), pen(11, 2.4), tas(1.6, 11)], t, 5); bol(Y, E[1], z1, zV, [tas(1.7, 11), pen(11), tas(.9, 11), pan(vs - 5.9, 11)], t, 5);
  for (const k of kenarlar(T)) bol(Y, k, z0, z1, [[k.l, 'lobi', aks(k), 1]], t); Y.silme(T, z1 - .3, z1 + .1, .22, KOYU, t); { const G = kenarlar(T); for (const k of [G[0], G[1]]) for (let m = .7; m + 4.4 < k.l; m += 4.75) Y.tente(k, m, 4.4, z0 + 4.35, BEYAZ, t, 0, 3.1, 1.35); }
  Y.silme(M, zM - .1, zM + .95, .38, KOYU, t); const zb = zM + .95, n = 14, ub = L - cu + .38, f = x => .06 + 3.9 * Math.pow(Math.sin(Math.PI * (.02 + .95 * x)), .85), cati = hex('#6d7a86');      // kavisli çatı
  for (let i = 0; i < n; i++) { const [x0, x1] = [i / n, (i + 1) / n], [u0, u1] = [x0, x1].map(x => -.4 + (ub + .4) * x), [h0, h1] = [x0, x1].map(x => zb + f(x)), a = N(u0, -.4), b = N(u1, -.4), c = N(u1, W + .4), d = N(u0, W + .4); Y.egik([[...a, h0], [...b, h1], [...c, h1], [...d, h0]], [[u0, 0], [u1, 0], [u1, W], [u0, W]], cati, t); Y.egik([[...a, zb], [...b, zb], [...b, h1], [...a, h0]], [[u0, 0], [u1, 0], [u1, h1 - zb], [u0, h0 - zb]], KOYU, t); Y.egik([[...c, zb], [...d, zb], [...d, h0], [...c, h1]], [[u1, 0], [u0, 0], [u0, h0 - zb], [u1, h1 - zb]], KOYU, t); }
  { const k = [N(L - 9, .42 * W), N(L - cu, .42 * W), N(L - cu, vs), N(L, vs), N(L, W), N(L - 9, W)]; Y.duzler(k, zM, zM + 1.3, AK, t, { ad: 'ts', h0: 52 }); Y.silme(k, zM + 1.3, zM + 3, .14, KOYU, t); Y.yatay(k, zM + 2.7, hex('#8a8d8e'), t); }
  Y.yatay(V, zV + .05, hex('#b9b3a8'), t); Y.silme(V, zV - .5, zV + .2, .12, hex('#5d4b3e'), t); { const k = otele([N(L - cu + .6, 0), N(L, 0), N(L, .46 * W), N(L - cu + .6, .46 * W)], .5); Y.duzler(k, zV + .15, zV + 3.4, AK, t, { ad: 'ahsap', h0: 50 }); Y.yatay(k, zV + 3.4, hex('#5b4a3d'), t, { ad: 'duz' }); } Y.kalip(T, dip - 1, zM + 2.2);
}
// krem yapı: ikişer pencere, kat silmeleri, geniş saçak, geri çekilmiş üst kat
function neo(Y, p, t) {
  const [dip, z0] = otur(Y, p), z1 = z0 + 4.6, F = 3.6, z2 = z1 + 8 * F, c = hex('#f3ead4'), yuz = (k, y0, y1, n) => { const w = k.l - 2.6; bol(Y, k, y0, y1, [duz(1.3, y1 - y0, c), [w, 'neo', Math.round(w / 3.3) * 2, n], duz(1.3, y1 - y0, c)], t, 5); };
  for (const k of kenarlar(p)) { bol(Y, k, z0, z1, [[k.l, 'lobi', aks(k), 1]], t); yuz(k, z1, z2, 8); } Y.silme(p, z1 - .25, z1 + .25, .32, c, t); Y.silme(p, z1 + 6 * F - .15, z1 + 6 * F + .2, .25, c, t); Y.silme(p, z2 - .15, z2 + .15, .45, c, t); Y.silme(p, z2 + .15, z2 + .75, .95, c, t); Y.teras(p, z2 + .7, .9, c, t);
  const i = otele(p, -3.4), z3 = z2 + 4.3; for (const k of kenarlar(i)) yuz(k, z2 + .7, z3, 1); Y.silme(i, z3, z3 + .5, .5, c, t); Y.yatay(i, z3 + .45, hex('#b9b3a8'), t); const K = kenarlar(i), kb = cikma(K[1], 1.5, 9.5, -9, -1); Y.kutle(kb, z3 + .4, z3 + 4.4, c, t); Y.silme(kb, z3 + 4.4, z3 + 4.8, .4, c, t); Y.kalip(p, dip - 1, z2 + 1); Y.kalip(i, z2, z3 + .5);
}
// beyaz çerçeveli taş kule; çatının bir bölümünü beyaz saçak örter
function cerceve(Y, p, t) {
  const [dip, z0] = otur(Y, p), F = 3.5, z1 = z0 + 5, z2 = z1 + 13 * F, [a, b, c, d, e] = p, r = hex('#d5cbba'); for (const k of kenarlar(p)) { bol(Y, k, z0, z1, [[k.l, 'lobi', aks(k), 1]], t); bol(Y, k, z1, z2, [[k.l, 'cerceve', aks(k, 1.65), 13]], t, 5); }
  Y.silme(p, z1 - .3, z1 + .15, .2, BEYAZ, t); Y.teras(p, z2, .9, r, t); const q = [ort(d, e, .42), e, a, b, ort(c, b, .42)]; Y.duzler(otele(q, -2), z2, z2 + 2.1, hex('#aab0b4'), t, { ad: 'komur', h0: 50 }); const s = otele(q, 1.25); Y.kutle(s, z2 + 2.1, z2 + 2.6, BEYAZ, t, { alt: 1 }); Y.kalip(p, dip - 1, z2 + 1); Y.kalip(s, z2 + 2.1, z2 + 2.6);
}
// yeşilimsi cam kule: köşede beyaz düşey şerit, çatıda koyu tabela kutusu (yazısız)
function camKule(Y, p, t) {
  const [dip, z0] = otur(Y, p), F = 3.6, z1 = z0 + 4.6, z2 = z1 + 13 * F, K = kenarlar(p); for (const k of K) { bol(Y, k, z0, z1, [[k.l, 'lobi', aks(k), 1]], t); bol(Y, k, z1, z2, [[k.l, 'teal', aks(k), 13]], t, 5); } Y.silme(p, z1 - .3, z1 + .1, .15, BEYAZ, t); Y.teras(p, z2, 1, hex('#c9d2d2'), t);
  const k = K[3], s = cikma(k, k.l - 2.6, k.l + .3, -.8, .4); Y.kutle(s, z0, z2 + 2.2, BEYAZ, t); Y.kutle(cikma(k, k.l - 13, k.l - 3.4, -2.2, -1.5), z2 + .8, z2 + 4.6, hex('#26375a'), t); Y.kalip(p, dip - 1, z2 + 1);
}
// kiremit kırmızısı duvarlı, her katı beyaz balkon bandıyla sarılı kule
function bantKule(Y, p, z0, n, t, dolu) {
  const q = otele(p, -1.5), F = 3.25, z1 = z0 + n * F, c = hex('#b46d5e'), B = hex('#eeece6'); kenarlar(q).forEach((k, i) => bol(Y, k, z0, z1, [[k.l, 'apt3', aks(k), n, i, 0, c]], t, z0));
  for (let i = 0; i <= n; i++) { const y = z0 + i * F; Y.silme(q, y - .2, y + (i === n ? 1 : .36), i === n ? .7 : [1.5, 1.2, 1.5, .95, 1.35][i % 5], B, t); } Y.yatay(q, z1 + .3, hex('#a9a59b'), t);
  if (dolu) { const k = kenarlar(q)[dolu[0]], s = cikma(k, k.l * dolu[1], k.l * dolu[2], -.3, 1.95); Y.kutle(s, z0 - 1, z1 + 2, hex('#96574b'), t); } const i = otele(q, -4); Y.kutle(i, z1, z1 + 3.4, hex('#8f6a60'), t); Y.kalip(p, z0 - .5, z1 + 1);
}
function kizilKule(Y, p, t) { const [dip, z0] = otur(Y, p), z1 = z0 + 7.6; for (const k of kenarlar(p)) bol(Y, k, z0, z1, [[k.l, 'dark', aks(k, 1.65), 2]], t); for (const y of [z0 + 3.7, z1 - .1]) Y.silme(p, y, y + .5, 1.1, hex('#dcdad4'), t); Y.yatay(p, z1 + .1, hex('#a9a59b'), t); Y.kalip(p, dip - 1, z1); bantKule(Y, p, z1 + .3, 23, t, [3, .5, .86]); }
function kizilBlok(Y, p, t) {            // kıvrık kaide: üç kat camlı bant, boş gri duvar; kuzey kolunun üstünde kule
  const [dip, z0] = otur(Y, p), z1 = z0 + 12, K = kenarlar(p), g = hex('#dddcd7'); for (const k of K) bol(Y, k, z0, z1, [[k.l, 'band', aks(k), 3]], t); for (const y of [4, 8, 12]) Y.silme(p, z0 + y - .3, z0 + y + .25, y > 11 ? 1.5 : .8, g, t); Y.yatay(p, z1 + .2, hex('#a9a59b'), t); Y.kutle(cikma(K[0], .4, 9, -.3, 1.6), z0 + 3.4, z1 + .9, hex('#cfcfca'), t, { alt: 1 }); Y.kalip(p, dip - 1, z1 + .3);
  const q = [p[0], p[1], p[2], p[7]], i = otele(q, -3); for (const k of kenarlar(i)) bol(Y, k, z1, z1 + 3.4, [[k.l, 'dark', aks(k, 1.65), 1]], t); bantKule(Y, q, z1 + 3.4, 18, t);
}
// kömür rengi kule: ön yüzünde iki geniş mavi cam şerit
function komurKule(Y, p, t) {
  const [dip, z0] = otur(Y, p), z2 = z0 + 22 * 3.35, z3 = z2 + 3, K = kenarlar(p), ko = w => [w, 'komur', w / 3.3, 22]; bol(Y, K[1], z0, z2, [ko(1.8), [8.2, 'mavi', 3, 22], ko(1.7), [8.2, 'mavi', 3, 22], ko(1.8)], t); for (const i of [0, 2]) bol(Y, K[i], z0, z2, [ko(8), [9.9, 'dark', 6, 22], ko(11), [6.6, 'dark', 4, 22], ko(4)], t); bol(Y, K[3], z0, z2, [ko(6), [9.9, 'dark', 6, 22], ko(6)], t);
  for (const k of K) bol(Y, k, z2, z3, [[k.l, 'komur', k.l / 3.3, 1]], t, 70); Y.silme(p, z3, z3 + .5, .2, hex('#c7ccd2'), t, { ad: 'komur' }); Y.yatay(p, z3 + .2, hex('#8a8d8e'), t); const i = otele(p, -4); Y.duzler(i, z3, z3 + 3.6, AK, t, { ad: 'mavi', h0: 70 }); Y.yatay(i, z3 + 3.6, hex('#55595e'), t); Y.kalip(p, dip - 1, z3 + .5); Y.kalip(i, z3, z3 + 3.6);
}

// ---- üniversite kampüsü: caddedeki alçak krem kanat ve sütunlu geçit, yeşil camlı kule, arkadaki koyu bantlı blok
function kampus(Y, p, t, P) {
  const S = [KO, [113.6, 377.1], [122.1, 402.6], [118.3, 403.8], [127.1, 430.1], [115.2, 434], [117.2, 439.8], [101, 444.9], [98.7, 437.7], [89, 440.7], [80.8, 413.9], [78.3, 414.6]], [dip, mx] = otur(Y, S, KREM), top = mx + 7.4, K = kenarlar(S), dz = (w, n = 2) => [w, 'krem', .96, n, 1.02], pe = (w, n = 1) => [w, 'krem', 2 * n - 1, 1];
  bol(Y, K[0], mx, mx + 3.7, [dz(1, 1)], t); bol(Y, K[0], mx + 3.7, top, [dz(8, 1), [1.9, 'krem', 1, 1], dz(.7, 1), [1.9, 'krem', 1, 1], dz(2.4, 1), [1.9, 'krem', 1, 1], dz(.7, 1), [1.9, 'krem', 1, 1], dz(5, 1), pe(9, 2), dz(6, 1)], t, 3.7);
  K.slice(1, 11).forEach(k => k.l > 7 ? bol(Y, k, mx, top, [dz(1), [k.l - 2, 'krem', 2 * Math.max(1, Math.round((k.l - 2) / 6.6)), 2], dz(1)], t) : bol(Y, k, mx, top, [dz(1)], t)); { const k = K[11], g = Y.H.h(...k.a); bol(Y, k, mx, top, [dz(1)], t); bol(Y, { ...parca(k, 1.5, k.l - 1), a: on(k, 1.5, .05), b: on(k, k.l - 1, .05) }, g, g + 5, [[k.l - 2.5, 'lobi', aks(k), 1]], t); }
  Y.silme(S, top - .75, top - .15, .38, KREM, t); Y.teras(S, top - .15, .7, KREM, t, { ha: '#d9cdb2' }); Y.kalip(S, dip - 1, top + .5);
  // kule
  { const T = [KN(14, 8), KN(39, 8), KN(39, 32), KN(14, 32)], z0 = top - 1, n = 16, F = 3.7, z1 = z0 + n * F; for (const k of kenarlar(T)) { const dd = w => [w, 'krem', .96, n, 1.02]; bol(Y, k, z0, z1, [dd(1.5), [2.9, 'alt', 1, n], [3.1, 'alt', 1, n, 1], dd(.9), [8.2, 'yesil', 3, n], dd(.9), [3.1, 'alt', 1, n, 1], [2.9, 'alt', 1, n], dd(1.5)], t, 8); const m = k.l / 25; for (const u of [8.05, 11.15, 13.85, 16.95]) Y.kutle(cikma(k, (u - .24) * m, (u + .24) * m, -.1, .42), z0, z1, KREM, t); }
    Y.silme(T, z0 + 4 * F - .3, z0 + 4 * F + .3, .5, KREM, t); Y.silme(T, z1 - .4, z1 + .3, .6, KREM, t); Y.silme(T, z1 + .3, z1 + .9, 1.1, KREM, t); Y.teras(T, z1 + .8, .8, KREM, t); const i = otele(T, -1.6), z2 = z1 + 4.6; for (const k of kenarlar(i)) bol(Y, k, z1 + .8, z2, [[1, 'krem', .96, 1, 1.02], [k.l - 2, 'alt', 2 * Math.round((k.l - 2) / 6.6) - 1, 1, 1], [1, 'krem', .96, 1, 1.02]], t, 60); Y.silme(i, z2, z2 + .55, .8, KREM, t); Y.yatay(i, z2 + .5, hex('#a9a59b'), t);
    const c = otele(i, -3.2); Y.duzler(c, z2 + .5, z2 + 5.2, hex('#8a9098'), t, { ad: 'komur', h0: 60 }); Y.yatay(c, z2 + 5.2, hex('#55595e'), t); for (const k of kenarlar(c)) P.as('kule', k, k.l / 2, z2 + 2.4, k.l * .94, k.l * .94 * .156); Y.kalip(T, z0, z2 + .5); Y.kalip(c, z2, z2 + 5.2); }
  // arka blok
  { const a = [[77.9, 452.2], [100.8, 445], [111.2, 480.7], [87.7, 488.2]], b = [[100.8, 445], [117.2, 439.8], [127.6, 475.5], [111.2, 480.7]], g = hex('#dfd2b8'); for (const [q, n] of [[a, 5], [b, 4]]) { const [d, z0] = otur(Y, q), z1 = z0 + n * 3.6, G = kenarlar(q); G.forEach((k, i) => i ? bol(Y, k, z0, z1, [[k.l, 'gri', aks(k), n]], t) : bol(Y, k, z0, z1, n > 4 ? [[9.6, 'gri', 3, n], [1, 'komur', .3, n], [3.2, 'yesil', 1, n], [1, 'komur', .3, n], [9.6, 'gri', 3, n]] : [[k.l, 'teal', aks(k), n]], t)); Y.teras(q, z1, 1.3, g, t); Y.silme(q, z1 - .1, z1 + .12, .1, g, t); if (n < 5) for (let i = 1; i < n; i++) Y.silme(q, z0 + i * 3.6 - .8, z0 + i * 3.6 + .5, .12, g, t); Y.kalip(q, d - 1, z1 + 1.3); } }
}
// budanmış çit: köşeleri yuvarlatılmış kutu
function cit(Y, L, w, h, c, t) { for (let i = 1; i < L.length; i++) { const k = kenarlar([L[i - 1], L[i]])[0], q = cikma(k, -.2, k.l + .2, -w / 2, w / 2), [d, m] = Y.yer(q), r = hex(c); Y.duzler(q, d - .2, m + h - .25, r, t, { ad: 'cit' }); const u = otele(q, -.28), a = q.map(v => [...v, m + h - .25]), b = u.map(v => [...v, m + h]); for (let j = 0; j < 4; j++) { const e = (j + 1) % 4, l = uz(q[j], q[e]); Y.egik([a[j], a[e], b[e], b[j]], [[0, 0], [l, 0], [l, .4], [0, .4]], r, t, { ad: 'cit' }); } Y.yatay(u, m + h, r, t, { ad: 'cit' }); Y.kalip(q, d, m + h); } }
// yön levhası direği: (x, y), th levhaların baktığı yön
function yonDirek(Y, x, y, th, L, P, G, alt = 2.95) {
  const z = Y.H.h(x, y) + .1, boy = alt + L.reduce((a, l) => a + l[2] + .07, 0) + .1, d = new THREE.CylinderGeometry(.075, .085, boy, 12); d.translate(x, z + boy / 2, -y); G.push(renkli(d, '#b6bcbe')); { const e = new THREE.CylinderGeometry(.17, .17, .05, 12); e.translate(x, z + .03, -y); G.push(renkli(e, '#9ea4a6')); }
  let h = z + boy - .1; for (const [ad, w, b] of L) { h -= b; const k = kenarlar(taban(x, y, th + Math.PI / 2, w, .06))[0], K = kenarlar(taban(x + Math.cos(th) * .1, y + Math.sin(th) * .1, th + Math.PI / 2, w, .05)); const y0 = K.find(q => q.n[0] * Math.cos(th) - q.n[2] * Math.sin(th) > .9) || k; P.as(ad, y0, y0.l / 2, h, w, b, .012); const g = kutuG(.05, b, w, .1, h + b / 2, 0, '#8b9294'); g.rotateY(th); g.translate(x, 0, -y); G.push(g); h -= .07; }
  return z;
}
// direğe takılan küçük levha
function kucuk(Y, x, y, th, ad, w, b, h, P, G) { const z = Y.H.h(x, y) + .1, K = kenarlar(taban(x + Math.cos(th) * .11, y + Math.sin(th) * .11, th + Math.PI / 2, w, .03)), k = K.find(q => q.n[0] * Math.cos(th) - q.n[2] * Math.sin(th) > .9); P.as(ad, k, k.l / 2, z + h, w, b, .01); if (G) { const g = kutuG(.03, b * .96, w * .94, .11, z + h + b / 2, 0, '#8b9294'); if (ad !== 'donme') { g.rotateY(th); g.translate(x, 0, -y); G.push(g); } } }

// AVM: dört katlı geniş gövde, köşede camlı giriş kulesi, çatıda ışıklık
function avm(Y, p, t, P) {
  const [dip, z0] = otur(Y, p), z1 = z0 + 20, K = kenarlar(p), g = hex('#d9dcdc'); for (const k of K) if (k.l > 4) bol(Y, k, z0, z1, [[k.l, 'avm', aks(k), 4]], t); else Y.duz(k, z0, z1, g, t); Y.silme(p, z1 - .2, z1 + 1.3, .35, hex('#c3c8ca'), t); Y.yatay(p, z1 + .3, hex('#b5b3ac'), t); Y.kalip(p, dip - 1, z1 + 1.3);
  const son = K[K.length - 1]; { const q = cikma(K[0], -2.5, 34, -26, 2.5), G = kenarlar(q), h = z1 + 7; for (const k of G) bol(Y, k, z0 - 2, h, [[2, 'avm', .6, 5, 0, 1], [k.l - 4, 'blue', aks(k) - 1, 8], [2, 'avm', .6, 5, 0, 1]], t); Y.silme(q, h - .3, h + 1.2, .3, hex('#b9322b'), t); Y.yatay(q, h + .4, hex('#b5b3ac'), t); Y.kalip(q, z0, h + 1); for (const k of G) if (k.l > 20) P.as('avm', k, k.l / 2, h - 8.5, 23, 7.2, .3); }
  for (const [k, u] of [[K[0], 110], [son, 17]]) { Y.kutle(cikma(k, u - 13, u + 13, 0, .25), z1 - 6.6, z1 + .8, hex('#5b6369'), t); P.as('avm', k, u, z1 - 6.4, 23, 7.2, .4); }
  { const a = K[0], q = i => on(a, 45 + i * 12, -34), h = z1 + .3; for (let i = 0; i < 9; i++) { const [s, e] = [q(i), q(i + 1)], w = 9, n = a.n, o = (v, k) => [v[0] + n[0] * k, v[1] - n[2] * k]; Y.egik([[...o(s, w), h], [...o(e, w), h], [...e, h + 5], [...s, h + 5]], [[0, 0], [12, 0], [12, 10], [0, 10]], AK, t, { ad: 'glass' }); Y.egik([[...o(e, -w), h], [...o(s, -w), h], [...s, h + 5], [...e, h + 5]], [[0, 0], [12, 0], [12, 10], [0, 10]], AK, t, { ad: 'glass' }); } }
}

const KUR = { blok, neo, cerceve, camKule, kizilKule, kizilBlok, komurKule, kampus, avm, ...CADDE, ...DILMENLER, ...ORDU, ...KULELER, ...SAFA, ...TASOCAGI };
export function nirengi(Y) {
  const D = Y.D, H = Y.H, G = [], P = new Pano(D.K.levha > 512 ? 1024 : 512); panolar(P); dilmenlerPano(P, metin); Y.P2 = sokakPano(D.K); Y.G2 = G;      // P2: ikinci levha ve ilan atlası
  D.W.bld.forEach((b, i) => { if (b.s !== 'ozel') return; const p = []; for (let j = 0; j < b.p.length; j += 2) p.push([b.p[j], b.p[j + 1]]); KUR[b.ad]?.(Y, p, 20 + i * 7 % 200, P, G, { no: i, ...b }); });
  const t = 61; universite(Y, t, P, G); cit(Y, [[24.4, 395.8], [23.6, 401], [24.5, 409], [25.9, 421]], 1.7, 2.7, '#3f5a2c', t); cit(Y, [[-22.6, 366.6], [-23.4, 373.4]], 1.9, 1.25, '#8fa04a', t);
  yonDirek(Y, 25.4, 371, 3.98, [['hava', 2.35, .88], ['aksaray', 2.35, .88], ['gunesli', 2.35, .88]], P, G); kucuk(Y, 25.4, 371, 3.98, 'ok', .42, 1.08, 1.25, P, G);
  yonDirek(Y, -43.3, 384.5, -.28, [['mavi', 1.5, 1.7]], P, G, 3); kucuk(Y, -43.3, 384.5, -.28, 'ok', .42, 1.08, .75, P, G); { const [x, y, th] = [3.2, 409.6, -1.0], z = H.h(x, y) + .1, d = new THREE.CylinderGeometry(.032, .032, 2.9, 8); d.translate(x, z + 1.45, -y); G.push(renkli(d, '#b6bcbe')); kucuk(Y, x, y, th, 'donme', .74, .74, 2.2, P); }
  // göbekteki kamera direği
  { const [x, y] = [-12.5, 396.3], z = H.h(x, y) + .1, m = new THREE.CylinderGeometry(.08, .15, 14, 12); m.translate(0, 7, 0); const L = [renkli(m, '#b9bfc1'), kutuG(1.5, .22, 1.5, 0, .11, 0, '#c9c4b8'), kutuG(1.0, .07, .07, .5, 13.1, 0, '#b9bfc1'), kutuG(.95, 1.15, .5, .72, 12.4, 0, '#d3d7d6'), kutuG(.75, .1, .4, .72, 13.02, 0, '#a9afb1'), kutuG(.42, 1.0, .34, .28, 1.55, 0, '#cfd3d2')], k = new THREE.SphereGeometry(.2, 12, 10); k.translate(.72, 11.66, 0); L.push(renkli(k, '#2b3035')); for (const g of L) { g.rotateY(-.6); g.translate(x, z, -y); G.push(g); } }
  // ufuktaki beton santrali: koyu yapı ve iki silo
  { const z = H.h(-190, 455); Y.kutle(taban(-203, 452, 2.75, 20, 13), z - 2, z + 23, hex('#5d6a63'), t, { ad: 'dark' }); for (const [x, y] of [[-182, 461], [-179, 468.5]]) { const c = new THREE.CylinderGeometry(3, 3, 24, 18); c.translate(x, z + 12, -y); G.push(renkli(c, '#d6cbb2')); } }
  cadde(Y, G); dilmenler(Y, G, P, { cit, yonDirek, kucuk }); orduEk(Y, G, P); sokak(Y, Y.P2); D.ekle(birlestir(G), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .25 }), { golge: 'ince' }); P.bitir(D); Y.P2.bitir(D, 'vEmissiveMapUv.y > .375 && vEmissiveMapUv.y < .5 && (vEmissiveMapUv.x > .25 || vEmissiveMapUv.y > .4375)', true);
}
