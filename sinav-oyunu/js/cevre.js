// Blender'da hazırlanan çevre dokuları (cevre/ klasörü, üreten betikler araclar/blender/). Dosyalar bir kez indirilir; dünya her kurulduğunda
// seçili görüntü ayarının boyunda yeniden çözülür. Resimlerin ilk satırı v = 0'dır (alt kenar).
import * as THREE from '../vendor/three.module.min.js';
import { getir, dene } from './kaynak.js';
import { kayit } from './doku.js';
const ham = new Map(), al = (ad, tur) => { if (!ham.has(ad)) ham.set(ad, dene(async () => (await getir('cevre/' + ad))[tur]()).catch(e => { ham.delete(ad); throw e; })); return ham.get(ad); };
const coz = async (ad, w, h = w) => { const b = await al(ad, 'blob'), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; try { return await createImageBitmap(b, w ? { ...o, resizeWidth: w, resizeHeight: h, resizeQuality: 'high' } : o); } catch { return createImageBitmap(b); } };
export const json = ad => al(ad, 'json');
// resmin noktaları (RGBA), n × n boyunda
export async function piksel(ad, n) { const b = await coz(ad, n), c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0, n, n); b.close?.(); return x.getImageData(0, 0, n, n).data; }
// veri: renk değil sayı (yüzey yönü, maske); an: eğik bakışta keskinlik; sabit: kenardan sonra tekrarlanmaz
export async function resim(ad, { veri, an = 8, sabit, w, h } = {}) {
  const t = kayit(new THREE.Texture(await coz(ad, w, h))); t.flipY = false; t.wrapS = t.wrapT = sabit ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.colorSpace = veri ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = an; t.needsUpdate = true; return t;
}
// zemin dokularının yerdeki gerçek boyu (m)
export const BOY = { asfalt: [2.2, 2.2], kaldirim: [2.4, 2.4], cim: [2.4, 2.4], toprak: [4, 4], kazi: [3, 3], bordur: [2, .34], beton: [4, 2] };
export async function cevreYukle(K, an) {
  const D = {}, is = [], ek = (ad, o, k = ad) => is.push(resim(ad + '.webp', o).then(t => { D[k] = t; }));
  for (const ad in BOY) { const n = BOY[ad], w = K.zemin, y = Math.max(2, Math.round(w * n[1] / n[0])), v = K.zeminN; ek(ad, { an, w, h: y }); if (v) ek(ad + '_n', { veri: true, an: Math.min(an, 4), w: v, h: Math.max(2, Math.round(v * n[1] / n[0])) }, ad + 'N'); }
  const y = K.yaprak < 512 ? { w: 1024 / 2, h: 256 } : {}, az = Math.min(an, 4); for (let t = 0; t < 6; t++) { ek('agac_' + t, { an: az, ...y }, 'agac' + t); if (K.zeminN) ek(`agac_${t}_n`, { veri: true, an: 2 }, `agac${t}N`); }
  ek('agac_uzak', { an: 2, sabit: true }, 'agacUzak'); ek('agac_uzak_n', { veri: true, an: 1, sabit: true }, 'agacUzakN'); if (K.ot) ek('ot', { an: 2, sabit: true }); is.push(al('agac.json', 'json').then(j => { D.agac = j; }));
  await Promise.all(is); return D;
}
