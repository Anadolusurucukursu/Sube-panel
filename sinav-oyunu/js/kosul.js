// Hava ve saat: seçenekler ve onların sayıları. Güneşin yeri, gökyüzünün, sisin ve ışığın renkleri, yolun tutuşu, görüş ve hangi lambanın
// yanacağı yalnız buradan okunur. three.js'siz olduğu için denemeler de oyundaki sayılarla sürer.
const DER = Math.PI / 180, kis = (v, a, b) => v < a ? a : v > b ? b : v, yum = (v, a, b) => { v = kis((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const kat = (a, b, t) => typeof a === 'number' ? a + (b - a) * t : a.map((q, i) => q + (b[i] - q) * t);

// günün belirli anları: [kimlik, ad, saat]
export const SAATLER = [['safak', 'Şafak', 6.5], ['sabah', 'Sabah', 8.5], ['ogle', 'Öğle', 13], ['ikindi', 'İkindi', 17], ['gunbatimi', 'Gün batımı', 18.9167], ['aksam', 'Akşam', 19.8333], ['gece', 'Gece', 22.5]];
// kap: bulut örtüsü, par: tek tek bulutlar, kb: kapalı göğün parlaklığı, yag / kar / dolu: yağış, sis: görüş (m), gor: uzağın açıklığı, ruz: rüzgâr, yap: uçuşan yaprak,
// sim: şimşek, ort: yerdeki kar, isl: ıslaklık, buz, tut: yolun tutuşu (1 kuru asfalt), hiz: trafiğin temposu, der: sıcaklık farkı
const T0 = { kap: 0, par: .3, kb: 1, yag: 0, kar: 0, dolu: 0, sis: 0, gor: 1, ruz: .25, yap: 0, sim: 0, ort: 0, isl: 0, buz: 0, tut: 1, hiz: 1, der: 0 };
export const HAVALAR = [
  ['acik', 'Açık', {}],
  ['parcali', 'Parçalı bulutlu', { par: 1, ruz: .45 }],
  ['kapali', 'Kapalı', { kap: 1, kb: 1.12, gor: .8, ruz: .45, der: -2 }],
  ['ruzgar', 'Rüzgârlı', { par: .85, gor: .95, ruz: 1, yap: 1, der: -2 }],
  ['sis', 'Sisli', { kap: .9, sis: 95, ruz: .08, isl: .3, tut: .85, hiz: .74, der: -5 }],
  ['ciseleme', 'Çiseleme', { kap: 1, kb: 1.04, yag: .3, gor: .62, ruz: .3, isl: .8, tut: .68, hiz: .92, der: -4 }],
  ['yagmur', 'Yağmurlu', { kap: 1, yag: .62, gor: .52, ruz: .4, isl: 1, tut: .6, hiz: .88, der: -5 }],
  ['saganak', 'Sağanak', { kap: 1, kb: .72, yag: 1, gor: .33, ruz: .7, isl: 1, tut: .52, hiz: .78, der: -6 }],
  ['firtina', 'Fırtına', { kap: 1, kb: .5, yag: .9, gor: .4, ruz: 1, yap: .5, sim: 1, isl: 1, tut: .54, hiz: .8, der: -6 }],
  ['dolu', 'Dolu', { kap: 1, kb: .68, yag: .3, dolu: 1, gor: .42, ruz: .6, isl: .9, ort: .22, tut: .44, hiz: .74, der: -9 }],
  ['kar', 'Karlı', { kap: 1, kb: 1.16, kar: .55, gor: .4, ruz: .25, ort: .82, isl: .5, tut: .38, hiz: .7, der: -16 }],
  ['tipi', 'Tipi', { kap: 1, kb: .95, kar: 1, sis: 210, ruz: 1, ort: 1, isl: .4, tut: .33, hiz: .56, der: -19 }],
  ['buz', 'Buzlanma', { par: .35, ruz: .12, ort: .1, isl: .25, buz: 1, tut: .3, hiz: .6, der: -20 }],
];
export const havaAdi = id => HAVALAR.find(q => q[0] === id)?.[1];
export const saatYaz = t => { const d = ((Math.round(t * 60) % 1440) + 1440) % 1440; return `${String(d / 60 | 0).padStart(2, '0')}:${String(d % 60).padStart(2, '0')}`; };

// güneş: İstanbul, eylülün ilk yarısı. h: ufuktan yükseklik (derece), d: ona bakan birim yön (x doğu, y yukarı, z güney)
const EN = 41.06 * DER, SAP = 5.4 * DER, TEPE = 13.03;      // TEPE: güneşin en yüksek olduğu saat
export function gunes(saat) { const H = (saat - TEPE) * 15 * DER, y = Math.sin(EN) * Math.sin(SAP) + Math.cos(EN) * Math.cos(SAP) * Math.cos(H); return { h: Math.asin(y) / DER, d: [-Math.cos(SAP) * Math.sin(H), y, Math.sin(EN) * Math.cos(SAP) * Math.cos(H) - Math.cos(EN) * Math.sin(SAP)] }; }

// güneşin yüksekliğine göre açık göğün renkleri (doğrusal): tepe, ufuk, güneş tarafındaki pus, karşı taraftaki pus, bulutun aydınlığı, uzaktaki sis
const GOK = [
  [-12, [.0022, .0036, .0085], [.021, .0185, .019], [.0515, .0386, .0308], [.0515, .0386, .0308], [.019, .0172, .0176], [.0080, .0086, .0110]],
  [-8, [.0050, .0105, .030], [.022, .036, .064], [.150, .085, .042], [.034, .039, .060], [.024, .026, .036], [.0145, .0175, .027]],
  [-4, [.0130, .034, .094], [.070, .112, .180], [.46, .215, .070], [.088, .108, .172], [.108, .088, .104], [.050, .055, .078]],
  [-1, [.027, .066, .172], [.190, .212, .275], [.72, .315, .092], [.205, .225, .322], [.40, .240, .200], [.146, .133, .162]],
  [2, [.043, .100, .250], [.325, .313, .358], [.80, .395, .135], [.37, .368, .45], [.80, .475, .315], [.27, .238, .255]],
  [6, [.060, .148, .36], [.43, .455, .52], [.86, .585, .315], [.57, .585, .65], [.98, .755, .555], [.42, .403, .423]],
  [14, [.074, .200, .50], [.47, .58, .72], [.86, .795, .70], [.73, .76, .79], [1.08, 1, .90], [.53, .576, .62]],
  [30, [.085, .235, .60], [.47, .645, .85], [.76, .80, .825], [.76, .80, .825], [1.12, 1.12, 1.12], [.565, .645, .716]],
];
// [yükseklik, güneşin rengi, gücü], [yükseklik, kapalı göğün parlaklığı], [yükseklik, ortam ışığının çarpanı]: alacakaranlıkta göz alışır
const GUNES = [[-1, [1, .30, .09], 0], [.4, [1, .36, .13], .25], [2, [1, .46, .21], 1], [5, [1, .62, .37], 2], [10, [1, .755, .54], 2.7], [20, [1, .85, .67], 3.1], [40, [1, .8796, .7157], 3.3]];
const KAPALI = [[-12, 0], [-8, .016], [-4, .075], [-1, .17], [2, .28], [6, .43], [12, .64], [22, .88], [36, 1]], ORTAM = [[-12, 1.5], [-8, 2.2], [-4, 2.6], [0, 2.25], [4, 1.8], [10, 1.52], [20, 1.45]];
const oku = (T, h, i) => { if (h <= T[0][0]) return T[0][i]; for (let k = 1; k < T.length; k++) if (h < T[k][0]) return kat(T[k - 1][i], T[k][i], (h - T[k - 1][0]) / (T[k][0] - T[k - 1][0])); return T[T.length - 1][i]; };
const carp = (a, k) => a.map(q => q * k), topla = (a, b) => a.map((q, i) => q + b[i]), par = c => c[0] * .3 + c[1] * .59 + c[2] * .11;

export class Kosul {
  constructor(saat = 13, hava = 'acik') { this.kur(saat, hava); }
  kur(saat, hava) { this.hava = havaAdi(hava) ? hava : 'acik'; Object.assign(this, T0, HAVALAR.find(q => q[0] === this.hava)[2]); this.ad = havaAdi(this.hava); this.saat = ((saat % 24) + 24) % 24; this.#hesapla(); return this; }
  // sürüş boyunca saat gerçek hızıyla akar; ışık saniyede bir yeniden hesaplanır (o karede true döner)
  ilerlet(dt) { this.saat = (this.saat + dt / 3600) % 24; if ((this.bek = (this.bek || 0) + dt) < 1) return false; this.bek = 0; this.#hesapla(); return true; }
  get olagan() { return this.hava === 'acik' && !this.far; }      // gündüz ve açık: ayrıca yazmaya değmez
  #hesapla() {
    const g = gunes(this.saat), h = g.h, kap = this.kap, L = i => oku(GOK, h, i); this.h = h; this.yon = g.d;
    // kapalı gök: gündüz grisi güneşle kararır, gece şehrin turuncumsu ışığı kalır
    const kb = oku(KAPALI, h, 1) * this.kb, sic = 1 - yum(h, 3, 16) * .999, gk = 1 - yum(h, -12, -4), ku = topla(carp(kat([.25, .285, .33], [.27, .262, .30], sic), kb), carp([.0125, .0115, .0125], gk)), kf = topla(carp(kat([.40, .435, .47], [.47, .405, .41], sic), kb), carp([.034, .027, .023], gk));
    this.parlak = kat(yum(h, -9, 26) ** 1.35, kb, kap);      // gökten gelen ışık (açık öğle 1)
    this.karanlik = 1 - yum(h, -9, 1.5); this.lamba = h < -.2 || (kap > .5 && kb < .26); this.gk = gk;
    const S = oku(GUNES, h, 2); this.gunesG = S * (1 - kap) + .28 * kap * oku(KAPALI, h, 1); this.gunesR = kat(oku(GUNES, h, 1), [.95, .97, 1], kap); this.golge = S > .05 && kap < .5; this.gunK = (S / 3.3) * (1 - .5 * kap);
    this.ust = L(1); this.ufuk = L(2); this.sicak = L(3); this.soguk = L(4); this.bulut = L(5); this.kapU = ku; this.kapF = kf; this.ortam = oku(ORTAM, h, 1) * (1 - kap * (.186 - .119 * gk)); this.notr = (.46 * yum(h, -9, 1) + .26 * yum(h, 4, 16)) * (1 - kap);
    // sis: renk ekrandaki haliyle; siste göğün tamamı bu renge döner
    const sk = topla(carp(kat([.61, .635, .65], [.62, .55, .50], sic * (1 - kap * .6)), kat(oku(KAPALI, h, 1), 1, 0) ** .8), carp([.030, .0245, .0195], gk)); this.sisR = sk; this.sisK = this.sis ? kis(150 / this.sis, 0, 1) : 0;
    this.uzak = kat(kat(L(6), topla(carp(kat([.328, .371, .407], [.35, .32, .335], sic), kb), carp([.0123, .0110, .0110], gk)), kap), sk, this.sisK); const o = topla(this.sicak, this.soguk); this.uzS = this.sicak.map((q, i) => 2 * q / o[i]); this.uzC = this.soguk.map((q, i) => 2 * q / o[i]);
    // kabine tepeden düşen ışık: açık öğle, yağmur, gece ve yağmurlu gece için ölçülmüş değerlerin arası
    const ort = topla(topla(carp(this.ust, .3), carp(this.ufuk, .4)), carp(o, .15)), p = par(ort), so = ort.map(q => q + (p - q) * this.notr), k0 = [.5213, .5568, .6125]; const ac = so.map((q, i) => q * [.3218, .3506, .4255][i] / k0[i]), kk = carp(kat([.2701, .3044, .3466], [.31, .296, .305], sic), kb);
    this.isik = kat(p, kb * .36, kap) + .0145 * gk;      // göğün ortalama ışığı: ortam ışığı ölçüldükten sonraki değişim bununla izlenir
    this.isikO = kat(this.ufuk.map((q, i) => q / [.47, .645, .85][i]), ku.map((q, i) => q / [.25, .285, .33][i]), kap); this.kabin = topla(kat(ac, kk, kap), this.lamba ? carp(kat([.0555, .0383, .0218], [.0805, .0583, .0383], kap), .35 + .65 * this.karanlik) : [0, 0, 0]); this.yer = topla(carp(kat([.36, .36, .33], [.66, .69, .74], this.ort), kat(yum(h, -8, 24), kb * .62, kap)), carp([.02, .015, .011], this.karanlik));
    this.far = h < .3 || !!(this.yag || this.kar || this.sis || this.dolu) || this.lamba; this.sil = !!(this.yag || this.kar); this.sisF = this.sis > 0 && this.sis < 260; this.derece = Math.round(17 + 5.5 * Math.sin((this.saat - 9.5) / 24 * 2 * Math.PI) + this.der);
  }
  // kısa anlatım: "19:50, karlı"
  yaz() { return `${saatYaz(this.saat)}, ${this.ad.toLocaleLowerCase('tr')}`; }
}
