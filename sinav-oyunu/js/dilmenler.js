// Dilmenler Caddesi'nin ikinci göbeği ve çevresi, kullanıcının üç sokak görüntüsünden (Eylül 2025): taş kuleli camlı plaza ve ön alanı, beyaz ızgaralı blok,
// kıvrık köşeli gri yapı, cam ortalı beyaz iş merkezi, arduvaz blok, iskeledeki yapı, mavi şeritli kule; kapalı kuzey yolunda beton bariyerler, sac ve
// baskılı perde, şantiye kabinleri. Firma adı, plaka ve kişi yoktur; levha yazıları genel ifadelerdir. Yerler fotoğraflardan metre metre çözüldü.
import * as THREE from '../vendor/three.module.min.js';
import { hex, kenarlar, parca, otele, taban, AK, BEYAZ, uz, ort, bol, aks, otur, on, cikma } from './cephe.js';
import { kat, tepe, dilim } from './cadde.js';
import { renkli, kutuG } from './arac.js';
import { rs } from './doku.js';
const TAS = hex('#bfaa8c'), KUSAK = hex('#8f8478'), KOYU = hex('#26292d'), CATI = hex('#a9a59b');
// k yüzünün e metre önünde, u0..u1 arası
const yuzey = (k, u0, u1, e) => ({ ...k, a: on(k, u0, e), b: on(k, u1, e), l: u1 - u0 });
const saydam = (Y, a, b, z0, z1, h) => { const S = Y.saydam ??= []; for (const [q, y] of [[a, z0], [b, z0], [b, z1 ?? z0 + h], [a, z0], [b, z1 ?? z0 + h], [a, z1 ?? z0 + h]]) S.push(q[0], y, -q[1]); };
// iki yüzlü üçgenler: palmiye yaprağı gibi ince parçalar için
const ciftYuz = (P, renk) => { const Q = []; for (let i = 0; i < P.length; i += 9) { const [a, b, c] = [P.slice(i, i + 3), P.slice(i + 3, i + 6), P.slice(i + 6, i + 9)]; Q.push(...a, ...b, ...c, ...a, ...c, ...b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.computeVertexNormals(); return renkli(g, renk); };
const koy = (G, L, x, y, z, th) => { for (const g of L) { g.rotateY(th); g.translate(x, z, -y); G.push(g); } };

// ---- yapılar
// bej taş ve ayna cam plaza: taş kolonlu dükkân katı, camlı teras, yedi cam kat, doğu yüzünde bir kat daha yüksek taş kule
function plaza(Y, p, t, P) {
  const [dip, z0] = otur(Y, p, hex('#bdb9b0')), K = kenarlar(p), zv = z0 + 5.5, zk = zv + 2.9, F = 4.3, n = 7, q = otele(p, -1.7), Q = kenarlar(q), zp = zk + n * F - 1, zt = zk + 35.4, T0 = 8.1, T1 = 23.5, W = T1 - T0;
  K.forEach((k, i) => { const m = Math.max(2, Math.round(k.l / 6.6)); bol(Y, k, z0, zv, [[k.l, 'vitrin', m * 2, 1, i]], t); for (let j = 0; j <= m; j++) { const u = j * k.l / m; Y.kutle(cikma(k, Math.max(-.16, u - .42), Math.min(k.l + .16, u + .42), -.2, .16), z0 - .1, zv, TAS, t, { ad: 'karo' }); } });
  Y.silme(p, zv, zk, .42, TAS, t, { ad: 'karo' }); Y.duzler(otele(p, .435), zv + 1.36, zv + 1.5, KOYU, t); Y.yatay(p, zk, CATI, t); { const r = otele(p, .3); for (const k of kenarlar(r)) { saydam(Y, k.a, k.b, zk, null, 1.1); Y.duz(yuzey(k, 0, k.l, .02), zk, zk + .1, KUSAK, t); } }
  // ayna cam alt katlarda karşıdaki koyu ağaçları, yukarıda göğü yansıtır
  const cam = (k, u0, u1) => { for (let i = 0; i < n; i++) { const w = [.42, .52, .8, .94, 1, 1, .96][i]; Y.hucre(parca(k, u0, u1), zk + i * F, zk + i * F + F, 'ayna', Math.max(1, Math.round((u1 - u0) / 1.1)), 1, [w * .93, w, w], t, { h0: 8, kv: i }); } }; for (const i of [0, 2, 3]) cam(Q[i], 0, Q[i].l); cam(Q[1], 0, T0 + .2); cam(Q[1], T1 - .2, Q[1].l);
  for (let i = 1; i < n; i++) for (const [a, b] of [[-1, -.6], [-.44, -.04]]) Y.silme(q, zk + i * F + a, zk + i * F + b, .1, KUSAK, t);
  { const r = [q[0], ort(q[1], q[0], .5 / uz(q[0], q[1])), ort(q[1], q[2], .5 / uz(q[1], q[2])), q[2], q[3]]; Y.silme(r, zp, zp + 2.2, .42, KUSAK, t, { ad: 'karo' }); Y.duzler(otele(r, .435), zp + 1.05, zp + 1.12, KOYU, t); Y.yatay(q, zp + 1.7, CATI, t); }
  // taş kule: iki sıra küçük pencere, ortada tek parça cam şerit
  const s = cikma(Q[1], T0, T1, -8, .5), S = kenarlar(s), f = S[0]; Y.duzler(s, zk, zt, TAS, t, { ad: 'karo', h0: 8 }); Y.silme(s, zt - .1, zt + .45, .1, KUSAK, t); Y.yatay(s, zt + .2, CATI, t);
  for (let j = 0; j < 8; j++) for (const u of [.225, .8]) { const y = zk + j * F + 1.8; Y.hucre(yuzey(f, u * W - .95, u * W + .95, .03), y, y + 1.08, 'white', 2.54 / 3.3, 1.62 / 3.1, AK, t + j * 5, { ku: .38 / 3.3 + 2 * j, kv: .82 / 3.1 }); }
  { const u = .51 * W; Y.hucre(yuzey(f, u - 1.36, u + 1.36, .05), zk + .1, zt - 1.6, 'glass', 1, 10, hex('#a9c3c9'), t, { h0: 8 }); for (const v of [u - 1.4, u + 1.4]) Y.kutle(cikma(f, v - .05, v + .05, 0, .14), zk, zt - 1.55, hex('#6f7f84'), t); }
  for (const [u, v] of [[.16, .3], [.4, .62], [.62, .34], [.84, .7]]) { const c = ort(ort(s[3], s[2], u), ort(s[0], s[1], u), 1 - v); Y.kutle(taban(c[0], c[1], .2, 2.3, 1.5), zt + .2, zt + 1.55, hex('#3f4346'), t); }
  // giriş, ad harfleri, kiralık afişleri
  Y.hucre(yuzey(K[1], 19.6, 22.3, .06), z0, z0 + 3.7, 'lamel', 5, 1, AK, t); Y.kutle(cikma(K[1], 19.2, 22.7, .05, 1.5), z0 + 3.7, z0 + 3.95, KOYU, t, { alt: 1 }); P.as('plaza', K[1], 26.2, zv + .3, 5.4, 1.35, .46); P.as('kiralik', K[1], 11.6, z0 + 3.55, 5.3, 1.32, .2); P.as('kiralik', K[0], K[0].l - 3.4, z0 + 3.55, 4.2, 1.05, .2);
  Y.kalip(p, dip - 1, zk); Y.kalip(q, zk, zp + 2.2); Y.kalip(s, zp, zt + .45);
  // güney yüzünün önünde açık renkli sahanlık ve koyu basamaklar
  { const k = K[0], e = 2.6; Y.kutle(cikma(k, 6, k.l - .6, 0, e), dip - 1, z0 + .02, hex('#c9c7c0'), t); for (let i = 0; i < 5; i++) Y.kutle(cikma(k, k.l - 11 + i * .1, k.l - .8 - i * .1, e + i * .36, e + (i + 1) * .36), dip - 1, z0 - .16 * (i + 1), i % 2 ? hex('#3c4045') : hex('#2c3035'), t); }
}
// beyaz beton ızgara: yedi metrelik açıklıklar, gömük koyu pencere bantları, çatı kenarında küçük kutular
function beyazIzgara(Y, p, t) {
  const [dip, z0] = otur(Y, p, hex('#8d8a83')), c = hex('#ecebe6'), n = 9, F = 3.8, z1 = kat(Y, p, z0, n, F, 'izgara', t, { ak: 7 }); Y.silme(p, z1 - .02, z1 + 1.1, .06, c, t, { ad: 'karo' }); Y.yatay(p, z1 + .5, CATI, t); for (const k of kenarlar(p)) for (let m = Math.round(k.l / 7), i = 0; i < m; i++) Y.kutle(cikma(k, (i + .5) * k.l / m - .35, (i + .5) * k.l / m + .35, -.7, .1), z1 + 1.1, z1 + 1.6, hex('#33373c'), t);
  const i = otele(p, -5); Y.kutle(i, z1, z1 + 3.4, hex('#b4b7b8'), t, { ad: 'komur' }); Y.kalip(p, dip - 1, z1 + 1.1);
}
// açık gri panelli, köşesi yuvarlak yapı: her katta köşeye doğru sivrilen pencere bandı
function kivrik(Y, p, t) {
  const c = hex('#d9dbda'), n = 9, F = 4.2, i0 = p.reduce((b, q, i) => q[0] - q[1] * .55 > p[b][0] - p[b][1] * .55 ? i : b, 0), N = p.length, a = p[(i0 + N - 1) % N], q = p[i0], b = p[(i0 + 1) % N], R = 3.2, u = ort(q, a, R / uz(q, a)), v = ort(q, b, R / uz(q, b)), Q = []; for (let i = 0; i < N; i++) if (i === i0) for (let j = 0; j <= 6; j++) { const w = j / 6; Q.push(ort(ort(u, q, w), ort(q, v, w), w)); } else Q.push(p[i]);
  const [dip, z0] = otur(Y, Q, hex('#a7a8a5')), z1 = z0 + n * F + 1.6; Y.duzler(Q, z0, z1, c, t, { ad: 'karo' }); Y.teras(Q, z1, .5, c, t); { const i = otele(Q, -4.5); Y.kutle(i, z1, z1 + 3, hex('#b8bbbb'), t); } Y.kalip(Q, dip - 1, z1 + .5);
  const bant = (k, ters) => { if (k.l < 9) return; const L = k.l, U = u => ters ? L - u : u, sir = ters ? A => A.slice().reverse() : A => A; for (let j = 0; j < n; j++) { const y = z0 + j * F + 3.3, h = 2.1, D = [[3, 0], [9, -h], [L - 1, -h], [L - 1, 0]]; Y.egik(sir(D.map(([x, z]) => [...on(k, U(x), .04), y + z])), sir(D.map(([x, z]) => [U(x), z + h])), hex('#51606a'), t, { ad: 'glass' }); Y.egik(sir([[3, .16], [3, 0], [L - 1, 0], [L - 1, .16]].map(([x, z]) => [...on(k, U(x), .06), y + z])), sir([[3, .2], [3, 0], [L - 1, 0], [L - 1, .2]].map(([x, z]) => [U(x), z])), hex('#8f9496'), t); } };
  { const k = kenarlar(Q).find(k => uz(k.b, u) < .1); if (k) for (let j = 0; j < n; j++) { const y = z0 + j * F + 3.4; Y.kutle([on(k, .1, 1.1), on(k, k.l - 5.2, 1.1), on(k, k.l - 3.1, .75), on(k, k.l - 1.2, 0), on(k, .1, 0)], y, y + 2, c, t, { ad: 'karo', alt: 1 }); } }
  kenarlar(Q).forEach(k => { if (uz(k.a, v) < .1) bant(k, 0); else if (uz(k.b, u) < .1) bant(k, 1); else if (k.l > 14) for (let j = 0; j < n; j++) Y.hucre(yuzey(k, 1, k.l - 1, .04), z0 + j * F + 1.2, z0 + j * F + 3.3, 'glass', aks(k), .68, hex('#51606a'), t, { kv: .31 }); });
}
// üç parçalı iş merkezi: iki beyaz panelli kanat, ortada koyu çerçeveli mavi cam, üstünde basık beşik çatı; dış alt köşeler camlı
function ucParca(Y, p, t) {
  const [dip, z0] = otur(Y, p), n = 8, F = 4, z1 = z0 + n * F, c = hex('#fbfaf6'), M = hex('#4f6d7c'), g = hex('#5f5b55'); kenarlar(p).forEach(k => {
    if (Math.abs(k.n[0]) < .6) { bol(Y, k, z0, z1, [[k.l, 'kucuk', aks(k), n, 0, 0, c]], t); return; } const w = k.l * .29, m = k.l - 2 * w, a = 3 * F; for (const [u, d] of [[0, 1], [k.l - w, 0]]) { Y.hucre(parca(k, u, u + w), z0 + a, z1, 'kucuk', 2, n - 3, c, t); const s = d ? [u, u + w / 2] : [u + w / 2, u + w], r = d ? [u + w / 2, u + w] : [u, u + w / 2]; Y.hucre(parca(k, ...s), z0, z0 + a, 'teal', 1.5, 3, hex('#3d626e'), t); Y.hucre(parca(k, ...r), z0, z0 + a, 'kucuk', 1, 3, c, t); }
    Y.duz(parca(k, w, w + m), z0, z1, g, t, { ad: 'karo' }); Y.hucre(yuzey(k, w + .1, w + 1.7, .04), z0, z1, 'blue', .5, n, M, t); Y.hucre(yuzey(k, k.l - w - 1.7, k.l - w - .1, .04), z0, z1, 'blue', .5, n, M, t); for (const u of [w + 1.8, k.l - w - 3.9]) Y.kutle(cikma(k, u, u + 2.1, 0, .5), z0, z1 + 1, g, t); Y.hucre(yuzey(k, w + 3.9, k.l - w - 3.9, .1), z0, z1 - 2.4, 'blue', 3, n - .6, M, t);
  });
  Y.teras(p, z1, 1, c, t); const K = kenarlar(p), i = K.findIndex(k => k.n[0] > .7), k = K[i < 0 ? 0 : i], w = k.l * .24, D = uz(p[1], p[2]) > k.l ? k.l : K[(K.indexOf(k) + 1) % 4].l, [a, b, m] = [on(k, w, .5), on(k, k.l - w, .5), on(k, k.l / 2, .5)], [a1, b1, m1] = [on(k, w, -D), on(k, k.l - w, -D), on(k, k.l / 2, -D)], y = z1 + 1, h = y + 3.2, e = hex('#4d5054');
  Y.egik([[...a, y - 1.2], [...b, y - 1.2], [...b, y], [...m, h], [...a, y]], [[0, 0], [k.l - 2 * w, 0], [k.l - 2 * w, 1.2], [k.l / 2 - w, 4.4], [0, 1.2]], g, t); Y.egik([[...a, y], [...m, h], [...m1, h], [...a1, y]], [[0, 0], [0, 7], [D, 7], [D, 0]], e, t); Y.egik([[...m, h], [...b, y], [...b1, y], [...m1, h]], [[0, 7], [0, 0], [D, 0], [D, 7]], e, t); Y.kalip(p, dip - 1, z1 + 2.4);
}
// arduvaz rengi yüksek kütle, önünde siyah camlı alçak blok
function arduvaz(Y, p, t) {
  const [dip, z0] = otur(Y, p), c = hex('#6f7480'), z1 = kat(Y, p, z0, 10, 3.6, 'kucuk', t, { c }), z2 = kat(Y, otele(p, -.5), z1, 1, 3.4, 'glass', t, { c: hex('#8fa6ad') }); Y.silme(p, z2 - .1, z2 + .7, .2, hex('#5b6168'), t, { ad: 'komur' }); Y.yatay(p, z2 + .4, CATI, t); Y.kalip(p, dip - 1, z2 + .7);
  const k = kenarlar(p).reduce((a, k) => k.n[0] > a.n[0] ? k : a), q = cikma(k, -7, k.l * .72, .2, 19), [d, g] = otur(Y, q), z3 = kat(Y, q, g, 7, 3.7, 'glass', t, { c: hex('#3f4c52') }); Y.silme(q, z3 - .1, z3 + 1, .2, hex('#3b4046'), t, { ad: 'komur' }); Y.yatay(q, z3 + .6, CATI, t); Y.kalip(q, d - 1, z3 + 1); Y.kutle(cikma(kenarlar(q)[0], kenarlar(q)[0].l * .66, kenarlar(q)[0].l * .8, -.3, .5), g, z3 + 1, hex('#5b5f63'), t);
}
// yapımı süren beyaz bina: doğu yüzü boydan boya iskele kafesi
function iskele(Y, p, t) {
  const [dip, z0] = otur(Y, p), n = 10, F = 3.3, c = hex('#f3f1ec'), z1 = z0 + n * F; for (const k of kenarlar(p)) if (k.n[0] > .7) { Y.hucre(parca(k, 0, k.l * .8), z0, z1 + 1.4, 'grid2', k.l * .8 / 2.2, (z1 + 1.4 - z0) / 2.1, hex('#d9d6bd'), t); bol(Y, parca(k, k.l * .8, k.l), z0, z1, [[k.l * .2, 'delik', 4, n, 0, 0, c]], t); } else bol(Y, k, z0, z1, [[k.l, 'delik', aks(k, 1.65), n, 0, 0, c]], t); tepe(Y, p, z1, t, { c, ic: 5 }); Y.kalip(p, dip - 1, z1 + 1.2);
}
// beyaz kule: her yüzünde boydan boya mavi şerit, iki yanında küçük pencereler
function mavili(Y, p, t) {
  const [dip, z0] = otur(Y, p), n = 21, F = 3.75, z1 = z0 + n * F, c = hex('#ffffff'), m = hex('#2f6fc4'); for (const k of kenarlar(p)) { const dar = k.l < 22, a = dar ? .36 : .44, b = dar ? .66 : .73; bol(Y, k, z0, z1, [[k.l * a, 'kucuk', dar ? 1 : 3, n, 0, 0, c], [k.l * (b - a), 'duz', 2, n * 2, 0, 0, m], [k.l * (1 - b), 'kucuk', dar ? 1 : 2, n, 0, 0, c]], t); Y.hucre(yuzey(k, k.l * (a + b) / 2 - .5, k.l * (a + b) / 2 + .5, .04), z0 + 3, z1 - 2, 'mavi', .6, n, AK, t); }
  Y.silme(p, z1 - .1, z1 + 1.3, .12, c, t); Y.yatay(p, z1 + .7, CATI, t); const i = otele(p, -4); Y.kutle(i, z1, z1 + 3.4, hex('#dfe3e5'), t); Y.kalip(p, dip - 1, z1 + 1.3);
}
// duvarın ardındaki kırma çatılı ev
function ev(Y, p, t) { const [dip, z0] = otur(Y, p), z1 = kat(Y, p, z0, 2, 3.1, 'apt1', t, { c: hex('#e9ddc6') }), q = Y.kirma(p, z1 + .05, .55, '#b3a088', t); Y.kutle(taban((q.R0[0] + q.R1[0]) / 2 + 1, (q.R0[1] + q.R1[1]) / 2, 0, .8, .8), z1 + q.h * .6, z1 + q.h + 1.1, hex('#a9583f'), t); Y.kalip(p, dip - 1, z1); }
// iki katlı şantiye kabinleri: açık gri panel mavi çerçeve, kömür panel yeşil çerçeve
function kabin(Y, p, t, P, G) {
  const z = Y.H.h((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2) + .15, H = 5.9, s = .52, renk = [['#d3d8da', '#2f7fb5', 0, s, '#2f7fb5'], ['#3a4147', '#4a7a48', s + .012, 1, '#7d868a']]; for (const [duvar, demir, u0, u1, ara] of renk) {
    const q = dilim(p, u0, u1, 0, 1), K = kenarlar(q); Y.kutle(q, z, z + H, hex(duvar), t, { ad: 'karo' }); const sr = (a, b, y0, y1, w) => { const g = kutuG(uz(a, b) + w, y1 - y0, w, 0, 0, 0, demir); g.rotateY(Math.atan2(b[1] - a[1], b[0] - a[0])); g.translate((a[0] + b[0]) / 2, (y0 + y1) / 2, -(a[1] + b[1]) / 2); G.push(g); };
    for (const k of K) for (const [y0, y1] of [[0, .16], [2.72, 3.02], [H - .18, H + .02]]) sr(k.a, k.b, z + y0, z + y1, .13); for (const k of K) for (const v of k.l > 7 ? [0, .33, .67] : [0, .5]) { const c = on(k, k.l * v, v ? .03 : 0), e = v ? .06 : .17; G.push(kutuG(e, H, e, c[0], z + H / 2, -c[1], v ? ara : demir)); }
    Y.kalip(q, z - 1, z + H);
  }
  { const k = kenarlar(p)[0], c = on(k, k.l * .8, .35); for (const [a, r, y] of [[0, .05, 1.4], [.5, .05, 1.1]]) { const g = new THREE.CylinderGeometry(r, r, y * 2, 8), d = on(k, k.l * .8 + a, .35); g.translate(d[0], z + 1.9 + y, -d[1]); G.push(renkli(g, '#c9cdce')); } G.push(kutuG(.75, .1, .1, c[0] + .2, z + 4.1, -c[1], '#c9cdce')); }
}
// alçak şantiye yapısı: beyaz duvar, mavi sac beşik çatı
function barinak(Y, p, t) {
  const z0 = Y.yer(p)[1], z1 = z0 + 2.6, q = otele(p, .5), m = hex('#3a62c4'), a = ort(q[1], q[2], .5), b = ort(q[3], q[0], .5), h = z1 + 1.15, L = uz(q[0], q[1]), W = uz(q[1], q[2]) / 2; Y.duzler(p, Y.yer(p)[0] - .5, z1, BEYAZ, t, { ad: 'karo' }); Y.egik([[...q[0], z1], [...q[1], z1], [...a, h], [...b, h]], [[0, 0], [L, 0], [L, W], [0, W]], m, t); Y.egik([[...q[2], z1], [...q[3], z1], [...b, h], [...a, h]], [[0, 0], [L, 0], [L, W], [0, W]], m, t); for (const [c, d, e] of [[q[1], q[2], a], [q[3], q[0], b]]) Y.egik([[...c, z1], [...d, z1], [...e, h]], [[0, 0], [2 * W, 0], [W, 1.15]], BEYAZ, t); Y.kalip(q, z0, z1 + .4);
}
export const DILMENLER = { plaza, beyazIzgara, kivrik, ucParca, arduvaz, iskele, mavili, ev, kabin, barinak };

// ---- yazılı yüzeyler (Pano dokusunun boş alt kısmı)
export function dilmenlerPano(P, metin) {
  P.ciz('perde', 0, 720, 1024, 192, (x, w, h) => {      // baskılı şantiye perdesi: yan yana yedi pano
    const S = [0, 118, 306, 532, 662, 790, 924, 1024], F = ['#4f9be2', '#cfd6cf', '#5360c2', '#4a94e4', '#5a59bd', '#4b98e6', '#5d57bb'], kesit = (f, ...q) => { x.fillStyle = f; x.beginPath(); for (const [a, b] of q) x.lineTo(a, b); x.fill(); }; F.forEach((f, i) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, f); g.addColorStop(1, i === 1 ? '#aeb9b4' : f); x.fillStyle = g; x.fillRect(S[i], 0, S[i + 1] - S[i], h); });
    kesit('#eef3f7', [0, 40], [70, 0], [118, 0], [46, 192], [0, 192]); kesit('#3a78cc', [30, 192], [74, 70], [104, 70], [66, 192]); kesit('#8b9793', [118, 192], [118, 120], [200, 70], [306, 110], [306, 192]); for (const [a, b, e] of [[212, 128, 54], [212, 128, 42]]) { x.fillStyle = e > 50 ? '#dfe5e2' : '#3c4a4f'; x.beginPath(); x.arc(a, b, e, Math.PI, 0); x.lineTo(a + e, 192); x.lineTo(a - e, 192); x.fill(); } kesit('#c94a3d', [118, 176], [306, 168], [306, 192], [118, 192]);
    ['MAHMUTBEY', 'BAHÇEŞEHİR', 'ESENYURT'].forEach((s, i) => metin(x, s, 334, 38 + i * 48, 48, '#ffffff', 176)); kesit('#8fbff2', [532, 192], [600, 120], [662, 192]); metin(x, 'METRO', 552, 40, 40, '#ffffff', 96); metin(x, 'HATTI', 552, 78, 30, '#ffffff', 70); x.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 3; i++) x.fillRect(684, 40 + i * 20, 84 - i * 18, 8); metin(x, 'ŞANTİYE', 806, 34, 32, '#ffffff', 104); metin(x, 'ALANI', 806, 66, 32, '#ffffff', 80); x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(946, 44, 56, 8); x.fillStyle = 'rgba(12,20,50,.22)'; for (const a of S.slice(1, 7)) x.fillRect(a - 1, 0, 3, h); });
  P.ciz('kiralik', 0, 912, 384, 96, (x, w, h) => { x.fillStyle = '#f5f5f2'; x.fillRect(0, 0, w, h); metin(x, 'KİRALIK DÜKKÂN', 16, h / 2 + 4, 66, '#c4342c', w - 32); });
  P.ciz('plaza', 384, 912, 192, 48, (x, w, h) => { x.clearRect(0, 0, w, h); metin(x, 'PLAZA', 6, h / 2 + 3, 50, '#f4f2ec', w - 12); });
  P.ciz('ilan1', 384, 960, 96, 56, (x, w, h) => { x.fillStyle = '#f7f7f4'; x.fillRect(0, 0, w, h); x.fillStyle = '#28489a'; x.fillRect(5, 6, 9, h - 12); metin(x, 'DİKKAT', 22, 16, 19, '#c8291f', 66); metin(x, 'ŞANTİYE ALANI', 22, 34, 14, '#28489a', 66); metin(x, 'GİRMEK YASAKTIR', 22, 47, 11, '#c8291f', 66); });
  P.ciz('ilan2', 480, 960, 96, 56, (x, w, h) => { x.fillStyle = '#f7f7f4'; x.fillRect(0, 0, w, h); metin(x, 'BARET TAKINIZ', 8, 20, 15, '#2b3036', 80); metin(x, 'ARAÇ ÇIKIŞI', 8, 40, 15, '#2b3036', 80); });
  P.ciz('dilok', 576, 912, 256, 112, (x, w, h) => { x.fillStyle = '#e9ecec'; x.fillRect(0, 0, w, h); x.fillStyle = '#1f3f94'; x.fillRect(5, 5, w - 10, 44); metin(x, 'Mahmutbey', 58, 29, 36, '#fff', w - 74, '600'); metin(x, 'Güneşli', 58, 80, 40, '#15181b', w - 74, '600'); for (const [y, f] of [[27, '#fff'], [79, '#15181b']]) { x.fillStyle = f; x.beginPath(); for (const [a, b] of [[-1, 0], [.05, -.85], [.05, -.3], [1, -.3], [1, .3], [.05, .3], [.05, .85]]) x.lineTo(32 + a * 17, y + b * 17); x.fill(); } });
  P.ciz('afis', 832, 912, 192, 112, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#5647a8'); g.addColorStop(1, '#2f66c4'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 4; i++) x.fillRect(12, 12 + i * 24, 58 - i * 6, 11); x.fillStyle = 'rgba(210,228,250,.6)'; x.beginPath(); x.arc(136, 60, 38, 0, 7); x.fill(); });
}

// ---- küçük parçalar
// uzun beton bariyerin (New Jersey) yarısı ak, yarısı sarı; altında forklift boşlukları
function bariyer(G, x, y, z, th, r) {
  const L = [], yari = (x0, x1, renk) => { const s = new THREE.Shape(); for (const [a, b] of [[-.3, 0], [.3, 0], [.3, .1], [.17, .36], [.09, .93], [-.09, .93], [-.17, .36], [-.3, .1]]) s.lineTo(a, b); const g = new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x0, 0, 0); L.push(renkli(g, renk)); }, a = ['#c9c6bb', '#d2cfc6', '#bfbcb1'][r() * 3 | 0], b = ['#cda95c', '#c8a357', '#d2b069'][r() * 3 | 0]; yari(-.82, 0, b); yari(0, .82, a);
  for (const u of [-.42, .42]) for (const e of [-1, 1]) L.push(kutuG(.3, .1, .02, u, .05, e * .3, '#2a2825')); for (const e of [-1, 1]) for (let i = 0; i < 9; i++) { const y = .12 + r() * .7, g = kutuG(.05 + r() * .2, .03 + r() * .1, .012, 0, 0, 0, ['#4c4a45', '#7d786c', '#34332f', '#8f8a7d'][i % 4]); g.rotateX(-e * (y < .36 ? .46 : .14)); g.translate(.08 + r() * .62, y, e * ((y < .36 ? .3 - (y - .1) * .5 : .17 - (y - .36) * .14) + .004)); L.push(g); } koy(G, L, x, y, z, th + (r() - .5) * .16);
}
// dört tekerlekli galvaniz çöp konteyneri
function konteyner(G, x, y, z, th, renk = '#9aa0a1') {
  const L = [], P = [], [a, b, h0, h1] = [.68, .52, .22, 1.18], k = [[-a * .86, h0, -b * .82], [a * .86, h0, -b * .82], [a * .86, h0, b * .82], [-a * .86, h0, b * .82], [-a, h1, -b], [a, h1, -b], [a, h1, b], [-a, h1, b]]; for (const [i, j, m, n] of [[3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4], [0, 1, 2, 3]]) P.push(...k[i], ...k[j], ...k[m], ...k[i], ...k[m], ...k[n]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); L.push(renkli(g, renk));
  L.push(kutuG(2 * a + .08, .07, 2 * b + .08, 0, h1, 0, '#7f8687')); { const c = new THREE.CylinderGeometry(b + .02, b + .02, 2 * a, 14, 1, false, 0, Math.PI); c.rotateZ(Math.PI / 2); c.scale(1, .42, 1); c.rotateX(0); c.translate(0, h1 + .03, 0); L.push(renkli(c, '#8b9293')); } for (const u of [-.45, 0, .45]) for (const e of [-1, 1]) { const q = kutuG(.045, .86, .03, u, .72, e * b * .94, '#868d8e'); L.push(q); } for (const u of [-.5, .5]) for (const e of [-.36, .36]) { const c = new THREE.CylinderGeometry(.1, .1, .05, 10); c.rotateX(Math.PI / 2); c.translate(u, .1, e); L.push(renkli(c, '#1d1f20')); L.push(kutuG(.09, .1, .09, u, .2, e, '#5a6061')); } koy(G, L, x, y, z, th);
}
// yelpaze yapraklı palmiye
function palmiye(G, x, y, z, h, tohum) {
  const r = rs(tohum), L = [], g = new THREE.CylinderGeometry(.13, .2, h, 9, 5); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = p.getY(i) + h / 2, f = 1 + .12 * Math.sin(q * 11); p.setXYZ(i, p.getX(i) * f + Math.sin(q * .6) * .06, q, p.getZ(i) * f); } } g.computeVertexNormals(); L.push(renkli(g, '#6d5a47')); const T = [[], [], []], n = 21, v = (a, b, c) => [a[0] + b[0] * c, a[1] + b[1] * c, a[2] + b[2] * c];
  for (let i = 0; i < n; i++) { const f = i * 2.39996 + r() * .3, e = 1.15 - 1.95 * i / n + (r() - .5) * .2, c = Math.cos(e), s = Math.sin(e), d = [Math.cos(f) * c, s, Math.sin(f) * c], yan = [-Math.sin(f), 0, Math.cos(f)], ust = [-Math.cos(f) * s, c, -Math.sin(f) * s], k = [Math.sin(h * .6) * .06, h - .05, 0], sap = .62 + r() * .2, o = v(k, d, sap), P = T[i % 3], m = 11; P.push(...v(k, yan, -.02), ...v(k, yan, .02), ...o); for (let j = 0; j < m; j++) { const a = (j / (m - 1) - .5) * 2.5, R = (.95 + r() * .12) * (1 - .22 * Math.abs(a) / 1.25), yo = a => v(v([0, 0, 0], d, Math.cos(a)), yan, Math.sin(a)), u0 = yo(a - .115), u1 = yo(a + .115), uc = v(yo(a), ust, -.16 - .1 * r()); P.push(...o, ...v(o, u0, R * .56), ...v(o, u1, R * .56), ...v(o, u0, R * .56), ...v(o, uc, R), ...v(o, u1, R * .56)); } }
  T.forEach((P, i) => L.push(ciftYuz(P, ['#5f7f3a', '#4c6c30', '#7a9146'][i]))); { const P = []; for (let i = 0; i < 9; i++) { const f = i * .7, a = [Math.cos(f) * .17, h - .25, Math.sin(f) * .17], b = [Math.cos(f + .5) * .17, h - .25, Math.sin(f + .5) * .17]; P.push(...a, ...b, Math.cos(f + .25) * .3, h - 1.15 - r() * .3, Math.sin(f + .25) * .3); } L.push(ciftYuz(P, '#8f7c58')); } koy(G, L, x, y, z, r() * 6);
}
const boru = (G, x, y, z0, z1, r, c, n = 8) => { const g = new THREE.CylinderGeometry(r, r, z1 - z0, n); g.translate(x, (z0 + z1) / 2, -y); G.push(renkli(g, c)); };

// ---- göbek çevresi. yar: nirengi.js'teki ortak yardımcılar
export function dilmenler(Y, G, P, { cit, yonDirek, kucuk }) {
  const H = Y.H, t = 87, r = rs(16), C = [424.3, 274.9], kutup = (a, R) => [C[0] + R * Math.cos(a * Math.PI / 180), C[1] + R * Math.sin(a * Math.PI / 180)], z = (x, y) => H.zemin(x, y);
  // beton bariyer dizisi: kapalı kuzey yolunun ağzında, yayın dışında
  { const A = [[45, 29.3], [55, 29.3], [65, 29.8], [75, 30.6], [85, 31.6], [92, 32.3]].map(q => kutup(...q)), K = A.slice(1).map((b, i) => [A[i], b, uz(A[i], b)]), L = K.reduce((a, k) => a + k[2], 0), n = 10; for (let i = 0; i < n; i++) { let s = .8 + (L - 1.6) * i / (n - 1), j = 0; while (j < K.length - 1 && s > K[j][2]) s -= K[j++][2]; const [a, b, l] = K[j], q = ort(a, b, s / l); bariyer(G, q[0], q[1], H.h(...q), Math.atan2(b[1] - a[1], b[0] - a[0]), r); } }
  // baskılı perde: mavi sac duvarın yola bakan yüzünde
  { const L = [[439.6, 306], [445.2, 304], [450.6, 301.3]], d = [0, uz(L[0], L[1])]; d.push(d[1] + uz(L[1], L[2])); for (let i = 0; i < 2; i++) { const k = kenarlar([L[i], L[i + 1]])[0], n = k.n, a = on(k, 0, .13), b = on(k, k.l, .13), y = q => H.h(...q) + .12; P.yuz('perde', [[...a, y(a)], [...b, y(b)], [...b, y(b) + 2.02], [...a, y(a) + 2.02]], [[d[i] / d[2], 0], [d[i + 1] / d[2], 0], [d[i + 1] / d[2], 1], [d[i] / d[2], 1]], n); } }
  // ilan direği ve mor afiş kutusu
  { const [x, y] = [425.4, 307.2], th = -.72, g = z(x, y), K = kenarlar(taban(x, y, th + Math.PI / 2, 1.5, .1)), k = K.find(q => q.n[0] * Math.cos(th) - q.n[2] * Math.sin(th) > .9); for (const u of [-.62, .62]) { const c = on(k, k.l / 2 + u, -.05); boru(G, c[0], c[1], g, g + 6.7, .045, '#3c4146'); } Y.kutle(cikma(k, 0, k.l, -.08, -.02), g + 2, g + 6.7, hex('#5a4aa6'), t, { alt: 1 }); for (const [ad, y0, h] of [['ilan1', 5.75, .92], ['ilan2', 5.1, .6], ['ilan2', 3.3, .62], ['ilan1', 2.62, .62], ['ilan2', 2.1, .46]]) P.as(ad, k, k.l / 2, g + y0, 1.44, h, .02); Y.kutle(cikma(k, .04, 1.46, -.02, .01), g + 3.98, g + 5.04, hex('#a4938a'), t);
    const c = [423.4, 309.3], g2 = z(...c), q = taban(c[0], c[1], -.95 + Math.PI / 2, 1.9, .5); Y.kutle(q, g2, g2 + 2.3, hex('#4a4fae'), t); const f = kenarlar(q).find(e => e.n[0] * Math.cos(-.95) - e.n[2] * Math.sin(-.95) > .9); P.as('afis', f, f.l / 2, g2 + .1, 1.86, 2.1, .02); }
  // çöp konteynerleri
  { const q = kutup(97.5, 33.2); konteyner(G, q[0], q[1], z(...q), -.2); } konteyner(G, 410.4, 309.4, z(410.4, 309.4), .72); konteyner(G, 411.6, 310.6, z(411.6, 310.6), .8);
  // ön alan: açık renk döşeme, içinde koyu kavisler; palmiyeler, siyah fenerler, babalar, budanmış çit
  { const B = [[389.4, 313.6], [402.6, 306.2], [410.4, 306.4], [414.6, 312], [420.4, 320.6], [424, 330], [409, 344.6], [395.8, 347.2]], ic = (x, y) => { let c = false; for (let i = 0, j = B.length - 1; i < B.length; j = i++) if ((B[i][1] > y) !== (B[j][1] > y) && x < (B[j][0] - B[i][0]) * (y - B[i][1]) / (B[j][1] - B[i][1]) + B[i][0]) c = !c; return c; }, s = 1.5, h = (x, y) => z(x, y) + .03, renk = hex('#e6decb');
    for (let x = 388; x < 426; x += s) for (let y = 305; y < 349; y += s) { const Q = [[x, y], [x + s, y], [x + s, y + s], [x, y + s]]; if (Q.every(q => ic(...q) && !H.asfalt(...q))) Y.egik(Q.map(q => [...q, h(...q)]), Q.map(q => [q[0], q[1]]), renk, t, { ad: 'karo' }); }
    const yay = (cx, cy, R, a0, a1) => { const n = Math.ceil((a1 - a0) * R / .8); for (let i = 0; i < n; i++) { const [a, b] = [a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n], Q = [[R + .07, a], [R + .07, b], [R - .07, b], [R - .07, a]].map(([k, f]) => [cx + k * Math.cos(f), cy + k * Math.sin(f)]); if (Q.every(q => ic(...q))) Y.egik(Q.map(q => [...q, h(...q) + .012]), [[0, 0], [.8, 0], [.8, .14], [0, .14]], hex('#4a4640'), t); } }; for (const [x, y, R] of [[404, 310.5, 4.2], [404, 310.5, 7], [411.5, 319.5, 4.6], [411.5, 319.5, 7.6], [402, 326, 5], [402, 326, 8.4], [411, 334, 5.4]]) yay(x, y, R, 0, 6.283); }
  for (const [x, y, h, k] of [[396.3, 313.6, 3.7, 3], [399.4, 317.3, 3.9, 4], [403.6, 322.4, 4.1, 5], [406.4, 326.8, 3.8, 6]]) { palmiye(G, x, y, z(x, y), h, k); const c = new THREE.CylinderGeometry(.62, .7, .34, 14); c.translate(x, z(x, y) + .17, -y); G.push(renkli(c, '#b9b3a6')); }
  for (const [x, y] of [[395.6, 311.4], [412.3, 312.6], [400.6, 333]]) { const g = z(x, y); boru(G, x, y, g, g + 4.3, .055, '#1c1f22'); boru(G, x, y, g, g + .8, .1, '#1c1f22', 10); const k = new THREE.SphereGeometry(.2, 12, 9); k.translate(x, g + 4.5, -y); G.push(renkli(k, '#e9e7dc')); const u = new THREE.ConeGeometry(.27, .2, 12); u.translate(x, g + 4.76, -y); G.push(renkli(u, '#1c1f22')); G.push(kutuG(.3, .05, .3, x, g + 4.31, -y, '#1c1f22')); }
  for (let i = 0; i < 5; i++) { const [x, y] = ort([403.4, 306.3], [409.4, 307.6], i / 4); boru(G, x, y, z(x, y), z(x, y) + .85, .05, '#5b6165'); G.push(kutuG(.13, .05, .13, x, z(x, y) + .86, -y, '#2a2d30')); }
  cit(Y, [[412.9, 311.6], [417.4, 318], [420.6, 325.4]], 1.05, .95, '#4a6a33', t);
  // kaldırımın ardındaki kömür rengi saksı duvarı: doğuda yerden başlar, batıya yükselir
  { const L = [[403.4, 305.9, .12], [396, 305.2, .55], [388, 304.5, .95], [380, 303.9, 1.1], [372.2, 303.3, 1.2], [365.4, 303, 1.25], [358.3, 303.7, 1.3], [351.4, 305, 1.3], [345.4, 306.6, 1.3]], c = hex('#4a4d50'); for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], k = kenarlar([b, a])[0], za = H.h(a[0], a[1]), zb = H.h(b[0], b[1]), u = [on(k, 0, .15), on(k, k.l, .15)], w = [on(k, 0, -.15), on(k, k.l, -.15)]; Y.egik([[...u[0], zb - .4], [...u[1], za - .4], [...u[1], za + a[2]], [...u[0], zb + b[2]]], [[0, 0], [k.l, 0], [k.l, a[2] + .4], [0, b[2] + .4]], c, t, { ad: 'karo' }); Y.egik([[...u[0], zb + b[2]], [...u[1], za + a[2]], [...w[1], za + a[2]], [...w[0], zb + b[2]]], [[0, 0], [k.l, 0], [k.l, .3], [0, .3]], hex('#6d7072'), t);
      const o = [on(k, 0, -4.6), on(k, k.l, -4.6)]; Y.egik([[...w[0], zb + b[2] - .12], [...w[1], za + a[2] - .12], [...o[1], H.h(...o[1]) + a[2] + .1], [...o[0], H.h(...o[0]) + b[2] + .1]], [[0, 0], [k.l, 0], [k.l, 4.4], [0, 4.4]], hex('#6f6a45'), t, { ad: 'cit' }); Y.G.push(...[[u[0], zb - .4], [u[1], za - .4], [u[1], za + a[2]], [u[0], zb - .4], [u[1], za + a[2]], [u[0], zb + b[2]]].flatMap(([q, y]) => [q[0], y, -q[1]])); } }
  // kuzeydoğudaki moloz duvarın ardında kuru otlu yamaç
  { const L = [[455.2, 290], [460.4, 286.2], [465.2, 282.6], [469.6, 279.6], [476, 276.8], [486, 273.4], [497, 270.6]]; for (let i = 1; i < L.length; i++) { const k = kenarlar([L[i - 1], L[i]])[0], q = (u, e, h) => { const c = on(k, u, e); return [...c, H.h(...c) + h]; }; for (const [e0, h0, e1, h1] of [[-.1, 1.15, -3.2, 2.3], [-3.2, 2.3, -9, 2.6]]) { const s = k.n[2] < 0 ? -1 : 1; Y.egik([q(0, e0 * s, h0), q(k.l, e0 * s, h0), q(k.l, e1 * s, h1), q(0, e1 * s, h1)], [[0, 0], [k.l, 0], [k.l, 4], [0, 4]], hex(i % 2 ? '#8a7a52' : '#7f7a4c'), t, { ad: 'cit' }); } } }
  // orta refüjlerin burnundaki yön levhaları
  yonDirek(Y, 390.6, 283.9, 0, [['dilok', 2.1, .92]], P, G, 3.1); kucuk(Y, 390.6, 283.9, 0, 'ok', .42, 1.08, .95, P, G); yonDirek(Y, 457.8, 265.6, 3.35, [['dilok', 2.1, .92]], P, G, 3.1); kucuk(Y, 457.8, 265.6, 3.35, 'ok', .42, 1.08, .8, P, G);
  if (Y.saydam) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Y.saydam, 3)); g.computeVertexNormals(); Y.D.ekle(g, new THREE.MeshStandardMaterial({ color: '#7fb59f', transparent: true, opacity: .38, roughness: .08, metalness: .25, side: THREE.DoubleSide, depthWrite: false }), { uzak: 260 }); Y.saydam = null; }
}
