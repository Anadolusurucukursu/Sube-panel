// Dosya okuma: ağdan ya da tek dosyalık çevrimdışı sürümde sayfanın içine gömülü veriden (GOMULU: yol → base64, “.gz” ekliyse sıkıştırılmış)
const TUR = { json: 'application/json', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2' };
export const cozB64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
export async function getir(yol) {
  const G = globalThis.GOMULU, z = G?.[yol + '.gz'], g = z || G?.[yol]; if (g) return new Response(z ? new Blob([cozB64(z)]).stream().pipeThrough(new DecompressionStream('gzip')) : cozB64(g), { headers: { 'content-type': TUR[yol.split('.').pop()] || 'application/octet-stream' } });
  const c = await fetch(new URL('../' + yol, import.meta.url)); if (!c.ok) throw new Error(yol + ' ' + c.status); return c;
}
// İstenen ve biten dosya sayısı: yükleme çubuğu bununla da ilerler
export const inis = { n: 0, b: 0, bitti: null };
// Bağlantı kesilirse iki kez daha dener
export async function dene(is) { inis.n++; try { for (let i = 1; ; i++) try { return await is(); } catch (e) { if (i > 2) throw e; await new Promise(q => setTimeout(q, 800 * i)); } } finally { inis.b++; inis.bitti?.(); } }
