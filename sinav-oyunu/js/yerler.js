// Güzergâh kaldırımına konan ek eşyalar: elektrik panosu, çöp konteyneri, bank ve lamba direğine asılı çöp kovası. Görüntü (dunya.js) ile çarpışma (harita.js)
// aynı listeyi kullanır. Yerler haritadan bulunur: bütünüyle kaldırımın üstünde; asfalttan, yaya yollarından, duraklardan ve öbür engellerden uzakta.
export const EK_BOY = { pano: [.2, .62], konteyner: [.72, .56], bank: [.36, .9] };      // yarım boylar: kendi x ve z yönünde
const KONUT = ['apt1', 'apt2', 'apt3', 'orange', 'balcony'], karma = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
const uzak = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - dx * t, y - ay - dy * t); };

export function ekYerler(H) {
  const W = H.W, C = W.chunk, L = [], ev = W.bld.filter(b => b.d < 45 && KONUT.includes(b.s));
  const kaldirim = (x, y) => {
    const p = H.parca.get(Math.floor(x / C) + ',' + Math.floor(y / C)); if (!p?.s) return false; const lx = (x - p.c[0]) * 100, ly = (y - p.c[1]) * 100, { v, i } = p.s;
    for (let k = 0; k < i.length; k += 3) { const a = 2 * i[k], b = 2 * i[k + 1], c = 2 * i[k + 2], d = (v[b] - v[a]) * (ly - v[a + 1]) - (v[b + 1] - v[a + 1]) * (lx - v[a]), e = (v[c] - v[b]) * (ly - v[b + 1]) - (v[c + 1] - v[b + 1]) * (lx - v[b]), f = (v[a] - v[c]) * (ly - v[c + 1]) - (v[a + 1] - v[c + 1]) * (lx - v[c]); if ((d >= 0 && e >= 0 && f >= 0) || (d <= 0 && e <= 0 && f <= 0)) return true; } return false;
  };
  const bos = (x, y, R) => {
    for (const e of H.yakin(x, y, R + 3)) { if (e.t === 0 ? Math.hypot(e.x - x, e.y - y) < e.r + R + .12 : e.t === 1 ? uzak(x, y, e.ax, e.ay, e.bx, e.by) < R : (() => { const c = Math.cos(e.th), s = Math.sin(e.th), dx = x - e.x, dy = y - e.y; return Math.hypot(Math.max(0, Math.abs(dx * c + dy * s) - e.a), Math.max(0, Math.abs(dy * c - dx * s) - e.b)) < R + .1; })()) return false; }
    for (const [a, b] of W.stops) if (Math.hypot(a - x, b - y) < 5) return false; for (const [, a, b] of L) if (Math.hypot(a - x, b - y) < 6) return false;
    for (const { p } of W.paths) for (let i = 2; i < p.length; i += 2) if (Math.abs(p[i] - x) < 9 && Math.abs(p[i + 1] - y) < 9 && uzak(x, y, p[i - 2], p[i - 1], p[i], p[i + 1]) < R + .4) return false; return true;
  };
  W.lamps.forEach(([lx, ly, th], i) => {
    const q = H.rota.izdusum(lx, ly); if (q.uzak > 24 || q.s < 30) return; const v = karma(i, 7), c = Math.cos(th), s = Math.sin(th), konut = ev.some(b => Math.hypot(b.p[0] - lx, b.p[1] - ly) < 42);
    if (v > .72) { if (konut && kaldirim(lx, ly)) L.push(['cop', lx, ly, th]); return; } const tur = v < .16 ? 'pano' : v < .34 ? konut && 'konteyner' : v < .47 && 'bank'; if (!tur) return;
    const yan = tur === 'konteyner', [ex, ez] = yan ? [EK_BOY[tur][1], EK_BOY[tur][0]] : EK_BOY[tur], R = Math.hypot(ex, ez) * .9;      // ex: yola dik, ez: yol boyunca yarım boy
    for (const u of [2.6, -2.6, 4, -4, 5.5, -5.5]) for (let d = 3; d > -.1; d -= .4) {
      const x = lx - c * d - s * u, y = ly - s * d + c * u; if (![[0, 0], [ex, ez], [ex, -ez], [-ex, ez], [-ex, -ez]].every(([a, b]) => kaldirim(x + c * a - s * b, y + s * a + c * b))) continue;
      if ([-ez, 0, ez].some(b => H.asfalt(x + c * (ex + .5) - s * b, y + s * (ex + .5) + c * b)) || !bos(x, y, R)) continue; L.push([tur, x, y, th + (yan ? Math.PI / 2 : 0)]); return;
    }
  });
  return L;
}
