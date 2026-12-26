// yama.js'in listelediği sokak ayrıntılarını çizer: zemini izleyen katmanlı duvarlar, çit ve perdeler, dikenli tel sarmalı, döşeli alanlar, eşyalar, levhalar ve
// perde resimleri. Yamaçların yüzeyi dunya.js'te (yamac), otları agac.js'tedir.
import * as THREE from '../vendor/three.module.min.js';
import { hex, taban } from './cephe.js';
import { Pano } from './pano.js';
import { ilanlar } from './ilan.js';
import { BORDUR } from './harita.js';
import { BOY } from './cevre.js';

const boylar = P => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return L; };
// çizginin m metresindeki nokta ve yön
const bul = (P, L, m) => { let j = 1; while (j < L.length - 1 && L[j] < m) j++; const t = (m - L[j - 1]) / (L[j] - L[j - 1] || 1), a = P[j - 1], b = P[j]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0])]; };
// her köşede sola bakan birim dikme; gönye köşede kalınlık korunur
const dikmeler = P => P.map((p, i) => { const f = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; }, u = f(P[Math.max(0, i - 1)], P[Math.max(1, i)]), v = f(P[Math.min(P.length - 2, i)], P[Math.min(P.length - 1, i + 1)]), x = u[0] + v[0], y = u[1] + v[1], l = Math.hypot(x, y) || 1; return [x / l, y / l, Math.min(1.8, 2 / l)]; });

// yüzü çizginin soluna (yola) bakan duvar
export function duvar(Y, q) {
  const { ad, P, h, kal = .24, c = '#ffffff', kap, dikme, t = 41, ust = '#b7b2a6' } = q, A = Y.A, H = Y.H, ay = Y.C.ayar[ad], k = Y.C.no[ad], kd = Y.C.no.duz, r = hex(c), L = boylar(P), T = L.at(-1), n = P.length, N = dikmeler(P), HU = ay.HU * ay.ak, HV = ay.HV * ay.kt, hh = m => Array.isArray(h) ? h[0] + (h[1] - h[0]) * m / T : h;
  const kes = e => P.map((p, i) => [p[0] + N[i][0] * N[i][2] * e, p[1] + N[i][1] * N[i][2] * e]), F = kes(kal / 2), B = kes(-kal / 2), z = P.map(p => H.h(p[0], p[1]) + BORDUR);
  // S: köşeler; y0, y1: zemine göre alt ve üst; yon 1 ön, -1 arka
  const yuz = (S, y0, y1, yon, kat, C, u, v) => { for (let i = 1; i < n; i++) { const [a, b] = yon > 0 ? [i, i - 1] : [i - 1, i], w = m => { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) || 1, s = [-(P[i][1] - P[i - 1][1]) / d, (P[i][0] - P[i - 1][0]) / d], f = N[m][0] * s[0] + N[m][1] * s[1] > .94 ? N[m] : s; return [f[0] * yon, 0, -f[1] * yon]; }, U = m => (yon > 0 ? T - L[m] : L[m]) / u, o = A.P.length / 3; for (const [m, e] of [[a, 0], [b, 0], [b, 1], [a, 1]]) { const g = e ? y1(m) : y0(m); A.kose(S[m][0], z[m] + g, -S[m][1], w(m), U(m), g / v, C, t, ay.ak, g, kat); } A.I.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
  const yatay = (S0, S1, y, C) => { for (let i = 1; i < n; i++) { const o = A.P.length / 3; for (const [S, m] of [[S0, i], [S0, i - 1], [S1, i - 1], [S1, i]]) A.kose(S[m][0], z[m] + y(m), -S[m][1], [0, 1, 0], S[m][0] / 4, S[m][1] / 4, C, t, 3, 9, kd); A.I.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
  const y0 = () => -.35, y1 = m => hh(L[m]); yuz(F, y0, y1, 1, k, r, HU, HV); yuz(B, y0, y1, -1, k, r, HU, HV);
  for (const [m, s] of [[0, -1], [n - 1, 1]]) { const o = A.P.length / 3, d = [N[m][1] * s, 0, N[m][0] * s], [a, b] = s > 0 ? [B, F] : [F, B]; for (const [S, u, e] of [[a, 0, 0], [b, kal, 0], [b, kal, 1], [a, 0, 1]]) { const g = e ? y1(m) : -.35; A.kose(S[m][0], z[m] + g, -S[m][1], d, u / HU, g / HV, r, t, ay.ak, g, k); } A.I.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2); }
  let ye = y1; if (kap) { const [ta, yk, rk] = kap, K = hex(rk || '#c9c4b8'), F2 = kes(kal / 2 + ta), B2 = kes(-kal / 2 - ta); ye = m => y1(m) + yk; yuz(F2, m => y1(m) - (ta > .05 ? .02 : 0), ye, 1, kd, K, 4, 4); yuz(B2, y1, ye, -1, kd, K, 4, 4); yatay(F2, B2, ye, K); } else yatay(F, B, y1, hex(ust));
  if (dikme) { const { ara, en, boy, renk = '#c9c4b8', ad: da = 'duz', pay = .14, sap } = dikme, m = Math.max(1, Math.round(T / ara)); for (let i = 0; i <= m; i++) { const [x, y, th] = bul(P, L, T * i / m), zz = H.h(x, y) + BORDUR, p = taban(x, y, th, en, kal + pay); Y.kutle(p, zz - .35, zz + boy, hex(renk), t + i % 7, { ad: da }); if (sap) Y.kutle(taban(x, y, th, en + sap[0] * 2, kal + pay + sap[0] * 2), zz + boy, zz + boy + sap[1], hex(sap[2] || renk), t); Y.kalip(p, zz - .3, zz + boy); } }
  for (let i = 1; i < n; i++) { const g = m => [z[m] - .35, z[m] + ye(m)], [a0, a1] = g(i - 1), [b0, b1] = g(i), f = (S, m, y) => [S[m][0], y, -S[m][1]]; Y.ucgen(f(F, i, b0), f(F, i - 1, a0), f(F, i - 1, a1), f(F, i, b0), f(F, i - 1, a1), f(F, i, b1), f(B, i - 1, a0), f(B, i, b0), f(B, i, b1), f(B, i - 1, a0), f(B, i, b1), f(B, i - 1, a1), f(F, i, b1), f(F, i - 1, a1), f(B, i - 1, a1), f(F, i, b1), f(B, i - 1, a1), f(B, i, b1)); }
}

// çokgeni e metrelik karelere böler ki yüzey eğimli zemine otursun
const kirp = (p, eks, v, yon) => { const Q = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], da = (a[eks] - v) * yon, db = (b[eks] - v) * yon; if (da >= 0) Q.push(a); if (da * db < 0) { const t = da / (da - db); Q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return Q; };
function dosemeler(D, L) {
  const T = {}, H = D.H, e = 3; for (const { p, m, kot } of L) {
    const o = T[m] ??= { P: [], N: [], U: [], I: [] }, X = p.map(q => q[0]), Z = p.map(q => q[1]), b = BOY[{ a: 'asfalt', s: 'dokme', k: 'kaldirim', g: 'cim', r: 'toprak', b: 'toprak' }[m]][0];
    for (let x = Math.floor(Math.min(...X) / e) * e; x < Math.max(...X); x += e) { const s = kirp(kirp(p, 0, x, 1), 0, x + e, -1); if (s.length < 3) continue; for (let y = Math.floor(Math.min(...Z) / e) * e; y < Math.max(...Z); y += e) { const q = kirp(kirp(s, 1, y, 1), 1, y + e, -1); if (q.length < 3) continue; const i0 = o.P.length / 3; for (const [u, v] of q) { const nx = -(H.h(u + 3, v) - H.h(u - 3, v)) / 6, ny = -(H.h(u, v + 3) - H.h(u, v - 3)) / 6; o.P.push(u, H.h(u, v) + BORDUR + kot, -v); o.N.push(nx, 1, -ny); o.U.push(u / b, v / b); } for (const f of THREE.ShapeUtils.triangulateShape(q.map(v => new THREE.Vector2(...v)), [])) { const [a, c, d] = f.map(i => q[i]), yon = (c[0] - a[0]) * (d[1] - a[1]) - (c[1] - a[1]) * (d[0] - a[0]); if (Math.abs(yon) < 1e-6) continue; o.I.push(i0 + f[0], i0 + f[yon > 0 ? 1 : 2], i0 + f[yon > 0 ? 2 : 1]); } } }
  }
  for (const m in T) { const g = new THREE.BufferGeometry(), F = a => new THREE.Float32BufferAttribute(a, 3); g.setAttribute('position', F(T[m].P)); g.setAttribute('normal', F(T[m].N)); g.normalizeNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(T[m].U, 2)); g.setIndex(T[m].I); D.ekle(g, D.M[m]); }
}

export function sokakPano(K) { const P = new Pano(K.doku > 512 ? 2048 : K.levha > 512 ? 1024 : 512); ilanlar(P); return P; }
// ortası (x, y), alt kenarı z yüksekliğinde (deniz seviyesinden), th yönüne bakan w x h'lik resim
export const levha = (P, ad, x, y, z, th, w, h, e = .05) => { const c = Math.cos(th), s = Math.sin(th), f = (u, v) => [x + s * u + c * e, y - c * u + s * e, z + v]; P.yuz(ad, [f(w / 2, 0), f(-w / 2, 0), f(-w / 2, h), f(w / 2, h)], [[0, 0], [1, 0], [1, 1], [0, 1]], [c, 0, -s]); };

export function sokak(Y, P) {
  const D = Y.D, H = Y.H, Z = H.W.yama, E = D.E, yer = (x, y) => D.yer(x, y), z0 = (x, y) => H.zemin(x, y);
  for (const q of Z.duvar) duvar(Y, q);
  for (const q of Z.cit) { const k = Array.isArray(q.h) ? (m, T) => q.h[0] + (q.h[1] - q.h[0]) * m / T : q.h || 0; E.dizi(q.ad, q.P, q.boy, { zemin: q.h ? z0 : yer, h: k, s: q.s || [1, 1], renk: q.renk || null, son: q.son, atla: q.atla }); }
  for (const { P: L, h } of Z.tel) { const S = D.sarmal ??= [], M = boylar(L), T = M.at(-1); let e = null; for (let i = 0; i <= T * 9; i++) { const [x, y, th] = bul(L, M, Math.min(T, i / 9)), f = i * .95, w = [x - Math.sin(th) * Math.cos(f) * .17, z0(x, y) + h + .2 + Math.sin(f) * .17, -(y + Math.cos(th) * Math.cos(f) * .17)]; if (e) S.push(...e, ...w); e = w; } }
  for (const { P: L, h, n, sark } of Z.kablo) { const S = D.kablo ??= []; for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], za = yer(...a), zb = yer(...b), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, m = Math.max(4, Math.round(l / 4)); for (let k = 0; k < n; k++) { const e = (k - (n - 1) / 2) * .34, d = k % 2 * .3; let o = null; for (let j = 0; j <= m; j++) { const t = j / m, w = [a[0] + (b[0] - a[0]) * t + nx * e, za + (zb - za) * t + h - d - 4 * sark * t * (1 - t), -(a[1] + (b[1] - a[1]) * t + ny * e)]; if (o) S.push(...o, ...w); o = w; } } } }
  dosemeler(D, Z.yer);
  for (const [ad, x, y, th, e] of Z.esya) E.koy(ad, x, y, yer(x, y) + (e.h || 0), th, e.s || null, e.renk || null, e.egim || 0);
  for (const q of Z.levha) { const b = yer(q.x, q.y); levha(P, q.ad, q.x, q.y, b + q.z, q.th, q.w, q.h, q.e ?? .05); if (q.direk) { const k = q.direk > 1 ? 1.9 : 1, ay = q.w > 1.7 ? [-q.w * .36, q.w * .36] : [0]; for (const u of ay) E.koy('levhad', q.x + Math.sin(q.th) * u, q.y - Math.cos(q.th) * u, b - .1, q.th, [k, q.z + q.h * .94 + .1, k]); } }
  // çizgi boyunca yan yana resimler: soldan sağa (yoldan bakınca) L: [[ad, en], …]
  for (const { P: L, R, y0, y1, e = .09 } of Z.resim) { const M = boylar(L), T = M.at(-1); let s = T; for (const [ad, en] of R) { const u0 = s, u1 = Math.max(0, s - en); s = u1; if (u0 - u1 < .5) break; const n = Math.max(1, Math.round((u0 - u1) / 2.5)); if (ad) for (let i = 0; i < n; i++) { const [a, b] = [i / n, (i + 1) / n].map(f => { const [x, y, th] = bul(L, M, u0 + (u1 - u0) * f); return [x - Math.sin(th) * e, y + Math.cos(th) * e, z0(x, y), th]; }), th = a[3]; P.yuz(ad, [[a[0], a[1], a[2] + y0], [b[0], b[1], b[2] + y0], [b[0], b[1], b[2] + y1], [a[0], a[1], a[2] + y1]], [[i / n, 0], [(i + 1) / n, 0], [(i + 1) / n, 1], [i / n, 1]], [-Math.sin(th), 0, -Math.cos(th)]); } } }
}
