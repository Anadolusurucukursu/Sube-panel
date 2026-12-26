// Direksiyon sınavı akışı: talimatlar, görev alanları ve hata puanları. three.js'ten bağımsızdır.
import { YARI } from './yaya.js';
import { Kosul } from './kosul.js';
const acf = a => Math.atan2(Math.sin(a), Math.cos(a));
// Dönüşler: s = sinyalin en geç verilmiş olması gereken yer, son = dönüşün bittiği yer, yon: 1 sağ, -1 sol, 0 sinyal aranmaz
export const DONUS = [
  { s: 240, son: 272, yon: 1, ok: 'sag', ad: 'Küçük Halkalı Caddesi', soz: 'Sağ sinyalini ver, ilk sağdan dönüyoruz.', once: 60 },
  { s: 798, son: 828, yon: 1, ok: 'sag', ad: 'Ordu Caddesi', soz: 'Sağ sinyal ver, yolu kontrol et. Ordu Caddesi’ne dönüyoruz.', once: 64 },
  { s: 1006, son: 1080, yon: 1, ok: 'sag', ad: 'Taşocağı Yolu Caddesi', soz: 'Sağ sinyal ver. Sağdaki koldan Taşocağı Yolu’na çıkıyoruz.' },
  { s: 1644, son: 1674, yon: -1, ok: 'solserit', ad: 'Yol çalışması', soz: 'İleride yol çalışması var. Sol sinyal ver, karşı yola geçiyoruz.' },
  { s: 2155, son: 2196, yon: 0, ok: 'sagserit', ad: 'Kendi yoluna dön', soz: 'Dubalar bitince sağa, kendi yolumuza dönüyoruz.', once: 45 },
  { s: 3340, son: 3404, yon: 1, ok: 'sagcik', ad: 'Peyami Safa Caddesi', soz: 'Sağ sinyalini ver, sağdan aşağıya doğru gidiyoruz.' },
  { s: 3922, son: 3950, yon: -1, ok: 'gobek2', ad: 'Göbek: karşıya', soz: 'Göbeğe sol sinyalle gir, ikinci çıkıştan düz devam et.', gobek: 1 },
  { s: 4022, son: 4055, yon: 1, ok: 'sagcik', ad: 'Göbekten çık', soz: 'Göbekten çıkarken sağ sinyal ver.', gobek: 1, once: 45 },
  { s: 4666, son: 4690, yon: -1, ok: 'gobek3', ad: 'Göbek: Ordu Caddesi', soz: 'Sol sinyalini ver. Göbeği dönüp Ordu Caddesi’ne çıkacağız.', gobek: 1 },
  { s: 4737, son: 4766, yon: 1, ok: 'sagcik', ad: 'Göbekten çık', soz: 'Sağ sinyal ver ve göbekten çık.', gobek: 1, once: 34 },
  { s: 5467, son: 5490, yon: -1, ok: 'gobek3', ad: 'Göbek: Dilmenler Caddesi', soz: 'Sol sinyalini ver. Göbekten Dilmenler Caddesi’ne döneceğiz.', gobek: 1 },
  { s: 5553, son: 5582, yon: 1, ok: 'sagcik', ad: 'Göbekten çık', soz: 'Sağ sinyal ver ve göbekten çık.', gobek: 1, once: 40 },
  { s: 5955, son: 5985, yon: -1, ok: 'gobek3', ad: 'Göbek: Peyami Safa Caddesi', soz: 'Sol sinyalini ver. Göbekten Peyami Safa Caddesi’ne döneceğiz.', gobek: 1 },
  { s: 6076, son: 6106, yon: 1, ok: 'sagcik', ad: 'Göbekten çık', soz: 'Sağ sinyal ver ve göbekten çık.', gobek: 1, once: 40 }];
export const BASLA = 158;
export const GOREV = [
  { id: 'kalkis', ad: 'Kalkış', s: BASLA, son: 200 },
  { id: 'udonus', ad: 'U dönüşü', s: 536, son: 636, soz: 'Sağ sinyal ver. Karşıdaki alana, sağdaki iki koninin arasından gir.', bas: { s: 556, o: 1.45 } },
  { id: 'dik', ad: 'L park', s: 618, son: 702, soz: 'Sağ sinyal ver. Sondaki boş L alanına gir, boş yeri geçince dur.', bas: { s: 628, o: -.05 } },
  { id: 'isik', ad: 'Kırmızı ışık', s: 1192, son: 1294, soz: 'İleride trafik ışığı var. Kırmızıda dur çizgisini geçmeden dur.', bas: { s: 1172, o: 1.2 } },
  { id: 'fren', ad: 'Ani fren', s: 4455, son: 4640, soz: 'Sağ sinyalle koninin sağına geç. 35 ile git, “dur” deyince fren yap.', bas: { s: 4470, o: .1 } },
  { id: 'gobek', ad: 'Göbek dönüşü', s: 4600, son: 4770, bas: { s: 4610, o: .1 }, sadeceCalis: true },
  { id: 'paralel', ad: 'Paralel park', s: 4768, son: 4880, soz: 'Sağ sinyal ver. Dubalar arasındaki sarı cebe paralel park et.', bas: { s: 4785, o: .3 } },
  { id: 'yokus', ad: 'Yokuşta kalkış', s: 5125, son: 5240, soz: 'Sağ sinyalle koninin yanına yanaş, dur ve el frenini çek.', bas: { s: 5135, o: .1 } },
  { id: 'geri', ad: '25 metre geri', s: 5355, son: 5475, soz: 'Sağ sinyalle duvar yanındaki sarı cebe gir, cebin sonunda dur.', bas: { s: 5365, o: .1 } },
  { id: 'yaya', ad: 'Yaya geçidi', s: 5600, son: 5925, soz: 'İleride yaya geçidi var. Yavaşla, geçen yaya varsa çizgilerden önce dur.', bas: { s: 5602, o: .1 }, sadeceCalis: true },
  { id: 'bitis', ad: 'Bitiş', s: 6360, son: 6462, soz: 'Sağ sinyal ver, sağa yanaş ve dur. El frenini çek, motoru kapat.', bas: { s: 6290, o: .1 } }];

export class Sinav {
  constructor(H, araba, trafik, secenek = {}) {
    Object.assign(this, { H, a: araba, trafik, mod: secenek.mod || 'sinav', cal: secenek.gorev || null, k: secenek.kosul || new Kosul(14.7), olay: [], hatalar: [], puan: 100, s: 0, o: 0, sure: 0, bitti: false, elendi: false, sonSin: { '1': -99, '-1': -99 }, sog: {}, serit: null, bek: {}, cikis: null });
    this.sirali = GOREV.filter(g => this.cal ? g.id === this.cal : !g.sadeceCalis); this.gi = 0; this.donus = DONUS.map(d => ({ ...d })); this.durum = {};
    const b = this.cal ? GOREV.find(g => g.id === this.cal).bas : { s: BASLA, o: 3.2 }, p = H.rota.nokta(b.s, b.o); araba.kur(p.x, p.y, p.th); this.s = b.s; this.o = b.o; this.kapi = b.s;
    if (this.mod === 'serbest') { this.sirali = []; this.soyle('Serbest sürüş. Puan yok, istediğin yere gidebilirsin.'); } if (this.cal === 'gobek') { this.soyle('Sol sinyalini ver. Göbeği dönüp Ordu Caddesi’ne çıkacağız.'); }
    this.sEski = b.s; if (trafik) { trafik.serbest = this.mod === 'serbest'; if (this.cal === 'yaya') trafik.yaya.sec([5663, 5903]); }
  }
  soyle(m) { this.olay.push({ t: 'soz', m }); }
  hata(ad, puan, k = ad, ara = 6) {
    if (this.mod === 'serbest' || this.bitti) return; if (this.sure - (this.sog[k] ?? -99) < ara) return; this.sog[k] = this.sure;
    this.hatalar.push({ ad, puan, s: this.s, sure: this.sure }); this.puan = Math.max(0, this.puan - puan); this.olay.push({ t: 'hata', ad, puan });
  }
  ele(ad) { if (this.mod === 'serbest' || this.bitti || this.elendi) return; this.elendi = true; this.puan = 0; this.hatalar.push({ ad, puan: 100, agir: true, s: this.s, sure: this.sure }); this.olay.push({ t: 'elendi', ad }); }
  bitir() { this.bitti = true; this.olay.push({ t: 'bitti', gecti: !this.elendi && this.puan >= 70 && !(this.cal && this.kacti) }); }
  sinyalVar(yon, sn = 5) { return this.a.sinyal === yon || this.sure - this.sonSin[yon] < sn; }
  hizSinir() { const s = this.s; return s > 1624 && s < 2230 || s > 4630 && s < 4738 ? 30 : 50; }
  ciftYon() { return this.s > 262 && this.s < 806; }
  adim(dt) {
    const a = this.a, R = this.H.rota; this.sure += dt; let q = R.izdusum(a.x, a.y, this.s); const serb = this.mod === 'serbest';
    // güzergâhtan ayrılıp başka bir noktadan dönen oyuncunun yerini yeniden bul
    if (q.uzak > 14 && (this.bul = (this.bul || 0) - dt) < 0) { this.bul = .5; const g = serb ? R.izdusum(a.x, a.y) : R.izdusum(a.x, a.y, this.s, 60, 900); if (g.uzak < 9 && Math.cos(a.th - R.nokta(g.s).th) > .5) { q = g; this.sEski = g.s; } }
    if (q.uzak < 30) { this.s = q.s; this.o = q.o; } this.uzak = q.uzak; this.aci = acf(a.th - R.nokta(this.s).th);
    if (a.sinyal) this.sonSin[a.sinyal] = this.sure; const gor = this.sirali[this.gi];
    if (!this.bitti) { this.#genel(dt); if (!serb) this.#donusler(); if (gor) this.#gorev(gor, dt); else if (this.cal && !this.bitti) this.bitir(); }
    for (const e of a.olay) this.#aracOlay(e); this.sEski = this.s; if (!this.trafik) return;
    // manevra sırasında trafik geride bekler; oyuncu L'nin içindeyken yol boştur, geçebilir
    const U = this.durum, L = this.H.W.bays.dik, cepte = U.icte || (this.o > L.ol + .9 && this.s > L.bas - 6 && this.s < L.s0 + 30);
    this.trafik.kapat = !this.bitti && !!U.alan && (!!U.cik || U.h === 4);      // U dönüşünden çıkarken kavşağa gelen araçlar bekler
    this.trafik.manevra = !cepte && (a.vx < -.2 || !!this.cikis || (!this.bitti && { dik: [L.s0 - 12, L.s0 + 12], paralel: [4800, 4870], geri: [5400, 5455] }[this.sirali[this.gi]?.id]?.every((q, i) => i ? this.s < q : this.s > q)) || false);
  }
  #aracOlay(e) {
    if (e.t === 'carpma') { if (e.tur === 'araç' && this.#onunHatasi(e.e?.arac)) { if (this.sure - (this.sog.bana ?? -99) > 6) { this.sog.bana = this.sure; this.soyle('Diğer araç sana çarptı. Senin hatan sayılmaz, devam et.'); } } else if (e.tur === 'araç' || e.tur === 'park hâlindeki araç') this.ele('Başka bir araca çarptın'); else if (e.tur === 'yaya') this.ele('Yayaya çarptın'); else this.hata((e.tur[0].toUpperCase() + e.tur.slice(1)).replace('Ağaç', 'Ağaca').replace('Duvar', 'Duvara').replace('Direk', 'Direğe').replace('Bina', 'Binaya').replace('Levha', 'Levhaya').replace('Çit', 'Çite').replace('Bariyer', 'Bariyere').replace('Kolon', 'Kolona').replace('Engel', 'Engele') + ' çarptın', 25, 'sabit', 4); }
    if (e.t === 'devir') this.hata(e.tur === 'duba' ? 'Dubaya değdin' : 'Koniye değdin', 10, 'dev' + e.no, 1); if (e.t === 'stop') this.hata('Motor stop etti', 5, 'stop', 3);
  }
  // çarpışmada kusur: oyuncu karşı araca doğru gitmiyorsa ya da arkadan vurulduysa kusur ondadır
  #onunHatasi(b) {
    if (!b) return false; const a = this.a, dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, vo = a.vCarp ?? a.vx, bana = -(Math.cos(b.th) * dx + Math.sin(b.th) * dy) / l * b.v, ona = (Math.cos(a.th) * dx + Math.sin(a.th) * dy) / l * vo, on = Math.cos(a.th) * dx + Math.sin(a.th) * dy;
    const yan = dx * Math.sin(a.th) - dy * Math.cos(a.th); if (Math.abs(b.kay || 0) > .3 && yan * b.kay < 0 && Math.abs(this.aci) < .08) return true;   // oyuncu şeridinde düz giderken üstüne kıran araç
    return (Math.abs(vo) < .4 && b.v > .4) || (on < -1.2 && vo > -.2 && b.v > vo) || (bana > .8 && ona < bana * .35);
  }
  #genel(dt) {
    const a = this.a, v = Math.abs(a.hiz), lim = this.hizSinir();
    this.bek.hiz = v > lim + 5 ? (this.bek.hiz || 0) + dt : 0; if (this.bek.hiz > 1.5) { v > lim + 20 ? this.hata('Hız sınırını çok aştın', 15, 'hiz', 12) : this.hata('Hız sınırını aştın (' + lim + ')', 5, 'hiz', 12); }
    if (v > 6 && !a.kemer) this.hata('Emniyet kemeri takılı değil', 10, 'kemer', 1e9); if (v > 8 && a.elfreni) this.hata('El freni çekili sürdün', 5, 'elf', 30);
    this.#isikSilecek(dt, v); let kal = 0; if (!a.ust) for (const [x, y] of a.tekerler()) if (!this.H.asfalt(x, y)) kal++; this.bek.kal = kal ? (this.bek.kal || 0) + dt : 0; if (this.bek.kal > .12) this.hata('Kaldırıma çıktın', 10, 'kal', 8);
    const ters = Math.abs(this.aci) > 2.1 && a.vx > 1.5 && !this.durum.park && !this.durum.alan; this.bek.ters = ters ? (this.bek.ters || 0) + dt : 0; if (this.bek.ters > 2.5) this.ele('Ters yönde sürdün');
    const kay = this.H.kayma(this.s), kars = !a.ust && !this.ciftYon() && (kay < -4 ? this.o - kay < -2.6 : this.o - Math.min(0, this.H.orta(this.s)) < -7) && this.uzak < 30 && !this.#donuste(20); this.bek.kars = kars ? (this.bek.kars || 0) + dt : 0; if (this.bek.kars > 1.2) this.hata('Karşı yöne geçtin', 25, 'kars', 15);
    if (((this.uzak > 25 && !this.durum.alan) || a.ust) && this.mod !== 'serbest') { this.bek.uz = (this.bek.uz || 0) + dt; if (this.bek.uz > (a.ust ? 1.2 : 3) && !this.disarida) { this.disarida = true; this.olay.push({ t: 'disari' }); this.hata('Güzergâhtan çıktın', 5, 'gz', 20); } } else { this.bek.uz = 0; if (this.disarida && this.uzak < 12) { this.disarida = false; this.olay.push({ t: 'iceri' }); } }
    if (a.ust) { this.serit = null; return; }      // Taşocağı ayrımında yanlış kola (köprüye) çıkan araç: şerit ve ışık kuralları aranmaz
    // kırmızı ışık: ön tampon dur çizgisini geçti mi
    for (const g of this.trafik?.isik || []) { if (g.es != null) continue; const cz = g.s - 3.4 - 2.03; if (this.sEski < cz && this.s >= cz && this.uzak < 8 && this.s - this.sEski < 5) { if (g.durum === 'k') this.ele('Kırmızı ışıkta geçtin'); else this.gecti = g.i; } }
    // yaya geçidi: çizgilere girerken yolumuzda geçişini bitirmemiş yaya var mı
    for (const g of this.trafik?.yaya.gecit || []) {
      if (!g.n || g.isik != null && this.mod === 'serbest') continue; const cz = g.s - YARI - 2.03, y = this.s > cz - 45 && this.s < cz + .5 && this.uzak < 8 && this.trafik.yaya.onunde(g, this.o); if (y && this.s < cz) { g.v0 ??= v; g.vm = Math.min(g.vm ?? 99, v); }
      if (this.sEski < cz && this.s >= cz && this.uzak < 8 && this.s - this.sEski < 5) { if (y) this.hata('Yayaya yol vermedin', 25, 'yaya' + g.no, 20); else if (g.vm < Math.max(8, g.v0 * .7) && g.isik == null && this.mod !== 'serbest') this.olay.push({ t: 'iyi', ad: 'Yayaya yol verdin' }); g.v0 = g.vm = undefined; }
    }
    // şerit değiştirme
    if (this.ciftYon() || kay || this.#donuste(30) || this.durum.park) { this.serit = null; return; }
    const e = this.H.seritEni(this.s), u = this.o - this.H.orta(this.s), i = [-e, 0, e].findIndex(c => Math.abs(u - c) < e * .26); if (i < 0) return;
    if (this.serit != null && i !== this.serit && v > 4) { const y = i > this.serit ? 1 : -1; if (!this.sinyalVar(y, 6) && !this.cikis) this.hata('Sinyal vermeden şerit değiştirdin', 5, 'serit', 6); } this.serit = i;
  }
  // karanlıkta, yağışta ve siste far, yağışta silecek aranır; iki buçuk saniye eksik giden puan kaybeder, sonra ne yapacağı söylenir. Hava sürüşün ortasında kararırsa önce haber verilir
  #isikSilecek(dt, v) {
    const bak = (k, eksik, ad, soz) => { const t = this.bek[k] = eksik && v > 6 ? (this.bek[k] || 0) + dt : 0; if (t < 2.5 || this.bitti || this.sure - (this.sog[k] ?? -99) < 60) return; if (this.mod === 'serbest') this.sog[k] = this.sure; else this.hata(ad, 10, k, 60); this.soyle(soz); };
    const { far, sil } = this.k; if (far && this.farO === false && !this.a.far) { this.farS = this.sure + 12; this.soyle('Hava kararıyor. Farları yak.'); } this.farO = far;
    bak('far', far && !this.a.far && !(this.sure < this.farS), 'Farları yakmadan sürdün', 'Farları yak.'); bak('sil', sil && !this.a.silecek, 'Silecekleri çalıştırmadın', 'Silecekleri çalıştır.');
  }
  #donuste(p) { return this.donus.some(d => this.s > d.s - p * (d.gobek ? .6 : 1) && this.s < d.son + p); }
  #donusler() {
    for (const d of this.donus) {
      if (this.kapi > d.s) continue; const once = d.once || 90;
      if (!d.duy && this.s > d.s - once && this.s < d.s) { d.duy = true; this.soyle(d.soz); }
      if (!d.bak && this.sEski < d.s + 8 && this.s >= d.s + 8 && this.s - this.sEski < 6) { d.bak = true; this.sonDonus = d; if (d.yon && !this.sinyalVar(d.yon, 4)) this.hata((d.yon > 0 ? 'Sağ' : 'Sol') + ' sinyal vermedin: ' + d.ad, 10, 'sin' + d.s, 5); }
    }
  }
  tamam(g, m) { this.olay.push({ t: 'tamam', id: g.id, ad: g.ad }); if (m) this.soyle(m); this.#sonraki(); }
  #sonraki(kacti) { if (kacti) this.kacti = true; this.gi++; this.durum = {}; }   // yapılmayan görev "tamam" sayılmaz, sıradakine geçilir
  #cikisBak(yon, sinirO) { if (this.cikis) return; this.cikis = { yon, sinirO, t: this.sure }; }
  // el freni çekili ama aracın bir köşesi çizginin dışında: bir kez söyle, araç yürüyünce yeniden hazır ol
  #disarida(D, b, ic, kilit, v) { if (v > 1.5) D.disi = 0; else if (!ic && kilit && D.t > 1.2 && this.o > b.o0 + .6 && !D.disi) { D.disi = 1; this.soyle('Bir köşen çizginin dışında. El frenini indir, aracı düzelt.'); } }
  #kose(b, tol) { return this.a.koseler().every(([x, y]) => { const q = this.H.rota.izdusum(x, y, this.s, 25, 25); return q.s > b.s0 - tol && q.s < b.s1 + tol && q.o > b.o0 - tol && q.o < b.o1 + tol; }); }
  #manevra() { const D = this.durum, v = this.a.vx, y = v > .15 ? 1 : v < -.15 ? -1 : 0; if (y && D.yy !== y) { if (D.yy != null) D.man = (D.man || 0) + 1; D.yy = y; } }
  #gorev(g, dt) {
    const a = this.a, D = this.durum, v = Math.abs(a.hiz), B = this.H.W.bays;
    // park cebinden / kenardan çıkış sinyali
    if (this.cikis) { const c = this.cikis; if (this.o < c.sinirO) { if (!this.sinyalVar(c.yon, 5)) this.hata('Çıkarken ' + (c.yon < 0 ? 'sol' : 'sağ') + ' sinyal vermedin', 10, 'cik' + this.s, 3); this.cikis = null; } else if (this.sure - c.t > 90) this.cikis = null; }
    if (g.id === 'gobek') { if (this.s > g.son) this.tamam(g, 'Göbek dönüşü tamam.'); return; }
    if (g.id === 'yaya') { if (!D.b) { D.b = 1; this.soyle(g.soz); } if (this.s > g.son) this.tamam(g, 'Yaya geçidi tamam.'); return; }
    if (g.id === 'kalkis') {
      if (!D.b) { D.b = 1; this.soyle(`Hoş geldin. Emniyet kemerini tak, motoru çalıştır, ${this.k.sil ? 'farları ve silecekleri aç, ' : this.k.far ? 'farları yak, ' : ''}el frenini indir. Kalkıştan önce sol sinyalini ver.`); this.#cikisBak(-1, 1.7); }
      if (this.s > 185 || this.o < 1.2) this.tamam(g); return;
    }
    if (this.s < g.s) return; const kacti = this.s > g.son; if (!D.b) { D.b = 1; if (g.soz && !kacti) this.soyle(g.soz); }
    if (kacti && g.id !== 'isik' && !D.cik) { this.hata(g.ad + ' yapılmadı', 20, 'kac' + g.id); this.#sonraki(true); return; }
    if (g.id === 'udonus') { this.#uDonusu(g, dt); return; }
    D.park = g.id !== 'isik' && this.o > 1.2; this.#manevra();
    const dur = v < .4; D.t = dur ? (D.t || 0) + dt : 0; const kilit = a.elfreni || (a.otomatik && a.kod === 'P');
    if (g.id === 'dik') {
      // L: yol tarafındaki üç dubanın sağında durma şeridi, onun sağında geri girilecek yer. u: boş yerin başından ne kadar ileride
      const b = B.dik, u = this.s - b.s0, y = this.aci, w = a.vx, serit = this.o > b.ol + .6, yol = Math.abs(w) + w * w / 6 + (D.pay || 0);      // yol: tepki süresinde ve frende gidilen; pay: sürücü önceki duruşlarda kaç metre geç (+) ya da erken (−) durduysa
      D.park = u > -7 && u < 17 && (serit || Math.abs(y) > .3 || w < -.1 || D.gir);
      if (!D.sin && u > -16 && (this.o > b.ol + .4 || u > 2)) { D.sin = 1; if (!this.sinyalVar(1, 12)) this.hata('Park öncesi sağ sinyal vermedin', 10); }
      const ic = this.#kose(b, .06), dik = Math.abs(acf(y - Math.PI / 2)) < .2; D.ic = ic; if (w < -.2 && u > -5) D.gir = 1; if (w < -.15 && u > -3 && y > .3 && y > (D.y0 || 0) + .25) D.tur = 1; if (a.vites === -1 && (D.tur || (u > 6.4 && u < 9.8))) D.hazir = 1;
      if (w > .3 && D.tur) { D.son = 0; if (y < 1.2) D.top = 0; if (y < .25) Object.assign(D, { tur: 0, yer: 0, dr: 0, y0: 0 }); }      // ileri çıkıp yeniden deneyen sürücüye ipuçları baştan verilir
      if (serit && !D.tur) {      // direksiyonu dururken sağa tam kıran araç, u1 6,7 ile 7,9 arasından geri gelirse cebe değmeden girer; çapraz duran araçta bu yer kayar
        const u1 = u + 3.9 * Math.sin(y);
        if (!D.dr && w > .3 && u > 0 && u < 8 && u + yol > 7.3) { D.dr = 1; this.soyle('Burada dur.'); } else if (!D.dr && w < -.15 && D.yer === 4 && u1 - yol < 7.3) { D.dr = -1; this.soyle('Dur.'); }
        else if (dur && D.t > .5 && Math.abs(y) < .4) {
          const m = u < -4 ? 1 : u1 < 6.7 ? 2 : u1 < 7.9 - .6 * Math.max(0, this.o - 4.2) ? 3 : 4;
          if (D.dr || m !== D.yer && !(Math.abs(a.yol - D.ky) < .25)) {      // yerinden oynamadan ipucu değişmez; “dur”dan sonra her zaman yeni ipucu gelir
            if (D.dr) D.pay = Math.max(-.6, Math.min(1.8, (D.pay || 0) + .8 * D.dr * (u1 - 7.3))); Object.assign(D, { ky: a.yol, y0: y, yer: m, dr: 0 }); if (m > 2) D.hazir = 1; const R = a.vites === -1;
            this.soyle(['', 'Burası dolu. Sondaki boş yere kadar ilerle.', R ? 'İleri vitese tak, biraz ilerle.' : 'Biraz daha ilerle, boş yeri tam geç.', R ? 'Direksiyonu sağa tam kır, yavaşça geri gir.' : 'Geri vitese tak. Direksiyonu sağa tam kır, yavaşça geri gir.', R ? 'Biraz daha düz geri gel.' : 'Fazla ilerledin. Geri vitese tak, düz geri gel.'][m]);
          }
        }
      } else if (D.tur && w < -.15) {
        if (!D.top && y > 1.57 + .32 * w) { D.top = 1; this.soyle('Direksiyonu topla, düz geri gel.'); } else if (!D.son && y > 1.35 && b.o1 - this.o - 2.03 * Math.sin(y) < .35 - .7 * w + w * w / 6) { D.son = 1; this.soyle('Dur.'); }
      }
      if (ic && dik && D.t > .8) { if (!kilit) { if (!D.el) { D.el = 1; this.soyle('Güzel. Şimdi el frenini çek.'); } } else { if ((D.man || 0) > 5) this.hata('Parkta fazla manevra yaptın', 5); this.#cikisBak(1, b.o0 - .6); this.tamam(g, 'Park tamam. Sağ sinyal ver, çevreni kontrol et ve sağa çık.'); } }
      else if (ic && !dik && D.t > 1 && !D.duz) { D.duz = 1; this.soyle('Aracı cebin içinde düzelt.'); }
      else if (D.son && dik && !kilit && D.t > .8 && this.o - 2.03 < b.o0) { D.son = 0; this.soyle('Biraz daha geri gel.'); } else this.#disarida(D, b, ic, kilit, v);
    } else if (g.id === 'isik') {
      if (this.trafik && this.s > 1207 && !D.z) { D.z = 1; this.zorla = 1; } if (this.s > 1212) this.zorla = null; if (this.s > g.son) this.tamam(g, 'Işık kontrolü tamam.');
    } else if (g.id === 'fren') {
      const b = B.fren; if (!D.sin && this.o > 1.3) { D.sin = 1; if (!this.sinyalVar(1, 8)) this.hata('Sağ sinyal vermedin', 5, 'frs'); }
      if (!D.kom && this.s > 4563) { if (this.o < 1.3) { this.hata('Ani fren alanına girmedin', 10); } D.kom = this.sure; D.v = v; D.x = a.yol; this.olay.push({ t: 'dur' }); this.soyle('Dur!'); if (v < 24) this.hata('Ani fren için hızın düşüktü', 5); }
      if (D.kom) { if (!D.tep && a.fren > .4) D.tep = this.sure - D.kom; if (dur) { const sn = this.sure - D.kom; D.sonuc = { tepki: D.tep || sn, mesafe: a.yol - D.x, v: D.v / 3.6 }; this.olay.push({ t: 'fren', ...D.sonuc }); if (sn > 2.1 + 1.1 / this.k.tut) this.hata('Fren tepkin geç kaldı', 10); this.#cikisBak(-1, 1.2); this.tamam(g, 'Tamam. Sol sinyal ver ve yola çık.'); } else if (this.sure - D.kom > 3.9 + 1.1 / this.k.tut) { this.hata('Ani fren yapmadın', 15); this.#sonraki(true); } }
    } else if (g.id === 'paralel') {
      // önünde ve arkasında araç olan cep hedeftir; ilerideki boş cepler de olur
      const B0 = B.paralel, bas = [B0.s0, ...B0.es].reduce((p, q) => Math.abs(q + 3.6 - this.s) < Math.abs(p + 3.6 - this.s) ? q : p), b = { ...B0, s0: bas, s1: bas + B0.s1 - B0.s0 };
      D.park = this.s > B0.bas - 16 && (this.o > .9 || Math.abs(this.aci) > .12 || a.vx < -.1); D.sg ??= this.s > g.s + 8 ? this.sure : undefined;   // göbekten çıkış sinyali park sinyali sayılmaz
      if (!D.sin && this.s > B0.s0 - 4) { D.sin = 1; if (!(this.sonSin[1] > (D.sg ?? 1e9) - .01 && this.sinyalVar(1, 12))) this.hata('Park öncesi sağ sinyal vermedin', 10); }
      const ic = this.#kose(b, .1), duz = Math.abs(this.aci) < .1; D.ic = ic;
      if (ic && duz && D.t > .8) { if (!kilit) { if (!D.el) { D.el = 1; this.soyle('Güzel. Şimdi el frenini çek.'); } } else { if ((D.man || 0) > 5) this.hata('Parkta fazla manevra yaptın', 5); this.#cikisBak(-1, 1.6); this.tamam(g, 'Park tamam. Sol sinyal ver, aynayı kontrol et ve çık.'); } }
      else if (ic && !duz && D.t > 1 && !D.duz) { D.duz = 1; this.soyle('Aracı kaldırıma paralel hâle getir.'); } else this.#disarida(D, b, ic, kilit, v);
    } else if (g.id === 'yokus') {
      const b = B.yokus; if (!D.sin && this.o > 1.4) { D.sin = 1; if (!this.sinyalVar(1, 8)) this.hata('Yanaşırken sağ sinyal vermedin', 5, 'yks'); }
      if (!D.dur && dur && D.t > .6 && this.s > b.s0 - 4 && this.s < b.s1 + 8 && this.o > 1.2) { D.dur = 1; D.x = this.s; D.en = this.s; this.soyle(kilit ? 'Tamam. Şimdi kaydırmadan yokuşta kalkış yap.' : 'El frenini çek, sonra kaydırmadan kalk.'); }
      if (D.dur) { D.en = Math.min(D.en, this.s); if (kilit) D.el = 1; if (D.x - D.en > .45) this.hata('Yokuşta geri kaçırdın', 15, 'kaydi', 60); if (this.s > D.x + 4) { if (!D.el) this.hata('Yokuşta el freni kullanmadın', 5); this.#cikisBak(-1, 1.2); this.tamam(g, 'Kalkış tamam. Sol sinyalle yola çık.'); } }
    } else if (g.id === 'geri') {
      const b = B.geri; if (!D.sin && this.o > 1.4) { D.sin = 1; if (!this.sinyalVar(1, 8)) this.hata('Cebe girerken sağ sinyal vermedin', 5, 'gers'); }
      if (!D.dur && dur && D.t > .5 && this.s > b.s1 - 17 && this.s < b.s1 + 3 && this.o > 1.8) { D.dur = 1; D.x = this.s; this.soyle('Geri vitese tak, aynalara bakarak yirmi beş metre düz gel.'); }
      if (D.dur) { D.mesafe = Math.max(0, D.x - this.s); if (a.vx < -.2 && (this.o < 2.3 || this.o > 4.2)) this.hata('Geri giderken çizgiden taştın', 5, 'cizgi', 8); if (D.mesafe >= 25) { if (!D.yet) { D.yet = 1; this.soyle('Yeterli, dur.'); } if (dur) { this.#cikisBak(-1, 1.4); this.tamam(g, 'Tamam. Sol sinyal ver ve yola çık.'); } } if (this.s > D.x + 6) { this.hata('Geri gitme tamamlanmadı', 15); this.#sonraki(true); } }
    } else if (g.id === 'bitis') {
      if (dur && D.t > .8 && this.o > 2.2 && Math.abs(this.aci) < .15) { if (!D.sin) { D.sin = 1; if (!this.sinyalVar(1, 12)) this.hata('Dururken sağ sinyal vermedin', 10); } if (!kilit) { if (!D.el) { D.el = 1; this.soyle('El frenini çek.'); } } else if (a.motor) { if (!D.mo) { D.mo = 1; this.soyle('Motoru kapat.'); } } else { this.tamam(g); this.bitir(); } }
    }
  }
  // dar alanda geri dönüş: sağ boşluktan gir, sola dön, bir kez geri gel, sol boşluktan çık (en çok üç hamle).
  // X: kutuya girerken soldan sağa, Y: derinlik, f: aracın kutuya göre yönü (girerken 0, sola artı, çıkarken pi). h: sıradaki talimat
  #uDonusu(g, dt) {
    const a = this.a, D = this.durum, b = this.H.W.bays.udonus, yer = (x, y) => [(x - b.p[0]) * b.x[0] + (y - b.p[1]) * b.x[1], (x - b.p[0]) * b.y[0] + (y - b.p[1]) * b.y[1]], [X, Y] = yer(a.x, a.y); D.yon ??= Math.atan2(b.y[1], b.y[0]);
    const f = acf(a.th - D.yon), son = b.kutu.at(-1) + b.en, de = (h, m) => { D.h = h; this.soyle(m); }; D.f = D.f == null ? f : D.f + acf(f - D.f); D.t = Math.abs(a.hiz) < .4 ? (D.t || 0) + dt : 0;
    D.alan = X > -14 && X < son + 5 && Y > -20 && Y < b.boy + 3; D.park = !D.cik && Y > -6.5 && X > -2 && X < son + 2; D.icte = !!D.ic && Y > 1.8 && D.h !== 4;
    if (!D.ic && !D.cik && Y > -1 && Math.abs(f) < 1.2) {
      const k = b.kutu.find(q => X > q && X < q + b.en); if (k != null) { Object.assign(D, { ic: 1, k, man: 0, yy: 1, ters: 0, enY: Y, enF: D.f }); if (!D.sin) { D.sin = 1; if (!this.sinyalVar(1, 15)) this.hata('Alana girerken sağ sinyal vermedin', 10); } D.h = 0; D.sola = X - k < b.en / 2 - .4; }
    }
    if (D.ic) {
      D.enY = Math.max(D.enY, Y); D.enF = Math.max(D.enF, D.f); const y = a.vx > .12 ? 1 : a.vx < -.12 ? -1 : 0;
      if (y && y !== D.yy) { D.ters += Math.abs(a.vx) * dt; if (D.ters > .25) { D.yy = y; D.ters = 0; if (++D.man > 2) this.hata('U dönüşünde üç hamleyi geçtin', 10, 'uham' + D.man, 0); } } else if (y) D.ters = 0;      // 25 cm'den kısa kaymalar hamle sayılmaz
      if (!D.h && Y > -.5) de(1, D.sola ? 'Soldan girdin. Geri çık, sağdaki boşluktan gir.' : 'Direksiyonu sola tam kır. Kaldırıma yaklaşınca dur.');
      else if (D.h < 4 && D.f > (D.h === 3 ? 2 : 2.3) && a.vx > -.1 && a.vites > 0) de(4, 'Sağ sinyal ver. Sol boşluktan çık, sağa dön.');
      else if (D.h === 1 && (a.vites === -1 || (D.t > .4 && D.f > .55))) de(2, 'Geri vitese tak. Sağa tam kır, yavaşça geri gel.');
      else if (D.h === 2 && D.yy < 0 && (a.vites > 0 || D.t > .4)) de(3, 'İleri vitese tak. Sola tam kır, sol boşluktan çık.');
      else if (D.yy > 0 && D.man > 1 && Y > 1.5 && (D.h === 3 && D.t > 1 || D.h > 2 && a.vites === -1)) de(2, 'Sığmadı. Sağa kır, biraz daha geri gel.');
      if (a.tekerler().some(([x, z]) => { const [p, q] = yer(x, z); return q > .3 && (p < D.k - .06 || p > D.k + b.en + .06); })) this.hata('U dönüşü alanının çizgisini geçtin', 10, 'ucz', 8);
      if (Y < -1.3) {
        D.ic = 0; if (a.vx > 0 && D.enF > 1.9) D.cik = 1;      // ileri viteste, burnu yola dönük çıktı: dönüş tamam
        else if (D.enY > 1.5) { this.hata('Dönüşü bitirmeden alandan çıktın', 10, 'udis', 8); de(0, 'Sağdaki boşluktan yeniden gir.'); }
      }
    }
    if (D.cik && ((this.s > 621 && Math.abs(this.aci) < .5) || this.s > g.son)) { if (!this.sinyalVar(1, 8)) this.hata('Sağ sinyal vermedin: Oğuzhan Sokak', 10); this.tamam(g); }
  }
  sonrakiler() {                         // HUD: bir sonraki dönüş ya da görev
    const L = []; for (const d of this.donus) if (!d.bak && this.s < d.son && this.kapi <= d.s && d.s - this.s < 1200) { L.push({ s: d.s, ok: d.ok, ad: d.ad }); break; }
    const g = this.sirali[this.gi]; if (g && g.id !== 'kalkis' && g.id !== 'gobek' && g.id !== 'yaya') { const h = { udonus: 606, dik: this.H.W.bays.dik.s0, isik: 1280, fren: 4550, paralel: this.H.W.bays.paralel.s0, yokus: 5178, geri: 5404, bitis: 6426 }[g.id]; L.push({ s: h, ok: ['dik', 'paralel'].includes(g.id) ? 'park' : g.id, ad: g.ad, gorev: g.id, o: g.id === 'udonus' ? 8 : 3 }); }
    L.sort((a, b) => a.s - b.s); return L;
  }
}
