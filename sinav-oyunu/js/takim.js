// Direksiyon seti: USB direksiyon, pedal, vites kolu, el freni, kontak, kemer ve düğmeler. Okuma, öğrenme ve kayıt buradadır; ekranını kurulum.js çizer. three.js'ten ve sayfadan bağımsızdır.
// Tarayıcı her aleti eksen (−1..1) ve düğme (0..1) listesi olarak verir. Hangi eksenin ne olduğu alete göre değiştiği için bir kez kurulumda öğrenilir, sonra hatırlanır.
const kis = (v, a, b) => v < a ? a : v > b ? b : v, KAYIT = 'sinav-oyunu-takim', TAM = 486;   // TAM: Clio direksiyonunun ortadan sona dönüşü (derece)
export const TURLAR = [270, 540, 900, 1080];
// kol: çekili ya da takılı kaldıkça açık sayılabilen işler (el freni kolu, kemer tokası); tut: yalnız basılıyken çalışan işler
export const ISLER = [
  { id: 'dir', ad: 'Direksiyon', tur: 'dir' }, { id: 'gaz', ad: 'Gaz', tur: 'pedal' }, { id: 'fren', ad: 'Fren', tur: 'pedal' }, { id: 'kav', ad: 'Debriyaj', tur: 'pedal' }, { id: 'efren', ad: 'Eğitmen freni', tur: 'pedal' },
  { id: 'v1', ad: '1. vites', tur: 'vites' }, { id: 'v2', ad: '2. vites', tur: 'vites' }, { id: 'v3', ad: '3. vites', tur: 'vites' }, { id: 'v4', ad: '4. vites', tur: 'vites' }, { id: 'v5', ad: '5. vites', tur: 'vites' }, { id: 'vR', ad: 'Geri vites', tur: 'vites' },
  { id: 'art', ad: 'Vites artır', tur: 'is' }, { id: 'azalt', ad: 'Vites azalt', tur: 'is' }, { id: 'elf', ad: 'El freni', tur: 'is', kol: 1 }, { id: 'sol', ad: 'Sol sinyal', tur: 'is', kol: 1 }, { id: 'sag', ad: 'Sağ sinyal', tur: 'is', kol: 1 }, { id: 'kontak', ad: 'Kontak', tur: 'is', kol: 1 }, { id: 'kemer', ad: 'Emniyet kemeri', tur: 'is', kol: 1 }, { id: 'dortlu', ad: 'Dörtlü flaşör', tur: 'is', kol: 1 },
  { id: 'korna', ad: 'Korna', tur: 'is' }, { id: 'kamera', ad: 'İçeriden / dışarıdan', tur: 'is' }, { id: 'bsol', ad: 'Sola bak', tur: 'is', tut: 1 }, { id: 'bsag', ad: 'Sağa bak', tur: 'is', tut: 1 }, { id: 'arka', ad: 'Arkaya bak', tur: 'is', tut: 1 }, { id: 'dur', ad: 'Duraklat', tur: 'is' },
  { id: 'eon', ad: 'Eğitmen: öndeki araç dursun', tur: 'is' }, { id: 'eamb', ad: 'Eğitmen: ambulans gelsin', tur: 'is' }];
const AD = new Map(ISLER.map(q => [q.id, q])), DIJITAL = ISLER.filter(q => q.tur === 'is' || q.tur === 'vites'), VITES = { v1: 1, v2: 2, v3: 3, v4: 4, v5: 5, vR: -1 };
export const isAdi = id => AD.get(id)?.ad || id;
// Direksiyonun ortadan uca oranı (u: −1 sağ, +1 sol) → oyundaki direksiyon açısı. 900 ve 1080 derecelik setlerde birebire yakındır; az dönen setlerde orta yumuşak, uç hızlıdır, böylece park manevrası yine tam kırılır
export const egri = (u, tur) => { const k = kis(tur / 2 / TAM * 1.15, .38, 1), m = Math.abs(u); return Math.sign(u) * TAM * (k * m + (1 - k) * m ** 2.2); };
const sayi = v => typeof v === 'number' && Number.isFinite(v), sapka = x => Math.abs(x) > 1.05;   // yön tuşu (POV) boştayken aralık dışı bir değer verir
// kaynak: {c, e, a, b} eksen (a boşta, b basılı) | {c, d} düğme | {c, h, y} yön tuşu | {k} klavye tuşu
const gecerli = k => !!k && (typeof k.k === 'string' || typeof k.c === 'string' && (sayi(k.d) || sayi(k.h) && sayi(k.y) || sayi(k.e) && sayi(k.a) && sayi(k.b) && k.a !== k.b));
export const ayni = (p, q) => !!p && !!q && (p.k || q.k ? p.k === q.k : p.c === q.c && (p.d != null ? p.d === q.d : p.h != null ? p.h === q.h && Math.abs(p.y - q.y) < .12 : p.e != null && p.e === q.e && (p.b - p.a) * (q.b - q.a) > 0));

export class Takim {
  constructor(oku = () => navigator.getGamepads?.() || []) { this.okuyucu = oku; this.es = {}; this.tur = 900; this.tus = new Set(); this.yasak = this.vardi = this.koptu = false; this.gor = new Map(); this.M = new Map(); this.acik = {}; this.yeni = new Set(); this.biten = new Set(); this.u = this.us = this.uv = 0; this.v = { aci: null, gaz: 0, fren: 0, kav: 0, efren: 0, vites: null }; this.yukle(); }
  yukle() {
    try { const k = JSON.parse(globalThis.localStorage?.getItem(KAYIT) || 'null'); if (!k?.es) return; for (const q of ISLER) { const e = k.es[q.id]; if (q.tur === 'dir' ? e && typeof e.c === 'string' && [e.i, e.sol, e.orta, e.sag].every(sayi) && (e.sol - e.orta) * (e.sag - e.orta) < 0 : gecerli(e)) this.es[q.id] = e; } if (TURLAR.includes(k.tur)) this.tur = k.tur; } catch { /* kayıt yok ya da bozuk */ }
  }
  kaydet() { try { globalThis.localStorage?.setItem(KAYIT, JSON.stringify({ es: this.es, tur: this.tur })); } catch { /* depolama kapalı olabilir */ } }
  sil() { this.es = {}; this.tur = 900; this.acik = {}; this.vardi = this.koptu = false; this.v = { aci: null, gaz: 0, fren: 0, kav: 0, efren: 0, vites: null }; this.kaydet(); }
  get dolu() { return Object.keys(this.es).length > 0; }
  get kolVites() { return Object.keys(VITES).some(k => this.es[k]); }
  get sirali() { return !!(this.es.art || this.es.azalt); }
  get debriyaj() { const k = this.es.kav; return !!k && (!!k.k || this.M.has(k.c)); }
  // takılı aletler; aynı addan iki tane varsa ikincisine numara verilir
  aletler() {
    let L = []; try { L = [...this.okuyucu()].filter(p => p && p.connected !== false); this.yasak = false; } catch { this.yasak = true; }
    const say = {}; return L.map(p => { const n = say[p.id] = (say[p.id] || 0) + 1; return { c: n > 1 ? `${p.id} #${n}` : p.id, p }; });
  }
  tara() {
    const M = new Map(); for (const { c, p } of this.aletler()) { M.set(c, p); let g = this.gor.get(c); if (!g) this.gor.set(c, g = { ilk: [...p.axes], oynadi: new Set() }); for (let i = 0; i < p.axes.length; i++) if (Math.abs(p.axes[i] - g.ilk[i]) > .01) g.oynadi.add(i); }
    for (const c of this.gor.keys()) if (!M.has(c)) this.gor.delete(c); this.M = M; return M;
  }
  // kaynağın değeri 0..1; alet takılı değilse null
  deger(k) {
    if (!k) return null; if (k.k) return this.tus.has(k.k) ? 1 : 0; const p = this.M.get(k.c); if (!p) return null;
    if (k.d != null) { const b = p.buttons[k.d]; return b ? b.value || +b.pressed : null; }
    const x = p.axes[k.e ?? k.h]; if (x == null) return null; if (k.h != null) return Math.abs(x - k.y) < .12 ? 1 : 0;
    const g = this.gor.get(k.c); if (g && !g.oynadi.has(k.e) && Math.abs(g.ilk[k.e] - k.a) > .15 * Math.abs(k.b - k.a)) return 0;   // alet kıpırdayana dek tarayıcı pedalı yarı basılı gösterebilir
    return kis((x - k.a) / (k.b - k.a), 0, 1);
  }
  oran(d = this.es.dir) { const p = d && this.M.get(d.c); if (!p) return null; const y = p.axes[d.i] - d.orta, sol = d.sol - d.orta; return kis(y * sol > 0 ? y / sol : -y / (d.sag - d.orta), -1, 1); }
  // her adımda bir kez: açı, pedallar, vites kolunun yeri, yeni basılan (yeni) ve bırakılan (biten) düğmeler
  al(dt = 1 / 60) {
    this.tara(); const E = this.es, V = this.v, u = this.oran(); this.yeni.clear(); this.biten.clear(); if (this.vardi && u == null) this.koptu = true; this.vardi = u != null;
    if (u == null) V.aci = null; else { V.aci = egri(this.#duzelt(u, dt), this.tur); }
    for (const q of ['gaz', 'fren', 'kav', 'efren']) V[q] = kis(((this.deger(E[q]) || 0) - .04) / .92, 0, 1);
    for (const { id } of DIJITAL) if (E[id]) { const o = !!this.acik[id], n = (this.deger(E[id]) || 0) > (o ? .35 : .55); if (n && !o) this.yeni.add(id); if (!n && o) this.biten.add(id); this.acik[id] = n; } else this.acik[id] = false;
    V.vites = null; if (this.kolVites) { V.vites = 0; for (const k in VITES) if (this.acik[k]) V.vites = VITES[k]; } return this;
  }
  // Titreyen (eski potansiyometreli) direksiyonda ölçü yumuşatılır: el yavaşken çok, hızlıyken az. Titreme miktarı (g) kurulumda ölçülür; titremeyen sette gecikme olmaz
  #duzelt(u, dt) {
    const g = (this.es.dir.g || 0) * 2 / Math.abs(this.es.dir.sol - this.es.dir.sag); if (g < .0012 || Math.abs(u - this.us) > .25) { this.us = u; this.uv = 0; } else { this.uv += ((u - this.us) / dt - this.uv) * Math.min(1, dt * 6); this.us += (u - this.us) / (1 + 1 / (6.283 * (1.6 + 16 * Math.abs(this.uv)) * dt)); }
    if (Math.abs(this.us - this.u) > Math.max(6e-4, g * .5)) this.u = this.us; return this.u;
  }
  kullanir(p) { for (const k in this.es) { const c = this.es[k].c; if (c && (c === p.id || c.startsWith(p.id + ' #'))) return true; } return false; }
  // klavye tuşu bir işe atanmışsa oyunun kendi tuşlarına gitmez
  tusBas(k) { const v = Object.values(this.es).some(e => e.k === k); if (v) this.tus.add(k); return v; }
  tusBirak(k) { this.tus.delete(k); }
  ata(id, k) { for (const q in this.es) if (q !== id && ayni(this.es[q], k)) delete this.es[q]; this.es[id] = k; this.acik[id] = false; }
}

// Kurulumda sıradaki hareketi bekler: hangi eksen döndü, hangi pedala basıldı, hangi düğme kullanıldı. adim() iş bitince kaynağı, bitmediyse null verir; oran: çubuk için 0..1
export class Ogren {
  constructor(T) { this.T = T; this.is = null; this.oran = 0; }
  // is: 'sol' | 'sag' | 'orta' | 'pedal' | 'dugme' | 'vites'; dir: öğrenilmiş direksiyon ekseni, dolu: başka işe ayrılmış eksenler
  basla(is, { dir = null, dolu = [] } = {}) { this.is = is; this.dir = dir; this.dolu = dolu; this.oran = 0; this.tab = new Map(); this.aday = null; this.tus = null; }
  dur() { this.is = null; this.oran = 0; }
  tusOl(k, basili) { if (this.is !== 'dugme' && this.is !== 'vites') return false; if (basili) { if (!this.aday) this.aday = { k: { k }, t: 0, basili: true }; } else if (this.aday?.k.k === k) this.aday.basili = false; return true; }
  adim(dt) {
    if (!this.is) return null; const M = this.T.tara(); this.oran = 0;
    for (const [c, p] of M) {
      let q = this.tab.get(c); if (!q) this.tab.set(c, q = { x0: [...p.axes], son: [...p.axes], x: [...p.axes], lo: [...p.axes], hi: [...p.axes], uc: [...p.axes], sabit: p.axes.map(() => 0), gor: new Set(this.T.gor.get(c)?.oynadi), b: p.buttons.map(b => b.value || +b.pressed) });
      for (let i = 0; i < p.axes.length; i++) {
        const x = p.axes[i]; if (x !== q.son[i] && !q.gor.has(i)) { q.gor.add(i); if (q.son[i] === 0 && Math.abs(x) > .5 && !sapka(x)) q.x0[i] = q.uc[i] = x; }       // aletten gelen ilk bilgi: 0 gerçek değer değildi
        q.x[i] = x; if (Math.abs(x - q.son[i]) > .012) { q.sabit[i] = 0; q.son[i] = q.lo[i] = q.hi[i] = x; } else { q.sabit[i] += dt; if (q.sabit[i] < .5) q.lo[i] = q.hi[i] = x; else { q.lo[i] = Math.min(q.lo[i], x); q.hi[i] = Math.max(q.hi[i], x); } } if (Math.abs(x - q.x0[i]) > Math.abs(q.uc[i] - q.x0[i])) q.uc[i] = x;
      }
    }
    return this[{ sol: 'sola', sag: 'saga', orta: 'ortaya', pedal: 'pedali', dugme: 'dugmeyi', vites: 'dugmeyi' }[this.is]](dt, M);
  }
  // bir yöne çevrilip orada tutulan eksen
  sola() {
    let en = null; for (const [c, q] of this.tab) q.x.forEach((x, i) => { const f = Math.abs(x - q.x0[i]); if (!sapka(x) && !sapka(q.x0[i]) && f > .25 && (!en || f > en.f)) en = { c, i, x, f, t: q.sabit[i] }; });
    if (!en) return null; const bek = Math.abs(en.x) > .985 ? .5 : 1.1; this.oran = kis(en.t / bek, .04, 1); return en.t >= bek ? { c: en.c, i: en.i, sol: en.x } : null;
  }
  saga() { const q = this.tab.get(this.dir.c), i = this.dir.i; if (!q) return null; const x = q.x[i], f = Math.abs(x - this.dir.sol); if (f < .5) return null; const bek = Math.abs(x) > .985 ? .5 : 1.1; this.oran = kis(q.sabit[i] / bek, .04, 1); return q.sabit[i] >= bek && Math.abs(x - q.x0[i]) > .25 ? { ...this.dir, sag: x } : null; }
  ortaya() { const q = this.tab.get(this.dir.c), i = this.dir.i, { sol, sag } = this.dir; if (!q) return null; const x = q.x[i], uz = Math.abs(x - (sol + sag) / 2) / Math.abs(sol - sag); if (uz > .035) return null; this.oran = kis(q.sabit[i] / 1.1, .04, 1); return q.sabit[i] >= 1.1 ? this.simdiOrta() : null; }
  simdiOrta() { const q = this.tab.get(this.dir.c), { sol, sag, i } = this.dir, o = (sol + sag) / 2, x = q ? q.x[i] : o; return { ...this.dir, orta: Math.abs(x - o) < .3 * Math.abs(sol - sag) ? x : o, g: q && q.sabit[i] > .5 ? q.hi[i] - q.lo[i] : 0 }; }   // g: duran direksiyonun titremesi
  // sonuna kadar basılıp bırakılan pedal: uç değer basılı, son durduğu yer boş
  pedali() {
    let en = null; for (const [c, q] of this.tab) q.x.forEach((x, i) => { const f = Math.abs(q.uc[i] - q.x0[i]); if (sapka(x) || sapka(q.x0[i]) || f < .3 || (this.dir && this.dir.c === c && this.dir.i === i)) return; const k = { c, e: i, a: x, b: q.uc[i] }; if (this.dolu.some(d => ayni(d, { ...k, a: q.x0[i] }))) return; if (!en || f > en.f) en = { k, f, t: q.sabit[i], geri: Math.abs(x - q.uc[i]) }; });
    for (const [c, p] of this.T.M) p.buttons.forEach((b, i) => { const v = b.value || +b.pressed; if (v < .5 || this.aday || this.dolu.some(d => ayni(d, { c, d: i }))) return; this.aday = { k: { c, d: i }, tepe: v }; });      // tetik düğmesi olarak görünen pedal
    if (this.aday && !(en && en.f > .5)) { const b = this.T.M.get(this.aday.k.c)?.buttons[this.aday.k.d], v = b ? b.value || +b.pressed : 0; this.oran = v > .3 ? .5 : 1; return v < .1 ? this.aday.k : null; }
    if (!en) return null; const birak = en.geri > .3 && en.geri > .7 * en.f; this.oran = birak ? kis(.5 + en.t / .7, .5, 1) : kis(en.f / 2, .1, .5); if (!birak || en.t < .35) return null; const { a, b } = en.k; return { ...en.k, b: a + (b - a) * .97 };
  }
  // düğme, yön tuşu, boş bir eksen ya da klavye tuşu. Uzun süre basılı kalan el freni, sinyal gibi kollar kol olarak işaretlenir
  dugmeyi(dt, M) {
    for (const [c, p] of M) { const q = this.tab.get(c); p.buttons.forEach((b, i) => { const v = b.value || +b.pressed; if (v > .5 && !(q.b[i] > .5) && !this.aday) this.aday = { k: { c, d: i }, t: 0, basili: true }; q.b[i] = v; }); }
    if (!this.aday) for (const [c, q] of this.tab) q.x.forEach((x, i) => { if (this.aday || (this.dir && this.dir.c === c && this.dir.i === i) || this.dolu.some(d => d.c === c && d.e === i)) return; if (sapka(q.x0[i])) { if (!sapka(x)) this.aday = { k: { c, h: i, y: x }, t: 0, basili: true }; } else if (Math.abs(x - q.x0[i]) > .5) this.aday = { k: { c, e: i, a: q.x0[i], b: q.uc[i] }, t: 0, basili: true }; });
    const A = this.aday; if (!A) return null; A.t += dt; if (A.k.e != null) { const q = this.tab.get(A.k.c); A.k.b = q.uc[A.k.e]; const z = (q.x[A.k.e] - A.k.a) / (A.k.b - A.k.a); if (z > .12 && z < .88) A.ara = (A.ara || 0) + 1; }
    if (!A.k.k) { const p = M.get(A.k.c); if (!p) { this.aday = null; return null; } if (A.k.d != null) A.basili = (p.buttons[A.k.d]?.value || +!!p.buttons[A.k.d]?.pressed) > .5; else if (A.k.h != null) A.basili = Math.abs(p.axes[A.k.h] - A.k.y) < .12; else A.basili = Math.abs(p.axes[A.k.e] - A.k.a) > .4 * Math.abs(A.k.b - A.k.a); }
    if (this.is === 'vites') { if (!A.basili) { this.aday = null; return null; } this.oran = kis(A.t / .3, 0, 1); return A.t >= .3 ? A.k : null; }   // kol o viteste kalmalı
    this.oran = kis(A.t / 1.2, .1, 1); if (!A.basili) return A.ara > 2 ? { ...A.k, kol: true } : A.k;   // ara değerlerden geçen eksen gerçek bir koldur
     return A.t >= 1.2 ? { ...A.k, kol: true } : null;
  }
}
const TUSAD = { Space: 'Boşluk', ArrowUp: 'Yukarı ok', ArrowDown: 'Aşağı ok', ArrowLeft: 'Sol ok', ArrowRight: 'Sağ ok', Enter: 'Enter', ShiftLeft: 'Sol Shift', ShiftRight: 'Sağ Shift' };
export const kaynakAdi = k => !k ? '' : k.k ? 'Klavye ' + (TUSAD[k.k] || k.k.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'sayı ')) : k.i != null ? `Eksen ${k.i + 1}` : k.d != null ? `Düğme ${k.d + 1}` : k.h != null ? 'Yön tuşu' : `Eksen ${k.e + 1}`;
export const aletAdi = c => c.replace(/\s*\((?:STANDARD GAMEPAD\s*)?(?:Vendor:|XInput).*?\)/i, '').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '').trim() || 'USB oyun aleti';
