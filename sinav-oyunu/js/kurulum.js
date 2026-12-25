// Direksiyon seti penceresi: adım adım kurulum, canlı göstergeler ve düğme atama listesi. Öğrenme ve kayıt takim.js'te.
import { ISLER, TURLAR, Ogren, isAdi, kaynakAdi, aletAdi } from './takim.js';
const $ = q => document.querySelector(q), yaz = (e, m) => { if (e._m !== m) { e._m = m; e.textContent = m; } }, el = (ad, sinif, m) => { const e = document.createElement(ad); if (sinif) e.className = sinif; if (m != null) e.textContent = m; return e; };
const TURAD = { 270: '¾ tur', 540: '1½ tur', 900: '2½ tur', 1080: '3 tur' }, BAS = 'Dayandığı yerde tut, kendisi ilerler.', DOKUNMA = 'Öbür pedallara dokunma.', VITES = ['v1', 'v2', 'v3', 'v4', 'v5', 'vR'];
// is: öğrenilecek hareket, sec: elle seçilen adım, atla: sette olmayan parça için düğme yazısı
const ADIM = {
  sol: { is: 'sol', bas: 'Direksiyonu sonuna kadar sola çevir', soz: BAS }, sag: { is: 'sag', bas: 'Şimdi sonuna kadar sağa çevir', soz: BAS },
  orta: { is: 'orta', bas: 'Direksiyonu düz konuma getir', soz: 'Tam ortada bırak. İlerlemezse düğmeye bas.', ileri: 'Düz duruyor' },
  tur: { sec: TURLAR.map(t => [t, TURAD[t], t + '°']), bas: 'Direksiyon baştan sona kaç tur dönüyor?', soz: 'En soldan en sağa kadar say. Emin değilsen 2½ turu seç.' },
  gaz: { is: 'pedal', bas: 'Gaza sonuna kadar bas, sonra bırak', soz: DOKUNMA }, fren: { is: 'pedal', bas: 'Frene sonuna kadar bas, sonra bırak', soz: DOKUNMA }, kav: { is: 'pedal', bas: 'Debriyaja sonuna kadar bas, sonra bırak', soz: DOKUNMA, atla: 'Debriyajım yok' }, efren: { is: 'pedal', bas: 'Eğitmen frenine sonuna kadar bas, sonra bırak', soz: DOKUNMA },
  vites: { sec: [['h', '1, 2, 3, 4, 5, R', 'H düzenli kol'], ['s', 'Artır ve azalt', 'kulakçık ya da ileri geri kol'], ['yok', 'Vites kolum yok', 'otomatik vites']], bas: 'Vites kolun nasıl?', soz: 'Sette olanı seç.' },
  ...Object.fromEntries(VITES.map(v => [v, { is: 'vites', bas: v === 'vR' ? 'Geri vitese tak' : `Vitesi ${v[1]}’${{ 1: 'e', 2: 'ye', 3: 'e', 4: 'e', 5: 'e' }[v[1]]} tak`, soz: 'Önce kolu boşa al, sonra tak ve bekle.', atla: 'Bu vites yok' }])),
  art: { is: 'dugme', bas: 'Vites artırma koluna bir kez bas', soz: 'Kulakçıksa sağdaki, kolsa ileri itiş.' }, azalt: { is: 'dugme', bas: 'Vites azaltma koluna bir kez bas', soz: 'Kulakçıksa soldaki, kolsa geri çekiş.' },
  elf: { is: 'dugme', bas: 'El frenini çek, sonra indir', soz: 'Düğmeyse bir kez bas.', atla: 'El frenim yok' }, ssol: { hedef: 'sol', is: 'dugme', bas: 'Sol sinyali ver, sonra kapat', soz: 'Düğmeyse bir kez bas.', atla: 'Sinyal kolum yok' }, ssag: { hedef: 'sag', is: 'dugme', bas: 'Sağ sinyali ver, sonra kapat', soz: 'Düğmeyse bir kez bas.', atla: 'Atla' },
  kontak: { is: 'dugme', bas: 'Kontağı çevir ya da düğmesine bas', soz: 'Anahtar açık kalıyorsa açık bırak.', atla: 'Kontağım yok' }, kemer: { is: 'dugme', bas: 'Emniyet kemerini tak, sonra çıkar', soz: 'Tokada düğme yoksa atla.', atla: 'Kemer tokam yok' },
};
const TAM = ['sol', 'sag', 'orta', 'tur', 'gaz', 'fren', 'kav', 'vites', 'elf', 'ssol', 'ssag', 'kontak', 'kemer'], DIR = ['sol', 'sag', 'orta', 'tur'];

export class Kurulum {
  // bitti: kurulum tamamlanınca (vites türü seçilsin diye), kapandi: pencere kapanınca
  constructor(T, { bitti, kapandi }) {
    this.T = T; this.O = new Ogren(T); this.bitti = bitti; this.kapandi = kapandi; this.acik = false; this.sira = []; this.no = -1; this.yeniDir = null; this.k = $('#takim');
    $('#t-kapat').onclick = () => this.kapat(); $('#t-ileri').onclick = () => this.ileriBas(); $('#t-atla').onclick = () => this.atla(); $('#t-geri').onclick = () => this.git(this.no - 1);
    // yakalama sırasında klavye tuşu da atanabilir (düğmeleri klavye gibi çalışan simülatörler için)
    for (const t of ['keydown', 'keyup']) addEventListener(t, e => {
      if (!this.acik) return; e.stopPropagation(); const k = e.code || String(e.key).toLowerCase(); if (k === 'Escape' || k === 'escape') { e.preventDefault(); if (t === 'keydown' && !e.repeat) { if (this.tekli) this.bekle(); else this.kapat(); } return; }
      if (k === 'Tab' || k === 'Enter' || e.ctrlKey || e.metaKey || e.altKey) return; if (this.O.tusOl(k, t === 'keydown')) e.preventDefault(); if (t === 'keydown') this.T.tusBas(k); else this.T.tusBirak(k);
    }, true);
  }
  ac() { this.acik = true; this.once = document.activeElement; this.k.hidden = false; this.k.scrollTop = 0; this.liste(); this.bekle(); $('#t-ileri').focus({ preventScroll: true }); this.son = performance.now(); requestAnimationFrame(t => this.#kare(t)); }
  kapat() { if (!this.acik) return; this.acik = false; this.O.dur(); this.T.koptu = false; this.T.tus.clear(); this.k.hidden = true; this.kapandi?.(); this.once?.focus?.({ preventScroll: true }); }
  bekle() { this.sira = []; this.no = -1; this.tekli = null; this.O.dur(); this.#yaz(); }
  get adim() { return ADIM[this.sira[this.no]]; }
  basla(sira, tekli = null) { this.sira = [...sira]; this.tekli = tekli; this.yeniDir = null; this.git(0); }
  git(n) {
    if (n < 0) return this.bekle(); if (n >= this.sira.length) return this.#bitir(); this.no = n; const A = this.adim, E = this.T.es, D = this.yeniDir || E.dir, h = this.#hedef();
    if (!A.is) this.O.dur(); else this.O.basla(A.is, { dir: A.is === 'sol' ? null : D, dolu: ['gaz', 'fren', 'kav', 'efren'].filter(q => q !== h && !(this.sira.includes(q) && this.sira.indexOf(q) > n)).map(q => E[q]).filter(Boolean) }); this.#yaz();
  }
  #hedef() { return this.adim.hedef || this.sira[this.no]; }
  #bitir() { const t = this.tekli; this.T.kaydet(); this.sira = []; this.no = -1; this.tekli = null; this.O.dur(); this.liste(); if (!t) { this.bitti?.(); this.oldu = true; } this.#yaz(); this.oldu = false; $('#t-ileri').focus({ preventScroll: true }); }
  #al(r) {                                // öğrenilen kaynak yerine yazılır
    const ad = this.sira[this.no]; if (DIR.includes(ad)) { this.yeniDir = r; if (ad === 'orta') this.T.ata('dir', r); } else { const q = this.#hedef(), yer = ISLER.find(i => i.id === q); if (r.kol && !yer.kol) delete r.kol; this.T.ata(q, r); } this.T.kaydet(); this.liste(); this.git(this.no + 1);
  }
  ileriBas() {
    if (this.no < 0) { if (!this.T.aletler().length) return; if (this.bitmis) { this.kapat(); return; } this.basla(TAM); return; }
    if (this.sira[this.no] === 'orta') this.#al(this.O.simdiOrta());
  }
  atla() {
    if (this.no < 0) { this.bitmis = false; if (this.T.dolu) { this.T.sil(); this.liste(); } this.basla(TAM); return; } if (this.tekli) return this.bekle();
    const q = this.sira[this.no]; delete this.T.es[this.#hedef()]; if (q === 'ssol') { delete this.T.es.sag; this.no++; } this.liste(); this.git(this.no + 1);
  }
  sec(v) {
    if (this.sira[this.no] === 'tur') { this.T.tur = v; this.T.kaydet(); return this.git(this.no + 1); }
    for (const q of [...VITES, 'art', 'azalt']) delete this.T.es[q]; this.sira = this.sira.filter(q => !VITES.includes(q) && q !== 'art' && q !== 'azalt'); this.sira.splice(this.no + 1, 0, ...(v === 'h' ? VITES : v === 's' ? ['art', 'azalt'] : [])); this.liste(); this.git(this.no + 1);
  }
  #yaz() {
    const A = this.adim, L = this.T.aletler(), S = $('#t-sec'), ileri = $('#t-ileri'), atla = $('#t-atla'), var_ = L.length > 0; S.replaceChildren(); this.bitmis = false; $('#t-geri').hidden = !A || !!this.tekli; this.gorunen = L.length + (this.T.yasak ? 'y' : '') + this.T.vardi;
    if (A) {
      const t = this.tekli && !DIR.includes(this.sira[this.no]); yaz($('#t-no'), this.tekli ? isAdi(this.tekli) : `Adım ${this.no + 1} / ${this.sira.length}`); yaz($('#t-bas'), t && A.is === 'dugme' ? isAdi(this.tekli) + ' için düğmeye ya da kola bas' : A.bas); yaz($('#t-soz'), t && A.is === 'dugme' ? 'Klavye tuşu da olur. Kolsa çek, sonra geri bırak.' : A.soz);
      for (const [v, ad, alt] of A.sec || []) { const b = el('button', 'secenek'); b.append(el('b', '', ad), el('small', '', alt)); b.onclick = () => this.sec(v); S.append(b); } ileri.hidden = !A.ileri; ileri.textContent = A.ileri || ''; atla.hidden = !(A.atla || this.tekli); atla.textContent = this.tekli ? 'Vazgeç' : A.atla || ''; return;
    }
    yaz($('#t-no'), ''); atla.hidden = true; ileri.hidden = false;
    if (this.T.yasak) { yaz($('#t-bas'), 'Bu sayfada USB direksiyon kullanılamıyor'); yaz($('#t-soz'), 'Tarayıcı bu pencereye izin vermiyor. Bilgisayar için hazırlanan tek dosyalık sürümü Chrome ya da Edge ile aç, set orada çalışır.'); ileri.hidden = true; }
    else if (this.oldu || (this.T.dolu && this.T.vardi)) { this.bitmis = true; yaz($('#t-bas'), this.oldu ? 'Kurulum tamam' : 'Direksiyon seti hazır'); yaz($('#t-soz'), 'Direksiyonu, pedalları ve kolu dene: göstergeler aynısını yapmalı. Korna, kamera gibi düğmeleri aşağıdan atayabilirsin.'); ileri.textContent = 'Tamam'; atla.hidden = false; atla.textContent = 'Baştan kur'; }
    else if (var_) { yaz($('#t-bas'), 'Set bulundu, kuralım'); yaz($('#t-soz'), 'Direksiyonu ortala. Her pedala bir kez basıp bırak, sonra başla.'); ileri.textContent = 'Kuruluma başla'; }
    else { yaz($('#t-bas'), this.T.dolu ? 'Set takılı değil' : 'Direksiyonu tak'); yaz($('#t-soz'), 'USB kablosunu bilgisayara tak, sonra direksiyondaki bir düğmeye bas. Tarayıcı seti ancak o zaman görür.'); ileri.hidden = true; }
  }
  liste() {
    const T = this.T, U = $('#t-liste'); this.satir = new Map(); U.replaceChildren(...ISLER.map(q => {
      const k = T.es[q.id], li = el('li', k ? 'dolu' : ''), ad = el('div'), a = el('button', 'kucuk', k ? 'Değiştir' : 'Ata'); ad.append(el('b', '', q.ad), el('small', '', k ? kaynakAdi(k) : 'atanmadı')); a.setAttribute('aria-label', `${q.ad}: ${k ? 'değiştir' : 'ata'}`);
      a.onclick = () => { this.bitmis = false; this.basla(q.id === 'dir' ? DIR : [{ sol: 'ssol', sag: 'ssag' }[q.id] || (ADIM[q.id] ? q.id : (ADIM[q.id] = { is: 'dugme' }, q.id))], q.id); $('#t-adim').scrollIntoView({ block: 'nearest' }); }; li.append(el('i'), ad);
      if (k && q.kol) { const b = el('button', 'kucuk', k.kol ? 'Kol' : 'Düğme'); b.setAttribute('aria-pressed', !!k.kol); b.title = k.kol ? 'Çekili kaldıkça açık. Bas bırak düğmesine çevir' : 'Her basışta açılır, kapanır. Kola çevir'; b.setAttribute('aria-label', `${q.ad}: ${b.title}`); b.onclick = () => { k.kol = !k.kol; if (!k.kol) delete k.kol; T.kaydet(); this.liste(); }; li.append(b); }
      if (k && q.tur === 'pedal' && k.e != null) { const b = el('button', 'kucuk', 'Ters çevir'); b.setAttribute('aria-label', q.ad + ': ters çevir'); b.onclick = () => { [k.a, k.b] = [k.b, k.a]; T.kaydet(); }; li.append(b); }
      li.append(a); if (k) { const s = el('button', 'kucuk sil', '×'); s.setAttribute('aria-label', q.ad + ': atamayı sil'); s.onclick = () => { delete T.es[q.id]; T.kaydet(); this.liste(); this.#yaz(); }; li.append(s); } this.satir.set(q.id, li); return li;
    }));
    const b = $('#t-tur'); b.replaceChildren(...TURLAR.map(t => { const d = el('button', '', TURAD[t]); d.setAttribute('aria-pressed', T.tur === t); d.setAttribute('aria-label', `${t} derece`); d.onclick = () => { T.tur = t; T.kaydet(); this.liste(); }; return d; }));
  }
  #kare(t) {
    if (!this.acik) return; requestAnimationFrame(z => this.#kare(z)); const dt = Math.min(.2, Math.max(.001, (t - this.son) / 1000)); this.son = t; const T = this.T, V = T.al(dt).v, L = T.aletler(); let r = null;
    if (this.O.is) { r = this.O.adim(dt); } const o = this.O.oran; $('#t-ilerle i').style.width = o * 100 + '%'; $('#t-ilerle').hidden = !this.O.is;
    yaz($('#t-alet'), L.length ? L.map(q => aletAdi(q.c)).join(', ') + ' bağlı' : T.yasak ? 'USB direksiyona izin yok' : 'Direksiyon aranıyor');
    if (this.no < 0 && this.gorunen !== L.length + (T.yasak ? 'y' : '') + T.vardi) this.#yaz();
    const u = V.aci ?? 0; $('#t-dir').style.transform = `rotate(${(-u).toFixed(1)}deg)`; yaz($('#t-aci'), V.aci == null ? '–' : Math.abs(u) < 3 ? 'düz' : `${Math.round(Math.abs(u))}° ${u > 0 ? 'sol' : 'sağ'}`); for (const q of ['gaz', 'fren', 'kav']) $('#t-' + q).style.height = V[q] * 100 + '%';
    yaz($('#t-vites'), V.vites == null ? '–' : V.vites < 0 ? 'R' : V.vites ? String(V.vites) : 'N'); for (const [id, li] of this.satir) { const v = id === 'dir' ? Math.abs(u) > 8 : id in V && id !== 'vites' ? V[id] > .1 : T.acik[id]; if (li._v !== !!v) { li._v = !!v; li.classList.toggle('acik', !!v); } }
    if (r) this.#al(r);
  }
}
