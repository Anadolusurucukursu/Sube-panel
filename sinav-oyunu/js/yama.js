// Fotoğraflardan ve ekran kayıtlarından okunan sokak ayrıntıları haritaya burada işlenir: gerçekte olmayan yapı, ağaç ve araçlar kalkar; çit, duvar, yamaç,
// levha, direk, duba, boya, ağaç ve eşyalar gerçek yerlerine konur. Yolun geometrisi, sınav alanları ve trafik şeritleri değişmez. three.js'ten bağımsızdır:
// Harita kurulurken bir kez çalışır, çarpışma (harita.js) ile görüntü (sokak.js) aynı listeyi kullanır. Yerler güzergâha göredir: s ilerleme, o sağa kayma (m).
import { ordu } from './yama_ordu.js';
import { dilmenler } from './yama_dilmenler.js';
import { safa } from './yama_safa.js';
import { tasocagi } from './yama_tasocagi.js';

// eşyanın yerdeki yarım boyu [x, z] ya da yarıçapı: çarpışma için
const YER = { trafo: [1.05, 1.35], dolap: [.22, .62], saksi: [.3, .36], skont: [1.2, 3], kereste: [1.2, 1.6], molozy: 1.2, damper: [4.1, 1.2], mikser: [4.1, 1.2], konteyner: [.72, .56], kulube: [1, 1], tabela: [.12, 1.5], aynat: .06, isayak: .3, pompa: [.4, .5], blok: [.45, 1], bank: [.36, .9], bank2: [.3, .8], pano: [.2, .62],
  bbaba: .2, baba: .1, kamera: .16, bayrakd: .1, lambad: .1, projektor: .35, kafesd: .3, ahsapd: .16, dirsek: .25, mono: .35, fore: 3, mastlift: 1.2, beton: [1, .3], subar: [.6, .24], kapisiyah: [.06, 1], direk: .1, fbaca: .3 };
export const icinde = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, ay] = p[j], [bx, by] = p[i]; if ((by > y) !== (ay > y) && x < (ax - bx) * (y - by) / (ay - by) + bx) c = !c; } return c; };

export function yamala(H) {
  const W = H.W, R = H.rota; if (W.yama) return; const Z = W.yama = { cit: [], duvar: [], tepe: [], yer: [], esya: [], tel: [], levha: [], resim: [], kablo: [], yuzey: [], ada: [], engel: [] };
  const N = (s, o = 0) => { const q = R.nokta(s, o); return [q.x, q.y]; }, yon = s => R.nokta(s).th, rs = t => () => { t |= 0; t = t + 0x6D2B79F5 | 0; let q = Math.imul(t ^ t >>> 15, 1 | t); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
  // [[s, o], …] → noktalar; ters: gidişin tersine
  const sira = (L, adim = 5) => { const P = []; for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, d] = L[i], n = Math.max(1, Math.ceil(Math.max(Math.abs(c - a) / adim, Math.abs(d - b) / (adim * 2)))); for (let k = i > 1 ? 1 : 0; k <= n; k++) P.push(N(a + (c - a) * k / n, b + (d - b) * k / n)); } return P; };
  // yol solda kalacak yönde sıralı çizgi: çitin ön yüzü ve duvarın boyalı yüzü yola bakar, yamaç yolun dışına yükselir
  const iz = (L, adim) => { const P = sira(L, adim); if (L[0][1] < 0 === L.at(-1)[0] > L[0][0]) { P.reverse(); P.ters = 1; } return P; }, boyu = (h, P) => Array.isArray(h) && P.ters ? [h[1], h[0]] : h;
  const bolge = (s0, s1, o0, o1) => [...sira([[s0, o0], [s1, o0]]), ...sira([[s1, o1], [s0, o1]])];
  const X = {
    H, W, R, Z, N, yon, sira, iz, bolge, icinde, rs,
    // ---- haritadan kaldırma: p bölgesindekiler. ne: 'agac park insan levha lamba duvar'
    sil(ne, p, f = () => true) { for (const k of ne.split(' ')) { const ad = { agac: 'trees', park: 'parked', insan: 'people', levha: 'signs', lamba: 'lamps', plaka: 'plaka' }[k]; W[ad] = W[ad].filter(q => !(icinde(p, q[0], q[1]) && f(q))); } },
    yik(...L) { for (const i of L) W.bld[i] = { p: [0, 0, .01, 0, .01, .01], s: 'ozel', ad: '', f: 0, d: 1e9 }; },
    duvarSil(...L) { for (const i of L) W.walls[i] = [[], 0, 9]; },
    // ---- yapılar: haritadakinin yerine ya da yeni taban (saat yönünün tersine [[x, y], …]); çizimi KUR[ad] (nirengi.js)
    yap(i, ad, ek = {}) { const b = W.bld[i]; W.bld[i] = { ...b, s: 'ozel', ad, ...ek, p: ek.p ? ek.p.flat() : b.p }; },
    yeni(ad, p, ek = {}) { W.bld.push({ p: p.flat(), s: 'ozel', ad, f: 3, d: 30, ...ek }); },
    // ---- bitki, araç, insan
    agac(s, o, tip = 0, k = 1, boy = 1, renk) { const [x, y] = N(s, o); W.trees.push([x, y, tip, k, boy, renk]); }, agacXY(x, y, tip = 0, k = 1, boy = 1, renk) { W.trees.push([x, y, tip, k, boy, renk]); },
    park(s, o, tip = 1, renk = 0, don = 0) { const [x, y] = N(s, o); W.parked.push([x, y, yon(s) + don, tip, renk]); },
    // bölgedeki ağaçları değiştirir: f(ağaç, sıra) → [tip, ölçek, boy, renk]; null kaldırır
    degis(p, f) { let i = 0; W.trees = W.trees.flatMap(q => { if (!icinde(p, q[0], q[1])) return [q]; const y = f(q, i++); return y ? [[q[0], q[1], ...y]] : []; }); },
    // r: tohumlu rastgele. calilik: dikdörtgene serpilen n çalı ya da ağaç (T tipleri). dizi: bölgedeki kaldırım ağaçlarını K [tip, ölçek, boy katsayısı, renk] sırasıyla
    // değiştirir, her biri biraz farklı; atla: her kaçıncı ağaç kalkar
    ekici(r) { return {
      calilik(s0, s1, o0, o1, n, T = [4, 4, 2, 4, 11], k0 = .8, renk) { for (let i = 0; i < n; i++) X.agac(s0 + (s1 - s0) * r(), o0 + (o1 - o0) * r(), T[r() * T.length | 0], k0 + r() * .5, 1, renk); },
      dizi(s0, s1, o0, o1, K, atla = 0) { X.degis(bolge(s0, s1, o0, o1), (q, i) => { const [t, k, b = 1, c] = K[i % K.length]; return atla && i % atla === atla - 1 ? null : [t, k * (.92 + r() * .16), b * (.93 + r() * .14), c]; }); },
    }; },
    insan(s, o, d = 0, tur = 1) { const [x, y] = N(s, o); W.people.push([x, y, yon(s) + d, tur]); },
    // haritadaki eşyayı (levha, lamba …) 9 m içinde en yakın olduğu yerden başka yere alır
    tasi(ne, s, o, s2, o2) { const [x, y] = N(s, o), L = W[{ levha: 'signs', lamba: 'lamps', insan: 'people', park: 'parked' }[ne]]; let en = 81, k = null; for (const q of L) { const d = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (d < en) { en = d; k = q; } } if (k) [k[0], k[1]] = N(s2, o2); },
    // direkler arasında sarkan n tel; h: direkteki yükseklik
    kablo(L, h = 7.6, n = 3, sark = .8) { Z.kablo.push({ P: L.map(([s, o]) => N(s, o)), h, n, sark }); },
    // ---- çit: ad parçası L çizgisi boyunca (yalnız görüntü için bos: 1)
    cit(ad, L, boy, o = {}) { const P = o.xy ? L : o.duz ? sira(L, 5) : iz(L, 5); Z.cit.push({ ad, P, boy, ...o, h: boyu(o.h, P) }); if (!o.bos) X.hat(P, 'çit'); return P; },
    // katman dokulu duvar: yüzü yola bakar; h boy (sayı ya da çizginin iki ucunda [h0, h1]), kal kalınlık, kap [taşma, yükseklik, renk], dikme { ara, en, boy, renk }
    duvar(ad, L, h, o = {}) { const P = o.xy ? L : iz(L, o.adim || 5); Z.duvar.push({ ad, P, ...o, h: boyu(h, P) }); if (!o.bos) X.hat(P, 'duvar'); return P; },
    // yamaç: L eteği; dışa doğru [uzaklık, yükseklik] kesiti; tur: kuru, cim, toprak; uc: iki uçta alçalma payı (m)
    tepe(L, prof, o = {}) { const t = tepeKur({ P: o.xy ? L : iz(L, 4), prof, tur: 'kuru', uc: [6, 6], dalga: .12, ...o }); Z.tepe.push(t); return t; },
    yer(p, m = 's', kot = .04) { Z.yer.push({ p, m, kot }); },
    // haritanın zemini: bölgedeki kim türleri tur olur (s beton kaldırım, k taş döşeme, g çim, r kuru toprak)
    yuzey(p, tur, kim = 'g') { Z.yuzey.push({ p, tur, kim }); },
    // asfaltın üstünde yeni ada: p çokgeni m yüzeyiyle (çim) yükselir, orası artık yol sayılmaz; bordürü ayrıca çizilir
    ada(p, m = 'g', kot = .02) { const x = p.map(a => a[0]), y = p.map(a => a[1]); Z.ada.push({ p, k: [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)] }); X.yer(p, m, kot); },
    boyaSil(p) { W.marks = W.marks.filter(m => { const [a, b] = m[0] === 'P' ? m[1][0] : m; return !icinde(p, a, b); }); },
    tel(P, h) { Z.tel.push({ P, h }); },
    // ---- eşya: önü th yönüne bakar; ek: { s: [en, boy, derinlik], renk, h: zeminden yükseklik, bos: çarpışma yok, egim }
    xy(ad, x, y, th = 0, e = {}) { Z.esya.push([ad, x, y, th, e]); const b = e.bos ? null : YER[ad]; if (Array.isArray(b)) Z.engel.push(['k', x, y, th, b[0] * (e.s?.[0] || 1), b[1] * (e.s?.[2] || 1), 'engel']); else if (b) Z.engel.push(['d', x, y, b, b < .5 ? 'direk' : 'engel']); },
    esya(ad, s, o, d = 0, e) { const [x, y] = N(s, o); X.xy(ad, x, y, yon(s) + d, e); },
    // levha: 2. pano atlasındaki resim (sokak.js), w x h (m), alt kenarı z yüksekliğinde; d: baktığı yön, gidişe göre. direk: 0 yok, 1 ince, 2 kalın
    levha(ad, s, o, d, w, h, z, e = {}) { const [x, y] = N(s, o); X.levhaXY(ad, x, y, yon(s) + d, w, h, z, e); },
    levhaXY(ad, x, y, th, w, h, z, e = {}) { Z.levha.push({ ad, x, y, th, w, h, z, direk: 1, ...e }); if (e.direk !== 0) Z.engel.push(['d', x, y, .05, 'levha']); },
    // haritanın kendi levhaları: LEVHA (doku.js) adları, h direk boyu
    isaret(ad, s, o, d = Math.PI, h = 2.3) { const [x, y] = N(s, o); W.signs.push([x, y, yon(s) + d, ad, h]); },
    // çizgi boyunca asılan resimler, yoldan bakınca soldan sağa: R [[ad, en], …] (ad boşsa boşluk), y0..y1 yerden yükseklik
    resim(P, R, y0, y1, e) { Z.resim.push({ P, R, y0, y1, e }); },
    hat(P, tur) { for (let i = 1; i < P.length; i++) Z.engel.push(['c', P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], tur]); },
    // ---- yol boyası: çizgi [s0, o0, s1, o1], en, renk (0 beyaz, 1 sarı, 2 kırmızı); çokgen iki yanı eşit sayıda nokta
    boya(s0, o0, s1, o1, en = .15, c = 0) { const P = sira([[s0, o0], [s1, o1]], 6); for (let i = 1; i < P.length; i++) W.marks.push([...P[i - 1], ...P[i], en, c]); },
    bordur(P, y = 0) { W.curbs.push({ p: P.flat(), y }); },
    duba(s, o) { W.posts.push(N(s, o)); }, koni(s, o) { W.cones.push(N(s, o)); },
    // turuncu dubalı, sarı taralı cep: kaldırım kenarı ok, iç kenar oi; ters: dubaların sık olduğu uç
    cep(s0, s1, oi, ok, { capraz = 1, duba = 1 } = {}) {
      const e = .13, b = (a, c, d, f) => X.boya(a, c, d, f, e, 1); b(s0, oi, s1, oi); b(s0, oi, s0, ok); b(s1, oi, s1, ok); b(s0, ok, s1, ok); b(s0, oi, s1, ok); if (capraz > 1) b(s0, ok, s1, oi); const u = Math.sign(ok - oi), g = Math.abs(ok - oi);
      if (duba) for (const [s, o] of [[s0 + .1, oi], [s1 - .1, oi], [s1 - .1, oi + u * g * .56], [s1 - .1, ok - u * .1], [s0 + .1, ok - u * .1]]) X.duba(s, o);
    },
  };
  ordu(X); dilmenler(X); safa(X); tasocagi(X);
  for (const t of Z.tepe) if (!t.bos) X.hat(t.P, 'duvar');
}

// ---- yamaçlar: P eteği boyunca sağa doğru yükselen kesit
function tepeKur(t) {
  const P = t.P, L = t.L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); t.boy = L.at(-1); const g = t.en = t.prof.at(-1)[0], x = P.map(q => q[0]), y = P.map(q => q[1]); t.kutu = [Math.min(...x) - g, Math.min(...y) - g, Math.max(...x) + g, Math.max(...y) + g]; return t;
}
const yum = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
// kesitin c uzaklığındaki yüksekliği, s: eteğin boyunca yer
export function kesit(t, s, c, x, y) {
  const p = t.prof; let z = p.at(-1)[1]; for (let i = 1; i < p.length; i++) if (c <= p[i][0]) { const u = yum((c - p[i - 1][0]) / (p[i][0] - p[i - 1][0] || 1)); z = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u; break; }
  const f = Math.min(t.uc[0] ? yum(s / t.uc[0]) : 1, t.uc[1] ? yum((t.boy - s) / t.uc[1]) : 1); return Math.max(0, z * f * (1 + t.dalga * (Math.sin(x * .9 + y * .37) * .8 + Math.sin(y * 1.27 - x * .5) * .6 + Math.sin(x * 2.3 + y * 2.9) * .4)));
}
// eteğin s metresindeki nokta ve yamacın yükseldiği yön: [x, y, nx, ny]
export function tepeNokta(t, s) {
  const { P, L } = t; let i = 1; while (i < P.length - 1 && L[i] < s) i++; const u = Math.min(1, Math.max(0, (s - L[i - 1]) / (L[i] - L[i - 1] || 1))), n = j => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l]; }, [p, q] = [n(i - 1), n(i)], x = p[0] + (q[0] - p[0]) * u, y = p[1] + (q[1] - p[1]) * u, l = Math.hypot(x, y) || 1;
  return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * u, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u, x / l, y / l];
}
// (x, y) noktasında yamaçların zeminden yüksekliği
// yükseltilmiş döşemeler (set, teras): kot > .5 olan alanın içindeki yükseklik
export const terasYuk = (L, x, y) => { let k = 0; for (const t of L) if (t.kot > .5 && t.kot > k && icinde(t.p, x, y)) k = t.kot; return k; };
export function tepeYuk(L, x, y) {
  let en = 0; for (const t of L) {
    const [x0, y0, x1, y1] = t.kutu; if (x < x0 || x > x1 || y < y0 || y > y1) continue; const P = t.P; let d2 = 1e18, c = -1, s = 0;
    for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], dx = P[i][0] - ax, dy = P[i][1] - ay, l = Math.hypot(dx, dy) || 1, u = ((x - ax) * dx + (y - ay) * dy) / (l * l), k = Math.min(1, Math.max(0, u)), qx = x - ax - dx * k, qy = y - ay - dy * k, d = qx * qx + qy * qy; if (d < d2) { d2 = d; c = ((x - ax) * dy - (y - ay) * dx) / l; s = u !== k ? (i === 1 && u < 0) || (i === P.length - 1 && u > 1) ? -1 : t.L[i - 1] + l * k : t.L[i - 1] + l * k; } }
    if (c < 0 || s < 0) continue; c = Math.max(c, Math.sqrt(d2) * .999); if (c > t.en) continue; en = Math.max(en, kesit(t, s, c, x, y));
  } return en;
}
