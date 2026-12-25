// Araç modelleri: Clio 4 (dış, iç, direksiyon, göstergeler, aynalar) ve trafik araçları. Gövdeler kesit eğrilerinden örülür.
import * as THREE from '../vendor/three.module.min.js';
import { tuval, doku } from './doku.js';
import { json, resim } from './cevre.js';
import { kabin, gostergeCiz } from './kabin.js';
import { KATMAN } from './golge.js';
import { Silecek } from './silecek.js';
import { clioG, clioM, camM, clioTeker, tekerM, kabart, YUZEY, DOKU } from './clio.js';
const V3 = THREE.Vector3, kis = (v, a, b) => v < a ? a : v > b ? b : v;
// tekdüze kübik ara değer (taşma yapmaz)
function egri(P) {
  P = P.slice().sort((a, b) => a[0] - b[0]); const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d[i] = (P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]);
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
  return x => { if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * P[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
}
// ---- gövde tanımları (metre; x ileri, y yukarı, z sağ)
export const TIP = {
  clio: { on: 2.031, arka: -2.031, aks: [1.178, -1.411], R: .309, iz: .753, kem: .37, en: [[0, .866]] },      // gövdesi clio.js'ten gelir
  sedan: { cab: [.9, -1.68], on: 2.28, arka: -2.28, aks: [1.33, -1.31], R: .315, iz: .765, kem: .36,
    ust: [[2.28, .52], [2.25, .64], [2.15, .74], [1.8, .85], [1.3, .945], [1.0, .99], [.86, 1.03], [.4, 1.29], [.05, 1.43], [-.4, 1.485], [-.8, 1.47], [-1.15, 1.38], [-1.6, 1.15], [-1.72, 1.11], [-2.05, 1.08], [-2.2, 1.0], [-2.26, .82], [-2.28, .6]], alt: [[2.28, .26], [2.2, .19], [1.8, .18], [-1.9, .2], [-2.2, .23], [-2.28, .3]],
    en: [[2.28, .45], [2.22, .62], [2.05, .76], [1.7, .85], [1.2, .885], [-1.3, .89], [-1.9, .85], [-2.15, .74], [-2.28, .5]], bel: [[2.28, .48], [2.2, .66], [1.8, .79], [1.2, .9], [.8, .95], [-.8, 1.0], [-1.7, 1.02], [-2.1, .98], [-2.28, .55]], cati: [[2.28, .36], [2.1, .62], [1.3, .75], [.9, .74], [.2, .62], [-.6, .59], [-1.15, .6], [-1.65, .7], [-2.1, .66], [-2.28, .4]] },
  van: { cab: [1.25, -2.06], on: 2.2, arka: -2.2, aks: [1.36, -1.36], R: .315, iz: .77, kem: .36,
    ust: [[2.2, .55], [2.17, .72], [2.05, .86], [1.6, .99], [1.32, 1.06], [1.1, 1.24], [.7, 1.57], [.35, 1.75], [-.2, 1.82], [-1.8, 1.82], [-2.08, 1.76], [-2.15, 1.5], [-2.19, 1.0], [-2.2, .6]], alt: [[2.2, .26], [2.1, .2], [1.8, .19], [-1.9, .21], [-2.2, .27]],
    en: [[2.2, .5], [2.1, .72], [1.9, .83], [1.4, .9], [-1.7, .91], [-2.1, .86], [-2.2, .74]], bel: [[2.2, .5], [2.1, .76], [1.6, .92], [1.2, .98], [-1.5, 1.04], [-2.1, 1.04], [-2.2, .58]], cati: [[2.2, .38], [2, .68], [1.4, .78], [1.0, .75], [.4, .72], [-1.8, .72], [-2.1, .74], [-2.2, .6]] },
  minibus: { cab: [2.35, -2.9], on: 3.0, arka: -3.0, aks: [2.0, -1.75], R: .35, iz: .88, kem: .4,
    ust: [[3, .6], [2.97, .85], [2.85, 1.02], [2.45, 1.18], [2.3, 1.3], [1.9, 1.85], [1.6, 2.25], [1.2, 2.5], [.6, 2.6], [-2.7, 2.6], [-2.93, 2.5], [-2.98, 1.6], [-3, .7]], alt: [[3, .32], [2.9, .25], [2.5, .24], [-2.8, .28], [-3, .34]],
    en: [[3, .6], [2.9, .82], [2.6, .97], [2, 1.0], [-2.7, 1.0], [-2.95, .95], [-3, .88]], bel: [[3, .55], [2.8, .9], [2.3, 1.1], [1.5, 1.18], [-2.9, 1.2], [-3, .65]], cati: [[3, .45], [2.8, .75], [2.3, .86], [1.6, .84], [.8, .86], [-2.7, .87], [-3, .8]] },
  otobus: { cab: [5.02, -5.15], on: 5.4, arka: -5.4, aks: [2.9, -2.6], R: .48, iz: 1.05, kem: .55,
    ust: [[5.4, .7], [5.38, 1.4], [5.3, 2.4], [5.15, 2.9], [4.8, 3.05], [-5.1, 3.05], [-5.35, 2.9], [-5.4, .8]], alt: [[5.4, .5], [5.2, .32], [-5.2, .34], [-5.4, .55]],
    en: [[5.4, 1.05], [5.3, 1.18], [5, 1.24], [-5.2, 1.24], [-5.4, 1.15]], bel: [[5.4, .65], [5.3, 1.1], [5, 1.25], [-5.2, 1.3], [-5.4, .75]], cati: [[5.4, .9], [5.2, 1.08], [-5.2, 1.1], [-5.4, 1.0]] },
  kamyon: { cab: [3.42, 2.1], on: 3.9, arka: 2.05, aks: [3.05, -2.4], R: .48, iz: .95, kem: .54,
    ust: [[3.9, .8], [3.88, 1.35], [3.8, 1.7], [3.62, 2.3], [3.4, 2.5], [2.3, 2.55], [2.08, 2.5], [2.05, .9]], alt: [[3.9, .5], [3.8, .36], [2.1, .45], [2.05, .6]], en: [[3.9, .92], [3.8, 1.05], [3.5, 1.12], [2.05, 1.12]], bel: [[3.9, .7], [3.8, 1.3], [3.5, 1.4], [2.05, 1.42]], cati: [[3.9, .8], [3.6, .96], [2.05, 1.0]] } };
const PJ = [[0, .78, 0], [.045, .93, 0], [.14, .975, 0], [.45, 1, 0], [.8, .99, 0], [1, .962, 0]];
function orgu(P, nx, k) {
  const U = egri(P.ust), A = egri(P.alt), E = egri(P.en), B = egri(P.bel), C = egri(P.cati), xs = [];
  for (let i = 0; i <= nx; i++) { const t = i / nx, q = .5 - .5 * Math.cos(Math.PI * t), f = t * .45 + q * .55; xs.push(P.on + (P.arka - P.on) * f); }
  const S = xs.map(x => { const a = A(x), w = E(x), u = Math.max(a + .06, U(x)), b = Math.min(B(x), u - .015), r = Math.min(C(x), w * .97), h = b - a, pts = PJ.map(([y, z]) => [a + y * h, w * z]);
    const g = u - b, z5 = w * .962; pts.push([b + g * .12, z5 - (z5 - r) * .05], [b + g * .5, z5 - (z5 - r) * .44], [b + g * .86, z5 - (z5 - r) * .93], [b + g * .96, r * .9], [b + g * .995, r * .5], [u, 0]);
    // eğri boyunca sıklaştır
    const o = [], n = pts.length, d = (a, b) => Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1])) || 1e-6;
    for (let i = 0; i < n - 1; i++) {
      const p1 = pts[i], p2 = pts[i + 1], p0 = i ? pts[i - 1] : [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]], p3 = i < n - 2 ? pts[i + 2] : [pts[n - 2][0], -pts[n - 2][1]], e = d(p0, p1), f = d(p1, p2), l = d(p2, p3);
      const T = [0, 1].map(q => { const v = p2[q] - p1[q]; return [p1[q], v + f * ((p1[q] - p0[q]) / e - (p2[q] - p0[q]) / (e + f)), v + f * ((p3[q] - p2[q]) / l - (p3[q] - p1[q]) / (f + l)), p2[q]]; });
      for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, c = ([A, M, R, Z]) => (2 * t3 - 3 * t2 + 1) * A + (t3 - 2 * t2 + t) * M + (t3 - t2) * R + (3 * t2 - 2 * t3) * Z; o.push([c(T[0]), Math.max(0, c(T[1]))]); }
    } o.push(pts[n - 1]); return o; });
  return { xs, S };
}
// ---- Blender'da çizilen araç resimleri (araclar/blender/arac.py). AT: her aracın resminde yüzlerin yeri; gözler metre ölçüsünde
let AT = null; const CIZIM = {};
export async function aracYukle(K) {
  AT = await json('arac.json'); const k = K.arac, al = (ad, W, H, b, veri, an = 2) => resim(ad + '.webp', { veri, an, sabit: true, w: Math.round(W * b), h: Math.round(H * b) });
  await Promise.all([...Object.entries(AT).map(async ([ad, { W, H }]) => { const a = 'arac_' + ad, [renk, pm, yon, isik] = await Promise.all([al(a, W, H, k, false, Math.min(K.an, 4)), al(a + '_m', W, H, k / 2, true), K.zeminN ? al(a + '_n', W, H, k * .75, true) : null, al(a + '_l', W, H, .25, true)]); CIZIM[ad] = { renk, pm, yon, isik }; }),
    (async () => { const [renk, pm, yon] = await Promise.all([al('teker', 1024, 1024, k, false, 4), al('teker_m', 512, 512, k, true), K.zeminN ? al('teker_n', 512, 512, 1, true) : null]); CIZIM.teker = { renk, pm, yon }; })()]);
}
// yüzün resimdeki yeri: yan ve üstte x ileri doğru, önde ve arkada bakanın sağına doğru artar
function yerles(R, b, q) { const r = R[b] || R.yan, u = b === 'on' ? -q.z : b === 'arka' || b === 'kasaA' ? q.z : q.x, v = b === 'ust' ? -q.z : q.y; return [r[0] + kis((u - r[4]) / (r[5] - r[4]), .002, .998) * r[2], r[1] + kis((v - r[6]) / (r[7] - r[6]), .002, .998) * r[3]]; }
export function govde(P, nx, k, R) {
  const { xs, S } = orgu(P, nx, k), nj = S[0].length; const pos = [], nor = [], uv = [], N = [];
  const p = (i, j, s) => new V3(xs[i], S[i][j][0], S[i][j][1] * s); for (let i = 0; i <= nx; i++) { N[i] = []; for (let j = 0; j < nj; j++) { const a = p(Math.min(nx, i + 1), j, 1).sub(p(Math.max(0, i - 1), j, 1)), b = p(i, Math.min(nj - 1, j + 1), 1).sub(j === nj - 1 ? p(i, j - 1, -1).setZ(-S[i][j - 1][1]) : p(i, Math.max(0, j - 1), 1)); if (j === nj - 1) b.copy(p(i, j - 1, -1)).sub(p(i, j - 1, 1)); N[i][j] = b.cross(a).normalize(); if (N[i][j].lengthSq() < .5) N[i][j].set(Math.sign(xs[i]), 0, 0); } }
  const uvh = (b, q) => yerles(R, b === 'sag' ? 'yan' : b, q);
  for (const s of [1, -1]) for (let i = 0; i < nx; i++) for (let j = 0; j < nj - 1; j++) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], P4 = q.map(([a, b]) => p(a, b, s)), N4 = q.map(([a, b]) => { const n = N[a][b].clone(); n.z *= s; return n; }); const m = N4[0].clone().add(N4[1]).add(N4[2]).add(N4[3]).normalize();
    const X = (P4[0].x + P4[1].x) / 2, yn = s > 0 ? 'sag' : 'sol', c = P.cab || [9, -9]; const b = X < c[0] && X > c[1] ? (j >= 8 * k ? 'ust' : yn) : X <= c[1] && j >= 8 * k ? 'arka' : Math.abs(m.z) > .6 ? yn : m.y > (X > c[0] + .35 ? .9 : .5) && !(m.x < -.55) ? 'ust' : m.x > 0 ? 'on' : 'arka'; for (const t of s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { pos.push(P4[t].x, P4[t].y, P4[t].z); nor.push(N4[t].x, N4[t].y, N4[t].z); uv.push(...uvh(b, P4[t])); }
  }
  for (const [i, d] of [[0, 1], [nx, -1]]) {
    const O = [new V3(xs[i], (S[i][0][0] + S[i][nj - 1][0]) / 2, 0), new V3(d, 0, 0)], e = (j, s) => { const n = N[i][j].clone(); n.z *= s; return [p(i, j, s), n]; }, uc = L => { for (const [q, n] of L) { pos.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); uv.push(...uvh(d > 0 ? 'on' : 'arka', q)); } };
    for (const s of [1, -1]) for (let j = 0; j < nj - 1; j++) { const L = [O, e(j, s), e(j + 1, s)]; uc(s * d > 0 ? L.reverse() : L); } uc([O, e(0, d), e(0, -d)]);
  }
  { const t = uvh('sol', new V3(0, .2, 0)); for (let i = 0; i < nx; i++) for (const q of [p(i, 0, 1), p(i, 0, -1), p(i + 1, 0, -1), p(i, 0, 1), p(i + 1, 0, -1), p(i + 1, 0, 1)]) { pos.push(q.x, q.y, q.z); nor.push(0, -1, 0); uv.push(...t); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}
// boya maskeli malzeme: örnek rengi yalnız boyalı yüzeye uygulanır; ufuk hizasındaki yansıma kısılır (orada gök değil sokak vardır)
export function kaporta(t, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: t.renk, roughnessMap: t.pm, metalnessMap: t.pm, normalMap: t.yon || null, roughness: 1, metalness: 1, alphaTest: .4, alphaToCoverage: true, side: THREE.DoubleSide, envMapIntensity: 1.15, ...Object.fromEntries(Object.entries(o).filter(q => q[0] !== 'oyuncu')) });
  if (!o.oyuncu) m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )\n diffuseColor.rgb *= 1. - clamp(texture2D(roughnessMap, vRoughnessMapUv).r / max(max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), .004) * 1.3 - .16, 0., 1.) * (1. - vColor.rgb);\n#endif').replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )\n { float ry = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix).y; radiance *= 1. - .58 * smoothstep(-.12, .02, ry) * (1. - smoothstep(.1, .42, ry)); }\n#endif').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n if (!gl_FrontFacing) gl_FragColor.rgb = vec3(.006);'); }; return m;
}
export function birlestir(L) {            // geometrileri tek geometride topla (konum, normal, uv, renk)
  let n = 0; for (const g of L) n += (g.index ? g.index.count : g.attributes.position.count); const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3); let k = 0;
  for (const g of L) { const p = g.attributes.position, m = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color, I = g.index, q = I ? I.count : p.count; for (let i = 0; i < q; i++, k++) { const j = I ? I.getX(i) : i; P[3 * k] = p.getX(j); P[3 * k + 1] = p.getY(j); P[3 * k + 2] = p.getZ(j); N[3 * k] = m.getX(j); N[3 * k + 1] = m.getY(j); N[3 * k + 2] = m.getZ(j); if (u) { U[2 * k] = u.getX(j); U[2 * k + 1] = u.getY(j); } if (c) { C[3 * k] = c.getX(j); C[3 * k + 1] = c.getY(j); C[3 * k + 2] = c.getZ(j); } else C[3 * k] = C[3 * k + 1] = C[3 * k + 2] = 1; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
}
// aynı görünen parçaları tek örgüde toplar: kabindeki yüz küçük parça birkaç çizime iner. haric: kendi başına dönen kümeler
export function kaynastir(kok, haric = []) {
  kok.updateMatrixWorld(true); const ters = kok.matrixWorld.clone().invert(), B = new Map(), sil = [];
  const gez = o => { for (const c of o.children) { if (haric.includes(c)) continue; gez(c); const m = c.material; if (!c.isMesh || c.children.length || !m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.map || m.transparent || !c.visible) continue; const k = [m.roughness, m.metalness, m.envMapIntensity, m.side, m.normalMap?.uuid, m.normalScale.x, c.receiveShadow].join(); (B.get(k) || B.set(k, []).get(k)).push(c); } }; gez(kok);
  for (const L of B.values()) {
    if (L.length < 2) continue; let n = 0, ni = 0; for (const { geometry: g } of L) { n += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(3 * n), N = new Float32Array(3 * n), U = new Float32Array(2 * n), C = new Float32Array(3 * n), I = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), v = new V3(), M = new THREE.Matrix4(), NM = new THREE.Matrix3(); let q = 0, w = 0;
    for (const o of L) {
      const g = o.geometry, { position: p, normal: a, uv: u, color: c } = g.attributes, r = o.material.color, vr = o.material.vertexColors && c, b = q; M.multiplyMatrices(ters, o.matrixWorld); NM.getNormalMatrix(M);
      for (let i = 0; i < p.count; i++, q++) { v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(P, 3 * q); v.fromBufferAttribute(a, i).applyMatrix3(NM).normalize().toArray(N, 3 * q); if (u) { U[2 * q] = u.getX(i); U[2 * q + 1] = u.getY(i); } C[3 * q] = r.r * (vr ? c.getX(i) : 1); C[3 * q + 1] = r.g * (vr ? c.getY(i) : 1); C[3 * q + 2] = r.b * (vr ? c.getZ(i) : 1); }
      if (g.index) for (let i = 0; i < g.index.count; i++) I[w++] = b + g.index.getX(i); else for (let i = 0; i < p.count; i++) I[w++] = b + i; sil.push(o);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const m = L[0].material.clone(); m.color.set('#fff'); m.vertexColors = true; const o = new THREE.Mesh(g, m); o.receiveShadow = L[0].receiveShadow; kok.add(o);
  }
  for (const o of sil) o.removeFromParent();
}
export function renkli(g, r) { const c = new THREE.Color(r), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[3 * i] = c.r; a[3 * i + 1] = c.g; a[3 * i + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
export const kutuG = (w, h, d, x = 0, y = 0, z = 0, r) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return r ? renkli(g, r) : g; };
function tekerG(R, w, goz) {              // lastik ve jant tek tornadan; yüzü resimden gelir (goz: teker.webp içindeki yeri), dış yüz +z
  const g = new THREE.LatheGeometry([[R * .6, -w / 2 + .03], [R * .9, -w / 2], [R * .985, -w / 2 + .012], [R, -w / 2 + .035], [R, w / 2 - .035], [R * .985, w / 2 - .012], [R * .93, w / 2], [R * .8, w / 2 + .005], [R * .67, w / 2 - .003], [R * .62, w / 2 - .02], [R * .45, w / 2 - (goz === 3 ? .07 : .034)], [R * .16, w / 2 - (goz === 3 ? .01 : .026)], [0, w / 2 - (goz === 3 ? .01 : .022)]].map(q => new THREE.Vector2(...q)), 28);
  g.rotateX(Math.PI / 2); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / R, y = p.getY(i) / R, k = p.getZ(i) < w / 2 - .02 ? Math.min(1, .96 / Math.max(.01, Math.hypot(x, y))) : 1; u.setXY(i, (goz % 2 + .5 + x * k / 2.04) / 2, ((goz >> 1) + .5 + y * k / 2.04) / 2); } return g;
}
const jantM = () => { const t = CIZIM.teker; return new THREE.MeshStandardMaterial({ map: t.renk, roughnessMap: t.pm, metalnessMap: t.pm, normalMap: t.yon || null, roughness: 1, metalness: 1 }); };
// gövdenin lamba bölgesindeki üçgenleri: yanan lamba aynı yüzeyin üstüne eklenir. L: [x0, x1, y0, y1, |z| en az]
function lambaG(g, L, yan = 0) {
  const { position: p, normal: n, uv: u } = g.attributes, S = []; for (let i = 0; i < p.count; i += 3) { const o = [0, 1, 2].map(k => (p.getComponent(i, k) + p.getComponent(i + 1, k) + p.getComponent(i + 2, k)) / 3); if (L.some(q => o[0] > q[0] - .06 && o[0] < q[1] + .06 && o[1] > q[2] - .05 && o[1] < q[3] + .05 && Math.abs(o[2]) > q[4] - .07) && (!yan || o[2] * yan > 0)) S.push(i, i + 1, i + 2); }
  const q = new THREE.BufferGeometry(), al = (a, b, f) => new THREE.Float32BufferAttribute(S.flatMap(i => Array.from({ length: b }, (_, k) => f(a, i, k))), b); q.setAttribute('position', al(p, 3, (a, i, k) => a.getComponent(i, k) + n.getComponent(i, k) * .003)); q.setAttribute('normal', al(n, 3, (a, i, k) => a.getComponent(i, k))); q.setAttribute('uv', al(u, 2, (a, i, k) => a.getComponent(i, k))); return q;
}
// kamyonun kasası: yanı, arkası ve düz ön ile üst yüzü
function kasaG(R) { const [x0, x1] = [R.kasa[4], R.kasa[5]], [y0, y1] = [R.kasa[6], R.kasa[7]], w = R.kasaA[5], P = [], N = [], U = [], y4 = (b, n, Q, sabit) => { for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...Q[i]); N.push(...n); U.push(...yerles(R, b, sabit ? sabit(Q[i]) : new V3(...Q[i]))); } }, ony = q => new V3(-1 + q[2], q[1], 0), usty = q => new V3(q[0], 2 + q[2] * .8, 0); y4('kasa', [0, 0, 1], [[x0, y0, w], [x1, y0, w], [x1, y1, w], [x0, y1, w]]); y4('kasa', [0, 0, -1], [[x1, y0, -w], [x0, y0, -w], [x0, y1, -w], [x1, y1, -w]]); y4('kasaA', [-1, 0, 0], [[x0, y0, -w], [x0, y0, w], [x0, y1, w], [x0, y1, -w]]); y4('kasa', [1, 0, 0], [[x1, y0, w], [x1, y0, -w], [x1, y1, -w], [x1, y1, w]], ony); y4('kasa', [0, 1, 0], [[x0, y1, w], [x1, y1, w], [x1, y1, -w], [x0, y1, -w]], usty); y4('kasa', [0, -1, 0], [[x0, y0, -w], [x1, y0, -w], [x1, y0, w], [x0, y0, w]], usty); const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); return g; }

// araçların gölge kalıbı: gövde kesitinin birkaç köşeye indirilmiş kapalı hâli (tip no → geometri)
const TUR = ['clio', 'sedan', 'van', 'kamyon', 'minibus', 'sedan', 'otobus'];
export function golgeKalibi(no) {
  if (!no) {                             // Clio: seyrek gövde + taban + tekerlekler
    const q = clioG({ lod: 2, ad: ['govde'] }), p = q.attributes.position, V = [], al = (p, I) => { for (let i = 0; i < I.count; i++) { const j = I.getX(i); V.push(p.getX(j) * .985, p.getY(j) - .012, p.getZ(j) * .97); } }; al(p, q.index);
    for (const g of [kutuG(3.7, .1, 1.5, 0, .26, 0), ...TIP.clio.aks.flatMap(X => [1, -1].map(s => kutuG(.52, .34, .2, X, .18, s * .753)))]) al(g.attributes.position, g.index);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); return g;
  }
  const P = TIP[TUR[no]], U = egri(P.ust), A = egri(P.alt), E = egri(P.en), B = egri(P.bel), C = egri(P.cati), sade = (a, b) => { let en = .03, k = -1; for (let i = a + 1; i < b; i++) { const [x, y] = P.ust[i], p = P.ust[a], q = P.ust[b], d = Math.abs(y - (p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0] || 1))); if (d > en) { en = d; k = i; } } return k < 0 ? [a] : [...sade(a, k), ...sade(k, b)]; };
  const S = [...sade(0, P.ust.length - 1), P.ust.length - 1].map(i => { const x = P.ust[i][0], a = A(x) + .02, w = E(x) * .97, u = Math.max(a + .1, U(x) - .02), b = Math.min(B(x), u - .02), c = Math.min(C(x), w) * .97; return [[a, -w], [b, -w * .97], [u, -c], [u, c], [b, w * .97], [a, w]].map(([y, z]) => [x * .985, y, z]); }), V = [], dort = (a, b, c, d) => V.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 1; i < S.length; i++) for (let j = 0; j < 6; j++) dort(S[i - 1][j], S[i - 1][(j + 1) % 6], S[i][(j + 1) % 6], S[i][j]);
  const on = S[0], ar = S[S.length - 1]; dort(on[0], on[5], on[4], on[1]); dort(on[1], on[4], on[3], on[2]); dort(ar[0], ar[1], ar[4], ar[5]); dort(ar[1], ar[2], ar[3], ar[4]);
  const ek = P.aks.flatMap(X => [1, -1].map(s => kutuG(P.R * 1.7, P.R * 1.1, .2, X, P.R * .56, s * P.iz))); if (no === 3) ek.push(kutuG(5.7, 2.45, 2.26, -1, 2.05, 0)); for (const g of ek) { const p = g.attributes.position; for (let i = 0; i < g.index.count; i++) { const j = g.index.getX(i); V.push(p.getX(j), p.getY(j), p.getZ(j)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); return g;
}

// ---- trafik / park araçları: her tip için tek örnekli çizim
export class Filo {                       // park hâlindeki ve akan trafik araçları: yakında ayrıntılı, uzakta sade örnekler
  E = new THREE.Euler(0, 0, 0, 'YZX'); Q = new THREE.Quaternion(); V = new V3(); B2 = new V3();
  constructor(sahne, kap = 60, ayr = 1, uzakKap = 160) {
    this.golge = new THREE.Group(); this.golge.matrixAutoUpdate = false; sahne.add(this.golge); const kalipM = new THREE.MeshBasicMaterial(); this.canli = false;      // canli: eklenen araç hareketli (gölgesi her kare çizilir)
    this.T = {}; this.renk = ['#e2e4e6', '#bfc2c6', '#8d9298', '#2b2e33', '#a5232b', '#28488a', '#e3e3e0', '#54606c'].map(c => new THREE.Color(c)); this.sari = new THREE.Color('#f5b70c'); this.beyaz = new THREE.Color('#e6e8ea'); this.krem = new THREE.Color('#efe3b4'); this.dolu = new THREE.Color('#fff'); this.M = new THREE.Matrix4(); this.M2 = new THREE.Matrix4(); this.k = { yan: new THREE.Color('#ff1c10').multiplyScalar(2), son: new THREE.Color('#5a0b0b'), arka: new THREE.Color('#ff1c10').multiplyScalar(.6), kara: new THREE.Color('#120303'), az: new THREE.Color('#4d4d4d') }; const lm = jantM(), stM = new THREE.MeshBasicMaterial(), ekM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 });
    // Clio lambaları: yanınca aynı yüzeyin üstüne ışık haritasıyla eklenir
    const isikli = (k, c, is) => { const m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false, alphaMap: is || DOKU.isik, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); if (k !== 'g') m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <alphamap_fragment>', `diffuseColor.a *= texture2D(alphaMap, vAlphaMapUv).${k};`); }; return m; }, siK = isikli('g', '#ffa01c');
    const I = (g, m, c, gol = true) => { const q = new THREE.InstancedMesh(g, m, c); q.count = 0; q.frustumCulled = false; q.receiveShadow = gol; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); sahne.add(q); return q; };
    const tn = [['clio', 0], ['sedan', 1], ['van', 2], ['kamyon', 3], ['minibus', 4], ['sedan', 5], ['otobus', 6]], tek = {};
    for (const [ad, no] of tn) {
      const P = TIP[ad], hh = no ? Math.max(1.55, Math.max(...P.ust.map(q => q[1])) + .07) : 1.5, G = tek[ad] ??= (() => { if (!no) return { g: clioG({ lod: 1, ad: ['govde'] }, { ad: ['lamba', 'far', 'ruzgarlik', 'ruzgarlik_alt', 'yuva', 'stop3', 'kanat', 'amblem', 'on_amblem', 'yazi', 'plaka', 'on_plaka', 'ayna', 'kol'] }), u: clioG({ lod: 1 }), m: clioM() }; const R = AT[ad].R, ks = g => no === 3 ? birlestir([g, kasaG(R)]) : g; return { g: ks(govde(P, ayr ? 40 : 26, ayr ? 2 : 1, R)), u: ks(govde(P, ayr ? 20 : 14, 1, R)), m: kaporta(CIZIM[ad]) }; })(), az = no === 3 || no === 6, n = az ? 6 : no === 4 ? 14 : kap, nu = az ? 40 : uzakKap, en = Math.max(...P.en.map(e => e[1]));
      const ek = [no ? kutuG((P.on - P.arka) * .92, .22, P.iz * 1.7, (P.on + P.arka) / 2, P.R * .95, 0, '#0c0d0e') : kutuG(3.4, .15, 1.16, 0, .29, 0, '#0c0d0e')]; if (no === 5) { const k = new THREE.BoxGeometry(.15, .13, .44, 3, 3, 4); yumus(k, .03); k.translate(-.25, 1.555, 0); ek.push(renkli(k, '#f6bd12'), kutuG(.13, .03, .36, -.25, 1.487, 0, '#1a1a1a')); } if (no === 0) ek.push(...tabelaG()); if (no === 3) ek.push(kutuG(5.8, .2, .9, -1, .68, 0, '#2a2c2e'), kutuG(.06, .3, 2.1, -3.86, .5, 0, '#3a3d40'));
      for (const X of P.aks) ek.push(kutuG(P.kem * 2 + .06, P.kem + .04, (P.iz - .13) * 2, X, P.R + P.kem / 2 + .02, 0, '#08090a'));   // tekerlek yuvasının içi: karşı taraf görünmesin
      const ekY = [...ek], aX = P.on > 5 ? 5.3 : no ? P.on * .36 + (no === 3 ? 2.1 : no === 4 ? 1.1 : 0) : .5, aY = (no >= 3 && no !== 5) ? 1.75 : 1.02;   // aynalar: uzakta kutu, yakında yuvarlak kapaklı
      for (const s of [1, -1]) {
        const k = no ? kutuG(.11, .13, .22, aX, aY, s * (en + .005), '#1b1d20') : kutuG(.085, .105, .17, .49, 1.015, s * .885, '#d5d8da'); ek.push(k); if (!no) { const c = new THREE.CircleGeometry(1, 20); c.rotateY(-Math.PI / 2); c.scale(1, .056, .089); c.translate(.4385, 1.011, s * .876); ekY.push(renkli(c, '#5d6b77')); continue; } if (az || no === 4) { ekY.push(...buyukAyna(no, s, en, aX, aY)); continue; }
        const g = new THREE.SphereGeometry(1, 14, 8), c = new THREE.CircleGeometry(1, 14), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setX(i, Math.max(-.3, q.getX(i))); g.scale(.1, .074, .112); g.translate(aX, aY + .005, s * (en + .035)); c.rotateY(-Math.PI / 2); c.scale(1, .062, .097); c.translate(aX - .033, aY + .005, s * (en + .035)); ekY.push(renkli(g, '#1b1d20'), renkli(c, '#6f7f8d'), kutuG(.07, .035, .12, aX + .015, aY - .055, s * (en - .035), '#1b1d20'));
      }
      const wg = no ? tekerG(P.R, az ? .3 : .2, az ? 3 : no === 4 ? 2 : no === 2 ? 1 : 0) : clioTeker(true), uzT = P.aks.flatMap(X => [1, -1].flatMap(s => { const g = new THREE.CylinderGeometry(P.R, P.R, az ? .3 : .2, 10); g.rotateX(Math.PI / 2); g.translate(X, P.R, s * P.iz); const j = new THREE.CylinderGeometry(P.R * .62, P.R * .62, .02, 8); j.rotateX(Math.PI / 2); j.translate(X, P.R, s * (P.iz + (az ? .155 : .105))); return [renkli(g, '#101112'), renkli(j, '#9aa0a5')]; }));
      const lb = no ? AT[ad].lamba : { on: [1.64, .717, .727], arka: [-1.83, .89, .64] }, isM = no && CIZIM[ad].isik, stop = !no ? kabart(clioG({ ad: ['lamba', 'stop3'] }), .003) : lb.stop ? lambaG(G.g, [lb.stop]) : birlestir([1, -1].map(s => kutuG(.03, .11, .2, lb.arka[0], lb.arka[1], s * lb.arka[2]))), si = s => !no ? kabart(clioG({ ad: ['lamba', 'far', 'ayna'], yan: s }), .003) : lambaG(G.g, lb.sinyal, s);
      const o = this.T[no] = { P, no, n, nu, kut: no === 3, L: { on: lb.on, arka: lb.arka, boy: [(P.on - (no === 3 ? -3.9 : P.arka)) / 2, en, hh, (P.on + (no === 3 ? -3.9 : P.arka)) / 2] }, govde: I(G.g, G.m, n), ek: I(birlestir(ekY), ekM, n), teker: I(wg, no ? lm : tekerM(), n * 4), ugovde: I(G.u, G.m, nu), uek: I(birlestir([...ek, ...uzT]), ekM, nu), agovde: I(G.u, G.m, nu), auek: I(birlestir([...ek, ...uzT]), ekM, nu), stop: I(stop, no === 3 ? stM : isikli('r', '#ff2210', isM), n + nu, false), sag: I(si(1), no ? isikli('g', '#ffa01c', isM) : siK, 24, false), sol: I(si(-1), no ? isikli('g', '#ffa01c', isM) : siK, 24, false), tab: no === 0 ? I(...tabelaYazi(), n, false) : no === 5 ? I(...taksiYazi(), n, false) : null }; for (const q of [o.agovde, o.auek]) q.layers.set(KATMAN.AYNA); for (const q of [o.stop, o.sag, o.sol]) q.layers.enable(KATMAN.AYNA); for (const q of [o.govde, o.ugovde, o.agovde]) q.setColorAt(0, this.beyaz); o.stop.setColorAt(0, this.k.son);
      { const q = o.kalip = new THREE.InstancedMesh(golgeKalibi(no), kalipM, 40); q.count = 0; q.frustumCulled = false; q.castShadow = true; q.layers.set(KATMAN.TRAFIK); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.golge.add(q); }
    }
    { const [c, x] = tuval(64), g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(.6, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const p = new THREE.PlaneGeometry(1, 1); p.rotateX(-Math.PI / 2); this.leke = I(p, new THREE.MeshBasicMaterial({ map: doku(c, { clamp: true }), transparent: true, depthWrite: false, opacity: .72, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), 260, false); this.leke.renderOrder = 2; this.leke.layers.enable(KATMAN.AYNA); }
  }
  // x, z: ayrıntı merkezi (kamera); ax, az, ix, iz: kendi aracımızın yeri ve yönü (aynalara yalnız arkada kalanlar girer)
  basla(x = 0, z = 0, esik = 38, ax = x, az = z, ix = 0, iz = 0) { this.cx = x; this.cz = z; this.e2 = esik * esik; this.ax = ax; this.az = az; this.ix = ix; this.iz = iz; this.li = this.golgeN = 0; for (const k in this.T) { const o = this.T[k]; o.i = o.u = o.g = o.y = o.st = o.sa = o.so = 0; } }
  koy(tip, x, y, z, th, p, ro, renk, fren, don = 0, kir = 0, sin = 0) {
    const o = this.T[tip], M = this.M, E = this.E ??= new THREE.Euler(0, 0, 0, 'YZX'), Q = this.Q ??= new THREE.Quaternion(), B = this.B ??= new V3(1, 1, 1), W = this.V ??= new V3(), P = o.P; let yk = (x - this.cx) ** 2 + (z - this.cz) ** 2 < this.e2; if (yk && o.i >= o.n) yk = false; if (!yk && o.u >= o.nu) return;
    M.compose(W.set(x, y, z), Q.setFromEuler(E.set(ro, th, p)), B); if (this.canli && o.g < 40 && (x - this.cx) ** 2 + (z - this.cz) ** 2 < 6400) { o.kalip.setMatrixAt(o.g++, M); this.golgeN++; } const ay = o.y < o.nu && (x - this.ax) * this.ix + (z - this.az) * this.iz < 6; if (ay) { o.agovde.setMatrixAt(o.y, M); o.auek.setMatrixAt(o.y, M); } const c = tip === 5 ? this.sari : tip === 0 || tip === 6 ? this.beyaz : tip === 4 ? (renk < 3 ? this.krem : this.beyaz) : this.renk[renk];
    if (ay) o.agovde.setColorAt(o.y++, c);
    if (yk) { const i = o.i++; o.govde.setMatrixAt(i, M); o.govde.setColorAt(i, c); o.ek.setMatrixAt(i, M); o.tab?.setMatrixAt(i, M); for (let k = 0; k < 4; k++) { const s = k & 1 ? 1 : -1, on = k < 2; this.M2.compose(W.set(P.aks[on ? 0 : 1], P.R, s * P.iz), Q.setFromEuler(E.set(0, (on ? kir : 0) + (s > 0 ? 0 : Math.PI), s > 0 ? -don : don)), B); o.teker.setMatrixAt(4 * i + k, this.M2.premultiply(M)); } }
    else { const i = o.u++; o.ugovde.setMatrixAt(i, M); o.ugovde.setColorAt(i, c); o.uek.setMatrixAt(i, M); }
    const hv = this.hv, gc = hv?.acik; if (gc) hv.arac(o.L, x, y, z, th, p, fren, sin, this.canli);
    if (o.kut || fren || gc && this.canli) { o.stop.setMatrixAt(o.st, M); o.stop.setColorAt(o.st++, o.kut ? fren ? this.k.yan : !gc ? this.k.son : this.canli ? this.k.arka : hv.gece ? this.k.kara : this.k.son : fren ? this.dolu : this.k.az); } if (sin > 0 && o.sa < 24) o.sag.setMatrixAt(o.sa++, M); if (sin < 0 && o.so < 24) o.sol.setMatrixAt(o.so++, M);
    if (this.li < 260) { const l = P.on - P.arka, w = 2.5 * (P.iz + .12); M.compose(W.set(x + Math.cos(th) * (P.on + P.arka) / 2, y + .016, z - Math.sin(th) * (P.on + P.arka) / 2), Q.setFromEuler(E.set(ro, th, p)), this.B2 ??= new V3()); this.B2.set(l * 1.12, 1, w); M.compose(W, Q, this.B2); this.leke.setMatrixAt(this.li++, M); }
  }
  lekeKoy(x, y, z, th, l, w) { if (this.li < 260) { this.M.compose(this.V.set(x, y + .016, z), this.Q.setFromEuler(this.E.set(0, th, 0)), this.B2.set(l, 1, w)); this.leke.setMatrixAt(this.li++, this.M); } }      // ayak altındaki yumuşak gölge
  bitir() { const b = (m, n) => { m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }; for (const k in this.T) { const o = this.T[k]; b(o.govde, o.i); b(o.ek, o.i); if (o.tab) b(o.tab, o.i); b(o.teker, o.i * 4); b(o.ugovde, o.u); b(o.uek, o.u); b(o.kalip, o.g); b(o.agovde, o.y); b(o.auek, o.y); b(o.stop, o.st); b(o.sag, o.sa); b(o.sol, o.so); } b(this.leke, this.li); }
}
// minibüs, kamyon ve otobüs aynaları: kollu, dik, arkası yuvarlak
function buyukAyna(no, s, en, x, y) {
  const L = [], ku = (w, h, d, X, Y, Z, r, c = '#17181a') => { const g = new THREE.BoxGeometry(w, h, d, 3, 5, 3); yumus(g, r); g.translate(X, Y, Z); L.push(renkli(g, c)); }, bo = (P, r) => { L.push(renkli(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(q => new V3(...q))), 10, r, 6), '#1c1d1f')); }, ca = (h, d, X, Y, Z) => { const p = yuvarlak(d, h, .025); p.rotateY(-Math.PI / 2); p.translate(X, Y, Z); L.push(renkli(p, '#7d8c98')); };
  if (no === 4) { ku(.13, .3, .2, x, y + .02, s * (en + .12), .05); ca(.19, .165, x - .067, y + .07, s * (en + .12)); ca(.07, .165, x - .067, y - .075, s * (en + .12)); ku(.09, .07, .12, x + .02, y - .1, s * (en + .01), .03); }
  else if (no === 3) { ku(.09, .4, .2, x, y + .02, s * (en + .19), .035); ca(.26, .17, x - .047, y + .07, s * (en + .19)); ca(.09, .17, x - .047, y - .115, s * (en + .19)); for (const h of [.27, -.24]) bo([[x + .03, y + h, s * (en - .06)], [x + .03, y + h, s * (en + .1)], [x + .02, y + h * .78, s * (en + .19)]], .012); }
  else { const X = x + .42, Y = y + .3, Z = s * (en - .02); ku(.1, .42, .22, X, Y, Z, .045); ca(.26, .18, X - .052, Y + .06, Z); ca(.09, .18, X - .052, Y - .14, Z); bo([[x + .02, Y + .62, s * (en - .22)], [x + .3, Y + .6, s * (en - .12)], [X + .02, Y + .42, Z], [X, Y + .18, Z]], .022); } return L;
}
function taksiYazi() {
  const [c, x] = tuval(256, 72); x.fillStyle = '#f6bd12'; x.fillRect(0, 0, 256, 72); x.fillStyle = '#17181a'; x.font = '700 58px "Barlow Semi Condensed", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TAKSİ', 128, 39, 230);
  return [birlestir([1, -1].map(s => { const p = new THREE.PlaneGeometry(.36, .1); p.rotateY(s * Math.PI / 2); p.translate(-.25 + s * .0755, 1.555, 0); return p; })), new THREE.MeshStandardMaterial({ map: doku(c, { clamp: true }), roughness: .4 })];
}
function tabelaYazi() {
  const [c, x] = tuval(512, 160), m = new THREE.Matrix4(), E = new THREE.Euler(), B = new V3(1, 1, 1); x.fillStyle = '#f7f8f9'; x.fillRect(0, 0, 512, 160); x.fillStyle = '#1f4fa3'; x.font = '700 84px "Barlow Semi Condensed", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SÜRÜCÜ ADAYI', 256, 84, 480);
  const g = birlestir([1, -1].map(s => { const p = new THREE.PlaneGeometry(.54, .165); p.rotateX(-.4); m.compose(new V3(-.3 + s * .071, tavanY() + .125, 0), new THREE.Quaternion().setFromEuler(E.set(0, s * Math.PI / 2, 0)), B); return p.applyMatrix4(m); }));
  return [g, new THREE.MeshStandardMaterial({ map: doku(c, { clamp: true }), roughness: .4 })];
}
const tavanY = () => YUZEY.y(-.3, 0);
function tabelaG() { const T = tavanY(); const u = (a, b) => { const s = new THREE.Shape(); s.moveTo(-.11, 0); s.lineTo(.11, 0); s.lineTo(.025, .2); s.lineTo(-.025, .2); const g = new THREE.ExtrudeGeometry(s, { depth: a, bevelEnabled: false }); g.translate(-.3, T + .028, -a / 2); return renkli(g, b); }; return [kutuG(.26, .045, .6, -.3, T + .015, 0, '#1f4fa3'), u(.56, '#f4f5f6')]; }

// ---- oyuncu aracı
export class ClioModel {
  constructor(K) {                       // K: {N, rtIc, rtSol, rtSag}
    const kok = this.kok = new THREE.Group(), G = this.govde = new THREE.Group(); kok.add(G); this.golge = new THREE.Group(); this.isikU = { value: new THREE.Vector4(0, 0, 0, 0) }; this.farU = { value: 0 };      // ışıklar: fren, sol, sağ, geri
    const g = clioG({}), kabuk = clioG({ ad: ['govde'] }), gi = kabuk.clone(), bm = clioM({ oyuncu: true, vernik: K.N > 1024, isikU: this.isikU, farU: this.farU, color: '#e9ebed', side: THREE.FrontSide, envMapIntensity: 1.2 }), ic = new THREE.MeshStandardMaterial({ alphaMap: DOKU.dolu, alphaTest: .5, side: THREE.BackSide, roughness: .95, metalness: 0, vertexColors: true, envMapIntensity: .5 });
    const p = gi.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const Y = p.getY(i), t2 = kis((Y - .97) / .14, 0, 1), v = .035 + .34 * t2 * t2 * (3 - 2 * t2); c[3 * i] = v; c[3 * i + 1] = v; c[3 * i + 2] = v * (1.04 - .07 * t2); } gi.setAttribute('color', new THREE.BufferAttribute(c, 3));      // iç yüz: altta koyu, tavanda açık döşeme
    this.disG = new THREE.Mesh(g, bm); this.icG = new THREE.Mesh(gi, ic); this.aynaG = new THREE.Mesh(clioG({ lod: 1, ad: ['govde'] }, { ad: ['kol'] }), bm); G.add(this.aynaG);      // aynaG: yan aynalarda görünen kendi gövdemiz
    this.cam = new THREE.Mesh(kabuk, camM()); this.cam.renderOrder = 5; G.add(this.disG, this.icG, this.cam);
    this.vek = new THREE.Mesh(clioG({ lod: 1, ad: ['govde'] }, { ad: ['ruzgarlik', 'ayna'] }), new THREE.MeshBasicMaterial({ alphaMap: DOKU.dolu, alphaTest: .5, side: THREE.DoubleSide })); this.golge.add(this.vek);
    const tb = new THREE.Mesh(kutuG(3.6, .05, 1.5, 0, .22, 0), new THREE.MeshBasicMaterial()); this.golge.add(tb);
    // alt gövde, çamurluk içi
    const AK = TIP.clio.aks, alt = birlestir([kutuG(2.75, .13, 1.2, -.1, .275, 0, '#0b0c0d'), kutuG(.4, .02, 1.12, -1.7, .335, 0, '#08090a'), kutuG(.42, .02, 1.02, 1.56, .25, 0, '#08090a'), ...AK.flatMap(X => [1, -1].map(s => { const q = new THREE.CylinderGeometry(.385, .385, .26, 36, 1, true, Math.PI / 2 - .13, Math.PI + .26); q.rotateX(Math.PI / 2); q.translate(X, .318, s * .635); return renkli(q, '#0a0b0c'); }).concat([1, -1].map(s => { const q = new THREE.CircleGeometry(.39, 24, -.12, Math.PI + .24); q.translate(X, .3, s * .51); return renkli(q, '#08090a'); })))]); G.add(new THREE.Mesh(alt, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })));
    // tekerler
    const wg = clioTeker(), wm = tekerM(), gt = new THREE.CylinderGeometry(TIP.clio.R, TIP.clio.R, .18, 20); gt.rotateX(Math.PI / 2); this.teker = AK.flatMap(X => [[X, 1], [X, -1]]).map(([X, s]) => { const a = new THREE.Group(), m = new THREE.Mesh(wg, wm); a.position.set(X, TIP.clio.R, s * .753); if (s < 0) m.rotation.y = Math.PI; const o = new THREE.Group(); o.add(m); a.add(o); a.userData = { m: o, s }; kok.add(a); const gm = new THREE.Mesh(gt, tb.material); gm.position.copy(a.position); this.golge.add(gm); return a; });
    // tavan tabelası
    const tg = new THREE.Mesh(birlestir(tabelaG()), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4 })); G.add(tg); G.add(new THREE.Mesh(...tabelaYazi()));
    this.#aynalar(G, K); { const q = kabin(G, K); Object.assign(this, { ic: q.ic, dir: q.dir, vit: q.vit, elf: q.elf, kolSin: q.kolSin, gc: q.gc, gt: q.gt, ekranX: q.ekranX, ekranT: q.ekranT, camToz: q.camToz }); this.ayna.ic = q.aynaIc; this.yuz.push(q.aynaYuz); const oynar = [q.dir, q.vit, q.elf, q.kolSin, q.aynaIc]; for (const o of oynar) kaynastir(o); kaynastir(q.ic, oynar); for (const m of this.yuz) m.userData.canli = m.material; this.parlak = new THREE.MeshStandardMaterial({ color: '#dfe7ec', metalness: 1, roughness: .06, envMapIntensity: .9 }); }
    this.sil = new Silecek(G, K.kopya);
    // kontak gölgesi
    const [gc, gx] = tuval(256, 128), gg = gx.createRadialGradient(128, 128, 20, 128, 128, 128); gx.scale(1, .5); gg.addColorStop(0, 'rgba(0,0,0,.72)'); gg.addColorStop(.6, 'rgba(0,0,0,.5)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); gx.fillStyle = gg; gx.fillRect(0, 0, 256, 256); const ko = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 2.3), new THREE.MeshBasicMaterial({ map: doku(gc, { clamp: true }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, toneMapped: false })); ko.rotation.x = -Math.PI / 2; ko.position.y = .025; for (const o of this.golge.children) { o.castShadow = true; o.layers.set(KATMAN.KENDI); } this.kontak = ko; this.golge.add(ko);
    // gölge alma: kabin kendi tavanının keskin gölgesini ve yumuşatılmış çevre gölgesini alır; dış yüz çevrenin gölgesini alır, kendi gölgesini almaz
    const kab = new Set(); for (const o of [this.ic, this.dir, this.vit, this.elf, this.kolSin, this.ayna.ic, this.icG]) o?.traverse(q => { if (q.isMesh) kab.add(q); }); this.icG.receiveShadow = true;
    kok.traverse(o => { if (!o.isMesh || !o.material.isMeshStandardMaterial) return; if (kab.has(o)) o.material.defines.GOLGE_KABIN = ''; else { o.material.defines.GOLGE_DIS = ''; o.receiveShadow = true; } });
  }
  #aynalar(G, K) {                        // yan ayna camları: gövde parçasındaki yuvanın içinde
    this.ayna = {}; this.yuz = []; const ce = (t, k) => Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** k, se = (t, k) => Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** k;
    for (const [ad, s] of [['sol', -1], ['sag', 1]]) {
      const a = new THREE.Group(), n = 40, P = [0, 0, 0], U = [.5, .5], I = []; for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI, c = ce(t, .72), z = s * .0885 * c, y = .0555 * se(t, .72) * (1 - .13 * Math.max(0, c)); P.push(0, y, z); U.push(.5 + z / .19, .5 + y / .115); const q = 1 + (i + 1) % n; I.push(...(s > 0 ? [0, 1 + i, q] : [0, q, 1 + i])); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: K[ad === 'sol' ? 'rtSol' : 'rtSag'] })); a.add(m); this.yuz.push(m); a.position.set(.4395, 1.011, s * .876); a.rotation.y = s * .045; G.add(a); this.ayna[ad] = a;
    }
  }
  aynaKip(canli) { if (this.kip === canli) return; this.kip = canli; for (const m of this.yuz) m.material = canli ? m.userData.canli : this.parlak; }   // dışarıdan bakınca ayna yalnız gökyüzünü yansıtır
  gosterge(a) { gostergeCiz(this.gc, a); this.gt.needsUpdate = true; }
  guncelle(a, dt) {
    const k = this.kok; k.position.set(a.x, a.gy, -a.y); k.rotation.set(a.yr, a.th, a.yp, 'YZX'); this.govde.rotation.set(a.gr - a.yr, 0, a.gp - a.yp, 'YZX'); const tit = a.motor ? Math.sin(performance.now() * .09) * .0009 * (a.rpm < 1000 ? 1 : .3) : 0; this.govde.position.y = tit; this.golge.position.copy(k.position); this.golge.rotation.copy(k.rotation);
    const L = 2.589, d = a.delta, R = Math.abs(d) > .002 ? L / Math.tan(d) : 1e6; this.teker.forEach((t, i) => { const sag = t.userData.s > 0; t.rotation.y = i < 2 ? Math.atan(L / (R + (sag ? .75 : -.75))) : 0; t.userData.m.rotation.z = -a.tekerDonus; }); this.dir.rotation.x = -a.dir * Math.PI / 180; this.elf.rotation.z = a.elfreni ? .55 : .06; const v = a.otomatik ? { P: [.05, 0], R: [.03, 0], N: [0, 0], D: [-.05, 0] }[a.kod] : { '-1': [-.06, .05], 0: [0, 0], 1: [.06, -.045], 2: [-.06, -.045], 3: [.06, 0], 4: [-.06, 0], 5: [.06, .045] }[a.vites]; this.vz = (this.vz || 0) + ((v[0] * 3.4) - (this.vz || 0)) * Math.min(1, dt * 12); this.vx = (this.vx || 0) + (v[1] * 3.4 - (this.vx || 0)) * Math.min(1, dt * 12); this.vit.rotation.set(this.vx, 0, -this.vz);
    if (this.kolSin) this.kolSin.rotation.x = a.sinyal * -.12; const fr = a.fren > .04 && (a.motor || a.fren > .1), so = a.lam && (a.sinyal < 0 || a.dortlu), sa = a.lam && (a.sinyal > 0 || a.dortlu); this.isikU.value.set(fr ? 1 : 0, so ? 1 : 0, sa ? 1 : 0, a.motor && a.vites === -1 ? 1 : 0);
  }
}
export function yuvarlak(w, h, r) { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); const g = new THREE.ShapeGeometry(s, 6), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g; }
export function yumus(g, r) { g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, v = new V3(), q = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); q.set(kis(v.x, b.min.x + r, b.max.x - r), kis(v.y, b.min.y + r, b.max.y - r), kis(v.z, b.min.z + r, b.max.z - r)); v.sub(q); if (v.lengthSq() > 1e-9) v.setLength(Math.min(r, v.length())); p.setXYZ(i, q.x + v.x, q.y + v.y, q.z + v.z); } g.computeVertexNormals(); return g; }
