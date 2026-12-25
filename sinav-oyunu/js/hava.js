// Hava ve saat (sayılar kosul.js'ten). Işıklar three.js ışığı olarak eklenmez (her biri bütün malzemeleri yeniden derletirdi); standart malzemelerin hepsi
// aşağıdaki ortak değerleri okur, açık ve kuru gündüzde bu bölüm hiç çalışmaz:
//   sokak lambaları  tepeden bakan tek ışık haritası (2 m'de bir: yere düşen ışık, geldiği yön, lambanın kotu)
//   farlarımız       kesme çizgisi olan tek ışık; öndeki üç araç gölge yapar      arka lambalar: fren ve geri vites aydınlığı
//   ıslak yol        en yakın ışıkların asfaltta uzayan yansıması (yalnız HAVA_ISLAK tanımlı malzemede)
//   kar              yukarı bakan yüzeyleri örter; yolda ve zeminde yer yer (HAVA_KAR: 1 asfalt, 2 zemin, 3 çizgi; HAVA_KARSIZ: hiç)
//   sis              ufka yakın güneşin tarafında sıcak, karşısında soğuk; gece far hüzmesi sisin içinde görünür
import * as THREE from '../vendor/three.module.min.js';
const V3 = THREE.Vector3, V4 = THREE.Vector4, kis = (v, a, b) => v < a ? a : v > b ? b : v, yum = (v, a, b) => { v = kis((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export const LAMBA = [1, .77, .5], FAR = [1, .93, .8];
export const ENCOK = 12;                  // ıslak yolda yansıyan ışık sayısının üst sınırı
// 0: lambalar yanıyor, ıslaklık, güneş gölgesi var, yağmurun gücü (1 olağan yağmur)   1: ışık haritasının yeri   2: far yeri, gücü   3: ileri yön, gün ışığı   4: sağ yön, zaman   5: arka lamba yeri, var mı   6: arka rengi, sokak lambası gücü
// 7-12: öndeki üç araç (x, z, cos, sin | yarı boy, yarı en, üst kot, var)   13: yerdeki kar, buz, karanlık, şimşek   14: kabine tepeden düşen ışık, rüzgâr   15: güneş tarafındaki sisin renk farkı, var mı   16: güneşin yatay yönü (x, z), -, sisteki far hüzmesi
export const HN = 17;
export const HV = Array.from({ length: HN }, () => new V4()), HI = Array.from({ length: 2 * ENCOK }, () => new V4()); HV[0].z = 1; HV[3].w = 1; HV[14].set(.3218, .3506, .4255, .25);
const LT = new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType); LT.minFilter = LT.magFilter = THREE.LinearFilter; LT.needsUpdate = true;
const U = { havaV: { value: HV }, havaI: { value: HI }, havaT: { value: [LT] } };      // diziler kopyalansa da içindekiler aynı nesnedir
for (const ad of ['standard', 'physical']) Object.assign(THREE.ShaderLib[ad].uniforms, U);
// hızlı gürültü (0-1) ve sisin içinde görünen far hüzmesi (ekran renginde)
export const GUR = `float havaR(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float havaG(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(havaR(i), havaR(i + vec2(1., 0.)), f.x), mix(havaR(i + vec2(0., 1.)), havaR(i + 1.), f.x), f.y); }`;
export const HUZME = `vec3 havaHuzme(vec3 d) { float x = dot(d, havaV[3].xyz); if (x < .05 || havaV[16].w <= 0.) return vec3(0.); float u = dot(d, havaV[4].xyz) / x, v = dot(d, cross(havaV[4].xyz, havaV[3].xyz)) / x + .03; return vec3(1., .94, .82) * havaV[16].w * exp(-u * u * 2.6 - v * v * (v > 0. ? 26. : 5.)); }`;
const LY = 9.55, LX = 1.84;              // lambanın direğe göre yeri
const PARS = `
#define HAVA_VAR
#ifndef HAVA_KAR
#define HAVA_KAR 0
#endif
uniform vec4 havaV[${HN}]; uniform sampler2D havaT[1];
float havaKutu(vec3 a, vec3 p, vec4 K, vec4 B) {      // a'dan p'ye giden ışık araçtan geçiyor mu
  if (B.w < .5) return 1.; vec2 u = a.xz - K.xy, v = p.xz - K.xy; u = vec2(dot(u, vec2(K.z, -K.w)), dot(u, vec2(K.w, K.z))); v = vec2(dot(v, vec2(K.z, -K.w)), dot(v, vec2(K.w, K.z)));
  vec2 e = v - u; e += (step(vec2(0.), e) * 2. - 1.) * 1e-4; vec2 t1 = (-B.xy - u) / e, t2 = (B.xy - u) / e, mn = min(t1, t2), mx = max(t1, t2); float tn = max(mn.x, mn.y), tf = min(min(mx.x, mx.y), 1.); if (tn >= tf || tn < 0.) return 1.;
  return 1. - smoothstep(.25, .95, (tf - tn) * length(e)) * (1. - smoothstep(B.z - .15, B.z + .1, mix(a.y, p.y, tn)));
}
float havaFar(vec3 d, float art) {        // kısa far: kesme çizgisi solda düz, sağda yukarı; art: çizginin üstüne kaçan ışık
  float x = dot(d, havaV[3].xyz); if (x < .1) return 0.; float u = dot(d, havaV[4].xyz) / x, v = dot(d, cross(havaV[4].xyz, havaV[3].xyz)) / x, y = clamp(u * .26, 0., .03) - .0105 - v, z = max(y, 0.);
  return havaV[2].w * (smoothstep(-.005, .008, y) * (.8 * exp(-z * 34.) + .1 * exp(-z * 7.5)) + art) * (.62 * exp(-(u - .03) * (u - .03) * 22.) + .38 * exp(-u * u * 3.)) * (1. + x * .05) / dot(d, d);
}
#ifdef HAVA_ISLAK
uniform vec4 havaI[${2 * ENCOK}];
#endif
#if HAVA_KAR == 1
#define HAVA_KARR vec3(.60, .625, .655)
#else
#define HAVA_KARR vec3(.80, .83, .87)
#endif
${GUR}
${HUZME}
`;
const ORTA = `
#ifdef RE_Direct
if (havaV[0].x > .5) {
  vec3 hp = cameraPosition - vViewPosition * mat3(viewMatrix); vec4 hl = texture2D(havaT[0], (hp.xz - havaV[1].xy) * havaV[1].zw);
  if (hl.r > .001) {
    float hy = hl.a / hl.r + 24. - hp.y; vec2 hx = hl.gb / hl.r * ${LY}; float hq = dot(hx, hx), hE = havaV[6].w * hl.r * pow((hq + 91.2) / 91.2, .5) * min(2.5, (hq + 91.2) / (hq + hy * hy + 1.)) * smoothstep(-.8, 2.2, hy);
    #ifdef GOLGE_KABIN
    hE *= .035;
    #endif
    directLight.color = vec3(${LAMBA}) * hE; directLight.direction = normalize(normalize((viewMatrix * vec4(hx.x, hy, hx.y, 0.)).xyz) + geometryNormal * .16);
    #ifdef HAVA_ISLAK
    vec3 hs = reflectedLight.directSpecular;
    #endif
    RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
    #ifdef HAVA_ISLAK
    if (max(havaV[0].y, havaV[13].y) > .5) reflectedLight.directSpecular = hs;      // ıslak yolda lambalar aşağıda tek tek yansır
    #endif
  }
  #ifndef GOLGE_KABIN
  if (havaV[2].w > 0.) {
    float hq2; vec3 hd = hp - havaV[2].xyz;
    #ifdef HAVA_LEVHA
    float hE = havaFar(hd, .11) * HAVA_LEVHA;
    #else
    float hE = havaFar(hd, .0035);
    #endif
    if (hE > .003) {
      hE *= havaKutu(havaV[2].xyz, hp, havaV[7], havaV[8]) * havaKutu(havaV[2].xyz, hp, havaV[9], havaV[10]) * havaKutu(havaV[2].xyz, hp, havaV[11], havaV[12]);
      directLight.direction = normalize((viewMatrix * vec4(-hd, 0.)).xyz); hq2 = hE * saturate(dot(geometryNormal, directLight.direction)); directLight.color = vec3(${FAR}) * hE / pow(1. + .2 * hq2 * hq2 * hq2, .3333);
      RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
    }
  }
  if (havaV[5].w > 0.) {
    vec3 hd = hp - havaV[5].xyz; float hq = dot(hd, hd); if (hq < 500.) { float hE = smoothstep(-.05, .6, -dot(hd, havaV[3].xyz) / sqrt(hq + .01)) / (hq + .6);
      directLight.direction = normalize((viewMatrix * vec4(-hd, 0.)).xyz); directLight.color = havaV[6].rgb * hE / (1. + hE * 2.); RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }
  }
  #endif
  directLight.color = vec3(0.);
}
#ifdef HAVA_ISLAK
if (max(havaV[0].y, havaV[13].y) > .5) {
  vec3 hp = cameraPosition - vViewPosition * mat3(viewMatrix), hV = normalize(cameraPosition - hp), hN = normalize(geometryNormal * mat3(viewMatrix)), hc = vec3(0.); float hr = max(.004, pow2(material.roughness * material.roughness));
  for (int i = 0; i < HAVA_ISLAK; i++) {
    vec4 A = havaI[2 * i]; if (A.w <= 0.) continue; vec3 L = A.xyz - hp; float d2 = dot(L, L); L *= inversesqrt(d2); vec3 h = normalize(L + hV); float nh = saturate(dot(hN, h)), vh = saturate(dot(hV, h)), q = nh * nh * (hr - 1.) + 1.;
    hc += havaI[2 * i + 1].rgb * (A.w * hr / (3.1416 * q * q) * (.02 + .98 * pow(1. - vh, 5.)) * .25 / max(vh * vh, .03) * saturate(dot(hN, L) * 6.) / (d2 + 1.));
  }
  reflectedLight.directSpecular += hc * (1.15 / (1.15 + max(hc.r, max(hc.g, hc.b))));
}
#endif
#endif
`;
THREE.ShaderChunk.lights_fragment_end += `
#ifdef GOLGE_KABIN
if (havaV[13].z > 0.) {      // gece kabin: sokak lambasının sarısı içeride soluklaşır
  reflectedLight.indirectDiffuse = mix(vec3(dot(reflectedLight.indirectDiffuse, vec3(.3, .55, .15))) * vec3(.93, .98, 1.08), reflectedLight.indirectDiffuse, mix(1., .38, havaV[13].z));
  reflectedLight.indirectSpecular = mix(vec3(dot(reflectedLight.indirectSpecular, vec3(.3, .55, .15))) * vec3(.95, .98, 1.06), reflectedLight.indirectSpecular, mix(1., .55, havaV[13].z));
}
#endif
`;
THREE.ShaderChunk.lights_pars_begin += PARS;      // golge.js bu dosyadan sonra yüklenir ve kendi bölümünü ekler
// kar ve kırağı: yüzeyin rengi, pürüzü ve kabartısı ışıktan önce değişir
THREE.ShaderChunk.lights_physical_fragment = `
#if !defined(GOLGE_KABIN) && !defined(HAVA_KARSIZ)
if (havaV[13].x + havaV[13].y > 0.) {
  vec3 hp = cameraPosition - vViewPosition * mat3(viewMatrix); float hy = dot(nonPerturbedNormal, viewMatrix[1].xyz), hg = havaG(hp.xz * .47) * .55 + havaG(hp.xz * 2.1 + 9.) * .3 + havaG(hp.xz * 9. + 40.) * .15, hk;
  #if HAVA_KAR == 1
  hk = smoothstep(.93 - havaV[13].x * .5, 1.09 - havaV[13].x * .5, hg + .06) * .93;
  #elif HAVA_KAR == 2
  hk = max(smoothstep(.93 - havaV[13].x * .98, 1.09 - havaV[13].x * .98, hg), havaV[13].y * (.2 + .34 * havaG(hp.xz * 23.)));
  #elif HAVA_KAR == 3
  hk = smoothstep(.96 - havaV[13].x * .5, 1.16 - havaV[13].x * .5, hg) * .8; diffuseColor.a *= 1. - hk;
  #elif HAVA_KAR == 4
  { float hs = havaG(hp.xz * 1.7 + hp.yy * .9), hl = havaG(hp.zy * vec2(4.3, 5.9) + hp.xx * 1.7); hk = max(smoothstep(.54, .80, hy * .36 + hs * .5 + hl * .34) * smoothstep(.25, .7, havaV[13].x) * .94, (.10 + .34 * smoothstep(-.1, .9, hy)) * (.55 + .8 * hl) * havaV[13].y); hg = .2 + min(.8, 3.4 * dot(diffuseColor.rgb, vec3(.33))); }
  #else
  hk = max(smoothstep(.5, .8, hy + (hg - .5) * .34) * smoothstep(.25, .7, havaV[13].x), smoothstep(.6, .9, hy) * havaV[13].y * .42);
  #endif
  diffuseColor.rgb = mix(diffuseColor.rgb, HAVA_KARR * (HAVA_KAR == 4 ? .66 + .42 * hg : .93 + .14 * hg), hk); roughnessFactor = mix(roughnessFactor, .82, hk); metalnessFactor *= 1. - hk; normal = normalize(mix(normal, nonPerturbedNormal, hk * .7));
}
#endif
` + THREE.ShaderChunk.lights_physical_fragment;
// sis: başlangıcı eksi verilen sis üsteldir (eksi değer: metredeki yoğunluk). Kütüphane sisi ekran renginde karıştırır
THREE.ShaderChunk.fog_fragment = `
#ifdef USE_FOG
  float fogFactor = fogNear < 0. ? 1. - exp(vFogDepth * fogNear) : smoothstep(fogNear, fogFar, vFogDepth); vec3 fogR = fogColor;
  #ifdef HAVA_VAR
  if (havaV[15].w + havaV[16].w > 0.) { vec3 hd = -normalize(vViewPosition) * mat3(viewMatrix); vec2 hy = hd.xz / max(length(hd.xz), 1e-4); fogR *= 1. + havaV[15].rgb * dot(hy, havaV[16].xy); fogR += havaHuzme(hd); }
  #endif
  #ifdef HAVA_VAR
  if (havaV[16].z > 0.) { vec3 fk = mix(sqrt(max(gl_FragColor.rgb, 0.)), sqrt(fogR), fogFactor); gl_FragColor.rgb = fk * fk; } else
  #endif
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogR, fogFactor);
#endif
`;
{ const YER = '#if defined( RE_IndirectDiffuse )', c = THREE.ShaderChunk.lights_fragment_begin, i = c.indexOf(YER); THREE.ShaderChunk.lights_fragment_begin = c.slice(0, i) + ORTA + c.slice(i); }

/* ------------------------------------------------------------ sokak lambaları */
const lambalar = (W, H) => W.lamps.map(([x, y, r]) => [x + Math.cos(r) * LX, H.h(x, y) + .1 + LY - .02, -(y + Math.sin(r) * LX)]);
function isikHaritasi(W, L) {
  const R = W.route, A = 2; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < R.length; i += 2) { x0 = Math.min(x0, R[i]); x1 = Math.max(x1, R[i]); z0 = Math.min(z0, -R[i + 1]); z1 = Math.max(z1, -R[i + 1]); } x0 -= 150; z0 -= 150;
  const w = Math.ceil((x1 + 150 - x0) / A), h = Math.ceil((z1 + 150 - z0) / A), F = new Float32Array(4 * w * h), C = 44, S = C / LY;
  for (const [x, y, z] of L) { const i0 = Math.max(1, Math.floor((x - C - x0) / A)), i1 = Math.min(w - 2, Math.ceil((x + C - x0) / A)), j0 = Math.max(1, Math.floor((z - C - z0) / A)), j1 = Math.min(h - 2, Math.ceil((z + C - z0) / A));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = x - (x0 + (i + .5) * A), dz = z - (z0 + (j + .5) * A), q = dx * dx + dz * dz; if (q > C * C) continue; const d = q + 91.2, u = Math.sqrt(q) / LY, e = (91.2 / d) ** 1.5 * (u < 2 ? 1 + .22 * u : 1.44 * kis((S - u) / (S - 2), 0, 1)), k = 4 * (j * w + i); F[k] += e; F[k + 1] += e * dx / LY; F[k + 2] += e * dz / LY; F[k + 3] += e * (y - 24); } }
  const D = new Uint16Array(F.length), f = THREE.DataUtils.toHalfFloat; for (let i = 0; i < F.length; i++) if (F[i]) D[i] = f(F[i]);
  LT.dispose(); LT.image = { data: D, width: w, height: h }; LT.needsUpdate = true; HV[1].set(x0, z0, 1 / (w * A), 1 / (h * A));
}

/* ------------------------------------------------------------------ parıltılar */
// Işık kaynaklarının çevresindeki hale, kameraya dönen kareler: durağanlar (sokak lambaları) ve her kare yenilenenler (araçlar, trafik ışıkları)
const HALE = { vertexShader: `attribute vec3 yer; attribute vec4 renk; uniform float py, sis, guc, buy; varying vec3 vR; varying vec2 vU; varying float vK; void main() { vec4 m = modelViewMatrix * vec4(yer, 1.); float z = max(-m.z, .3), p = renk.w * buy * py * projectionMatrix[1][1] / z, b = max(p, 1.6) / p; m.xy += position.xy * renk.w * buy * b; gl_Position = projectionMatrix * m; vU = position.xy; vR = renk.rgb * guc * min(1., p * p / 2.56) * exp(-z * sis); vK = clamp(z / 45., 0., 1.); }`,
  fragmentShader: `uniform float buy; varying vec3 vR; varying vec2 vU; varying float vK; void main() { float d = length(vU); if (d > 1.) discard; float g = pow(1. - d, 2.6) * .34 + smoothstep(mix(.2, .34, vK), mix(.08, .1, vK), d * buy); gl_FragColor = vec4(pow(vR * g, vec3(2.2)), 1.);
  #include <colorspace_fragment>
  }` };
export class Parilti {
  constructor(n, katman) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.p = new Float32Array(3 * n); this.r = new Float32Array(4 * n); this.kap = n; this.n = 0;
    for (const [ad, d, k] of [['yer', this.p, 3], ['renk', this.r, 4]]) { const b = new THREE.InstancedBufferAttribute(d, k); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(ad, b); } g.instanceCount = 0;
    const u = this.u = { py: { value: 200 }, sis: { value: .004 }, guc: { value: 1 }, buy: { value: 1 } }, m = this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...HALE, uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })), b = new THREE.Vector2(); m.frustumCulled = false; m.renderOrder = 6; m.layers.enable(katman); m.visible = false;
    m.onBeforeRender = r => { u.py.value = (r.getRenderTarget()?.height ?? r.getDrawingBufferSize(b).y) / 2; m.material.uniformsNeedUpdate = true; };
  }
  basla() { this.n = 0; }
  ek(x, y, z, r, g, b, boy) { if (this.n >= this.kap) return; const i = this.n++, p = this.p, c = this.r; p[3 * i] = x; p[3 * i + 1] = y; p[3 * i + 2] = z; c[4 * i] = r; c[4 * i + 1] = g; c[4 * i + 2] = b; c[4 * i + 3] = boy; }
  bitir() { const g = this.m.geometry; g.instanceCount = this.n; this.m.visible = this.n > 0; if (this.n) for (const a of [g.attributes.yer, g.attributes.renk]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } }
}

// Başka araçların farlarının yola düşürdüğü aydınlık: zemini izleyen, renk ekleyen tek ağ
const HB = 7, HK = 26;
class Havuz {
  constructor(katman) {
    const g = new THREE.BufferGeometry(), n = HB * 3, I = [], U = new Float32Array(3 * HK * n); this.P = new Float32Array(3 * HK * n); this.U = U; this.n = 0;
    for (let k = 0; k < HK; k++) for (let i = 0; i < HB - 1; i++) for (let j = 0; j < 2; j++) { const a = k * n + i * 3 + j; I.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } g.setIndex(I); for (const [ad, d] of [['position', this.P], ['bol', U]]) { const b = new THREE.BufferAttribute(d, 3); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(ad, b); }
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, vertexShader: 'attribute vec3 bol; varying vec3 vB; void main() { vB = bol; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 vB; void main() { float t = vB.x, e = smoothstep(0., .12, t) * pow(1. - t, 1.6) * exp(-vB.y * vB.y * 3.2) * (1. - vB.y * vB.y) * vB.z; gl_FragColor = vec4(pow(vec3(1., .93, .8) * e, vec3(2.2)), 1.);
      #include <colorspace_fragment>
      }` })); this.m.frustumCulled = false; this.m.renderOrder = 2; this.m.layers.enable(katman); this.m.visible = false;
  }
  // x, z: aracın burnu; c, s: yönü; e: parlaklık
  ek(H, x, z, c, s, e) { if (this.n >= HK) return; let k = 3 * HB * 3 * this.n++; const P = this.P, U = this.U; for (let i = 0; i < HB; i++) { const t = i / (HB - 1), d = .2 + 21 * t ** 1.5, w = 1.05 + d * .17; for (let j = -1; j < 2; j++) { const X = x + c * d + s * j * w, Z = z - s * d + c * j * w; P[k] = X; P[k + 1] = H.h(X, -Z) + .03; P[k + 2] = Z; U[k] = t ** .8; U[k + 1] = j; U[k + 2] = e; k += 3; } } }
  bitir() { const g = this.m.geometry; this.m.visible = this.n > 0; g.setDrawRange(0, this.n * (HB - 1) * 12); if (this.n) for (const ad of ['position', 'bol']) { const a = g.attributes[ad]; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * HB * 9); a.needsUpdate = true; } }
}

// Yağış: kameranın çevresindeki kutuda düşen damla çizgileri, kar taneleri, dolu ve rüzgârın sürüklediği yapraklar; yerde sıçrayan damla ve seken dolu.
// Kullanılmayan tür hiç kurulmaz. ruz: yağışın dünyadaki hızı (m/sn), gun: göğün aydınlığı
const KUTU = [17, 9, 17], ruzgarHizi = r => r <= .4 ? 2.415 * r : .966 + (r - .4) * 9;
const ISIK_AL = `uniform vec4 havaV[${HN}]; uniform sampler2D havaT[1]; uniform vec4 arac; uniform vec3 gun;
vec3 aydinlik(vec3 p) { vec3 k = gun * vec3(.86, .9, .94); if (havaV[0].x < .5) return k; vec4 l = texture2D(havaT[0], (p.xz - havaV[1].xy) * havaV[1].zw); k += vec3(${LAMBA}) * l.r * havaV[6].w * .62; vec3 d = p - havaV[2].xyz; float x = dot(d, havaV[3].xyz); if (havaV[2].w > 0. && x > .5) { float u = dot(d, havaV[4].xyz) / x, v = dot(d, cross(havaV[4].xyz, havaV[3].xyz)) / x; k += vec3(${FAR}) * min(1.1, 22. / (4. + dot(d, d) * .12)) * exp(-u * u * 5.) * (1. - smoothstep(-.03, .03, v)); } return k; }
bool icerde(vec3 p) { vec2 d = p.xz - arac.xy, q = vec2(dot(d, vec2(arac.z, -arac.w)), dot(d, vec2(arac.w, arac.z))); return abs(q.x) < 2.1 && abs(q.y) < .95; }`;
const kareG = (n, y0 = 0) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, y0, 0, 1, y0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; return g; };
const rastG = (n, y0) => { const g = kareG(n, y0), R = new Float32Array(4 * n); for (let i = 0; i < R.length; i++) R[i] = Math.random(); g.setAttribute('rast', new THREE.InstancedBufferAttribute(R, 4)); return g; };
class Yagis {
  constructor(sahne, n, s) {             // n: yağmur damlası, s: sıçrama sayısı (olağan yağmurda)
    this.sahne = sahne; this.nb = n; this.sb = s; this.b2 = new THREE.Vector2(); this.u = { t: { value: 0 }, hiz: { value: new V3() }, arac: { value: new V4(1e6, 0, 1, 0) }, px: { value: .002 }, havaV: { value: HV }, havaT: { value: [LT] }, gun: { value: new V3(1, 1, 1) } }; this.L = {}; this.artan = 0; this.acik = false;
  }
  #ag(ad, g, sira, uni, vs, fs) {
    const u = { ...this.u, ...uni }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, uniforms: u, vertexShader: vs, fragmentShader: fs })); m.frustumCulled = false; m.renderOrder = sira; m.visible = false;
    m.onBeforeRender = (r, _, k) => { this.u.px.value = .55 / (r.getDrawingBufferSize(this.b2).y * k.projectionMatrix.elements[5] * .5); m.material.uniformsNeedUpdate = true; }; this.sahne.add(m); return this.L[ad] = { m, u: uni, n: g.instanceCount };
  }
  #damla() {
    return this.L.damla ??= this.#ag('damla', rastG(Math.round(this.nb * 1.62)), 8, { ruz: { value: new V3() }, kal: { value: 1 } }, `attribute vec4 rast; uniform float t, px, kal; uniform vec3 hiz, ruz; ${ISIK_AL} varying vec3 vK; varying vec2 vU; varying float vS; void main() {
      vec3 B = vec3(${KUTU.map(q => q.toFixed(1))}), v = vec3(ruz.x, ruz.y * (.85 + .3 * rast.w), ruz.z), p = mod(rast.xyz * B + v * t - cameraPosition + B * .5, B) - B * .5; float z = length(p); vec3 c = cameraPosition + p, a = (v - hiz) * .021, y = normalize(cross(a, p)); float r = (.002 + .003 * rast.w * rast.w) * kal, w = max(r, z * px); vec3 q = c + a * position.y + y * position.x * w; if (icerde(c)) q = vec3(0.);
      vU = position.xy; vS = r / w * smoothstep(.35, 1.4, z) * (1. - smoothstep(.62, 1., max(abs(p.x) / B.x, abs(p.z) / B.z) * 2.)); vK = aydinlik(c) * vS; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`,
      `varying vec3 vK; varying vec2 vU; varying float vS; uniform vec3 gun; uniform vec4 havaV[${HN}]; void main() { float e = (1. - vU.x * vU.x) * smoothstep(0., .25, vU.y) * smoothstep(1., .6, vU.y); gl_FragColor = vec4(havaV[0].x > .5 ? vK * 1.1 : vec3(.80, .85, .89) * gun, e * (havaV[0].x > .5 ? min(1., .55 + dot(vK, vec3(.4))) * step(.004, vK.g) * .66 : vS * .63));\n#include <colorspace_fragment>\n}`);
  }
  // sıçrayan damla ya da seken dolu: yer = [x, y, z, düştüğü an]
  #yer(ad, n, sure, dolu) {
    if (this.L[ad]) return this.L[ad]; const g = kareG(n), S = new Float32Array(4 * n).fill(-1e3), sa = new THREE.InstancedBufferAttribute(S, 4); sa.setUsage(THREE.DynamicDrawUsage); g.setAttribute('yer', sa);
    const q = this.#ag(ad, g, 4, {}, `attribute vec4 yer; uniform float t, px; ${ISIK_AL} varying vec2 vU; varying float vA; varying vec3 vK; void main() { float a = (t - yer.w) / ${sure.toFixed(2)}, h = fract(yer.x * 7.3); vA = a; vU = position.xy; vec3 p = yer.xyz; ${dolu ? 'float f = fract(yer.z * 5.9) * 6.283; p += vec3(cos(f), 0., sin(f)) * (a * (.08 + .3 * h)); p.y += (.04 + .2 * h * h) * 4. * a * (1. - a); vec4 m = viewMatrix * vec4(p, 1.); m.xy += (position.xy * 2. - vec2(0., 1.)) * .5 * max(.0045, -m.z * px * 1.5);' : 'vec4 m = viewMatrix * vec4(p, 1.); float b = mix(.010, .030, sqrt(clamp(a, 0., 1.))) * (.7 + .6 * h); m.xy += position.xy * vec2(b, b * 1.15);'} vK = aydinlik(p); if (a > 1. || a < 0.) m = vec4(0., 0., 9., 1.); gl_Position = projectionMatrix * m; }`,
      dolu ? 'varying vec2 vU; varying float vA; varying vec3 vK; void main() { float d = length(vec2(vU.x, vU.y * 2. - 1.)); gl_FragColor = vec4(vK * (1.02 - .3 * d), smoothstep(1., .55, d) * smoothstep(1., .8, vA) * .9);\n#include <colorspace_fragment>\n}'
        : `varying vec2 vU; varying float vA; varying vec3 vK; uniform vec3 gun; uniform vec4 havaV[${HN}]; void main() { float y = vU.y, x = abs(vU.x), h = 1. - (vA - .35) * (vA - .35) * 1.7, k = smoothstep(.2, 0., abs(x - .25 - y * .55)) * step(y, h) + smoothstep(.16, 0., y) * smoothstep(1., .6, x) * .8; gl_FragColor = vec4(havaV[0].x > .5 ? vK * .8 : vec3(.82, .86, .9) * gun, k * (1. - vA) * (havaV[0].x > .5 ? min(.6, vK.g) : .5));\n#include <colorspace_fragment>\n}`);
    return Object.assign(q, { S, sa, i: 0, sure });
  }
  // kar taneleri ve havadaki dolu: yakın ve uzak iki kutuda, araca göre hızı yönünde uzayan yumuşak benekler
  #tane(ad, n, dolu) {
    return this.L[ad] ??= this.#ag(ad, rastG(n, -1), 8, { ruz: { value: new V3() }, kal: { value: 1 } }, `attribute vec4 rast; uniform float t, px, kal; uniform vec3 hiz, ruz; ${ISIK_AL} varying vec3 vK; varying vec2 vU; varying float vS, vL; void main() {
      float f = fract(rast.w * 37.7), yk = step(rast.w, ${dolu ? '1.1' : '.6'}); vec3 B = mix(vec3(46., 17., 46.), vec3(15., 8., 15.), yk), v = vec3(ruz.x, ruz.y * (${dolu ? '.8 + .35' : '.62 + .75'} * f), ruz.z), p = mod(rast.xyz * B + v * t - cameraPosition + B * .5, B) - B * .5; ${dolu ? '' : 'p.xz += vec2(sin(t * (1.1 + f) + rast.x * 40.), cos(t * (.9 + f) + rast.y * 40.)) * .17;'}
      vec3 c = cameraPosition + p; float r = ${dolu ? 'mix(.0035, .0065, f)' : 'mix(.0038, .0105, f * f)'} * kal, z = length(p), w = max(r, z * px * 1.15); vec4 m = viewMatrix * vec4(c, 1.); vec2 a = (viewMatrix * vec4((v - hiz) * ${dolu ? '.007' : '.010'}, 0.)).xy; float l = length(a); vec2 y = l > 1e-5 ? a / l : vec2(0., 1.); vL = l / w;
      vS = min(1., r / w * 1.35) / (1. + vL * .5) * smoothstep(.3, 1.2, z) * (1. - smoothstep(.72, 1., max(abs(p.x) / B.x, abs(p.z) / B.z) * 2.)); if (icerde(c)) vS = 0.; vK = aydinlik(c); vU = vec2(position.x, position.y * (1. + vL)); m.xy += y * position.y * (w + l) + vec2(-y.y, y.x) * position.x * w; gl_Position = vS < .004 ? vec4(0., 0., 9., 1.) : projectionMatrix * m; }`,
      'varying vec3 vK; varying vec2 vU; varying float vS, vL; void main() { float d = length(vec2(vU.x, max(abs(vU.y) - vL, 0.))), a = smoothstep(1., .3, d) * vS; if (a < .004) discard; gl_FragColor = vec4(min(vK * 1.06, vec3(1.)), a * .94);\n#include <colorspace_fragment>\n}');
  }
  #yaprak() {
    return this.L.yaprak ??= this.#ag('yaprak', rastG(130, -1), 8, { ruz: { value: new V3() }, yer: { value: 0 } }, `attribute vec4 rast; uniform float t, yer; uniform vec3 ruz; ${ISIK_AL} varying vec3 vK; varying vec2 vU; void main() {
      float f = fract(rast.w * 53.), g = .5 + .5 * sin(t * .55 + rast.x * 9.); vec3 B = vec3(38., 6., 38.), v = vec3(ruz.x, -.3, ruz.z) * (.5 + .5 * f), o = vec3(cameraPosition.x, yer + 3., cameraPosition.z), p = mod(rast.xyz * B + v * t - o + B * .5, B) - B * .5; p.y = (p.y + 3.) * (.35 + .65 * f) - 2.98 + abs(sin(t * (1.2 + f) + rast.z * 20.)) * .5 * g; p.xz += vec2(sin(t * 1.7 + rast.y * 30.), cos(t * 1.4 + rast.x * 30.)) * .5;
      float a = t * (3. + 5. * f) + rast.x * 6.28, b = t * (2. + 3. * f) + rast.y * 6.28; vec3 e = vec3(cos(a), sin(a) * sin(b), sin(a) * cos(b)), h = normalize(cross(e, vec3(sin(b), cos(b), .4))), c = o + p; float r = mix(.018, .042, rast.z), z = length(c - cameraPosition);
      vU = position.xy; vK = aydinlik(c) * mix(mix(vec3(.33, .15, .04), vec3(.62, .36, .07), rast.y), vec3(.20, .22, .06), step(.8, rast.x)) * (.55 + .45 * abs(h.y)); vec3 q = c + (e * position.x + h * position.y * .62) * r; if (icerde(c) || z < .7 || max(abs(p.x), abs(p.z)) > 18.) q = vec3(0.); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`,
      'varying vec3 vK; varying vec2 vU; void main() { float e = (1. - vU.x * vU.x) * (.75 - .25 * vU.x); if (abs(vU.y) > e) discard; gl_FragColor = vec4(vK * (1. - .35 * smoothstep(.12, .0, abs(vU.y))), 1.);\n#include <colorspace_fragment>\n}');
  }
  // k: Kosul
  ayarla(k) {
    const h = ruzgarHizi(k.ruz), wx = .932 * h, wz = .362 * h, say = (q, o) => { q.m.geometry.instanceCount = Math.round(q.n * Math.min(1, o)); q.m.visible = o > 0; }; for (const ad in this.L) this.L[ad].m.visible = false; this.k = k; this.acik = k.yag + k.kar + k.dolu + k.yap > 0; const g = k.isikO; this.u.gun.value.set(...g);
    if (k.yag) { const q = this.#damla(); say(q, k.yag); q.u.ruz.value.set(wx, -(k.yag < .45 && !k.dolu ? 5.2 : 8.2), wz); q.u.kal.value = k.dolu ? 1 : .55 + .726 * k.yag; if (this.sb) this.#yer('sic', Math.round(this.sb * 1.62), .2).m.visible = true; }
    if (k.kar) { const q = this.#tane('kar', Math.round(this.nb * 1.5)); say(q, .35 + .65 * k.kar); q.u.ruz.value.set(wx * 1.1, -1.35 - .4 * k.ruz, wz * 1.1); q.u.kal.value = 1; }
    if (k.dolu) { const q = this.#tane('dolu', Math.round(this.nb * .4), true); say(q, k.dolu); q.u.ruz.value.set(wx * .8, -14, wz * .8); this.#yer('sek', Math.max(90, this.sb), .42, true).m.visible = true; }
    if (k.yap) { const q = this.#yaprak(); say(q, k.yap); q.u.ruz.value.set(wx, 0, wz); }
  }
  guncelle(dt, H, a, kam, ix, iz) {
    if (!this.acik) return; this.u.t.value = (this.u.t.value + dt) % 4096; const t = this.u.t.value, c = Math.cos(a.th), s = Math.sin(a.th); this.u.hiz.value.set(a.vx * c * .8, 0, -a.vx * s * .8); this.u.arac.value.set(a.x, -a.y, c, s); if (this.L.yaprak) this.L.yaprak.u.yer.value = H.h(kam.position.x, -kam.position.z);
    for (const [ad, guc] of [['sic', this.k.yag / .62], ['sek', this.k.dolu]]) {
      const q = this.L[ad]; if (!q || !guc) continue; const N = q.S.length / 4; q.ar = Math.min(N, (q.ar || 0) + dt * Math.min(N, (ad === 'sic' ? this.sb : N) * guc) / q.sure); let n = q.ar | 0; q.ar -= n; if (!n) continue;
      while (n--) { const i = q.i = (q.i + 1) % N, d = 1.5 + 15 * Math.random() ** 1.4, f = (Math.random() - .5) * 2.1, x = kam.position.x + ix * d * Math.cos(f) - iz * d * Math.sin(f), z = kam.position.z + iz * d * Math.cos(f) + ix * d * Math.sin(f), e = (x - a.x) * c - (z + a.y) * s, y = (x - a.x) * s + (z + a.y) * c; q.S[4 * i] = x; q.S[4 * i + 1] = Math.abs(e) < 2.1 && Math.abs(y) < .95 ? -1e3 : H.zemin(x, -z) + .004; q.S[4 * i + 2] = z; q.S[4 * i + 3] = t - Math.random() * dt; } q.sa.needsUpdate = true;
    }
  }
}

// Şimşek: arka arkaya birkaç vuruş; dal dal inen parlak çizgi kısa süre görünür, gök ve sokak aydınlanır. Gök gürültüsü uzaklığı kadar sonra duyulur
class Simsek {
  constructor(sahne) {
    this.t = 3 + Math.random() * 5; this.a = 0; this.guc = 1; this.V = []; this.gurle = []; const g = this.g = new THREE.BufferGeometry(), N = this.N = 420; this.P = new THREE.BufferAttribute(new Float32Array(3 * 4 * N), 3); this.P.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.P); const U = new Float32Array(4 * N), I = []; for (let i = 0; i < N; i++) { U.set([-1, 1, 1, -1], 4 * i); const k = 4 * i; I.push(k, k + 1, k + 2, k, k + 2, k + 3); } g.setAttribute('kenar', new THREE.BufferAttribute(U, 1)); g.setIndex(I);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, uniforms: { a: { value: 0 } }, vertexShader: 'attribute float kenar; varying float vK; void main() { vK = kenar; vec4 q = projectionMatrix * modelViewMatrix * vec4(position, 1.); q.z = q.w * .9998; gl_Position = q; }', fragmentShader: 'varying float vK; uniform float a; void main() { float k = 1. - abs(vK); gl_FragColor = vec4(vec3(.72, .8, 1.) * (pow(k, 5.) * 1.4 + k * k * .12) * a, 1.); }' })); this.m.frustumCulled = false; this.m.renderOrder = -4; this.m.visible = false; sahne.add(this.m);
  }
  #cak(kam, kx, kz, sakin) {
    const D = 500 + Math.random() ** 1.6 * 2600, f = (Math.random() - .5) * (Math.random() < .75 ? 1.5 : 6), c = Math.cos(f), s = Math.sin(f), dx = kx * c - kz * s, dz = kz * c + kx * s, R = Math.min(D, 1200), x = kam.x + dx * R, z = kam.z + dz * R, tx = -dz, tz = dx, P = this.P.array; let n = 0; this.yx = dx; this.yz = dz;
    const kol = (u, y, son, w, boy, der) => { let e = (Math.random() - .5) * .5; while (y > son && n < this.N) { const h = boy * (.5 + Math.random()), y1 = Math.max(son, y - h), u1 = u + h * (e + (Math.random() - .5) * 1.7), k = 12 * n++; const L = Math.hypot(u1 - u, y1 - y) || 1, nx = (y - y1) / L * w, ny = (u1 - u) / L * w; [[u - nx, y - ny], [u + nx, y + ny], [u1 + nx, y1 + ny], [u1 - nx, y1 - ny]].forEach(([a, b], i) => { P[k + 3 * i] = x + tx * a; P[k + 3 * i + 1] = b; P[k + 3 * i + 2] = z + tz * a; }); u = u1; y = y1; w *= .996; if (der < 2 && Math.random() < .07) kol(u, y, y - (60 + Math.random() * 190), w * .45, boy * .8, der + 1); } };
    kol((Math.random() - .5) * 80, kam.y + R * .62, kam.y - 25, R * .0042, R * .017, 0); this.g.setDrawRange(0, 6 * n); this.P.needsUpdate = true; this.V = [0]; if (!sakin) for (let i = 0, t = 0; i < 1 + Math.random() * 2.4; i++) this.V.push(t += .11 + Math.random() * .16); this.s = 0; this.guc = Math.min(1, 900 / D) * .75 + .25; this.cizgi = Math.random() < .8; this.gurle.push([D / 340, D]);
  }
  // sakin: hareketi azaltılmış cihazda tek ve yumuşak aydınlanma
  guncelle(dt, kam, kx, kz, sakin) {
    if ((this.t -= dt) < 0) { this.t = 5 + Math.random() * 15; this.#cak(kam, kx, kz, sakin); } this.a = 0; if (this.V.length) { this.s += dt; for (const v of this.V) if (this.s >= v) this.a = Math.max(this.a, Math.exp(-(this.s - v) * (sakin ? 4 : 11)) * (v ? .8 : 1)); if (this.s > this.V.at(-1) + 1.2) this.V.length = 0; }
    this.a *= this.guc * (sakin ? .35 : 1); this.m.visible = this.cizgi && this.a > .12 && !sakin; this.m.material.uniforms.a.value = this.a * 1.5;
  }
}

/* ------------------------------------------------------------------------ hava */
const ISIK = { k: [1, .13, .06], s: [1, .58, .08], y: [.08, 1, .5] };      // trafik ışığı renkleri
export class Hava {
  constructor(D, katman) {               // D: dünya
    this.D = D; this.L = lambalar(D.W, D.H); this.lamba = new Parilti(this.L.length, katman); this.isik = new Parilti(420, katman); this.havuz = new Havuz(katman); this.yag = new Yagis(D.s, D.K.damla, D.K.sicra); D.s.add(this.lamba.m, this.isik.m, this.havuz.m); this.v = new V3(); this.G = []; this.Y = []; this.yn = 0; this.kx = 0; this.kz = 1; this.k = new V3(); this.sim = 0;
    for (const [x, y, z] of this.L) this.lamba.ek(x, y, z, 1, .86, .62, 1.5); this.lamba.bitir(); this.lamba.m.visible = false;
  }
  // k: Kosul (kosul.js). tam: hava ya da saat yeni seçildi; değilse yalnız akan saatin değiştirdikleri. pm: ortam ışığının ölçüldüğü andan bu yana değişimi
  ayarla(k, tam = true, pm = 1) {
    this.ko = k; this.gece = k.lamba; this.yagmur = k.yag > 0; this.islak = Math.max(k.isl, k.buz) > .5; this.acik = k.far; if (this.gece && LT.image.width === 1) isikHaritasi(this.D.W, this.L);
    HV[0].set(k.lamba ? 1 : 0, k.isl, k.golge ? 1 : 0, k.yag / .62); HV[3].w = Math.min(1, k.parlak) * (1 - .5 * k.kap); HV[6].w = 1.25; HV[13].x = k.ort; HV[13].y = k.buz; HV[13].z = k.karanlik; if (!k.sim) this.sim = HV[13].w = 0; HV[14].set(...k.kabin.map(q => q / pm), k.ruz);
    const az = Math.hypot(k.yon[0], k.yon[2]) || 1, fk = (1 - k.kap) * (1 - k.sisK), f = k.uzS.map(q => (q ** .4545 - 1) * fk); HV[15].set(...f, Math.max(...f.map(Math.abs)) > .004 ? 1 : 0); HV[16].x = k.yon[0] / az; HV[16].y = k.yon[2] / az;
    this.lamba.m.visible = k.lamba; this.lamba.u.sis.value = this.isik.u.sis.value = k.sisK ? 2.1 / k.sis : .0035 + (1 - k.gor) * .0083; this.lamba.u.guc.value = .4 + .6 * k.karanlik; this.isik.u.guc.value = k.lamba ? .62 + .38 * k.karanlik : 1; this.lamba.u.buy.value = 1 + k.sisK * 3.2 + (k.kar ? .5 : 0); this.isik.u.buy.value = 1 + k.sisK * 1.1 + (k.kar ? .25 : 0);
    if (!tam) { this.yag.u.gun.value.set(...k.isikO); return; }
    HV[2].w = HV[5].w = HV[16].w = 0; for (const q of HI) q.set(0, 0, 0, 0); this.isik.m.visible = this.havuz.m.visible = false; this.yag.ayarla(k); if (k.sim) this.simsek ??= new Simsek(this.D.s); if (this.simsek) { this.simsek.m.visible = false; this.simsek.V.length = this.simsek.gurle.length = 0; this.simsek.t = 2 + Math.random() * 4; } this.sim = HV[13].w = 0;
  }
  // karenin başı. a: kendi aracımız, M: modeli, kam: kamera
  basla(a, M, kam) {
    const far = M.farU.value = a.far ? 1 : 0; this.a = a; { const q = kam.matrixWorld.elements, l = Math.hypot(q[8], q[10]) || 1; this.k.copy(kam.position); this.kx = -q[8] / l; this.kz = -q[10] / l; } HV[16].w = 0; if (!this.acik) return; const m = M.govde.matrixWorld, e = m.elements, v = this.v; this.isik.basla(); this.havuz.n = 0; this.G.length = 0; this.yn = 0; if (far) HV[16].w = (this.ko.sisK * .3 + (this.ko.kar ? .07 : 0) + (this.ko.yag > .7 ? .05 : 0)) * this.ko.karanlik; const fren = M.isikU.value.x, geri = M.isikU.value.w;
    HV[3].x = e[0]; HV[3].y = e[1]; HV[3].z = e[2]; HV[4].x = e[8]; HV[4].y = e[9]; HV[4].z = e[10]; this.ix = e[0]; this.iz = e[2];
    v.set(1.84, .7, 0).applyMatrix4(m); HV[2].set(v.x, v.y, v.z, this.gece && far ? 4600 : 0); this.fx = v.x; this.fz = v.z; v.set(-2.05, .85, 0).applyMatrix4(m); HV[5].set(v.x, v.y, v.z, this.gece && (far || fren || geri) ? 1 : 0); HV[6].x = far * .12 + fren * 2.2 + geri * 6; HV[6].y = far * .006 + fren * .12 + geri * 5.7; HV[6].z = far * .003 + fren * .06 + geri * 5.1;
    const nok = (x, y, z, on, r, g, b, w) => { v.set(x, y, z).applyMatrix4(m); this.#kaynak(v.x, v.y, v.z, on * e[0], on * e[2], r, g, b, w); }, si = M.isikU.value;
    for (const s of [-1, 1]) { if (far) { nok(1.64, .717, s * .727, 1, 1, .96, .88, .5); nok(-1.83, .89, s * .64, -1, .7, .05, .03, .26); } if (fren) nok(-1.83, .89, s * .64, -1, 1, .1, .05, .42); if (geri) nok(-1.86, .86, s * .5, -1, .95, .95, .9, .3); if (s < 0 ? si.y : si.z) { nok(-1.8, .92, s * .7, -1, 1, .55, .05, .34); nok(1.45, .76, s * .77, 1, 1, .55, .05, .3); } } if (fren) nok(-1.69, 1.328, 0, -1, 1, .08, .04, .24);
  }
  // yönü olan tek ışık: kameraya bakıyorsa parıldar. (ox, oz): baktığı yön, w: halenin yarıçapı
  #kaynak(x, y, z, ox, oz, r, g, b, w) { const dx = this.k.x - x, dz = this.k.z - z, d = Math.hypot(dx, dz) + .01, q = (dx * ox + dz * oz) / d; if (q < .02) return; const e = (this.gece ? 1 : .72) * yum(q, .02, .55) * (.7 + .3 * q); this.isik.ek(x, y, z, r * e, g * e, b * e, w * (this.gece ? 1 : .8)); }
  // ıslak yolda yansıyacak ışık adayı; w: ışık şiddeti
  #yansi(x, y, z, r, g, b, w) { const dx = x - this.k.x, dz = z - this.k.z, d2 = dx * dx + dz * dz; if (d2 > 19000 || dx * this.kx + dz * this.kz < -2) return; const q = this.Y[this.yn++] ??= []; q[0] = w / (d2 + 160); q[1] = x; q[2] = y; q[3] = z; q[4] = r; q[5] = g; q[6] = b; q[7] = w; }
  // başka araç: P: {on: [x, y, z], arka: [x, y, z], boy: [yarı boy, yarı en, üst, orta]}, canli: trafikte mi
  arac(P, x, y, z, th, eg, fren, sin, canli) {
    if (!this.acik) return; const c = Math.cos(th), s = Math.sin(th), dx = x - this.fx, dz = z - this.fz, f = dx * this.ix + dz * this.iz, l = Math.abs(dx * -this.iz + dz * this.ix); if (this.gece && f > -2 && f < 48 && l < 4 + f * .6) this.G.push([f + l * 1.6, x + c * P.boy[3], z - s * P.boy[3], c, s, P.boy, y]);
    if (!canli) return; const kx = x - this.k.x, kz = z - this.k.z, d2 = kx * kx + kz * kz; if (d2 > 62000) return;
    for (const q of [-1, 1]) { const u = (L, on, r, g, b, w) => this.#kaynak(x + c * L[0] + s * L[2] * q, y + L[1] + eg * L[0], z - s * L[0] + c * L[2] * q, on * c, -on * s, r, g, b, w); u(P.on, 1, 1.3, 1.23, 1.08, 1); u(P.arka, -1, fren ? 1 : .66, fren ? .1 : .045, fren ? .05 : .03, fren ? .42 : .27); if (sin === 2 || sin * q > 0) { u(P.arka, -1, 1, .55, .05, .36); u(P.on, 1, 1, .55, .05, .4); } }
    if (this.islak) { const o = (kx * c - kz * s) < 0; if (o) this.#yansi(x + c * P.on[0], y + P.on[1], z - s * P.on[0], 1, .94, .82, 260); else this.#yansi(x + c * P.arka[0], y + P.arka[1], z - s * P.arka[0], 1, .07, .03, fren ? 46 : 12); }
    if (this.gece && d2 < 9500) this.havuz.ek(this.D.H, x + c * P.on[0], z - s * P.on[0], c, s, .42 * (1 - yum(Math.sqrt(d2), 60, 97)));
  }
  bitir(dt) {
    if (this.yagmur) HV[4].w = (HV[4].w + dt) % 1024; this.yag.guncelle(dt, this.D.H, this.a, { position: this.k }, this.kx, this.kz); if (this.ko?.sim) { this.simsek.guncelle(dt, this.k, this.kx, this.kz, this.sakin); this.sim = HV[13].w = this.simsek.a; } if (!this.acik) return; const k = this.k, G = this.G.sort((a, b) => a[0] - b[0]); for (let i = 0; i < 3; i++) { const q = G[i], A = HV[7 + 2 * i], B = HV[8 + 2 * i]; if (q) { A.set(q[1], q[2], q[3], q[4]); B.set(q[5][0] - .1, q[5][1] - .06, q[6] + q[5][2] * .82, 1); } else B.w = 0; }
    for (const l of this.D.lamba) { const p = l.kafa[0].k.position; if ((p.x - k.x) ** 2 + (p.z - k.z) ** 2 > 40000) continue; const t = l.g.t; for (const h of l.kafa) for (const ad of l.son || '') { const q = h[ad]; if (q) { this.#kaynak(q.position.x - t[0] * .06, q.position.y, q.position.z + t[1] * .06, -t[0], t[1], ...ISIK[ad], .7); if (this.islak) this.#yansi(q.position.x, q.position.y, q.position.z, ...ISIK[ad], this.gece ? 34 : 9); } } }
    this.isik.bitir(); this.havuz.bitir(); if (!this.islak) return; const N = this.D.K.yansi, Y = this.Y; if (this.gece) for (const [x, y, z] of this.L) if (Math.abs(x - k.x) < 130 && Math.abs(z - k.z) < 130) this.#yansi(x, y, z, ...LAMBA, 62);
    // en güçlü N ışık; sıradakinin payı düşülür ki listeye girip çıkarken parlayıp sönmesin
    for (let i = this.yn; i < Y.length; i++) Y[i][0] = -1; Y.sort((a, b) => b[0] - a[0]); const es = Math.max(0, Y[N]?.[0] ?? 0); for (let i = 0; i < N; i++) { const q = Y[i]; if (!q || q[0] <= 0) { HI[2 * i].w = 0; continue; } HI[2 * i].set(q[1], q[2], q[3], q[7] * (1 - es / q[0])); HI[2 * i + 1].set(q[4], q[5], q[6], 0); }
  }
}
export { kis, yum, V3 };
