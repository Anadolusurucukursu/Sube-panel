// Renault Clio 4 gövdesi: fotoğraflardan ölçülerek kurulmuş yüzey ve parçalar (clio/govde.json), tek doku atlası, tekerlek.
// Eksenler: x ileri, y yukarı, z sağ; başlangıç aracın boyunun ortası. Veri yalnız sol yarıyı tutar, sağ taraf aynalanır.
import * as THREE from '../vendor/three.module.min.js';
import { getir, dene, cozB64 } from './kaynak.js';
const kis = (v, a, b) => v < a ? a : v > b ? b : v;
const D = { T: {}, on: new Map() };                 // yüklenen veri, dokular, üretilmiş örgüler
export const CAM = {};                              // cam çokgenleri: ön x,z; yan x,y; arka z,y
export const YUZEY = { z: () => .8, y: () => 1.4 };   // gövde yüzeyi: z(x, y) yarım genişlik, y(x, z) üst yüzey yüksekliği

const doku = async (ad, n, veri) => {
  const b = await dene(async () => (await getir('clio/' + ad)).blob()), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; let im;
  try { im = await createImageBitmap(b, n ? { ...o, resizeWidth: n[0], resizeHeight: n[1], resizeQuality: 'high' } : o); } catch { im = await createImageBitmap(b); }
  const t = new THREE.Texture(im); t.flipY = false; t.anisotropy = 8; t.colorSpace = veri ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.needsUpdate = true; return t;
};
// N: atlasın kenarı (2048 ya da 1024)
export function clioYukle(N = 2048) {      // aynı boy ikinci kez istenirse eldeki döner; kalite değişince yalnız dokular yenilenir
  if (D.boy !== N) { D.boy = N; D.soz = yukle(N).catch(e => { D.boy = 0; throw e; }); } return D.soz;
}
async function yukle(N) {
  const k = N < 2048, h = k ? [512, 512] : null, veri = ad => D.kose ? null : dene(async () => (await getir('clio/' + ad)).json()), [J, W, ...L] = await Promise.all([veri('govde.json'), veri('teker.json'),
    doku('renk.webp', k && [1024, 1024]), doku('pm.webp', [1024, 1024], true), doku('normal.webp', k && [1024, 1024], true), doku('isik.webp', h, true), doku('dolu.webp', h, true), doku('teker.webp', k && [512, 256]), doku('teker_n.webp', k && [512, 256], true), doku('teker_pm.webp', null, true)]);
  ['renk', 'pm', 'normal', 'isik', 'dolu', 'teker', 'tekerN', 'tekerPm'].forEach((a, i) => { D.T[a]?.dispose(); D.T[a] = L[i]; }); if (!J) return;
  D.P = new Int16Array(cozB64(J.P)); D.N = new Int16Array(cozB64(J.N)); D.U = new Uint16Array(cozB64(J.U)); D.A = new Uint8Array(cozB64(J.A)); D.grup = J.grup.map(g => ({ ...g, I: new Uint16Array(cozB64(g.I)) })); D.teker = W; Object.assign(CAM, J.cam);
  const y = J.yuz, Z = new Int16Array(cozB64(y.Z)), Y = new Int16Array(cozB64(y.Y)), ara = (G, [a0, da, na], [b0, db, nb]) => (a, b) => { const p = kis((a - a0) / da, 0, na - 1.001), q = kis((b - b0) / db, 0, nb - 1.001), i = p | 0, j = q | 0, u = p - i, v = q - j, g = (i, j) => G[i * nb + j]; return ((g(i, j) * (1 - v) + g(i, j + 1) * v) * (1 - u) + (g(i + 1, j) * (1 - v) + g(i + 1, j + 1) * v) * u) / 1e4; };
  YUZEY.z = ara(Z, y.x, y.y); const yy = ara(Y, y.x, y.z); YUZEY.y = (x, z) => yy(x, Math.abs(z)); D.kose = J.kose;
}
export const DOKU = D.T;
// lod: 0 tam, 1 orta, 2 seyrek; ad: parça süzgeci (yoksa hepsi); yan: 1 sağ, -1 sol, 0 ikisi. L verilirse [{lod, ad, yan}] birleştirilir
export function clioG(...L) {
  const k = JSON.stringify(L); if (D.on.has(k)) return D.on.get(k); const n = D.kose, es = [new Int32Array(n).fill(-1), new Int32Array(n).fill(-1)], sira = [], I = [];
  for (const { lod = 0, ad = null, haric = [], yan = 0 } of L) for (const g of D.grup) {
    if (g.lod !== lod || ad && !ad.includes(g.ad) || haric.includes(g.ad)) continue;
    // takım 0: iki yan, 1: yalnız sol, 2: yalnız sağ, 3: ortadaki tek parça (veride sol +)
    for (const s of g.tk === 0 ? [-1, 1] : g.tk === 2 ? [1] : [-1]) { if (yan && g.tk < 3 && s !== yan) continue; const E = es[s > 0 ? 1 : 0], q = g.I; for (let i = 0; i < q.length; i += 3) for (const j of s > 0 ? [0, 1, 2] : [0, 2, 1]) { const v = q[i + j]; if (E[v] < 0) { E[v] = sira.length; sira.push(s > 0 ? v : ~v); } I.push(E[v]); } }
  }
  const m = sira.length, P = new Float32Array(3 * m), N = new Float32Array(3 * m), U = new Float32Array(2 * m), A = new Uint8Array(m); sira.forEach((v, i) => { const s = v < 0 ? -1 : 1; if (v < 0) v = ~v; P[3 * i] = D.P[3 * v] / 1e4; P[3 * i + 1] = D.P[3 * v + 1] / 1e4; P[3 * i + 2] = s * D.P[3 * v + 2] / 1e4; N[3 * i] = D.N[3 * v] / 32767; N[3 * i + 1] = D.N[3 * v + 1] / 32767; N[3 * i + 2] = s * D.N[3 * v + 2] / 32767; U[2 * i] = D.U[2 * v] / 65535; U[2 * i + 1] = D.U[2 * v + 1] / 65535; A[i] = D.A[v]; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('orten', new THREE.BufferAttribute(A, 1, true)); g.setIndex(new THREE.BufferAttribute(m > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); D.on.set(k, g); return g;
}
// yüzeyden 'of' kadar dışarı alınmış kopya (ışık katmanları için)
export function kabart(g, of) { const q = g.clone(), p = q.attributes.position, n = q.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * of, p.getY(i) + n.getY(i) * of, p.getZ(i) + n.getZ(i) * of); return q; }
export function clioTeker(uzak) { const k = uzak ? 'uzak' : 'yakin'; return D.on.get(k) ?? (() => { const w = D.teker[k], P = new Int16Array(cozB64(w.P)), N = new Int16Array(cozB64(w.N)), U = new Uint16Array(cozB64(w.U)), g = new THREE.BufferGeometry(), f = (a, b, c) => new THREE.BufferAttribute(Float32Array.from(a, v => v / b), c); g.setAttribute('position', f(P, 1e5, 3)); g.setAttribute('normal', f(N, 32767, 3)); g.setAttribute('uv', f(U, 65535, 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(cozB64(w.I)), 1)); D.on.set(k, g); return g; })(); }
export const tekerM = () => new THREE.MeshStandardMaterial({ map: D.T.teker, normalMap: D.T.tekerN, normalScale: new THREE.Vector2(1, -1), roughnessMap: D.T.tekerPm, metalnessMap: D.T.tekerPm, roughness: 1, metalness: 1, envMapIntensity: 1.1 });
// Gövde malzemesi. oyuncu: camlar ayrı çizilir, lambalar yanar (isikU: fren, sol, sağ, geri); vernik: parlak üst kat
export function clioM({ oyuncu = false, vernik = false, isikU = null, farU = null, ...o } = {}) {
  const T = D.T, S = { map: T.renk, normalMap: T.normal, normalScale: new THREE.Vector2(1, -1), roughnessMap: T.pm, metalnessMap: T.pm, roughness: 1, metalness: 1, envMapIntensity: 1.15, ...o }; if (oyuncu) Object.assign(S, { alphaMap: T.dolu, alphaTest: .5, alphaToCoverage: true }); if (vernik) Object.assign(S, { clearcoat: 1, clearcoatMap: T.pm, clearcoatRoughness: .045 });
  const m = new THREE[vernik ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial'](S); m.onBeforeCompile = q => {
    q.vertexShader = q.vertexShader.replace('void main() {', 'attribute float orten; varying float vOrt;\nvarying vec3 vLok;\nvoid main() {\n vLok = position; vOrt = orten;');
    q.fragmentShader = q.fragmentShader.replace('void main() {', 'varying float vOrt; varying vec3 vLok;\nvoid main() {').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vOrt; reflectedLight.indirectSpecular *= mix(vOrt, 1., .25); reflectedLight.directDiffuse *= mix(vOrt, 1., .45); reflectedLight.directSpecular *= mix(vOrt, 1., .45);\n#ifdef USE_CLEARCOAT\n clearcoatSpecularIndirect *= vOrt;\n#endif');
    if (isikU) { q.uniforms.isikU = isikU; q.uniforms.farU = farU; q.uniforms.isikM = { value: T.isik }; q.fragmentShader = q.fragmentShader.replace('void main() {', 'uniform vec4 isikU; uniform float farU; uniform sampler2D isikM;\nvoid main() {').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n vec3 im = texture2D(isikM, vMapUv).rgb; totalEmissiveRadiance += im.r * max(isikU.x, vLok.y < 1.2 ? farU * .3 : 0.) * vec3(1.9, .05, .025) + im.g * (vLok.z < 0. ? isikU.y : isikU.z) * vec3(2.5, .92, .02) + im.b * isikU.w * vec3(3.);\n if (farU > 0. && vLok.x > 1.4 && vLok.y > .6) { float z = abs(vLok.z); totalEmissiveRadiance += farU * (vec3(4.6, 4.3, 3.7) * smoothstep(1.15, .7, length(vec2(z - .727, vLok.y - .717) / vec2(.029, .037))) + vec3(1.1, 1.06, .95) * smoothstep(1.1, .8, length(vec2(z - .634, vLok.y - .688) / vec2(.046, .043)))); }\n if (farU > 0. && vLok.x < -1.95 && abs(vLok.z) < .27 && vLok.y > .38 && vLok.y < .53) totalEmissiveRadiance += diffuseColor.rgb * farU * (.12 + .5 * smoothstep(.36, .53, vLok.y));'); }
  }; return m;
}
// Camlar: aynı yüzey, gövdenin tersi maske
export function camM(o = {}) { const m = new THREE.MeshPhysicalMaterial({ color: '#0e1512', alphaMap: D.T.dolu, transparent: true, opacity: .34, roughness: .04, metalness: 0, side: THREE.FrontSide, depthWrite: false, envMapIntensity: 1.6, specularIntensity: 1, ...o }); m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <alphamap_fragment>', 'diffuseColor.a *= 1. - smoothstep(.35, .65, texture2D(alphaMap, vAlphaMapUv).g);'); }; return m; }
