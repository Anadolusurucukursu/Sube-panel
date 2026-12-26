// Yazılı ve resimli düz yüzeylerin atlası: levhalar, tabelalar, duvar yazıları, şantiye perdesinin resimleri. Her atlas tek malzeme, tek ağdır.
import * as THREE from '../vendor/three.module.min.js';
import { on } from './cephe.js';
import { tuval, doku } from './doku.js';
export class Pano {
  constructor(N) { [this.c, this.x] = tuval(N); this.o = N / 1024; this.P = []; this.N = []; this.U = []; this.K = {}; }
  ciz(ad, X, Y, w, h, f) { const x = this.x; x.save(); x.scale(this.o, this.o); x.translate(X, Y); x.beginPath(); x.rect(0, 0, w, h); x.clip(); f(x, w, h); x.restore(); this.K[ad] = [X / 1024, 1 - (Y + h) / 1024, w / 1024, h / 1024]; }
  // Q: köşeler [x, kuzey, yükseklik]; W: o bölge içindeki yerleri (0-1)
  yuz(ad, Q, W, n) { const [u, v, w, h] = this.K[ad]; for (let i = 2; i < Q.length; i++) for (const j of [0, i - 1, i]) { this.P.push(Q[j][0], Q[j][2], -Q[j][1]); this.N.push(...n); this.U.push(u + (.004 + W[j][0] * .992) * w, v + (.004 + W[j][1] * .992) * h); } }
  // k yüzünün önüne, ortası u'da, w x h ölçüsünde asar; y alt kenar
  as(ad, k, u, y, w, h, e = .04) { const a = on(k, u - w / 2, e), b = on(k, u + w / 2, e); this.yuz(ad, [[...a, y], [...b, y], [...b, y + h], [...a, y + h]], [[0, 0], [1, 0], [1, 1], [0, 1]], k.n); }
  // cift: arkası çıplak metal görünen levhalar
  bitir(D, isik = 'vEmissiveMapUv.y < .531 && (vEmissiveMapUv.x > .5 || vEmissiveMapUv.y < .375)', cift = false) {
    const g = new THREE.BufferGeometry(), t = doku(this.c, { clamp: true }), m = new THREE.MeshStandardMaterial({ map: t, side: cift ? THREE.DoubleSide : THREE.FrontSide, alphaTest: .5, roughness: .5, emissive: '#fff', emissiveMap: t, emissiveIntensity: .05 }); m.defines.HAVA_LEVHA = '3.2'; m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if (havaV[0].x > .5 && (' + isik + ')) totalEmissiveRadiance *= 12.;' + (cift ? '\n if (!gl_FrontFacing) totalEmissiveRadiance = vec3(0.);' : '')); if (cift) q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if (!gl_FrontFacing) diffuseColor.rgb = vec3(.36, .38, .39);'); }; m.customProgramCacheKey = () => 'pano' + isik + cift;      // gece bina yazıları ışıklı
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); D.ekle(g, m, { golge: 'ince' });
  }
}
const YAZI = '"Barlow Semi Condensed", Arial, sans-serif';
export const metin = (x, s, X, Y, b, r, en, k = '700') => { x.fillStyle = r; x.font = `${k} ${b}px ${YAZI}`; x.textBaseline = 'middle'; x.fillText(s, X, Y, en); };
