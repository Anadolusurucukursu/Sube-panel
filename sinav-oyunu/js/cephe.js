// Bina yüzleri: bütün cepheler tek dizi dokuda durur (renk + maske, ayrıca yüzey yönü), tek malzemeyle çizilir. Resimleri Blender'da gerçek kabartmadan
// çekilir (cevre/cephe_*.webp, araclar/blender/cephe.py). Pencereler gölgelendiricide gerçekten içeri gömülür (söve yüzleri ve güneş gölgesi dahil);
// camın arkasında yine Blender'da kurulmuş odalardan biri görünür, her pencerede başkadır.
// maske: 0 duvar (binanın rengiyle boyanır), .2-.36 taş, .42 doğrama ve metal, 1 cam
import * as THREE from '../vendor/three.module.min.js';
import { kayit } from './doku.js';
import { json, piksel, resim } from './cevre.js';
const TW = 32;                           // tablo genişliği: 0-23 pencere yerleri, 24-26 katman bilgisi
const hex = c => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; };

const PARS = `
uniform sampler2DArray cDizi; uniform sampler2D cTablo, cIc, cMak;
#ifdef YUZEY
uniform sampler2DArray cYon;
#endif
 varying vec2 vCu; varying vec4 vRenk; varying vec3 vCT, vCB, vBina;
float cCam, cYans, cGol; vec3 cNor, cIsik;
float cHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 cLamba(float a) { return a > .93 ? vec3(.62, .8, 1.) : mix(vec3(1., .62, .3), vec3(1., .84, .6), fract(a * 7.3)); }      // odanın ışığı: çoğu sarı, birkaçı mavimsi (televizyon)`;
const RENK = `
{
  int kat = int(vBina.z + .5); vec4 b1 = texelFetch(cTablo, ivec2(24, kat), 0) * 255., b2 = texelFetch(cTablo, ivec2(25, kat), 0); vec2 cN = b1.xy, gx = dFdx(vCu), gy = dFdy(vCu), q = vCu * cN, h = floor(q), f = q - h, ay = (abs(gx) + abs(gy)) * cN + 1e-5;
  float kt = b1.w * .025, tohum = floor(vRenk.a * 255. + .5); cNor = normalize(vNormal); cYans = b2.g; cGol = 1.; cCam = 0.; cIsik = vec3(0.); vec4 pen = b1.z > .5 ? texelFetch(cTablo, ivec2(int(mod(h.x, cN.x) + .5) + int(mod(h.y, cN.y) + .5) * int(cN.x + .5), kat), 0) : vec4(1., 1., 0., 0.);
  vec2 ke = min(f - pen.xy, pen.zw - f) / ay; bvec2 tam = greaterThan(pen.zw - pen.xy, vec2(.985)); if (tam.x) ke.x = 9.; if (tam.y) ke.y = 9.; float kap = b1.z > .5 ? clamp(min(ke.x, ke.y) + .5, 0., 1.) : 0.; vec4 r = kap < 1. ? textureGrad(cDizi, vec3(vCu, float(kat)), gx, gy) : vec4(0.); vec2 yu = vCu; float cam0 = smoothstep(.55, .9, r.a), boya0 = max(1. - smoothstep(.1, .2, r.a), step(.6, b2.g) * cam0), ny = 0.; vec3 k0 = r.rgb * mix(vec3(1.), vRenk.rgb, boya0);
  float hz = vBina.y; vec2 du = vec2(q.x * vBina.x + tohum * 3.7, hz); float kir = (texture2D(cMak, du * vec2(.043, .037)).r - .5) * .3 + (texture2D(cMak, du * vec2(.31, .013)).g - .5) * .24, taban = mix(.8, 1., smoothstep(-.5, 3.4, hz));
  if (kap > 0.) {
    vec3 V = normalize(vViewPosition), B = normalize(vCB), T = normalize(vCT), L = directionalLights[0].direction; vec2 cm = vec2(vBina.x, kt); float d = max(b2.r * 2.55 * (1. - smoothstep(.045, .13, max(ay.x, ay.y))), 1e-4);
    vec2 k = -vec2(dot(V, T), dot(V, B)) / max(.1, dot(V, cNor)) / cm, kd = k * d; kd += (step(vec2(0.), kd) * 2. - 1.) * 1e-6; vec2 t2 = (mix(pen.xy, pen.zw, step(vec2(0.), kd)) - f) / kd; if (tam.x) t2.x = 1e6; if (tam.y) t2.y = 1e6; bool yatay = t2.x < t2.y; float tt = min(t2.x, t2.y), t = clamp(tt, 0., 1.), e = d * t; vec2 p = f + kd * t;
    ny = clamp((1. - tt) * abs(yatay ? kd.x : kd.y) / (yatay ? ay.x : ay.y) + .5, 0., 1.); if (tt > 1.5) ny = 0.; vec3 yn = yatay ? -sign(kd.x) * T : -sign(kd.y) * B; float ln = dot(L, cNor), isik = 1.;
    if (ln > .02 && e > .004) { vec2 g = p + vec2(dot(L, T), dot(L, B)) / ln * e / cm, u = min(g - pen.xy, pen.zw - g) / (ay * .8 + .006); if (tam.x) u.x = 9.; if (tam.y) u.y = 9.; isik = clamp(min(u.x, u.y) + .5, 0., 1.); }
    if (kap > .5) yu = (h + p) / cN; vec4 s = textureGrad(cDizi, vec3((h + p) / cN, float(kat)), gx, gy); float cam = smoothstep(.55, .9, s.a), boya = 1. - smoothstep(.1, .2, s.a); vec3 k1 = s.rgb * mix(vec3(1.), vRenk.rgb, boya); float z = cHash(h + vec2(tohum * 1.7, tohum * .37 + float(kat)));
    if (b2.b < .9 && cam > 0.) {      // camın arkası, biraz daha geride durur
      vec2 bo = pen.zw - pen.xy, g = clamp((p - pen.xy + k * (.12 + .5 * fract(z * 7.)) * step(.02, d)) / bo, .03, .97); float no = floor(z * 7.999) + (b2.b > .3 ? 8. : 0.); vec2 gc = cN / bo * .25; vec3 ic = textureGrad(cIc, (vec2(mod(no, 4.), floor(no / 4.)) + g) * .25, gx * gc, gy * gc).rgb;
      if (havaV[0].x > .5) { bool ev = b2.b < .3; float a = cHash(vec2(floor(h.x * (ev ? .5 : .34)), h.y) + vec2(tohum * 3.1, tohum * .71 + 5.)), y = cHash(h * 1.7 + tohum + 3.); cIsik = (ic * 2. + .05) * cLamba(ev ? cHash(vec2(a * 91., tohum)) : .5 + a * .1) * step(a, ev ? .46 : .2) * step(.24, y) * (.34 + .5 * y) * mix(.7, 1.25, g.y) * (1. - .7 * cYans) * cam * kap; }
      k1 = mix(k1, mix(ic * (.62 + .3 * fract(z * 13.)), k1, cYans), cam); }
    vec3 so = texelFetch(cTablo, ivec2(26, kat), 0).rgb; so = so * so * mix(vec3(1.), vRenk.rgb, 1. - step(.5, texelFetch(cTablo, ivec2(26, kat), 0).a)) * .92; k1 = mix(k1, so, ny); cam *= 1. - ny; cIsik *= 1. - ny;
    k0 = mix(k0, k1, kap); cam0 = mix(cam0, cam, kap); cGol = mix(1., isik, kap); cNor = normalize(mix(cNor, yn, ny * kap));
  }
  #ifdef YUZEY
  { vec3 T = vCT; float tl = dot(T, T); if (tl > .01 && ny * kap < .5) { vec2 y = textureGrad(cYon, vec3(yu, float(kat)), gx, gy).rg * 2. - 1.004; T /= sqrt(tl); cNor = normalize(cNor * sqrt(max(.05, 1. - dot(y, y))) + T * y.x + cross(cNor, T) * y.y); } }
  #endif
  float hz2 = cHash(floor(q * vec2(2., 1.)) + tohum); cYans *= cam0; k0 *= mix(taban * (1. + kir), 1. + (hz2 - .5) * .22 * step(.6, b2.g), cam0); if (b2.g > .6) cNor = normalize(cNor + (vec3(hz2, cHash(floor(q * vec2(2., 1.)) + tohum + 9.), .5) - .5) * .035 * cam0);
  if (havaV[0].x > .5 && cam0 > 0.) { if (b2.b > .9) cIsik = (k0 * 1.5 + .05) * vec3(1., .86, .66) * cam0 * (.35 + .65 * step(.3, cHash(vec2(floor(q.x * .25), tohum)))); else if (b1.z < .5) {      // cam giydirme: yanan bölmelerde büro içi görünür
      float a = cHash(vec2(floor(q.x * .5), floor(q.y)) + vec2(tohum * 1.3, tohum + 2.)), no = 8. + floor(cHash(floor(q) + tohum) * 7.999); vec3 ic = textureGrad(cIc, (vec2(mod(no, 4.), floor(no / 4.)) + clamp(fract(q), .03, .97)) * .25, gx * cN * .25, gy * cN * .25).rgb; cIsik = (ic * 2.2 + .03) * cLamba(.5 + a * .1) * step(a, .2) * (.45 + 2.5 * a) * cam0; }
    k0 *= 1. - .7 * cYans; }
  cCam = cam0; diffuseColor.rgb = k0;
}`;

// K.cephe: katman çözünürlüğü. Döner: { m: malzeme, no: ad → katman, ayar }
export async function cepheler(K, makro) {
  const { yan, katman } = await json('cephe.json'), ad = Object.keys(katman), N = K.cephe, A = yan * yan, B = yan * N, V = new Uint8Array(N * N * 4 * ad.length), W = K.zeminN ? new Uint8Array(N * N * 2 * ad.length) : null, tab = new Uint8Array(TW * ad.length * 4), no = {}, ayar = {};
  for (let q = 0; q * A < ad.length; q++) {      // resimler sırayla çözülür: hepsi birden açılırsa telefonun belleği taşar
    const kat = f => { for (let i = 0; i < A && q * A + i < ad.length; i++) for (let j = 0; j < N; j++) f((q * A + i) * N * N + j * N, ((i / yan | 0) * N + j) * B + (i % yan) * N); };
    let c = await piksel(`cephe_${q}.webp`, B); kat((o, p) => V.set(c.subarray(p * 4, (p + N) * 4), o * 4)); c = await piksel(`cephe_${q}_m.webp`, B); kat((o, p) => { for (let k = 0; k < N; k++) V[(o + k) * 4 + 3] = c[(p + k) * 4]; });
    if (W) { c = await piksel(`cephe_${q}_n.webp`, B); kat((o, p) => { for (let k = 0; k < N; k++) { W[(o + k) * 2] = c[(p + k) * 4]; W[(o + k) * 2 + 1] = c[(p + k) * 4 + 1]; } }); }
  }
  ad.forEach((a, l) => {
    const g = katman[a], n = g.HU * g.HV, T = (x, v) => v.forEach((q, i) => tab[(l * TW + x) * 4 + i] = Math.max(0, Math.min(255, Math.round(q)))); no[a] = l; ayar[a] = { HU: g.HU, HV: g.HV, ak: g.ak, kt: g.kt }; for (let i = 0; i < n; i++) T(i, g.pen[i] ? g.pen[i].map(q => q * 255) : [255, 255, 0, 0]);
    T(24, [g.HU, g.HV, g.der && g.pen.some(Boolean) ? 1 : 0, g.kt * 40]); T(25, [g.der * 100, g.yans * 255, g.ic === 2 ? 255 : g.ofis ? 128 : 0, 255]); const s = parseInt(g.sove.slice(1), 16); T(26, [s >> 16, s >> 8 & 255, s & 255, g.boyali ? 0 : 255]);
  });
  const dizi = (v, sr) => { const d = kayit(new THREE.DataArrayTexture(v, N, N, ad.length)); if (sr) d.colorSpace = THREE.SRGBColorSpace; else d.format = THREE.RGFormat; d.wrapS = d.wrapT = THREE.RepeatWrapping; d.minFilter = THREE.LinearMipmapLinearFilter; d.magFilter = THREE.LinearFilter; d.generateMipmaps = true; d.anisotropy = sr ? K.an : 1; d.needsUpdate = true; d.onUpdate = () => { d.image.data = null; }; return d; }, renk = dizi(V, true), yon = W && dizi(W);
  const tablo = kayit(new THREE.DataTexture(tab, TW, ad.length)); tablo.needsUpdate = true; const ic = await resim('oda.webp', { an: 2, w: N * 2 });
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.defines.GOLGE_DIS = ''; if (yon) m.defines.YUZEY = '';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { cDizi: { value: renk }, cYon: { value: yon }, cTablo: { value: tablo }, cIc: { value: ic }, cMak: { value: makro } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cuv; attribute vec4 renk; attribute vec3 bina; varying vec2 vCu; varying vec4 vRenk; varying vec3 vCT, vCB, vBina;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCu = cuv; vRenk = renk; vBina = bina; vCB = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; vCT = (viewMatrix * vec4(normal.z, 0., -normal.x, 0.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + PARS).replace('#include <map_fragment>', RENK).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.94, .07, cCam);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = cYans * .95;')
      .replace('#include <normal_fragment_maps>', 'normal = cNor;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += cIsik * (.45 + .55 * havaV[13].z);').replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nif (havaV[13].z > 0.) { radiance = mix(radiance, min(radiance, vec3(.05)), havaV[13].z); reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(.35)); }').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = mix(material.specularColor, vec3(.16), cCam * (1. - step(.01, cYans)));')
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= cGol;'));
  };
  return { m, no, ayar };
}

// Tek ağda toplanan bina yüzleri. Dörtgenler dizinli tutulur; her köşede: konum, normal, doku yeri, renk + tohum, (aks eni, yerden yükseklik, katman)
export class Yuzler {
  constructor(C) { this.C = C; this.P = []; this.N = []; this.U = []; this.R = []; this.B = []; this.I = []; }
  kose(x, y, z, n, u, v, c, t, ak, h, k) { this.P.push(x, y, z); this.N.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); this.U.push(u, v); this.R.push(c[0] * 255, c[1] * 255, c[2] * 255, t); this.B.push(ak, h, k); return this.P.length / 3 - 1; }
  // düşey duvar parçası: a → b (dışarıdan bakınca soldan sağa), hücre cinsinden u0..u1 ve v0..v1
  duvar(a, b, y0, y1, n, ad, u0, u1, v0, v1, c, t, h0 = 0) {
    const q = this.C.ayar[ad], k = this.C.no[ad], ak = u1 - u0 > .3 ? Math.hypot(b[0] - a[0], b[1] - a[1]) / (u1 - u0) : 3, U0 = u0 / q.HU, U1 = u1 / q.HU, V0 = v0 / q.HV, V1 = v1 / q.HV, h1 = h0 + y1 - y0, i = this.kose(a[0], y0, -a[1], n, U0, V0, c, t, ak, h0, k); this.kose(b[0], y0, -b[1], n, U1, V0, c, t, ak, h0, k); this.kose(b[0], y1, -b[1], n, U1, V1, c, t, ak, h1, k); this.kose(a[0], y1, -a[1], n, U0, V1, c, t, ak, h1, k); this.I.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  // düz yüzey (çatı): Q köşeleri [x, y, z] (y yükseklik), doku yeri W metre cinsinden
  yuz(Q, W, ad, c, t, h = 9) { const u = new THREE.Vector3(...Q[1]).sub(new THREE.Vector3(...Q[0])), v = new THREE.Vector3(...Q[2]).sub(new THREE.Vector3(...Q[0])), n = u.cross(v).normalize().toArray(), q = this.C.ayar[ad], k = this.C.no[ad], e = [q.HU * q.ak, q.HV * q.kt], i = this.P.length / 3; Q.forEach((p, j) => this.kose(p[0], p[1], p[2], n, W[j][0] / e[0], W[j][1] / e[1], c, t, 3, h, k)); for (let j = 2; j < Q.length; j++) this.I.push(i, i + j - 1, i + j); }
  geo() {
    const g = new THREE.BufferGeometry(), A = (ad, T, L, n, z) => g.setAttribute(ad, new THREE.BufferAttribute(new T(L), n, z)); A('position', Float32Array, this.P, 3); A('normal', Int8Array, this.N, 4, true); A('cuv', Float32Array, this.U, 2); A('renk', Uint8ClampedArray, this.R, 4, true); A('bina', Float32Array, this.B, 3); g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.I), 1)); return g;
  }
}
export const kenarlar = p => p.map((a, i) => { const b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-6; return { a, b, l, dx: dx / l, dy: dy / l, n: [dy / l, 0, dx / l] }; });
export const parca = (k, s0, s1) => ({ ...k, a: [k.a[0] + k.dx * s0, k.a[1] + k.dy * s0], b: [k.a[0] + k.dx * s1, k.a[1] + k.dy * s1], l: s1 - s0 });
// çokgeni dışa (e > 0) ya da içe öteler; köşeler saat yönünün tersine sıralı
export const otele = (p, e) => { const K = kenarlar(p), n = p.length; return p.map((q, i) => { const u = K[(i + n - 1) % n].n, v = K[i].n, k = e / Math.max(.35, 1 + u[0] * v[0] + u[2] * v[2]); return [q[0] + (u[0] + v[0]) * k, q[1] - (u[2] + v[2]) * k]; }); };
export const alan = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
// kutu tabanı: (x, y) ortası, th yönünde w, ona dik d
export const taban = (x, y, th, w, d) => { const c = Math.cos(th), s = Math.sin(th); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + c * u * w / 2 - s * v * d / 2, y + s * u * w / 2 + c * v * d / 2]); };
// ---- tanınan yapıların ortak parçaları (nirengi.js ve cadde.js)
export const AK = [1, 1, 1], BEYAZ = hex('#f6f5f1'), KAIDE = hex('#a49c8f');
export const uz = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), ort = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], cember = (x, y, r, n) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.28319) * r, y + Math.sin(i / n * 6.28319) * r]);
// yüzü soldan sağa böler; parça: [en (m), katman, aks, kat, ilk aks, ilk kat, renk]. Enler yüzün boyuna ölçeklenir
export const bol = (Y, k, y0, y1, P, t, h0 = 0) => { const top = P.reduce((a, p) => a + p[0], 0); let s = 0; for (const [w, ad, nu, nv, ku = 0, kv = 0, c = AK] of P) { const e = k.l * w / top; Y.hucre(parca(k, s, s + e), y0, y1, ad, nu, nv, c, t, { ku, kv, h0 }); s += e; } };
export const aks = (k, a = 3.3) => Math.max(1, Math.round(k.l / a));
// taban eğimliyse kaide; döner: [en alçak, en yüksek zemin]
export const otur = (Y, p, c = KAIDE) => { const [dip, mx] = Y.yer(p); if (mx - dip > .05) Y.duzler(p, dip - 1, mx, c, 90, { h0: dip - 1 - mx }); return [dip, mx]; };
// k yüzünden u0..u1 arasında e0..e1 kadar dışarı taşan parçanın tabanı
export const on = (k, u, e) => [k.a[0] + k.dx * u + k.n[0] * e, k.a[1] + k.dy * u - k.n[2] * e], cikma = (k, u0, u1, e0, e1) => [on(k, u0, e1), on(k, u1, e1), on(k, u1, e0), on(k, u0, e0)];
export { hex };
