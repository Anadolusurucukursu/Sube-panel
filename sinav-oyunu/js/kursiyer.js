// Kursiyer kayıtları: kim, ne zaman sürdü, kaç puan aldı, hangi hatayı tekrarlıyor. Yalnız bu tarayıcıda durur, hiçbir yere gönderilmez.
import { havaAdi, saatYaz } from './kosul.js';
const YER = 'sinav-oyunu-kursiyer', EN_COK = 300, GECER = 70;
const $ = q => document.querySelector(q), el = (ad, sinif, m) => { const e = document.createElement(ad); if (sinif) e.className = sinif; if (m != null) e.textContent = m; return e; };
export const sade = ad => String(ad ?? '').normalize('NFC').replace(/\s+/g, ' ').trimStart().slice(0, 40);
const anahtar = ad => sade(ad).trim().toLocaleLowerCase('tr');
const duzAd = ad => { let a = sade(ad).trim(); if (a.length > 3 && a === a.toLocaleUpperCase('tr')) a = a.toLocaleLowerCase('tr'); return a.replace(/(^|[\s-])(\p{Ll})/gu, (_, b, c) => b + c.toLocaleUpperCase('tr')); };
// aynı türden hatalar tek başlıkta toplanır; kayıtta eğitmenin okuyacağı adla yazılır
const TUR = [[/^(Sağ|Sol) sinyal vermedin: /, 'Dönüşte sinyal vermeme'], [/şerit değiştirdin/, 'Sinyalsiz şerit değiştirme'], [/sinyal vermedin/, 'Park ve duruşta sinyal vermeme'], [/^Hız sınırını/, 'Hız sınırını aşma'], [/değdin$/, 'Koniye ya da dubaya değme'], [/^Başka bir araca/, 'Başka araca çarpma'], [/^Yayaya çarptın/, 'Yayaya çarpma'], [/çarptın$/, 'Kenardaki engele çarpma'],
  [/^Yayaya yol/, 'Yayaya yol vermeme'], [/^Kırmızı ışık/, 'Kırmızı ışıkta geçme'], [/^Ters yön/, 'Ters yönde sürme'], [/^Karşı yön/, 'Karşı yöne geçme'], [/^Kaldırıma/, 'Kaldırıma çıkma'], [/kemer/i, 'Kemersiz sürme'], [/^El freni çekili/, 'El freni çekili sürme'], [/stop etti/, 'Motoru stop ettirme'], [/^Güzergâhtan/, 'Güzergâhtan çıkma'],
  [/^Far/, 'Farları yakmama'], [/^Silecek/, 'Silecekleri çalıştırmama'], [/U dönüşü|^Dönüşü bitir/, 'U dönüşü hatası'], [/^Yokuşta geri/, 'Yokuşta geri kaçırma'], [/^Yokuşta el/, 'Yokuşta el freni kullanmama'], [/^Ani fren|^Fren tepkin/, 'Ani fren hatası'], [/^Geri g/, 'Geri giderken hata'], [/fazla manevra/, 'Parkta fazla manevra']];
export const hataTuru = ad => TUR.find(q => q[0].test(ad))?.[1] || ad;

export class Defter {
  constructor() { this.ad = ''; this.L = []; this.kapali = false; this.oku(); }
  oku() { try { const q = JSON.parse(localStorage.getItem(YER) || 'null'); if (Array.isArray(q?.k)) this.L = q.k.filter(k => k && typeof k.ad === 'string' && Array.isArray(k.s)); } catch { this.kapali = true; } return this.L; }
  #yaz() { try { localStorage.setItem(YER, JSON.stringify({ v: 1, k: this.L })); this.kapali = false; } catch { this.kapali = true; } }
  bul(ad) { const q = anahtar(ad); return this.L.find(k => anahtar(k.ad) === q); }
  // kayit: {z zaman, g görev ('' tam sınav), p puan, ok geçti, sn süre, y yarıda bırakıldı, k koşul harfleri, h: [[hata, puan (-1 eleme), güzergâh metresi, saniye]]}. Önceki sınavı döndürür
  ekle(kayit, ad = this.ad) { this.oku(); let k = this.bul(ad); if (!k) this.L.push(k = { ad: duzAd(ad), s: [] }); const once = k.s.findLast(q => !q.g && !q.y); k.s.push(kayit); if (k.s.length > EN_COK) k.s.splice(0, k.s.length - EN_COK); this.#yaz(); return { ad: k.ad, once }; }
  sil(ad, z) { this.oku(); const k = this.bul(ad); if (!k) return; if (z != null) k.s = k.s.filter(q => q.z !== z); if (z == null || !k.s.length) this.L = this.L.filter(q => q !== k); this.#yaz(); }
}
// sürüşlerdeki hata türleri: kaç sürüşte yapıldı, en son kaç sürüş önce
function say(L) { const M = new Map(); L.forEach((q, i) => { const g = new Set(); for (const h of q.h) { const t = hataTuru(h[0]); let e = M.get(t); if (!e) M.set(t, e = { ad: t, n: 0, son: 0, puan: 0 }); if (!g.has(t)) { g.add(t); e.n++; } e.son = i; e.puan += h[1] < 0 ? 100 : h[1]; } }); return [...M.values()].sort((a, b) => b.n - a.n || b.puan - a.puan); }

const G = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long' }), GY = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }), SA = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' });
const gun = z => { const d = new Date(z), b = new Date(), f = Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); return f === 0 ? 'Bugün' : f === 1 ? 'Dün' : (d.getFullYear() === b.getFullYear() ? G : GY).format(d); };
const dk = s => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`, KOSUL = { g: 'gece', y: 'yağmur' };      // k: eski kayıtlardaki kısaltmalar; yenilerde w: [günün dakikası, hava]

export class Kayitlar {                   // kayıt penceresi
  constructor(defter, { cadde, gorevAdi }) {
    Object.assign(this, { d: defter, cadde, gorevAdi, secili: null, acik: false }); $('#y-kapat').onclick = () => this.kapat(); $('#y-ara').oninput = () => this.#liste(); $('#kayitlar').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); this.kapat(); } });
  }
  ac(ad) { this.once = document.activeElement; this.acik = true; this.d.oku(); $('#y-ara').value = ''; this.secili = ad && this.d.bul(ad) ? anahtar(ad) : null; $('#kayitlar').hidden = false; this.#yaz(); $('#y-kapat').focus({ preventScroll: true }); }
  kapat() { this.acik = false; $('#kayitlar').hidden = true; this.kapandi?.(); this.once?.focus?.({ preventScroll: true }); }
  #yaz() { $('#y-not').textContent = this.d.kapali ? 'Bu tarayıcı kayıt saklamaya izin vermiyor. Sayfa kapanınca kayıtlar silinir.' : 'Yalnız bu cihazın tarayıcısında durur, hiçbir yere gönderilmez.'; this.#liste(); this.#sag(); }
  sec(ad) { this.secili = ad == null ? null : anahtar(ad); this.#yaz(); $('#kayitlar').scrollTop = 0; $('#y-sag').scrollTop = 0; }
  #liste() {
    const L = this.d.L, q = anahtar($('#y-ara').value), S = [...L].sort((a, b) => (b.s.at(-1)?.z || 0) - (a.s.at(-1)?.z || 0)).filter(k => !q || anahtar(k.ad).includes(q)); $('#y-ara').hidden = L.length < 6; $('#y-govde').classList.toggle('bos', !L.length); $('#y-govde').classList.toggle('kisi', this.secili != null);
    const sat = (ad, alt, sec, f) => { const li = el('li'), b = el('button'); b.append(el('b', '', ad), el('small', '', alt)); b.setAttribute('aria-pressed', sec); b.onclick = f; li.append(b); return li; };
    $('#y-liste').replaceChildren(...(q ? [] : [sat('Bütün kursiyerler', `${L.length} kişi`, this.secili == null, () => this.sec(null))]), ...S.map(k => { const n = k.s.filter(s => !s.g), s = n.findLast(s => !s.y); return sat(k.ad, n.length ? `${n.length} sınav${s ? `, son puan ${s.p}` : ''}` : `${k.s.length} görev çalışması`, this.secili === anahtar(k.ad), () => this.sec(k.ad)); }));
    if (q && !S.length) $('#y-liste').append(el('li', 'yok', 'Bu adda kayıt yok.'));
  }
  #sag() {
    const Q = $('#y-sag'), k = this.secili != null && this.d.L.find(q => anahtar(q.ad) === this.secili); if (!this.d.L.length) { Q.replaceChildren(el('h3', '', 'Henüz kayıt yok'), el('p', '', 'Menüde adını yazıp süren herkes burada görünür: puanı, hataları ve geçmişi.')); return; }
    Q.replaceChildren(...(k ? this.#kisi(k) : this.#genel()));
  }
  #cubuk(L, m, ad, not) {                 // hata adı, kaç sürüşte yapıldığı ve payı
    const u = el('ul', 'y-hata'); for (const e of L) { const li = el('li'), c = el('i'), d = el('div'); c.style.setProperty('--p', e.n / m); d.append(el('b', '', e.ad)); const n = not?.(e); if (n) d.append(el('small', '', n)); li.append(d, el('span', '', `${e.n} / ${m} ${ad}`), c); u.append(li); } return u;
  }
  #genel() {
    const L = this.d.L, S = L.flatMap(k => k.s.filter(q => !q.g && !q.y)), M = new Map(); for (const k of L) for (const t of new Set(k.s.flatMap(q => q.h.map(h => hataTuru(h[0]))))) M.set(t, (M.get(t) || 0) + 1); const H = [...M].map(([ad, n]) => ({ ad, n })).sort((a, b) => b.n - a.n).slice(0, 10), C = [el('h3', '', 'Bütün kursiyerler'), el('p', '', `${L.length} kursiyer, ${S.length} sınav, ${S.filter(q => q.ok).length} kez geçildi`)];
    if (H.length) C.push(el('h4', '', 'En sık yapılan hatalar'), this.#cubuk(H, L.length, 'kursiyerde')); return C;
  }
  #kisi(k) {
    const S = k.s.filter(q => !q.g), B = S.filter(q => !q.y), geri = el('button', 'kucuk y-geri', 'Bütün kursiyerler'), C = [geri, el('h3', '', k.ad)]; geri.onclick = () => this.sec(null);
    C.push(el('p', '', S.length ? `${S.length} sınav, ${B.filter(q => q.ok).length} kez geçti${B.length ? `, en iyi puanı ${Math.max(...B.map(q => q.p))}` : ''}` : 'Henüz tam sınava girmedi.')); if (B.length > 1) C.push(this.#grafik(B.slice(-12)));
    const L = S.length ? S : k.s, H = say(L), birim = S.length ? 'sınavda' : 'çalışmada'; C.push(el('h4', '', S.length ? 'Sınavlarda yaptığı hatalar' : 'Yaptığı hatalar')); if (H.length) C.push(this.#cubuk(H.slice(0, 8), L.length, birim, e => { const n = L.length - 1 - e.son; return n >= 2 ? `Son ${n} ${birim} yapmadı` : e.n > 1 ? 'Tekrarlıyor' : ''; })); else C.push(el('p', '', 'Hiç hata yok.'));
    const T = new Map(); for (const q of k.s) if (q.g) { const t = T.get(q.g) || [0, 0]; t[0]++; if (q.ok) t[1]++; T.set(q.g, t); } if (T.size) { const u = el('ul', 'y-gorev'); for (const [g, [n, i]] of T) { const li = el('li'); li.append(el('b', '', this.gorevAdi(g)), el('span', '', `${n} denemede ${i} kez oldu`)); u.append(li); } C.push(el('h4', '', 'Tek görev çalışmaları'), u); }
    const u = el('ul', 'y-surus'); for (const q of [...k.s].reverse()) u.append(this.#surus(k, q)); C.push(el('h4', '', 'Bütün sürüşler'), u); const sil = el('button', 'kucuk y-sil'); this.#emin(sil, 'Bu kursiyeri sil', 'Silmek için bir kez daha bas', () => { this.d.sil(k.ad); this.sec(null); }); C.push(sil); return C;
  }
  #surus(k, q) {
    const li = el('li'), d = el('details'), s = el('summary'), a = el('div'), kos = q.w ? [saatYaz(q.w[0] / 60), havaAdi(q.w[1])?.toLocaleLowerCase('tr')].filter(Boolean) : [...(q.k || '')].map(h => KOSUL[h]).filter(Boolean), z = `${gun(q.z)} ${SA.format(q.z)}`; a.append(el('b', '', q.g ? this.gorevAdi(q.g) : 'Sınav'), el('small', '', [z, dk(q.sn) + ' dakika', ...kos].join(', '))); s.append(a, el('span', q.ok ? 'gecti' : 'kaldi', q.y ? 'yarıda bıraktı' : `${q.p} puan, ${q.g ? (q.ok ? 'oldu' : 'olmadı') : q.ok ? 'geçti' : 'kaldı'}`)); d.append(s);
    const u = el('ul'); for (const h of q.h) { const e = el('li'), g = el('div', '', h[0]); g.append(el('small', '', `${this.cadde(h[2])}, ${dk(h[3])}`)); e.append(g, el('b', '', h[1] < 0 ? 'Elendi' : '−' + h[1])); u.append(e); } if (!q.h.length) u.append(el('li', '', 'Hiç hata yok.')); const sil = el('button', 'kucuk'); this.#emin(sil, 'Bu kaydı sil', 'Silmek için bir kez daha bas', () => { this.d.sil(k.ad, q.z); if (!this.d.bul(k.ad)) this.secili = null; this.#yaz(); }); d.append(u, sil); li.append(d); return li;
  }
  #grafik(L) {                            // son sınavların puanları; çizgi: geçme puanı
    const k = el('figure', 'y-puan'), a = el('div'), c = el('i'), alt = el('figcaption'), genel = `Son ${L.length} sınavın puanları, soldan sağa`; c.style.setProperty('--p', GECER); c.textContent = `Geçme puanı ${GECER}`; a.append(c); alt.textContent = genel;
    L.forEach((q, i) => { const b = el('button', q.ok ? '' : 'az'); b.style.setProperty('--p', q.p); const m = `${gun(q.z)}: ${q.p} puan, ${q.ok ? 'geçti' : 'kaldı'}`; b.setAttribute('aria-label', m); if (i === L.length - 1) b.append(el('span', '', q.p)); b.onpointerenter = b.onfocus = () => { alt.textContent = m; }; b.onpointerleave = b.onblur = () => { alt.textContent = genel; }; a.append(b); }); k.append(a, alt); return k;
  }
  #emin(b, m, soru, f) { let t = 0; b.textContent = m; b.onclick = () => { if (t) { clearTimeout(t); t = 0; f(); return; } b.textContent = soru; b.classList.add('emin'); t = setTimeout(() => { t = 0; b.textContent = m; b.classList.remove('emin'); }, 4000); }; }
}
