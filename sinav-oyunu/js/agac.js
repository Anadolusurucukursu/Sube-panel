// Ağaçlar ve otlar. Gövde, dallar ve yaprak kartlarının yeri cevre/agac.json'dan, kart dokuları agac_<tür>.webp'den, uzaktaki görünüşler tek atlastan (agac_uzak.webp) gelir;
// hepsini araclar/blender/agac.py üretir. Yakındaki ağaç tam ağdır, uzaktaki kameraya dönen tek yüzeydir.
import * as THREE from '../vendor/three.module.min.js';
import { cozB64 } from './kaynak.js';
import { BORDUR } from './harita.js';
import { KATMAN } from './golge.js';
import { HN } from './hava.js';
import { rs } from './doku.js';
import { tepeNokta, icinde } from './yama.js';
const V3 = THREE.Vector3, KW = 448 / 1024, SUT = 5;
const HAFIF = 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;', MAT = '#include <lights_physical_fragment>\nmaterial.specularColor = vec3(0.); material.specularF90 = 0.;';
// yaprağın arkasından vuran güneş ve taçta dağılan ışık
const GEC = (a, b) => `float gec = pow(max(0., -dot(normalize(vViewPosition), directionalLights[0].direction)), 3.); outgoingLight += diffuseColor.rgb * (vec3(${a}) * havaV[3].w + vec3(${b}) * gec * havaV[0].z * havaV[3].w);\n#include <opaque_fragment>`;
// uzakta küçülen resimde yaprakların saydamlığı ortalanıp ağaç seyrelir; küçülme payı kadar geri verilir
const SIKLIK = k => `{ vec2 tb = vMapUv * vec2(textureSize(map, 0)); float mp = .5 * log2(max(dot(dFdx(tb), dFdx(tb)), dot(dFdy(tb), dFdy(tb)))); diffuseColor.a *= 1. + max(0., mp) * ${k}; }`;

const SOLUK = '{ float kz = clamp((diffuseColor.r / max(diffuseColor.g, .001) - 1.05) * 2.6, 0., 1.); diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .6, .1))) * vec3(1.04, 1., 1.), diffuseColor.rgb, mix(.58, .9, kz)) * mix(2.4, 1.7, kz); }';      // yaprak yeşili biraz soldurulur, fotoğraflardaki açıklığına getirilir

const AR = new THREE.Color();
function ag(a, pay, buyut) {              // gövde + kartların ilk pay'ı (kart sırası karışıktır; az kart daha iri çizilir)
  const P = new Int16Array(cozB64(a.P)), N = new Int8Array(cozB64(a.N)), U = new Uint16Array(cozB64(a.U)), I = new Uint16Array(cozB64(a.I)), K = new Int16Array(cozB64(a.K)), T = new Uint8Array(cozB64(a.D)), A = new Uint8Array(cozB64(a.A)), nk = Math.round(T.length * pay), n0 = P.length / 3, n = n0 + 4 * nk;
  const p = new Float32Array(3 * n), q = new Int8Array(4 * n), u = new Float32Array(2 * n), c = new Uint8Array(4 * n).fill(255), i = new Uint16Array(I.length + 6 * nk), v = new V3(), e = new V3(...a.m); i.set(I);
  for (let j = 0; j < n0; j++) { for (let k = 0; k < 3; k++) { p[3 * j + k] = P[3 * j + k] / 1000; q[4 * j + k] = N[3 * j + k]; } u[2 * j] = U[2 * j] / 8192; u[2 * j + 1] = U[2 * j + 1] / 8192; const g = Math.min(1, Math.max(0, (p[3 * j + 1] - a.y + a.R[1]) / a.R[1])); c.fill(235 - g * 120, 4 * j, 4 * j + 3); }
  for (let j = 0; j < nk; j++) for (let k = 0; k < 4; k++) {
    const m = n0 + 4 * j + k, x = (k === 1 || k === 2 ? 1 : -1) * buyut, y = k > 1 ? buyut : 0; for (let o = 0; o < 3; o++) p[3 * m + o] = (K[9 * j + o] + K[9 * j + 3 + o] * x + K[9 * j + 6 + o] * y) / 1000;
    v.set((p[3 * m] - e.x) / a.R[0], (p[3 * m + 1] - e.y) / a.R[1] + .32, (p[3 * m + 2] - e.z) / a.R[0]).normalize(); q[4 * m] = v.x * 127; q[4 * m + 1] = v.y * 127; q[4 * m + 2] = v.z * 127; u[2 * m] = T[j] * KW + (k === 1 || k === 2 ? KW - .001 : .001); u[2 * m + 1] = k > 1 ? .998 : .002; c.fill(255 * (.16 + .84 * (A[4 * j + k] / 255) ** .85), 4 * m, 4 * m + 3);
    if (!k) i.set([m, m + 1, m + 2, m, m + 2, m + 3], I.length + 6 * j);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setIndex(new THREE.BufferAttribute(i, 1)); return g;
}

export function agaclar(d, golge) {
  const { K, B, W, H, s: sahne } = d, r = rs(21), Y = new V3(0, 1, 0), Q = new THREE.Quaternion(), M = new THREE.Matrix4(); d.merkez = { value: new V3(1e6, K.agacYakin, 1e6) }; d.agacT = [];
  // havaV[14].w: rüzgâr (.25 esinti); güçlenince ağaç rüzgârın yönüne yatar, dallar daha hızlı ve dalga dalga sallanır
  const salla = 'float ru = havaV[14].w * 4., sal = position.y * position.y * .0011; vec4 wp = instanceMatrix * vec4(0., 0., 0., 1.); if (ru > 1.05) { float da = .55 + .45 * sin(zaman * .7 + (wp.x + wp.z) * .035), hz = zaman * 2.4; sal *= mix(1., ru, .85) * da; transformed.x += sin(hz + wp.x * .3 + position.y) * sal + (ru - 1.) * da * sal * .16; transformed.z += cos(hz * .83 + wp.z * .3 + position.x) * sal * .7; transformed += sin(hz * 3.1 + position.yzx * 3.) * .006 * (ru - 1.) * step(2., position.y); } else { transformed.x += sin(zaman * 1.3 + wp.x * .3 + position.y) * sal; transformed.z += cos(zaman * 1.1 + wp.z * .3 + position.x) * sal; }';
  const SAT = Math.ceil(B.agac.length / SUT), mal = Array.from({ length: Math.max(...B.agac.map(a => a.d)) + 1 }, (_, t) => {       // doku başına bir malzeme: iki dal parçası ve kabuk aynı dokuda
    const m = new THREE.MeshStandardMaterial({ map: B['agac' + t], normalMap: B['agac' + t + 'N'] || null, vertexColors: true, alphaTest: .4, side: THREE.DoubleSide, roughness: 1, envMapIntensity: .8 }); if (K.a2c) m.alphaToCoverage = true; m.defines.HAVA_KAR = 4;
    m.onBeforeCompile = s => { s.uniforms.zaman = d.zaman; s.vertexShader = s.vertexShader.replace('void main() {', `uniform float zaman; uniform vec4 havaV[${HN}];\nvoid main() {`).replace('#include <begin_vertex>', 'vec3 transformed = position;' + salla).replace('#include <color_vertex>', `#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nif (uv.x > ${(2 * KW).toFixed(4)}) vColor.rgb = color.rgb;\n#endif`);      // kabuk yaprağın rengiyle boyanmaz
      s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `if (vMapUv.x < ${(2 * KW).toFixed(4)}) { vec3 gn = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); diffuseColor.a *= smoothstep(.06, .3, abs(dot(gn, normalize(vViewPosition)))); ${SOLUK} ${SIKLIK('.28')} }\n#include <alphatest_fragment>`)
        .replace('#include <normal_fragment_begin>', HAFIF + (m.normalMap ? '\nmat3 tbn = getTangentFrame(-vViewPosition, normal, vNormalMapUv);' : '')).replace('#include <opaque_fragment>', GEC('.05, .056, .026', '.4, .44, .16')).replace('#include <lights_physical_fragment>', MAT); };
    m.customProgramCacheKey = () => 'agac' + !!m.normalMap; return m;
  });
  const kume = B.agac.map(() => []); W.trees.forEach((e, i) => { const L = B.agac.flatMap((a, j) => a.t === e[2] ? [j] : []); kume[L[(i * 7 + (i >> 3)) % L.length]].push(e); });
  const U = [], T = [], pay = K.agacPay, buyut = Math.pow(1 / pay, .45);
  B.agac.forEach((a, j) => {
    const L = kume[j]; if (!L.length) return; const g = ag(a, pay, buyut), m = mal[a.d], y = new THREE.InstancedMesh(g, m, Math.min(K.agacKap, L.length)); y.count = 0; y.frustumCulled = false; y.layers.enable(KATMAN.AYNA); sahne.add(y);
    const D = L.map(e => ({ x: e[0], z: -e[1], y: H.h(e[0], e[1]) + (H.asfalt(e[0], e[1]) ? 0 : BORDUR) - .02 + d.yuk(e[0], e[1]), a: r() * 6.28, s: e[3], sy: e[3] * (.9 + r() * .26) * (e[4] ?? 1), c: new THREE.Color().setHSL(.1 + r() * .14, .04 + r() * .2, .7 + r() * .22).multiply(e[5] ? AR.set(e[5]) : AR.set('#fff')) })); d.agacT.push({ a: y, D });
    for (const e of D) { U.push(e); T.push(j % SUT / SUT, 1 - (Math.floor(j / SUT) + 1) / SAT, a.en * (r() < .5 ? -1 : 1), a.boy); }
    golge(g, m, D.map(e => new THREE.Matrix4().compose(new V3(e.x, e.y, e.z), Q.setFromAxisAngle(Y, e.a), new V3(e.s, e.sy, e.s))));      // gölge, görünen ayrıntı düzeyinden bağımsızdır: ağaç yaklaşıp uzaklaşırken değişmez
  });
  // uzak görünüm: bütün ağaçlar tek çizimde; uz: atlas karesi, yarı en (eksi: aynalı), boy
  const g = new THREE.PlaneGeometry(1, 1); g.translate(0, .5, 0); g.setAttribute('uz', new THREE.InstancedBufferAttribute(new Float32Array(T), 4));
  const m = new THREE.MeshStandardMaterial({ map: B.agacUzak, alphaTest: .4, side: THREE.DoubleSide, roughness: 1, envMapIntensity: .8 }); if (K.a2c) m.alphaToCoverage = true; m.defines.HAVA_KAR = 4;
  m.onBeforeCompile = s => { s.uniforms.merkez = d.merkez; s.uniforms.uzakN = { value: B.agacUzakN };
    s.vertexShader = s.vertexShader.replace('void main() {', 'uniform vec3 merkez; attribute vec4 uz; varying vec3 vYon;\nvoid main() {\nvec3 ip = instanceMatrix[3].xyz; vec2 dd = normalize(cameraPosition.xz - ip.xz + vec2(1e-4)); vec3 sg = vec3(dd.y, 0., -dd.x); vYon = vec3(dd, sign(uz.z));').replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = uz.xy + vec2(${(4 / 256 / SUT).toFixed(6)}, 0.) + uv * vec2(${(248 / 256 / SUT).toFixed(6)}, ${(252 / 256 / SAT).toFixed(6)});`)
      .replace('#include <begin_vertex>', 'vec3 transformed = sg * position.x * 2. * uz.z + vec3(0., position.y * uz.w, 0.); if (distance(merkez.xz, ip.xz) < merkez.y) transformed *= 0.;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D uzakN; varying vec3 vYon;\nvoid main() {').replace('#include <alphatest_fragment>', SOLUK + SIKLIK('.16') + '\n#include <alphatest_fragment>')
      .replace('#include <normal_fragment_begin>', 'vec3 un = texture2D(uzakN, vMapUv).xyz * 2. - 1.; vec3 normal = normalize((viewMatrix * vec4(vec3(vYon.y, 0., -vYon.x) * un.x * vYon.z + vec3(0., un.y + .3, 0.) + vec3(vYon.x, 0., vYon.y) * un.z, 0.)).xyz); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;').replace('#include <opaque_fragment>', GEC('.05, .056, .026', '.4, .44, .16')).replace('#include <lights_physical_fragment>', MAT); };
  const b = new THREE.InstancedMesh(g, m, U.length); b.frustumCulled = false; b.layers.enable(KATMAN.AYNA); U.forEach((e, i) => { M.makeScale(e.s, e.sy, e.s); M.setPosition(e.x, e.y, e.z); b.setMatrixAt(i, M); b.setColorAt(i, e.c); }); sahne.add(b); d.agacUzak = b;
}

// yol kenarındaki toprak ve çimde ot öbekleri (yalnız yakında çizilir). otD: x, y, ölçek, dönüş, renk (1'den büyükse kuru)
const OB = [.42, .62, .38, .5];          // atlastaki öbeklerin kare boyu (m)
export function otlar(d) {
  if (!d.K.ot) return; const r = rs(63), D = d.otD = [], ro = d.H.rota, yk = new Set(); for (let s = 0; s < ro.L; s += 6) { const p = ro.nokta(s); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) yk.add(Math.round(p.x / 12 + i) * 9973 + Math.round(p.y / 12 + j)); }
  for (const c of d.H.parca.values()) for (const t of 'rgb') { const l = c[t]; if (!l) continue; const { v, i } = l; for (let k = 0; k < i.length; k += 3) { const a = 2 * i[k], b = 2 * i[k + 1], e = 2 * i[k + 2], ax = v[a] / 100, ay = v[a + 1] / 100, ux = v[b] / 100 - ax, uy = v[b + 1] / 100 - ay, wx = v[e] / 100 - ax, wy = v[e + 1] / 100 - ay, al = Math.abs(ux * wy - uy * wx) / 2, X = c.c[0] + ax, Y = c.c[1] + ay; if (!yk.has(Math.round(X / 12) * 9973 + Math.round(Y / 12))) continue; let n = al * (t === 'g' ? .35 : .26); n = (n | 0) + (r() < n % 1 ? 1 : 0);
    for (let q = 0; q < n; q++) { let g = r(), f = r(); if (g + f > 1) { g = 1 - g; f = 1 - f; } const x = X + ux * g + wx * f, y = Y + uy * g + wy * f; if (Math.sin(x * .21) + Math.cos(y * .17) + Math.sin((x + y) * .07) < -.5) continue; const z = r(), tur = t === 'g' ? (z < .7 ? 0 : z < .85 ? 2 : 3) : z < (t === 'b' ? .07 : .22) ? 0 : z < .72 ? 1 : z < .88 ? 2 : 3; D.push(x, y, (t === 'g' ? .4 : .3) + r() * r() * (t === 'g' ? .75 : .6), r() * 3.14, tur + r() * .99); } } }
  { const q = d.W.sev, u = rs(64), D2 = []; for (let i = 0; i < 1100; i++) { const s = u() * (q.h.length - 1) * q.adim, c = .15 + u() * u() * 9, x = q.p[0] + q.t[0] * s + q.n[0] * c, y = q.p[1] + q.t[1] * s + q.n[1] * c; if (d.yuk(x, y) > .08) D2.push(x, y, .6 + u() * u() * .8, u() * 3.14, (u() < .8 ? 1 : 3) + u() * .99); } D.unshift(...D2); }
  // fotoğraflardaki yamaçların otu; döşeli alanlarda ot bitmez
  { const u = rs(67), D2 = [], doseli = d.W.yama.yer.map(q => ({ p: q.p, x0: Math.min(...q.p.map(v => v[0])), x1: Math.max(...q.p.map(v => v[0])), y0: Math.min(...q.p.map(v => v[1])), y1: Math.max(...q.p.map(v => v[1])) })); for (const t of d.W.yama.tepe) { const g = Math.min(t.en, 15), n = Math.min(900, t.boy * g * (t.sik ?? .5) * .5); for (let i = 0; i < n; i++) { const s = u() * t.boy, c = .1 + u() ** 1.5 * g, [x0, y0, nx, ny] = tepeNokta(t, s), x = x0 + nx * c, y = y0 + ny * c, z = u(); if (d.yuk(x, y) > .06) D2.push(x, y, .34 + u() * u() * .6, u() * 3.14, (t.tur === 'cim' ? (z < .75 ? 0 : 2) : t.tur === 'kuru' ? (z < .72 ? 1 : z < .88 ? 3 : 0) : z < .5 ? 1 : 0) + u() * .99); } }
    for (const [x, y] of d.dip) { const n = 1 + u() * 2.6 | 0; for (let i = 0; i < n; i++) { const a = u() * 6.28, q = .12 + u() * .3; D2.push(x + Math.cos(a) * q, y + Math.sin(a) * q, .3 + u() * u() * .5, u() * 3.14, (u() < .5 ? 0 : 1) + u() * .99); } }
    if (doseli.length) for (let i = D.length - 5; i >= 0; i -= 5) { const x = D[i], y = D[i + 1]; if (doseli.some(q => x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1 && icinde(q.p, x, y))) D.splice(i, 5); } D.unshift(...D2); }
  const n = d.K.ot, P = [], U = [], N = []; for (const a of [0, 1.05, 2.1]) { const c = Math.cos(a) * .5, s = Math.sin(a) * .5, q = [[-c, 0, -s, 0, 0], [c, 0, s, 1, 0], [c, 1, s, 1, 1], [-c, 1, -s, 0, 1]]; for (const j of [0, 1, 2, 0, 2, 3]) { P.push(q[j][0], q[j][1], q[j][2]); U.push(q[j][3], q[j][4]); N.push(0, 1, 0); } }
  const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('uv', F(U, 2)); g.setAttribute('tur', new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.MeshStandardMaterial({ map: d.B.ot, color: new THREE.Color().setRGB(1.5, 1.48, 1.7), alphaTest: .3, side: THREE.DoubleSide, roughness: 1 }); if (d.K.a2c) m.alphaToCoverage = true; m.defines.HAVA_KAR = 4;
  m.onBeforeCompile = s => { s.uniforms.zaman = d.zaman; s.vertexShader = s.vertexShader.replace('void main() {', `uniform float zaman; uniform vec4 havaV[${HN}]; attribute float tur;\nvoid main() {`).replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2((uv.x * .984 + .008 + tur) * .25, uv.y * .99 + .005);').replace('#include <begin_vertex>', 'vec3 transformed = position; vec4 wp = instanceMatrix * vec4(0., 0., 0., 1.); { float ru = max(1., havaV[14].w * 4.); transformed.x += (sin(zaman * (ru > 1.05 ? 5.2 : 2.1) + wp.x + wp.z) * mix(1., ru, .6) + (ru - 1.) * .9) * position.y * position.y * .07; }');
    s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', SIKLIK('.3') + '\n#include <alphatest_fragment>').replace('#include <normal_fragment_begin>', HAFIF).replace('#include <lights_physical_fragment>', MAT); };
  const o = d.ot = new THREE.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; d.s.add(o);
}

// yakın ağaç ve ot listesini kameranın çevresine göre yenile
export function yakinla(d, x, z) {
  const m = d.merkez.value, d2 = (m.x - x) ** 2 + (m.z - z) ** 2; if (d2 < 36) return; m.x = x; m.z = z; const R2 = d.K.agacYakin ** 2, M = d.Ma ??= new THREE.Matrix4(), Q = d.Qa ??= new THREE.Quaternion(), P = new V3(), S = new V3(), Y = new V3(0, 1, 0);
  for (const t of d.agacT) { let n = 0; const k = t.a.instanceMatrix.count; for (const e of t.D) { const q = (e.x - x) ** 2 + (e.z - z) ** 2; if (q >= R2) continue; if (n >= k) break; M.compose(P.set(e.x, e.y, e.z), Q.setFromAxisAngle(Y, e.a), S.set(e.s, e.sy, e.s)); t.a.setMatrixAt(n, M); t.a.setColorAt(n, e.c); n++; } t.a.count = n; t.a.instanceMatrix.needsUpdate = true; if (t.a.instanceColor) t.a.instanceColor.needsUpdate = true; }
  if (d.ot) { const D = d.otD, k = d.K.ot, T = d.ot.geometry.attributes.tur; let n = 0; const R = 42 * 42, C = d.Co ??= new THREE.Color(); for (let i = 0; i < D.length && n < k; i += 5) { const dx = D[i] - x, dz = -D[i + 1] - z; if (dx * dx + dz * dz > R) continue; const v = D[i + 4], t = v | 0, f = v - t, b = D[i + 2] * OB[t] * 1.5; M.compose(P.set(D[i], d.H.h(D[i], D[i + 1]) + BORDUR - .01 + d.yuk(D[i], D[i + 1]), -D[i + 1]), Q.setFromAxisAngle(Y, D[i + 3]), S.set(b, b * (.8 + f * .45), b)); d.ot.setMatrixAt(n, M); d.ot.setColorAt(n, C.setHSL(.09 + f * .1, .1 + f * .1, .66 + f * .26)); T.array[n] = t; n++; } d.ot.count = n; d.ot.instanceMatrix.needsUpdate = true; T.needsUpdate = true; if (d.ot.instanceColor) d.ot.instanceColor.needsUpdate = true; }
}
