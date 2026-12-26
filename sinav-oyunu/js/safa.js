// Peyami Safa Caddesi'nin kullanıcının fotoğraflarında (r8-r14) ve ekran kaydında (Eylül 2025) görülen yapıları: doğusu yuvarlak balkonlu kule, mavi ayna camlı
// ofis, bej bantlı ofis, gri kafesli bina, düzensiz çıtalı koyu cam bina ile kızıl kanadı, yeşil tabanlı ev, konteyner bina, sundurmalar, eğik beyaz çerçeveli
// camlı bina, koyu saçaklı galeri, gri apartman. Firma adları, markalar ve çatı yazıları çizilmez.
import { hex, kenarlar, parca, otele, AK, BEYAZ, uz, ort, bol, aks, otur, on, cikma, cember } from './cephe.js';
import { kat, tepe } from './cadde.js';
import { yuzey } from './dilmenler.js';
import { kutu, pencere, plak, capraz } from './ordu.js';
import { icerde } from './kuleler.js';
import { rs } from './doku.js';
const yer1 = on, PI = Math.PI, CATI = hex('#a9a59b'), PANEL = hex('#dcdfe1'), hx = c => typeof c === 'string' ? hex(c) : c, kenar = (a, b) => kenarlar([a, b])[0];
// kayıtlı mavi cam pencere: koyu çerçeve, n kanat; r camın rengi
export const cam = (Y, k, u0, u1, y0, y1, t, { c = '#39414a', r = '#cfe0f7', n = 2, orta = 0, e = .03 } = {}) => { Y.duz(yuzey(k, u0, u1, e), y0, y1, hx(c), t, { h0: 5 }); const g = .08, m = orta ? 2 : 1, h = (y1 - y0 - g) / m, w = (u1 - u0 - g) / n; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) Y.hucre(yuzey(k, u0 + g + i * w, u0 + (i + 1) * w, e + .04), y0 + g + j * h, y0 + (j + 1) * h, 'acik', .32, .3, hx(r), t, { ku: .09 + (i & 3) * .5, kv: .42, h0: 5 }); };
// ayna cam duvar: nw x nh ayrı cam, ince koyu derzler; r(i, j) camın yansıttığı renk
const ayna = (Y, k, y0, y1, nw, nh, r, t, { e = .05, c = '#1f4a70', d = .05 } = {}) => { Y.duz(yuzey(k, 0, k.l, e - .04), y0, y1, hx(c), t, { h0: 5 }); const w = k.l / nw, h = (y1 - y0) / nh; for (let i = 0; i < nw; i++) for (let j = 0; j < nh; j++) Y.hucre(yuzey(k, i * w + d / 2, (i + 1) * w - d / 2, e), y0 + j * h + d / 2, y0 + (j + 1) * h - d / 2, 'acik', .32, .3, hx(r(i, j)), t, { ku: .09 + (i & 3) * .5, kv: .42, h0: 5 }); };
// camda yansıyan gökyüzü: bulut kümeleri, altta karşı yapıların koyu kıyısı (u: metre, j: kat sırası, n: sıra sayısı)
const YANSI = ['#3c6a8f', '#5488ae', '#6da3c8', '#89b9d8', '#a9cfe4', '#cbe4f0'], yansi = (r, n) => (u, j) => { const b = Math.sin(u * .21 + j * .55) + Math.sin(u * .47 - j * .9 + 2) * .7 + Math.sin(u * 1.3 + j * 2.1) * .35, kiyi = n * (.2 + .13 * Math.sin(u * .33 + 1) + .1 * Math.sign(Math.sin(u * .19))), v = j < kiyi ? -.9 : b * .8 + (r() - .5) * 1.3; return v < -.7 ? j < kiyi && r() < .45 ? '#2b4a62' : YANSI[0] : YANSI[Math.max(0, Math.min(5, Math.round(1.9 + v * 1.15)))]; };

// yuvarlak kule (167): doğu yanı beyaz döşemeli, koyu balkonlu yarım elips; uçlarda açık gri paneller ve cam şerit, ortada daha yüksek, ucu yuvarlak koyu kütle;
// altta beyaz saçaklı iki kat ve yuvarlak saçak. N(u, v): u doğudan batıya, v kuzeyden güneye
function yuvarlakKule(Y, p, t) {
  const [dip, z0] = otur(Y, p), { W, N } = icerde(p), m = W / 2, B = 12.75, F = 3.35, n = 19, z1 = z0 + 8.8, z2 = z1 + n * F, zD = z2 + 6.4, zB = z2 - 4.2, KOYU = hex('#5b5f65'), DOS = hex('#e7e9ea');
  const yay = (r, b, k = 12) => Array.from({ length: k + 1 }, (_, i) => { const a = PI / 2 - PI * i / k; return N(10 - r * Math.cos(a), m + b * Math.sin(a)); });
  const E = [N(18.4, m - B), N(18.4, m + B), ...yay(6.5, B)], K = kenarlar(E), H = z2 - z1, karo = (w, c = PANEL) => [w, 'karo', w / 1.2, H / 1.6, 0, 0, c]; Y.kalip(E, dip - 1, z2 + 1.2);
  // uçlar: panel, cam şerit, panel
  bol(Y, K.at(-1), z1, z2, [karo(1), [4.3, 'aynamavi', 3.4, n * F / 6.4, 0, 0, hex('#d9cda6')], karo(3.1)], t, 8); bol(Y, K[1], z1, z2, [karo(3.5), [4.9, 'aynamavi', 3.9, n * F / 6.4, 2, 0, hex('#565e68')]], t, 8);
  // yuvarlak yan: içeri çekilmiş koyu duvar, beyaz döşeme alınları, yeşilimsi cam korkuluk
  const ic = yay(4.9, 12.2), S = yay(6.5, B), R = yay(6.36, B - .1); for (let i = 1; i < ic.length; i++) { const k = kenar(ic[i - 1], ic[i]); Y.hucre(k, z1, z2, 'dark', k.l / 1.65, n, hex('#b3b2b0'), t, { ku: i * 2, h0: 8 }); }
  const m1 = n - 2; Y.kutle(S, z1 + m1 * F - .5, z2 + 1.2, PANEL, t, { ad: 'karo', alt: 1 });
  for (let f = 0; f < m1; f++) { const y = z1 + f * F; Y.kutle(S, y - .5, y + .32, DOS, t, { alt: 1 }); for (let i = 1; i < R.length; i++) Y.duz(kenar(R[i - 1], R[i]), y + .32, y + 1.12, hex('#87918f'), t, { h0: 9 }); }
  Y.silme(E, z2 - .1, z2 + 1.2, .12, PANEL, t, { ad: 'karo' }); Y.yatay(E, z2 + .6, CATI, t); { const [x, y] = N(10.4, m - 1.4), q = cember(x, y, 4.6, 14); Y.kutle(q, z2, z2 + 2.4, PANEL, t, { ad: 'karo' }); Y.kalip(q, z2, z2 + 2.4); Y.duzler(cember(x, y, 4.75, 14), z2 + 2.4, z2 + 3.6, hex('#b9c0c4'), t, { h0: 9 }); }
  // koyu orta kütle: iki ucu yay, ortalarında ince açık mavi cam şerit
  const uc = (g) => Array.from({ length: 8 }, (_, i) => { const a = PI * i / 7, s = g ? 1 : -1; return N(22.4 + s * 4.2 * Math.cos(a), g ? 2 * m - 2.4 + 2.5 * Math.sin(a) : 2.4 - 2.5 * Math.sin(a)); }), D = [...uc(0), ...uc(1)]; kenarlar(D).forEach((k, i) => { Y.duz(k, z0 - .5, zD, KOYU, t, { ad: 'karo', h0: 6 }); if (i === 3 || i === 11) { Y.duz(yuzey(k, k.l * .06, k.l * .94, .05), z1, zD - 1.5, hex('#8d99a6'), t); Y.hucre(yuzey(k, k.l * .16, k.l * .84, .1), z1, zD - 1.8, 'acik', .5, n + 1, hex('#c3d2e6'), t, { h0: 8 }); } }); Y.yatay(D, zD, hex('#6b6f74'), t); Y.kalip(D, dip - 1, zD);
  // batıdaki daha alçak açık gri şerit
  { const q = [N(26.4, m - 12.2), N(31, m - 12.2), N(31, m + 12.2), N(26.4, m + 12.2)], k = kenarlar(q); for (const i of [0, 2]) Y.duz(k[i], z0, zB, PANEL, t, { ad: 'karo' }); Y.hucre(k[1], z1, zB, 'band', aks(k[1]), n - 1, BEYAZ, t, { h0: 8 }); Y.duz(k[1], z0, z1, PANEL, t); Y.yatay(q, zB, CATI, t); Y.kalip(q, dip - 1, zB); }
  // iki katlı beyaz taban ve yuvarlak saçak
  kat(Y, p, z0, 2, 4.2, 'band', t, { c: hex('#eef0ef') }); Y.silme(p, z0 + 3.9, z0 + 4.6, .8, DOS, t); Y.silme(p, z0 + 7.9, z0 + 8.8, 1.3, DOS, t); Y.yatay(p, z0 + 8.6, CATI, t); Y.kalip(p, dip - 1, z0 + 8.8);
  { const [x, y] = N(2.4, 9.4); for (const [R0, y0, y1, c] of [[9.6, 7.7, 8.7, DOS], [9.2, 3.9, 4.6, DOS]]) { const q = cember(x, y, R0, 22); Y.kutle(q, z0 + y0, z0 + y1, c, t, { alt: 1 }); Y.kalip(q, z0 + y0, z0 + y1); } const q = cember(x, y, 7.6, 18); for (const [f, a] of [[0, 3.9], [1, 3.1]]) kenarlar(q).forEach((k, i) => Y.hucre(k, z0 + f * 4.6, z0 + f * 4.6 + a, 'glass', .8, a / 3.1, hex('#8d9a9c'), t, { ku: i })); }
}

// mavi ayna camlı ofis (168): caddeye ve yan sokağa bakan yüzleri hafifçe dışa kavisli; köşelerinde mavi kare pencereli beyaz panel kütleler. Kenarlar: 0 cadde (doğu), 1 kuzey, 2 batı, 3 güney
function maviCam(Y, p, t) {
  const [dip, z0] = otur(Y, p), K = kenarlar(p), D = otele(p, .45), F = 4.37, n = 5, z1 = z0 + 6.3, zt = z1 + n * F + 1, PB = hex('#e9ebee'), R = Math.round((zt - z0 + .3) / 2.2), [L0, L1, , L3] = K.map(k => k.l); Y.kalip(p, dip - 1, zt);
  // kavisli cam yüz: 1,5 x 2,2 m camlar, üçer sıra
  const gok = yansi(rs(168), R), cam3 = (q, w, y0, c) => ayna(Y, q, y0, zt, w, R, (i, j) => gok((c + i) * 1.5, j), t);
  const perde = (k, u0, u1, sis, m) => { const Q = Array.from({ length: m + 1 }, (_, i) => on(k, u0 + (u1 - u0) * i / m, .06 + sis * Math.sin(PI * i / m))); let c = 0; for (let i = 1; i <= m; i++) { const q = kenar(Q[i - 1], Q[i]), w = Math.max(1, Math.round(q.l / 1.45)); cam3(q, w, z0 - .3, c); c += w; } Y.yatay([...Q].reverse().concat([on(k, u0, -.5), on(k, u1, -.5)]), zt - .02, hex('#c9d2da'), t, { ad: 'duz' }); };
  // beyaz panel kütle: P çokgeni, pencereli kenarlar [kenar, orta], ust: camdan yüksekliği
  const panel = (P, U, ust = .5) => { const q = kenarlar(P); q.forEach(k => Y.duz(k, z0 - .5, zt + ust, PB, t, { ad: 'karo' })); for (const [i, u] of U) for (let f = 0; f < n; f++) cam(Y, q[i], u - .95, u + .95, z1 + f * F + 1.05, z1 + f * F + 3.25, t, { r: (i + f) % 3 ? '#7fadcf' : '#9cc4de', c: '#7f95aa' }); Y.yatay(P, zt + ust, CATI, t); Y.kalip(P, zt, zt + ust); };
  perde(K[0], 4.4, L0 - 5.4, 1.5, 9); perde(K[1], 5.4, L1 - 5, 1.6, 10);
  panel([on(K[0], L0 - 5.6, .5), on(K[0], L0 - 1.3, .5), on(K[1], 1.3, .5), on(K[1], 5.6, .5), on(K[1], 5.6, -1.4), on(K[0], L0 - 5.6, -1.4)], [[0, 2.2], [2, 2.2]]); panel([on(K[3], L3 - 9, .5), D[0], on(K[0], 4.6, .5), on(K[0], 4.6, -1.4), on(K[3], L3 - 9, -1.4)], [[0, 4.6], [1, 2.8]]);
  { const D2 = D[2]; panel([on(K[1], L1 - 5.2, .5), D2, on(K[2], 4, .5), on(K[2], 4, -1.4), on(K[1], L1 - 5.2, -1.4)], [[0, 2.7]]); }
  // güney yüzü: köşe kütlesinin yanında dar mavi cam şerit, beyaz yüksek kütle, koyu bant pencereli bölüm
  { const k = K[3]; cam3(yuzey(k, L3 - 13.6, L3 - 9, .12), 3, z0, 1); const q = cikma(k, L3 - 27, L3 - 13.6, -3, .5), e = kenarlar(q); for (const s of e) Y.duz(s, z0 - .5, zt + 2.2, PB, t, { ad: 'karo' }); for (let f = 0; f < n; f++) for (const u of [3.4, 9.6]) cam(Y, e[0], u - .9, u + .9, z1 + f * F + 1.3, z1 + f * F + 2.9, t, { r: '#55606e' }); Y.yatay(q, zt + 2.2, CATI, t); Y.kalip(q, zt, zt + 2.2); const s = parca(k, 0, L3 - 27); Y.hucre(s, z0, zt, 'band', aks(s), n + 1, PB, t); }
  Y.hucre(K[2], z0, zt, 'band', aks(K[2]), n + 1, PB, t); Y.yatay(p, zt - .3, CATI, t); { const q = otele(p, -9), k = K[1]; Y.kutle(q, zt - .3, zt + 3.4, hex('#3b4148'), t, { ad: 'komur' }); Y.kalip(q, zt, zt + 3.4); for (let u = L1 * .5; u < L1 - 1; u += 1.6) kutu(Y, k, u - .04, u + .04, -.5, -.42, zt - .1, zt + 1.1, '#d9dcde', t); kutu(Y, k, L1 * .5, L1 - 1, -.5, -.42, zt + 1.05, zt + 1.12, '#d9dcde', t); }
  // giriş saçağı, kiralık afişi
  kutu(Y, K[0], L0 - 21, L0 - 7.4, .4, 4.2, z0 + 4, z0 + 4.45, '#eef0f1', t, { golge: 1 }); for (const u of [L0 - 20, L0 - 8.4]) kutu(Y, K[0], u - .12, u + .12, 3.4, 3.64, z0 - .6, z0 + 4, '#d5d8da', t); { const u = L0 * .56; kutu(Y, K[0], u - 2.6, u + 2.6, 1.55, 1.66, z0 + 13.6, z0 + 19.4, '#f4f5f6', t); kutu(Y, K[0], u - 2.6, u + 2.6, 1.64, 1.69, z0 + 17.9, z0 + 19.4, '#cf4b3f', t); kutu(Y, K[0], u - 2.6, u + 2.6, 1.64, 1.69, z0 + 13.6, z0 + 14.5, '#d8574a', t); Y.P2.as('skiralik', K[0], u, z0 + 15.1, 4.9, 1.9, 1.74); }
}

// bej bantlı ofis (175): caddeye ve kavşağa bakan yüzlerinde bej şeritler ve mavi bant cam, altta iki kat boyu cam ve kolonlar; kuzey ucunda taş rengi kör merdiven kütlesi,
// üstünde kızıl kahve bant ve ikiz ince baca. Kenarlar: 0 kuzey, 1 batı, 2 güney, 3 ve 4 güneydoğu, 5 doğu
function bejBant(Y, p, t) {
  const [dip, z0] = otur(Y, p), K = kenarlar(p), F = 3.95, n = 4, z1 = z0 + 10.4, z2 = z1 + n * F, BEJ = '#c9c3b5', GRI = hex('#a5a199'), L0 = K[0].l; Y.kalip(p, dip - 1, z2 + 1);
  const bantli = (k, c, r) => { Y.hucre(k, z1, z2, 'bejbant', aks(k, 1.65), n, hex(r), t, { h0: 6 }); for (let f = 0; f <= n; f++) kutu(Y, k, -.1, k.l + .1, -.05, .6, z1 + f * F - .14, z1 + f * F + 1.3, c, t); };
  // ön yüz ve güney köşesi: bantlar, altta iki buçuk kat boyu cam ve kolonlar; bant uçları köşeden taşar
  for (const i of [4, 5, 6]) { const k = K[i], m = Math.max(1, Math.round(k.l / 8.8)); bantli(k, BEJ, '#d9d4c9'); { const r = rs(175 + i); ayna(Y, yuzey(k, 0, k.l, -.32), z0 - .3, z1, Math.round(k.l / 1.45), 5, (a, b) => ['#2b3d52', '#34506e', '#456585', '#5f84a6', '#24364a'][Math.min(4, r() * (b > 2 ? 4 : 5) | 0)], t, { c: '#18222d' }); } kutu(Y, k, 0, k.l, -.36, -.2, z0 + 5, z0 + 5.3, '#3b4450', t); for (let j = 0; j <= m; j++) kutu(Y, k, Math.max(0, j * k.l / m - .6), Math.min(k.l, j * k.l / m + .6), -.4, .3, z0 - .5, z1, BEJ, t); if (i === 6) for (let f = 0; f <= n; f++) kutu(Y, k, k.l, k.l + 1.5, -1.2, .6, z1 + f * F - .14, z1 + f * F + 1.3, BEJ, t); }
  for (const i of [1, 2, 3]) { bantli(K[i], '#b5aea1', '#c4bdb0'); Y.duz(K[i], z0 - .5, z1, hex('#a09a90'), t); }
  // caddeye yan duran kör uç: solda oyuk panolu alçak blok, ortada yüksek düz beton, sağda dar kolonlar arasında koyu camlar
  { const k = K[0], sol = cikma(k, -.3, 5.5, -7, .5), orta = cikma(k, 5.5, 14.4, -8, 1), sag = cikma(k, 14.4, L0 + .4, -6, .4), derz = (s, y1) => { for (let y = z0 + 6.4; y < y1 - 1; y += F) Y.duz(yuzey(s, 0, s.l, .02), y, y + .07, hex('#8b877f'), t); };
    for (const [q, h] of [[sol, 22.6], [orta, 30], [sag, 27.6]]) { for (const s of kenarlar(q)) { Y.duz(s, z0 - .5, z0 + h, GRI, t); derz(s, z0 + h); } Y.silme(q, z0 + h - .5, z0 + h, .12, hex('#b4b0a7'), t); Y.yatay(q, z0 + h, CATI, t); Y.kalip(q, dip - 1, z0 + h); }
    const a = kenarlar(sol)[0], c = kenarlar(sag)[0], o = kenarlar(orta)[0]; for (let y = z0 + 6.6; y < z0 + 21; y += F) for (let i = 0; i < 3; i++) { const u = .5 + i * 1.72; Y.duz(yuzey(a, u, u + 1.5, .03), y + .5, y + 3.3, hex('#5f605f'), t); kutu(Y, a, u - .1, u, 0, .12, y + .4, y + 3.4, '#c3c0b8', t); }
    for (let y = z0 + 10.6; y < z0 + 26; y += F) for (let i = 0; i < 4; i++) cam(Y, c, .4 + i * 1.32, .4 + i * 1.32 + 1.12, y + .5, y + 3, t, { r: '#56616b', n: 1, c: '#c0bdb6' }); cam(Y, o, 2.6, 5, z0 + 11.4, z0 + 12.7, t, { r: '#5f6b74', n: 3 }); kutu(Y, o, .3, .42, 0, .12, z0 + 8, z0 + 30, '#d5d2ca', t); kutu(Y, o, 0, o.l, -7, .1, z0 + 30, z0 + 31, '#63443b', t); for (const u of [3, 4.7]) kutu(Y, o, u - .2, u + .2, -2.4, -2, z0 + 30, z0 + 34, '#7c756c', t); }
  tepe(Y, p, z2 + .4, t, { h: .9, c: hex('#a59a88'), ic: 6, m: 3, mc: '#827d76' });
}
// bej ofisin yola bakan alçak giriş bölümü: üstü eğik korkuluklu düz blok, 5 x 5 kayıtlı büyük pencere, altında dar cam sırası. Kenar 0 yola bakar
function girisBlok(Y, p, t) {
  const [dip, z0] = otur(Y, p), K = kenarlar(p), h = 7.7, c = hex('#b2afa7'), k = K[0]; Y.kalip(p, dip - 1, z0 + h); for (const s of K) Y.duz(s, z0 - .3, z0 + h, c, t); Y.silme(p, z0 + h - .15, z0 + h + .5, .12, hex('#c4c1b9'), t); Y.yatay(p, z0 + h + .3, CATI, t); kutu(Y, k, .1, .22, 0, .12, z0, z0 + h, '#d5d2ca', t);
  const izgara = (u0, u1, y0, y1, a, b) => { Y.duz(yuzey(k, u0, u1, .03), y0, y1, hex('#38423f'), t); const w = (u1 - u0 - .08) / a, g = (y1 - y0 - .08) / b; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) Y.hucre(yuzey(k, u0 + .08 + i * w, u0 + (i + 1) * w, .07), y0 + .08 + j * g, y0 + (j + 1) * g, 'glass', .3, .3, hex(['#8fa09c', '#7c8f8c', '#9aa9a4'][(i * 3 + j * 5) % 3]), t, { ku: .3 + i, kv: .35 }); };
  izgara(5, 9.4, z0 + 3.5, z0 + 6.8, 5, 5); izgara(4.4, 10, z0 + .9, z0 + 2.9, 6, 1); izgara(1.4, 3, z0 + 4.4, z0 + 5.8, 3, 2); izgara(12.4, 15.4, z0 + .2, z0 + 2.7, 3, 1); kutu(Y, k, 4.8, 9.6, 0, .25, z0 + 3.2, z0 + 3.45, '#d0cdc5', t);
}

// gri kafesli bina (233): caddeye bakan yüzünde sekiz aks, açık gri kolon ve kirişler arasında üç kanatlı camlar; kuzey yüzü gri panel, iki sıra büyük pencere ve dar mavi cam şerit;
// kuzeydoğusunda beş katlı alçak kanat
function griKafes(Y, p, t) {
  const a = p[1], b = p[2], L = uz(a, b), e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], f = [-e[1], e[0]], Q = (u, v) => [a[0] + e[0] * u + f[0] * v, a[1] + e[1] * u + f[1] * v], F = 4, n = 10, r = rs(233), GR = '#d3d4d1', PG = hex('#b6b8ba'), AL = hex('#c0c2c3');
  const T = [Q(0, 0), Q(L, 0), Q(L, 19), Q(0, 19)], [dip, z0] = otur(Y, T), K = kenarlar(T), z1 = z0 + n * F + .6, G = [Q(0, 0), Q(L, 0), Q(L, 12.6), Q(0, 12.6)], zg = z1 - 5.4; Y.kalip(T, dip - 1, zg); Y.kalip(G, zg, z1 + 1);
  const gok = f => f > 5 ? ['#e8f1fb', '#d4e2f2', '#f3f7fb', '#c3d6ec'][r() * 4 | 0] : f > 2 ? ['#b9c6d4', '#9fb0c2', '#d3deea', '#8595a6'][r() * 4 | 0] : ['#7b858f', '#646d76', '#929ca6'][r() * 3 | 0];
  const camli = (k, u0, u1, y0, y1, f, m) => { Y.duz(yuzey(k, u0, u1, .04), y0, y1, hex('#46505a'), t, { h0: 5 }); const w = (u1 - u0 - .1) / m; for (let i = 0; i < m; i++) for (const [q0, q1] of [[0, .36], [.36, 1]]) Y.hucre(yuzey(k, u0 + .1 + i * w, u0 + (i + 1) * w, .08), y0 + .09 + (y1 - y0 - .09) * q0, y0 + (y1 - y0) * q1, 'acik', .32, .3, hex(gok(f)), t, { ku: .09 + i * .5, kv: .42, h0: 5 }); };
  // cadde yüzü: sekiz aks, kolonlar ve kirişler; bazı kanatlar açık
  for (const [k, on] of [[K[0], 1], [K[2], 0]]) { Y.duz(k, z0 - .5, z1, hex('#59636c'), t); const m = 8, w = k.l / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const y = z0 + i * F; if (on) camli(k, j * w + .55, (j + 1) * w - .55, y + .95, y + F - .06, i, 3); else Y.hucre(yuzey(k, j * w + .55, (j + 1) * w - .55, .05), y + .95, y + F, 'acik', 1, .6, hex(gok(i)), t, { h0: 5 }); if (on && r() < .24) { const u = j * w + 1.7 + r() * 1.2, q = (d, z) => [...yer1(k, u + d, .14 + (y + 3.2 - z) * .34), z]; Y.egik([q(0, y + 1.6), q(1, y + 1.6), q(1, y + 3.2), q(0, y + 3.2)], [[0, 0], [1, 0], [1, 1.6], [0, 1.6]], hex('#76828e'), t); } }
    for (let j = 0; j <= m; j++) kutu(Y, k, Math.max(0, j * w - .55), Math.min(k.l, j * w + .55), -.05, .32, z0 - .5, z1, GR, t); for (let i = 0; i <= n; i++) kutu(Y, k, 0, k.l, -.05, .26, z0 + i * F - .02, Math.min(z1, z0 + i * F + .96), '#c9cbc9', t); }
  // kuzey yüzü (K[3]): solu bir buçuk kat alçak; dar mavi cam şerit, iki sıra dört kanatlı büyük pencere
  { const k = K[3], S = k.l - 12.6; Y.duz(parca(k, 0, S), z0 - .5, zg, PG, t, { ad: 'karo' }); Y.duz(parca(k, S, k.l), z0 - .5, z1, PG, t, { ad: 'karo' }); for (let i = 1; i <= n; i++) Y.duz(yuzey(k, i > 8 ? S : 0, k.l, .02), z0 + i * F - .04, z0 + i * F + .04, hex('#9da0a4'), t); cam(Y, k, 2.4, 4, z0 + 20, zg - .8, t, { r: '#8fb0de', n: 1 }); for (let i = 0; i < n; i++) for (const u of [9.4, 14.2]) cam(Y, k, u, u + 3.5, z0 + i * F + .5, z0 + i * F + 3.7, t, { r: i > 5 ? '#a9c4ee' : i > 2 ? '#93a6bd' : '#6d7986', n: 2, orta: 1 }); } bol(Y, K[1], z0, zg, [[K[1].l, 'kucuk', aks(K[1]), n - 1, 0, 0, PG]], t);
  // üstte dışa açılan açık renkli saçak, geride çatı katı
  { const o = otele(G, 1.2); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; Y.duz(kenarlar(G)[i], zg, z1, PG, t); Y.egik([[...G[i], z1 - .1], [...G[j], z1 - .1], [...o[j], z1 + 1.3], [...o[i], z1 + 1.3]], [[0, 0], [uz(G[i], G[j]), 0], [uz(G[i], G[j]), 1.8], [0, 1.8]], hex('#dfe3dd'), t); } Y.halka(o, otele(G, .4), z1 + 1.3, hex('#c9ccc8'), t); Y.yatay(G, z1 + .5, CATI, t); Y.yatay(T, zg, CATI, t); Y.silme(T, zg - .4, zg + .3, .08, hex('#d0d2d2'), t); }
  // beş katlı alçak kanat
  { const S = [Q(-4.6, 11), Q(14, 11), Q(14, 35), Q(-4.6, 35)], k = kenarlar(S), zs = z0 + 5 * F + 1.4, [d2] = Y.yer(S); Y.kalip(S, d2 - 1, zs); for (const s of k) { Y.duz(s, d2 - .5, zs, AL, t, { ad: 'karo' }); for (let i = 1; i <= 5; i++) Y.duz(yuzey(s, 0, s.l, .02), z0 + i * F - .04, z0 + i * F + .04, hex('#a4a7ab'), t); } const N0 = k[3]; for (let i = 0; i < 5; i++) { const y = z0 + i * F, c = i > 2 ? '#a9c4ee' : i ? '#93a6bd' : '#6d7986'; cam(Y, N0, 17.6, 20.9, y + .6, y + 3.7, t, { r: c, n: 3, orta: 1 }); cam(Y, N0, 3.2, 6.2, y + (i % 2 ? .6 : 1.2), y + (i % 2 ? 2.6 : 3.6), t, { r: c, n: 2 }); cam(Y, k[2], 5, 8, y + .8, y + 3.2, t, { r: '#66727f' }); cam(Y, k[2], 11, 14, y + .8, y + 3.2, t, { r: '#7a8794' }); } Y.silme(S, zs - .3, zs, .08, hex('#d0d2d2'), t); Y.yatay(S, zs - .3, CATI, t); }
}

// koyu camlı, düzensiz çıtalı bina (234) ve güneyindeki kızıl kanat; çatısında açık gri köşk. Kenarlar: 0 kuzey, 1 cadde (batı), 2 güney, 3 doğu
function kanatli(Y, p, t) {
  const [dip, z0] = otur(Y, p), K = kenarlar(p), F = 3.75, n = 8, z1 = z0 + n * F, r = rs(234), KIZ = '#a9675a', L1 = K[1].l, L2 = K[2].l; Y.kalip(p, dip - 1, z1 + 1);
  const cita = (k, u0, u1, ara, c, w0, ad = 'glass') => { Y.hucre(parca(k, u0, u1), z0 - .4, z1 + .6, ad, (u1 - u0) / 3.3, (z1 - z0 + 1) / F, hex(c), t, { h0: 4 }); for (let i = 0; i <= n; i++) Y.duz(yuzey(k, u0, u1, .03), z0 + i * F - .05, z0 + i * F + .07, hex('#3b4045'), t); for (let u = u0 + ara * .5; u < u1 - .2; u += ara * (.7 + r() * .6)) { let f = r() * 2 | 0; while (f < n) { const g = f + 1.5 + r() * 3, w = r() < .45 ? w0 * 1.9 : w0; kutu(Y, k, u - w, u + w, 0, w > w0 ? .55 : .4, z0 + f * F, Math.min(z1 + .8, z0 + g * F), w > w0 ? '#33363a' : '#4b5056', t); f = g + r() * .5; } } };
  cita(K[0], 0, K[0].l, 2.5, '#c9cfc4', .12); cita(K[1], 0, L1 - 5.2, 1.35, '#eef2f4', .13, 'acik'); bol(Y, K[3], z0, z1 + .6, [[K[3].l, 'dark', aks(K[3], 1.65), n, 0, 0, hex('#8b8f94')]], t);
  // kızıl kanat: caddeye bakan ucu öne çıkar, üstünde taşan kutu; güney yüzünde boydan boya mavi cam şeritler
  { const q = [on(K[1], L1 - 5.2, 1.1), [...on(K[1], L1 + .9, 1.1)], on(K[2], L2 * .72, .9), on(K[2], L2 * .72, -6), on(K[1], L1 - 5.2, -6)], e = kenarlar(q), zq = z1 + 1.8; for (const s of e) Y.duz(s, z0 - .5, zq, hex(KIZ), t, { ad: 'karo' }); Y.yatay(q, zq, CATI, t); Y.kalip(q, dip - 1, zq); cam(Y, e[0], 2.3, 3.5, z0 + 3.4, z1 - 4.6, t, { r: '#7f90a3', n: 1 }); cam(Y, e[0], 2.2, 5.6, z1 - 3.9, z1 - 2, t, { r: '#a9bccf', n: 3 });
    kutu(Y, e[0], .5, e[0].l + .5, -.05, 1.2, z1 - 1.6, zq + .5, '#9d5b4d', t, { golge: 1 }); const k = e[1]; for (let u = 5; u < k.l - 3; u += 5.6) cam(Y, k, u - .8, u + .8, z0 + 3.6, z1 - 2.6, t, { r: '#7ea0cf', n: 1 }); kutu(Y, k, 0, k.l, -.05, .5, z1 - 1.8, zq + .5, '#9d5b4d', t); for (let u = 3; u < k.l - 4; u += 6.4) Y.hucre(yuzey(k, u, u + 4.6, .05), z0, z0 + 3.2, 'lobi', 1.4, .9, AK, t); }
  Y.hucre(parca(K[2], L2 * .72, L2), z0, z1, 'tuglapen', aks(parca(K[2], L2 * .72, L2), 3), n, hex('#d9a08d'), t); Y.silme(p, z1 - .1, z1 + .9, .1, hex('#4c5157'), t); Y.yatay(p, z1 + .5, CATI, t);
  { const q = otele([on(K[1], 2, 0), on(K[1], L1, 0), on(K[2], L2 * .55, 0), on(K[0], K[0].l - L2 * .55, 0)], -3.4), k = kenarlar(q); Y.kutle(q, z1 + .5, z1 + 5.2, hex('#d3d5d5'), t, { ad: 'karo' }); Y.kalip(q, z1, z1 + 5.2); for (const i of [0, 1]) cam(Y, k[i], k[i].l * .3, k[i].l * .3 + 4.6, z1 + 2.2, z1 + 4.4, t, { r: '#6e7d8d', n: 4 }); Y.silme(q, z1 + 5, z1 + 5.4, .5, hex('#e3e5e4'), t); }
}

// yeşil tabanlı üç katlı ev (212): caddeye bakan yüzü kör, pembemsi sıva, zemin katı parlak yeşil boyalı; üstte iki koyu oluklu kutu; kiremit çatı. Kenarlar: 0 cadde yüzü
function yesilEv(Y, p, t) {
  const [dip, z0] = otur(Y, p), K = kenarlar(p), z1 = z0 + 2.9, z2 = z0 + 9.2, SIVA = hex('#b3a59e'), YES = hex('#3a9458'); Y.kalip(p, dip - 1, z2); K.forEach((k, i) => { if (!i) { Y.duz(k, z0 - .2, z1, YES, t); Y.duz(k, z1, z2, SIVA, t); return; } Y.duz(k, z0, z1, hex(i === 2 ? '#a89c92' : '#cfc6b8'), t); Y.hucre(k, z1, z2, i === 1 ? 'hamsiva' : 'apt2', aks(k), 2, hex('#c9b8ac'), t, { ku: i }); });
  const k = K[0]; for (const [u, h, b] of [[1, 2.6, 0], [2.65, 2.5, 1.3]]) { kutu(Y, k, u - .46, u + .46, 0, .5, z2 - h - .05, z2 - .05, '#4a525a', t); for (let i = 0; i < 9; i++) kutu(Y, k, u - .48, u + .48, .02, .55, z2 - h + .08 + i * h / 9, z2 - h + .18 + i * h / 9, '#66707a', t); kutu(Y, k, u - .03, u + .03, 0, .07, z1 + b, z2 - h, '#d8d0c8', t); } kutu(Y, k, 0, k.l, 0, .08, z1 - .06, z1 + .08, '#cfc6be', t); kutu(Y, k, -.1, k.l + .1, -.1, .3, z2 - .12, z2 + .1, '#4a4a4c', t);
  for (const [u0, u1, y0, y1, c] of [[0, 9.9, 0, .28, '#8d8a80'], [1.5, 3.1, 1.2, 2.2, '#358a50'], [4.4, 7, .5, 1.5, '#43a063'], [7.6, 9, .9, 2.3, '#32834c']]) Y.duz(yuzey(k, u0, Math.min(u1, k.l - .05), .02), z0 + y0, z0 + y1, hex(c), t); { const s = K[3]; kutu(Y, s, s.l - 3.4, s.l - .2, 0, 1, z1 - .1, z1 + .8, '#e6e2da', t); cam(Y, s, s.l - 2.6, s.l - 1, z0 + .1, z0 + 2.2, t, { r: '#5b6269', c: '#eceae4', n: 1 }); }
  const q = Y.kirma(p, z2, .4, hex('#a65a46'), t, .34); Y.baca(...ort(q.R0, q.R1, .7), z2 + q.h * .5, 0, 1.7);
}

// yamacın üstündeki konteyner bina (200): altta beyaz oluklu sac kat, üstte açık teras ve küçük pencereli konteyner. b.kot zeminden yükseklik
function konteynerBina(Y, p, t, _P, _G, b) {
  const [, mx] = Y.yer(p), z = mx + (b.kot || 0), K = kenarlar(p), L = K[0].l, C = '#f4f4f0', A = parca(K[0], 0, L * .46), S = cikma(K[0], L * .46, L, -K[1].l, 0); Y.kutle(p, z - 3, z + 2.9, hex(C), t, { ad: 'sacyuz' }); Y.kalip(p, z - 3, z + 2.9); Y.silme(p, z + 2.75, z + 3.1, .3, hex('#c4c6c2'), t); Y.kutle(S, z + 3.1, z + 6, hex('#eceeec'), t, { ad: 'kepenk' }); Y.kalip(S, z + 3, z + 6); Y.silme(S, z + 5.8, z + 6.1, .14, hex('#9da3a1'), t); Y.silme(S, z + 3.1, z + 3.35, .06, hex('#9da3a1'), t);
  const k = kenarlar(S); cam(Y, k[0], 1, 1.8, z + 4.2, z + 5.4, t, { r: '#4c565e', n: 1 }); cam(Y, k[3], k[3].l * .5, k[3].l * .5 + 1.2, z + 4.1, z + 5.3, t, { r: '#5a656d' }); for (const u of [1.6, L * .3]) cam(Y, K[0], u, u + 1.6, z + 1, z + 2.1, t, { r: '#6b7780' }); for (let u = .2; u < A.l; u += 1.4) kutu(Y, K[0], u, u + .06, -.3, -.24, z + 3, z + 4.1, '#8c6a55', t); for (const y of [3.55, 4.05]) kutu(Y, K[0], .2, A.l, -.3, -.25, z + y, z + y + .06, '#8c6a55', t);
  for (const [u, v] of [[.4, -.5], [A.l - .3, -.5], [.4, -K[1].l + .5]]) kutu(Y, K[0], u - .06, u + .06, v - .06, v + .06, z + 3, z + 5.4, '#6f5a4b', t); plak(Y, [[...on(K[0], 0, .2), z + 5.35], [...on(K[0], A.l, .2), z + 5.35], [...on(K[0], A.l, -K[1].l), z + 5.7], [...on(K[0], 0, -K[1].l), z + 5.7]], .1, '#75706a', t);
}
// ince koyu çatılı açık sundurma; b.levha: çatı ucundaki boş kırmızı levha
function sundurma(Y, p, t, _P, _G, b) {
  const [, mx] = Y.yer(p), z = mx + (b.kot || 0), h = b.h || 4.6, K = kenarlar(p), k = K[0], L = k.l, W = K[1].l; plak(Y, [[...on(k, -.8, 1), z + h], [...on(k, L + .8, 1), z + h], [...on(k, L + .8, -W - .6), z + h + 1.1], [...on(k, -.8, -W - .6), z + h + 1.1]], .35, b.renk || '#4b4845', t); Y.kalip(p, z + h - .2, z + h + .5); const m = Math.max(2, Math.round(L / 5)); for (let i = 0; i <= m; i++) for (const e of [-.2, -W + .2]) { const u = Math.min(L - .15, Math.max(.15, i * L / m)); kutu(Y, k, u - .09, u + .09, e - .09, e + .09, z - 3, z + h, '#6d6a66', t); }
  for (const s of [K[2], ...(b.yan ? [K[1], K[3]] : [])]) Y.duz({ ...s, a: s.b, b: s.a, n: s.n.map(v => -v) }, z - 2, z + h * .8, hex('#a7a49d'), t, { ad: 'sacyuz' }); for (const s of [K[2], ...(b.yan ? [K[1], K[3]] : [])]) Y.duz(s, z - 2, z + h * .8, hex('#a7a49d'), t, { ad: 'sacyuz' }); if (b.levha) kutu(Y, k, 1, 3.6, 1, 1.1, z + h + .15, z + h + 1.15, '#c8433a', t);
}
// beton duvarın ardındaki basık gri hal: düz çatı, dar bant pencere. b.pen: pencereli kenarlar
function griHal(Y, p, t, _P, _G, b) { const [dip, z0] = otur(Y, p), h = b.h || 5, c = hex(b.renk || '#a5a6a4'); for (const [i, k] of kenarlar(p).entries()) { Y.duz(k, z0, z0 + h, c, t, { ad: 'sacyuz' }); if ((b.pen || [0]).includes(i)) for (let u = 1.4; u < k.l - 2.6; u += 3.2) cam(Y, k, u, u + 2.4, z0 + h - 2, z0 + h - .8, t, { r: '#6b757c', n: 3, c: '#5a5f62' }); } Y.silme(p, z0 + h - .1, z0 + h + .45, .6, hex('#6e7275'), t); Y.yatay(p, z0 + h + .4, hex('#8d9092'), t); Y.kalip(p, dip - 1, z0 + h + .4); }

// eğik beyaz çerçeveli, ayna camlı bina (801): sokağa bakan uzun yüzü ayna cam, köşede eğik beyaz dikme ve kalın beyaz saçak; doğu yüzü kahve panelli. Kenarlar: 0 doğu, 1 kuzey, 2 batı, 3 sokak yüzü (güney)
function egikCerceve(Y, p, t) {
  const [dip, z0] = otur(Y, p), K = kenarlar(p), n = 6, F = 3.7, z1 = z0 + n * F, BE = '#eceeee', k = K[3], L = k.l, d = K[0], r = rs(801); Y.kalip(p, dip - 1, z1 + 1); Y.hucre(k, z0 - .4, z1, 'aynamavi', L / 1.25, (z1 - z0 + .4) / 6.4, hex('#c6d3df'), t); for (let i = 0; i < 12; i++) { const u = 3 + r() * (L - 14), y = z0 + (1 + (r() * 4 | 0)) * 3.2; Y.duz(yuzey(k, u, u + .9, .05), y, y + .7, hex('#343c45'), t); }
  // eğik dikme, saçak ve uçtaki beyaz çerçeve
  capraz(Y, k, L - 9.4, z1 - .2, L - 6, z0, 1.6, BE, t, .5); capraz(Y, k, L - 9.4, z1 - .2, L - 6, z0, 1.6, '#d5d9da', t, .46); kutu(Y, k, L - 11, L + .7, -.1, .9, z1 - .3, z1 + 1.3, BE, t, { golge: 1 }); kutu(Y, k, 0, L - 11, -.1, .4, z1 - .1, z1 + .8, BE, t); kutu(Y, k, -.4, .7, -.1, .8, z0 - .4, z1 + .8, BE, t);
  kutu(Y, d, -.7, d.l * .72, -.1, .9, z1 - .3, z1 + 1.3, BE, t); for (let f = 0; f < n; f++) for (let j = 0; j < 7; j++) { const w = (d.l * .72) / 7, koyu = (j * 3 + f * 5) % 7 < 3; Y.hucre(parca(d, j * w, (j + 1) * w), z0 + f * F, z0 + (f + 1) * F, koyu ? 'lacivert' : 'karo', koyu ? 1 : 2, koyu ? 1 : 2.3, hex(koyu ? '#5b6672' : '#8a7a66'), t, { ku: j }); }
  Y.duz(parca(d, d.l * .72, d.l), z0, z1 + 1.3, hex(BE), t, { ad: 'karo' }); for (const i of [1, 2]) Y.hucre(K[i], z0, z1, 'white', aks(K[i]), n, hex(BE), t); Y.silme(p, z1 - .1, z1 + .8, .06, hex(BE), t); Y.yatay(p, z1 + .4, CATI, t); const q = otele(p, -5); Y.kutle(q, z1, z1 + 3.2, hex('#cfd2d2'), t); Y.kalip(q, z1, z1 + 3.2);
}
// kalın koyu saçaklı galeri (199): bej duvar, üstte mavi bant cam, altta vitrin; saçak öne doğru yükselir. Kenarlar: 0 güney (sokak), 1 doğu
function sacakli(Y, p, t) {
  const [dip, z0] = otur(Y, p), K = kenarlar(p), h = 7.4; Y.kalip(p, dip - 1, z0 + h); K.forEach((k, i) => { Y.duz(k, z0, z0 + h + 1.6, hex('#d9d2c4'), t); if (i > 1) return; Y.hucre(yuzey(k, .8, k.l - .8, .05), z0 + 5, z0 + 6.7, 'aynamavi', (k.l - 1.6) / 1.25, .3, hex('#8fb4de'), t, { kv: .4 }); Y.hucre(yuzey(k, 1.2, k.l - 1.2, .05), z0 + .1, z0 + 3.5, 'lobi', Math.round((k.l - 2.4) / 3.3), .92, hex('#c9c6bf'), t); kutu(Y, k, .6, k.l - .6, 0, 1.1, z0 + 3.6, z0 + 4.1, '#cfc8ba', t); for (const [u, w] of [[4, 1.5], [6, 1.5]]) kutu(Y, k, u, u + w, .1, .9, z0 + 7.1, z0 + 7.7, '#e6e7e5', t); });
  const o = otele(p, 1.7), y = [1.6, 2.2, .2, -.4]; Y.egik(o.map((q, i) => [...q, z0 + h + 1.4 + y[i]]), o.map(q => [q[0], q[1]]), hex('#77736f'), t); Y.egik([...o].reverse().map((q, i) => [...q, z0 + h + .1 + y[3 - i]]), [...o].reverse().map(q => [q[0], q[1]]), hex('#8f8a84'), t); o.forEach((q, i) => { const j = (i + 1) % 4, w = uz(q, o[j]); Y.egik([[...q, z0 + h + .1 + y[i]], [...o[j], z0 + h + .1 + y[j]], [...o[j], z0 + h + 1.4 + y[j]], [...q, z0 + h + 1.4 + y[i]]], [[0, 0], [w, 0], [w, 1.3], [0, 1.3]], hex('#4a474a'), t); });
}
// gri apartman (149): beş kat, mavi balkon bölümleri, zeminde kırmızı dükkân. b.on: dükkânlı kenarlar
function griApartman(Y, p, t, _P, _G, b) {
  const [dip, z0] = otur(Y, p), K = kenarlar(p), n = b.f, z1 = z0 + 3.8, z2 = z1 + n * 3.1, on1 = b.on || [0]; Y.kalip(p, dip - 1, z2 + .8); K.forEach((k, i) => { const g = Math.min(5, k.l * .34); if (on1.includes(i)) { Y.hucre(k, z0, z1, 'lobi', aks(k), 1.02, hex('#d2cfca'), t); kutu(Y, k, 0, k.l, 0, .5, z1 - 1, z1, '#c23b2e', t); } else Y.duz(k, z0, z1, hex('#a9a7a3'), t); bol(Y, k, z1, z2, [[k.l - g, 'apt3', Math.max(1, Math.round((k.l - g) / 3.3)), n, i, 0, hex('#bfc0be')], [g, 'balcony', Math.max(1, Math.round(g / 3.3)), n, i, 0, hex('#8fa9c6')]], t, 4); if (on1.includes(i)) for (let f = 0; f < n; f++) { kutu(Y, k, k.l - g + .2, k.l - .3, 0, 1.2, z1 + f * 3.1 - .1, z1 + f * 3.1 + 1, '#5f86b3', t); } }); tepe(Y, p, z2, t, { h: .9, c: hex('#c4c4c1'), ic: 3.4, m: 2.6 });
}
// sıvası gri tek katlı eklenti: düz dam, demirli küçük pencere, duvarda çapraz boru. kenar 0 yola bakar
function eklenti(Y, p, t, _P, _G, b) {
  const [dip, z0] = otur(Y, p), h = b.h || 3.4, K = kenarlar(p), k = K[0], c = hex('#a9a79f'); for (const q of K) Y.duz(q, z0, z0 + h, c, t); Y.silme(p, z0 + h - .06, z0 + h + .16, .14, hex('#8f8d86'), t); Y.yatay(p, z0 + h + .1, hex('#97958e'), t); Y.kalip(p, dip - 1, z0 + h);
  const u = k.l * .72; pencere(Y, k, u, z0 + 1.5, .9, 1.1, t, { c: '#5a5d5e', n: 1, m: 1 }); for (let i = 0; i < 6; i++) kutu(Y, k, u - .42 + i * .168, u - .395 + i * .168, .1, .13, z0 + 1.45, z0 + 2.65, '#3b3e40', t); capraz(Y, k, k.l * .18, z0 + h - .1, k.l * .46, z0 + .1, .11, '#6f7274', t, .1); Y.duz(yuzey(k, k.l * .02, k.l * .14, .01), z0, z0 + 1.5, hex('#8f8d86'), t);
}
// düz sıvalı, boyasız ev: kat kirişleri sıvada belli olur, beyaz doğramalı küçük pencereler. b.kor: penceresiz yüzler, b.egim: köşelerin çatı yükseltisi (tek yöne eğik dam)
function kabaEv(Y, p, t, _P, _G, b) {
  const [dip, z] = otur(Y, p), n = b.f || 3, F = 3.05, K = kenarlar(p), C = hex(b.renk || '#bdb6a6'), kor = b.kor || [], r = rs(t * 13 + 5), y1 = z + n * F, E = b.egim || p.map(() => .22), ton = k => C.map(v => v * k); Y.kalip(p, dip - 1, y1 + Math.min(...E));
  K.forEach((k, i) => {
    Y.duz(k, z, y1, C, t); const e = [E[i], E[(i + 1) % p.length]]; Y.egik([[...k.a, y1], [...k.b, y1], [...k.b, y1 + e[1] + .001], [...k.a, y1 + e[0]]], [[0, 0], [k.l, 0], [k.l, e[1]], [0, e[0]]], C, t);
    for (let f = 1; f <= n; f++) Y.duz(yuzey(k, 0, k.l, .012), z + f * F - .3, z + f * F - .04, ton(.93 + r() * .03), t); for (const u of [0, k.l - .34]) Y.duz(yuzey(k, u, u + .34, .01), z, y1, ton(.96), t);
    if (kor.includes(i)) { Y.duz(yuzey(k, k.l * .3, k.l * (.5 + r() * .2), .009), z, z + 1.1 + r() * 1.2, ton(.92), t); return; }
    const m = Math.max(1, Math.floor((k.l - 1) / 2.7)), g = k.l / m; for (let f = 0; f < n; f++) for (let j = 0; j < m; j++) { const q = r(), u = (j + .5) * g + (r() - .5) * .3, y = z + f * F + .95; if (!f && j === (t + i) % m) { kutu(Y, k, u - .5, u + .5, 0, .06, z, z + 2.1, '#5b4a3c', t); continue; } if (q < .14) continue; const w = q < .34 ? .6 : 1.2 + r() * .3, h = q < .34 ? .6 : 1.25; pencere(Y, k, u, q < .34 ? y + .6 : y, w, h, t, { n: w > 1 ? 2 : 1, c: '#f1f1ec', esik: ton(.9) }); }
  });
  Y.egik(p.map((q, i) => [...q, y1 + E[i]]), p.map(q => q), hex('#87827a'), t); K.forEach((k, i) => { if (E[i] < .5 && E[(i + 1) % p.length] < .5) kutu(Y, k, -.18, k.l + .18, -.1, .2, y1 + E[i] - .06, y1 + E[i] + .1, '#8d8980', t); });
  const c = ort(p[0], p[2], .3); Y.baca(c[0], c[1], y1 + Math.min(E[0], E[2]), 0, 1.5, 1);
}
export const SAFA = { eklenti, kabaEv, yuvarlakKule, maviCam, bejBant, girisBlok, griKafes, kanatli, yesilEv, konteynerBina, sundurma, griHal, egikCerceve, sacakli, griApartman };
