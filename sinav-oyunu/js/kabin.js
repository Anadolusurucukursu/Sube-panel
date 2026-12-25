// Clio 4'ün iç mekânı: Blender'da modellenip boyanan, camlardan giren ışığı pişirilmiş kabin (cevre/kabin*, üreten betik araclar/blender/kabin.py).
// Üstüne canlı gösterge, harita ekranı ve dikiz aynası konur. Direksiyon, sinyal kolu, vites ve el freni ayrı takımlardır.
import * as THREE from '../vendor/three.module.min.js';
import { tuval, doku, gurultu, rs, kayit } from './doku.js';
import { cozB64 } from './kaynak.js';
import { YUZEY as Y } from './clio.js';
import { json, resim, piksel } from './cevre.js';
const V3 = THREE.Vector3, kis = (v, a, b) => v < a ? a : v > b ? b : v, YAZI = '"Barlow Semi Condensed", Arial';

let D = null;
export async function kabinYukle(K) {
  const o = { w: K.kabin, sabit: true }, v = { ...o, veri: true }, [j, renk, yon, pm, isik, pan, ince] = await Promise.all([json('kabin.json'), resim('kabin.webp', { ...o, an: Math.min(K.an, 4) }), K.zeminN ? resim('kabin_n.webp', { ...v, an: 2 }) : null, resim('kabin_m.webp', { ...v, an: 2 }), resim('kabin_l.webp', { sabit: true, an: 1 }), resim('kabin_p.webp', { sabit: true, veri: true, an: 1 }), K.zeminN ? piksel('kabin_i.webp', 256, 1024) : null]);
  pan.wrapS = THREE.RepeatWrapping; let t = null; if (ince) { t = kayit(new THREE.DataArrayTexture(new Uint8Array(ince.buffer), 256, 256, 4)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(K.an, 4); t.needsUpdate = true; }
  if (D?.j !== j) coz(j); D = { ...D, j, renk, yon, pm, isik, pan, ince: t };
}
// üçgenler sürücünün gözüne yakın olandan uzağa dizilir: arkada kalan yüzeyler derinlik sınamasında elenir, boyanmaz
const GOZ = [-.285, 1.165, -.36];
function sirala(I, P, bas, [mx, my, mz]) {
  const n = I.length / 3, d = new Float32Array(n), s = new Uint32Array(n), Y = new Uint16Array(I.length); for (let t = 0; t < n; t++) { let en = 1e9; for (let k = 0; k < 3; k++) { const q = 3 * (bas + I[3 * t + k]); en = Math.min(en, Math.hypot(P[q] / 1e4 + mx - GOZ[0], P[q + 1] / 1e4 + my - GOZ[1], P[q + 2] / 1e4 + mz - GOZ[2])); } d[t] = en; s[t] = t; }
  s.sort((a, b) => d[a] - d[b]); for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) Y[3 * t + k] = I[3 * s[t] + k]; return Y;
}
// köşeler: yer 0,1 mm, yön ve doku adresi tam sayı; takımların ağı kendi dönme noktasına ve eğimine göre
function coz(j) {
  const P = new Int16Array(cozB64(j.P)), N = new Int8Array(cozB64(j.N)), U = new Uint16Array(cozB64(j.U)), ag = {};
  for (const { ad, bas, say, I } of j.grup) {
    const g = new THREE.BufferGeometry(), al = (a, n, b) => new THREE.BufferAttribute(Float32Array.from(a.subarray(bas * n, (bas + say) * n), q => q / b), n); g.setAttribute('position', al(P, 3, 1e4)); g.setAttribute('normal', al(N, 3, 127)); g.setAttribute('uv', al(U, 2, 65535)); g.setIndex(new THREE.BufferAttribute(sirala(new Uint16Array(cozB64(I)), P, bas, ad === 'sabit' ? [0, 0, 0] : j.merkez[ad]), 1));
    const [rz, ry] = j.takim[ad] || [0, 0]; if (ry) g.rotateY(-ry); if (rz) g.rotateZ(-rz); ag[ad] = g;
  }
  D = { ag };
}

// Ortak değerler. kabM: araç → dünya dönüşü, kabY: aracın yeri, kabC: direksiyona gelen ışığın yöne bağlı katsayıları, kabG: gece gösterge ve düğme ışığı
const KU = { kabM: { value: new THREE.Matrix3() }, kabY: { value: new V3() }, kabO: { value: new V3() }, kabC: { value: [new V3(), new V3(), new V3(), new V3()] }, kabG: { value: 0 } };
const PARS = `
varying vec3 vKl, vKn, vKb; uniform mat3 kabM, normalMatrix; uniform vec3 kabC[4], kabO; uniform float kabG; uniform sampler2D kabL, kabP;
#ifndef KABIN_SADE
uniform mediump sampler2DArray kabI;
#endif
void main() {`;
const YON = `#include <normal_fragment_maps>
#ifndef KABIN_SADE
{ float kt = floor(kbM.r * 4. + .5); vec3 q = vKl * 23., a = abs(vKn); bool kx = a.x > a.y && a.x > a.z, ky = !kx && a.y > a.z;      // yakından görünen doku: 1 plastik, 2 deri, 3 kumaş, 4 keçe
  vec3 d = texture(kabI, vec3(kx ? q.zy : ky ? q.xz : q.xy, max(0., kt - 1.))).rgb; vec2 e = d.xy * 2. - 1.;      // eksenin değiştiği çizgide doku ortalamasına, yani düz yüzeye iner
  if (kt > .5) { normal = normalize(normal + normalMatrix * (kx ? vec3(0., e.y, e.x) : ky ? vec3(e.x, 0., e.y) : vec3(e, 0.)) * .85); diffuseColor.rgb *= d.b * 2.; } }
#endif
vec3 kN = (nonPerturbedNormal * mat3(viewMatrix)) * kabM, kE = texture2D(kabL, vMapUv).rgb; kE = mix(vec3(kE.g), kE, .5);
#ifdef KABIN_DONEN
kE = kE.r * pow(max(vec3(1e-4), 2. * (kabC[0] + kabC[1] * kN.x + kabC[2] * kN.y + kabC[3] * kN.z)), vec3(.68));
#endif
diffuseColor.rgb += mix(.027, .017, havaV[0].x) * smoothstep(.25, .55, roughnessFactor); if (havaV[0].x > .5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.15), .3);      // karanlığa alışan göz koyu yüzeyleri de seçer
float kH = kE.g; kE *= mix(2.3, 1.7, havaV[0].x) * (1. + mix(5.2, 2.6, havaV[0].x) * exp(-7. * kH));
kE *= clamp(1. + 1.2 * dot(normal - nonPerturbedNormal, (viewMatrix * vec4(kabM[1] * .8 + kabM[0] * .4, 0.)).xyz), .4, 1.6);`;
const CEVRE = `
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
{ vec3 kS = PI * envMapIntensity * (havaV[0].x > .5 ? havaV[0].y > .5 ? vec3(.0805, .0583, .0383) : vec3(.0705, .0509, .0348) : havaV[0].y > .5 ? vec3(.2701, .3044, .3466) : vec3(.3218, .3506, .4255));      // tepeden gelen gök ışığı: gece, yağmur ve açık hava için ölçülmüş sabit
  kS = mix(vec3(dot(kS, vec3(.3, .59, .11))), kS, .36 * smoothstep(.08, .7, kH) * (1. - .8 * havaV[0].x)); vec3 kc = (reflect(-geometryViewDir, geometryNormal) * mat3(viewMatrix)) * kabM; iblIrradiance += kE * kS;
  vec3 kq = (sign(kc) * vec3(1.18, .57, .74) - (vKb - vec3(-.32, .85, 0.))) / (kc + sign(kc) * 1e-4), kd = normalize(vKb + kc * max(0., min(kq.x, min(kq.y, kq.z))) - kabO);
  vec4 kp = textureLod(kabP, vec2(atan(kd.z, kd.x) * .15915494 + .5, asin(clamp(kd.y, -1., 1.)) * .31830989 + .5), material.roughness * 6.5);      // yansıyan yönde pencere mi var, döşeme mi
  radiance += kp.g * getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) + pow(kp.r, 1.6) * kS * .5; }
if (havaV[0].x > .5) { vec3 hp = cameraPosition - vViewPosition * mat3(viewMatrix); iblIrradiance += kE * vec3(1., .72, .42) * havaV[6].w * texture2D(havaT[0], (hp.xz - havaV[1].xy) * havaV[1].zw).r * 1.25; }      // camlardan giren sokak lambası ışığı
if (kabG * havaV[0].x > 0.) { vec3 l = vec3(.55, .885, -.36) - vKb, m = vec3(.47, .9, 0.) - vKb; float a = dot(l, l), b = dot(m, m); l *= inversesqrt(a); m *= inversesqrt(b);
  iblIrradiance += kabG * (vec3(.075, .083, .096) * max(0., l.x) * max(0., dot(kN, l)) / (a + .02) + vec3(.034, .044, .06) * max(0., m.x) * max(0., dot(kN, m)) / (b + .02)); }
#endif`;
// içeriden bakarken dünyadan önce çizilir: kabinin örttüğü pikselleri en yakın derinlikle kapatır, dünya orada hiç boyanmaz
function maskeM() { const m = new THREE.MeshBasicMaterial({ colorWrite: false }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <fog_vertex>', 'gl_Position.z = -.99999 * gl_Position.w;'); }; return m; }
function malzeme(donen) {
  const m = new THREE.MeshStandardMaterial({ map: D.renk, normalMap: D.yon, roughnessMap: D.pm, roughness: 1, metalness: 1 }); if (donen) m.defines.KABIN_DONEN = ''; if (!D.ince) m.defines.KABIN_SADE = '';
  const dokular = { kabL: { value: D.isik }, kabP: { value: D.pan }, kabI: { value: D.ince } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, KU, dokular); const d = (a, b) => { s.fragmentShader = s.fragmentShader.replace(a, b); };
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vKl, vKn, vKb; uniform mat3 kabM; uniform vec3 kabY;\nvoid main() {\n vKl = position; vKn = normal; vKb = ((modelMatrix * vec4(position, 1.)).xyz - kabY) * kabM;');
    d('void main() {', PARS); d('#include <roughnessmap_fragment>', 'vec4 kbM = texture2D(roughnessMap, vRoughnessMapUv); float roughnessFactor = roughness * kbM.g;'); d('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * kbM.b;'); d('#include <normal_fragment_maps>', YON);
    d('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (kabG * havaV[0].x > 0. && vKb.y < 1.1 && vKb.x > .1 && kbM.r < .125) totalEmissiveRadiance += diffuseColor.rgb * smoothstep(.1, .22, dot(diffuseColor.rgb, vec3(.5, .4, .1))) * (1. - metalnessFactor) * kabG * .9;');
    d('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n{ float k = smoothstep(.08, .26, kH); reflectedLight.directDiffuse *= k * vec3(.95, 1., 1.09); reflectedLight.directSpecular *= k; }'); d('#include <lights_fragment_maps>', CEVRE);
  }; return m;
}
// üstel elips: aynanın camı
function elipsG(a, b, k, n = 48) { const s = new THREE.Shape(), f = q => Math.sign(q) * Math.abs(q) ** (2 / k); for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI; s[i ? 'lineTo' : 'moveTo'](a * f(Math.cos(t)), b * f(Math.sin(t))); } const g = new THREE.ShapeGeometry(s), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / a * .5 + .5, p.getY(i) / b * .5 + .5); return g; }

export function kabin(G, K) {
  const I = new THREE.Group(), T = { maske: [] }, mm = maskeM(), { j, ag } = D, m = malzeme(false), md = malzeme(true), r = rs(3); G.add(I); j.isikD.forEach((q, i) => KU.kabC.value[i].fromArray(q)); KU.kabO.value.fromArray(j.pan);
  const bagla = () => { KU.kabM.value.setFromMatrix4(I.matrixWorld); KU.kabY.value.setFromMatrixPosition(I.matrixWorld); }, koy = (ad, ust, mz = m) => { const q = new THREE.Mesh(ag[ad], mz), k = new THREE.Mesh(ag[ad], mm); q.receiveShadow = true; q.onBeforeRender = bagla; ust.add(q, k); T.maske.push(k); return q; };
  const yer = ad => { const g = new THREE.Group(), [rz, ry] = j.takim[ad]; g.position.fromArray(j.merkez[ad]); g.rotation.set(0, ry, rz, 'YZX'); I.add(g); return g; }, ekran = (w, h, x, ust, map) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false })); q.rotation.y = -Math.PI / 2; q.position.set(...x); ust.add(q); return q; };
  koy('sabit', I); const dy = yer('dir'); T.dir = new THREE.Group(); T.kolSin = new THREE.Group(); dy.add(T.dir, T.kolSin); koy('dir', T.dir, md).renderOrder = -3; koy('kol', T.kolSin); for (const k of ['vit', 'elf']) koy(k, T[k] = yer(k)); koy('ayna', T.aynaIc = yer('ayna')); T.isik = KU.kabG;

  /* gösterge kümesi, tabletteki harita, dikiz aynasının camı */
  { const g = new THREE.Group(), [c, x] = tuval(640, 270); g.position.set(.574, .884, -.36); g.rotation.z = -.3; I.add(g); T.gc = x; T.gt = doku(c, { clamp: true, an: 4 }); ekran(.318, .134, [0, 0, 0], g, T.gt); }
  { const g = new THREE.Group(), [c, x] = tuval(384, 224); g.position.set(.476, .872, 0); g.rotation.z = -.15; I.add(g); T.ekranX = x; T.ekranT = doku(c, { clamp: true, an: 2 }); ekran(.180, .105, [-.0066, .036, 0], g, T.ekranT); }
  { const a = T.aynaYuz = new THREE.Mesh(elipsG(.1235, .0335, 4.2), new THREE.MeshBasicMaterial({ map: K.rtIc })); a.rotation.y = -Math.PI / 2; a.position.x = -.0122; T.aynaIc.add(a); }

  /* ön camın iç yüzünde toz ve parlama; güneşe karşı sürerken artar */
  { const P = [], U = [], nu = 14, nv = 18; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const t = i / (nu - 1), z0 = (j / (nv - 1) * 2 - 1), x = .878 - t * .645, w = .628 - t * .1, z = z0 * w; P.push(x + .018 * (1 - z0 * z0), Y.y(x, z) - .014, z); U.push(j / (nv - 1), t); } const [c, x] = tuval(256), g = gurultu(256, 7, r, 4), d = x.createImageData(256, 256); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const k = j * 256 + i, a = 90 + (g[k] - .5) * 150 + (r() > .994 ? 120 : 0) + j * .35; d.data[4 * k] = d.data[4 * k + 1] = d.data[4 * k + 2] = 255; d.data[4 * k + 3] = kis(a, 0, 255); } x.putImageData(d, 0, 0); const m = T.camToz = new THREE.MeshBasicMaterial({ map: doku(c, { clamp: true }), color: '#e9eef0', transparent: true, opacity: .05, depthWrite: false, side: THREE.DoubleSide }), q = new THREE.Mesh(orgu(P, nu, nv, U), m); q.renderOrder = 8; I.add(q); }
  T.ic = I; return T;
}
// iki boyutlu ızgaradan yüzey
function orgu(P, nu, nv, uv) {
  const g = new THREE.BufferGeometry(), I = []; for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = j * nu + i; I.push(a, a + nu, a + 1, a + 1, a + nu, a + nu + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); return g;
}

// dijital küme: ortada hız, solda devir, sağda yakıt; uyarı lambaları
export function gostergeCiz(x, a) {
  const W = 640, H = 270; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#060709'; x.fillRect(0, 0, W, H); const on = a.motor || a.mars > 0 || a.kontak; x.textAlign = 'center'; x.textBaseline = 'middle'; const f = (b, k = 600) => { x.font = `${k} ${b}px ${YAZI}`; };
  const halka = (cx, R) => { const g = x.createLinearGradient(cx, 145 - R, cx, 145 + R); g.addColorStop(0, '#d8dde1'); g.addColorStop(.5, '#6d747a'); g.addColorStop(1, '#b7bdc2'); x.strokeStyle = g; x.lineWidth = 5; x.beginPath(); x.arc(cx, 145, R, 0, 7); x.stroke(); const h = x.createRadialGradient(cx, 145, 10, cx, 145, R); h.addColorStop(0, '#15191d'); h.addColorStop(1, '#07080a'); x.fillStyle = h; x.beginPath(); x.arc(cx, 145, R - 3, 0, 7); x.fill(); };
  halka(118, 104); halka(522, 104); const rk = on ? '#eef2f5' : '#59626a', aci = q => 2.36 + 4.71 * q; // devir saati
  for (let i = 0; i <= 30; i++) { const q = aci(i / 30), b = i % 5 === 0, c = Math.cos(q), s = Math.sin(q); x.strokeStyle = i >= 25 ? '#ff4a36' : rk; x.lineWidth = b ? 4 : 2; x.beginPath(); x.moveTo(118 + c * 97, 145 + s * 97); x.lineTo(118 + c * (b ? 82 : 89), 145 + s * (b ? 82 : 89)); x.stroke(); if (b) { x.fillStyle = rk; f(25); x.fillText(i / 5, 118 + c * 64, 145 + s * 64); } }
  x.fillStyle = '#8b969f'; f(15, 500); x.fillText('dev/dk', 118, 200); x.fillText('x1000', 118, 217); { const q = aci(kis(a.rpm / 6000, 0, 1)); x.strokeStyle = '#ff5a2a'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(118 - Math.cos(q) * 16, 145 - Math.sin(q) * 16); x.lineTo(118 + Math.cos(q) * 80, 145 + Math.sin(q) * 80); x.stroke(); x.fillStyle = '#24292e'; x.beginPath(); x.arc(118, 145, 15, 0, 7); x.fill(); }
  // yakıt ve sıcaklık
  for (let i = 0; i <= 8; i++) { const q = 3.6 + 2.22 * i / 8, c = Math.cos(q), s = Math.sin(q); x.strokeStyle = i < 1 ? '#ff4a36' : rk; x.lineWidth = i % 4 === 0 ? 5 : 3; x.beginPath(); x.moveTo(522 + c * 95, 145 + s * 95); x.lineTo(522 + c * 80, 145 + s * 80); x.stroke(); } x.fillStyle = rk; f(20); x.fillText('E', 464, 124); x.fillText('F', 580, 124); { const q = 3.6 + 2.22 * (on ? .72 : 0); x.strokeStyle = '#ff5a2a'; x.lineWidth = 5; x.beginPath(); x.moveTo(522, 145); x.lineTo(522 + Math.cos(q) * 74, 145 + Math.sin(q) * 74); x.stroke(); x.fillStyle = '#24292e'; x.beginPath(); x.arc(522, 145, 13, 0, 7); x.fill(); }
  if (on) { x.fillStyle = '#ffb14a'; f(46, 700); x.fillText(a.otomatik ? (a.kod === 'D' ? 'D' + a.vites : a.kod) : a.vites === -1 ? 'R' : a.vites || 'N', 522, 200); x.fillStyle = '#fff'; f(128); x.fillText(Math.round(Math.abs(a.hiz)), 320, 132); x.fillStyle = '#95a1aa'; f(25, 500); x.fillText('km/h', 320, 204); }
  const ok = (X, s, y) => { x.fillStyle = y ? '#2fe56b' : '#0f2417'; x.beginPath(); x.moveTo(X + s * 27, 34); x.lineTo(X, 14); x.lineTo(X, 26); x.lineTo(X - s * 19, 26); x.lineTo(X - s * 19, 42); x.lineTo(X, 42); x.lineTo(X, 54); x.fill(); }; ok(262, -1, a.lam && (a.sinyal < 0 || a.dortlu)); ok(378, 1, a.lam && (a.sinyal > 0 || a.dortlu));
  const uy = (X, m, r, y) => { if (!y) return; x.strokeStyle = x.fillStyle = r; x.lineWidth = 3; x.beginPath(); x.arc(X, 243, 15, 0, 7); x.stroke(); f(19, 700); x.fillText(m, X, 244); }; uy(268, 'P', '#ff3b30', a.elfreni); if (a.far && on) { x.strokeStyle = '#36d96f'; x.lineWidth = 3.4; x.lineCap = 'round'; x.beginPath(); x.moveTo(216, 229); x.bezierCurveTo(238, 230, 238, 256, 216, 257); x.bezierCurveTo(210, 248, 210, 238, 216, 229); for (const y of [231, 239, 247, 255]) { x.moveTo(204, y); x.lineTo(189, y + 5); } x.stroke(); x.lineCap = 'butt'; } uy(320, '!', '#ff3b30', on && !a.motor); if (!a.kemer) { x.fillStyle = '#ff3b30'; f(21, 700); x.fillText('KEMER', 382, 244); }
}
