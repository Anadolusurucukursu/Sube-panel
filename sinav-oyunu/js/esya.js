// Blender'da modellenip boyanan sokak ve çatı eşyaları (cevre/esya*, üreten betik araclar/blender/esya.py): lamba, trafik ışığı, levha direği, durak, konteyner,
// çöp kovası, pano, bank, bariyer, iş makinesi, çadır; çatıda güneş enerjisi, çanak anten, baca, su deposu, soğutma grubu; cephede klima; kafes enerji direği.
// İkinci takım (cevre/detay*, detay.py): çit ve korkuluklar, sac perde, kapılar, direkler, trafo, vinç, kazık makinesi, kamyonlar, budanmış bitkiler.
// Kıpırdamayan eşyalar bulundukları karede tek ağda birleşir: çizim sayısı eşya türüyle değil, görünen kare sayısıyla artar.
import * as THREE from '../vendor/three.module.min.js';
import { cozB64 } from './kaynak.js';
import { json, resim } from './cevre.js';
import { LAMBA } from './hava.js';
// takım: [kare boyu (m), görünme uzaklığı, gölge, aynada görünür mü]
const TAKIM = { iri: [320, K => K.ince * 1.5, true, true], direk: [320, K => K.ince * 1.4, 'ince', true], yakin: [140, K => Math.min(150, K.ince * .6), 'ince', true], cati: [240, K => K.ince * .9, false, false], ufak: [140, K => Math.min(170, K.ince * .6), false, false], pilon: [4000, () => 0, false, true], cam: [320, K => K.ince, false, true], cit: [140, K => K.ince * .95, 'ince', true], bitki: [120, K => Math.min(170, K.ince * .6), 'ince', true], makine: [420, K => K.ince * 4, true, true] };
const TUR = { lamba: 'direk', levhad: 'direk', levhar: 'direk', isikkafa: 'direk', isikdirek: 'direk', isikmast: 'direk', isikkiris: 'direk', durak: 'iri', kazici: 'iri', cadir: 'iri', semsiye: 'iri', konteyner: 'iri', kulube: 'iri', beton: 'iri', subar: 'iri', pilon: 'pilon', durakcam: 'cam', cop: 'yakin', pano: 'yakin', bank: 'yakin', baba: 'yakin', masa: 'yakin', sandalye: 'yakin', klima: 'yakin', gunes: 'cati', baca: 'cati', depo: 'cati', sogutma: 'cati', canak: 'ufak', mantar: 'ufak', anten: 'ufak' };
for (const [t, L] of Object.entries({ cit: 'kivrik halka sivri panelk siyahcit dikenli duzensiz renkli yayacit bejkork borukork paskork telcit betontel tasayak', iri: 'sac sacpas perde yesiltel cimcit kapigri kapibar kapisiyah bariyerkol trafo skont kereste molozy damper mikser tabela salincak fbaca blok', yakin: 'dolap saksi bbaba menhol izgara cukur bank2 aynat isayak destek pompa yaprakyer', bitki: 'top pampas lavanta', direk: 'lambad kamera bayrakd bayrak flama kafesd ahsapd dirsek', makine: 'gezer fore mastlift projektor mono' })) for (const ad of L.split(' ')) TUR[ad] = t;
const ag = {}, cozulen = [];
function coz(j, set) {                   // yer 1/olcek m, yön ve doku adresi tam sayı; buyut: küçültülerek saklananların gerçek boyu
  const P = new Int16Array(cozB64(j.P)), N = new Int8Array(cozB64(j.N)), U = new Uint16Array(cozB64(j.U)), al = (a, n, b, s) => a.subarray(b * n, (b + s) * n);
  for (const { ad, bas, say, I } of j.grup) ag[ad] = { set, P: Float32Array.from(al(P, 3, bas, say), q => q / j.olcek * (j.buyut?.[ad] || 1)), N: al(N, 3, bas, say), U: al(U, 2, bas, say), I: new Uint16Array(cozB64(I)), n: say }; cozulen[set] = j;
}

export class Esya {
  static async kur(D) {
    const K = D.K, o = { sabit: true, w: K.model }, T = await Promise.all(['esya', 'detay'].map(ad => Promise.all([json(ad + '.json'), resim(ad + '.webp', { ...o, an: Math.min(D.an, 4) }), K.zeminN ? resim(ad + '_n.webp', { ...o, veri: true, an: 2 }) : null, resim(ad + '_m.webp', { ...o, veri: true, an: 2 })]))); T.forEach(([j], i) => { if (cozulen[i] !== j) coz(j, i); }); return new Esya(D, T);
  }
  constructor(D, T) {
    this.D = D; this.L = new Map(); this.sayi = {}; this.M = T.map(([, map, yon, pm]) => this.#boya(D, map, yon, pm)); this.m = this.M[0]; this.cam = new THREE.MeshStandardMaterial({ color: '#c4d6d3', roughness: .06, transparent: true, opacity: .2, depthWrite: false });
  }
  #boya(D, map, yon, pm) {
    const m = new THREE.MeshStandardMaterial({ map, normalMap: yon, roughnessMap: pm, roughness: 1, metalness: 1, vertexColors: true });
    m.onBeforeCompile = s => {
      s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * texelRoughness.b;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n if (havaV[0].x > .5) totalEmissiveRadiance += texelRoughness.r > .9 ? vec3(${LAMBA}) * 4. : texelRoughness.r * diffuseColor.rgb * 1.4;      // gece: lamba camı, durağın reklam panosu`);
    }; m.customProgramCacheKey = () => 'esya'; D.islat(m, .78, .5); return m;
  }
  // ad eşyası (x, y) noktasında, tabanı h yüksekliğinde; th: önünün baktığı yön, s: [en, boy, derinlik] ölçeği, renk: boyasıyla çarpılan renk,
  // egim: z yönünde metre başına yükselme (yokuştaki çit)
  koy(ad, x, y, h, th = 0, s = null, renk = null, egim = 0) {
    this.sayi[ad] = (this.sayi[ad] || 0) + 1; const t = TUR[ad], kare = TAKIM[t][0], k = t + ' ' + ag[ad].set + ' ' + Math.floor(x / kare) + ' ' + Math.floor(y / kare); let L = this.L.get(k); if (!L) this.L.set(k, L = []); L.push([ag[ad], x, h, -y, Math.cos(th), Math.sin(th), s, renk && new THREE.Color(renk), egim]);
  }
  // çit, perde, korkuluk: boy metrelik parçalar P [[x, y], …] çizgisi boyunca uç uca. Ön yüz gidişin solundadır; h: zeminden yükseklik (sayı ya da boya göre işlev), son: bitişteki dikme
  dizi(ad, P, boy, { h = 0, s = [1, 1], renk = null, son = null, atla = null, zemin } = {}) {
    const H = this.D.H, L = [0], yer = zemin || ((x, y) => H.h(x, y)), yk = typeof h === 'function' ? h : () => h; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = L.at(-1), n = Math.max(1, Math.round(T / boy)); let j = 1;
    const nok = m => { while (j < L.length - 1 && L[j] < m) j++; const t = (m - L[j - 1]) / (L[j] - L[j - 1] || 1), x = P[j - 1][0] + (P[j][0] - P[j - 1][0]) * t, y = P[j - 1][1] + (P[j][1] - P[j - 1][1]) * t; return [x, y, yer(x, y) + yk(m, T)]; }; let a = nok(0);
    for (let i = 0; i < n; i++) { const b = nok(T * (i + 1) / n), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l > .05 && !atla?.(i, n)) this.koy(ad, a[0], a[1], a[2], Math.atan2(dx, -dy), [s[0], s[1], l / boy], typeof renk === 'function' ? renk(i, n) : renk, (b[2] - a[2]) / l); if (i === n - 1 && son) this.koy(son, b[0], b[1], b[2], Math.atan2(dx, -dy)); a = b; } return n;
  }
  // tek başına duran ağ (devrilen duba ve koniler için)
  tek(ad) { return this.#ag([[ag[ad], 0, 0, 0, 1, 0, null, null, 0]]); }
  #ag(L) {
    let nv = 0, ni = 0; for (const [a] of L) { nv += a.n; ni += a.I.length; } const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), U = new Uint16Array(nv * 2), C = new Uint8Array(nv * 4).fill(255), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, i = 0;
    for (const [a, x, y, z, c, s, o, r, eg] of L) {
      const sx = o ? o[0] : 1, sy = o ? o[1] : 1, sz = o ? o[2] : 1; for (const k of a.I) I[i++] = v + k; U.set(a.U, v * 2);
      for (let k = 0; k < a.n; k++, v++) {
        const px = a.P[3 * k] * sx, pz = a.P[3 * k + 2] * sz, nx = a.N[3 * k] / sx, ny = a.N[3 * k + 1] / sy, nz = a.N[3 * k + 2] / sz, l = 127 / (Math.hypot(nx, ny, nz) || 1);
        P[3 * v] = x + c * px + s * pz; P[3 * v + 1] = y + a.P[3 * k + 1] * sy + eg * pz; P[3 * v + 2] = z - s * px + c * pz; N[4 * v] = (c * nx + s * nz) * l; N[4 * v + 1] = ny * l; N[4 * v + 2] = (c * nz - s * nx) * l; if (r) { C[4 * v] = r.r * 255; C[4 * v + 1] = r.g * 255; C[4 * v + 2] = r.b * 255; }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
  }
  bitir() { let n = 0; for (const [k, L] of this.L) { const [t, set] = k.split(' '), [, uz, golge, ayna] = TAKIM[t], g = this.#ag(L); n += g.index.count / 3; this.D.ekle(g, t === 'cam' ? this.cam : this.M[set], { golge, uzak: uz(this.D.K), ayna: ayna && (t !== 'yakin' || this.D.K.aynaKare > 2) }); } this.say = [this.L.size, n]; this.L = null; }
}

// Çatı eşyaları: binanın kendi sayı dizisine dokunmadan, yerine göre seçilir. p: çatı çokgeni, h: çatı düzlemi, bos(x, y): merdiven evinin dışında mı
const icinde = (p, x, y, pay) => { let c = false, en = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, ay] = p[j], [bx, by] = p[i], dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); en = Math.min(en, Math.hypot(x - ax - dx * t, y - ay - dy * t)); if ((by > y) !== (ay > y) && x < dx * (y - by) / dy + bx) c = !c; } return c && en > pay; };
export function catiEsya(E, p, h, r, { konut, uzak, th, bos, dolu }) {
  const X = p.map(q => q[0]), Y = p.map(q => q[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), D = [...dolu], yer = R => { for (let i = 0; i < 14; i++) { const x = x0 + (x1 - x0) * r(), y = y0 + (y1 - y0) * r(); if (icinde(p, x, y, R + .35) && bos(x, y, R) && D.every(d => Math.hypot(d[0] - x, d[1] - y) > d[2] + R)) { D.push([x, y, R]); return [x, y]; } } return null; }, koy = (ad, R, a, s) => { const q = yer(R); if (q) E.koy(ad, q[0], q[1], h, a, s); };
  if (konut) {
    for (let i = r() < .5 ? 1 + (r() < .4) : 0; i > 0; i--) koy('gunes', 1.3, -1.57 + (r() - .5) * .3); if (r() < .16) koy('depo', .8, r() * 6);
    if (uzak < 130) { for (let i = 1 + r() * 3 | 0; i > 0; i--) koy('canak', .55, -1.22 + (r() - .5) * .12); if (r() < .4) koy('anten', .6, r() * 6, [1, .8 + r() * .5, 1]); if (r() < .7) koy('mantar', .3, 0); }
  } else { for (let i = 1 + r() * 2.6 | 0; i > 0; i--) koy('sogutma', 1.7, th + (r() < .5 ? Math.PI : 0)); if (uzak < 130) for (let i = r() * 4 | 0; i > 0; i--) koy('mantar', .4, 0, [1.5, 1.5, 1.5]); }
}
