// Bina geometrisi: duvarlar aks aks örülür (pencere ya da balkon kapısı), zemin katta dükkân sırası ve apartman girişi, kiremit ya da düz çatı,
// silmeler, balkonlar, tente, klima, baca. Yüzlerin görünüşü cephe.js'tedir; videolarda ve fotoğraflarda tanınan yapılar nirengi.js'te kurulur.
import * as THREE from '../vendor/three.module.min.js';
import { cepheler, Yuzler, hex, kenarlar, parca, otele, alan, taban } from './cephe.js';
import { doku, rs } from './doku.js';
import { nirengi } from './nirengi.js';
const EV = ['apt1', 'apt2', 'apt3', 'orange'], CAM = ['blue', 'glass', 'teal'];
// binaya göre duvar rengi (sıvası boyanan yüzler) ve ikinci renk
const RENK = {
  apt1: [['#efe6d2', '#c98f66'], ['#f3eee2', '#a9b4b6'], ['#e8d5ae', '#f3ead6'], ['#dcd8cd', '#8f9a9c'], ['#f1dfc6', '#b4674a'], ['#e6e8e4', '#c7b08c'], ['#edd6b4', '#efe8da'], ['#d6cfc0', '#e9e2d2']],
  apt2: [['#e2bf95', '#f1e6d2'], ['#ecdcbd', '#a96b48'], ['#d3aa84', '#efe3cf'], ['#f0e8d8', '#9c7a5c'], ['#e0cfae', '#b98a5e'], ['#dfc7a6', '#f2ead9']],
  apt3: [['#f2f3f1', '#ffffff'], ['#e2e5e5', '#cfd4d6'], ['#d8dcdc', '#ffffff'], ['#e9e2d6', '#c4b9a8'], ['#c9cdcc', '#eef0ef']],
  orange: [['#dfa173', '#f0dfc4'], ['#d28d62', '#ecd9bf'], ['#e6b988', '#c5774f'], ['#c97e5b', '#efdfc8'], ['#dfae93', '#f3e6d4']],
  white: [['#ffffff'], ['#eef1f3'], ['#e9e4da']], band: [['#ffffff'], ['#e6eaec'], ['#efe9dd']], grid: [['#ffffff'], ['#eceae4'], ['#dfe3e6']], grid2: [['#ffffff'], ['#ddd6cd']], balcony: [['#ffffff'], ['#f1e7d8']], tower: [['#ffffff'], ['#dde3e8']], factory: [['#ffffff'], ['#eceae2'], ['#dfe6ea']],
};
const KIREMIT = ['#b8623f', '#a95638', '#c4714b', '#9b4e36', '#b06a4e'], BETON = '#cfcabf', KAIDE = '#a49c8f';

export class Yapi {
  constructor(D, C) {
    this.D = D; this.H = D.H; this.C = C; this.A = new Yuzler(this.C); this.I = new Yuzler(this.C); this.G = [];
  }
  // tabanın altındaki en alçak ve en yüksek zemin
  yer(p) { let dip = 1e9, mx = -1e9; for (const [x, y] of p) { const h = this.H.h(x, y); dip = Math.min(dip, h); mx = Math.max(mx, h); } return [dip, mx]; }
  // gölge kalıbı: yalnız gölge haritasında çizilen sade duvarlar
  kalip(p, y0, y1) { for (const { a, b } of kenarlar(p)) for (const [q, y] of [[a, y0], [b, y0], [b, y1], [a, y0], [b, y1], [a, y1]]) this.G.push(q[0], y, -q[1]); }
  ucgen(...Q) { for (const q of Q) this.G.push(...q); }
  // hücre ölçüsüyle duvar: nu aks, nv kat; ku, kv başlangıç hücresi
  hucre(k, y0, y1, ad, nu, nv, c, t, o = {}) { const { ku = 0, kv = 0, h0 = 0, Y = this.A } = o; Y.duvar(k.a, k.b, y0, y1, k.n, ad, ku, ku + nu, kv, kv + nv, c, t, h0); }
  // metre ölçüsüyle düz duvar
  duz(k, y0, y1, c, t = 0, o = {}) { const { ad = 'duz', h0 = 0, Y = this.A } = o, q = this.C.ayar[ad]; Y.duvar(k.a, k.b, y0, y1, k.n, ad, 0, k.l / q.ak, 0, (y1 - y0) / q.kt, c, t, h0); }
  duzler(p, y0, y1, c, t, o) { for (const k of kenarlar(p)) this.duz(k, y0, y1, c, t, o); }
  // yatay yüzey (alt: aşağı bakan)
  yatay(p, y, c, t = 0, o = {}) {
    const { ad = 'cati', Y = this.A, alt } = o, q = this.C.ayar[ad], k = this.C.no[ad], i0 = Y.P.length / 3, n = [0, alt ? -1 : 1, 0]; for (const [X, Z] of p) Y.kose(X, y, -Z, n, X / (q.HU * q.ak), Z / (q.HV * q.kt), c, t, 3, 9, k);
    for (const f of THREE.ShapeUtils.triangulateShape(p.map(v => new THREE.Vector2(...v)), [])) { const [a, b, d] = f.map(i => p[i]), s = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0 === !alt ? f : [f[0], f[2], f[1]]; Y.I.push(i0 + s[0], i0 + s[1], i0 + s[2]); }
  }
  // iki çokgen arasındaki yatay şerit (dış, iç)
  halka(p0, p1, y, c, t = 0, o = {}) { const { ad = 'duz', Y = this.A, alt } = o, q = this.C.ayar[ad], k = this.C.no[ad], n = [0, alt ? -1 : 1, 0], m = p0.length, i0 = Y.P.length / 3; for (const p of [p0, p1]) for (const [X, Z] of p) Y.kose(X, y, -Z, n, X / (q.HU * q.ak), Z / (q.HV * q.kt), c, t, 3, 9, k); for (let i = 0; i < m; i++) { const j = (i + 1) % m, a = i0 + i, b = i0 + j, d = b + m, e = a + m; if (alt) Y.I.push(a, d, b, a, e, d); else Y.I.push(a, b, d, a, d, e); } }
  // duvardan taşan kuşak
  silme(p, y0, y1, e, c, t = 0, o = {}) { const P = otele(p, e); this.duzler(P, y0, y1, c, t, { h0: 6, ...o }); this.halka(P, p, y1, c, t, o); this.halka(P, p, y0, c, t, { ...o, alt: 1 }); }
  // düz çatı: parapet, iç yüzü ve harpuşta
  teras(p, y, h, c, t, o = {}) { const { k = .28, ha = BETON, d = 0 } = o, ic = otele(p, -k), H = hex(ha); this.duzler(p, y, y + h, c, t, { h0: 9 }); this.halka(p, ic, y + h, H, t); if (d < 420) for (const e of kenarlar(ic)) this.duz({ ...e, a: e.b, b: e.a, n: [-e.n[0], 0, -e.n[2]] }, y, y + h, c, t, { h0: 4 }); this.yatay(ic, y + .02, hex(o.zemin || '#b9b3a8'), t); }
  // kutu: taban çokgeni y0..y1, üstü kapalı
  kutle(p, y0, y1, c, t = 0, o = {}) { this.duzler(p, y0, y1, c, t, { h0: 3, ...o }); this.yatay(p, y1, c, t, { ad: 'duz', ...o }); if (o.alt) this.yatay(p, y0, c, t, { ad: 'duz', ...o, alt: 1 }); }
  // eğik dörtgen ya da üçgen (köşeler [x, kuzey, yükseklik]); w: metre cinsinden doku yerleri
  egik(Q, w, c, t = 0, o = {}) { const { ad = 'duz', Y = this.A } = o; Y.yuz(Q.map(q => [q[0], q[2], -q[1]]), w, ad, c, t); }
  // dört köşeli tabana kırma çatı; saçak e metre taşar. Döner: mahya yüksekliği
  kirma(p, y, e, c, t, eg = .46) {
    const P = otele(p, e), l = kenarlar(P).map(k => k.l), q = l[0] + l[2] < l[1] + l[3] ? [P[1], P[2], P[3], P[0]] : P, or = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], M1 = or(q[1], q[2]), M3 = or(q[3], q[0]), L = Math.hypot(M1[0] - M3[0], M1[1] - M3[1]), W = (Math.hypot(q[1][0] - q[2][0], q[1][1] - q[2][1]) + Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1])) / 2, g = Math.min(W / 2, L / 2 - .01), ux = (M1[0] - M3[0]) / L, uy = (M1[1] - M3[1]) / L, h = W / 2 * eg, R0 = [M3[0] + ux * g, M3[1] + uy * g, y + h], R1 = [M1[0] - ux * g, M1[1] - uy * g, y + h], K = hex(c), B = q.map(v => [v[0], v[1], y]);
    const yuz = (...Q) => { const [a, b] = Q, m = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / m, dy = (b[1] - a[1]) / m; this.egik(Q, Q.map(v => { const X = v[0] - a[0], Z = v[1] - a[1], d = -X * dy + Z * dx; return [X * dx + Z * dy, Math.hypot(d, v[2] - y)]; }), K, t, { ad: 'kiremit' }); this.G.push(...[0, 1, 2].flatMap(i => [Q[i][0], Q[i][2], -Q[i][1]])); if (Q[3]) this.G.push(...[0, 2, 3].flatMap(i => [Q[i][0], Q[i][2], -Q[i][1]])); };
    yuz(B[0], B[1], R1, R0); yuz(B[2], B[3], R0, R1); yuz(B[1], B[2], R1); yuz(B[3], B[0], R0); const s = hex('#d9d3c6'); this.duzler(P, y - .2, y, s, t, { h0: 6 }); this.halka(P, p, y - .2, hex('#c9c1b2'), t, { alt: 1 }); return { h, R0, R1 };
  }
  // k kenarında, solundan m metre içeride, h yüksekliğinde balkon; tip 0 dolu, 1 cam, 2 demir, 3 kapatılmış
  balkon(k, m, h, w, tip, c, t, d = 1.15) {
    const i = tip & 1, j = tip >> 1, y1 = h + (tip === 3 ? 2.98 : 1.15), v0 = j, v1 = j + (y1 - h) / 3.1, Y = this.I, on = (u, e) => [k.a[0] + k.dx * u + k.n[0] * e, k.a[1] + k.dy * u - k.n[2] * e], A = on(m - w / 2, 0), B = on(m + w / 2, 0), A1 = on(m - w / 2, d), B1 = on(m + w / 2, d), q = d / w, u0 = i + 2 * (m * 3 | 0); h -= .15;
    Y.duvar(A1, B1, h, y1 - .15, k.n, 'balk', u0, u0 + 1, v0, v1, c, t, 5); Y.duvar(A, A1, h, y1 - .15, [-k.dx, 0, k.dy], 'balk', u0, u0 + q, v0, v1, c, t, 5); Y.duvar(B1, B, h, y1 - .15, [k.dx, 0, -k.dy], 'balk', u0 + 1 - q, u0 + 1, v0, v1, c, t, 5); this.yatay([A, A1, B1, B], h, hex('#bdb6a8'), t, { ad: 'duz', Y, alt: 1 }); if (tip !== 3) this.egik([[...A, h + .16], [...A1, h + .16], [...B1, h + .16], [...B, h + .16]], [[0, 0], [0, d], [w, d], [w, 0]], hex('#a59d90'), t, { Y });
  }
  // duvara asılı küçük kutu (klima dış ünitesi)
  klima(k, m, h, t) { const w = .85, d = .3, Y = this.I, on = (u, e) => [k.a[0] + k.dx * u + k.n[0] * e, k.a[1] + k.dy * u - k.n[2] * e], A = on(m - w / 2, .06), B = on(m + w / 2, .06), A1 = on(m - w / 2, d + .06), B1 = on(m + w / 2, d + .06), B_ = [1, 1, 1], v0 = 1.4 / 3.1, v1 = 1.98 / 3.1; Y.duvar(A1, B1, h, h + .58, k.n, 'balk', .2 / 3.3, 1.05 / 3.3, v0, v1, B_, t, 5); Y.duvar(A, A1, h, h + .58, [-k.dx, 0, k.dy], 'balk', 1.2 / 3.3, 1.5 / 3.3, v0, v1, B_, t, 5); Y.duvar(B1, B, h, h + .58, [k.dx, 0, -k.dy], 'balk', 1.2 / 3.3, 1.5 / 3.3, v0, v1, B_, t, 5); this.yatay([A, A1, B1, B], h, hex('#8c8f8e'), t, { ad: 'duz', Y, alt: 1 }); }
  // dükkân tentesi: m metreden w genişliğinde, çizgili ya da düz
  tente(k, m, w, h, c, t, cizgi, d = 1.25, dus = .55) {
    const Y = this.I, on = (u, e) => [k.a[0] + k.dx * u + k.n[0] * e, k.a[1] + k.dy * u - k.n[2] * e], A = on(m, .03), B = on(m + w, .03), A1 = on(m, d), B1 = on(m + w, d), [i, j] = cizgi ? [0, 1] : [1, 0], u0 = i + .002, u1 = i + Math.min(.998, w / 3.3), v0 = j + 1.42 / 3.1, v1 = j + 2.98 / 3.1, no = this.C.no.balk, L = Math.hypot(d, dus), n = [k.n[0] * dus / L, d / L, k.n[2] * dus / L];
    for (const s of [1, -1]) { const q = Y.kose(A1[0], h - dus, -A1[1], n.map(v => v * s), u0 / 2, v0 / 2, c, t, 3, 5, no); Y.kose(B1[0], h - dus, -B1[1], n.map(v => v * s), u1 / 2, v0 / 2, c, t, 3, 5, no); Y.kose(B[0], h, -B[1], n.map(v => v * s), u1 / 2, v1 / 2, c, t, 3, 5, no); Y.kose(A[0], h, -A[1], n.map(v => v * s), u0 / 2, v1 / 2, c, t, 3, 5, no); if (s > 0) Y.I.push(q, q + 1, q + 2, q, q + 2, q + 3); else Y.I.push(q, q + 2, q + 1, q, q + 3, q + 2); }
    Y.duvar(A1, B1, h - dus - .22, h - dus, k.n, 'balk', u0, u1, v0, v0 + .07, c, t, 5);
  }
  // baca, asansör kulesi gibi çatı parçaları
  baca(x, y, z, th, h, c, t) { this.kutle(taban(x, y, th, .62, .62), z, z + h, hex(c), t, { h0: 9 }); this.kutle(taban(x, y, th, .8, .8), z + h, z + h + .1, hex('#8c857a'), t, { h0: 9 }); }

  // ---- haritadaki sıradan bir bina
  bina(b, r) {
    const p = []; for (let i = 0; i < b.p.length; i += 2) p.push([b.p[i], b.p[i + 1]]); const [dip, mx] = this.yer(p), K = kenarlar(p), t = 1 + (r() * 250 | 0), kalan = Array.from({ length: 5 }, r), st = b.s, ev = EV.includes(st), cam = CAM.includes(st), fab = st === 'factory', kt = this.C.ayar[st].kt, B = alan(p), yk = b.d < 130, R = RENK[st] || [['#ffffff']], [c1, c2] = R[kalan[0] * R.length | 0], c = hex(c1), cc = hex(c2 || c1);
    const kat = !(ev || st === 'balcony') ? 0 : b.f > 2 ? 1 : 0, lobi = !kat && !fab && st !== 'raw' && b.f > 3 && b.d < 260 ? 1 : 0, zem = kat || lobi ? 3.7 : 0, gov = mx + zem, nf = b.f - (kat || lobi), ust = gov + nf * kt, kirma = ev && p.length === 4 && b.f <= 7 && kalan[1] < (b.f < 3 ? .62 : .55) && Math.min(...K.map(k => k.l)) > 5; this.kalip(p, dip - 1, ust + (kirma ? 0 : .9));
    // hangi yüzler yola bakıyor: önünde asfalt varsa dükkân, tente ve daha çok balkon
    const on = K.map(k => b.d < 260 && k.l > 5 && [5, 9, 14, 19].some(m => this.H.asfalt((k.a[0] + k.b[0]) / 2 + k.n[0] * m, (k.a[1] + k.b[1]) / 2 - k.n[2] * m))), ad = i => i * 7 + t;
    if (mx - dip > .05) for (const k of K) this.duz(k, dip - 1, mx, hex(KAIDE), t, { h0: dip - 1 - mx });
    K.forEach((k, i) => {
      const n = Math.max(1, Math.round(k.l / this.C.ayar[st].ak)), dar = k.l < 1.7, al = k.l / n;
      if (dar) { if (zem) this.duz(k, mx, gov, kat ? hex('#b8ae9f') : hex('#9a9fa3'), t); if (ev || st === 'white' || st === 'balcony') this.duz(k, gov, ust, c, t, { h0: zem }); else this.hucre(k, gov, ust, st, .02, nf, c, t, { h0: zem, ku: .001 }); }
      else if (fab) for (let f = 0; f < b.f; f++) this.hucre(k, gov + f * kt, gov + (f + 1) * kt, st, n, 1, c, t, { ku: 2 * i, kv: f === b.f - 1 && b.f > 1 ? 3 : f === b.f - 2 || b.f === 1 ? 2 : f ? 1 : 0, h0: f * kt });
      else {
        if (lobi) this.hucre(k, mx, gov, 'lobi', n, 1, c, t, { ku: ad(i) }); else if (kat) this.zemin(k, i, n, al, mx, gov, on[i], b, c, t, r);
        if (!ev) this.hucre(k, gov, ust, st, n, nf, c, t, { ku: 2 * ad(i), kv: kalan[2] * 2 | 0, h0: zem });
        else if (b.d > 230) this.hucre(k, gov, ust, st, n, nf, c, t, { ku: 2 * ad(i), h0: zem });
        else {                             // aks aks: 0 pencere, 1 balkon kapısı. Yan ve arka yüzlerde balkon seyrek
          const bal = b.f > 2 && b.d < 150 && this.D.K.balkon && k.l > 7 && (on[i] || kalan[3] < .5 || i % 2 === (kalan[4] * 2 | 0)), kay = n > 4 ? 1 : (t + i) % 2, renkli = kalan[4] < .42, tip = kalan[2] < .36 ? 0 : kalan[2] < .62 ? 1 : kalan[2] < .86 ? 2 : 0;
          for (let q = 0; q < n; q++) {
            const kp = bal && (q + kay) % 2 === 0 && (n < 5 || (q > 0 && q < n - 1)), s = parca(k, q * al, (q + 1) * al), y0 = gov, ck = kp && renkli ? cc : c; this.hucre(s, y0, ust, st, 1, nf, ck, t, { ku: (kp ? 1 : 0) + 2 * (q + ad(i)), h0: zem });
            if (kp) { if (b.d < 105) for (let f = 0; f < nf; f++) this.balkon(k, (q + .5) * al, gov + f * kt + .1, Math.min(3.05, al * .95), r() < .22 && tip !== 1 ? 3 : tip, renkli ? c : cc, t, kalan[3] * .35 + .95); } else if (b.d < 62) for (let f = 0; f < nf; f++) if (r() < .13) this.klima(k, (q + .5) * al + (r() < .5 ? -.35 : .35), gov + f * kt + .22, t);
          }
        }
      }
    });
    if (kat && yk) this.silme(p, gov - .12, gov + .16, .16, hex(ev && kalan[1] > .5 ? '#d8d2c5' : '#bfb8aa'), t); if (cam && yk) this.silme(p, ust - .2, ust + .1, .12, hex('#aeb6ba'), t, { ad: 'komur' });
    let cx = 0, cy = 0; for (const [x, y] of p) { cx += x / p.length; cy += y / p.length; } const uz = K.reduce((a, k) => k.l > a.l ? k : a), th = Math.atan2(uz.dy, uz.dx);
    if (kirma) { const q = this.kirma(p, ust + .06, b.f < 3 ? .45 : .62, KIREMIT[kalan[4] * 5 | 0], t); if (b.d < 230) for (let i = 0; i < (b.f > 2 ? 2 : 1); i++) { const u = .25 + .5 * r(), x = q.R0[0] + (q.R1[0] - q.R0[0]) * u + (r() - .5) * 2, y = q.R0[1] + (q.R1[1] - q.R0[1]) * u + (r() - .5) * 2; this.baca(x, y, ust + q.h * .55, th, q.h * .45 + .9, i ? '#b9b2a4' : '#a7644a', t); } return; }
    if (fab && B > 900 && p.length < 9 && b.d < 420) { this.teras(p, ust, .7, c, t, { d: b.d, ha: '#dfe2e2' }); this.testere(p, ust, uz, t); return; }
    this.teras(p, ust, ev || st === 'raw' ? .9 : 1.15, ev || st === 'balcony' ? c : st === 'raw' || st === 'dark' ? hex('#8d887e') : st === 'grid2' ? hex('#9b8f81') : hex('#d3d5d3'), t, { d: b.d }); if (yk && !cam) this.silme(p, ust - .06, ust + .14, .14, hex('#cbc5b8'), t);
    if (b.f > 3 && b.d < 420 && B > 110) {        // asansör kulesi, depo ve merdiven evi
      const w = Math.min(6, Math.sqrt(B) * .34), q = taban(cx + (kalan[1] - .5) * 2, cy + (kalan[2] - .5) * 2, th, w, w * .75), h = b.f > 11 ? 4.2 : 2.7; this.kutle(q, ust, ust + h, hex(b.f > 11 ? '#b3b8ba' : '#d5cfc3'), t, { h0: 9 }); this.kalip(q, ust, ust + h); if (b.f < 12 && b.d < 260) for (let i = 0; i < 3; i++) { const x = cx + (r() - .5) * Math.sqrt(B) * .6, y = cy + (r() - .5) * Math.sqrt(B) * .6; if (i < 2) this.baca(x, y, ust, th, 1.5 + r(), i ? '#b9b2a4' : '#c9c3b6', t); else this.kutle(taban(x, y, th, 1.5, 1.1), ust + .4, ust + 1.6, hex('#d5dadc'), t, { h0: 9 }); }
      if (b.f > 11 && b.d < 700) { const i2 = otele(p, -2.6); if (alan(i2) > 60) { this.duzler(i2, ust, ust + 3.1, hex('#8f979c'), t, { ad: 'komur', h0: 9 }); this.yatay(i2, ust + 3.1, hex('#b9b3a8'), t); this.kalip(i2, ust, ust + 3.1); } }
    }
  }
  // apartman zemin katı: yola bakan yüzde dükkânlar ve bir giriş, öbür yüzlerde pencere, kepenk
  zemin(k, i, n, al, y0, y1, on, b, c, t, r) {
    let son = -1; const gir = (n * .5 | 0); for (let q = 0; q < n; q++) {
      const s = parca(k, q * al, (q + 1) * al); let ad = 'zem0', no = q === gir && (on || i === 0) ? 0 : r() < .72 ? 1 : 2 + (r() * 2 | 0); if (on && no) { let z; do z = r() * 12 | 0; while (z === son); son = z; ad = 'zem' + (1 + (z >> 2)); no = z & 3; }
      this.hucre(s, y0, y1, ad, 1, 1, c, t + q * 3 & 255, { ku: (no & 1) + 2 * q, kv: no >> 1 }); if (on && ad !== 'zem0' && b.d < 75 && r() < .42) this.tente(k, q * al + .12, al - .24, y0 + 2.92, hex(['#b23a30', '#2e6a4a', '#2f5d92', '#c98a2b', '#8c8f90'][r() * 5 | 0]), t, r() < .5);
    }
  }
  // fabrika çatısı: kuzeye bakan testere dişleri
  testere(p, y, uz, t) {
    const c = Math.cos(Math.atan2(uz.dy, uz.dx)), s = Math.sin(Math.atan2(uz.dy, uz.dx)), L = p.map(([x, z]) => [x * c + z * s, -x * s + z * c]), u0 = Math.min(...L.map(q => q[0])) + 1.5, u1 = Math.max(...L.map(q => q[0])) - 1.5, v0 = Math.min(...L.map(q => q[1])) + 1.5, v1 = Math.max(...L.map(q => q[1])) - 1.5; if (Math.abs(alan(p)) < (u1 - u0 + 3) * (v1 - v0 + 3) * .8) return;
    const n = Math.max(2, Math.round((u1 - u0) / 9)), d = (u1 - u0) / n, h = 2.3, N = (u, v, z) => [u * c - v * s, u * s + v * c, y + z], m = hex('#9aa2a6'); for (let i = 0; i < n; i++) { const a = u0 + i * d, b = a + d; this.egik([N(a, v0, .1), N(b, v0, h), N(b, v1, h), N(a, v1, .1)], [[0, 0], [d, 0], [d, v1 - v0], [0, v1 - v0]], m, t); this.egik([N(b, v0, h), N(b, v0, .1), N(b, v1, .1), N(b, v1, h)], [[0, 2], [0, 0], [v1 - v0, 0], [v1 - v0, 2]], hex('#6f858f'), t); this.egik([N(a, v0, .1), N(b, v0, .1), N(b, v0, h)], [[0, 0], [d, 0], [d, h]], hex('#d2d5d4'), t); this.egik([N(b, v1, .1), N(a, v1, .1), N(b, v1, h)], [[0, 0], [d, 0], [0, h]], hex('#d2d5d4'), t); }
  }
  bitir() {
    const D = this.D, g = this.A.geo(), i = this.I.geo(), k = new THREE.BufferGeometry(); k.setAttribute('position', new THREE.Float32BufferAttribute(this.G, 3)); k.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.G.length).fill(127), 3, true)); this.say = [g.index.count / 3, i.index.count / 3];
    D.ekle(k, new THREE.MeshBasicMaterial(), { golge: true, yalnizGolge: true }); D.ekle(g, this.C.m); if (i.index.count) D.ekle(i, this.C.m, { golge: true, ayna: D.K.aynaKare > 2, uzak: 210 }); this.A = this.I = this.G = null;
  }
}
export async function binalar(D) {
  const Y = new Yapi(D, await cepheler(D.K, D.makroD ??= doku(D.D.makro, { veri: true, an: 2 })));
  nirengi(Y); D.W.bld.forEach((b, i) => { if (b.s !== 'ozel') Y.bina(b, rs(9 + i * 131)); }); Y.bitir(); return Y;
}
