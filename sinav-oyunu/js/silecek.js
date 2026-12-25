// Silecekler ve camdaki yağmur, kar, dolu. Damlalar camın kendi yüzeyinde, sileceğin o noktadan son geçişine göre birikir ve arkadaki görüntüyü kırar;
// kar taneleri konup erir, sileceğin değmediği yerde birikir.
import * as THREE from '../vendor/three.module.min.js';
import { YUZEY as Y, DOKU, clioG } from './clio.js';
import { HV, HN, kis } from './hava.js';
// Ön camın düzlemi: u sağa (z), v camın dibinden yukarı (m)
const X0 = .883, KV = 1.092, BIN = 64, DER = Math.PI / 180;
// kol: [dönme noktası u, v, süpürgenin başı ve ucu (dönme noktasından m)]; ikisi de yatarken sağa uzanır, birlikte sola kalkar
const KOL = [[-.52, .002, .08, .69], [.125, .002, .06, .425]], A0 = 3 * DER, A1 = 87 * DER, SURE = 1.4;
const KIR = `
uniform sampler2D sil, kopya, dolu; uniform vec4 pencere, havaV[${HN}]; uniform vec3 yagis; uniform float t, akis; varying vec3 vP, vN; varying vec2 vUv2;      // yagis: su (1 yağmur), kar, dolu
vec4 rast(vec2 p) { vec4 q = fract(vec4(p.xyxy) * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
float gur(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(rast(i).x, rast(i + vec2(1., 0.)).x, f.x), mix(rast(i + vec2(0., 1.)).x, rast(i + 1.).x, f.x), f.y); }
vec2 N; float A, L;
void koy(vec2 d, float g) { float l = dot(d, d); if (l > 1.) return; float a = smoothstep(1., .7, l) * g; if (a > A) { A = a; N = d; L = l; } }
void kat(vec2 p, float b, float yas, float no, float tau, float px) {      // bir boy damla: hücre başına bir tane
  vec2 q = p / b, i = floor(q), f = q - i - .5; vec4 h = rast(i + no * vec2(17.3, 5.1) + b * 900.); float gel = -log(1. - h.z * .998) * tau; if (yas < gel) return;
  float r = mix(.13, .4, h.w * h.w) * min(1., .5 + (yas - gel) * 1.5), g = smoothstep(.6, 1.4, r * b / px); if (g <= 0.) return; vec2 d = (f - (h.xy - .5) * (1. - 2.2 * r)) / r; koy(d * (1. + .14 * sin(atan(d.y, d.x) * 3. + h.x * 40.)), g);
}
void main() {
  if (texture2D(dolu, vUv2).g > .5) discard; vec3 n = normalize(vN); vec2 p; float yas = 1.5 * yagis.x, no = 0., tau = 2.6, on = 0.;
  if (abs(n.z) > .62) p = vec2(vP.x, vP.y); else if (vP.x < 0.) { p = vec2(vP.z, vP.y); yas = 2.4 * yagis.x; } else {
    on = 1.; p = vec2(vP.z, (${X0} - vP.x) * ${KV}); yas = 40.; tau = 1.7; no = 1.;
    for (int k = 0; k < 2; k++) { vec4 K = k == 0 ? vec4(${KOL[0].join(', ')}) : vec4(${KOL[1].join(', ')}); vec2 d = p - K.xy; float R = length(d), s = (atan(d.y, d.x) - ${A0.toFixed(4)}) / ${(A1 - A0).toFixed(4)}; if (R > K.z && R < K.w && s > -.02 && s < 1.02) { vec4 z = texture2D(sil, vec2(clamp(s, .008, .992), k == 0 ? .25 : .75)); if (z.r < yas) { yas = z.r; no = floor(texelFetch(sil, ivec2(int(clamp(s, 0., .999) * ${BIN}.), k), 0).g + .5) + 2.; } } }
  }
  vec2 pd = on > .5 ? vec2(p.x, p.y * .56) : p; float px = max(length(dFdx(pd)), length(dFdy(pd))) + 1e-6; N = vec2(0.); A = 0.; L = 0.; kat(pd, .013, yas, no, tau * .8, px); kat(pd + .37, .023, yas, no, tau * 1.5, px); kat(pd + .71, .041, yas, no, tau * 3.4, px);
  // camda yürüyen iri damla ve arkasında bıraktığı su yolu
  { float w = .061, X = floor(p.x / w); vec4 h = rast(vec2(X, no * 3.7 + on)); if ((yas > .8 + 2.6 * h.w || on < .5) && h.z < yagis.x * 1.6) { float H = .86, y = mod(h.y * H + akis * (.5 + h.z), H), k = sign(akisYon + 1e-5), c = (X + .5 + (h.x - .5) * .5 + .1 * sin(p.y * 31. + h.x * 9.)) * w, e = (y - p.y) * k; vec2 d = vec2(p.x - c, p.y - y) / vec2(.0052, .0075); koy(d, 1. - yagis.y);
    if (yagis.y < .5 && e > 0. && e < .16) { float x = (p.x - c) / .0026; if (abs(x) < 1.) { float a = (1. - e / .16) * smoothstep(1., .5, abs(x)) * .75; if (a > A) { A = a; N = vec2(x * .7, 0.); L = x * x * .5; } } } } }
  float fl = on * smoothstep(2., 8., yas) * min(1., yagis.x * 1.3) * (1. - yagis.y); if (fl > 0.) { vec2 q = vec2(p.x * 26., (p.y - akis * .4) * 11.); vec2 g = vec2(gur(q) - .5, gur(q + 9.7) - .5) * fl * .55; N = mix(N + g, N, A); A = max(A, fl * .92); }      // uzun süre silinmeyen camda su perdesi
  float iz = on * smoothstep(.0, .02, yas) * smoothstep(.13, .04, yas) * step(.45, rast(floor(vec2(p.x * 90., p.y * 90.))).x)  * .22, kr = 0.;
  if (yagis.y > 0.) {
    for (int i = 0; i < 2; i++) { float b = i == 0 ? .021 : .037; vec2 q = pd / b + float(i) * 3.7, c = floor(q); vec4 h = rast(c + b * 900.); float z = t / 2.4 + h.x * 7., s = floor(z), f = fract(z) * 2.4; h = rast(c + s * 3.17 + 5.); if (f > yas && on > .5 || h.w > .3 + .5 * yagis.y) continue; vec2 d = q - c - .28 - .44 * h.xy; float l = length(d) / (.14 + .15 * h.z) * (.62 + .85 * gur(d * 15. + h.yz * 40.)); kr = max(kr, smoothstep(1., .5, l) * smoothstep(1.9, .7, f)); }
    kr = max(kr, on * .95 * smoothstep(9., 33., min(yas, 22.) + (gur(p * 8.) - .5) * 17. + (gur(p * 52.) - .5) * 14. + (gur(p * 260.) - .5) * 9.));
  }
  if (yagis.z > 0.) { vec2 q = pd / .05, c = floor(q); float z = t * 5. + rast(c).x * 9.; vec4 h = rast(c + floor(z) * 7.3); if (h.w > .84) kr = max(kr, smoothstep(1., .5, length(q - c - .3 - .4 * h.xy) / (.07 + .06 * h.z)) * (1. - fract(z)) * yagis.z); }
  if (A < .01 && iz < .01 && kr < .01) discard;
  vec3 k;
  #ifdef KOPYA
  vec2 uv = (gl_FragCoord.xy - pencere.xy) * pencere.zw; vec2 s = -N * (.35 + .65 * L) * vec2(.13 * pencere.z / pencere.w, .13); k = texture2D(kopya, clamp(uv + s, vec2(.003), vec2(.997))).rgb; k *= mix(1.04, .74, smoothstep(.45, 1., L) * step(.01, A)); k += mix(.1, .035, havaV[13].z) * smoothstep(.5, .0, length(N - vec2(-.35, .5))); float a = A;
  #else
  vec3 ust = mix(vec3(.74, .78, .81), vec3(.10, .09, .085), havaV[13].z), alt = mix(vec3(.27, .29, .30), vec3(.30, .23, .15), havaV[13].z); k = mix(ust, alt, smoothstep(-.5, .5, N.y)); k *= mix(1., .7, smoothstep(.5, 1., L)); float a = A * .62;
  #endif
  if (iz > a) { k = mix(vec3(.86, .9, .93), vec3(.32, .27, .2), havaV[13].z); a = iz; } if (kr > 0.) { a = max(a, kr); k = mix(k, mix(vec3(.79, .825, .865), vec3(.125, .11, .105), havaV[13].z), kr / a); } gl_FragColor = vec4(k, a);
}`;
export class Silecek {
  constructor(G, kopya) {
    this.f = 0; this.t = 0; this.akis = 0; this.no = [0, 0]; this.aci = A0; this.yas = new Float32Array(2 * BIN).fill(40); this.say = new Float32Array(2 * BIN); const d = this.d = new THREE.DataTexture(new Uint16Array(BIN * 2 * 4), BIN, 2, THREE.RGBAFormat, THREE.HalfFloatType); d.magFilter = d.minFilter = THREE.LinearFilter; this.kopya = null; this.kv = kopya; this.v4 = new THREE.Vector4();
    this.u = { sil: { value: d }, kopya: { value: null }, dolu: { value: DOKU.dolu }, pencere: { value: new THREE.Vector4(0, 0, 1, 1) }, havaV: { value: HV }, yagis: { value: new THREE.Vector3(1, 0, 0) }, t: { value: 0 }, akis: { value: 0 }, akisYon: { value: -1 } };
    const m = this.cam = new THREE.Mesh(clioG({ ad: ['govde'] }), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, toneMapped: false, defines: kopya ? { KOPYA: 1 } : {}, uniforms: this.u, vertexShader: 'varying vec3 vP, vN; varying vec2 vUv2; void main() { vP = position; vN = normal; vUv2 = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float akisYon;' + KIR })); m.renderOrder = 7; m.visible = false; G.add(m);
    // kollar ve lastikler: camın eğrisini izleyen dört köşe çubuklar
    this.C = []; let n = 0; const I = [], cubuk = (k, r0, r1, w0, w1, h0, h1, h2, h3, say) => { this.C.push({ k, r0, r1, w0, w1, h0, h1, h2, h3, say, n }); for (let i = 0; i < say; i++) for (let j = 0; j < 4; j++) { const a = n + i * 4 + j, b = n + i * 4 + (j + 1) % 4; I.push(a, b, a + 4, b, b + 4, a + 4); } I.push(n, n + 2, n + 1, n, n + 3, n + 2); const e = n + say * 4; I.push(e, e + 1, e + 2, e, e + 2, e + 3); n += (say + 1) * 4; };
    KOL.forEach(([, , a, b], k) => { cubuk(k, a, b, .0045, .0035, .002, .002, .017, .013, 12); cubuk(k, 0, a + (b - a) * .52, .011, .007, .016, .014, .03, .024, 7); cubuk(k, a + (b - a) * .46, a + (b - a) * .58, .010, .010, .012, .012, .026, .026, 1); });
    const g = this.g = new THREE.BufferGeometry(); this.p = new THREE.BufferAttribute(new Float32Array(3 * n), 3); this.p.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.p); g.setIndex(I); const q = this.m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#0d0e10', roughness: .6, side: THREE.DoubleSide, flatShading: true })); q.frustumCulled = false; G.add(q); this.#yerlestir();
  }
  #yerlestir() {
    const P = this.p.array, c = Math.cos(this.aci), s = Math.sin(this.aci); for (const q of this.C) { const [pu, pv] = KOL[q.k]; for (let i = 0; i <= q.say; i++) { const t = i / q.say, r = q.r0 + (q.r1 - q.r0) * t, w = q.w0 + (q.w1 - q.w0) * t, a = q.h0 + (q.h1 - q.h0) * t, b = q.h2 + (q.h3 - q.h2) * t; for (let j = 0; j < 4; j++) { const e = j === 0 || j === 3 ? -w : w, h = j < 2 ? a : b, u = pu + c * r - s * e, v = pv + s * r + c * e, x = X0 - v / KV, k = 3 * (q.n + i * 4 + j); P[k] = x + h * .42; P[k + 1] = Y.y(x, u) + h * .91; P[k + 2] = u; } } } this.p.needsUpdate = true;
  }
  // a: araç (silecek, vx), ic: içeriden mi bakılıyor, ko: Kosul
  guncelle(a, dt, ic, ko) {
    dt = Math.min(dt, .1); const cal = a.silecek && (a.motor || a.kontak); if (cal || this.f > 0) {
      const e = this.aci, f0 = this.f; this.f += dt / SURE; if (this.f >= 1) this.f = cal ? this.f % 1 : 0; this.aci = A0 + (A1 - A0) * (.5 - .5 * Math.cos(this.f * 2 * Math.PI)); if (this.f < f0 || f0 < .5 && this.f >= .5) { this.no[0]++; this.donus = (this.donus || 0) + 1; }
      const i0 = kis(Math.floor((Math.min(e, this.aci) - A0) / (A1 - A0) * BIN - .5), 0, BIN - 1), i1 = kis(Math.ceil((Math.max(e, this.aci) - A0) / (A1 - A0) * BIN - .5), 0, BIN - 1); for (let i = i0; i <= i1; i++) for (let k = 0; k < 2; k++) { this.yas[k * BIN + i] = -dt; this.say[k * BIN + i] = this.no[0] % 89; } this.#yerlestir();
    }
    const su = ko.yag / .62, kar = Math.min(1, ko.kar / .8); if (!su && !kar) { this.cam.visible = false; this.kuru = true; return; } if (this.kuru !== false) { this.kuru = false; this.yas.fill(kar ? 6 : 40); } const hiz = kar ? .55 + .7 * kar : su ** 1.4; this.u.yagis.value.set(kar ? .3 : hiz, kar, ko.dolu);
    const D = this.d.image.data, f = THREE.DataUtils.toHalfFloat; for (let i = 0; i < 2 * BIN; i++) { const y = this.yas[i] = Math.min(40, this.yas[i] + dt * hiz); D[4 * i] = f(y); D[4 * i + 1] = f(this.say[i]); } this.d.needsUpdate = true; const v = Math.abs(a.vx), h = v < 7 ? -.05 + v * .002 : Math.min(.3, (v - 7) * .035); this.akis = (this.akis + h * dt) % 860; this.u.akis.value = this.akis; this.u.akisYon.value = h; this.u.t.value = this.t = (this.t + dt) % 1000; this.cam.visible = ic;
  }
  // dış görüntüyü damlaların kırması için kopyalar (kabin çizilmeden önce çağrılır)
  kopyala(r) {
    if (!this.kv || !this.cam.visible) return; const v = r.getCurrentViewport(this.v4), w = Math.floor(v.z), h = Math.floor(v.w); if (w < 1 || h < 1) return; if (this.kopya?.image.width !== w || this.kopya.image.height !== h) { this.kopya?.dispose(); this.kopya = new THREE.FramebufferTexture(w, h); this.kopya.minFilter = this.kopya.magFilter = THREE.LinearFilter; this.u.kopya.value = this.kopya; } r.copyFramebufferToTexture(this.kopya, v); this.u.pencere.value.set(v.x, v.y, 1 / w, 1 / h);
  }
  birak() { this.d.dispose(); this.kopya?.dispose(); }
}
