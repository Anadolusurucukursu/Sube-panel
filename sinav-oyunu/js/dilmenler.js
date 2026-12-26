// Dilmenler Caddesi'nin ikinci göbeği ve çevresi, kullanıcının üç sokak görüntüsünden (Eylül 2025): taş kuleli camlı plaza ve ön alanı, beyaz ızgaralı blok,
// kıvrık köşeli gri yapı, cam ortalı beyaz iş merkezi, arduvaz blok, iskeledeki yapı, mavi şeritli kule; kapalı kuzey yolunda beton bariyerler, sac ve
// baskılı perde, şantiye kabinleri. Firma adı, plaka ve kişi yoktur; levha yazıları genel ifadelerdir. Yerler fotoğraflardan metre metre çözüldü.
import * as THREE from '../vendor/three.module.min.js';
import { hex, kenarlar, parca, otele, taban, AK, BEYAZ, uz, ort, bol, aks, otur, on, cikma } from './cephe.js';
import { kat, tepe, dilim } from './cadde.js';
import { renkli, kutuG } from './arac.js';
import { rs } from './doku.js';
import { kutu } from './ordu.js';
const KOYU = hex('#26292d'), CATI = hex('#a9a59b');
// k yüzünün e metre önünde, u0..u1 arası
export const yuzey = (k, u0, u1, e) => ({ ...k, a: on(k, u0, e), b: on(k, u1, e), l: u1 - u0 });
export const saydam = (Y, a, b, z0, z1, h) => { const S = Y.saydam ??= []; for (const [q, y] of [[a, z0], [b, z0], [b, z1 ?? z0 + h], [a, z0], [b, z1 ?? z0 + h], [a, z1 ?? z0 + h]]) S.push(q[0], y, -q[1]); };
// iki yüzlü üçgenler: palmiye yaprağı gibi ince parçalar için
export const ciftYuz = (P, renk) => { const Q = []; for (let i = 0; i < P.length; i += 9) { const [a, b, c] = [P.slice(i, i + 3), P.slice(i + 3, i + 6), P.slice(i + 6, i + 9)]; Q.push(...a, ...b, ...c, ...a, ...c, ...b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.computeVertexNormals(); return renkli(g, renk); };
export const koy = (G, L, x, y, z, th) => { for (const g of L) { g.rotateY(th); g.translate(x, z, -y); G.push(g); } };

// ---- yapılar
// bej taş ve ayna cam plaza. Caddeye bakan güney yüzünde iki taş kat: altta vitrinler, afişler ve kepenk, üstte yeşil cam korkuluklu terasın gerisinde dükkânlar; onların üstünde
// batı ucundan içeri çekilmiş mavi ayna camlı yedi kat. Göbeğe bakan doğu yüzünde taş kolonlu dükkân katı, solgun ayna cam ve bir kat daha yüksek taş kule
function plaza(Y, p, t, P) {
  const TAS = hex('#978f82'), BANT = hex('#a19b92'), K = kenarlar(p), B = Y.P2, [k, d] = K, L = k.l, N = K[2].l, [dip, z0] = Y.yer(p), zv = z0 + 6.1, zk = z0 + 8.4, za = z0 + 3.5, F = 4.3, n = 7, uc = (u, e = 0) => [on(k, u, e), on(k, L, e), p[2], on(K[2], N - u, 0)], p2 = uc(9.6), q = otele(uc(13), -1.7), Q = kenarlar(q), zp = zk + n * F - 1, zt = zk + 35.4, T0 = 8.1, T1 = 23.5, W = T1 - T0, g = u => { const [x, y] = on(k, u, .6); return Y.H.h(x, y); };
  // alt gövde: güneyde ve batıda taş duvar, üstü teras
  K.forEach((e, i) => Y.duz(e, dip - 1, i % 3 ? z0 : za, TAS, t, { ad: 'karo' })); Y.yatay(p, za, CATI, t); Y.kutle(cikma(k, -.42, L + .42, -.3, .42), za - 1, za + .1, TAS, t, { ad: 'karo', alt: 1 }); Y.kutle(cikma(k, -.2, L + .2, -.2, .22), za - 1.7, za - 1, TAS, t, { ad: 'karo', alt: 1 }); Y.duz(yuzey(k, -.4, L + .4, .435), za - .52, za - .42, KOYU, t); Y.kutle(cikma(K[3], 0, K[3].l, -.3, .42), za - 1, za + .1, TAS, t, { ad: 'karo', alt: 1 });
  for (const [a, b] of [[1, 6], [8, 14.5], [15.3, 22.3]]) { const y1 = za - 1.75, y0 = Math.max(g(b) + .15, y1 - 3.9); Y.hucre(yuzey(k, a, b, .05), y0, y1, 'vitrin', (b - a) / 2.2, (y1 - y0) / 5.5, AK, t, { ku: a | 0 }); Y.kutle(cikma(k, a - .1, b + .1, 0, .16), y0 - .16, y0, KOYU, t); } for (const [a, b] of [[-.1, .8], [6.2, 7.8], [14.6, 15.2], [22.5, 23.2], [30.8, 31.2], [36.9, 37.4]]) Y.kutle(cikma(k, a, b, -.1, .2), dip - 1, za - 1.7, TAS, t, { ad: 'karo' });
  { const u1 = u => [g(u) + .3, Math.min(2.8, za - 2 - g(u))], as = (ad, u, w) => { const [y, h] = u1(u); Y.kutle(cikma(k, u - w / 2 - .06, u + w / 2 + .06, 0, .09), y - .06, y + h + .06, hex('#d9d6cf'), t); B.as(ad, k, u, y, w, h, .11); }; as('pyemek', 25.2, 3.4); as('psiluet', 29.5, 2.2); as('pmor', 38.9, 2.7); as('pyesil', 41.4, 1.7); Y.kutle(cikma(k, 27.1, 28.3, 0, .36), dip - 1, g(27.7) + 3.1, hex('#28324b'), t); const y = g(34) + 3.2; Y.hucre(yuzey(k, 31.6, 36.6, .05), dip - 1, y, 'kepenk', 3.4, (y - dip + 1) / 1.6, hex('#7d8993'), t); for (const [a, b, c, e] of [[31.3, 31.6, dip - 1, y + .3], [36.6, 36.9, dip - 1, y + .3], [31.6, 36.6, y, y + .3]]) Y.kutle(cikma(k, a, b, 0, .14), c, e, hex('#3c4247'), t, { alt: 1 }); }
  // üst dükkân katı: güneyde terasın gerisinde, doğuda ve kuzeyde taş kolonlar arasında
  Y.hucre(yuzey(k, 9.6, L - 1, -1.2), za, zk - 1.3, 'vitrin', (L - 10.6) / 2.6, (zk - 1.3 - za) / 5.5, hex('#e4ecec'), t); for (const u of [9.6, 16.9, 24.1, 29.9, 35.9, L - 1.2]) Y.kutle(cikma(k, u, u + (u > 40 ? 1.2 : .8), -1.4, u > 40 ? 0 : -.5), za, zk - 1.3, TAS, t, { ad: 'karo' }); Y.kutle(cikma(k, 9.2, L + .42, -1.4, .42), zk - 1.35, zk, TAS, t, { ad: 'karo', alt: 1 }); Y.duz(yuzey(k, 9.2, L + .42, .435), zk - .72, zk - .6, KOYU, t); P.as('kiralik', k, 39, za + 1.5, 5.2, 1.3, -1.08);
  for (const [e, l, i] of [[d, d.l, 1], [parca(K[2], 0, N - 9.6), N - 9.6, 2], [kenarlar(p2)[3], K[3].l, 3]]) { const m = Math.max(2, Math.round(l / 6.6)), y = i === 3 ? za : z0; Y.hucre(e, y, zv, 'vitrin', m * 2, (zv - y) / 6.1, AK, t, { ku: i }); for (let j = 0; j <= m; j++) { const u = j * l / m; Y.kutle(cikma(e, Math.max(-.16, u - .42), Math.min(l + .16, u + .42), -.2, .16), y - .1, zv, TAS, t, { ad: 'karo' }); } Y.kutle(cikma(e, i === 1 ? 0 : -.42, l + .42, -.2, .42), zv, zk, TAS, t, { ad: 'karo', alt: 1 }); Y.duz(yuzey(e, 0, l, .435), zv + 1.1, zv + 1.24, KOYU, t); }
  Y.yatay(p2, zk - .02, CATI, t); for (const [r, y, L2] of [[otele(p2, .3), zk, [0, 1, 2, 3]], [otele(p, .3), za + .1, [0, 3]]]) { const R = kenarlar(r); for (const i of L2) { saydam(Y, R[i].a, R[i].b, y, null, 1.15); Y.duz(yuzey(R[i], 0, R[i].l, .02), y, y + .1, BANT, t); Y.duz(yuzey(R[i], 0, R[i].l, .02), y + 1.13, y + 1.17, hex('#8fa39c'), t); } }
  // ayna cam: güney ve batıda göğün mavisi; doğuda alt katlarda karşıdaki koyu ağaçlar, yukarıda gök
  const cam = (e, u0, u1) => { for (let i = 0; i < n; i++) { const w = [.42, .52, .8, .94, 1, 1, .96][i]; Y.hucre(parca(e, u0, u1), zk + i * F, zk + i * F + F, 'ayna', Math.max(1, Math.round((u1 - u0) / 1.1)), 1, [w * .93, w, w], t, { h0: 8, kv: i }); } }; cam(Q[2], 0, Q[2].l); cam(Q[1], 0, T0 + .2); cam(Q[1], T1 - .2, Q[1].l);
  for (const e of [Q[0], Q[3]]) for (let i = 0; i < n; i++) Y.hucre(e, zk + i * F, zk + i * F + F, 'aynamavi', Math.round(e.l / 1.25), .607, hex(i < 1 ? '#c3cfd2' : '#e6eef0'), t, { h0: 8, ku: i * 5, kv: .393 }); 
  for (let i = 1; i < n; i++) for (const [a, b] of [[-1, -.6], [-.44, -.04]]) Y.silme(q, zk + i * F + a, zk + i * F + b, .1, BANT, t);
  { const r = [q[0], ort(q[1], q[0], .5 / uz(q[0], q[1])), ort(q[1], q[2], .5 / uz(q[1], q[2])), q[2], q[3]]; Y.silme(r, zp, zp + 2.2, .42, BANT, t, { ad: 'karo' }); Y.duzler(otele(r, .435), zp + 1.05, zp + 1.12, KOYU, t); Y.yatay(q, zp + 1.7, CATI, t); }
  // taş kule: iki sıra küçük pencere, ortada tek parça cam şerit
  const s = cikma(Q[1], T0, T1, -8, .5), S = kenarlar(s), f = S[0]; Y.duzler(s, zk, zt, TAS, t, { ad: 'karo', h0: 8 }); Y.silme(s, zt - .1, zt + .45, .1, BANT, t); Y.yatay(s, zt + .2, CATI, t);
  for (let j = 0; j < 8; j++) for (const u of [.225, .8]) { const y = zk + j * F + 1.8; Y.hucre(yuzey(f, u * W - .95, u * W + .95, .03), y, y + 1.08, 'white', 2.54 / 3.3, 1.62 / 3.1, AK, t + j * 5, { ku: .38 / 3.3 + 2 * j, kv: .82 / 3.1 }); }
  { const u = .51 * W; Y.hucre(yuzey(f, u - 1.36, u + 1.36, .05), zk + .1, zt - 1.6, 'glass', 1, 10, hex('#a9c3c9'), t, { h0: 8 }); for (const v of [u - 1.4, u + 1.4]) Y.kutle(cikma(f, v - .05, v + .05, 0, .14), zk, zt - 1.55, hex('#6f7f84'), t); }
  for (const [u, v] of [[.16, .3], [.4, .62], [.62, .34], [.84, .7]]) { const c = ort(ort(s[3], s[2], u), ort(s[0], s[1], u), 1 - v); Y.kutle(taban(c[0], c[1], .2, 2.3, 1.5), zt + .2, zt + 1.55, hex('#3f4346'), t); }
  // giriş, ad harfleri, kiralık afişi
  Y.hucre(yuzey(d, 19.6, 22.3, .06), z0, z0 + 3.7, 'lamel', 5, 1, AK, t); Y.kutle(cikma(d, 19.2, 22.7, .05, 1.5), z0 + 3.7, z0 + 3.95, KOYU, t, { alt: 1 }); P.as('plaza', d, 26.2, zv + .4, 5.4, 1.35, .46); P.as('kiralik', d, 11.6, z0 + 3.55, 5.3, 1.32, .2);
  Y.kalip(p, dip - 1, za); Y.kalip(p2, za, zk); Y.kalip(q, zk, zp + 2.2); Y.kalip(s, zp, zt + .45);
}
// beyaz beton ızgara: yedi metrelik açıklıklar, gömük koyu pencere bantları, çatı kenarında küçük kutular
function beyazIzgara(Y, p, t) {
  const [dip, z0] = otur(Y, p, hex('#8d8a83')), c = hex('#ecebe6'), n = 9, F = 3.8, z1 = kat(Y, p, z0, n, F, 'izgara', t, { ak: 7 }); Y.silme(p, z1 - .02, z1 + 1.1, .06, c, t, { ad: 'karo' }); Y.yatay(p, z1 + .5, CATI, t); for (const k of kenarlar(p)) for (let m = Math.round(k.l / 7), i = 0; i < m; i++) Y.kutle(cikma(k, (i + .5) * k.l / m - .35, (i + .5) * k.l / m + .35, -.7, .1), z1 + 1.1, z1 + 1.6, hex('#33373c'), t);
  const i = otele(p, -5); Y.kutle(i, z1, z1 + 3.4, hex('#b4b7b8'), t, { ad: 'komur' }); Y.kalip(p, dip - 1, z1 + 1.1);
}
// açık gri panelli, köşesi yuvarlak yapı: iki yüzünde içe gömük pencere bantları; bandın alt kenarı köşeye yaklaşırken yay çizip yükselir, cam yaprak gibi sivrilerek biter
function kivrik(Y, p, t) {
  const c = hex('#d2dae6'), CAM = hex('#7d9a8c'), n = 9, F = 4.2, H = 2.1, ic = .38, i0 = p.reduce((b, q, i) => q[0] - q[1] * .55 > p[b][0] - p[b][1] * .55 ? i : b, 0), N = p.length, a = p[(i0 + N - 1) % N], q = p[i0], b = p[(i0 + 1) % N], R = 3.2, u = ort(q, a, R / uz(q, a)), v = ort(q, b, R / uz(q, b)), Q = []; for (let i = 0; i < N; i++) if (i === i0) for (let j = 0; j <= 6; j++) { const w = j / 6; Q.push(ort(ort(u, q, w), ort(q, v, w), w)); } else Q.push(p[i]);
  const [dip, z0] = otur(Y, Q, hex('#a7a8a5')), z1 = z0 + n * F + 1.6, KE = kenarlar(Q), yon = k => k.l < 9 ? 0 : uz(k.a, v) < .1 ? 1 : uz(k.b, u) < .1 ? 2 : 0; Y.teras(Q, z1, .5, c, t); { const i = otele(Q, -4.5); Y.kutle(i, z1, z1 + 3, hex('#b8bbbb'), t); } Y.kalip(Q, dip - 1, z1 + .5);
  const yaprak = (k, ters) => {
    const L = k.l, T = Math.min(10, L * .56), dort = (q, renk, ad) => Y.egik((ters ? q.slice().reverse() : q).map(([x, y, e]) => [...on(k, ters ? L - x : x, e), y]), (ters ? q.slice().reverse() : q).map(([x, y, , m]) => [ters ? L - x : x, m ?? y]), renk, t, { ad }), X = [0, .7, ...Array.from({ length: 9 }, (_, i) => .7 + (T - .7) * ((i + 1) / 9) ** 1.25), L], in_ = x => x <= .7 ? 0 : H * (1 - (1 - Math.min(1, (x - .7) / (T - .7))) ** 2);
    for (let j = 0; j <= n; j++) { const y0 = j ? z0 + (j - 1) * F + 3.3 : z0, yt = z0 + j * F + 3.3; for (let i = 1; i < X.length; i++) { const [x0, x1] = [X[i - 1], X[i]], [h0, h1] = j < n ? [yt - in_(x0), yt - in_(x1)] : [z1, z1]; dort([[x0, y0, 0], [x1, y0, 0], [x1, h1, 0], [x0, h0, 0]], c, 'karo'); }
      if (j === n) continue; Y.hucre(yuzey(k, 0, L, -ic), yt - H - .05, yt + .02, 'glass', aks(k), .68, CAM, t, { kv: .31, h0: 6 }); dort([[.7, yt, -ic, -ic], [L, yt, -ic, -ic], [L, yt, 0, 0], [.7, yt, 0, 0]], hex('#7f888f'), 'duz'); dort([[L, yt - H, -ic], [L, yt - H, 0], [L, yt, 0], [L, yt, -ic]], hex('#aab2b9'), 'duz'); }
  };
  { const k = KE.find(k => uz(k.b, u) < .1); if (k) for (let j = 0; j < n; j++) { const y = z0 + j * F + 3.4; Y.kutle([on(k, .1, 1.1), on(k, k.l - 5.2, 1.1), on(k, k.l - 3.1, .75), on(k, k.l - 1.2, 0), on(k, .1, 0)], y, y + 1.95, c, t, { ad: 'karo', alt: 1 }); } }
  for (const k of KE) { const d = yon(k); if (d) { yaprak(k, d > 1); continue; } Y.duz(k, z0, z1, c, t, { ad: 'karo' }); if (k.l > 14) for (let j = 0; j < n; j++) Y.hucre(yuzey(k, 1, k.l - 1, .04), z0 + j * F + 1.2, z0 + j * F + 3.3, 'glass', aks(k), .68, CAM, t, { kv: .31 }); }
}
// üç parçalı iş merkezi: caddeye ve göbeğe bakan yüzlerinde iki beyaz taş kanat, ortada öne çıkan arduvaz çerçeve içinde mavi cam, üstünde basık beşik çatı;
// kanatların dış sütunu en üst iki kat dışında koyu cam
function ucParca(Y, p, t) {
  const [dip, z0] = otur(Y, p), n = 8, F = 3.6, z1 = z0 + n * F, c = hex('#e3e6ea'), M = hex('#819b9c'), S = hex('#7b949a'), g = hex('#5f6c78'), K = kenarlar(p), a = 6 * F - .3, dogu = K.reduce((q, k) => k.n[0] > q.n[0] ? k : q), kuzey = K.reduce((q, k) => k.n[2] < q.n[2] ? k : q);
  const pen = (k, u, f) => { const y = z0 + f * F + 1; Y.duz(yuzey(k, u - .92, u + .92, .02), y - .08, y + 1.48, hex('#eef0f2'), t); Y.hucre(yuzey(k, u - .84, u + .84, .035), y, y + 1.4, 'blue', .5, .4, S, t, { ku: f & 1, kv: .08, h0: 4 }); };
  const yuzu = (k, wl, wr, en) => {
    const L = k.l; for (const [u0, u1, dis] of [[0, wl, 0], [L - wr, L, 1]]) { const m = (u0 + u1) / 2, [d0, d1, i0, i1] = dis ? [m, u1, u0, m] : [u0, m, m, u1]; Y.duz(parca(k, i0, i1), z0, z1, c, t, { ad: 'karo' }); Y.duz(parca(k, d0, d1), z0 + a, z1, c, t, { ad: 'karo' }); for (let f = 0; f < n; f++) { pen(k, (i0 + i1) / 2, f); if (f > 5) pen(k, (d0 + d1) / 2, f); } Y.hucre(yuzey(k, d0 + (dis ? .12 : .5), d1 - (dis ? .5 : .12), .02), z0, z0 + a, 'blue', 1, 6, M, t); Y.duz(parca(k, d0, d1), z0, z0 + a, c, t); Y.kutle(cikma(k, d0, d1, 0, .12), z0 + a, z0 + a + .28, c, t, { alt: 1 }); }
    const u0 = wl, u1 = L - wr; Y.duz(parca(k, u0, u1), z0, z1, g, t); for (const [q0, q1] of [[u0 + .05, u0 + .95], [u1 - .95, u1 - .05]]) Y.hucre(yuzey(k, q0, q1, .03), z0, z1 - .3, 'blue', .3, n, S, t); const e0 = u0 + 1, e1 = u1 - 1; for (const [q0, q1] of [[e0, e0 + en], [e1 - en, e1]]) Y.kutle(cikma(k, q0, q1, -.05, .55), z0 - .4, z1 + 1.1, g, t, { ad: 'karo' }); Y.kutle(cikma(k, e0, e1, -.05, .56), z1 - 1.5, z1 + 1.1, g, t, { ad: 'karo', alt: 1 });
    Y.hucre(yuzey(k, e0 + en, e1 - en, .1), z0 + 1, z1 - 1.5, 'blue', Math.round((e1 - e0 - 2 * en) / 1.65) / 2, n * 1.5, M, t); Y.kalip(cikma(k, e0, e1, -.05, .55), z1, z1 + 1.1); return [e0, e1];
  };
  for (const k of K) if (k !== dogu && k !== kuzey) bol(Y, k, z0, z1, [[k.l, 'kucuk', aks(k), n, 0, 0, c]], t); const [e0, e1] = yuzu(dogu, dogu.l * .28, dogu.l * .275, 2.35); yuzu(kuzey, kuzey.l * .3, kuzey.l * .36, 1.9); Y.silme(p, z1 - .15, z1 + .4, .1, c, t); Y.yatay(p, z1 + .2, CATI, t);
  // giriş çerçevesi, basık beşik çatı ve arkadaki asansör evi
  Y.kutle(cikma(dogu, e0 + .3, e0 + 1.1, .55, 3.4), z0 - .6, z0 + 5.2, g, t, { ad: 'karo' }); Y.kutle(cikma(dogu, e0 + .3, e1 - .6, .55, 3.4), z0 + 4, z0 + 5.4, g, t, { ad: 'karo', alt: 1 });
  { const k = dogu, m = (e0 + e1) / 2, D = kuzey.l * .62, y = z1 + 1.05, h = y + 2.5, w0 = e0 - 3.2, w1 = e1 + 3.2, q = (u, e, z) => [...on(k, u, e), z], e = hex('#565b63'); Y.egik([q(w0, .4, y), q(w1, .4, y), q(m, .4, h)], [[0, 0], [w1 - w0, 0], [m - w0, 2.5]], g, t); Y.egik([q(w0, .4, y), q(m, .4, h), q(m, -D, h), q(w0, -D, y)], [[0, 0], [0, 9], [D, 9], [D, 0]], e, t); Y.egik([q(m, .4, h), q(w1, .4, y), q(w1, -D, y), q(m, -D, h)], [[0, 9], [0, 0], [D, 0], [D, 9]], e, t); Y.duzler([on(k, w0, .3), on(k, w1, .3), on(k, w1, -D), on(k, w0, -D)], z1 + .2, y, g, t); const s = cikma(k, k.l * .2, k.l * .52, -D - 5, -D + 1); Y.kutle(s, z1, z1 + 4.4, hex('#4b4f56'), t, { ad: 'komur' }); }
  Y.kalip(p, dip - 1, z1 + .6);
}
// arduvaz rengi yüksek kütle; önünde, komşusuyla (467) aynı boyda ve ona siyah camla bağlı, arduvaz çerçeveli lacivert cam blok, üstünde geri çekilen çatı katları
function arduvaz(Y, p, t) {
  const [dip, z0] = otur(Y, p), c = hex('#6f7480'), z1 = kat(Y, p, z0, 12, 3.55, 'kucuk', t, { c }), z2 = kat(Y, otele(p, -.4), z1, 1, 2.7, 'glass', t, { c: hex('#8fa6ad') }); Y.silme(p, z2 - .1, z2 + .7, .2, hex('#5b6168'), t, { ad: 'komur' }); Y.yatay(p, z2 + .4, CATI, t); Y.kalip(p, dip - 1, z2 + .7);
  const k = kenarlar(p).reduce((a, k) => k.n[0] > a.n[0] ? k : a), g = hex('#5c6573'), cam = hex('#46566a'), blok = (u0, u1, e0, e1, F, f) => { const q = cikma(k, u0, u1, e0, e1), [d, z] = otur(Y, q), z3 = z + 7 * F; for (const w of kenarlar(q)) f(w, z, z3); Y.yatay(q, z3 + .5, CATI, t); Y.kalip(q, d - 1, z3 + .9); return z3; };
  // cam yüz: iki yanda ve üstte çerçeve, altta basık koyu zemin katı ve açık bant
  const z3 = blok(7.4, 27, .2, 15.7, 4.05, (w, z, y) => { Y.duz(w, z, y + .9, g, t, { ad: 'karo' }); if (w.l > 8) { Y.hucre(yuzey(w, 1.15, w.l - 1.15, .05), z + 3.6, y - .9, 'blue', Math.round(w.l / 3.4), 6, cam, t); Y.hucre(yuzey(w, 1.15, w.l - 1.15, .04), z + .3, z + 2.7, 'glass', Math.round(w.l / 3.4), 1, hex('#2b3136'), t); Y.kutle(cikma(w, .9, w.l - .9, 0, .22), z + 2.75, z + 3.15, hex('#9aa0a5'), t, { alt: 1 }); Y.kutle(cikma(w, w.l - 1.1, w.l, 0, .35), z, y + .9, g, t, { ad: 'karo' }); Y.kutle(cikma(w, 0, 1.1, 0, .35), z, y + .9, g, t, { ad: 'karo' }); } });
  blok(27, 40.4, 1.5, 12.4, 3.85, (w, z, y) => { Y.hucre(w, z, y + .4, 'blue', Math.max(1, Math.round(w.l / 3.3)), 7, hex('#28303a'), t); });
  for (const [u0, u1, e0, e1, h, r] of [[9.4, 26.6, 1.5, 11.5, 2.5, '#4d5663'], [14.5, 26.6, 1.5, 7.5, 3.7, '#434b56'], [8.2, 9.6, 12.6, 14.4, 2, '#8d5a4c']]) { const q = cikma(k, u0, u1, e0, e1); Y.kutle(q, z3 + .4, z3 + .4 + h, hex(r), t, { ad: 'komur' }); Y.silme(q, z3 + h, z3 + h + .4, .25, hex('#5d6670'), t); Y.yatay(q, z3 + h + .4, CATI, t); Y.kalip(q, z3, z3 + h + .4); }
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
// bekçi kulübesi: açık mavi gri doğrama, boydan camlı, üstünde taşan düz koyu çatı
function bekci(Y, p, t) {
  const [dip, z0] = otur(Y, p, hex('#a9aaa6')), c = '#c3cedd', q = otele(p, .6); for (const k of kenarlar(p)) {
    Y.duz(k, z0, z0 + .8, hex('#d5dbe2'), t); Y.hucre(yuzey(k, .1, k.l - .1, -.06), z0 + .8, z0 + 2.3, 'glass', Math.max(1, Math.round(k.l / 1.3)), .5, hex('#8d9a9c'), t, { kv: .3 }); Y.duz(k, z0 + 2.3, z0 + 2.62, hex(c), t);
    const n = Math.max(2, Math.round(k.l / 1.3)); for (let i = 0; i <= n; i++) kutu(Y, k, Math.max(0, k.l * i / n - .05), Math.min(k.l, k.l * i / n + .05), 0, .05, z0, z0 + 2.62, c, t); }
  Y.kutle(q, z0 + 2.62, z0 + 2.98, hex('#5d6367'), t, { alt: 1 }); Y.kalip(q, z0 + 2.62, z0 + 2.98); Y.kalip(p, dip - .5, z0 + 2.6);
}
// alçak şantiye yapısı: beyaz duvar, mavi sac beşik çatı
function barinak(Y, p, t) {
  const z0 = Y.yer(p)[1], z1 = z0 + 2.6, q = otele(p, .5), m = hex('#3a62c4'), a = ort(q[1], q[2], .5), b = ort(q[3], q[0], .5), h = z1 + 1.15, L = uz(q[0], q[1]), W = uz(q[1], q[2]) / 2; Y.duzler(p, Y.yer(p)[0] - .5, z1, BEYAZ, t, { ad: 'karo' }); Y.egik([[...q[0], z1], [...q[1], z1], [...a, h], [...b, h]], [[0, 0], [L, 0], [L, W], [0, W]], m, t); Y.egik([[...q[2], z1], [...q[3], z1], [...b, h], [...a, h]], [[0, 0], [L, 0], [L, W], [0, W]], m, t); for (const [c, d, e] of [[q[1], q[2], a], [q[3], q[0], b]]) Y.egik([[...c, z1], [...d, z1], [...e, h]], [[0, 0], [2 * W, 0], [W, 1.15]], BEYAZ, t); Y.kalip(q, z0, z1 + .4);
}
export const DILMENLER = { plaza, beyazIzgara, kivrik, ucParca, arduvaz, iskele, mavili, ev, kabin, barinak, bekci };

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
// yarısı ak, yarısı sarı uzun beton bariyer (New Jersey); r'nin kullanım sayısı ardından gelenlerin yerini belirler
function bariyer(Y, x, y, z, th, r) { const a = r() * 3 | 0; for (let i = 0; i < 73; i++) r(); Y.D.E.koy('beton', x, y, z, th + (r() - .5) * .16, null, ['#fffaf0', '#ffffff', '#ece8de'][a]); }
// yelpaze yapraklı palmiye
export function palmiye(G, x, y, z, h, tohum) {
  const r = rs(tohum), L = [], g = new THREE.CylinderGeometry(.13, .2, h, 9, 5); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = p.getY(i) + h / 2, f = 1 + .12 * Math.sin(q * 11); p.setXYZ(i, p.getX(i) * f + Math.sin(q * .6) * .06, q, p.getZ(i) * f); } } g.computeVertexNormals(); L.push(renkli(g, '#6d5a47')); const T = [[], [], []], n = 21, v = (a, b, c) => [a[0] + b[0] * c, a[1] + b[1] * c, a[2] + b[2] * c];
  for (let i = 0; i < n; i++) { const f = i * 2.39996 + r() * .3, e = 1.15 - 1.95 * i / n + (r() - .5) * .2, c = Math.cos(e), s = Math.sin(e), d = [Math.cos(f) * c, s, Math.sin(f) * c], yan = [-Math.sin(f), 0, Math.cos(f)], ust = [-Math.cos(f) * s, c, -Math.sin(f) * s], k = [Math.sin(h * .6) * .06, h - .05, 0], sap = .62 + r() * .2, o = v(k, d, sap), P = T[i % 3], m = 11; P.push(...v(k, yan, -.02), ...v(k, yan, .02), ...o); for (let j = 0; j < m; j++) { const a = (j / (m - 1) - .5) * 2.5, R = (.95 + r() * .12) * (1 - .22 * Math.abs(a) / 1.25), yo = a => v(v([0, 0, 0], d, Math.cos(a)), yan, Math.sin(a)), u0 = yo(a - .115), u1 = yo(a + .115), uc = v(yo(a), ust, -.16 - .1 * r()); P.push(...o, ...v(o, u0, R * .56), ...v(o, u1, R * .56), ...v(o, u0, R * .56), ...v(o, uc, R), ...v(o, u1, R * .56)); } }
  T.forEach((P, i) => L.push(ciftYuz(P, ['#5f7f3a', '#4c6c30', '#7a9146'][i]))); { const P = []; for (let i = 0; i < 9; i++) { const f = i * .7, a = [Math.cos(f) * .17, h - .25, Math.sin(f) * .17], b = [Math.cos(f + .5) * .17, h - .25, Math.sin(f + .5) * .17]; P.push(...a, ...b, Math.cos(f + .25) * .3, h - 1.15 - r() * .3, Math.sin(f + .25) * .3); } L.push(ciftYuz(P, '#8f7c58')); } koy(G, L, x, y, z, r() * 6);
}
export const boru = (G, x, y, z0, z1, r, c, n = 8) => { const g = new THREE.CylinderGeometry(r, r, z1 - z0, n); g.translate(x, (z0 + z1) / 2, -y); G.push(renkli(g, c)); };

// ---- göbek çevresi. yar: nirengi.js'teki ortak yardımcılar
export function dilmenler(Y, G, P, { cit, yonDirek, kucuk }) {
  const H = Y.H, t = 87, r = rs(16), C = [424.3, 274.9], kutup = (a, R) => [C[0] + R * Math.cos(a * Math.PI / 180), C[1] + R * Math.sin(a * Math.PI / 180)], z = (x, y) => H.zemin(x, y);
  // beton bariyer dizisi: kapalı kuzey yolunun ağzında, yayın dışında
  { const A = [[45, 29.3], [55, 29.3], [65, 29.8], [75, 30.6], [85, 31.6], [92, 32.3]].map(q => kutup(...q)), K = A.slice(1).map((b, i) => [A[i], b, uz(A[i], b)]), L = K.reduce((a, k) => a + k[2], 0), n = 10; for (let i = 0; i < n; i++) { let s = .8 + (L - 1.6) * i / (n - 1), j = 0; while (j < K.length - 1 && s > K[j][2]) s -= K[j++][2]; const [a, b, l] = K[j], q = ort(a, b, s / l); bariyer(Y, q[0], q[1], H.h(...q), Math.atan2(b[1] - a[1], b[0] - a[0]), r); } }
  // baskılı perde: mavi sac duvarın yola bakan yüzünde
  { const L = [[439.6, 306], [445.2, 304], [450.6, 301.3]], d = [0, uz(L[0], L[1])]; d.push(d[1] + uz(L[1], L[2])); for (let i = 0; i < 2; i++) { const k = kenarlar([L[i], L[i + 1]])[0], n = k.n, a = on(k, 0, .13), b = on(k, k.l, .13), y = q => H.h(...q) + .12; P.yuz('perde', [[...a, y(a)], [...b, y(b)], [...b, y(b) + 2.02], [...a, y(a) + 2.02]], [[d[i] / d[2], 0], [d[i + 1] / d[2], 0], [d[i + 1] / d[2], 1], [d[i] / d[2], 1]], n); } }
  // ilan direği ve mor afiş kutusu
  { const [x, y] = [425.4, 307.2], th = -.72, g = z(x, y), K = kenarlar(taban(x, y, th + Math.PI / 2, 1.5, .1)), k = K.find(q => q.n[0] * Math.cos(th) - q.n[2] * Math.sin(th) > .9); for (const u of [-.62, .62]) { const c = on(k, k.l / 2 + u, -.05); boru(G, c[0], c[1], g, g + 6.7, .045, '#3c4146'); } Y.kutle(cikma(k, 0, k.l, -.08, -.02), g + 2, g + 6.7, hex('#5a4aa6'), t, { alt: 1 }); for (const [ad, y0, h] of [['ilan1', 5.75, .92], ['ilan2', 5.1, .6], ['ilan2', 3.3, .62], ['ilan1', 2.62, .62], ['ilan2', 2.1, .46]]) P.as(ad, k, k.l / 2, g + y0, 1.44, h, .02); Y.kutle(cikma(k, .04, 1.46, -.02, .01), g + 3.98, g + 5.04, hex('#a4938a'), t);
    const c = [423.4, 309.3], g2 = z(...c), q = taban(c[0], c[1], -.95 + Math.PI / 2, 1.9, .5); Y.kutle(q, g2, g2 + 2.3, hex('#4a4fae'), t); const f = kenarlar(q).find(e => e.n[0] * Math.cos(-.95) - e.n[2] * Math.sin(-.95) > .9); P.as('afis', f, f.l / 2, g2 + .1, 1.86, 2.1, .02); }
  // çöp konteynerleri
  { const q = kutup(97.5, 33.2); Y.D.E.koy('konteyner', ...q, z(...q), -.2); } Y.D.E.koy('konteyner', 410.4, 309.4, z(410.4, 309.4), .72); Y.D.E.koy('konteyner', 411.6, 310.6, z(411.6, 310.6), .8, null, '#a9c4a4');
  // ön alan: açık renk döşeme, içinde koyu kavisler; palmiyeler, siyah fenerler, babalar, budanmış çit
  { const B = [[389.4, 313.6], [402.6, 306.2], [410.4, 306.4], [414.6, 312], [420.4, 320.6], [424, 330], [409, 344.6], [395.8, 347.2]], ic = (x, y) => { let c = false; for (let i = 0, j = B.length - 1; i < B.length; j = i++) if ((B[i][1] > y) !== (B[j][1] > y) && x < (B[j][0] - B[i][0]) * (y - B[i][1]) / (B[j][1] - B[i][1]) + B[i][0]) c = !c; return c; }, s = 1.5, h = (x, y) => z(x, y) + .03, renk = hex('#e6decb');
    for (let x = 388; x < 426; x += s) for (let y = 305; y < 349; y += s) { const Q = [[x, y], [x + s, y], [x + s, y + s], [x, y + s]]; if (Q.every(q => ic(...q) && !H.asfalt(...q))) Y.egik(Q.map(q => [...q, h(...q)]), Q.map(q => [q[0], q[1]]), renk, t, { ad: 'karo' }); }
    const yay = (cx, cy, R, a0, a1) => { const n = Math.ceil((a1 - a0) * R / .8); for (let i = 0; i < n; i++) { const [a, b] = [a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n], Q = [[R + .07, a], [R + .07, b], [R - .07, b], [R - .07, a]].map(([k, f]) => [cx + k * Math.cos(f), cy + k * Math.sin(f)]); if (Q.every(q => ic(...q))) Y.egik(Q.map(q => [...q, h(...q) + .012]), [[0, 0], [.8, 0], [.8, .14], [0, .14]], hex('#4a4640'), t); } }; for (const [x, y, R] of [[404, 310.5, 4.2], [404, 310.5, 7], [411.5, 319.5, 4.6], [411.5, 319.5, 7.6], [402, 326, 5], [402, 326, 8.4], [411, 334, 5.4]]) yay(x, y, R, 0, 6.283); }
  for (const [x, y, h, k] of [[396.3, 313.6, 3.7, 3], [399.4, 317.3, 3.9, 4], [403.6, 322.4, 4.1, 5], [406.4, 326.8, 3.8, 6]]) { palmiye(G, x, y, z(x, y), h, k); const c = new THREE.CylinderGeometry(.62, .7, .34, 14); c.translate(x, z(x, y) + .17, -y); G.push(renkli(c, '#b9b3a6')); }
  for (const [x, y] of [[395.6, 311.4], [412.3, 312.6], [400.6, 333]]) { const g = z(x, y); boru(G, x, y, g, g + 4.3, .055, '#1c1f22'); boru(G, x, y, g, g + .8, .1, '#1c1f22', 10); const k = new THREE.SphereGeometry(.2, 12, 9); k.translate(x, g + 4.5, -y); G.push(renkli(k, '#e9e7dc')); const u = new THREE.ConeGeometry(.27, .2, 12); u.translate(x, g + 4.76, -y); G.push(renkli(u, '#1c1f22')); G.push(kutuG(.3, .05, .3, x, g + 4.31, -y, '#1c1f22')); }
  for (let i = 0; i < 5; i++) { const [x, y] = ort([403.4, 306.3], [409.4, 307.6], i / 4); Y.D.E.koy('baba', x, y, z(x, y)); }
  cit(Y, [[412.9, 311.6], [417.4, 318], [420.6, 325.4]], 1.05, .95, '#4a6a33', t);
  // kuzeydoğudaki moloz duvarın ardında kuru otlu yamaç
  { const L = [[455.2, 290], [460.4, 286.2], [465.2, 282.6], [469.6, 279.6], [476, 276.8], [486, 273.4], [497, 270.6]]; for (let i = 1; i < L.length; i++) { const k = kenarlar([L[i - 1], L[i]])[0], q = (u, e, h) => { const c = on(k, u, e); return [...c, H.h(...c) + h]; }; for (const [e0, h0, e1, h1] of [[-.1, 1.15, -3.2, 2.3], [-3.2, 2.3, -9, 2.6]]) { const s = k.n[2] < 0 ? -1 : 1; Y.egik([q(0, e0 * s, h0), q(k.l, e0 * s, h0), q(k.l, e1 * s, h1), q(0, e1 * s, h1)], [[0, 0], [k.l, 0], [k.l, 4], [0, 4]], hex(i % 2 ? '#8a7a52' : '#7f7a4c'), t, { ad: 'cit' }); } } }
  // orta refüjlerin burnundaki yön levhaları
  yonDirek(Y, 390.6, 283.9, 0, [['dilok', 2.1, .92]], P, G, 3.1); kucuk(Y, 390.6, 283.9, 0, 'ok', .42, 1.08, .95, P, G); yonDirek(Y, 457.8, 265.6, 3.35, [['dilok', 2.1, .92]], P, G, 3.1); kucuk(Y, 457.8, 265.6, 3.35, 'ok', .42, 1.08, .8, P, G);
  if (Y.saydam) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Y.saydam, 3)); g.computeVertexNormals(); Y.D.ekle(g, new THREE.MeshStandardMaterial({ color: '#7fb59f', transparent: true, opacity: .38, roughness: .08, metalness: .25, side: THREE.DoubleSide, depthWrite: false }), { uzak: 260 }); Y.saydam = null; }
}
