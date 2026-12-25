// Güneş gölgeleri. Kütüphanenin tek haritalı gölgesi araçla birlikte kaydığı için titriyordu; burada dört ayrı harita var:
//   0 kendi aracımız (araçla birlikte kayar, ~5 mm)   1 trafik (her kare)   2 yakın çevre   3 uzak çevre
// 2 ve 3 yalnız duran cisimleri tutar: araç birkaç metre gidince yenilenir ve merkezi ışığın kendi eksenlerinde tam piksele oturur,
// bu yüzden duran bir gölgenin kenarı kare kare oynamaz. Okurken örnekler pikselin yerdeki izine yayılır; uzaktaki ince gölgeler de kırpışmaz.
import * as THREE from '../vendor/three.module.min.js';
import { HV } from './hava.js';
export const KATMAN = { INCE: 2, KALIN: 3, KENDI: 4, TRAFIK: 5, AYNA: 6, MASKE: 7 };      // gölge düşürenler: ince (yalnız yakın harita), kalın (uzak harita), kendi aracımız, trafik; ayna: dikiz aynalarında görünen sade dünya; maske: kabinin dünyayı örten yüzü
const V4 = THREE.Vector4, DIZI = {
  4: [[-.25, -.75], [.75, -.25], [-.75, .25], [.25, .75]], 6: [[.167, -.833], [-.833, -.5], [.5, -.167], [-.5, .167], [.833, .5], [-.167, .833]],
  9: [4, 7, 1, 5, 0, 8, 3, 6, 2].map((k, i) => [(2 * k + 1) / 9 - 1, (2 * i + 1) / 9 - 1]),
};
// bütün malzemelerin paylaştığı değerler (diziler kopyalansa da içindekiler aynı nesnedir)
const U = { golgeT: { value: [null, null, null, null] }, golgeK: { value: Array.from({ length: 4 }, () => new V4()) }, golgeD: { value: Array.from({ length: 4 }, () => new V4(1, 1, 0, 0)) }, golgeE: { value: Array.from({ length: 3 }, () => new V4()) }, golgeM: { value: [new V4(), new V4()] }, golgeC: { value: [null] } };
for (const ad of ['standard', 'physical']) Object.assign(THREE.ShaderLib[ad].uniforms, U);
const glsl = n => `
#ifndef GOLGE_YOK
uniform highp sampler2DShadow golgeT[4];
uniform vec4 golgeK[4], golgeD[4], golgeE[3], golgeM[2];
#ifdef GOLGE_KABIN
uniform sampler2D golgeC[1];
#endif
const vec2 golgeP[${n}] = vec2[${n}](${DIZI[n].map(q => `vec2(${q[0].toFixed(3)}, ${q[1].toFixed(3)})`).join(', ')});
float golgeOku(highp sampler2DShadow t, vec4 K, vec4 D, vec3 g, vec2 nb, float lb, float la) {
  vec2 b = nb * ((min(lb, D.y * ${(n * 1.1).toFixed(1)}) + D.y * .9) * K.z), a = vec2(-nb.y, nb.x) * ((min(la, D.y * 3.) + D.y * .9) * K.z), u = (g.xy - K.xy) * K.z; float z = clamp((K.w - g.z) * D.x, 0., 1.), s = 0.;
  for (int i = 0; i < ${n}; i++) s += textureLod(t, vec3(u + golgeP[i].x * a + golgeP[i].y * b, z), 0.);
  return s * ${(1 / n).toFixed(6)};
}
bool golgeIc(vec4 K, vec3 g) { vec2 u = abs((g.xy - K.xy) * K.z - .5); return max(u.x, u.y) < .5; }
float golgeHesap(vec3 n) {
  vec3 w = n * mat3(viewMatrix), p = cameraPosition - vViewPosition * mat3(viewMatrix); float e = mix(1.6, .25, smoothstep(.85, .97, w.y));      // yer gölge düşürmez, kaydırmaya gerek duymaz
  vec3 g = vec3(dot(golgeE[0].xyz, p), dot(golgeE[1].xyz, p), dot(golgeE[2].xyz, p)), h = vec3(dot(golgeE[0].xyz, w), dot(golgeE[1].xyz, w), dot(golgeE[2].xyz, w)); vec2 dx = dFdx(g.xy), dy = dFdy(g.xy);
  if (dot(dx, dx) > dot(dy, dy)) { vec2 t = dx; dx = dy; dy = t; }
  float lb = max(length(dy), 1e-5); vec2 nb = dy / lb; lb *= .58; float la = abs(dx.x * nb.y - dx.y * nb.x) * .58;
  #define GOLGE_OKU(i) golgeOku(golgeT[i], golgeK[i], golgeD[i], g + h * (golgeD[i].y * e + golgeD[i].z), nb, lb, la)
  #ifdef GOLGE_KABIN
  return texture(golgeC[0], vec2(.5)).r * (golgeIc(golgeK[0], g) ? GOLGE_OKU(0) : 1.);
  #else
  float s = 1., y = smoothstep(golgeM[0].z, golgeM[0].w, distance(g.xy, golgeM[0].xy));
  if (y < 1.) s = GOLGE_OKU(2);
  if (y > 0.) { float v = smoothstep(golgeM[1].z, golgeM[1].w, distance(g.xy, golgeM[1].xy)); s = mix(s, v < 1. ? mix(GOLGE_OKU(3), 1., v) : 1., y); }
  if (s > 0. && golgeD[1].w > 0. && golgeIc(golgeK[1], g)) s = min(s, GOLGE_OKU(1));
  #ifndef GOLGE_DIS
  if (s > 0. && golgeIc(golgeK[0], g)) s = min(s, GOLGE_OKU(0));
  #endif
  return s;
  #endif
}
#endif
`;
const ASIL = THREE.ShaderChunk.lights_pars_begin, YER = 'getDirectionalLightInfo( directionalLight, directLight );';
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(YER, YER + '\n#ifndef GOLGE_YOK\n#ifdef GOLGE_KABIN\nif ( havaV[0].z < .5 ) directLight.color *= 0.; else if ( receiveShadow ) directLight.color *= golgeHesap( nonPerturbedNormal );\n#else\nif ( receiveShadow && havaV[0].z > .5 ) directLight.color *= golgeHesap( nonPerturbedNormal );\n#endif\n#endif\n');

class Harita {                            // tek gölge haritası; kütüphanenin gölge geçişine ışık gibi verilir
  constructor(no, N, R, pay, katman) {
    const k = this.camera = new THREE.OrthographicCamera(-R, R, R, -R, 0, 1); k.matrixAutoUpdate = k.matrixWorldAutoUpdate = false; this.no = no; this.R = R; this.t = 2 * R / N; U.golgeD.value[no].set(1, this.t, .008, 1); this.pay(pay); this.maske = 0; for (const q of katman) this.maske |= 1 << q;
    const d = new THREE.DepthTexture(N, N, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.LinearFilter; d.compareFunction = THREE.LessEqualCompare; this.map = new THREE.WebGLRenderTarget(N, N, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: d });
    this.mapSize = new THREE.Vector2(N, N); this.autoUpdate = true; this.shadow = this; this.x = this.y = 1e9; this.eski = true; this.c = new THREE.Matrix4(); this.f = new THREE.Frustum(); U.golgeT.value[no] = d;
  }
  pay(p) { const uz = 2 * (this.R + p), k = this.camera; k.far = uz; k.updateProjectionMatrix(); this.D = uz / 2; U.golgeD.value[this.no].x = 1 / uz; }      // p: çemberin dışında, güneşe doğru ne kadar uzaktaki cisim gölge düşürebilir
  getFrameExtents() { return BIR; } getViewportCount() { return 1; } getViewport() { return BIR4; } getFrustum() { return this.f; }
  koy(x, y, z, otur) {                    // merkez (ışık eksenlerinde)
    if (otur) { x = Math.round(x / this.t) * this.t; y = Math.round(y / this.t) * this.t; } this.x = x; this.y = y; this.z = z; U.golgeK.value[this.no].set(x - this.R, y - this.R, .5 / this.R, z + this.D);
  }
  updateMatrices() {
    const [a, b, c] = U.golgeE.value, k = this.camera; k.matrixWorldInverse.set(a.x, a.y, a.z, -this.x, b.x, b.y, b.z, -this.y, c.x, c.y, c.z, -(this.z + this.D), 0, 0, 0, 1); k.matrixWorld.copy(k.matrixWorldInverse).invert(); this.f.setFromProjectionMatrix(this.c.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse));
  }
}
const BIR = new THREE.Vector2(1, 1), BIR4 = new V4(0, 0, 1, 1);

export class Golge {
  constructor(r, gunes, K) {
    this.r = r; const g = K.golge; this.#eksen(gunes); THREE.ShaderChunk.lights_pars_begin = ASIL + glsl(g.ornek);
    this.kendi = new Harita(0, g.kendi, 2.62, 4, [KATMAN.KENDI]); this.trafik = new Harita(1, g.trafik, g.yR, 150, [KATMAN.TRAFIK]); this.yakin = new Harita(2, g.yakin, g.yR, 150, [KATMAN.INCE]); this.uzak = new Harita(3, g.uzak, g.uR, 150, [KATMAN.KALIN]); this.L = [this.kendi, this.trafik, this.yakin, this.uzak];
    this.yakin.adim = 3.5; this.uzak.adim = 9; this.yakin.ileri = g.yR * .5; this.uzak.ileri = g.uR * .42; const m = U.golgeM.value, a = this.yakin.R - this.yakin.adim - .4, b = this.uzak.R - this.uzak.adim - 1; m[0].set(0, 0, a * .5, a); m[1].set(0, 0, b * .66, b);
    // kabinin güneş alma oranı: aracın üstündeki 12 noktanın ortalaması, zamanla yumuşatılarak tek piksele yazılır (yaprak gölgesi içeride kırpışmasın)
    this.ort = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); U.golgeC.value[0] = this.ort.texture; this.nok = Array.from({ length: 12 }, () => new V4());
    this.om = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, toneMapped: false, uniforms: { golgeT: { value: U.golgeT.value }, golgeK: { value: U.golgeK.value }, golgeD: { value: U.golgeD.value }, nok: { value: this.nok }, alfa: { value: 1 } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform highp sampler2DShadow golgeT[4]; uniform vec4 golgeK[4], golgeD[4], nok[12]; uniform float alfa; float o(highp sampler2DShadow t, vec4 K, vec4 D, vec3 g){ return textureLod(t, vec3((g.xy - K.xy) * K.z, clamp((K.w - g.z) * D.x, 0., 1.)), 0.); }
      void main(){ float s = 0.; for (int i = 0; i < 12; i++) { float q = o(golgeT[2], golgeK[2], golgeD[2], nok[i].xyz); if (golgeD[1].w > 0.) q = min(q, o(golgeT[1], golgeK[1], golgeD[1], nok[i].xyz)); s += q; } gl_FragColor = vec4(vec3(s / 12.), alfa); }` });
    const u = new THREE.BufferGeometry(); u.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const q = new THREE.Mesh(u, this.om); q.frustumCulled = false; this.os = new THREE.Scene(); this.os.add(q); this.ok = new THREE.Camera(); this.bos = new THREE.Scene(); this.kam = new THREE.Camera(); this.sifir = true;
    // kütüphane kendi gölge geçişini yapmaz; sırası gelince aşağıdaki işi yapar
    const s = r.shadowMap; s.enabled = true; s.autoUpdate = false; s.asil ??= s.render; s.render = () => { const f = this.is; this.is = null; f?.(); };
  }
  #eksen(v) { const z = v.clone().normalize(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x); [x, y, z].forEach((q, i) => U.golgeE.value[i].set(q.x, q.y, q.z, 0)); }
  // güneş yer değiştirdi: alçak güneşte uzaktaki binaların uzun gölgesi de gelsin diye haritalar uzar
  gunes(v) { this.#eksen(v); const p = Math.min(1100, 68 / Math.max(.06, v.y) + 58); for (const h of [this.trafik, this.yakin, this.uzak]) h.pay(h === this.trafik ? 150 : p); this.yenile(); }
  isikta(p) { const E = U.golgeE.value; return E.map(e => e.x * p.x + e.y * p.y + e.z * p.z); }
  yenile() { for (const h of [this.yakin, this.uzak]) h.eski = true; this.sifir = true; }
  // arac: {x, y, z} dünya konumu ve ileri yönü; nok: aracın üstündeki noktaları dünya konumuna çeviren matris
  yerlestir(p, ix, iz, govde) {
    const v = this.v ??= new THREE.Vector3(), m = U.golgeM.value, c = this.isikta(p); this.kendi.koy(c[0], c[1], c[2], false); this.trafik.koy(...this.isikta(v.set(p.x + ix * this.yakin.ileri, p.y, p.z + iz * this.yakin.ileri)), true);
    [this.yakin, this.uzak].forEach((h, i) => { const q = this.isikta(v.set(p.x + ix * h.ileri, p.y, p.z + iz * h.ileri)); m[i].x = q[0]; m[i].y = q[1]; if (h.eski || Math.hypot(q[0] - h.x, q[1] - h.y) > h.adim || Math.abs(q[2] - h.z) > 60) { h.koy(q[0], q[1], q[2], true); h.eski = false; h.ciz = true; } });
    if (govde) this.nok.forEach((q, i) => { v.set(-1.35 + (i % 4) * .85, 1.5, (i / 4 | 0) * .62 - .62).applyMatrix4(govde); const e = this.isikta(v); q.set(e[0], e[1], e[2], 0); });
  }
  ciz(sahne, kendi, trafik, trafikVar, dt = .016) {
    if (!HV[0].z && this.trafikC) { this.sifir = true; return; }      // gece ve kapalı havada güneş gölgesi yok
    const r = this.r, s = r.shadowMap, gec = (h, kok) => { s.needsUpdate = true; this.kam.layers.mask = h.maske; s.asil.call(s, [h], kok, this.kam); };
    U.golgeD.value[1].w = trafikVar ? 1 : 0;
    this.is = () => { if (kendi) gec(this.kendi, kendi); if (trafikVar || !this.trafikC) { gec(this.trafik, trafik); this.trafikC = 1; } for (const h of [this.yakin, this.uzak]) if (h.ciz) { h.ciz = false; gec(h, sahne); } };
    const e = r.getRenderTarget(); r.setRenderTarget(this.ort); r.render(this.bos, this.kam); this.om.uniforms.alfa.value = this.sifir ? 1 : 1 - Math.exp(-dt * 9); this.sifir = false; r.render(this.os, this.ok); r.setRenderTarget(e);
  }
  sil() { for (const h of this.L) { h.map.depthTexture.dispose(); h.map.dispose(); } this.ort.dispose(); this.om.dispose(); }
}
