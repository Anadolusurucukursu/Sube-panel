// Üniversitenin göbeğe ve caddeye bakan önü, fotoğraflar ve ekran kaydından (Eylül 2025): köşedeki tabela duvarı, halka sütunlu avlu, krem renkli ek yapı ve
// yedi açıklıklı geçidi, cadde boyunca uzanan bahçe duvarı (karo derzli beton, halkalı demir, kalın üst kiriş), siyah sürgülü kapı, araç girişi.
import * as THREE from '../vendor/three.module.min.js';
import { hex, kenarlar, parca, taban, AK, BEYAZ, cember, bol, on, cikma } from './cephe.js';
import { renkli } from './arac.js';
import { rs } from './doku.js';
const KREM = hex('#efe4cb'), BETON = hex('#d3cfc6'), KIRIS = hex('#d9d5cb'), KARO = hex('#dfe2e4'), ARDUVAZ = '#34383d', BORDUR = .13;
export const KO = [70.6, 391.3], KN = (u, v) => [KO[0] + .9496 * u + .3136 * v, KO[1] - .3136 * u + .9496 * v];
const dz = (w, n = 2) => [w, 'krem', .96, n, 1.02];

// ---- halka sütunlu avlu: on sütun üstünde kalın kiriş, içte ince saçak ve tel küre; batıya uzanan kısa kiriş
function halka(Y, t, G) {
  const [x, y] = [42.8, 403.5], R = 8, g = Y.H.h(x, y), a = g + 5.5, b = g + 7.1, d = cember(x, y, R + .45, 40), i = cember(x, y, R - .45, 40); Y.duzler(d, a, b, KREM, t, { h0: 5 }); for (const e of kenarlar(i)) Y.duz({ ...e, a: e.b, b: e.a, n: [-e.n[0], 0, -e.n[2]] }, a, b, KREM, t, { h0: 5 }); Y.halka(d, i, b, KREM, t); Y.halka(d, i, a, KREM, t, { alt: 1 });
  { const u = cember(x, y, R - .4, 40), v = cember(x, y, R - 2.5, 40); Y.halka(u, v, a - .32, KREM, t); Y.halka(u, v, a - .5, KREM, t, { alt: 1 }); for (const e of kenarlar(v)) Y.duz({ ...e, a: e.b, b: e.a, n: [-e.n[0], 0, -e.n[2]] }, a - .5, a - .32, KREM, t, { h0: 5 }); }
  for (let k = 0; k < 10; k++) { const f = (k + .35) * .628319, c = Math.cos(f), s = Math.sin(f); Y.kutle(taban(x + c * R, y + s * R, f, .8, .8), Y.H.h(x + c * R, y + s * R) - .4, a + .02, KREM, t); Y.kutle(taban(x + c * (R - 3), y + s * (R - 3), f, 4.4, .2), a - .32, a - .02, KREM, t, { alt: 1 }); } Y.kalip(d, a, b);
  { const e = kenarlar([[25.6, 410.4], [35.8, 406.9], [35.8, 407.5], [25.6, 411]])[0]; Y.kutle(cikma(e, 0, e.l, -.7, .1), a - .6, b - .9, KREM, t, { alt: 1 }); for (const u of [.5, e.l / 2]) Y.kutle(cikma(e, u - .4, u + .4, -.7, .08), g - 1, a - .6, KREM, t); }
  for (let k = 0; k < 4; k++) { const c = new THREE.TorusGeometry(1.15, .035, 5, 28); if (k < 3) c.rotateY(k * 1.047); else c.rotateX(Math.PI / 2); c.translate(x, g + 2.5, -y); G.push(renkli(c, '#3a3d40')); } { const c = new THREE.CylinderGeometry(.5, .7, 1.4, 12); c.translate(x, g + .7, -y); G.push(renkli(c, '#cbbfa6')); }
}

// ---- köşedeki tabela duvarı: traverten levha önünde kayrak yarım daire, alçak sıra
const TAB = [[23.6, 393.1], [31.2, 389.3], [31.9, 390.7], [24.3, 394.5]];
function tabela(Y, t, P) {
  const k = kenarlar(TAB)[0], q = cikma(k, 0, k.l, -1.5, 0), [dip, g] = Y.yer(q), h = g + 3.2; Y.duzler(q, dip - .5, h, AK, t, { ad: 'tas' }); Y.yatay(q, h, hex('#d8ccb8'), t, { ad: 'duz' }); Y.kalip(q, dip, h);
  const c = 4.1, R = 2.6, z = g + .16, n = 26, e = .5, K = []; for (let i = 0; i <= n; i++) { const f = Math.PI * i / n; K.push([c - Math.cos(f) * R, Math.sin(f) * R]); } const no = (u, w, y) => [...on(k, u, w), y]; P.yuz('ayna', [no(c, e, z), ...K.map(([u, y]) => no(u, e, z + y)).reverse()], [[.5, 0], ...K.map(([u, y]) => [.5 + (u - c) / R / 2, y / R]).reverse()], k.n);
  for (let i = 0; i < n; i++) { const [a, b] = [K[i], K[i + 1]]; Y.egik([no(a[0], e, z + a[1]), no(b[0], e, z + b[1]), no(b[0], 0, z + b[1]), no(a[0], 0, z + a[1])], [[0, 0], [.3, 0], [.3, e], [0, e]], hex(ARDUVAZ), t); }
  Y.kutle(cikma(k, c - 3.1, c + 3.1, 0, 1.5), dip - .3, z, hex('#6d6a66'), t); Y.kutle(cikma(k, .3, 3.3, .8, 1.25), z + .28, z + .44, BEYAZ, t, { alt: 1 }); for (const u of [.7, 2.7]) Y.kutle(cikma(k, u, u + .25, .85, 1.2), z - .1, z + .28, hex('#b7b2a8'), t);
}

// ---- krem renkli ek yapı: batı yüzünde yedi açıklıklı geçit ve üstünde yüksek alın, güneyde dar pencereler, doğuda yeşil camlar
function ekYapi(Y, t) {
  const p = [KN(-13.2, -15.4), KN(2.2, -14.6), KN(2.2, .2), KN(.1, .2), KN(.1, 10.9), KN(-13.2, 10.9)], K = kenarlar(p), [dip, mx] = Y.yer(p), ust = 73.1, a = 68.9, krem = (k, y0, y1, u0, u1, ad, c, e = .05) => Y.hucre({ ...k, a: on(k, u0, e), b: on(k, u1, e), l: u1 - u0 }, y0, y1, ad, Math.max(1, Math.round((u1 - u0) / 1.7)), 1, c, t);
  for (const i of [0, 1, 3, 4]) bol(Y, K[i], dip - 1, ust, [dz(K[i].l, 3)], t); const cam = hex('#8fb7a0'), cer = '#e9e2d2', kutu = (k, u0, u1, e0, e1, y0, y1, c) => Y.kutle(cikma(k, u0, u1, e0, e1), y0, y1, hex(c), t, { alt: 1 });
  for (const u of [2.7, 3.9, 9.6, 10.8]) { kutu(K[0], u - .12, u + .82, -.05, .07, 69.9, 71.75, '#dccfb4'); krem(K[0], 70, 71.65, u, u + .7, 'komur', hex('#6d7a80'), .09); }
  for (const [u0, u1, y0, y1, c] of [[1.4, 4.1, 69.2, 71.5, hex('#5e6e74')], [6, 9.8, 69.7, 71.5, cam], [11.4, 13.1, 67.6, 71.5, cam]]) { kutu(K[1], u0 - .14, u1 + .14, -.05, .08, y0 - .14, y1 + .14, cer); krem(K[1], y0, y1, u0, u1, 'teal', c, .1); for (let u = u0; u < u1 + .1; u += (u1 - u0) / (u1 - u0 > 3 ? 3 : 2)) kutu(K[1], u - .04, u + .04, .08, .14, y0, y1, '#39423f'); }
  // geçit: ayaklar, çerçeveli açıklıklar, arkada camlı iç duvar
  { const k = K[5], n = 7, w = k.l / n; Y.duz(k, a, ust, KREM, t); for (let i = 0; i <= n; i++) { const u = Math.min(k.l - .5, Math.max(.5, i * w)); Y.kutle(cikma(k, u - .5, u + .5, -.9, .03), dip - .6, a + .02, KREM, t); if (i < n) for (const [u0, u1, y0, y1] of [[u + .5, u + .72, dip, a - .5], [(i + 1) * w - .72, (i + 1) * w - .5, dip, a - .5], [u + .5, (i + 1) * w - .5, a - .72, a - .46]]) kutu(k, u0, Math.min(u1, k.l - .5), -.3, .13, y0, y1, '#cdbfa4'); if (i < n) kutu(k, u + .5, Math.min(k.l - .5, (i + 1) * w - .5), -.85, .02, a - .5, a + .02, '#efe4cb'); }
    const ic = parca({ ...k, a: on(k, 0, -3.4), b: on(k, k.l, -3.4) }, 0, k.l); Y.duz(ic, dip - .6, a, hex('#e6dac0'), t); for (let i = 0; i < n; i++) krem(ic, dip + .4, a - 1, (i + .28) * w, (i + .74) * w, 'teal', hex('#6f9a86'), .06); const q = cikma(k, 0, k.l, -3.4, 0); Y.yatay(q, a, hex('#d9cdb2'), t, { ad: 'duz', alt: 1 }); Y.yatay(q, mx + .1, hex('#b9b2a4'), t, { ad: 'duz' }); Y.kalip(q, a, ust); }
  Y.silme(p, ust - .75, ust - .4, .16, KREM, t); Y.silme(p, ust - .15, ust + .2, .3, KREM, t); Y.teras(p, ust + .15, .35, KREM, t, { ha: '#d9cdb2' }); Y.kalip([p[0], p[1], p[2], p[3], p[4], on(K[4], K[4].l - 3.4, 0), on(K[0], 3.4, 0)], dip - 1, ust + .4);
}

// ---- bahçe duvarı. Pano: derzli beton duvar (kaide), üstünde halkalı demir, en üstte öne taşan ağır kiriş. ust: kirişin deniz seviyesinden üst kotu
function duvarlar(Y, t, P) {
  const H = Y.H, A = Y.A, E = Y.D.E, r = rs(26), h = q => H.h(q[0], q[1]) + BORDUR, no = Y.C.no.bahce, KB = .55, YR = .47;
  // karo derzli yüz: 'bahce' katmanının derzli bölümü, sıralar yukarıdan aşağı; en alttaki sıra toprağın altında biter
  const yuz = (k, u0, u1, e, y0, y1, X0, sut = 0) => { const n = Math.max(1, Math.ceil((u1 - u0) / 3)), S = 1.9; for (let i = 0; i < n; i++) { const a = u0 + (u1 - u0) * i / n, b = u0 + (u1 - u0) * (i + 1) / n, x0 = (X0 + (i % 2)) + sut * 4, x1 = x0 + (b - a) / 1.27; for (let y = y1; y > y0; y -= S) { const alt = Math.max(y0, y - S), v = q => (.02 + 1.5 * (1 - (y - q) / S)) / 4.8, m = [[a, alt, x0], [b, alt, x1], [b, y, x1], [a, y, x0]].map(([u, q, x]) => { const p = on(k, u, e); return A.kose(p[0], q, -p[1], k.n, x / 8, v(q), KARO, t, 3, 6, no); }); A.I.push(m[0], m[1], m[2], m[0], m[2], m[3]); } } };
  const kiris = (k, u0, u1, y0, y1, e0 = -.42, e1 = .3) => { Y.kutle(cikma(k, u0, u1, e0, e1), y0, y1, KIRIS, t, { ad: 'bdvar', alt: 1 }); Y.kutle(cikma(k, u0, u1, e1 - .06, e1 + .015), y1 - .05, y1 + .015, hex('#a8866c'), t); }, ayak = (k, u, en, y1, e0 = -.42, e1 = .3) => { const q = cikma(k, u - en / 2, u + en / 2, e0, e1), [d] = Y.yer(q); Y.kutle(q, d - .5, y1, BETON, t, { ad: 'bdvar' }); Y.kalip(q, d - .4, y1); };
  // a → b (yoldan bakınca soldan sağa) arası n pano, üst kotu sabit; cift: uçtaki ayak çift
  const bolum = (a, b, ust, n, { sol = .26, sag = .26, sarmasik = 0, kb = KB, yr = YR, delik = 1 } = {}) => {
    const k = kenarlar([a, b])[0], dip = Math.min(h(a), h(b)) - .5, y1 = ust - kb, y0 = y1 - yr; kiris(k, -.12, k.l + .12, y1, ust);
    if (sarmasik) { yuz(k, 0, k.l, 0, dip, y1, .667); const f = hex('#55713a'), g = hex('#46612f'); for (let i = 0; i < 9; i++) { const u0 = i * k.l / 9 - .1, u1 = (i + 1) * k.l / 9 + .15, sark = .75 + r() * .75, kab = .22 + r() * .2; Y.duzler(cikma(k, u0, u1, -.4, .3 + kab), ust - sark, ust + .06 + r() * .3, i % 2 ? f : g, t, { ad: 'cit', h0: 3 }); Y.yatay(cikma(k, u0, u1, -.4, .3 + kab), ust + .08 + r() * .2, f, t, { ad: 'cit' }); } }
    else { yuz(k, 0, k.l, 0, dip, y0, .667, 0); Y.yatay(cikma(k, 0, k.l, -.26, 0), y0, KIRIS, t, { ad: 'duz' }); E.dizi('halka', [on(k, k.l, -.13), on(k, 0, -.13)], 2.0, { zemin: () => y0 - .3 }); { const q = cikma(k, .05, k.l - .05, -1.25, -.4); Y.duzler(q, y0 - .8, y0 + .13, hex('#4f6b37'), t, { ad: 'cit', h0: 3 }); Y.yatay(q, y0 + .13, hex('#5d7a40'), t, { ad: 'cit' }); } }
    for (let i = 0; i <= n; i++) ayak(k, i * k.l / n, i === 0 ? sol : i === n ? sag : .26, y1 + .01);
    if (delik) for (let i = 0; i < n * 2; i++) { const u = r() * k.l, y = y0 - .35 - r() * .7; Y.duz({ ...k, a: on(k, u, .006), b: on(k, u + .09, .006), l: .09 }, y, y + .055, hex('#4b4a46'), t); }
    Y.ucgen([on(k, 0, 0)[0], dip, -on(k, 0, 0)[1]], [on(k, k.l, 0)[0], dip, -on(k, k.l, 0)[1]], [on(k, k.l, 0)[0], ust, -on(k, k.l, 0)[1]], [on(k, 0, 0)[0], dip, -on(k, 0, 0)[1]], [on(k, k.l, 0)[0], ust, -on(k, k.l, 0)[1]], [on(k, 0, 0)[0], ust, -on(k, 0, 0)[1]]); return k;
  };
  const N = (s, o = 7.95) => { const c = H.rota.nokta(s, o); return [c.x, c.y]; }, B = [[31.2, 389.3], [37.2, 386.7], [42.5, 384.4], [47.9, 382], [53.1, 379.8]];
  bolum(B[0], B[1], 64.25, 1, { sarmasik: 1 }); bolum(B[1], B[3], 65.45, 2, { sag: .4 }); bolum(B[3], B[4], 66.15, 1, { sag: .3 });
  // basamaktan sürgülü kapıya: beş gömük pano, kalın beton ayak
  { const L = [B[4], N(5917.6, 7.95), N(5903.6, 7.95)]; bolum(L[0], L[1], 68.05, 3, { sol: .55, kb: .6 }); bolum(L[1], L[2], 68.05, 2, { kb: .6 }); const k = kenarlar([N(5903.7), N(5902)])[0], q = cikma(k, 0, k.l, -1.25, .34), [d] = Y.yer(q); Y.duzler(q, d - .5, 68.1, BETON, t, { ad: 'bdvar' }); Y.yatay(q, 68.1, KIRIS, t, { ad: 'duz' }); Y.kalip(q, d, 68.1); }
  // siyah sürgülü kapı: altta ve üstte düşey lamalar, arada halkalı bant
  { const a = N(5901.9, 8.1), b = N(5897.6, 8.1), z = Math.max(h(a), h(b)) - .02, k = kenarlar([a, b])[0], S = hex('#1d1f22'), KL = hex('#26292d'), kut = (u0, u1, e0, e1, y0, y1, c) => Y.kutle(cikma(k, u0, u1, e0, e1), y0, y1, c, t, { alt: 1 }); for (const y of [.08, 1.16, 1.7, 2.24]) kut(0, k.l, -.05, .05, z + y, z + y + .07, S); for (const u of [0, k.l - .09]) kut(u, u + .09, -.05, .05, z + .05, z + 2.31, S); const m = Math.round(k.l / .3); for (let i = 0; i < m; i++) { const u = .1 + i * (k.l - .2) / m, w = (k.l - .2) / m - .035; kut(u, u + w, -.02, .02, z + .15, z + 1.16, KL); kut(u, u + w, -.02, .02, z + 1.77, z + 2.24, KL); } E.dizi('halka', [on(k, k.l, 0), on(k, 0, 0)], 2.0, { zemin: () => z + .93, s: [.8, .82] }); kut(-.3, k.l + .3, -.16, .16, z - .3, z + .06, hex('#7d7b76')); Y.kalip(cikma(k, 0, k.l, -.05, .05), z, z + 2.3);
    const q = cikma(k, .3, k.l + 2.4, -3.1, -1.5); Y.duzler(q, z - .3, z + 3.2, hex('#6f8f46'), t, { ad: 'cit', h0: 3 }); Y.yatay(q, z + 3.2, hex('#7fa052'), t, { ad: 'cit' }); }
  // kapıdan araç girişine: yokuşla basamaklanan panolar, aralarında çift ayak
  { let s = 5897.2; for (const [w, n] of [[3.9, 1], [5.7, 1], [5.7, 1], [5.7, 1], [5.7, 1], [5.7, 1], [5.7, 1], [5.2, 1], [3.8, 1]]) { const a = N(s), b = N(s - w + .5); bolum(a, b, h(b) + 1.98, n, { sol: .42, sag: .42, kb: .46, yr: .5 }); s -= w; } ayak(kenarlar([N(5897.6), N(5897)])[0], .25, .55, h(N(5897.2)) + 2.1); }
  // araç girişi: iki krem ayak, üstte tabela, yanında beyaz bekçi kulübesi ve kalın beton uç ayak
  { const a = N(5850.6, 8.1), b = N(5843.4, 8.1), k = kenarlar([a, b])[0], z = Math.max(h(a), h(b)), q = cikma(k, .2, k.l - .2, -.2, .2); Y.kutle(q, z + 3.5, z + 4.75, BEYAZ, t, { alt: 1 }); P.as('kapi', { ...k, a: on(k, 0, .2), b: on(k, k.l, .2) }, k.l / 2, z + 3.56, 6.6, 1.1); for (const u of [.45, k.l - .45]) { const c = cikma(k, u - .28, u + .28, -.28, .28); Y.kutle(c, z - .7, z + 3.5, KREM, t); Y.kalip(c, z - .6, z + 4.6); } const c = cikma(k, k.l - 3.4, k.l - .9, -5.6, -2.4); Y.kutle(c, z - .5, z + 2.7, hex('#eeefec'), t); Y.kutle(cikma(k, k.l - 3.1, k.l - 1.2, -2.42, -2.36), z + .95, z + 2.1, hex('#2b3338'), t); Y.kutle(cikma(k, k.l - 3.8, k.l - .5, -6, -1.9), z + 2.7, z + 2.95, hex('#3b3f43'), t, { alt: 1 }); Y.kalip(c, z, z + 2.9); ayak(kenarlar([N(5843), N(5842)])[0], .5, .8, h(N(5842.5)) + 2.7, -.5, .45); }
}
export function universite(Y, t, P, G) { halka(Y, t, G); tabela(Y, t, P); ekYapi(Y, t); duvarlar(Y, t, P); }
// çarpışma ve yayalar için duvar çizgisi (yama_dilmenler.js)
export const DUVAR = { tabela: TAB, bati: [[31.2, 389.3], [37.2, 386.7], [42.5, 384.4], [47.9, 382], [53.1, 379.8]] };
