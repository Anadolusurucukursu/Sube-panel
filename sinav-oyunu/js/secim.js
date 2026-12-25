// "Saat ve hava" paneli: saat kaydırma çubuğuyla günün her anına, düğmelerle hazır vakitlere ve hava durumlarına ayarlanır.
// Menüde durur; serbest sürüşte durdurma penceresine taşınır.
import { Kosul, SAATLER, HAVALAR, havaAdi, saatYaz, gunes } from './kosul.js';

// 32'lik çizimlerin parçaları
const BULUT = 'M9.7 24.6a5.3 5.3 0 0 1-.6-10.5 7.5 7.5 0 0 1 14.3-1 5.8 5.8 0 0 1-.5 11.5z', tane = L => `<path d="${L.map(([x, y]) => `M${x} ${y - 2.3}v4.6M${x - 2} ${y - 1.15}l4 2.3M${x + 2} ${y - 1.15}l-4 2.3`).join('')}" stroke-width="1.5"/>`, ust = `<path d="${BULUT}" transform="translate(0 -5.6)"/>`;
const CIZ = {
  gunes: '<circle cx="16" cy="16" r="5.4"/><path d="M16 3.6v3.6M16 24.8v3.6M3.6 16h3.6M24.8 16h3.6M7.2 7.2l2.6 2.6M22.2 22.2l2.6 2.6M24.8 7.2l-2.6 2.6M9.8 22.2l-2.6 2.6"/>',
  ay: '<path d="M26 19.2A10.4 10.4 0 1 1 12.8 6a8.2 8.2 0 0 0 13.2 13.2z"/>',
  parcali: `<path d="${BULUT}" transform="translate(-2.6 1.6)"/><path d="M17.6 7.9a4.6 4.6 0 1 1 6.9 6M20.9 1.4v2M28.4 4.4 27 5.8M31 11.6h-2M13.6 4.4 15 5.8"/>`,
  parcaliGece: `<path d="${BULUT}" transform="translate(-2.6 1.6)"/><path d="M18 7.6a6 6 0 0 1 4.6-5.2 5.4 5.4 0 0 0 6.4 7.4 6 6 0 0 1-4.3 4.2"/>`,
  kapali: `<path d="${BULUT}" transform="translate(-2.2 2)"/><path d="M14.2 7.4a6.6 6.6 0 0 1 12.2.9 5 5 0 0 1 .7 9.3"/>`,
  ruzgar: '<path d="M4 12.4h15.6a3.8 3.8 0 1 0-3.6-5M4 18h20.6a3.8 3.8 0 1 1-3.6 5M4 23.6h8.6a2.8 2.8 0 1 1-2.6 3.7"/>',
  sis: '<path d="M5 8.4h13M22 8.4h5M8 13.4h19M5 18.4h6M15 18.4h12M5 23.4h16"/>',
  ciseleme: ust + '<path d="M11 22.4l-.5 1.6M17 22.4l-.5 1.6M23 22.4l-.5 1.6M13.6 26.8l-.5 1.6M19.6 26.8l-.5 1.6"/>',
  yagmur: ust + '<path d="M11.4 22.2l-1.8 5M17.4 22.2l-1.8 5M23.4 22.2l-1.8 5"/>',
  saganak: ust + '<path d="M9.4 21.8 6.8 29M14.4 21.8 11.8 29M19.4 21.8 16.8 29M24.4 21.8 21.8 29"/>',
  firtina: ust + '<path d="M17.6 17.4l-4.4 6h4.6l-3.2 6"/><path d="M9 22.2l-1.6 4.4M24.4 22.2l-1.6 4.4"/>',
  dolu: ust + '<g fill="currentColor" stroke="none"><circle cx="10.4" cy="24" r="1.9"/><circle cx="16.6" cy="27.6" r="1.9"/><circle cx="22.8" cy="24" r="1.9"/></g>',
  kar: ust + tane([[10, 24.6], [16.4, 27.8], [22.8, 24.6]]),
  tipi: '<path d="M4 9.4h14.6a3.4 3.4 0 1 0-3.2-4.5M4 14.8h20.2a3.4 3.4 0 1 1-3.2 4.5"/>' + tane([[7, 21.4], [13.4, 25.8], [20.4, 27.6], [27, 9]]),
  buz: '<path d="M16 3.6v24.8M5.3 9.8l21.4 12.4M26.7 9.8 5.3 22.2M12.6 5.6 16 9l3.4-3.4M12.6 26.4 16 23l3.4 3.4M5.4 13.8l4.6-1.3-1.3-4.6M26.6 18.2 22 19.5l1.3 4.6M26.6 13.8 22 12.5l1.3-4.6M5.4 18.2l4.6 1.3-1.3 4.6"/>',
};
const ikon = (id, gece) => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CIZ[id === 'acik' ? (gece ? 'ay' : 'gunes') : id === 'parcali' && gece ? 'parcaliGece' : id]}</svg>`;
const yap = (ad, ozellik = {}, ...ic) => { const e = Object.assign(document.createElement(ad), ozellik); e.append(...ic); return e; };

// çubuğun zemini: güneşin o saatteki yüksekliğine göre gök rengi
const GOK = [[-16, 14, 22, 48], [-7, 38, 50, 98], [-3, 112, 96, 146], [0, 236, 146, 102], [4, 250, 200, 138], [11, 156, 200, 238], [30, 104, 172, 238], [70, 78, 154, 236]];
const gokSeridi = () => `linear-gradient(90deg,${Array.from({ length: 97 }, (_, i) => { const h = Math.max(-16, gunes(i / 4 % 24).h), n = Math.max(1, GOK.findIndex(g => g[0] >= h)), [a, b] = [GOK[n - 1], GOK[n]], k = (h - a[0]) / (b[0] - a[0]); return `rgb(${[1, 2, 3].map(q => Math.round(a[q] + (b[q] - a[q]) * k)).join(' ')}) ${(i / .96).toFixed(1)}%`; }).join(',')})`;
// seçimin sürüşe etkisi, tek satırda
function etki(k) {
  const yol = k.buz ? 'Yol buzlu' : k.ort > .5 ? 'Yol karlı' : k.dolu ? 'Yol ıslak ve dolu taneleriyle kaplı' : k.isl > .5 ? 'Yol ıslak' : k.isl ? 'Yol nemli' : 'Yol kuru', c = [k.tut < .9 ? `${yol}: durma mesafesi kuru yoldakinin yaklaşık ${(1 / k.tut).toFixed(1).replace('.', ',')} katı.` : `${yol}.`];
  if (k.sis) c.push(`Görüş ${Math.round(k.sis / 100) * 100} metre kadar.`); if (k.far || k.sil) c.push(k.far && k.sil ? 'Farları ve silecekleri açman gerekir.' : 'Farları yakman gerekir.'); return c.join(' ');
}

export class Secim {
  // kok: boş <details>. degis(saat, hava, bitti): seçim değiştikçe çağrılır; çubuk sürüklenirken bitti false gelir
  constructor(kok, degis) {
    this.kok = kok; this.degis = degis; this.saat = 13; this.hava = 'acik'; this.k = new Kosul();
    this.ozet = yap('b'); this.isi = yap('small'); this.sim = yap('span'); const bas = yap('summary', {}, this.sim, yap('div', {}, yap('small', { textContent: 'Saat ve hava' }), this.ozet), this.isi);
    const c = this.cubuk = yap('input', { type: 'range', id: 'h-cubuk', min: 0, max: 1435, step: 5 }); c.setAttribute('aria-label', 'Saat'); c.style.setProperty('--gok', gokSeridi()); this.no = yap('output', { htmlFor: 'h-cubuk' });
    c.oninput = () => { this.saat = c.value / 60; this.#yaz(); this.son ??= setTimeout(() => { this.son = null; degis(this.saat, this.hava, false); }, 110); }; c.onchange = () => { clearTimeout(this.son); this.son = null; degis(this.saat, this.hava, true); };
    const dug = (deger, ...ic) => { const b = yap('button', { value: deger, type: 'button' }, ...ic); return b; }; this.an = SAATLER.map(([, ad, t]) => { const b = dug(t, ad); b.onclick = () => this.#sec(t, this.hava); return b; });
    const simdi = dug('', 'Şimdi'); simdi.title = 'Bu cihazın saati'; simdi.onclick = () => { const d = new Date(); this.#sec(d.getHours() + d.getMinutes() / 60, this.hava); };
    this.hd = HAVALAR.map(([id, ad]) => { const s = yap('span'), b = dug(id, s, ad); b.sim = s; b.onclick = () => this.#sec(this.saat, id); return b; }); this.not = yap('p');
    const grup = (sinif, ad, L) => { const g = yap('div', { className: sinif }, ...L); g.setAttribute('role', 'group'); g.setAttribute('aria-label', ad); return g; };
    kok.replaceChildren(bas, yap('div', { className: 'h-ic' }, yap('div', { className: 'h-saat' }, this.no, c), grup('h-an', 'Günün vakti', [...this.an, simdi]), grup('h-hava', 'Hava', this.hd), this.not)); this.#yaz();
  }
  // dışarıdan (oyunda ilerleyen saat, sınama)
  goster(saat, hava) { this.saat = saat; this.hava = hava; this.#yaz(); }
  #sec(t, h) { this.saat = t; this.hava = h; this.#yaz(); this.degis(t, h, true); }
  #yaz() {
    const k = this.k.kur(this.saat, this.hava), s = saatYaz(this.saat), gece = k.h < -1; this.ozet.textContent = `${s}, ${havaAdi(this.hava).toLocaleLowerCase('tr')}`; this.isi.textContent = `${k.derece} °C`; this.no.textContent = s; this.cubuk.value = Math.round(this.saat * 60) % 1440; this.cubuk.setAttribute('aria-valuetext', s);
    for (const b of this.an) b.setAttribute('aria-pressed', saatYaz(+b.value) === s); for (const b of this.hd) b.setAttribute('aria-pressed', b.value === this.hava);
    if (this.gece !== gece) { this.gece = gece; for (const b of this.hd) if (b.sim.innerHTML === '' || b.value === 'acik' || b.value === 'parcali') b.sim.innerHTML = ikon(b.value, gece); } const y = this.hava + gece; if (this.sy !== y) { this.sy = y; this.sim.innerHTML = ikon(this.hava, gece); } this.not.textContent = etki(k);
  }
}
