// Videolarda güzergâh boyunca görünen yüksek yapılar: gri sütunlu ikiz bloklu kule, beyaz delikli kuleler, lacivert cam kule, üç parçalı cam bina,
// silindir kule, teraslı iş merkezi, inşaat iskeleti ve kule vinçler. Taban haritadan; kat sayısı haritadan ya da videodaki açılardan, yüzler videodandır.
import * as THREE from '../vendor/three.module.min.js';
import { hex, kenarlar, otele, alan, taban, AK, BEYAZ, uz, ort, cember, bol, aks, otur, on, cikma } from './cephe.js';
import { renkli, kutuG } from './arac.js';
const GRI = hex('#b9bdc0'), KURSUN = hex('#4c535a'), CATI = hex('#a9a59b'), DEMIR = '#5b636b';
// p çevresinde ad katmanıyla n kat; döner: üst kot
export const kat = (Y, p, y0, n, F, ad, t, o = {}) => { const a = o.ak || Y.C.ayar[ad].ak; kenarlar(p).forEach((k, i) => bol(Y, k, y0, y0 + n * F, [[k.l, ad, aks(k, a), n, (o.ku || 0) + i * 2, o.kv || 0, o.c || AK]], t, o.h0 || 0)); return y0 + n * F; };
// düz çatı: parapet, geride makine dairesi; ic: çekme payı
export const tepe = (Y, p, y, t, o = {}) => { const { h = 1.1, c = GRI, ic = 4, m = 3.4, mc = '#8f979c' } = o; Y.teras(p, y, h, c, t); const q = otele(p, -ic); if (m && alan(q) > 40) { Y.duzler(q, y, y + m, hex(mc), t, { ad: 'komur', h0: 40 }); Y.yatay(q, y + m, CATI, t); Y.kalip(q, y, y + m); } };
// dörtgenin içinde oranla parça: u birinci kenar boyunca, v ona dik
export const dilim = (p, u0, u1, v0, v1) => { const N = (u, v) => ort(ort(p[0], p[1], u), ort(p[3], p[2], u), v); return [N(u0, v0), N(u1, v0), N(u1, v1), N(u0, v1)]; };
export const kose4 = p => { const s = p.slice(); while (s.length > 4) { let e = 0, en = 1e9; s.forEach((q, i) => { const a = s[(i + s.length - 1) % s.length], b = s[(i + 1) % s.length], A = Math.abs((a[0] - q[0]) * (b[1] - q[1]) - (b[0] - q[0]) * (a[1] - q[1])); if (A < en) { en = A; e = i; } }); s.splice(e, 1); } return s; };

// gri panel sütunlu kule: önünde taş kaplı alçak kütle, caddeye bakan ahşap kemerli giriş, doğu ucunda koyu lamelli köşe
function balans(Y, p, t) {
  const [dip, z0] = otur(Y, p), zk = z0 + 8.6; kat(Y, p, z0, 2, 4.3, 'dark', t, { c: hex('#d8d4cc') }); Y.silme(p, zk - .2, zk + .8, 1.5, hex('#6f6c67'), t, { ad: 'komur' }); Y.yatay(p, zk + .5, CATI, t); Y.kalip(p, dip - 1, zk + .8);
  const D = kenarlar(p).reduce((a, k) => k.n[0] > .8 && k.l > (a?.l || 0) ? k : a, null), g = cikma(D, D.l * .3, D.l * .3 + 15, -.5, 5.4), a = hex('#8a6548'); Y.kutle(g, z0 + 6.4, zk + 1.6, a, t, { ad: 'ahsap', alt: 1 }); for (const [u0, u1] of [[0, 3.2], [11.8, 15]]) Y.duzler(cikma(D, D.l * .3 + u0, D.l * .3 + u1, -.3, 5), z0 - 1, z0 + 6.4, AK, t, { ad: 'ahsap' }); Y.duzler(cikma(D, D.l * .3 + 3.2, D.l * .3 + 11.8, -.3, .5), z0 - 1, z0 + 6.4, hex('#2b2723'), t); Y.kalip(g, z0, zk + 1.6);
  const q = dilim(kose4(p), 0, 1, 0, 1).slice(), X = q.map(v => v[0]), Z = q.map(v => v[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Z), y1 = Math.max(...Z), T = [[x0 + 24, y0 + 7], [x1 - 9, y0 + 7], [x1 - 9, y1 - 9], [x0 + 24, y1 - 9]], n = 20, F = 3.45, z1 = zk + n * F, K = kenarlar(T);
  bol(Y, K[0], zk, z1, [[K[0].l - 13, 'dik', aks(K[0], 1.65) - 8, n], [13, 'lamel', 24, n]], t, 9); bol(Y, K[1], zk, z1, [[K[1].l, 'lamel', aks(K[1], .55), n]], t, 9); bol(Y, K[2], zk, z1, [[13, 'lamel', 24, n], [K[2].l - 13, 'dik', aks(K[2], 1.65) - 8, n]], t, 9); bol(Y, K[3], zk, z1, [[K[3].l, 'dik', aks(K[3], 1.65), n, 1]], t, 9);
  for (let i = 5; i < n; i += 5) Y.silme(T, zk + i * F - .12, zk + i * F + .22, .16, hex('#7d8388'), t); tepe(Y, T, z1, t, { h: 1.6, c: KURSUN, ic: 5 }); Y.kalip(T, zk, z1 + 1.6);
}
// kömür rengi lamelli iş merkezi: altta camlı giriş katı, köşede açık renkli pencere bölümü
function lamelli(Y, p, t) {
  const [dip, z0] = otur(Y, p), z1 = z0 + 4.8, n = 11, F = 3.4, z2 = z1 + n * F; kat(Y, p, z0, 1, 4.8, 'lobi', t); Y.silme(p, z1 - .3, z1 + .3, .5, KURSUN, t, { ad: 'komur' }); kenarlar(p).forEach((k, i) => { const w = Math.min(14, k.l * .3); bol(Y, k, z1, z2, i % 2 ? [[k.l - w, 'lamel', aks(k, .55), n], [w, 'dark', Math.round(w / 1.65), n]] : [[k.l, 'lamel', aks(k, .55), n]], t, 5); }); Y.silme(p, z2 - .1, z2 + 1.2, .25, hex('#2f343a'), t, { ad: 'komur' }); tepe(Y, otele(p, -.4), z2, t, { h: 1.2, c: KURSUN, ic: 6 }); Y.kalip(p, dip - 1, z2 + 1.2);
}
// beyaz delikli kule
const DELIK = { 5: '#e2e8e6', 4: '#dfe5e4', 16: '#fbf9f4', 19: '#f4eadd', 20: '#f0e7dc', 50: '#f6f4ee' };
const delikGovde = (Y, q, y0, n, c, t) => { const z = kat(Y, q, y0, n, 3.1, 'delik', t, { c, h0: 5, ku: t % 5 }); tepe(Y, q, z, t, { h: 1.3, c, ic: 3.6, mc: '#c9c8c3' }); Y.kalip(q, y0, z + 1.3); };
function delikli(Y, p, t, P, G, b) { const [dip, z0] = otur(Y, p), z1 = z0 + 5, c = hex(DELIK[b.no] || '#f2efe8'); kat(Y, p, z0, 1, 5, 'lobi', t); Y.silme(p, z1 - .3, z1 + .1, .2, c, t); Y.kalip(p, dip - 1, z1); delikGovde(Y, p, z1, b.f - 1, c, t); }
function delikIkiz(Y, p, t) {            // geniş kaide üstünde iki kule
  const [dip, z0] = otur(Y, p), z1 = z0 + 9.4, c = hex(DELIK[16]), q = kose4(p); kat(Y, p, z0, 2, 4.7, 'white', t); Y.teras(p, z1, 1, c, t); Y.kalip(p, dip - 1, z1 + 1); for (const [u0, u1, v0, v1, n] of [[.04, .4, .14, .82, 38], [.62, .97, .2, .86, 34]]) delikGovde(Y, dilim(q, u0, u1, v0, v1), z1, n, c, t);
}
// mavi giydirme cepheli, öbür yüzleri çelik panjurlu alçak iş merkezi
function panjurlu(Y, p, t) {
  const [dip, z0] = otur(Y, p), n = 5, F = 3.9, z1 = z0 + n * F; for (const k of kenarlar(p)) if (k.l < 2.5) Y.duz(k, z0, z1, hex('#5b6f86'), t, { ad: 'komur' }); else bol(Y, k, z0, z1, k.n[0] > .6 ? [[k.l, 'blue', aks(k, 1.65) * .5, n]] : [[k.l, 'panjur', aks(k), n]], t); Y.silme(p, z1 - .1, z1 + .7, 1.1, hex('#4a5560'), t, { ad: 'komur' }); Y.yatay(p, z1 + .4, CATI, t); const i = otele(p, -7); Y.kutle(i, z1, z1 + 2.8, hex('#8b949b'), t, { ad: 'komur' }); Y.kalip(p, dip - 1, z1 + .7);
}
// yan yana üç cam kütle: ortadaki en yüksek ve öne çıkık, birleşimlerde açık renkli düşey çizgiler
function ucCam(Y, p, t) {
  const [dip, z0] = otur(Y, p), k = kenarlar(p).reduce((a, k) => k.n[0] > .8 ? k : a, null), D = uz(p[0], p[1]), c = hex('#cfe0d6'), S = [[0, .26, 8, 0], [.26, .72, 11, 1.4], [.72, 1, 9, .5]], F = 3.5; Y.kalip(p, dip - 1, z0 + 8 * F);
  for (const [a, b, n, e] of S) { const q = cikma(k, k.l * a, k.l * b, -D, e), z1 = z0 + 4.4 + (n - 1) * F; kat(Y, q, z0, 1, 4.4, 'lobi', t); kat(Y, q, z0 + 4.4, n - 1, F, 'teal', t, { c, h0: 4.4 }); Y.silme(q, z1 - .2, z1 + .9, .12, BEYAZ, t); Y.yatay(q, z1 + .3, CATI, t); Y.kalip(q, z0, z1 + .9); for (const u of [k.l * a + .1, k.l * b - .1]) Y.kutle(cikma(k, u - .16, u + .16, e - .1, e + .5), z0, z1 + 1.2, BEYAZ, t); if (n > 10) for (const v of [.33, .67]) { const u = k.l * (a + (b - a) * v); Y.kutle(cikma(k, u - .09, u + .09, e, e + .28), z0 + 4.4, z1 + .9, BEYAZ, t); } }
}
// düşey çubuklu silindir kule, tepesi yuvarlatılmış
function silindir(Y, p, t, P, G, b) {
  let x = 0, y = 0; for (const q of p) { x += q[0] / p.length; y += q[1] / p.length; } const R = 21, C = r => cember(x, y, r, 30), [dip, z0] = Y.yer(p), n = b.f, z1 = z0 + 12 + (n - 4) * 3.15, c = hex('#a3a19e'); kat(Y, C(R - 1), dip - 1, 4, (z0 + 13 - dip) / 4, 'glass', t); kat(Y, C(R), z0 + 12, n - 4, 3.15, 'cubuk', t, { c, h0: 12 }); for (const h of [z0 + 12, z1]) Y.silme(C(R), h - .3, h + .5, .7, c, t); Y.kalip(C(R), dip - 1, z1); { const s = kenarlar(C(R + .12)); for (const i of [21, 22, 23]) Y.hucre(s[i], z0 + 12.5, z1 - .3, 'lacivert', 1, n - 4, hex('#9fb0c8'), t); }
  const K = [[R, 0], [R - .5, 2.4], [R - 2, 4.8], [R - 5, 7], [R - 10, 8.6]]; for (let i = 1; i < K.length; i++) { const a = C(K[i - 1][0]), d = C(K[i][0]), h0 = z1 + K[i - 1][1], h1 = z1 + K[i][1]; for (let j = 0; j < 30; j++) { const e = (j + 1) % 30, l = uz(a[j], a[e]); Y.egik([[...a[j], h0], [...a[e], h0], [...d[e], h1], [...d[j], h1]], [[0, 0], [l, 0], [l, 2.5], [0, 2.5]], c, t); } } Y.yatay(C(R - 10), z1 + 8.6, c, t, { ad: 'duz' });
}
// siyah camlı iki katlı kaide, beyaz panelli orta bölüm, üstte geri çekilen açık mavi cam kule
function acikKule(Y, p, t) {
  const [dip, z0] = otur(Y, p), z1 = z0 + 8.4, z2 = z1 + 9 * 3.5, q = otele(p, -2.4); kat(Y, p, z0, 2, 4.2, 'lamel', t); Y.silme(p, z1 - .4, z1 + .5, 1.2, hex('#24282c'), t, { ad: 'komur' }); Y.yatay(p, z1 + .4, CATI, t); kat(Y, q, z1, 9, 3.5, 'grid', t, { h0: 9 }); Y.silme(q, z2 - .2, z2 + .5, .3, BEYAZ, t); Y.yatay(q, z2 + .3, CATI, t); Y.kalip(p, dip - 1, z1 + .5); Y.kalip(q, z1, z2);
  const u = otele(q, -1.6), z3 = kat(Y, u, z2, 14, 3.5, 'acik', t, { h0: 40 }); Y.silme(u, z3 - .1, z3 + 1.4, .15, hex('#dfe9ee'), t, { ad: 'komur' }); tepe(Y, otele(u, -.3), z3, t, { ic: 5 }); Y.kalip(u, z2, z3 + 1.4);
}
// siyah cam girişli, beyaz düşey şeritli iş merkezi
function siyahOfis(Y, p, t) { const [dip, z0] = otur(Y, p), z1 = z0 + 8, z2 = z1 + 8 * 3.5; kat(Y, otele(p, -1.6), z0, 2, 4, 'lamel', t); Y.silme(p, z1 - .7, z1, .1, hex('#1f2327'), t, { ad: 'komur' }); Y.yatay(p, z1 - .7, hex('#2b2f33'), t, { ad: 'duz', alt: 1 }); for (const k of kenarlar(p)) for (const u of [.6, k.l / 2, k.l - .6]) Y.kutle(cikma(k, u - .35, u + .35, -.9, -.2), z0 - 1, z1, hex('#3b3f44'), t); kat(Y, p, z1, 8, 3.5, 'tower', t, { h0: 8, c: hex('#ffffff') }); tepe(Y, p, z2, t, { c: BEYAZ }); Y.kalip(p, dip - 1, z2 + 1); }
// yarısı lacivert cam, yarısı beyaz panelli çift kütle
function ikili(Y, p, t) {
  const [dip, z0] = otur(Y, p), q = kose4(p), K = kenarlar(q), i = K.findIndex(k => k.n[0] > .8), s = q.slice(i).concat(q.slice(0, i)), A = dilim(s, 0, .52, 0, 1), B = dilim(s, .52, 1, .06, 1); { const z = kat(Y, A, z0, 10, 3.6, 'lacivert', t, { c: hex('#8fa0b2') }); Y.silme(A, z - .1, z + 1.2, .15, KURSUN, t, { ad: 'komur' }); Y.yatay(A, z + .6, CATI, t); Y.kalip(A, dip - 1, z + 1.2); } { const z1 = kat(Y, B, z0, 1, 4, 'lobi', t), z = kat(Y, B, z1, 7, 3.5, 'tower', t, { h0: 4, c: AK }); tepe(Y, B, z, t, { c: BEYAZ }); Y.kalip(B, dip - 1, z + 1); }
}
// açık gri kule, yüzlerinin ortasında lacivert cam şerit
function seritKule(Y, p, t, P, G, b) {
  const [dip, z0] = otur(Y, p), n = b.f, F = 3.3, z1 = z0 + n * F, c = hex('#eef0f2'); for (const k of kenarlar(p)) { const w = Math.min(8.5, k.l * .32), r = (k.l - w) / 2; bol(Y, k, z0, z1, [[r, 'kucuk', aks({ l: r }), n, 0, 0, c], [w, 'lacivert', w / 3.3, n], [r, 'kucuk', aks({ l: r }), n, 0, 0, c]], t); for (const u of [r, k.l - r]) Y.kutle(cikma(k, u - .25, u + .25, -.1, .35), z0, z1 + 1.4, c, t); } tepe(Y, p, z1, t, { h: 1.6, c, ic: 4.5 }); Y.kalip(p, dip - 1, z1 + 1.6);
}
// iki yarısı farklı ince kule: biri açık renkli ve bantlı, öbürü koyu cam
function ikizKule(Y, p, t, P, G, b) {
  const [dip, z0] = otur(Y, p), A = dilim(p, 0, .5, 0, 1), B = dilim(p, .5, 1, .05, .95), F = 3.3, n = b.f, z1 = z0 + 5; kat(Y, p, z0, 1, 5, 'lobi', t); Y.silme(p, z1 - .3, z1 + .2, .3, BEYAZ, t); { const z = kat(Y, A, z1, n - 2, F, 'band', t, { h0: 5 }); tepe(Y, A, z, t, { c: BEYAZ, ic: 3 }); Y.kalip(A, dip - 1, z + 1); } { const z = kat(Y, B, z1, n, F, 'lacivert', t, { h0: 5, c: hex('#7f8b98') }); Y.silme(B, z - .1, z + 1.6, .1, KURSUN, t, { ad: 'komur' }); Y.yatay(B, z + .8, CATI, t); Y.kalip(B, dip - 1, z + 1.6); }
}
// kavşağa bakan köşesi kıvrık mavi ayna cam; yüzün ortasında çift pencereli beyaz düşey kütle
function kavisli(Y, p, t, P, G, b) {
  const [dip, z0] = otur(Y, p), n = b.f, F = 3.5, z1 = z0 + n * F, R = 13, [q0, q1, q3] = [p[0], p[1], p[3]], a = ort(q0, q3, R / uz(q0, q3)), d = ort(q0, q1, R / uz(q0, q1)), Q = []; for (let i = 0; i <= 8; i++) { const v = i / 8, m = ort(a, q0, v), h = ort(q0, d, v); Q.push(ort(m, h, v)); } Q.push(...p.slice(1)); kat(Y, Q, z0, n, F, 'blue', t, { ak: 3.3, c: hex('#d6e4ff') }); Y.silme(Q, z1 - .1, z1 + 1, .15, hex('#dfe6ea'), t, { ad: 'komur' }); Y.yatay(Q, z1 + .5, CATI, t); Y.kalip(Q, dip - 1, z1 + 1);
  for (const k of kenarlar(p).filter(k => k.l > 30).slice(0, 2)) { const m = k.l * .58, s = cikma(k, m - 4, m + 4, -1, 1.1), e = kenarlar(s); bol(Y, e[0], z0, z1 + 2.4, [[1.1, 'duz', .5, 14, 0, 0, BEYAZ], [5.8, 'kucuk', 2, n, 0, 0, BEYAZ], [1.1, 'duz', .5, 14, 0, 0, BEYAZ]], t); for (const f of [e[1], e[3]]) Y.duz(f, z0, z1 + 2.4, BEYAZ, t); Y.duz(e[2], z1, z1 + 2.4, BEYAZ, t); Y.yatay(s, z1 + 2.4, BEYAZ, t, { ad: 'duz' }); }
}
// teraslı iş merkezi: altta beyaz bantlı beş kat, üstte iki kademe geri çekilen lacivert cam
function terasli(Y, p, t) {
  const [dip, z0] = otur(Y, p), z1 = kat(Y, p, z0, 5, 3.5, 'band', t), q = otele(p, -3.6), r = otele(p, -8); Y.teras(p, z1, 1.1, BEYAZ, t); Y.kalip(p, dip - 1, z1 + 1); const z2 = kat(Y, q, z1, 3, 3.5, 'lacivert', t, { h0: 18 }); Y.teras(q, z2, 1, hex('#dfe5e9'), t); Y.kalip(q, z1, z2 + 1); const z3 = kat(Y, r, z2, 2, 3.5, 'lacivert', t, { h0: 28 }); Y.silme(r, z3 - .2, z3 + .5, .9, BEYAZ, t); Y.yatay(r, z3 + .4, CATI, t); Y.kalip(r, z2, z3 + .5);
}
// kiremit kırmızısı, her katı çıkma teraslı uzun yapı
function terasKizil(Y, p, t) {
  const [dip, z0] = otur(Y, p), n = 4, F = 3.4, c = hex('#a65f4b'), z1 = z0 + n * F; kat(Y, p, z0, n, F, 'kucuk', t, { c }); for (let i = 1; i <= n; i++) { const y = z0 + i * F; Y.silme(p, y - .22, y + (i === n ? .9 : .05), i === n ? .3 : 1.5, i === n ? c : hex('#d8cfc4'), t); if (i < n) for (const k of kenarlar(otele(p, 1.45))) if (k.l > 5) Y.hucre(k, y + .05, y + 1.05, 'balk', aks(k), .32, AK, t, { kv: 1.02 }); } Y.yatay(p, z1 + .5, CATI, t); Y.kalip(p, dip - 1, z1 + .9);
}
// küçük kare pencereli yüksek blok; kısa kenarlarında balkon boşluğu
const DUZ = { 521: '#dccfca', 763: '#c9ced2', 494: '#c6cbd0', 516: '#d3d6d8', 520: '#e3e4e2', 163: '#f7f6f2', 522: '#e8e4da', 'ek1': '#f4f4f1' };
function kucukBlok(Y, p, t, P, G, b) {
  const [dip, z0] = otur(Y, p), n = b.f - 1, z1 = z0 + 4.2, z2 = z1 + n * 3.1, c = hex(DUZ[b.no] || '#e6e4df'), q = n > 14 ? kose4(p) : p; kat(Y, p, z0, 1, 4.2, 'lobi', t); Y.silme(p, z1 - .3, z1 + .1, .2, c, t); if (n > 14) { Y.kalip(p, dip - 1, z1); Y.yatay(p, z1, CATI, t); }
  kenarlar(q).forEach(k => { if (n > 14 && k.l > 16) { const m = Math.max(1, Math.round(k.l / 3.3)), o = Math.max(1, m >> 2), w = k.l / m; bol(Y, k, z1, z2, [[o * w, 'kucuk', o, n, 0, 0, c], [w, 'komur', 1, n], [(m - 2 * o - 2) * w, 'kucuk', m - 2 * o - 2, n, 1, 0, c], [w, 'komur', 1, n], [o * w, 'kucuk', o, n, 0, 0, c]], t, 4); } else bol(Y, k, z1, z2, [[k.l, 'kucuk', aks(k), n, 0, 0, c]], t, 4); }); tepe(Y, q, z2, t, { h: n > 14 ? 1.6 : 1, c, ic: 4, mc: n > 14 ? '#b9b4ae' : '#8f979c' }); Y.kalip(q, dip - 1, z2 + 1);
}
// yarım kalmış betonarme: döşemeler, kolonlar, perde çekirdek, en üstte filizler
function iskelet(Y, p, t, P, G, b) {
  const [dip, z0] = otur(Y, p), n = b.f, F = 3.4, B = hex('#aaa59b'), K = hex('#98938a'), q = otele(p, -1.4), i = otele(p, -9); Y.kutle(i, z0 - .5, z0 + n * F + 3, hex('#8f8a80'), t); for (let j = 1; j <= n; j++) { const y = z0 + j * F; Y.kutle(p, y - .3, y, B, t, { alt: 1 }); Y.kalip(p, y - .3, y); }
  for (const k of kenarlar(q)) { const m = Math.max(1, Math.round(k.l / 6)); for (let j = 0; j < m; j++) { const c = on(k, k.l * j / m, 0); Y.duzler(taban(c[0], c[1], Math.atan2(k.dy, k.dx), .6, .6), dip - 1, z0 + n * F + (j % 2 ? 1.1 : .2), K, t); } } Y.kalip(i, dip, z0 + n * F + 3);
}
// köşe lokantası: kahverengi çerçeveli koyu cam, kırmızı çatı bandı
function lokanta(Y, p, t) { const [dip, z0] = otur(Y, p), z1 = kat(Y, p, z0, 4, 3.5, 'dark', t, { c: hex('#e9c8ae') }); for (let i = 1; i < 4; i++) Y.silme(p, z0 + i * 3.5 - .2, z0 + i * 3.5 + .25, .35, hex('#6b4a3a'), t); Y.silme(p, z1 - .1, z1 + 1.1, .5, hex('#a5382c'), t); Y.yatay(p, z1 + .7, CATI, t); const q = otele(p, -4.5); Y.kutle(q, z1, z1 + 3, hex('#8d3f35'), t); Y.kalip(p, dip - 1, z1 + 1.1); }

export const CADDE = { balans, lamelli, delikli, delikIkiz, panjurlu, ucCam, silindir, acikKule, siyahOfis, ikili, seritKule, ikizKule, kavisli, terasli, terasKizil, kucukBlok, iskelet, lokanta };

// kule vinç: kafes gövde, kuyruk ve bom; th bomun yönü
function vinc(G, x, y, z, h, th, bom = 44) {
  const L = [], s = '#d9a021', cub = (a, b, r = .07) => { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), g = new THREE.CylinderGeometry(r, r, v.length(), 4, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize())); g.translate(...ort3(a, b)); L.push(renkli(g, s)); }, ort3 = (a, b) => a.map((v, i) => (v + b[i]) / 2), w = .9;
  for (const [u, v] of [[-w, -w], [w, -w], [w, w], [-w, w]]) cub([u, 0, v], [u, h, v], .1); for (let k = 0, m = Math.round(h / 3.6); k < m; k++) { const a = k * h / m, b = (k + 1) * h / m; cub([-w, a, w], [w, b, w]); cub([w, a, -w], [-w, b, -w]); cub([w, a, w], [w, b, -w]); cub([-w, a, -w], [-w, b, w]); }
  for (const v of [-.7, .7]) { cub([-15, h + 1, v], [bom, h + 1, v], .09); } cub([-1, h + 2.6, 0], [bom, h + 2.3, 0], .09); for (let k = 0; k < bom / 2.4 - 1; k++) { const a = k * 2.4, v = k % 2 ? .7 : -.7; cub([a, h + 1, v], [a + 1.2, h + 2.5, 0], .05); cub([a + 1.2, h + 2.5, 0], [a + 2.4, h + 1, -v], .05); }
  cub([0, h, 0], [0, h + 7.5, 0], .22); cub([0, h + 7.5, 0], [bom * .62, h + 2.5, 0], .05); cub([0, h + 7.5, 0], [-14, h + 1.2, 0], .05); L.push(kutuG(3.4, 2.3, 1.6, -13, h - .2, 0, '#8d8f8e'), kutuG(1.6, 2, 1.4, 1.3, h - .2, 1.1, '#e4e6e4'), kutuG(2.4, 1.2, 2.4, 0, .5, 0, '#a8a398')); cub([bom * .55, h + 1, 0], [bom * .55, h - 13, 0], .03); L.push(kutuG(.5, .8, .4, bom * .55, h - 13.4, 0, DEMIR));
  for (const g of L) { g.rotateY(th); g.translate(x, z, -y); G.push(g); }
}
// haritada bulunmayan, videoda ufku belirleyen yapılar
export function cadde(Y, G) {
  const t = 77, H = Y.H; { const [x, y] = [-440, 1000], q = taban(x, y, .62, 40, 40), z = H.h(-452, 880); kat(Y, q, z - 6, 40, 3.75, 'lacivert', t, { h0: 9 }); Y.silme(q, z + 143, z + 147, .2, hex('#3a5a80'), t, { ad: 'komur' }); Y.yatay(q, z + 146, CATI, t); Y.kalip(q, z, z + 147); }          // Taşocağı Yolu'nun sonunda duran lacivert kule
  { const q = taban(-486, 352, 1.36, 7, 5.5), z = H.h(-486, 352); Y.kutle(q, z - 1, z + 3, hex('#c9c3b6'), t); for (let i = 0; i < 12; i++) Y.kutle(otele(q, i % 2 ? -.5 : 0), z + 3 + i * 1.7, z + 4.7 + i * 1.7, i % 2 ? hex('#d9b9a6') : BEYAZ, t, { alt: 1 }); Y.kalip(q, z, z + 23); }        // panjurlu havalandırma kulesi
  vinc(G, 24, -112, H.h(24, -112), 47, 2.5); vinc(G, -46, -126, H.h(-46, -126), 56, .5, 48);
}
