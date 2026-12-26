// Blender'da hazırlanan çevre dokuları (cevre/ klasörü, üreten betikler araclar/blender/). Dosyalar bir kez indirilir; dünya her kurulduğunda
// seçili görüntü ayarının boyunda yeniden çözülür. Resimlerin ilk satırı v = 0'dır (alt kenar).
import * as THREE from '../vendor/three.module.min.js';
import { getir, dene } from './kaynak.js';
import { kayit } from './doku.js';
const ham = new Map(), al = (ad, tur) => { if (!ham.has(ad)) ham.set(ad, dene(async () => (await getir('cevre/' + ad))[tur]()).catch(e => { ham.delete(ad); throw e; })); return ham.get(ad); };
const coz = async (ad, w, h = w) => { const b = await al(ad, 'blob'), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; try { return await createImageBitmap(b, w ? { ...o, resizeWidth: w, resizeHeight: h, resizeQuality: 'high' } : o); } catch { return createImageBitmap(b); } };
const DAL = 9;                          // agac_<no>.webp dal dokularının sayısı
export const json = ad => al(ad, 'json');
// resmin noktaları (RGBA), n × n boyunda
export async function piksel(ad, n, h = n) { const b = await coz(ad, n, h), c = document.createElement('canvas'); c.width = n; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0, n, h); b.close?.(); return x.getImageData(0, 0, n, h).data; }
// veri: renk değil sayı (yüzey yönü, maske); an: eğik bakışta keskinlik; sabit: kenardan sonra tekrarlanmaz ('v': yalnız düşeyde; küçültme katmanı da olmaz)
export async function resim(ad, { veri, an = 8, sabit, w, h } = {}) {
  const t = kayit(new THREE.Texture(await coz(ad, w, h))); t.flipY = false; t.wrapS = sabit && sabit !== 'v' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.wrapT = sabit ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; if (sabit === 'v') { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } t.colorSpace = veri ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = an; t.needsUpdate = true; return t;
}
// dosyaları baştan, harita inerken aynı anda indirmeye başlar; çözme sırası gelince bekletmez
export function cevreIndir(K) {
  const v = K.zeminN ? ['', '_n'] : [''], b = ad => al(ad + '.webp', 'blob').catch(() => {}); for (const ad of [...Object.keys(BOY), ...Array.from({ length: DAL }, (_, t) => 'agac_' + t), 'agac_uzak', 'teker']) for (const e of ad === 'agac_uzak' ? ['', '_n'] : v) b(ad + e);
  b('gok'); b('oda'); for (const ad of ['esya', 'detay']) { al(ad + '.json', 'json').catch(() => {}); for (const e of ['', '_m', ...(K.zeminN ? ['_n'] : [])]) b(ad + e); } al('kabin.json', 'json').catch(() => {}); for (const e of ['', '_m', '_l', '_p', ...(K.zeminN ? ['_n', '_i'] : [])]) b('kabin' + e); b('teker_m'); if (K.ot) b('ot'); al('agac.json', 'json').catch(() => {}); al('cephe.json', 'json').then(j => { for (let q = 0; q * j.yan * j.yan < Object.keys(j.katman).length; q++) for (const e of [...v, '_m']) b(`cephe_${q}${e}`); }).catch(() => {}); al('arac.json', 'json').then(j => { for (const ad in j) for (const e of [...v, '_m', '_l']) b(`arac_${ad}${e}`); }).catch(() => {});
}
// zemin dokularının yerdeki gerçek boyu (m)
export const BOY = { asfalt: [2.2, 2.2], kaldirim: [2.4, 2.4], dokme: [3, 3], cim: [2.4, 2.4], toprak: [4, 4], kazi: [3, 3], bordur: [2, .34], beton: [4, 2] };
export async function cevreYukle(K, an) {
  const D = {}, is = [], ek = (ad, o, k = ad) => is.push(resim(ad + '.webp', o).then(t => { D[k] = t; }));
  for (const ad in BOY) { const n = BOY[ad], w = K.zemin, y = Math.max(2, Math.round(w * n[1] / n[0])), v = K.zeminN; ek(ad, { an, w, h: y }); if (v) ek(ad + '_n', { veri: true, an: Math.min(an, 4), w: v, h: Math.max(2, Math.round(v * n[1] / n[0])) }, ad + 'N'); }
  const y = K.yaprak < 512 ? { w: 1024 / 2, h: 256 } : {}, az = Math.min(an, 4); for (let t = 0; t < DAL; t++) { ek('agac_' + t, { an: az, ...y }, 'agac' + t); if (K.zeminN) ek(`agac_${t}_n`, { veri: true, an: 2 }, `agac${t}N`); }
  ek('agac_uzak', { an: 2, sabit: true }, 'agacUzak'); ek('agac_uzak_n', { veri: true, an: 1, sabit: true }, 'agacUzakN'); if (K.ot) ek('ot', { an: 2, sabit: true }); ek('gok', { an: 1, sabit: 'v', ...(K.gok ? { w: 3072 * K.gok, h: 640 * K.gok } : {}) }); is.push(al('agac.json', 'json').then(j => { D.agac = j; }));
  await Promise.all(is); return D;
}
