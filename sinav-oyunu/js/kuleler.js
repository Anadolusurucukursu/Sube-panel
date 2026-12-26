// Üniversite göbeğinin çevresindeki kuleler ve camlı ofis, kullanıcının ekran kaydından (Eylül 2025): yapımı süren iskeleli kule, beyaz balkonlu ve kiremit
// kırmızısı duvarlı çift kule, beyaz ızgara yüzlü ve lacivert şeritli kule, yeşilimsi camlı ofis, kahve boz konut kulesi. Çatı yazıları ve firma adları çizilmez.
import { hex, kenarlar, parca, otele, AK, BEYAZ, uz, ort, bol, aks, otur, cikma } from './cephe.js';
import { kat, tepe } from './cadde.js';
import { yuzey } from './dilmenler.js';
import { kutu } from './ordu.js';
import { rs } from './doku.js';
const CATI = hex('#a9a59b');
export const icerde = p => { const [a, b, c, d] = p, L = uz(a, b), W = uz(b, c), e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], f = [(c[0] - b[0]) / W, (c[1] - b[1]) / W]; return { L, W, N: (u, v) => [a[0] + e[0] * u + f[0] * v, a[1] + e[1] * u + f[1] * v], D: d }; };

// yapımı süren kule (462): kıvrık taban, koyu iskele kafesi; göbeğe bakan ucunda beyaz, en altta sarımtırak dış cephe levhaları. Kenarlar: 0 göbeğe bakan uç
function iskeleKule(Y, p, t) {
  const [dip, z0] = otur(Y, p), K = kenarlar(p), n = 15, F = 3.2, z1 = z0 + 7, z2 = z1 + n * F, r = rs(462), KA = hex('#e4e8ea'), GRI = '#8b8e8c';
  kat(Y, otele(p, -2.2), z0, 2, 3.5, 'dark', t, { c: hex('#7f878c') }); Y.yatay(p, z1 - .5, hex('#8e9090'), t, { ad: 'duz', alt: 1 }); Y.silme(p, z1 - .55, z1 + .2, 1.5, hex('#c9cbc9'), t); for (const k of K) { const m = Math.max(1, Math.round(k.l / 5)); for (let i = 0; i < m; i++) { const u = (i + .5) * k.l / m; kutu(Y, k, u - .32, u + .32, -.8, -.15, z0 - .6, z1 - .5, '#989a97', t); } }
  K.forEach((k, i) => {
    if (!i) return; bol(Y, k, z1, z2, [[k.l, 'kafes', aks(k, 2.4), n, i * 2, 0, KA]], t, 7); for (let f = 1; f <= n; f++) kutu(Y, k, 0, k.l, -.05, .34, z1 + f * F - .14, z1 + f * F + .14, GRI, t);
    // yapıyı boydan boya geçen açık renkli dar düşey şeritler
    if (k.l > 6) for (let u = .8; u < k.l - .5; u += 1.3 + r() * 1.9) { const f0 = r() * 5 | 0, f1 = n - (r() * 3 | 0), w = .09 + r() * .1; kutu(Y, k, u - w, u + w, .3, .46, z1 + f0 * F, z1 + f1 * F, ['#bdbcc2', '#a5a6ac', '#cfcac4', '#8f9197'][r() * 4 | 0], t); }
    // dış iskele: seyrek dikmeler ve köşeleri aşan yatay borular, kalas yürüme yolları
    if (k.l < 6) return; const m = Math.round(k.l / 4.6); for (let j = 0; j <= m; j++) { const u = j * k.l / m; kutu(Y, k, u - .05, u + .05, 1.1, 1.2, z0, z2 + (j % 2 ? 1.9 : .9), '#777d7b', t); } for (let f = 0; f < n; f++) { kutu(Y, k, -.8 - r() * .7, k.l + .7 + r() * .8, 1.08, 1.19, z1 + f * F + 1.02, z1 + f * F + 1.13, f % 5 === 2 ? '#8d5f4b' : '#7b817f', t); if (f % 2) { const u = r() * k.l * .5; kutu(Y, k, u, u + k.l * (.25 + r() * .25), .4, 1.1, z1 + f * F + .16, z1 + f * F + .24, '#77684f', t); } }
  });
  // göbeğe bakan uç: koyu ızgara üstünde dar düşey levhalar, aralarında rastgele boş gözler
  { const k = K[0], m = 20, w = k.l / m; Y.duz(k, z1, z2, hex('#2b2e32'), t, { h0: 7 }); for (let f = 0; f < n; f++) for (let j = 0; j < m; j++) {
    const u = (j + .5) / m, bos = u > .56 && u < .8 ? .5 : .07, c = f < 2 ? ((j >> 1) + f * 3) % 5 === 2 ? '#dcb667' : '#ece4d8' : f > n - 3 && (j * 7 + f) % 5 < 2 ? '#a89a83' : ['#ece8f0', '#e4e0ea', '#f1eef4'][(j + f * 2) % 3], v = r();
    if (v < bos) { if (v < bos * .5) Y.duz(yuzey(k, j * w + .05, (j + 1) * w - .05, .05), z1 + f * F + .3, z1 + f * F + 1.1, hex('#777a7c'), t); continue; } Y.duz(yuzey(k, j * w + .035, (j + 1) * w - .035, .12), z1 + f * F + .16, z1 + (f + 1) * F - .1, hex(c), t, { h0: 9 }); }
    for (const u of [0, k.l * .56, k.l * .8, k.l]) kutu(Y, k, u - .12, u + .12, 0, .2, z1, z2 + .6, '#3a3d42', t); }
  // iskeleye asılı boş beyaz afiş ve yük asansörü
  { const k = K[7]; kutu(Y, k, k.l - 5.6, k.l - 2.7, 1.25, 1.31, z1 + 7.6, z1 + 13.6, '#eef0f2', t); kutu(Y, k, k.l - 3.4, k.l - 1, 1.25, 2.7, z1 + 21, z1 + 23.8, '#b7ac93', t, { golge: 1 }); for (const u of [k.l - 3.3, k.l - 1.1]) kutu(Y, k, u - .07, u + .07, 1.9, 2.05, z0, z2 + 1.6, '#8c8f8a', t); }
  Y.silme(p, z2 - .1, z2 + .5, .3, hex('#7d807e'), t); Y.yatay(p, z2 + .3, CATI, t); const q = cikma(K[2], 3, 14, -11, -4); Y.kutle(q, z2, z2 + 4.2, hex('#8d8f8d'), t); Y.kalip(q, z2, z2 + 4.2); Y.kalip(p, dip - 1, z2 + .5);
}

// çift kule (464): önde beyaz balkon bantlı, köşesi yuvarlak yüksek kule; ardında göbeğe bakan yüzü boydan boya kör kiremit kırmızısı duvar olan alçak kule
function tuglaKule(Y, p, t) {
  const [dip, z0] = otur(Y, p), { N } = icerde(p), z1 = z0 + 7.8, B = hex('#d2ced3'), KIR = hex('#86564c'); kat(Y, otele(p, -1), z0, 2, 3.9, 'lamel', t, { c: hex('#c9ccd0') }); for (const y of [3.2, 5.4, 7.6]) Y.silme(p, z0 + y - .35, z0 + y + .45, y > 7 ? 1.4 : .8, hex('#e2e0de'), t); Y.yatay(p, z1, CATI, t); Y.kalip(p, dip - 1, z1 + .3);
  const bant = (q, y, h, e) => Y.silme(q, y - .2, y + h, e, B, t);
  { const A = [N(2, 16), N(2.7, 13.4), N(5.4, 12), N(15, 12), N(15, 53), N(2, 53)], q = otele(A, -1.5), n = 21, F = 3.2, z2 = z1 + n * F; kenarlar(q).forEach((k, i) => bol(Y, k, z1, z2, [[k.l, 'apt3', Math.max(.5, k.l / 3.3), n, i, 0, hex('#a27d77')]], t, 8)); for (let i = 0; i <= n; i++) bant(q, z1 + i * F, i === n ? .9 : [.9, .75, .95, .4, .85][i % 5], i === n ? 1.9 : [1.55, 1.3, 1.5, 1.0, 1.4][i % 5]);
    Y.yatay(q, z2 + .5, CATI, t); const g = otele(A, -4.2); Y.kutle(g, z2, z2 + 3, hex('#b9b3b1'), t); Y.kalip(A, z1, z2 + 1); }
  { const D = [N(15.5, 3.5), N(32, 3.5), N(32, 45), N(15.5, 45)], K = kenarlar(D), n = 16, F = 3.25, z2 = z1 + n * F, r = rs(464); for (const i of [2, 3]) Y.duz(K[i], z1 - .5, z2 + 1.1, KIR, t); for (const i of [0, 1]) bol(Y, K[i], z1, z2, [[K[i].l, 'apt3', aks(K[i]), n, i, 0, hex('#a0695c')]], t, 8);
    const k = K[0], b = K[1]; for (let i = 0; i <= n; i++) { const y = z1 + i * F, h = i === n ? 1.1 : .85; kutu(Y, k, .5, k.l + 1.5, 0, i % 4 === 3 ? 1.2 : 1.7, y - .2, y + h, '#e9e6e8', t); kutu(Y, b, 0, b.l - .6, 0, 1.5, y - .2, y + h, '#e9e6e8', t); } for (let i = 0; i < 9; i++) { const u = K[3].l - 1.5 - r() * 12, y = z1 + 4 + r() * (n * F - 8); kutu(Y, K[3], u - .3, u + .3, -.02, .03, y, y + .45, '#4a2f2a', t); }
    Y.silme(D, z2 + .8, z2 + 1.15, .06, hex('#6f463e'), t); Y.yatay(D, z2 + .5, CATI, t); const g = otele(D, -4.5); Y.kutle(g, z2, z2 + 3, hex('#9a8f8a'), t); Y.kalip(D, z1, z2 + 1.1); }
}

// beyaz ızgara yüzlü kule (465): doğu ve batı yüzünde dokuz sıra mavi pencere, dar yüzlerinde köşeden köşeye lacivert cam şeritler. Kenarlar: 0 kuzey, 1 batı, 2 güney, 3 doğu
function beyazSerit(Y, p, t) {
  const [dip, z0] = otur(Y, p), n = 15, F = 3.25, z1 = z0 + 5.2, z2 = z1 + n * F, zt = z2 + 4.3, zb = zt - 2.4, C = '#efedea', W = hex(C), r = rs(465), [a, b, c, d] = p, m0 = ort(a, b, .745), m1 = ort(d, c, .745), D = [a, m0, m1, d], B = [m0, b, c, m1]; Y.kalip(p, dip - 1, zb); Y.kalip(D, zb, zt);
  // geniş yüzler: düşey nervürler, iki oluklu parapet, mavi cam
  const genis = (k, ust) => {
    const m = 9, u0 = .9, w = (k.l - 1.8) / m; Y.duz(k, z0 - .5, ust, W, t); Y.hucre(yuzey(k, .9, k.l - .9, .03), z0, z0 + 4.4, 'lobi', aks(k), 1.15, AK, t); for (let j = 0; j <= m; j++) kutu(Y, k, u0 + j * w - .2, u0 + j * w + .2, -.02, .24, z0 - .5, ust - .5, C, t);
    for (let f = 0; f <= n; f++) { const y = z1 + f * F, son = f === n, h = son ? Math.min(2.7, ust - y - 1.1) : 1.62, s = y + (son ? .5 : .98); kutu(Y, k, .7, k.l - .7, 0, .16, s - .13, s, C, t); if (!son) for (const e of [.34, .56]) Y.duz(yuzey(k, .9, k.l - .9, .014), y + e, y + e + .07, hex('#b4b4b4'), t); for (let j = 0; j < m; j++) Y.hucre(yuzey(k, u0 + j * w + .42, u0 + (j + 1) * w - .42, .02), s, s + h, 'lacivert', 1.5, h / 3.4, r() < .07 ? hex('#5c6672') : [hex('#c3cede'), hex('#dfe8f4'), hex('#aebccd')][r() * 3 | 0], t, { ku: j % 2 + .02, kv: .36, h0: f + 6 }); }
    kutu(Y, k, 0, k.l, -.02, .3, ust - .5, ust, C, t);
  }; const [KD, KB] = [kenarlar(D), kenarlar(B)]; genis(KD[3], zt); genis(KB[1], zb);
  for (let j = 0; j < 19; j++) { const k = KD[3], u = 1 + j * (k.l - 2) / 18; kutu(Y, k, u - .07, u + .07, -.5, .42, zt - .2, zt + 1, '#3b4047', t); } kutu(Y, KD[3], .5, KD[3].l - .5, -.3, -.24, zt + .85, zt + .92, '#a7adb1', t);
  // dar yüz: köşe camı, beyaz duvar, geniş lacivert şerit ve üstündeki beyaz kutu, daha alçak beyaz duvar; ters: köşe sağda
  const dar = (k, l, ters) => {
    const G = uz(a, b), U = u => ters ? l - u : u, R = (u0, u1) => ters ? [l - u1, l - u0] : [u0, u1], [s0, s1] = R(0, 2.1), [e0, e1] = R(9, G * .745); Y.duz(k, z0 - .5, zt, W, t); Y.duz(yuzey(k, s0, s1, .05), z0, zt + .3, hex('#2d343d'), t, { ad: 'karo' }); Y.hucre(yuzey(k, s0 + .3, s1 - .3, .08), z0 + 1, zt - .6, 'lacivert', 1, n + 2, hex('#7e8c9c'), t);
    kutu(Y, k, e0, e1, -.05, .5, z0 - .5, zt + 1.3, '#262b33', t); Y.hucre(yuzey(k, e0 + .95, e1 - .95, .54), z0, zt - 3, 'lacivert', 3, n + 2, hex('#6f8092'), t); kutu(Y, k, e0 + 1.35, e1 - 1.35, .4, .72, zt - 3.2, zt + .9, '#ecebec', t); { const u = U(5.4); kutu(Y, k, u - 1.25, u + 1.25, -.02, .06, zt - 7.2, zt - 4.8, '#3a4550', t); Y.hucre(yuzey(k, u - 1.1, u + 1.1, .08), zt - 7.05, zt - 4.95, 'lacivert', 1, .55, hex('#74838f'), t, { kv: .36 }); }
  }; dar(KD[0], KD[0].l, 0); dar(KD[2], KD[2].l, 1); for (const k of [KB[0], KB[2]]) { Y.duz(k, z0 - .5, zb, hex('#e6e3df'), t); kutu(Y, k, 0, k.l, -.02, .2, zb - .4, zb, C, t); } Y.duz(KD[1], zb - .2, zt, W, t);
  Y.yatay(D, zt - .4, CATI, t); Y.yatay(B, zb - .3, CATI, t); const q = otele(D, -4.6); Y.kutle(q, zt - .4, zt + 2.6, hex('#c9c8c6'), t); Y.kalip(q, zt, zt + 2.6);
}
// kulenin batısındaki alçak beyaz blok: düşey sıralar hâlinde ince yarık pencereler
function yarikBlok(Y, p, t, _P, _G, b) { const [dip, z0] = otur(Y, p), n = b.f, F = 3.2, z1 = z0 + n * F + 1.2, c = hex('#e9e7e3'); for (const k of kenarlar(p)) { Y.duz(k, z0 - .5, z1, c, t); const m = Math.max(1, Math.round(k.l / 2.7)); for (let j = 0; j < m; j++) for (let f = 0; f < n; f++) { const u = (j + .5) * k.l / m + (f % 2 ? .22 : -.22), y = z0 + f * F + 1; Y.duz(yuzey(k, u - .22, u + .22, .02), y, y + 1.75, hex('#3b434c'), t); } } Y.silme(p, z1 - .4, z1, .12, BEYAZ, t); Y.yatay(p, z1 - .4, CATI, t); Y.kalip(p, dip - 1, z1); }

// yeşilimsi camlı ofis (468): kuzey yüzünde beyaz çizgili dokuz aks, batı yüzü daha açık ve düz cam, güneybatı köşesinde gri panel kule. Kenarlar: 0 güney, 1 doğu, 2 kuzey, 3 batı
function camOfis(Y, p, t) {
  const [dip, z0] = otur(Y, p), K = kenarlar(p), n = 6, F = 3.65, z1 = z0 + 4.6, z2 = z1 + n * F, r = rs(468), CIZ = '#d6dedd'; Y.kalip(p, dip - 1, z2 + 1); kat(Y, otele(p, -1.6), z0, 1, 4.6, 'lamel', t, { c: hex('#b8c2c6') }); Y.yatay(p, z1, hex('#8f9596'), t, { ad: 'duz', alt: 1 }); for (const k of K) for (let u = .6; u < k.l; u += (k.l - 1.2) / 6) kutu(Y, k, u - .3, u + .3, -.7, -.1, z0 - .6, z1, '#b9bdbc', t);
  for (const i of [1, 2]) { const k = K[i], m = 9, w = k.l / m; for (let f = 0; f < n; f++) for (let j = 0; j < m; j++) Y.hucre(parca(k, j * w, (j + 1) * w), z1 + f * F, z1 + (f + 1) * F, 'acik', 1, 1, [hex('#a89f98'), hex('#978f8a'), hex('#b9b0a6'), hex('#867f7c')][r() * 4 | 0], t, { h0: 5, ku: j, kv: f }); for (let j = 0; j <= m; j++) kutu(Y, k, j * w - .07, j * w + .07, 0, .13, z1, z2 + .8, CIZ, t); for (let f = 0; f <= n; f++) kutu(Y, k, 0, k.l, 0, .16, z1 + f * F - .16, z1 + f * F + .14, CIZ, t); for (let q = 0; q < 14; q++) { const j = r() * m | 0, f = r() * n | 0; kutu(Y, k, (j + .55) * w, (j + .95) * w, .02, .07, z1 + f * F + 1.35, z1 + f * F + 2.7, '#27323a', t); } }
  { const k = K[3], m = 8, w = (k.l - 5) / m; bol(Y, k, z1, z2, [[k.l, 'acik', aks(k), n, 0, 0, hex('#b4b0a8')]], t, 5); for (let f = 0; f <= n; f++) kutu(Y, k, 0, k.l - 5, 0, .12, z1 + f * F - .1, z1 + f * F + .1, '#e3e8e6', t); for (let j = 0; j <= m; j++) kutu(Y, k, j * w - .05, j * w + .05, 0, .1, z1, z2, '#cfd8d6', t); Y.P2.as('skiralik', k, k.l * .4, z1 + 2 * F + .3, 8.4, 1.9, .16);
    const g = cikma(k, k.l - 5.2, k.l + .3, -5, .7), G = kenarlar(g); for (const e of G) Y.duz(e, z0 - .5, z2 + 3.6, hex('#a3a49f'), t, { ad: 'karo' }); Y.yatay(g, z2 + 3.6, CATI, t); Y.kalip(g, z0, z2 + 3.6); kutu(Y, G[0], G[0].l * .3, G[0].l * .3 + 1.9, 0, .1, z2 + 1.3, z2 + 2.9, '#e8eaea', t); }
  bol(Y, K[0], z1, z2, [[K[0].l, 'kucuk', aks(K[0]), n, 0, 0, hex('#a9aaa6')]], t, 5); Y.silme(p, z2 - .1, z2 + .9, .12, hex('#c4cccb'), t); Y.yatay(p, z2 + .4, CATI, t); const q = otele(p, -6); Y.kutle(q, z2, z2 + 3, hex('#8f979b'), t, { ad: 'komur' }); Y.kalip(q, z2, z2 + 3);
  { const k = K[2]; for (const [u0, u1, e] of [[k.l - 13, k.l + 2, 3.4], [k.l - 25, k.l - 15, 2.6]]) { kutu(Y, k, u0, u1, 0, e, z0 + 3.1, z0 + 3.45, '#e4e6e4', t, { golge: 1 }); for (const u of [u0 + .4, u1 - .4]) kutu(Y, k, u - .09, u + .09, e - .4, e - .22, z0 - .8, z0 + 3.1, '#c3c6c5', t); } }
}

// kahve boz konut kulesi (221): iki yanda kör duvar, aralarında gri pencereli bölümler, ortası koyu ve gömük, kenarlarında kızıl kahve düşey çizgiler
function kahveKule(Y, p, t, _P, _G, b) {
  const [dip, z0] = otur(Y, p), n = b.f, F = 3.1, z1 = z0 + 4.4, z2 = z1 + n * F, DU = hex('#cdc4b4'), GR = hex('#b9bcc0'); Y.kalip(p, dip - 1, z2 + 1); kat(Y, p, z0, 1, 4.4, 'lobi', t);
  kenarlar(p).forEach((k, i) => { const g = Math.min(4.4, k.l * .16), o = 3.6, y = (k.l - 2 * g - o) / 2, S = (w, ad, c, ku = 0) => [w, ad, Math.max(1, Math.round(w / 3.3)), n, ku, 0, c]; bol(Y, k, z1, z2, [[g, 'duz', g / 2, (z2 - z1) / 2, 0, 0, DU], S(y, 'band', GR), S(o, 'dark', hex('#8d949c')), S(y, 'white', GR, i), [g, 'duz', g / 2, (z2 - z1) / 2, 0, 0, DU]], t, 5);
    for (const [u, h0] of [[g, 0], [k.l - g, 0], [g + y - .1, 12], [g + y + o + .1, 6]]) kutu(Y, k, u - .28, u + .28, -.02, .34, z1 + h0, z2 + .9, '#8a5140', t); for (const u of [0, k.l - .5]) for (let f = 0; f < n; f += 5) kutu(Y, k, u, u + .5, -.02, .3, z1 + f * F, z1 + (f + 3) * F, '#8a5140', t); kutu(Y, k, 0, g, -.02, .12, z2 - .4, z2 + .5, '#d8d0c2', t); kutu(Y, k, k.l - g, k.l, -.02, .12, z2 - .4, z2 + .5, '#d8d0c2', t); });
  tepe(Y, p, z2, t, { h: 1, c: hex('#bdb5a8'), ic: 6, m: 3.6, mc: '#8d8a85' }); { const k = kenarlar(p)[3]; kutu(Y, k, k.l * .3, k.l * .3 + 2.6, -.4, -.2, z2 + 1, z2 + 3.2, '#22262c', t); }
}

// çıtalı kule (489): güney yüzünde koyu camın önünde düzensiz aralıklı beyaz düşey çıtalar, iki yanında kızıl turuncu düşey bantlar ve lacivert köşe camı;
// öteki yüzlerinde beyaz döşemeli, koyu korkuluklu balkonlar ve turuncu dikmeler; en üst iki kat turuncu
function citaKule(Y, p, t) {
  const [dip, z0] = otur(Y, p), F = 3.1, z1 = z0 + 6.2, n = 14, z2 = z1 + n * F, z3 = z2 + 2 * F, T = '#c9663f', BE = '#e6e9ec', r = rs(489), q = otele(p, 2.4); Y.kalip(p, dip - 1, z3 + 1);
  Y.kutle(q, z0 - .5, z1 - .4, hex('#eceae6'), t); Y.kalip(q, dip - 1, z1 - .4); for (const k of kenarlar(q)) for (let u = 3; u < k.l - 2; u += 6.4) Y.duz(yuzey(k, u - .9, u + .9, .03), z0 + 3.2, z0 + 4.7, hex('#3a4046'), t);
  const balkonlu = (k, u0, u1) => {
    const L = u1 - u0; Y.hucre(parca(k, u0, u1), z1 - .5, z2, 'lobi', Math.max(1, Math.round(L / 3.3)), n, hex('#a4adb2'), t, { h0: 6 }); for (let f = 0; f <= n; f++) { const y = z1 + f * F; kutu(Y, k, u0, u1, 0, 1.35, y - .26, y + .1, BE, t); if (f < n) kutu(Y, k, u0 + .1, u1 - .1, 1.24, 1.3, y + .1, y + 1.05, f % 3 ? '#2d3339' : '#6d7f86', t); }
    for (const [a, w, c] of L > 9 ? [[.09, .42, T], [.36, .14, BE], [.4, .14, BE], [.62, .42, T], [.9, .14, BE], [.94, .14, BE]] : [[.5, .3, T]]) kutu(Y, k, u0 + a * L - w, u0 + a * L + w, 0, 1.5, z1 - .4, z2, c, t);
  };
  for (const k of kenarlar(p)) {
    const L = k.l; Y.hucre(k, z2, z3, 'kucuk', aks(k), 2, hex('#cf6f49'), t, { h0: 50 }); if (k.n[2] < .8 || L < 25) { balkonlu(k, 0, L); continue; }
    balkonlu(k, 0, 4.6); Y.hucre(yuzey(k, 5.6, L - 5.6, .04), z1 - .5, z3 + .7, 'glass', 8, 16.4, hex('#59676d'), t, { h0: 8 }); for (let u = 6.5; u < L - 6; u += 1.45 + r() * 1.05) { const w = .22 + r() * .24, f0 = r() < .3 ? 1 + (r() * 4 | 0) : 0, f1 = r() < .25 ? n - (r() * 4 | 0) : n + 2; kutu(Y, k, u - w, u + w, 0, .55, z1 + f0 * F - .4, z1 + f1 * F + .5, BE, t); }
    for (let i = 0; i < 16; i++) { const u = 6.2 + r() * (L - 15), y = z1 + (1 + (r() * 14 | 0)) * F; kutu(Y, k, u, u + 1.5 + r() * 2, 0, .46, y - .16, y + .16, BE, t); } for (const [a, w] of [[5.1, .55], [L - 5, .8]]) kutu(Y, k, a - w, a + w, 0, .7, z1 - .5, z3 + 1.1, T, t);
    Y.duz(yuzey(k, L - 4.2, L - .7, .03), z1 - .5, z2, hex('#3f5a6d'), t); Y.hucre(yuzey(k, L - 3.9, L - 1, .05), z1, z2, 'lacivert', 1, n, hex('#9fb0bb'), t, { h0: 8 }); kutu(Y, k, L - .6, L - .1, 0, .4, z1 - .4, z3 + .6, BE, t);
  }
  Y.silme(p, z2 - .15, z2 + .25, .25, hex(BE), t); Y.teras(p, z3, 1, hex(T), t); const i = otele(p, -5.5); Y.kutle(i, z3, z3 + 3.2, hex('#5d646b'), t); Y.kalip(i, z3, z3 + 3.2);
}
export const KULELER = { iskeleKule, tuglaKule, beyazSerit, yarikBlok, camOfis, kahveKule, citaKule };
