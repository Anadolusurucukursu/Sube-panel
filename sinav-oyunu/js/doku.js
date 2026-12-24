// Kodla üretilen dokular: asfalt, kaldırım taşı, çim, toprak, beton, cepheler, yaprak, levhalar.
import * as THREE from '../vendor/three.module.min.js';
export const rs = s => { let t = s | 0 || 1; return () => { t = (t * 1664525 + 1013904223) | 0; return (t >>> 0) / 4294967296; }; };
export const tuval = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: false })]; };
let AN = 8; export const anizo = n => AN = n;
// görüntü ayarı değişip dünya yeniden kurulurken ekran kartından silinecek dokular ve çizim hedefleri
const canli = new Set(); export const kayit = t => (canli.add(t), t), dokulariSil = () => { for (const t of canli) t.dispose(); canli.clear(); };
export function doku(c, o = {}) { const t = kayit(new THREE.CanvasTexture(c)); t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.colorSpace = o.veri ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = o.an ?? AN; if (o.tekrar) t.repeat.set(...o.tekrar); return t; }
// döşenebilir gürültü alanı (0..1)
export function gurultu(n, hucre, r, oktav = 4, sonum = .5) {
  const out = new Float32Array(n * n); let g = 1, top = 0; for (let o = 0; o < oktav; o++) {
    const k = hucre << o; if (k > n) break; const L = new Float32Array(k * k); for (let i = 0; i < L.length; i++) L[i] = r();
    const st = k / n; for (let y = 0; y < n; y++) { const v = y * st, j = v | 0, b0 = v - j, b = b0 * b0 * (3 - 2 * b0), j1 = (j + 1) % k; for (let x = 0; x < n; x++) { const u = x * st, i = u | 0, a0 = u - i, a = a0 * a0 * (3 - 2 * a0), i1 = (i + 1) % k; out[y * n + x] += g * ((L[j * k + i] * (1 - a) + L[j * k + i1] * a) * (1 - b) + (L[j1 * k + i] * (1 - a) + L[j1 * k + i1] * a) * b); } }
    top += g; g *= sonum; } for (let i = 0; i < out.length; i++) out[i] /= top; return out;
}
export function normalden(h, n, guc) {   // yükseklikten normal haritası
  const [c, x] = tuval(n), d = x.createImageData(n, n), p = d.data; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = h[j * n + (i + 1) % n] - h[j * n + (i + n - 1) % n], b = h[((j + 1) % n) * n + i] - h[((j + n - 1) % n) * n + i], X = -a * guc, Y = b * guc, l = 1 / Math.hypot(X, Y, 1), k = (j * n + i) * 4; p[k] = (X * l * .5 + .5) * 255; p[k + 1] = (Y * l * .5 + .5) * 255; p[k + 2] = (l * .5 + .5) * 255; p[k + 3] = 255; } x.putImageData(d, 0, 0); return c;
}
const boya = (n, f) => { const [c, x] = tuval(n), d = x.createImageData(n, n), p = d.data; for (let i = 0; i < n * n; i++) { const [r, g, b] = f(i, i % n, i / n | 0); p[4 * i] = r; p[4 * i + 1] = g; p[4 * i + 2] = b; p[4 * i + 3] = 255; } x.putImageData(d, 0, 0); return [c, x]; };

export function zeminDokulari(N) {
  const D = {}, r = rs(11);
  { const n = 256, b = gurultu(n, 4, r, 4), o = gurultu(n, 9, r, 3); [D.makro] = boya(n, i => { const v = 128 + (b[i] - .5) * 210, w = 128 + (o[i] - .5) * 210; return [v, w, v]; }); }
  { // asfalt: ince taneli ve düşük karşıtlıklı; iri leke yok, yakında tane, uzakta düz gri
    const n = N, ince = new Float32Array(n * n), b = gurultu(n, 3, r, 5), o = gurultu(n, 40, r, 3); for (let i = 0; i < ince.length; i++) ince[i] = r();
    const [c] = boya(n, i => { const t = ince[i], v = 97 + (b[i] - .5) * 8 + (o[i] - .5) * 9 + (t - .5) * 17 + (t > .99 ? 15 : 0) - (t < .02 ? 13 : 0); return [v, v * .997, v * .982]; });
    const h = new Float32Array(n * n); for (let i = 0; i < h.length; i++) h[i] = ince[i] * .6 + o[i] * .35; D.asfalt = c; D.asfaltN = normalden(h, n, .8);
  }
  { // kaldırım: 40 cm beton plaka, 2.4 m döşeme
    const n = N / 2, o = gurultu(n, 32, r, 4), k = n / 6, plaka = Array.from({ length: 36 }, () => r()); const h = new Float32Array(n * n);
    [D.kaldirim] = boya(n, (i, x, y) => { const sx = y / k | 0, ox = (x + (sx % 2) * k / 2) % n, a = ox % k, b = y % k, d = Math.min(a, k - a, b, k - b) < n / 190, p = plaka[(ox / k | 0) + 6 * sx]; h[i] = (d ? 0 : 1) + o[i] * .4; const v = (d ? 146 : 165 + (p - .5) * 13) + (o[i] - .5) * 40 + (r() - .5) * 11; return [v * 1.0, v * .975, v * .935]; }); D.kaldirimN = normalden(h, n, 1.1);
  }
  { const n = N / 2, b = gurultu(n, 5, r, 5), o = gurultu(n, 48, r, 3); // çim
    [D.cim] = boya(n, i => { const v = .55 + (b[i] - .5) * .7 + (o[i] - .5) * .7 + (r() - .5) * .34, s = b[i] > .56 ? (b[i] - .56) * 2.6 : 0; return [70 * v + 62 * s + 14, 104 * v + 30 * s + 10, 38 * v + 18]; }); }
  { const n = N / 2, b = gurultu(n, 4, r, 5), o = gurultu(n, 40, r, 4), q = gurultu(n, 7, r, 4); // kuru ot + toprak
    [D.toprak] = boya(n, i => { const e = Math.min(1, Math.max(0, (b[i] - .42) * 6)), v = .74 + (o[i] - .5) * .75 + (r() - .5) * .3, g = q[i] > .5 ? (q[i] - .5) * 2.4 : 0; return [(168 * e + 142 * (1 - e)) * v - 78 * g, (152 * e + 128 * (1 - e)) * v - 22 * g, (104 * e + 98 * (1 - e)) * v - 54 * g]; }); }
  { const n = N / 2, b = gurultu(n, 3, r, 6), o = gurultu(n, 60, r, 3); const [c, x] = boya(n, i => { const v = 190 + (b[i] - .5) * 60 + (o[i] - .5) * 24 + (r() - .5) * 8; return [v, v * .985, v * .96]; }); // beton
    x.globalAlpha = .1; for (let k = 0; k < 26; k++) { x.fillStyle = '#4a463e'; const X = r() * n, w = n * (.004 + r() * .02); x.fillRect(X, r() * n * .4, w, n * (.2 + r() * .6)); } x.globalAlpha = .35; x.fillStyle = '#5d584f'; x.fillRect(0, 0, n / 300, n); x.fillRect(0, 0, n, n / 300); x.globalAlpha = .4; for (const u of [.25, .75]) for (const w of [.2, .5, .8]) { x.beginPath(); x.arc(u * n, w * n, n / 110, 0, 7); x.fill(); } D.beton = c; }
  return D;
}

export function yaprakTuval(tur, N = 256) {  // saydam yaprak kümesi (sol alt köşe: kabuk)
  const [c, x] = tuval(N), r = rs(31 + tur * 17), P = [['#34461f', '#4a5e29', '#637536', '#84914c'], ['#5a5a24', '#78702b', '#96823a', '#b39a4c'], ['#2c4522', '#3b5a2c', '#4d6f38', '#688a4c'], ['#1c3320', '#25422a', '#2f5033', '#3f6441'], ['#3d5524', '#526a30', '#6c7f3e', '#8c9553'], ['#5a2f25', '#7a4030', '#94573c', '#a8764c']][tur];
  const n = tur === 3 ? 900 : 760; for (let i = 0; i < n; i++) {
    const t = i / n, a = r() * 6.28, kol = .72 + .28 * Math.sin(a * 5 + tur) * Math.sin(a * 3 + 1.3), d = Math.sqrt(r()) * N * .47 * kol, X = N / 2 + Math.cos(a) * d, Y = N / 2 + Math.sin(a) * d, s = N * (tur === 3 ? .013 : .0225) * (.7 + r() * .7); x.save(); x.translate(X, Y); x.rotate(r() * 6.28); x.fillStyle = P[Math.min(3, Math.max(0, (t * 3.6 + (r() - .5) * 1.8) | 0))]; x.beginPath(); if (tur === 3) x.rect(-s * .35, -s * 2, s * .7, s * 4); else { x.moveTo(-s * 1.35, 0); x.quadraticCurveTo(-s * .1, -s * .95, s * 1.35, 0); x.quadraticCurveTo(-s * .1, s * .95, -s * 1.35, 0); } x.fill();
    if (tur !== 3 && t > .55) { x.globalAlpha = .16; x.strokeStyle = '#e6eab4'; x.lineWidth = N / 420; x.beginPath(); x.moveTo(-s, 0); x.lineTo(s, 0); x.stroke(); } x.restore(); }
  x.fillStyle = tur === 3 ? '#3a3027' : '#75695a'; x.fillRect(0, N * .94, N * .06, N * .06); return c;
}
export function otTuval(N = 128) {       // ot öbeği
  const [c, x] = tuval(N), r = rs(77), P = ['#3f5323', '#55672c', '#6f7638', '#8a8350', '#9c9262']; for (let i = 0; i < 90; i++) { const X = N * (.5 + (r() - .5) * .62), h = N * (.35 + r() * .6), e = (r() - .5) * N * .42; x.strokeStyle = P[r() * 5 | 0]; x.lineWidth = N * (.008 + r() * .012); x.beginPath(); x.moveTo(X, N); x.quadraticCurveTo(X + e * .2, N - h * .6, X + e, N - h); x.stroke(); } return c;
}
export function izTuval(N = 256) {       // tekerlek izi ve ortadaki yağ lekesi (alfa)
  const [c, x] = tuval(N / 2, N), g = gurultu(N, 4, rs(55), 3), d = x.createImageData(N / 2, N); for (let j = 0; j < N; j++) for (let i = 0; i < N / 2; i++) { const u = (i + .5) / (N / 2), b = (q, w) => Math.exp(-(((u - q) / w) ** 2)), v = (b(.22, .1) + b(.78, .1)) * .8 + b(.5, .07) * .5, k = (j * N / 2 + i) * 4; d.data[k] = 22; d.data[k + 1] = 22; d.data[k + 2] = 23; d.data[k + 3] = Math.max(0, Math.min(255, v * (120 + (g[j * N + i] - .5) * 150))); } x.putImageData(d, 0, 0); return c;
}
// yol lekeleri, 4x2 atlas: yuvarlak kapak, kare ızgara, koyu yama, açık yama / iri düzensiz tamir, aşınmış yüzey, ziftli kare kesik, ince çatlak
export function lekeTuval(N = 1024) {
  const [c, x] = tuval(N, N / 2), k = N / 4, r = rs(91), H = (i, f) => { x.save(); x.translate((i % 4) * k, (i >> 2) * k); x.beginPath(); x.rect(1, 1, k - 2, k - 2); x.clip(); f(); x.restore(); };
  // düzensiz kenarlı dikdörtgen: gürültüyle içeri dışarı oynar
  const kenar = (m, s) => { x.beginPath(); for (let i = 0; i <= 64; i++) { const u = i / 16, q = u | 0, f = u - q, e = k * (m + (r() - .5) * s), P = [[e + f * (k - 2 * e), e], [k - e, e + f * (k - 2 * e)], [k - e - f * (k - 2 * e), k - e], [e, k - e - f * (k - 2 * e)]][q % 4]; x[i ? 'lineTo' : 'moveTo'](...P); } x.closePath(); };
  const alan = (hucre, f) => { const g = gurultu(k, hucre, r, 5, .55), g2 = gurultu(k, 32, r, 2), d = x.createImageData(k, k); for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const u = (i + .5) / k * 2 - 1, v = (j + .5) / k * 2 - 1, q = f(g[j * k + i], Math.hypot(u, v), g2[j * k + i], u, v), z = 4 * (j * k + i); d.data[z] = q[0]; d.data[z + 1] = q[1]; d.data[z + 2] = q[2]; d.data[z + 3] = Math.max(0, Math.min(255, q[3])); } return d; };
  H(0, () => { x.translate(k / 2, k / 2); x.fillStyle = 'rgba(52,52,53,.55)'; x.beginPath(); x.arc(0, 0, k * .49, 0, 7); x.fill(); x.fillStyle = '#575552'; x.beginPath(); x.arc(0, 0, k * .4, 0, 7); x.fill(); x.fillStyle = '#6a6762'; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) if (Math.hypot(i, j) < 5.8) x.fillRect((i + (j & 1) * .5) * k * .06 - k * .017, j * k * .06 - k * .017, k * .034, k * .034); x.strokeStyle = '#302f2e'; x.lineWidth = k * .018; x.beginPath(); x.arc(0, 0, k * .4, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, k * .36, 0, 7); x.stroke(); });
  H(1, () => { x.fillStyle = 'rgba(60,60,61,.5)'; x.fillRect(k * .03, k * .03, k * .94, k * .94); x.fillStyle = '#55534f'; x.fillRect(k * .1, k * .1, k * .8, k * .8); x.fillStyle = '#1b1b1b'; for (let i = 0; i < 9; i++) x.fillRect(k * .16, k * (.15 + i * .083), k * .68, k * .036); });
  H(2, () => { kenar(.05, .016); x.fillStyle = 'rgba(38,38,40,.2)'; x.fill(); x.strokeStyle = 'rgba(16,16,18,.3)'; x.lineWidth = k * .014; x.stroke(); });
  H(3, () => { kenar(.05, .02); x.fillStyle = 'rgba(150,147,140,.26)'; x.fill(); x.strokeStyle = 'rgba(30,30,32,.4)'; x.lineWidth = k * .009; x.stroke(); });
  x.putImageData(alan(4, (g, d, i) => { const e = (g - .47) * 7 + (.62 - d) * 2.6; return [30, 31, 34, Math.min(1, Math.max(0, e)) * Math.min(1, Math.max(0, (1 - d) * 7)) * (96 + (i - .5) * 50)]; }), 0, k);
  x.putImageData(alan(5, (g, d, i) => { const e = Math.min(1, Math.max(0, (g - .45) * 6 + (.55 - d) * 2)) * Math.min(1, Math.max(0, (1 - d) * 6)), y = i > .5 ? 172 : 96; return [y, y * .965, y * .9, e * (90 + (i - .5) * 260)]; }), k, k);
  H(6, () => { kenar(.1, .012); x.strokeStyle = 'rgba(17,17,19,.72)'; x.lineWidth = k * .034; x.lineJoin = 'round'; x.stroke(); x.fillStyle = 'rgba(70,70,71,.2)'; x.fill(); });
  H(7, () => { const dal = (X, Y, a, n, w) => { x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); for (let i = 0; i < n; i++) { a += (r() - .5) * .9; X += Math.cos(a) * k * .045; Y += Math.sin(a) * k * .045; x.lineTo(X, Y); if (n > 5 && r() < .2) { x.stroke(); dal(X, Y, a + (r() < .5 ? 1 : -1), n * .45 | 0, w * .7); x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); } } x.stroke(); }; x.lineCap = 'round'; x.strokeStyle = 'rgba(20,20,22,.34)'; for (let i = 0; i < 4; i++) dal(k * (.1 + r() * .3), k * (.15 + i * .22), (r() - .5) * .8, 17, k * .006); });
  return c;
}
export function dikisTuval() {           // zift derzi ve uzun çatlak: ortası koyu, kenarı saydam şerit (enine u, boyuna v)
  const w = 32, h = 256, [c, x] = tuval(w, h), g = gurultu(h, 16, rs(17), 4), d = x.createImageData(w, h); for (let j = 0; j < h; j++) { const m = .5 + (g[j * h + 3] - .5) * .34, s = .1 + g[j * h + 90] * .13, a = .55 + g[j * h + 170] * .75; for (let i = 0; i < w; i++) { const u = (i + .5) / w, z = 4 * (j * w + i); d.data[z] = 20; d.data[z + 1] = 20; d.data[z + 2] = 22; d.data[z + 3] = Math.min(255, 255 * a * Math.exp(-(((u - m) / s) ** 2))); } } x.putImageData(d, 0, 0); return c;
}
export function blokTuval() {            // istinat duvarı: 1,8 x 0,8 m krem beton paneller, ince derz, yağmur izi (3,6 x 2,4 m)
  const w = 384, h = 256, [c, x] = tuval(w, h), r = rs(57), g = gurultu(256, 6, r, 4), i2 = gurultu(256, 64, r, 2), d = x.createImageData(w, h);
  const ton = Array.from({ length: 12 }, () => (r() - .5) * 9), P = 192, Q = h / 3; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const s = j / Q | 0, X = (i + (s & 1) * 96) % w, b = ton[s * 3 + (X / P | 0)], e = Math.min(X % P, P - 1 - X % P, j - s * Q, (s + 1) * Q - j), q = (j & 255) * 256 + (i & 255), v = 187 + b + (g[q] - .5) * 40 + (i2[q] - .5) * 14 - (e < 1.6 ? 32 : e < 3.5 ? 9 : 0), z = 4 * (j * w + i); d.data[z] = v; d.data[z + 1] = v * .955; d.data[z + 2] = v * .835; d.data[z + 3] = 255; } x.putImageData(d, 0, 0); return c;
}
export function ufukTuval(W = 2048, H = 160) {   // uzak şehir silueti
  const [c, x] = tuval(W, H), r = rs(303), S = [['#aab9c8', .34, 11, 46], ['#94a5b6', .24, 9, 60], ['#7f909f', .14, 8, 52]];
  S.forEach(([renk, taban, w0, h0], k) => { const f = u => H * (1 - taban - .055 * Math.sin(u * 6.283 * (2 + k) + k * 2.1) - .035 * Math.sin(u * 6.283 * (5 + k * 2) + 1.3 * k)); x.fillStyle = renk; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 256; i++) x.lineTo(i / 256 * W, f(i / 256)); x.lineTo(W, H); x.fill();
    for (let X = 0; X < W;) { const kume = Math.sin(X / W * 6.283 * 7 + k * 1.7) * .5 + .5, w = w0 * (.6 + r() * 1.1), h = (6 + r() * r() * h0) * (.35 + kume * .9), y = f(X / W), ton = (r() - .5) * 16; x.fillStyle = renk; x.fillRect(X, y - h, w, h + 6); x.fillStyle = ton > 0 ? `rgba(255,250,240,${ton / 60})` : `rgba(40,60,85,${-ton / 60})`; x.fillRect(X, y - h, w, h + 6); x.fillStyle = 'rgba(50,70,95,.17)'; for (let q = 3; q < h; q += 4) x.fillRect(X + 1.5, y - h + q, w - 3, 1.4); X += w * (.55 + r() * (2.2 - kume * 1.5)); } });
  const g = x.createLinearGradient(0, H * .5, 0, H); g.addColorStop(0, 'rgba(205,216,226,0)'); g.addColorStop(1, 'rgba(203,212,218,.95)'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, W, H); return c;
}
// ---- trafik levhaları (tek atlas, 4x4)
export const LEVHA = ['gobek', 'yolver', 'yaya', '50', 'virajsag', 'mecburisol', 'yolcalisma', 'durak', 'parkyasak', 'virajsol', 'yokusinis', 'dur', 'sari', 'sagdangit', 'catal', '30'];
export function levhaAtlas(N = 1024) {
  const [c, x] = tuval(N), k = N / 4; x.textAlign = 'center'; x.textBaseline = 'middle'; const F = (b, w = 700) => `${w} ${b}px "Barlow Semi Condensed", Arial, sans-serif`;
  const daire = (d, k2, i) => { x.fillStyle = k2; x.beginPath(); x.arc(0, 0, k * .47, 0, 7); x.fill(); x.fillStyle = i; x.beginPath(); x.arc(0, 0, k * d, 0, 7); x.fill(); }, ucgen = (r2, f, ters) => { x.fillStyle = f; x.beginPath(); for (let i = 0; i < 3; i++) { const a = i * 2.0944 + (ters ? Math.PI / 2 : -Math.PI / 2); x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k * r2, Math.sin(a) * k * r2 + (ters ? -k * .1 : k * .1)); } x.closePath(); x.lineJoin = 'round'; x.lineWidth = k * .05; x.strokeStyle = f; x.stroke(); x.fill(); };
  const ok = (X, Y, a, b, w) => { x.save(); x.translate(X, Y); x.rotate(a); x.beginPath(); x.moveTo(-w / 2, b / 2); x.lineTo(-w / 2, -b * .1); x.lineTo(-w * 1.25, -b * .1); x.lineTo(0, -b / 2); x.lineTo(w * 1.25, -b * .1); x.lineTo(w / 2, -b * .1); x.lineTo(w / 2, b / 2); x.fill(); x.restore(); };
  const uyari = () => { ucgen(.46, '#c8202b'); ucgen(.33, '#fbfaf5'); x.fillStyle = x.strokeStyle = '#15171a'; };
  const ciz = { gobek() { uyari(); x.lineWidth = k * .035; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(0, k * .1, k * .12, i * 2.09 + .3, i * 2.09 + 1.7); x.stroke(); const a = i * 2.09 + .15; x.beginPath(); x.arc(Math.cos(a) * k * .12, k * .1 + Math.sin(a) * k * .12, k * .035, 0, 7); x.fill(); } }, yolver() { ucgen(.46, '#c8202b', 1); ucgen(.3, '#fbfaf5', 1); },
    yaya() { x.fillStyle = '#1f5fa8'; x.fillRect(-k * .44, -k * .44, k * .88, k * .88); ucgen(.36, '#fff'); x.fillStyle = '#15171a'; x.beginPath(); x.arc(0, -k * .06, k * .04, 0, 7); x.fill(); x.lineWidth = k * .04; x.strokeStyle = '#15171a'; x.beginPath(); x.moveTo(0, -k * .02); x.lineTo(0, k * .12); x.lineTo(-k * .07, k * .24); x.moveTo(0, k * .12); x.lineTo(k * .07, k * .24); x.moveTo(-k * .08, k * .06); x.lineTo(k * .08, k * .04); x.stroke(); }, 50() { daire(.36, '#c8202b', '#fbfaf5'); x.fillStyle = '#15171a'; x.font = F(k * .5); x.fillText('50', 0, k * .03); }, 30() { daire(.36, '#c8202b', '#fbfaf5'); x.fillStyle = '#15171a'; x.font = F(k * .5); x.fillText('30', 0, k * .03); },
    virajsag() { x.fillStyle = '#c8202b'; x.fillRect(-k * .46, -k * .3, k * .92, k * .6); x.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { const X = (-.34 + i * .28) * k; x.beginPath(); x.moveTo(X, -k * .22); x.lineTo(X + k * .1, -k * .22); x.lineTo(X + k * .22, 0); x.lineTo(X + k * .1, k * .22); x.lineTo(X, k * .22); x.lineTo(X + k * .12, 0); x.fill(); } }, virajsol() { x.save(); x.scale(-1, 1); ciz.virajsag(); x.restore(); },
    mecburisol() { daire(.45, '#fff', '#1f5fa8'); x.fillStyle = '#fff'; ok(0, 0, -2.36, k * .6, k * .13); }, sagdangit() { daire(.45, '#fff', '#1f5fa8'); x.fillStyle = '#fff'; ok(0, 0, 2.36, k * .6, k * .13); }, yolcalisma() { uyari(); x.lineWidth = k * .04; x.beginPath(); x.arc(-k * .03, -k * .04, k * .04, 0, 7); x.fill(); x.beginPath(); x.moveTo(-k * .03, 0); x.lineTo(-k * .07, k * .12); x.lineTo(-k * .13, k * .24); x.moveTo(-k * .07, k * .12); x.lineTo(0, k * .24); x.moveTo(-k * .04, k * .03); x.lineTo(k * .1, k * .14); x.stroke(); x.beginPath(); x.ellipse(k * .13, k * .23, k * .1, k * .06, 0, 0, 7); x.fill(); },
    durak() { x.fillStyle = '#1f5fa8'; x.fillRect(-k * .3, -k * .45, k * .6, k * .9); x.fillStyle = '#fff'; x.fillRect(-k * .22, -k * .32, k * .44, k * .46); x.fillStyle = '#1f5fa8'; x.font = F(k * .4); x.fillText('D', 0, -k * .08); }, parkyasak() { daire(.38, '#c8202b', '#1f5fa8'); x.strokeStyle = '#c8202b'; x.lineWidth = k * .08; x.beginPath(); x.moveTo(-k * .27, -k * .27); x.lineTo(k * .27, k * .27); x.stroke(); }, yokusinis() { uyari(); x.beginPath(); x.moveTo(-k * .16, k * .02); x.lineTo(k * .18, k * .22); x.lineTo(-k * .16, k * .22); x.fill(); },
    dur() { x.fillStyle = '#fff'; const s = q => { x.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k * q, Math.sin(a) * k * q); } x.fill(); }; s(.48); x.fillStyle = '#c8202b'; s(.44); x.fillStyle = '#fff'; x.font = F(k * .32); x.fillText('DUR', 0, k * .02); }, sari() { x.fillStyle = '#f2c515'; x.fillRect(-k * .46, -k * .3, k * .92, k * .6); x.fillStyle = '#15171a'; x.font = F(k * .15); x.fillText('SÜRÜCÜ', 0, -k * .17); x.fillText('KURSLARI', 0, 0); x.fillText('SINAV ALANI', 0, k * .17); }, catal() { x.fillStyle = '#101214'; x.fillRect(-k * .36, -k * .48, k * .72, k * .96); x.fillStyle = '#e9e21c'; for (let i = 0; i < 3; i++) { const y = (-.36 + i * .28) * k; x.beginPath(); x.moveTo(0, y - k * .06); x.lineTo(k * .31, y + k * .14); x.lineTo(k * .31, y + k * .29); x.lineTo(0, y + k * .09); x.lineTo(-k * .31, y + k * .29); x.lineTo(-k * .31, y + k * .14); x.fill(); } } };
  LEVHA.forEach((ad, i) => { x.save(); x.translate((i % 4 + .5) * k, ((i / 4 | 0) + .5) * k); ciz[ad](); x.restore(); }); return doku(c, { clamp: true });
}
export function yazi(w, h, f) { const [c, x] = tuval(w, h); f(x, w, h); return doku(c, { clamp: true }); }
