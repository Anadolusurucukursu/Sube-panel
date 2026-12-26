// Oyunun ana dosyası: yükleme, menü, girdi, kameralar, aynalar, gösterge, uyarılar ve sonuç ekranı.
import * as THREE from '../vendor/three.module.min.js';
import { Harita } from './harita.js';
import { Araba, CLIO } from './fizik.js';
import { Ayak, gerekenFren } from './ayak.js';
import { Trafik, DINGIL } from './trafik.js';
import { Sinav, GOREV } from './sinav.js';
import { Oto } from './oto.js';
import { ClioModel, Filo, aracYukle, yuvarlak } from './arac.js';
import { Insanlar } from './insan.js';
import { clioYukle } from './clio.js';
import { kabinYukle } from './kabin.js';
import { cevreIndir } from './cevre.js';
import { getir, dene, inis } from './kaynak.js';
import { Dunya } from './dunya.js';
import { dokulariSil } from './doku.js';
import { KATMAN } from './golge.js';
import { Ses, Anlatici } from './ses.js';
import { Takim } from './takim.js';
import { Kurulum } from './kurulum.js';
import { Defter, Kayitlar, sade } from './kursiyer.js';
import { Kayitci, Oynatici } from './tekrar.js';
import { Kosul, saatYaz } from './kosul.js';
import { Secim } from './secim.js';

const $ = q => document.querySelector(q), G = document.body, V3 = THREE.Vector3;
const kis = (v, a, b) => v < a ? a : v > b ? b : v, acf = a => Math.atan2(Math.sin(a), Math.cos(a)), yak = (a, b, k) => a + (b - a) * Math.min(1, k);
const dokun = matchMedia('(pointer: coarse)').matches, sakin = matchMedia('(prefers-reduced-motion: reduce)');   // sakin: kullanıcı cihazında hareketi azaltmışsa kamera sallanmaz

/* ------------------------------------------------------------------ ayarlar */
const KAYIT = 'sinav-oyunu-ayar';
const ayar = { vites: 'oto', kamera: 'ic', trafik: 'normal', kalite: 'oto', ses: true, anlat: true, cizgi: false, sensor: true, dir: dokun, aci: 1, ekran: 'tek', saat: 13, hava: 'acik' };   // aci: iç görüş açısının çarpanı, saat: günün saati (0-24)

try { const k = JSON.parse(localStorage.getItem(KAYIT) || '{}'); for (const a in ayar) if (typeof k[a] === typeof ayar[a]) ayar[a] = k[a]; if (k.saat == null && k.zaman === 'gece') ayar.saat = 22.5; } catch { /* kayıt yoksa varsayılan */ }
const kaydet = () => { try { localStorage.setItem(KAYIT, JSON.stringify(ayar)); } catch { /* depolama kapalı olabilir */ } };
const TRAFIK = { az: 5, normal: 9, cok: 18 };
// oran: piksel oranı üst sınırı, ayna: ayna çözünürlüğü, aynaKare: bir karede en çok kaç ayna çizilir (4: hepsi, balkonlarla), aynaUzak: aynada görünen uzaklık, model: Clio boya dokusu
const KALITE = {
  dusuk: { an: 2, doku: 512, zemin: 512, zeminN: 0, golge: { kendi: 768, trafik: 512, yakin: 1024, uzak: 1024, yR: 18, uR: 100, ornek: 4 }, uzak: 800, ince: 180, ot: 0, cephe: 256, balkon: 1, arac: .5, gok: .5, kabin: 1024, yaprak: 256, agacYakin: 34, agacKap: 60, agacPay: .6, a2c: 1, levha: 512, kopya: 0, damla: 1300, sicra: 0, yansi: 5, oran: 1, ayna: 288, aynaKare: 2, aynaUzak: 130, model: 1024, ornek: 0 },
  orta: { an: 4, doku: 512, zemin: 1024, zeminN: 512, golge: { kendi: 1024, trafik: 1024, yakin: 1024, uzak: 1536, yR: 20, uR: 130, ornek: 6 }, uzak: 1100, ince: 260, ot: 500, cephe: 512, balkon: 1, arac: .625, kabin: 1536, yaprak: 512, agacYakin: 55, agacKap: 130, agacPay: .85, a2c: 1, levha: 1024, kopya: 1, damla: 3400, sicra: 240, yansi: 8, oran: 1.35, ayna: 448, aynaKare: 3, aynaUzak: 180, model: 1024, ornek: 0 },
  yuksek: { an: 8, doku: 1024, zemin: 1024, zeminN: 1024, golge: { kendi: 1536, trafik: 1024, yakin: 2048, uzak: 2048, yR: 26, uR: 170, ornek: 9 }, uzak: 1400, ince: 380, ot: 1400, cephe: 512, balkon: 1, arac: 1, kabin: 2048, yaprak: 512, agacYakin: 85, agacKap: 260, agacPay: 1, a2c: 1, levha: 1024, kopya: 1, damla: 5600, sicra: 420, yansi: 12, oran: 1.6, ayna: 640, aynaKare: 4, aynaUzak: 260, model: 2048, ornek: 4 },
};

/* --------------------------------------------------------------- çizim kurulumu */
const ses = new Ses(), anlat = new Anlatici(), tuval = $('#c'), sahneE = $('#sahne');
let r = null;
try {
  r = new THREE.WebGLRenderer({ canvas: tuval, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.42; r.autoClear = false;
} catch { r = null; }

// hafif: oyun ekrandayken ekran kartı bağlantısı kaç kez koptu. Bellek yetmiyor demektir, her seferinde bir kademe hafifi kurulur
let hafif = 0, gorunT = 0; const KADEME = ['dusuk', 'orta', 'yuksek'], kaliteSec = () => KADEME[Math.max(0, KADEME.indexOf(kaliteBul()) - hafif)];
function kaliteBul() {
  if (ayar.kalite !== 'oto') return ayar.kalite;
  let gpu = ''; try { const gl = r.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { /* ad gizli */ }
  if (/swiftshader|llvmpipe|software|mali-[4t]|adreno \(tm\) [345]|powervr/i.test(gpu)) return 'dusuk';
  const cek = navigator.hardwareConcurrency || 4, bel = navigator.deviceMemory || 4;
  if (dokun) return cek >= 6 && bel >= 4 ? 'orta' : 'dusuk';
  return /intel|radeon\(tm\) graphics|vega \d\b/i.test(gpu) || cek < 4 ? 'orta' : 'yuksek';
}

let W, H, D, F, M, Y, a, T, S, O = null, K, sahne, seviye = '';
let durum = 'yukle';                     // yukle | menu | oyun | mola | son | tekrar
const kayitci = new Kayitci();           // sürüşün son saniyeleri, hatayı yeniden izlemek için
let izle = false, mod = 'sinav', gorev = null, kamera = ayar.kamera, kalkti = false, basS = 0;
const kam = new THREE.PerspectiveCamera(58, 1, .4, 1500), aynaKam = new THREE.PerspectiveCamera(20, 1, .06, 420);
const ayna = {};                         // ic | sol | sag → hedef doku

function aynaKur() {
  for (const [ad, w, h] of [['ic', 1, .25], ['sol', .62, .375], ['sag', .62, .375]]) {
    const t = ayna[ad]?.t || new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: K.ornek, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); t.samples = K.ornek; t.setSize(Math.round(K.ayna * w), Math.round(K.ayna * h));
    t.texture.wrapS = THREE.RepeatWrapping; t.texture.repeat.x = -1; t.texture.offset.x = 1; ayna[ad] = { t, en: w / h, son: -99 };
  }
}

// Ekran kartı bağlantısı koparsa (telefonda uygulama değiştirince olabilir) bağlantı dönünce dünya baştan kurulur. koru: sürüş, puan ve kayıt olduğu gibi kalır.
// Kuruluş sürerken kopup dönerse bir kez daha kurulur
let kuruluyor = false, donus = 0;
async function dunyaKur(koru) {
  kuruluyor = true; try { for (let n = -1; n !== donus;) { n = donus; try { await kurBir(koru); } catch (e) { if (n === donus && !r.getContext().isContextLost()) throw e; } } } finally { kuruluyor = false; }
}
const perde = ac => { $('#perde').hidden = !ac; for (const q of ['mola', 'uyari', 'sonuc', 'tekrar']) $('#' + q).inert = ac; };
document.addEventListener('visibilitychange', () => { if (!document.hidden) gorunT = performance.now(); });
tuval.addEventListener('webglcontextlost', () => { if (!document.hidden && performance.now() - gorunT > 5000) hafif++; if (durum === 'oyun') mola(true); if (durum !== 'menu' && durum !== 'yukle') { cubukBas(); ilerleme('Bekleniyor', 0); perde(true); setTimeout(() => { if (!kuruluyor && r.getContext().isContextLost()) ilerleme('Görüntü geri gelmedi. Sayfayı yenile.', 0); }, 15000); } });
tuval.addEventListener('webglcontextrestored', () => { donus++; if (kuruluyor || !sahne) return; if (durum === 'oyun') mola(true); const koru = durum !== 'menu'; if (koru) perde(true); dunyaKur(koru).then(() => { if (r.getContext().isContextLost()) return; perde(false); if (durum === 'mola') $($('#uyari').hidden ? '#o-devam' : '#u-1').focus(); }).catch(hataGoster); });
async function kurBir(koru) {
  const once = durum; durum = 'yukle'; if (!koru) kapi(false); K = { ...KALITE[seviye = kaliteSec()] }; let sil = null;
  if (sahne) { cubukBas(); sahne.traverse(o => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); m.dispose?.(); } o.dispose?.(); }); sil = dokulariSil(); D?.golge?.sil(); }
  sahne = new THREE.Scene(); aynaKur(); ilerleme('Clio iniyor', .43); await clioYukle(K.model);      // duran araçlar da araba verisini kullanır, dünya ondan sonra kurulur
  D = new Dunya(sahne, r, H, K); await D.kur((ad, o) => ilerleme(ad, .45 + o * .5)); D.gunes.layers.enable(1); if (koru) { D.hava(kosul); D.hv.sakin = sakin.matches; } else havaKur();
  ilerleme('Araçlar hazırlanıyor', .96); await Promise.all([aracYukle(K), kabinYukle(K)]);
  F = new Filo(sahne, 60, 1, 160); F.hv = D.hv; Y = new Insanlar(sahne, F.golge, D.insanM, seviye === 'dusuk' ? .7 : 1); M?.sil.birak(); M = new ClioModel({ N: K.model, kopya: K.kopya, rtIc: ayna.ic.t.texture, rtSol: ayna.sol.t.texture, rtSag: ayna.sag.t.texture }); M.kok.traverse(o => { o.layers.set(1); if (o.isMesh && !o.renderOrder && !o.material.transparent) o.renderOrder = -2; }); for (const q of M.maske) q.layers.set(KATMAN.MASKE); M.aynaG.layers.set(KATMAN.AYNA); sahne.add(M.kok, M.golge); if (M.ayna) for (const k of ['ic', 'sol', 'sag']) M.ayna[k].userData.ad = k;
  sahne.add(cizgi.m); boyut(); if (!koru) vitrin(); else if (once === 'tekrar') oynat.ks = -1; else koniler(kayitci.devrik.map(q => q.e), true); ilerleme('Hazır', 1); if (!koru) kapi(true); ekTaze = true; durum = koru ? once : 'menu'; if (sil) setTimeout(sil, 2500);
}

// saat ve hava: görüntü, yolun tutuşu, trafik ve sesler aynı Kosul'dan okur. isikYak: far ve silecek koşulun gerektirdiği gibi açık
const kosul = new Kosul(ayar.saat, ayar.hava), isikYak = () => { a.far = kosul.far; a.silecek = kosul.sil; };
function havaKur(tam = true) { kosul.kur(ayar.saat, ayar.hava); D.hava(kosul, tam); D.hv.sakin = sakin.matches; if (a) a.tut = kosul.tut; if (T) T.kos = kosul; }

/* ----------------------------------------------------------------- yol çizgisi */
const cizgi = (() => {                   // önündeki yolu ya da geri park izini zeminde gösterir
  const n = 64, g = new THREE.BufferGeometry(), P = new Float32Array(n * 6), I = []; for (let i = 0; i < n - 1; i++) I.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#2f86ff', transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.frustumCulled = false; m.visible = false; m.renderOrder = 2; return { m, P, n, g, iz: {} };
})();
function seritO(s) {
  const id = S.sirali[S.gi]?.id; if (id === 'fren' && s > 4508 && s < 4584) return 3.1; if (id === 'yokus' && s > 5150 && s < 5200) return 3.1; if (id === 'geri' && s > 5385 && s < 5450) return 3.15; if (id === 'bitis' && s > 6394) return 3.1;
  return Oto.prototype.serit.call({ H }, s);
}
const O2 = Object.create(Oto.prototype, { H: { get: () => H } });      // yalnız yol hesabı için
function cizgiCiz() {
  const ac = ayar.cizgi && durum === 'oyun' && !izle && mod !== 'serbest'; cizgi.m.visible = ac; if (!ac) return;
  const id = S.sirali[S.gi]?.id, { P, n } = cizgi; let N = []; const geri = S.durum.park && (id === 'dik' ? S.durum.hazir : id === 'paralel'), G = id === 'dik' && (cizgi.gir ??= Oto.prototype.yolGiris.call({ H }));   // G: L parkın durma şeridine giriş
  if (id === 'udonus' && (S.s > 520 || S.durum.ic)) {      // U dönüşü: kutuya girene dek örnek yol, içeride aracın o anki yerinden çizilen iz
    const D = S.durum, u = Oto.prototype, ic = D.ic || D.cik, y = ic ? u.rehberU.call(O2, a, D.k ?? 0) : (cizgi.u ??= u.yolU.call(O2).a); let b = 0, o = kis(1.45, S.o - 1.2, S.o + 1.2);
    if (!ic) for (let s = S.s + 5; s < 586 && N.length < n; s++, o += kis(1.45 - o, -.18, .18)) N.push(H.rota.nokta(s, o));
    if (!ic && !N.length) { let en = 1e9; y.forEach((p, i) => { const q = Math.hypot(p.x - a.x, p.y - a.y); if (q < en) { en = q; b = i; } }); }
    const e = Math.min(y.length - 1, b + 240), m = N.length, k = n - m; for (let i = 0; i < k; i++) N.push(y[m ? Math.min(y.length - 1, i * 10) : Math.round(b + i / (n - 1) * (e - b))]);
  } else if (geri) { const y = (cizgi.iz[id] ??= Oto.prototype.yolGeri.call({ H }, id).yol); for (let i = 0; i < n; i++) N.push(y[Math.round(i / (n - 1) * (y.length - 1))]); }
  else { let o = null; for (let i = 0; i < n; i++) { const s = Math.min(W.rlen - 1, S.s + 5 + i); if (G && s > G.s) { N.push(G.yol[Math.min(G.yol.length - 1, Math.round((s - G.s) * 10))]); continue; } const h = seritO(s), g = S.o - H.kayma(S.s); if (o == null) o = kis(h, g - 1.2, g + 1.2); else { o += O2.kayO(s - 1, s); o += kis(h - o, -.18, .18); } N.push(H.rota.nokta(s, o + H.kayma(s))); } }
  const w = .16; for (let i = 0; i < n; i++) { const p = N[i], x = Math.sin(p.th) * w, y = Math.cos(p.th) * w; for (const [j, k] of [[0, 1], [3, -1]]) { const X = p.x + x * k, Y = p.y - y * k; P[6 * i + j] = X; P[6 * i + j + 1] = H.h(X, Y) + .025; P[6 * i + j + 2] = -Y; } } cizgi.g.attributes.position.needsUpdate = true;
}

/* ---------------------------------------------------------------------- girdi */
const tus = new Set(), pedal = { gaz: 0, fren: 0, kav: 0 }, tek = { tut: null, aci: 0, son: 0 }, ayak = new Ayak(); let bekVites = null, bekKod = null, bekKodT = 0, kolAcik = 0, arkaya = false, kolda = false;
const bas = (...k) => k.some(q => tus.has(q));
function girdi(dt) {
  if (O) return O.girdi(dt); let ham = false, kavPedal = false; if (takim.dolu) { takim.al(dt); takimIs(); }
  let yon = (bas('ArrowLeft', 'KeyA') ? 1 : 0) - (bas('ArrowRight', 'KeyD') ? 1 : 0), aci = tek.tut != null ? tek.aci : null, gaz = pedal.gaz, fren = pedal.fren, kav = pedal.kav;
  // W ve S gerçek bir ayak gibi basar; önde duran araç ya da kırmızı ışık çok yakınsa fren hemen dibe iner
  let durma = 99; for (const q of T.isik) { const x = q.s - 6.03 - S.s; if (q.es == null && q.durum !== 'y' && x > -1 && x < durma) durma = x; } { const x = T.yaya.dur(S.s, S.o); if (x != null && x < durma) durma = x; }
  ayak.bas(dt, bas('ArrowUp', 'KeyW'), bas('ArrowDown', 'KeyS'), a, !!S.durum.kom || gerekenFren(a, a.trafik, durma) > 3.4 * kosul.tut ** .38); gaz = Math.max(gaz, ayak.gaz); fren = Math.max(fren, ayak.fren); if (bas('ShiftLeft', 'ShiftRight')) kav = 1; if (yon || aci != null) kolda = false;
  if (takim.dolu) { const V = takim.v; if (V.aci != null && tek.tut == null) { aci = V.aci; ham = true; yon = 0; } if (V.gaz || V.fren || V.kav) ham = true; gaz = Math.max(gaz, V.gaz ** PEDAL.gaz); fren = Math.max(fren, V.fren ** PEDAL.fren); kavPedal = takim.debriyaj && !bas('ShiftLeft', 'ShiftRight'); if (kavPedal) kav = Math.max(kav, V.kav); if (ham) takimT = performance.now(); }
  let pad = false; try { for (const p of navigator.getGamepads?.() || []) { if (!p || p.mapping !== 'standard' || takim.kullanir(p)) continue; pad = true; const x = p.axes[0] || 0; if (Math.abs(x) > .1 && !yon && aci == null) { yon = -Math.sign(x) * ((Math.abs(x) - .1) / .9) ** 1.4; kolda = true; } gaz = Math.max(gaz, p.buttons[7]?.value || 0); fren = Math.max(fren, p.buttons[6]?.value || 0); if (p.buttons[4]?.pressed) kav = 1; } } catch { /* oyun kolu yok */ } if (!pad) kolda = false;
  if (bekKod && (bekKodT -= dt) < 0) bekKod = null; else if (bekKod && vitesOlur(bekKod)) { a.kodAl(bekKod); bekKod = null; }
  if (bekVites != null) { kav = 1; if (a.kavrama > .7) { a.vitesAl(bekVites); bekVites = null; } }
  return { gaz, fren, kavrama: kav, kavramaHiz: kavPedal ? 16 : a.vx < 1.5 ? .85 : 2.4, yon, aci, kol: kolda, ham };
}
// Direksiyon seti: kol, düğme ve pedallar. Kol olarak atananlar (el freni, kemer, sinyal, kontak) aletteki konumla aynı kalır, düğmeler her basışta değiştirir
const takim = new Takim(); let kolYeri = null, takimT = -1e9, kontakAcik = false; const kolmu = k => !!takim.es[k]?.kol;
function takimIs() {
  const t = takim, Y = t.yeni, B = t.biten, A = t.acik, E2 = t.es; if (t.koptu) { t.koptu = false; if (durum === 'oyun') mola(true, 'Direksiyon setinin bağlantısı koptu. Kabloyu kontrol et, sonra devam et.'); return; }
  if (E2.elf) { if (kolmu('elf') ? a.elfreni !== A.elf : Y.has('elf')) is.elf(); } if (E2.kemer) { if (kolmu('kemer') ? a.kemer !== A.kemer : Y.has('kemer')) { a.kemer = !a.kemer; ses.cal('kemer'); } }
  for (const [k, y] of [['sol', -1], ['sag', 1]]) if (Y.has(k)) { if (kolmu(k)) { if (a.sinyal !== y) sinyal(y); } else sinyal(y); } else if (kolmu(k) && B.has(k) && a.sinyal === y) sinyal(y);
  if (E2.kontak && !kolmu('kontak')) { if (Y.has('kontak')) kontak(); }
  else if (E2.kontak) { if (Y.has('kontak') && !a.motor) kontak(); if (A.kontak) kontakAcik = true; else if (kontakAcik && a.motor && a.mars <= 0) { if (Math.abs(a.vx) < .5) { a.marsBas(); kontakAcik = false; } else if (B.has('kontak')) bildir('Motoru kapatmak için önce dur'); } }   // yürürken kapatılan kontak motoru araç durunca durdurur
  for (const k of ['dortlu', 'far', 'silecek']) if (E2[k] && (kolmu(k) ? a[k] !== A[k] : Y.has(k))) is[k]();
  if (Y.has('korna')) is.korna(); if (Y.has('kamera')) is.kamera(); if (Y.has('dur')) { mola(true); return; }
  const v = t.v.vites; if (v != null) { if (v !== kolYeri) { if (kolYeri != null || v) vitesSec(v < 0 ? 'R' : a.otomatik ? (v ? 'D' : 'N') : v || 'N'); kolYeri = v; } else if (!a.otomatik && a.vites !== v && bekVites == null && (!v || !a.motor || a.kavrama >= .6) && !(v < 0 && a.vx > 1)) a.vitesAl(v); }   // kol viteste bekliyorsa debriyaja basılınca geçer
  if (Y.has('art')) { if (a.otomatik) vitesSec(a.kod === 'R' ? 'N' : 'D'); else vitesSec(a.vites < 0 ? 'N' : Math.min(5, a.vites + 1)); } if (Y.has('azalt')) { if (a.otomatik) vitesSec(a.kod === 'D' ? 'N' : 'R'); else vitesSec(a.vites > 1 ? a.vites - 1 : a.vites === 1 ? 'N' : 'R'); }
}
const vitesOlur = k => !(k === 'R' && a.vx > 1 || k === 'D' && a.vx < -1 || k === 'P' && Math.abs(a.vx) > .5);
function vitesSec(k) {                   // k: P R N D ya da -1..5
  if (izle) return; if (a.otomatik) { bekKod = null; if (a.fren > .04 && !vitesOlur(k)) { bekKod = k; bekKodT = 4; } else a.kodAl(k); return; }   // frende yavaşlarken seçilen vites araç durunca girer
  const g = k === 'R' ? -1 : k === 'N' ? 0 : +k; if (Number.isNaN(g)) return; if ((dokun || (takim.kolVites || takim.sirali) && !takim.debriyaj) && g && a.motor && a.kavrama < .7) bekVites = g; else a.vitesAl(g);
}
const hazirlikta = () => !kalkti && !izle && !S.bitti; let marsT = -99;
// Kontak: hazırlıkta ya da motor yeni çalışmışken ikinci basış motoru kapatmaz, yürürken de kapanmaz. Manuelde vitesteyken marş için vites boşa alınır
function kontak() {
  if (a.mars > 0) return; if (a.motor) { if (hazirlikta() || S.sure - marsT < 2.5) return; if (Math.abs(a.vx) > .5) return bildir('Motoru kapatmak için önce dur'); }
  else { marsT = S.sure; if (!a.otomatik && a.vites && a.kavrama < .7) { a.vitesAl(0); bekVites = null; bildir('Vites boşa alındı, motor çalışıyor'); } } a.marsBas();
}
const is = {
  kemer: () => { if (a.kemer && hazirlikta()) return; a.kemer = !a.kemer; ses.cal('kemer'); }, kontak, sol: () => sinyal(-1), sag: () => sinyal(1), ileri: () => vitesSec(a.otomatik ? 'D' : 1),
  elf: () => { a.elfreni = !a.elfreni; ses.cal(a.elfreni ? 'elfreni' : 'elinik'); }, dortlu: () => { a.dortlu = !a.dortlu; ses.cal('dugme'); }, far: () => { a.far = !a.far; ses.cal('dugme'); }, silecek: () => { a.silecek = !a.silecek; ses.cal('dugme'); }, korna: () => ses.cal('korna'), kamera: () => kameraSec(kamera === 'ic' ? 'dis' : 'ic'),
};
const sinyal = y => { a.sinyal = a.sinyal === y ? 0 : y; kolAcik = 0; ses.cal('dugme'); };
// Bir parmak fren pedalındayken tarayıcı ikinci parmak için "click" göndermez; sürüş düğmeleri bu yüzden parmak değdiği anda çalışır.
let dokT = -1e9; addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') dokT = performance.now(); }, true);
function dokunca(b, f) { b.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') f(); }); b.addEventListener('click', e => { if (!e.detail || performance.now() - dokT > 900) f(); }); }
const TUS = { KeyG: 'far', KeyY: 'silecek', KeyB: 'kemer', KeyI: 'kontak', KeyQ: 'sol', KeyE: 'sag', Space: 'elf', KeyX: 'dortlu', KeyH: 'korna', KeyC: 'kamera' };
const TUSAD = [['W S', 'Gaz ve fren (ok tuşları da olur)'], ['A D', 'Direksiyon (geri giderken ters tuşla topla)'], ['Q E', 'Sol ve sağ sinyal'], ['F N R P', 'İleri, boş, geri, park'], ['Shift + 1–5', 'Manuelde debriyaj ve vites'], ['Boşluk', 'El freni'], ['C', 'İçeriden / dışarıdan'], ['V', 'Arkaya bak (basılı tut)'], ['G Y', 'Farlar, silecekler'], ['B I X H', 'Kemer, kontak, dörtlü, korna'], ['Esc', 'Duraklat'], ['Fare', 'Sürükleyerek etrafa bak']];
// Harf tuşları klavyedeki yerine değil üstündeki harfe göre çalışır (Türkçe Q ve F); kontak için ı da i de olur. basili: tuş → o anda gördüğü iş
const basili = new Map(), yeri = e => e.code || String(e.key).toLowerCase(), kodu = e => { const h = e.key?.length === 1 ? e.key.toLocaleLowerCase('tr') : ''; return /^[abcdefghinpqrsvwxyı]$/.test(h) ? 'Key' + (h === 'ı' ? 'I' : h.toUpperCase()) : h === ' ' ? 'Space' : /^[jklmotuzçğöşü]$/.test(h) ? '' : e.code || e.key; };
const tuslariBirak = () => { tus.clear(); basili.clear(); takim.tus.clear(); arkaya = false; }; let izleT = -1e9;
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const c = kodu(e);
  if (c === 'Escape' && durum !== 'tekrar') { if (durum === 'oyun') mola(true); else if (durum === 'mola' && $('#uyari').hidden) mola(false); return; }
  if (durum === 'tekrar') { if (oynat.tus(c)) e.preventDefault(); return; }
  if (durum !== 'oyun') return; if (takim.dolu && takim.tusBas(yeri(e))) { e.preventDefault(); return; } if (!c) return; if (/^(Arrow|Space)/.test(c)) e.preventDefault(); tus.add(c); basili.set(yeri(e), c); if (e.repeat) return;
  if (c === 'KeyC') return kameraSec(kamera === 'ic' ? 'dis' : 'ic'); if (c === 'KeyV') { arkaya = true; return; } if (izle) { if (performance.now() - izleT > 6000 && (TUS[c] || /^(Arrow|Key[WASDFR])/.test(c))) { izleT = performance.now(); bildir('Örnek sürüş: araç kendisi gidiyor. Çıkmak için Esc'); } return; }
  if (TUS[c]) return is[TUS[c]](); if (c === 'KeyF') return vitesSec(a.otomatik ? 'D' : a.vites > 0 ? Math.min(5, a.vites + 1) : 1); if (c === 'KeyR') return vitesSec('R'); if (c === 'KeyN' || c === 'Digit0') return vitesSec('N'); if (c === 'KeyP') return a.otomatik && vitesSec('P'); const d = /^(?:Digit|Numpad)([1-5])$/.exec(c); if (d && !a.otomatik) vitesSec(+d[1]);
});
addEventListener('keyup', e => { takim.tusBirak(yeri(e)); const c = basili.get(yeri(e)) ?? kodu(e); basili.delete(yeri(e)); tus.delete(c); if (c === 'KeyV') arkaya = false; });
// Oyun başka bir sayfanın içinde açılabilir; yandaki yazı kutusu seçiliyken basılan tuşlar oyuna gelmez. Klavyeyle oynarken bu olursa oyun durur ve nedenini söyler; oyuna tıklayınca klavye geri gelir
let odakT = 0; addEventListener('blur', () => { tuslariBirak(); clearTimeout(odakT); odakT = setTimeout(() => { if (durum === 'oyun' && !izle && !kolda && performance.now() - takimT > 3000 && !G.classList.contains('dok') && !document.hasFocus()) mola(true, true); }, 300); });
addEventListener('pointerdown', () => { if (!document.hasFocus()) { window.focus(); if (durum === 'oyun') tuval.focus({ preventScroll: true }); } }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) { tuslariBirak(); if (durum === 'oyun') mola(true); ses.beklet(true); } else if (durum === 'oyun') ses.beklet(false); });

// ekrandaki direksiyon: parmağın çevirdiği açı kadar döner, bırakınca araç yürürken kendisi toplar
const PEDAL = { gaz: 1.25, fren: 1.5 };   // ekrandaki pedalın ilk yarısı yumuşaktır
{
  const el = $('#direksiyon'), ac = e => { const k = el.getBoundingClientRect(); return Math.atan2(e.clientY - k.top - k.height / 2, e.clientX - k.left - k.width / 2); };
  el.addEventListener('pointerdown', e => { if (izle) return; e.preventDefault(); el.setPointerCapture(e.pointerId); tek.tut = e.pointerId; tek.son = ac(e); tek.aci = a.dir; });
  el.addEventListener('pointermove', e => { if (tek.tut !== e.pointerId) return; const q = ac(e), d = acf(q - tek.son); tek.son = q; tek.aci = kis(tek.aci - d * 57.2958, -CLIO.direksiyonTur, CLIO.direksiyonTur); });
  const bit = e => { if (tek.tut === e.pointerId) tek.tut = null; }; el.addEventListener('pointerup', bit); el.addEventListener('pointercancel', bit); el.addEventListener('lostpointercapture', bit);
  for (const [id, ad] of [['p-gaz', 'gaz'], ['p-fren', 'fren'], ['p-kav', 'kav']]) {
    const p = $('#' + id), ol = e => { const k = p.getBoundingClientRect(); pedal[ad] = ad === 'kav' ? 1 : kis(.17 + (k.bottom - e.clientY) / Math.max(100, k.height) * .95, .15, 1) ** PEDAL[ad]; };
    p.addEventListener('pointerdown', e => { e.preventDefault(); p.setPointerCapture(e.pointerId); ol(e); }); p.addEventListener('pointermove', e => { if (p.hasPointerCapture(e.pointerId)) ol(e); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) p.addEventListener(t, () => { pedal[ad] = 0; });
  }
  for (const t of ['contextmenu', 'dblclick', 'gesturestart']) $('#oyun').addEventListener(t, e => e.preventDefault());
}

/* --------------------------------------------------------------------- kamera */
const bak = { yaw: 0, pit: 0, t: 9, oto: 0 }, yor = { yaw: 0, pit: .27, uz: 5.9, t: 9, th: 0, pUz: 8.2, pPit: .72, pYaw: .5, y: 0 }, sars = { g: 0, t: 0 }, kafa = { x: 0, vx: 0, z: 0, vz: 0 }; let egik = 0, geriY = 0;
{
  const par = new Map(); let ara = 0;
  tuval.addEventListener('pointerdown', e => { tuval.focus({ preventScroll: true }); tuval.setPointerCapture(e.pointerId); par.set(e.pointerId, [e.clientX, e.clientY]); ara = 0; });
  tuval.addEventListener('pointermove', e => {
    const p = par.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
    if (par.size === 2) { const [q, z] = [...par.values()], m = Math.hypot(q[0] - z[0], q[1] - z[1]); if (ara) yakinlas(ara / m); ara = m; return; }
    if (durum !== 'oyun' && durum !== 'tekrar') return; const k = 3.4 / Math.max(420, tuval.clientHeight); if (kamera === 'ic') { bak.yaw = kis(bak.yaw + dx * k, -2.9, 2.3); bak.pit = kis(bak.pit + dy * k, -.75, .5); bak.t = 0; } else { const P = parkta(); yor[P ? 'pYaw' : 'yaw'] = acf(yor[P ? 'pYaw' : 'yaw'] + dx * k * 1.2); const h = P ? 'pPit' : 'pit'; yor[h] = kis(yor[h] + dy * k, .06, 1.45); yor.t = 0; }
  });
  const bit = e => { par.delete(e.pointerId); ara = 0; }; tuval.addEventListener('pointerup', bit); tuval.addEventListener('pointercancel', bit); tuval.addEventListener('lostpointercapture', bit);
  tuval.addEventListener('wheel', e => { e.preventDefault(); if (durum === 'oyun' || durum === 'tekrar') yakinlas(1 + kis(e.deltaY, -120, 120) * .0012); }, { passive: false }); tuval.addEventListener('dblclick', () => { bak.yaw = bak.pit = 0; yor.yaw = 0; yor.pit = .27; if (kamera === 'ic') { ayar.aci = 1; kaydet(); } });
}
let aciT = 0; const yakinlas = k => {  // iki parmak ya da tekerlek: içeride görüş açısını, dışarıda uzaklığı değiştirir
  if (kamera === 'ic') { ayar.aci = kis(ayar.aci * k, .62, 1.35); clearTimeout(aciT); aciT = setTimeout(kaydet, 400); return; } const h = parkta() ? 'pUz' : 'uz'; yor[h] = kis(yor[h] * k, 4, 16);
};
const yatay = () => G.classList.contains('yat');   // dokunmatik ekran yan tutuluyor
// iç kameranın dikey yarım açısı (tanjant): geniş ekranda iki yan ayna da görüşe girer
const icTan = en => (ucAcik ? kis(.62 / en, .3, .6) : yatay() ? kis(1.79 / en, .58, .78) : kis(1.13 / en, .47, .84)) * ayar.aci;
const parkta = () => !!S && durum !== 'menu' && durum !== 'tekrar' && (!!S.durum.park || (a.vites === -1 && mod !== 'sinav'));
function kameraSec(k) { kamera = k; ayar.kamera = k; kaydet(); ses.cal('dugme'); hudKamera(); }

const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), p1 = new V3(), eks = new V3(0, 1, 0), ekx = new V3(1, 0, 0);
function yerlesik(k, x, y, z, yaw, pit, takip = 1) { // kamerayı araç gövdesine göre koy; yaw 0 ileri, + sol
  M.govde.localToWorld(k.position.set(x, y, z)); M.govde.getWorldQuaternion(q1); if (takip < 1) { M.kok.getWorldQuaternion(q2); q1.slerpQuaternions(q2, q1.clone(), takip); }
  k.quaternion.copy(q1).multiply(q3.setFromAxisAngle(eks, yaw - Math.PI / 2)).multiply(q3.setFromAxisAngle(ekx, pit)); k.updateMatrixWorld();
}
function engel(x0, y0, x1, y1) {        // araçla dış kamera arasında duvar/bina varsa görüş mesafesi oranı
  let en = 1; if (a.ust) return en; const dx = x1 - x0, dy = y1 - y0; for (const e of H.yakin((x0 + x1) / 2, (y0 + y1) / 2, 9)) { if (e.t !== 1 || e.tur === 'bariyer' || e.tur === 'çit') continue; const ex = e.bx - e.ax, ey = e.by - e.ay, d = dx * ey - dy * ex; if (Math.abs(d) < 1e-6) continue; const t = ((e.ax - x0) * ey - (e.ay - y0) * ex) / d, u = ((e.ax - x0) * dy - (e.ay - y0) * dx) / d; if (t > .05 && t < en && u > -.02 && u < 1.02) en = t; } return en;
}
function kafaSalla(dt) {                // sürücünün başı: frende öne, gazda arkaya, virajda dışa gider ve geri gelir
  if (sakin.matches) { sars.g = kafa.x = kafa.z = 0; return; } const h = dt / 2, X = kis(-a.ax * .0075, -.05, .075), Z = kis(a.ay * .004, -.035, .035); for (let i = 0; i < 2; i++) { kafa.vx += ((X - kafa.x) * 150 - kafa.vx * 13) * h; kafa.x += kafa.vx * h; kafa.vz += ((Z - kafa.z) * 120 - kafa.vz * 12) * h; kafa.z += kafa.vz * h; }
}
function kameraKur(dt) {
  if (a.abs) sars.g = Math.max(sars.g, .16); kafaSalla(dt);
  const en = kam.aspect, v = Math.abs(a.vx); bak.t += dt; yor.t += dt; sars.g *= Math.exp(-dt * 5); sars.t += dt * 60; const sx = Math.sin(sars.t * 1.3) * sars.g, sy = Math.cos(sars.t * 1.7) * sars.g;
  if (kamera === 'ic' && durum !== 'menu') {
    if (bak.t > 1.3 && (v > 1.2 || bak.t > 6)) { bak.yaw = yak(bak.yaw, 0, dt * 3.2); bak.pit = yak(bak.pit, 0, dt * 3.2); }
    bak.oto = yak(bak.oto, a.vites === -1 || ucAcik ? 0 : kis(a.dir / CLIO.direksiyonTur, -1, 1) * .45 * kis(v / 3, .25, 1), dt * 3); const ark = arkaya || takim.dolu && takim.acik.arka, yn = takim.dolu ? (takim.acik.bsol ? 1 : 0) - (takim.acik.bsag ? 1 : 0) : 0; geriY = yak(geriY, ark ? 1 : 0, dt * 7); bak.yan = yak(bak.yan ?? 0, yn * (yn > 0 ? 1.15 : 1.25), dt * 7);
    const dk = G.classList.contains('dok'), ya = yatay(), taban = en > 1.3 && !dk && !ucAcik ? -.17 : 0, egim = ya ? -.03 : dk ? .05 : -.075, yaw = kis(bak.yaw + bak.yan + bak.oto + taban, -2.9, 2.4) * (1 - geriY) - 2.62 * geriY, don = Math.abs(yaw), z = -.36 + (yaw < 0 ? .13 * kis(don - .6, 0, 1.4) : -.05 * kis(don - .5, 0, 1)), x = -.285 + (ya ? .015 : 0) + kafa.x + .1 * kis(don - 1.2, 0, 1);
    kam.fov = 2 * Math.atan(icTan(en)) * 57.2958; yerlesik(kam, x, 1.165 + (ya ? .05 : 0) + sy * .02 - Math.abs(sx) * .01, z + kafa.z + sx * .02, yaw, bak.pit + egim - kafa.x * .16 - .03 * geriY + sy * .01, .55);
  } else {
    const menu = durum === 'menu' || durum === 'yukle', P = parkta(), yol = P ? S.durum.yon ?? H.rota.nokta(S.s).th : a.th; if (menu) { yor.y += dt * .07; }
    if (!P && yor.t > 2.5 && v > 2) { yor.yaw = yak(yor.yaw, 0, dt * 2); } yor.th += acf(yol - yor.th) * Math.min(1, dt * (P ? 2.2 : 3.4)); yor.k = yak(yor.k ?? 0, P ? 1 : 0, dt * 2.6); yor.iv = yak(yor.iv ?? 0, a.ax, dt * 2.5);
    const yaw = menu ? 2.45 + Math.sin(yor.y) * .5 : yor.yaw * (1 - yor.k) + yor.pYaw * yor.k, basik = !menu && yatay(), pit = menu ? .16 + .06 * Math.sin(yor.y * .7) : (yor.pit - (basik ? .04 : 0)) * (1 - yor.k) + yor.pPit * yor.k; let uz = (menu ? 6.3 : (yor.uz + v * .035 + kis(yor.iv * .09, -.55, .4)) * (1 - yor.k) + yor.pUz * yor.k) * (en < 1 ? 1.3 : basik ? 1.12 : 1) * (yor.gen = yak(yor.gen ?? 1, P && S.durum.alan ? 1.3 : 1, dt * 2.6));      // U dönüşünde kutunun tamamı görünsün
    const th = yor.th - yaw, tx = a.x + Math.cos(a.th) * .15, ty = a.y + Math.sin(a.th) * .15, ty3 = a.gy + .95 - .35 * yor.k, c = Math.cos(pit) * uz; if (pit < 1) uz *= Math.max(.42, engel(tx, ty, tx - Math.cos(th) * c, ty - Math.sin(th) * c) - .04); const c2 = Math.cos(pit) * uz, X = tx - Math.cos(th) * c2 + sx * .06, Y = ty - Math.sin(th) * c2;
    kam.fov = en < 1 ? 60 : 50; kam.position.set(X, Math.max(H.h(X, Y) + .45, ty3 + Math.sin(pit) * uz + sy * .06), -Y); kam.up.set(0, 1, 0); kam.lookAt(tx, ty3, -ty); kam.updateMatrixWorld();
  }
  if (!ucAcik && (durum === 'menu' || durum === 'yukle')) { const w = sahneE.clientWidth, h = sahneE.clientHeight, dar = innerWidth <= 720 && innerHeight > 480; kam.setViewOffset(w, h, dar ? 0 : -Math.min(470, w * .5) / 2, dar ? h * .31 : 0, w, h); } else if (kamera !== 'ic' && durum === 'tekrar') { const w = sahneE.clientWidth, h = sahneE.clientHeight; kam.setViewOffset(w, h, 0, h * (yatay() ? .17 : .06), w, h); } else if (kamera !== 'ic' && yatay()) { const w = sahneE.clientWidth, h = sahneE.clientHeight; kam.setViewOffset(w, h, 0, h * (.05 * (yor.k ?? 0) + (a.otomatik ? 0 : .07)), w, h); } else if (kam.view?.enabled) kam.clearViewOffset();
}

/* ----------------------------------------------------------------------- çizim */
let kare = 0, kareDt = .016; const ek = { s: new THREE.Scene(), k: new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1), l: {} };
function ekKur() {                       // ekrandaki ayna pencereleri
  for (const ad of ['sol', 'sag']) { const g = new THREE.Group(), c = new THREE.Mesh(yuvarlak(1.06, 1.1, .1), new THREE.MeshBasicMaterial({ color: '#0c0f12', depthTest: false })), m = new THREE.Mesh(yuvarlak(1, 1, .08), new THREE.MeshBasicMaterial({ map: ayna[ad].t.texture, depthTest: false })); m.renderOrder = 1; g.add(c, m); g.visible = false; ek.s.add(g); ek.l[ad] = g; }
}
function ekYerlestir() {                  // dokunmatikte üst köşeler (dikeyde yön levhasının altı), bilgisayarda iki yan
  const w = sahneE.clientWidth, h = sahneE.clientHeight; ek.k.right = w; ek.k.top = h; ek.k.updateProjectionMatrix(); const dk = G.classList.contains('dok'), n = k => parseFloat(getComputedStyle(G).getPropertyValue(k)) || 0, kn = dk ? (yatay() ? 8 : 10) : 14, g = aynaEn / 1.06, y = dk ? h - n('--ust') - (yatay() ? 6 : 74) - aynaBoy / 2 : h * .47;
  for (const [ad, s] of [['sol', 0], ['sag', 1]]) { const q = ek.l[ad]; q.scale.set(g, g / 1.653, 1); q.position.set(s ? w - n('--sag') - kn - aynaEn / 2 : n('--sol') + kn + aynaEn / 2, y, 0); }
}
function aynaCiz(ad) {
  const A = ayna[ad], k = aynaKam; k.aspect = A.en; k.layers.set(KATMAN.AYNA); M.aynaG.visible = ad !== 'ic'; if (ad === 'ic') { k.near = .3; k.fov = 13; yerlesik(k, .2, 1.27, 0, Math.PI, -.035); } else { const s = ad === 'sol' ? 1 : -1; k.near = .05; k.fov = 25; yerlesik(k, .5, 1.03, -s * .94, Math.PI - s * .2, -.07 - .17 * egik); }
  k.far = K.aynaUzak; k.updateProjectionMatrix(); r.setRenderTarget(A.t); r.clear(); r.render(sahne, k); A.son = kare;
}
// Üç yan yana ekran (ekran kartında tek geniş ekran olarak birleştirilmiş): orta ekran önü, yan ekranlar aynı açıyla dönük iki yanı gösterir
const uclu = () => ayar.ekran === 'uc' && !dokun && sahneE.clientWidth > sahneE.clientHeight * 2.9, ucQ = new THREE.Quaternion(), ucD = new THREE.Quaternion(), ucY = new V3(0, 1, 0);
function ucCiz(f) {
  if (!ucAcik) return f(); const w = sahneE.clientWidth / 3, h = sahneE.clientHeight, aci = 2 * Math.atan(Math.tan(kam.fov * .00872665) * kam.aspect); ucQ.copy(kam.quaternion); r.setScissorTest(true);
  for (const k of [-1, 1, 0]) { kam.quaternion.copy(ucQ).multiply(ucD.setFromAxisAngle(ucY, -k * aci)); kam.updateMatrixWorld(); r.setViewport((k + 1) * w, 0, w, h); r.setScissor((k + 1) * w, 0, w, h); f(); }
  r.setScissorTest(false); r.setViewport(0, 0, w * 3, h);
}
let ucAcik = false;
const aynaV = new V3(), aynaGorunur = ad => { if (ucAcik) return true; const p = M.ayna[ad].getWorldPosition(aynaV).applyMatrix4(kam.matrixWorldInverse); if (p.z > -.05) return false; const t = Math.tan(kam.fov * .00872665), y = Math.abs(p.y / p.z) / t, x = Math.abs(p.x / p.z) / t / kam.aspect; return x < 1.3 && y < 1.4; };
// Aynalar ana görüntüden önce ve her karede çizilir; yalnız ekranda görünenler. Zayıf cihazda karede iki ayna: sıra en eski görüntüdedir, bayatlayan hemen tazelenir
function aynalar(ic, ekAc) {
  kam.matrixWorldInverse.copy(kam.matrixWorld).invert(); const L = ['ic', 'sol', 'sag'].filter(ad => ekAc && ad !== 'ic' || ic && aynaGorunur(ad)).sort((p, q) => ayna[p].son - ayna[q].son); D.aynaSis(true); L.forEach((ad, i) => { if (i < K.aynaKare || kare - ayna[ad].son > 8) aynaCiz(ad); }); D.aynaSis(false);
}
function ciz() {
  // three.js kare sayacını gölge geçişinden önce artırır; sayaç burada ilerlemezse sonraki çizim yeni araç ve ağaç konumlarını atlar (titreme, siyah ağaç)
  r.info.render.frame++;
  const ic = kamera === 'ic' && durum !== 'menu', dk = G.classList.contains('dok'), ekAc = durum !== 'menu' && (a.vites === -1 || (ic && (dk || !!S.durum.park))); D.golge.ciz(sahne, M.golge, F.golge, F.golgeN > 0, kareDt); if (durum !== 'menu' && (ic || ekAc)) aynalar(ic, ekAc); r.setRenderTarget(null); r.setClearColor(M.sil.cam.visible ? sahne.fog.color : '#121315'); r.clear();
  if (ic) {
    M.kok.updateWorldMatrix(false, true); const yakin = () => { kam.near = .025; kam.far = 12; kam.updateProjectionMatrix(); };
    ucCiz(() => { yakin(); kam.layers.set(KATMAN.MASKE); r.render(M.ic, kam); kam.layers.set(0); kam.near = .45; kam.far = K.uzak * 1.05; kam.updateProjectionMatrix(); r.render(sahne, kam); M.sil.kopyala(r); r.clearDepth(); kam.layers.set(1); yakin(); r.render(sahne, kam); }); kam.layers.set(0);
  } else { kam.layers.set(0); kam.layers.enable(1); kam.near = .3; kam.far = K.uzak * 1.05; kam.updateProjectionMatrix(); ucCiz(() => r.render(sahne, kam)); }
  sinif(G, 'aynali', ekAc && dk); sinif(G, 'manevra', parkta()); M.aynaKip(ic || ekAc); for (const k in ek.l) ek.l[k].visible = ekAc; if (ekAc) r.render(ek.s, ek.k);
  if (!kare++) tuval.style.background = '#000';      // yaprak kenarlarındaki yarı saydam noktalardan sayfanın açık zemini görünmesin
}
const olcu = { L: [], olcek: 1, son: 0, dene: 0 };
function uyarla(ms, t) {                 // kare süresine göre çözünürlüğü ayarlar; cihaz yetişemiyorsa aynalar da hafifler (karede iki ayna)
  if (ms > 250) return; olcu.L.push(ms); if (olcu.L.length < 50) return; const m = olcu.L.sort((p, q) => p - q)[25]; olcu.L = []; if (t - olcu.son < 1500) return;
  if (m > 24 && (olcu.olcek > .55 || K.aynaKare > 2)) { K.aynaKare = Math.min(K.aynaKare, 2); K.aynaUzak = Math.min(K.aynaUzak, 140); olcu.olcek = Math.max(.55, olcu.olcek * (m > 38 ? .75 : .87)); olcu.son = t; boyut(); } else if (m < 17.4 && olcu.olcek < 1 && olcu.dene < 3 && t - olcu.son > 14000) { olcu.olcek = Math.min(1, olcu.olcek * 1.14); olcu.dene++; olcu.son = t; boyut(); }
}
let aynaEn = 0, aynaBoy = 0;            // ekrandaki ayna pencerelerinin dış ölçüsü
function boyut() {
  const dok = dokun || G.classList.contains('dok'), dik = dok && innerHeight > innerWidth * 1.05; G.classList.toggle('dok', dok); G.classList.toggle('dik', dik); G.classList.toggle('yat', dok && !dik); G.classList.toggle('dir', ayar.dir || dok); G.classList.toggle('elle', ayar.vites === 'elle');
  const w = Math.max(1, sahneE.clientWidth), h = Math.max(1, sahneE.clientHeight); aynaEn = Math.round(!dok ? Math.min(276, w * .212) : dik ? kis(w * .31, 96, 180) : kis(Math.min(w * .172, h * .52), 96, 210)); aynaBoy = Math.round(aynaEn * .628);
  for (const [k, v] of [['--ayen', aynaEn], ['--ayboy', aynaBoy], ['--dirb', kis(h - aynaBoy - 17, 120, h > 500 ? 190 : 164)], ['--puw', E.puan.offsetWidth], ['--kmw', E.kume.offsetWidth], ['--ksw', $('#kamsec').offsetWidth]]) G.style.setProperty(k, v + 'px'); if (!r || !K) return; r.setPixelRatio(Math.min(devicePixelRatio || 1, K.oran) * olcu.olcek); r.setSize(w, h, false); ucAcik = uclu(); G.classList.toggle('uclu', ucAcik); for (const k of ['--sol', '--sag']) if (ucAcik) G.style.setProperty(k, Math.round(w / 3) + 'px'); else G.style.removeProperty(k); kam.aspect = ucAcik ? w / 3 / h : w / h; if (ek.l.sol) ekYerlestir(); haritaBoyut();
}
new ResizeObserver(() => boyut()).observe(sahneE); addEventListener('resize', boyut);

/* ------------------------------------------------------------------- simülasyon */
let lamT = 0, tirT = 0, ipucu = false, gazT = 0, takT = 0;
// gaza basılıyor ama araç yürümüyor: eksik olan adımı söyler
function yurumuyor(dt) {
  takT -= dt; if (!(bas('ArrowUp', 'KeyW') || pedal.gaz > .25 || takim.v.gaz > .2) || Math.abs(a.vx) > .4 || a.mars > 0 || S.bitti) { gazT = 0; return; } if ((gazT += dt) < .8 || takT > 0) return;
  const m = !a.motor ? ['kontak', 'Motor kapalı, önce çalıştır', 'Motor kapalı. I tuşuna bas'] : a.otomatik && (a.kod === 'P' || a.kod === 'N') ? ['ileri', `Vites ${a.kod}’de, D’ye al`, `Vites ${a.kod}’de. F tuşuyla D’ye al`] : !a.otomatik && !a.vites ? ['ileri', 'Vites boşta, 1. vitese tak', 'Vites boşta. Shift basılıyken 1’e bas'] : a.elfreni ? ['elf', 'El freni çekili, indir', 'El freni çekili. Boşluk tuşuyla indir'] : !a.otomatik && a.kavrama > .6 ? ['', 'Debriyaj basılı, yavaşça bırak', 'Debriyaj basılı, yavaşça bırak'] : null; if (!m) return;
  // hazırlık kartında ilgili adım yanıp söner; dokunmatikte kart yalnız sıradaki adımı gösterdiği için ayrıca yazı çıkmaz
  takT = 5; const dok = G.classList.contains('dok'), L = hazirlikta() ? [...E.hazirlik.querySelectorAll('button')].filter(q => !q.hidden && !q.classList.contains('ok')) : [], b = dok ? L[0] : L.find(q => q.dataset.is === m[0]); if (b) { for (const q of E.hazirlik.querySelectorAll('.dikkat')) q.classList.remove('dikkat'); void b.offsetWidth; b.classList.add('dikkat'); } if (!(b && dok) || sakin.matches) bildir(m[dok || takim.vardi ? 1 : 2]);
}
function adim(dt) {
  T.isikGuncelle(dt, S.s, S.zorla); T.adim(dt, a); a.trafik = T.arac.filter(v => v.yol); a.adim(dt, girdi(dt)); S.adim(dt); if (durum !== 'menu' && !izle && mod !== 'serbest') kayitci.adim(dt, a, T, S);
  for (const e of a.olay) aracOlay(e); a.olay.length = 0; for (const e of S.olay) sinavOlay(e); S.olay.length = 0;
  // sinyal rölesi ve direksiyon toplanınca kapanan kol
  if (a.sinyal || a.dortlu) { lamT += dt; if (lamT > .36) { lamT = 0; a.lam = !a.lam; if (durum === 'oyun') ses.cal(a.lam ? 'tik' : 'tak'); } } else if (a.lam || lamT) { a.lam = false; lamT = .3; }
  if (a.sinyal && !O && !kolmu(a.sinyal < 0 ? 'sol' : 'sag')) { const d = -a.dir * a.sinyal; if (d > 80) kolAcik = 1; else if (kolAcik && d < 18) { a.sinyal = 0; kolAcik = 0; } } else kolAcik = 0;
  if (a.tirman > .03 && tirT <= 0 && durum === 'oyun') { tirT = .35; ses.cal('bordur', kis(Math.abs(a.vx) / 4, .25, 1)); sars.g = Math.max(sars.g, .25); } tirT -= dt; if (a.yol - basS > 2.5) kalkti = true; if (durum === 'oyun' && !O) yurumuyor(dt);
}
function aracOlay(e) {
  if (e.t === 'devir') { D.devir(e); kayitci.devir(e); if (durum === 'oyun') ses.cal('duba'); return; } if (durum !== 'oyun') return;
  if (e.t === 'kontak') ses.cal(e.a ? 'mars' : 'dugme'); else if (e.t === 'vites') { ses.cal('vites'); if (a.vites === -1 && !izle && !ipucu) { ipucu = true; bildir('Geri giderken direksiyon kendi toplanmaz, sen düzelt'); } } else if (e.t === 'dayandi') ses.cal('dayandi'); else if (e.t === 'dis') ses.cal('disli'); else if (e.t === 'uyari') bildir(e.m); else if (e.t === 'stop') { ses.cal('stop'); sars.g = .6; if (mod === 'serbest') bildir('Motor stop etti'); altyazi(G.classList.contains('dok') || takim.es.kontak ? 'Motor stop etti. Kontağı açıp yeniden çalıştır.' : 'Motor stop etti. I tuşuyla yeniden çalıştır.'); }
  else if (e.t === 'carpma') { ses.cal('carp', kis(e.siddet / 4, .2, 1)); sars.g = Math.max(sars.g, kis(e.siddet * .4, .2, 1.6)); }
}
function sinavOlay(e) {
  if (durum !== 'oyun') return;
  if (e.t === 'soz') { altyazi(e.m); anlat.oku(e.m, e.m === 'Dur!'); } else if (e.t === 'hata') { bildir(e.ad, 'hata', e.puan); ses.cal('hata'); } else if (e.t === 'tamam') { bildir(e.ad + ' tamam', 'tamam'); ses.cal('tamam'); } else if (e.t === 'iyi') { bildir(e.ad, 'tamam'); ses.cal('tamam'); }
  else if (e.t === 'dur') { const b = $('#buyuk'); b.textContent = 'DUR!'; b.hidden = false; G.classList.add('durisik'); ses.cal('dur'); setTimeout(() => { b.hidden = true; G.classList.remove('durisik'); }, 1500); } else if (e.t === 'fren') { const y = v => v.toFixed(1).replace('.', ','), t = Math.min(e.mesafe, e.tepki * e.v); bildir(`Tepki ${y(e.tepki)} sn, duruş ${y(e.mesafe)} m${kosul.tut < .9 ? ` (kuru yolda ${y(t + (e.mesafe - t) * Math.min(1, kosul.tut * 1.1))} m)` : ''}`); }
  else if (e.t === 'elendi') sorun(e.ad, mod === 'sinav' ? 'Gerçek sınav bu hatada biter. İstersen puansız olarak sürmeye devam edebilirsin.' : 'Sınavda bu hata elenme sebebidir.', mod === 'sinav' ? 'Sonucu gör' : 'Baştan başla', () => mod === 'sinav' ? sonuc(false) : basla(mod, gorev), 'Sürmeye devam et', () => { }, !izle && kayitci.klip(S.hatalar.at(-1)) && 'Hatayı izle', () => { const h = S.hatalar.at(-1); sonuc(false); tekrarAc(h); });
  else if (e.t === 'disari') sorun('Güzergâhtan çıktın', 'Aracı son geçtiğin yere geri koyabilir ya da haritadaki mavi çizgiye kendin dönebilirsin.', 'Yola geri koy', yolaKoy, 'Kendim döneyim', () => { });
  else if (e.t === 'bitti') setTimeout(() => { if (durum === 'oyun') sonuc(e.gecti); }, izle ? 2500 : 900);
}
function yerlestir(s, o) {               // aracı güzergâhta verilen yere koy; kemer, motor ve vites türü korunur
  const { kemer, motor, otomatik, far, silecek } = a, p = H.rota.nokta(s, o); p.th -= Math.atan((H.kayma(s + 2) - H.kayma(s - 2)) / 4); a.kur(p.x, p.y, p.th); Object.assign(a, { kemer, motor, otomatik, far, silecek }); if (motor) a.we = 95; Object.assign(S, { s, o, sEski: s, disarida: false, serit: null, cikis: null, uzak: 0 }); S.bek = {}; ayak.sifirla(); Object.assign(kafa, { x: 0, vx: 0, z: 0, vz: 0 }); yor.th = p.th; basS = a.yol; kalkti = false; for (const k in ayna) ayna[k].son = -99; D.golge.yenile(); if (O) O.o = o - H.kayma(s);
}
function yolaKoy() {
  let s = Math.max(3, S.s); if (S.sirali[S.gi]?.id === 'udonus' && s > 575) { if (S.durum.cik) s = Math.max(s, 622); else { S.durum = { b: 1 }; s = 584; } }      // U dönüşü yarım kaldıysa baştan yaklaş
  const o = u => (S.ciftYon() ? O2.serit(u) : .1) + H.kayma(u); for (let k = 0; k < 12; k++) { const p = H.rota.nokta(s, o(s)); if (!T.arac.some(v => v.yol && Math.hypot(v.x - p.x, v.y - p.y) < 8)) break; s = Math.max(3, s - 6); }
  yerlestir(s, o(s)); altyazi('Aracı yola koydum. El frenini indir, vitese tak ve devam et.');
}

/* -------------------------------------------------------------- kareye aktarma */
function sahneGuncelle(dt) {
  M.guncelle(a, dt); M.sil.guncelle(a, dt, kamera === 'ic' && durum !== 'menu', kosul); M.kok.updateMatrixWorld(true); M.golge.updateMatrixWorld(true); kameraKur(dt); D.hv.basla(a, M, kam); const cx = kam.position.x, cz = kam.position.z; D.golge.yerlestir(M.golge.position, Math.cos(a.th), -Math.sin(a.th), M.govde.matrixWorld); kareDt = dt; F.basla(cx, cz, 38, a.x, -a.y, Math.cos(a.th), -Math.sin(a.th)); F.canli = false;
  for (const q of W.parked) { const dx = q[0] - cx, dy = q[1] + cz; if (dx * dx + dy * dy < 27000) { const e = D.oturt(q); F.koy(q[3], q[0], e[0], -q[1], q[2], e[1], e[2], q[4], 0); } }
  F.canli = true; for (const v of T.arac) if (v.yol) { const e = H.egim(v.x, v.y, v.th, ...DINGIL[v.tip]); F.koy(v.tip, v.x, e[0], -v.y, v.th, e[1], e[2], v.renk, v.fren, v.don, v.kir, v.lam, v.gp, v.gr, v.gy); }
  Y.guncelle(T.yaya.liste, F, cx, cz); F.golgeN += Y.n; F.bitir(); D.isikGuncelle(T.isik); D.hv.bitir(dt); D.guncelle(dt, kam, a.x, -a.y); cizgiCiz(); egik = yak(egik, a.vites === -1 ? 1 : 0, dt * 3); if (kare % 6 === 0) M.gosterge(a); if (ekTaze || kare % 24 === 3 && kamera === 'ic') { ekTaze = false; ekranCiz(); }
}
function arkaMesafe() {                  // arka tampona en yakın engel
  const c = Math.cos(a.th), s = Math.sin(a.th); let en = 9; const n = (x, y, p = 0) => { const dx = x - a.x, dy = y - a.y, lx = dx * c + dy * s, lz = Math.abs(dx * s - dy * c); if (lx > -1.3 || lz > 1.2) return; en = Math.min(en, Math.hypot(Math.min(0, lx + CLIO.hx), Math.max(0, lz - CLIO.hz)) - p); }, kutu = e => { const u = Math.cos(e.th), v = Math.sin(e.th); for (let i = -1; i <= 1; i += .25) for (const j of [-1, 1]) { n(e.x + u * e.a * i + v * e.b * j, e.y + v * e.a * i - u * e.b * j); n(e.x + u * e.a * j + v * e.b * i, e.y + v * e.a * j - u * e.b * i); } };
  for (const e of a.kat.yakin(a.x - c * 2.6, a.y - s * 2.6, 3)) if (e.t === 0) { if (!a.devrilen.has(e.tur + e.no)) n(e.x, e.y, e.r); } else if (e.t === 2) kutu(e); else { const l = Math.hypot(e.bx - e.ax, e.by - e.ay), k = Math.ceil(l / .3); if (l > 60) { const t = kis(((a.x - c * 2.6 - e.ax) * (e.bx - e.ax) + (a.y - s * 2.6 - e.ay) * (e.by - e.ay)) / l / l, 0, 1); n(e.ax + (e.bx - e.ax) * t, e.ay + (e.by - e.ay) * t); } else for (let i = 0; i <= k; i++) n(e.ax + (e.bx - e.ax) * i / k, e.ay + (e.by - e.ay) * i / k); }
  for (const v of T.arac) if (v.yol && Math.hypot(v.x - a.x, v.y - a.y) < 9) kutu(v); return Math.max(0, en);
}
let sonT = 0, sen = null, senT = 0, silD;
function dongu(t) {
  requestAnimationFrame(dongu); const ms = t - sonT; sonT = t; if (durum === 'mola' && takim.dolu && !kurulum.acik) { takim.al(); if (takim.yeni.has('dur') && $('#uyari').hidden) mola(false); } if (durum === 'yukle' || !S || document.hidden || kurulum.acik) return; const dt = kis(ms / 1000, .001, .05), git = durum === 'oyun' || durum === 'menu' || (durum === 'son' && Math.abs(a.vx) > .05);
  if (durum === 'tekrar') { const d = oynat.adim(dt); sahneGuncelle(d || .0001); ciz(); return; }
  if (git) { const n = dt > .03 ? 2 : 1; for (let i = 0; i < n; i++) adim(dt / n); if (durum === 'oyun' && kosul.ilerlet(dt)) D.hava(kosul, false); } if (durum === 'son' && !git && kare % 30) { kare++; return; }
  sahneGuncelle(git ? dt : .0001); ciz(); if (durum !== 'menu') { hud(dt); senT -= dt; if (senT <= 0) { senT = .1; sen = ayar.sensor && a.vites === -1 && a.motor ? arkaMesafe() : null; } }
  let g = null; for (const v of T.arac) if (v.yol) { const dx = v.x - a.x, dy = v.y - a.y, d = Math.hypot(dx, dy); if (d < 30 && v.v > 1 && (!g || d < g.d)) g = { d, v: v.v, yan: dx * Math.sin(a.th) - dy * Math.cos(a.th) }; } ses.guncelle(a, dt, { ic: kamera === 'ic', durdu: durum !== 'oyun', gecen: g, sensor: sen, k: kosul }); { const L = D.hv.simsek?.gurle || []; for (let i = L.length; i--;) if ((L[i][0] -= dt) <= 0) { if (durum === 'oyun') ses.gok(L[i][1], kamera === 'ic'); L.splice(i, 1); } } if (silD !== M.sil.donus) { silD = M.sil.donus; if (durum === 'oyun') ses.cal('silecek', kamera === 'ic' ? 1 : .35); } if (durum === 'oyun') uyarla(ms, t);
}

/* -------------------------------------------------------------------- gösterge */
const yazi = (e, m) => { if (e._m !== m) { e._m = m; e.textContent = m; } }, sinif = (e, k, v) => { v = !!v; if (e['_' + k] !== v) { e['_' + k] = v; e.classList.toggle(k, v); } };
const E = {}; for (const k of ['yon', 'yon-m', 'yon-ad', 'yon-ok', 'puan', 'puan-n', 'soz', 'kume', 'km-h', 'km-d', 'km-v', 'km-l', 'km-w', 'km-dy', 'km-g', 'km-f', 'dir-yazi', 'hazirlik', 'h-vites', 'bildirim', 'dir-svg', 'direksiyon', 'b-sol', 'b-sag', 'b-dortlu', 'b-kontak', 'b-kemer', 'b-elf', 'b-far', 'b-sil', 'g-hava', 'g-vites', 'harita', 'k-ic', 'k-dis']) E[k] = document.getElementById(k);
const yaylar = [...document.querySelectorAll('.yay')].map(e => [e.querySelector('.sol'), e.querySelector('.sag')]);
function dirYaz() {                      // direksiyonun kaç tur döndüğü: düz, az sol, ½ sol, 1¼ sağ, tam sağ
  const d = Math.abs(a.dir), y = a.dir > 0 ? ' sol' : ' sağ'; if (d < 9) return 'düz'; if (d > CLIO.direksiyonTur - 9) return 'tam' + y; return (['az', '¼', '½', '¾', '1 tur', '1¼'][Math.round(d / 90)] || 'tam') + y;
}
let sozT = 0;
// geniş ekranda bildirimler alt yazının altına iner; dokunmatikte ikisi aynı dar yeri paylaşır, bildirim öndeyken alt yazı bekler
function yigin() { const b = E.soz.hidden ? 0 : E.soz.offsetHeight; G.style.setProperty('--sozb', (b ? b + 6 : 0) + 'px'); sinif(G, 'sozde', b > 0); sinif(G, 'bildi', !!E.bildirim.children.length); }
function altyazi(m) { E.soz.textContent = m; E.soz.hidden = false; E.soz.classList.toggle('acilis', /^(Hoş geldin|Serbest)/.test(m)); sozT = Math.max(3.6, m.length * .075); yigin(); }
function bildir(m, tur = '', puan) { const d = document.createElement('div'); d.className = tur; d.textContent = m; if (puan) { const i = document.createElement('i'); i.textContent = '−' + puan; d.append(i); } E.bildirim.append(d); const dok = G.classList.contains('dok'); while (E.bildirim.children.length > (dok ? 1 : sahneE.clientHeight < 600 ? 2 : 4)) E.bildirim.firstChild.remove(); yigin(); setTimeout(() => { d.remove(); yigin(); }, (tur === 'hata' ? 6000 : 4000) * (dok ? .55 : 1)); }
function hudKamera() { E['k-ic'].setAttribute('aria-pressed', kamera === 'ic'); E['k-dis'].setAttribute('aria-pressed', kamera === 'dis'); G.classList.toggle('icte', kamera === 'ic'); }
function vitesKur() { const L = a?.otomatik !== false ? ['P', 'R', 'N', 'D'] : ['1', '2', '3', '4', '5', 'N', 'R']; E['g-vites'].replaceChildren(...L.map(k => { const b = document.createElement('button'); b.textContent = k; b.dataset.v = k; b.setAttribute('aria-label', k + ' vites'); dokunca(b, () => vitesSec(k)); return b; })); }
let hudT = 0, harT = 0;
function hud(dt) {
  if (sozT > 0 && !(G.classList.contains('dok') && E.bildirim.children.length)) { sozT -= dt; if (sozT <= 0) { E.soz.hidden = true; yigin(); } } E['dir-svg'].style.transform = `rotate(${(-a.dir).toFixed(1)}deg)`; E['km-w'].style.transform = `rotate(${(-a.dir).toFixed(1)}deg)`; { const p = 100 - Math.abs(a.dir) / CLIO.direksiyonTur * 100; for (const [l, q] of yaylar) { l.style.strokeDashoffset = a.dir > 0 ? p : 100; q.style.strokeDashoffset = a.dir < 0 ? p : 100; } } $('#p-gaz i').style.height = a.gaz ** (1 / PEDAL.gaz) * 100 + '%'; $('#p-fren i').style.height = a.fren ** (1 / PEDAL.fren) * 100 + '%'; E['km-g'].style.height = a.gaz * 100 + '%'; E['km-f'].style.height = a.fren * 100 + '%'; $('#p-kav i').style.height = a.kavrama * 100 + '%';
  sinif(E['b-sol'], 'yan', a.lam && (a.sinyal < 0 || a.dortlu)); sinif(E['b-sag'], 'yan', a.lam && (a.sinyal > 0 || a.dortlu)); sinif(E['b-dortlu'], 'yan', a.lam && a.dortlu); yazi(E['km-h'], String(Math.round(Math.abs(a.hiz))));
  hudT -= dt; if (hudT > 0) return; hudT = .1; const v = a.otomatik ? (a.kod === 'D' ? 'D' : a.kod) : a.vites === -1 ? 'R' : a.vites ? String(a.vites) : 'N';
  yazi(E['km-v'], a.otomatik && v === 'D' ? 'D' + a.vites : v); E['km-d'].style.width = kis(a.rpm / 5000 * 100, 0, 100) + '%'; const lim = S.hizSinir(); yazi(E['km-l'], String(lim)); sinif(E['km-l'], 'asti', Math.abs(a.hiz) > lim + 4); for (const b of E['g-vites'].children) { sinif(b, 'acik', b.dataset.v === v); sinif(b, 'bekler', b.dataset.v === bekKod); }
  sinif(E['b-kontak'], 'acik', a.motor); sinif(E['b-kemer'], 'acik', a.kemer); sinif(E['b-elf'], 'acik', a.elfreni); sinif(E['b-far'], 'acik', a.far); sinif(E['b-sil'], 'acik', a.silecek); sinif(G, 'kosullu', kosul.far); E['g-hava'].hidden = !kosul.far; E['b-sil'].hidden = !kosul.sil; { const m = dirYaz(); yazi(E['km-dy'], m); yazi(E['dir-yazi'], m); E.direksiyon.setAttribute('aria-valuenow', Math.round(a.dir)); E.direksiyon.setAttribute('aria-valuetext', m); } sinif(G, 'park', parkta()); sinif(G, 'duruk', kalkti && !izle && (!a.motor || !a.kemer || (Math.abs(a.vx) < .3 && a.elfreni && (a.otomatik ? a.kod === 'P' : !a.vites))));
  if (mod !== 'serbest') { yazi(E['puan-n'], String(S.puan)); const n = S.sonrakiler()[0]; E.yon.hidden = !n; if (n) { const m = n.s - S.s; yazi(E['yon-m'], m > 200 ? Math.round(m / 10) * 10 + ' m' : m > 8 ? Math.round(m / 5) * 5 + ' m' : 'Şimdi'); yazi(E['yon-ad'], yatay() || innerWidth < 350 ? kisaAd(n.ad) : n.ad); if (E['yon-ok']._o !== n.ok) { E['yon-ok']._o = n.ok; E['yon-ok'].setAttribute('href', '#i-' + n.ok); } sinif(E.yon, 'yakin', m < 60); } }
  const hz = !kalkti && !izle && !S.bitti; if (!hz) E.hazirlik.hidden = true; else { const ilk = S.sirali[0]?.id === 'kalkis' && S.gi === 0, d = { kemer: a.kemer, kontak: a.motor, sol: a.sinyal < 0, ileri: a.otomatik ? a.kod === 'D' : a.vites === 1, elf: !a.elfreni, far: a.far, silecek: a.silecek }, yok = { sol: !ilk, far: !kosul.far, silecek: !kosul.sil }; let kalan = 0, n = 0; for (const b of E.hazirlik.querySelectorAll('button')) { b.hidden = !!yok[b.dataset.is]; sinif(b, 'ok', d[b.dataset.is]); if (b.hidden) continue; n++; if (!d[b.dataset.is]) kalan++; } sinif(G, 'tekadim', innerHeight < (innerWidth > 900 ? 112 : 166) + 52 + 44 * n + 164); E.hazirlik.hidden = !kalan && G.classList.contains('dok'); yazi(E['h-vites'], a.otomatik ? 'Vitesi D’ye al' : 'Debriyaj, 1. vites'); } sinif(G, 'hazirda', !E.hazirlik.hidden);
  haritaCiz();
}

/* --------------------------------------------------------------------- haritalar */
let yollarP = null, rotaP = null, hx = null;
const izle2 = (P, d) => { for (let i = 0; i < d.length; i += 2) i ? P.lineTo(d[i], -d[i + 1]) : P.moveTo(d[i], -d[i + 1]); };
function haritaBoyut() { const e = E.harita, k = Math.min(2, devicePixelRatio || 1), w = Math.round(e.clientWidth * k), h = Math.round(e.clientHeight * k); if (w && (e.width !== w || e.height !== h)) { e.width = w; e.height = h; } hx = e.getContext('2d'); }
// haritada adı yazan binalar
let yerler = null; const yerKur = () => yerler ??= W.bld.flatMap(b => { const ad = { avm: 'AVM', kampus: 'Üniversite' }[b.ad]; if (!ad) return []; const P = new Path2D(), p = b.p; izle2(P, p); P.closePath(); let x = 0, y = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; y += p[i + 1]; } return [{ ad, P, x: x * 2 / p.length, y: y * 2 / p.length }]; });
const yerAdi = (x, ad, X, Y, px, zemin, renk) => { x.font = `600 ${px}px "Barlow Semi Condensed", Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = px * .3; x.strokeStyle = zemin; x.strokeText(ad, X, Y); x.fillStyle = renk; x.fillText(ad, X, Y); };
// harita çizimi: küçük pencere ve orta konsol ekranı aynı kodu kullanır
function haritaYaz(x, w, h, k, my, gece) {
  if (!yollarP) { yollarP = new Path2D(); for (const p of W.paths) izle2(yollarP, p.p); rotaP = new Path2D(); izle2(rotaP, W.route.flatMap((_, i, R) => { if (i % 2) return []; const s = H.rota.d[i / 2], k = H.kayma(s), p = k ? H.rota.nokta(s, k) : { x: R[i], y: R[i + 1] }; return [p.x, p.y]; })); }
  const R = gece ? ['#10202c', '#2b4456', '#4c6b80', '#2f7fd6', '#5fb0ff'] : ['#e9edf0', '#b8c1c9', '#fff', '#8fb7e6', '#1557a5']; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = R[0]; x.fillRect(0, 0, w, h); x.translate(w / 2, h * my); x.rotate(a.th - Math.PI / 2); x.scale(k, k); x.translate(-a.x, a.y); const Y = yerKur().filter(q => Math.hypot(q.x - a.x, q.y - a.y) < 330); x.fillStyle = gece ? '#27404f' : '#ccd4db'; for (const q of Y) x.fill(q.P); x.lineJoin = x.lineCap = 'round'; x.strokeStyle = R[1]; x.lineWidth = 11; x.stroke(yollarP); x.lineWidth = 8.5; x.strokeStyle = R[2]; x.stroke(yollarP); if (mod !== 'serbest') { x.strokeStyle = R[3]; x.lineWidth = 6; x.stroke(rotaP); }
  if (mod !== 'serbest') { x.strokeStyle = R[4]; x.lineWidth = 6; x.beginPath(); for (let s = S.s; s < Math.min(W.rlen, S.s + 320); s += 8) { const p = H.rota.nokta(s, H.kayma(s)); s === S.s ? x.moveTo(p.x, -p.y) : x.lineTo(p.x, -p.y); } x.stroke(); const g = S.sonrakiler().find(q => q.gorev); if (g) { const p = H.rota.nokta(g.s, g.o); x.fillStyle = '#e4572e'; x.beginPath(); x.arc(p.x, -p.y, 7, 0, 7); x.fill(); } }
  x.setTransform(1, 0, 0, 1, w / 2, h * my); { const c = Math.cos(a.th - Math.PI / 2), s = Math.sin(a.th - Math.PI / 2); for (const q of Y) { const dx = (q.x - a.x) * k, dy = -(q.y - a.y) * k; yerAdi(x, q.ad, dx * c - dy * s, dx * s + dy * c, 16 * k, R[0], gece ? '#cfe0ec' : '#3b4a57'); } } const b = 15.3 * k; x.fillStyle = '#fff'; x.strokeStyle = '#15202b'; x.lineWidth = 3.8 * k; x.beginPath(); x.moveTo(0, -b); x.lineTo(b * .72, b * .8); x.lineTo(0, b * .42); x.lineTo(-b * .72, b * .8); x.closePath(); x.fill(); x.stroke();
}
function haritaCiz() { if (!hx || !E.harita.width) return haritaBoyut(); const w = E.harita.width; haritaYaz(hx, w, E.harita.height, w / kis(E.harita.clientWidth * 2.1, 150, 230), .64); }
const kisaAd = s => { s = s.replace('Göbek: ', '').replace('Caddesi', 'Cad.'); return s[0].toLocaleUpperCase('tr') + s.slice(1); };
const CADDE = [[0, 'Peyami Safa Caddesi'], [258, 'Küçük Halkalı Caddesi'], [606, 'Oğuzhan Sokak'], [814, 'Ordu Caddesi'], [1040, 'Taşocağı Yolu Caddesi'], [3392, 'Peyami Safa Caddesi'], [4714, 'Ordu Caddesi'], [5524, 'Dilmenler Caddesi'], [6024, 'Peyami Safa Caddesi']];
let ekTaze = true;
const cadde = u => { let ad = ''; for (const [s, q] of CADDE) if (u >= s) ad = q; return ad; }, caddeAdi = () => S.uzak > 25 ? '' : cadde(S.s);
function ekranCiz() {                    // araç içi ekran: harita, saat, cadde adı
  const x = M.ekranX, w = 384, h = 224; if (!a.motor && !a.kontak && !(a.mars > 0)) { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#040506'; x.fillRect(0, 0, w, h); M.ekranT.needsUpdate = true; return; }
  haritaYaz(x, w, h, 1.15, .66, true); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = 'rgba(8,16,23,.88)'; x.fillRect(0, 0, w, 34); x.fillRect(0, h - 34, w, 34); x.textBaseline = 'middle'; x.fillStyle = '#eaf1f6'; x.font = '600 21px "Barlow Semi Condensed", Arial'; x.textAlign = 'left'; x.fillText(saatYaz(Math.floor(kosul.saat * 60) / 60), 12, 18); x.textAlign = 'right'; x.fillText(`${kosul.derece}°C`.replace('-', '−'), w - 12, 18); x.textAlign = 'center'; x.font = '500 20px "Barlow Semi Condensed", Arial'; x.fillText(caddeAdi(), w / 2, h - 16, w - 24); M.ekranT.needsUpdate = true;
}

/* ------------------------------------------------------------ ekranlar ve akış */
const kapi = ac => { for (const b of document.querySelectorAll('#m-sinav,#m-serbest,#m-izle,#gorevler button')) b.disabled = !ac; $('#yuk').hidden = ac; };
// çubuğun yarısı kuruluşun adımından, yarısı inen dosyalardan gelir; bir adım dosya beklerken de çubuk ilerler
const yukE = [...document.querySelectorAll('.yuk')], yukle = { o: 0, en: 0 }, cubukBas = () => { yukle.en = 0; if (inis.b >= inis.n) inis.n = inis.b = 0; }, cubuk = inis.bitti = () => { yukle.en = Math.max(yukle.en, (yukle.o + (inis.n ? inis.b / inis.n : yukle.o)) / 2); for (const q of yukE) q.firstElementChild.style.width = yukle.en * 100 + '%'; }, ilerleme = (m, o) => { yukle.o = o; for (const q of yukE) q.lastElementChild.textContent = m; cubuk(); };
function sinirla(y) { durum = y; G.classList.toggle('suruyor', y === 'oyun' || y === 'mola'); G.classList.toggle('menude', y === 'menu'); $('#menu').hidden = y !== 'menu' && y !== 'yukle'; $('#mola').hidden = true; $('#uyari').hidden = true; $('#sonuc').hidden = y !== 'son'; $('#tekrar').hidden = y !== 'tekrar'; G.classList.toggle('tekrarda', y === 'tekrar'); }
function vitrin() {                      // menünün arkasında kendi kendine giden Clio
  mod = 'serbest'; gorev = null; izle = true; a ??= new Araba(H); a.otomatik = true; T = new Trafik(H, W, TRAFIK.normal, 1 + (Math.random() * 1e4 | 0)); S = new Sinav(H, a, T, { mod: 'serbest', kosul }); D.dikel(); const L = [860, 1200, 3450, 4120, 4300, 5250, 5620], s = L[Math.random() * L.length | 0]; Object.assign(a, { kemer: true, motor: true, otomatik: true }); yerlestir(s, .1); a.elfreni = false; a.kodAl('D'); S.kapi = s; O = new Oto(H, a, S, T); O.haz = true; O.o = .1; havaKur(); isikYak(); a.vx = 8; a.we = 160; yor.y = 0; a.olay.length = 0;
}
function basla(m, g, oto = false, devam) {
  if (!devam) yarida();   if (takim.dolu) { takim.al(); takim.koptu = false; } kontakAcik = false; if (!devam) tamAc(); ses.baslat(); ses.beklet(false); anlat.sus(); mod = m; gorev = g || null; izle = oto; O = null; D.dikel(); tuslariBirak(); marsT = -99; gazT = takT = 0; bekVites = null; tek.tut = null; kolda = false; kolYeri = null; ayak.sifirla(); a.otomatik = oto || ayar.vites === 'oto'; if (!devam) kayitci.temizle(); T = new Trafik(H, W, TRAFIK[ayar.trafik], 1 + (Math.random() * 1e5 | 0)); S = new Sinav(H, a, T, { mod: m, gorev: g, kosul }); havaKur(); a.olay.length = 0; a.lam = false; if (g && g !== 'kalkis' && !oto) { a.kemer = true; a.motor = true; a.we = 95; isikYak(); } if (oto) O = new Oto(H, a, S, T);
  if (devam) { Object.assign(a, { kemer: true, motor: true }); isikYak(); yerlestir(devam.s, devam.o); S.gi = devam.gi; S.kapi = devam.s; S.puan = devam.puan; S.hatalar = devam.hatalar; S.sure = devam.sure; }
  Object.assign(bak, { yaw: 0, pit: 0, oto: 0 }); Object.assign(yor, { yaw: 0, pit: .27, uz: 5.9, pUz: 8.2, pPit: .72, pYaw: .5, th: a.th, k: 0 }); sars.g = 0; kalkti = false; ekTaze = true; basS = a.yol; E.bildirim.replaceChildren(); E.soz.hidden = true; $('#buyuk').hidden = true; G.classList.remove('durisik'); yigin(); $('#puan>div').hidden = m === 'serbest'; E.yon.hidden = m === 'serbest'; G.classList.toggle('puansiz', m === 'serbest'); vitesKur(); sinirla('oyun'); hudKamera(); boyut(); tuval.focus({ preventScroll: true }); olcu.L = []; if (m === 'serbest') altyazi('Serbest sürüş: istediğin sokağa gir. Puan tutulmaz.'); if (oto) bildir('Örnek sürüş: araç kendisi gidiyor');
}
const NEDEN = $('#o-neden').textContent;
function mola(b, odak) { if (b) { sinirla('mola'); $('#mola').hidden = false; $('#o-neden').hidden = !odak; if (typeof odak === 'string') $('#o-neden').textContent = odak; else if (odak) $('#o-neden').textContent = NEDEN; ses.beklet(true); anlat.sus(); molaYaz(); if (!odak) $('#o-devam').focus(); } else { sinirla('oyun'); ses.beklet(false); tuval.focus({ preventScroll: true }); } }
function molaYaz() { $('#o-ses').textContent = ayar.ses ? 'Sesi kapat' : 'Sesi aç'; $('#o-cizgi').textContent = ayar.cizgi ? 'Yön çizgisini kapat' : 'Yön çizgisini aç'; $('#o-vites').textContent = ayar.vites === 'oto' ? 'Manuel vitese geç' : 'Otomatik vitese geç'; $('#o-vites').hidden = izle; $('#o-cizgi').hidden = izle || mod === 'serbest'; $('#o-yol').hidden = izle; if (mod === 'serbest' && !izle) { $('#o-yol').after(kosE); kosE.open = false; secim.goster(kosul.saat, kosul.hava); } }
function sorun(bas2, m, b1, f1, b2, f2, b3, f3) { sinirla('mola'); ses.beklet(true); $('#uyari').hidden = false; $('#u-bas').textContent = bas2; $('#u-soz').textContent = m; const kapa = f => () => { sinirla('oyun'); ses.beklet(false); tuval.focus({ preventScroll: true }); f(); }; $('#u-1').textContent = b1; $('#u-2').textContent = b2; $('#u-1').onclick = kapa(f1); $('#u-2').onclick = kapa(f2); $('#u-3').hidden = !b3; $('#u-3').textContent = b3 || ''; $('#u-3').onclick = f3; $('#u-1').focus(); }
function menuyeDon() { yarida(); anlat.sus(); ses.beklet(true); vitrin(); kosYer(); sinirla('menu'); boyut(); }
function sonuc(gecti) {
  sinirla('son'); anlat.sus(); const s = $('#sonuc'); s.classList.toggle('kaldi', !gecti); ses.beklet(false); ses.cal(gecti ? 'gecti' : 'kaldi'); const gd = gorev && GOREV.find(g => g.id === gorev), sr = Math.round(S.sure), dk = Math.floor(sr / 60), sn = sr % 60; $('#s-bas').textContent = izle ? 'Örnek sürüş bitti' : gorev ? (gecti ? 'Görev tamam' : 'Olmadı, tekrar dene') : gecti ? 'Sınavı geçtin' : 'Bu kez kaldın';
  $('#s-alt').textContent = `${[gd ? gd.ad : 'Tam güzergâh', !kosul.olagan && kosul.yaz()].filter(Boolean).join(', ')}, süre ${dk}:${String(sn).padStart(2, '0')}${!gorev && !gecti && !S.elendi ? '. Geçmek için en az 70 puan gerekir.' : ''}`; $('#s-puan').textContent = S.puan; const L = $('#s-liste'); L.replaceChildren(...S.hatalar.map(h => { const li = document.createElement('li'), d = document.createElement('div'), k = document.createElement('small'), b = document.createElement('b'); d.textContent = h.ad; k.textContent = `${cadde(h.s)}, ${Math.floor(h.sure / 60)}:${String(Math.floor(h.sure % 60)).padStart(2, '0')}`; d.append(k); b.textContent = h.agir ? 'Elendin' : '−' + h.puan; li.append(d); if (!izle && kayitci.klip(h)) { const t = document.createElement('button'); t.className = 'kucuk'; t.textContent = 'İzle'; t.setAttribute('aria-label', h.ad + ': tekrarını izle'); t.onclick = () => tekrarAc(h); li.append(t); } li.append(b); return li; })); if (!S.hatalar.length) { const li = document.createElement('li'); li.textContent = 'Hiç hata yok.'; L.append(li); }
  const cal = GOREV.filter(g => g.id !== 'kalkis'), i = cal.findIndex(g => g.id === gorev), n = cal[i + 1]; $('#s-sonraki').hidden = !gorev || !n; if (n) { $('#s-sonraki').textContent = 'Sıradaki: ' + n.ad; $('#s-sonraki').onclick = () => basla('calis', n.id); } $('#s-tekrar').textContent = izle ? 'Şimdi ben süreyim' : 'Tekrar dene'; $('#s-tekrar').onclick = () => basla(mod, gorev); kayitSatiri(gecti); s.scrollTop = 0; $('#s-tekrar').focus({ preventScroll: true }); requestAnimationFrame(sonucHarita);
}
function sonucHarita() {
  const e = $('#s-harita'), k = Math.min(2, devicePixelRatio || 1), w = e.clientWidth, h = e.clientHeight; if (!w) return; e.width = w * k; e.height = h * k; const x = e.getContext('2d'), R = W.route; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < R.length; i += 2) { x0 = Math.min(x0, R[i]); x1 = Math.max(x1, R[i]); y0 = Math.min(y0, R[i + 1]); y1 = Math.max(y1, R[i + 1]); } const m = Math.min((w - 28) / (x1 - x0), (h - 28) / (y1 - y0)), f = (X, Y) => [(w - (x1 - x0) * m) / 2 + (X - x0) * m, (h - (y1 - y0) * m) / 2 + (y1 - Y) * m];
  x.scale(k, k); x.lineJoin = x.lineCap = 'round'; x.strokeStyle = '#1557a5'; x.lineWidth = 4; x.beginPath(); for (let i = 0; i < R.length; i += 6) { const [X, Y] = f(R[i], R[i + 1]); i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); for (const q of yerKur()) { const [X, Y] = f(q.x, q.y); yerAdi(x, q.ad, kis(X, 30, w - 30), kis(Y, 10, h - 10), 14, '#e9edf0', '#5b6977'); } for (const q of S.hatalar) { const p = H.rota.nokta(q.s), [X, Y] = f(p.x, p.y); x.fillStyle = '#fff'; x.beginPath(); x.arc(X, Y, 8, 0, 7); x.fill(); x.fillStyle = '#c8202b'; x.beginPath(); x.arc(X, Y, 6, 0, 7); x.fill(); }
}

/* ---------------------------------------------------------------- menü bağlantıları */
/* ------------------------------------------------------ hatayı tekrar izleme */
let gercek = null, koniN = 0;            // gercek: tekrar sürerken kenara alınan sürüş
const koniler = (L, bastan) => { if (bastan) { D.dikel(); koniN = 0; } for (; koniN < L.length; koniN++) { D.devir(L[koniN]); if (bastan) Object.assign(D.dusen.at(-1), { a: 1.38, v: 0 }); } };
const oynat = new Oynatici({ koniler, kapandi: tekrarKapat, kamera: () => { kamera = kamera === 'ic' ? 'dis' : 'ic'; hudKamera(); $('#r-kam').textContent = kamera === 'ic' ? 'Dışarıdan' : 'İçeriden'; }, sonraki: () => tekrarAc(oynat.sira) });
function tekrarAc(h) {
  const k = kayitci.klip(h); if (!k) return; if (!gercek) gercek = { a, T, S, kamera, kimden: document.activeElement }; const L = gercek.S.hatalar.filter(q => kayitci.klip(q)); oynat.sira = L[L.indexOf(h) + 1]; oynat.ac(k, h.ad, `${cadde(h.s)}, ${Math.floor(h.sure / 60)}:${String(Math.floor(h.sure % 60)).padStart(2, '0')}`, gercek.S, kayitci.devrik, oynat.sira);
  ({ a, T, S } = oynat); kamera = 'dis'; hudKamera(); $('#r-kam').textContent = 'İçeriden'; const yavas = k.kare.every(q => Math.abs(q.n[14]) < 5); Object.assign(yor, { yaw: yavas ? .5 : .28, pit: yavas ? .72 : .36, uz: yavas ? 7.6 : 7.2, th: a.th, k: 0, t: -99 }); Object.assign(bak, { yaw: 0, pit: 0, oto: 0 }); D.golge.yenile(); for (const q in ayna) ayna[q].son = -99; sinirla('tekrar'); ses.beklet(true); boyut(); $('#r-oy').focus({ preventScroll: true });
}
function tekrarKapat() {
  if (!gercek) return; const g = gercek; gercek = null; ({ a, T, S, kamera } = g); koniler(kayitci.devrik.map(q => q.e), true); hudKamera(); yor.t = 9; D.golge.yenile(); sinirla('son'); ses.beklet(false); boyut(); sahneGuncelle(.0001); ciz(); g.kimden?.focus?.({ preventScroll: true });
}

/* ------------------------------------------------------------ kursiyer kaydı */
const defter = new Defter(), kayitlar = new Kayitlar(defter, { cadde: s => cadde(s), gorevAdi: g => GOREV.find(q => q.id === g)?.ad || 'Sınav' }), adE = $('#m-ad');
const kayitNe = (ok, y) => ({ z: Date.now(), g: gorev || '', p: S.puan, ok: +ok, sn: Math.round(S.sure), ...(y ? { y: 1 } : {}), ...(kosul.olagan ? {} : { w: [Math.round(kosul.saat * 60) % 1440, kosul.hava] }), h: S.hatalar.map(h => [h.ad, h.agir ? -1 : h.puan, Math.round(h.s), Math.round(h.sure)]) });
function yarida() { if (durum === 'mola' && mod === 'sinav' && !izle && defter.ad && !S.bitti && !S.elendi && S.sure > 60) defter.ekle(kayitNe(false, 1)); }      // sınavı ortasında bırakan da kayda geçer
function adYaz() { defter.ad = sade(adE.value).trim(); $('#m-alt').textContent = defter.ad ? `${defter.bul(defter.ad)?.ad || defter.ad} adına` : '6,5 km, yaklaşık 15 dk'; const k = defter.ad && defter.bul(defter.ad), s = k && k.s.findLast(q => !q.g && !q.y); $('#m-adnot').textContent = k ? (s ? `Son sınavı ${s.p} puandı.` : 'Kaydı var, henüz tam sınava girmedi.') : 'Adını yazarsan puanın ve hataların bu cihazda saklanır.'; }
function adlar() { $('#m-adlar').replaceChildren(...defter.L.map(k => { const o = document.createElement('option'); o.value = k.ad; return o; })); adYaz(); }
adE.oninput = adYaz; adE.onfocus = () => adE.select(); adE.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); adE.blur(); $('#m-sinav').focus(); } }; $('#m-kayit').onclick = () => kayitlar.ac(defter.ad); kayitlar.kapandi = adlar; adlar();
function kayitSatiri(ok) {                 // sonuç ekranında: kimin adına saklandı ya da adı sorulur
  const E = $('#s-kayit'), q = kayitNe(ok), d = document.createElement('button'), yaz = () => { const { ad, once } = defter.ekle(q), p = document.createElement('p'); p.textContent = `${ad} adına kaydedildi.${once && !gorev ? ` Önceki sınavı ${once.p} puandı.` : ''}${defter.kapali ? ' Bu tarayıcı kalıcı kayda izin vermiyor.' : ''}`; d.textContent = 'Kayıtlar'; d.onclick = () => kayitlar.ac(ad); E.replaceChildren(p, d); adE.value = ad; adlar(); };
  E.hidden = izle; d.className = 'kucuk'; if (izle) return; if (defter.ad) { yaz(); return; } const l = document.createElement('label'), i = document.createElement('input'); l.textContent = 'Bu sürüşü kimin adına kaydedelim?'; l.htmlFor = i.id = 's-ad'; i.className = 'alan'; i.maxLength = 40; i.placeholder = 'Ad soyad'; i.autocomplete = 'off'; i.setAttribute('list', 'm-adlar'); d.textContent = 'Kaydet'; d.onclick = () => { const a = sade(i.value).trim(); if (!a) { i.focus(); return; } defter.ad = a; yaz(); d.focus(); }; i.onkeydown = e => { if (e.key === 'Enter') d.click(); }; E.replaceChildren(l, i, d);
}

const ACIKLA = { udonus: 'Oğuzhan Sokak başı, en çok üç hamlede', dik: 'Oğuzhan Sokak, dubalar arasına geri geri', isik: 'Taşocağı Yolu, dur çizgisinde bekle', fren: 'Peyami Safa, 35 km/sa hızla', gobek: 'Ordu Caddesi’ne üçüncü çıkış', paralel: 'Ordu Caddesi, göbekten 70 metre sonra', yokus: 'Ordu Caddesi, dik yokuş', geri: 'Ordu Caddesi, duvar kenarında düz geri', yaya: 'Dilmenler Caddesi, karşıya geçene yol ver', bitis: 'Sağa yanaş, el freni, motoru kapat' };
$('#gorevler').replaceChildren(...GOREV.filter(g => ACIKLA[g.id]).map(g => { const li = document.createElement('li'), d = document.createElement('div'), b = document.createElement('b'), k = document.createElement('small'), i = document.createElement('button'), c = document.createElement('button'); b.textContent = g.ad; k.textContent = ACIKLA[g.id]; d.append(b, k); i.textContent = 'İzle'; c.textContent = 'Başla'; i.disabled = c.disabled = true; i.setAttribute('aria-label', g.ad + ' örneğini izle'); c.setAttribute('aria-label', g.ad + ' görevine başla'); i.onclick = () => basla('calis', g.id, true); c.onclick = () => basla('calis', g.id); li.append(d, i, c); return li; }));
for (const q of ['#tuslar', '#tuslar2']) $(q).replaceChildren(...TUSAD.flatMap(([k, m]) => { const x = document.createElement('kbd'), y = document.createElement('span'); x.textContent = k; y.textContent = m; return [x, y]; }));
function ayarYaz() { for (const s of document.querySelectorAll('.sec[data-ayar]')) for (const b of s.children) b.setAttribute('aria-pressed', ayar[s.dataset.ayar] === b.value); for (const i of document.querySelectorAll('.anahtar input')) i.checked = ayar[i.dataset.ayar]; ses.sus(!ayar.ses); anlat.acik = ayar.anlat && ayar.ses; if (!anlat.acik) anlat.sus(); }
for (const s of document.querySelectorAll('.sec[data-ayar]')) s.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = s.dataset.ayar; if (ayar[k] === b.value) return; ayar[k] = b.value; if (k === 'kalite') hafif = 0; kaydet(); ayarYaz(); boyut(); if (k === 'kamera') { kamera = ayar.kamera; hudKamera(); } if (k === 'kalite' && durum === 'menu' && kaliteSec() !== seviye) { olcu.olcek = 1; olcu.dene = 0; dunyaKur().catch(hataGoster); } });
for (const i of document.querySelectorAll('.anahtar input')) i.addEventListener('change', () => { ayar[i.dataset.ayar] = i.checked; kaydet(); ayarYaz(); boyut(); });
// saat ve hava paneli: menüde sahneyi hemen değiştirir; serbest sürüşte durdurma penceresinden de açılır (sınavda koşul baştan bellidir)
const kosE = $('#m-kosul'), secim = new Secim(kosE, (saat, hava, bitti) => { ayar.saat = saat; ayar.hava = hava; if (bitti) kaydet(); if (!D || durum === 'yukle') return; const once = kosul.far; havaKur(bitti); if (durum === 'menu') isikYak(); else { if (once && !kosul.far) a.far = false; if (!kosul.sil) a.silecek = false; sahneGuncelle(.0001); ciz(); } });
kosE.open = innerHeight >= 860 && !dokun; const kosYer = () => { if (kosE.nextElementSibling !== $('#m-sinav')) { $('#m-sinav').before(kosE); kosE.open = innerHeight >= 860 && !dokun; } secim.goster(ayar.saat, ayar.hava); }; kosYer();
// direksiyon seti penceresi; set takılıysa menüde kendini belli eder
const kurulum = new Kurulum(takim, { bitti: () => { const m = takim.es.kav && (takim.kolVites || takim.sirali) ? 'elle' : 'oto'; if (ayar.vites !== m) { ayar.vites = m; kaydet(); ayarYaz(); if (durum === 'mola' && !izle) { a.otomatik = m === 'oto'; a.vites = 0; a.kod = 'N'; vitesKur(); molaYaz(); } boyut(); } }, kapandi: () => { tuslariBirak(); kolYeri = null; setYaz(); } });
function setYaz() { const L = takim.aletler().filter(q => q.p.mapping !== 'standard' || takim.kullanir(q.p)), v = L.length > 0, k = takim.dolu, b = $('#m-set'); $('#o-set').hidden = !(v || k); if (!k) takim.vardi = false; $('#a-set').textContent = k ? 'Ayarla' : 'Kur'; b.hidden = !v || dokun; b.querySelector('b').textContent = k ? 'Direksiyon seti hazır' : 'Direksiyon seti bulundu'; b.querySelector('small').textContent = k ? 'Ayarla' : 'Kur'; }
for (const q of ['#a-set', '#m-set', '#o-set']) $(q).onclick = () => kurulum.ac(); for (const t of ['gamepadconnected', 'gamepaddisconnected']) addEventListener(t, () => { if (takim.dolu && durum !== 'oyun') { takim.al(); takim.koptu = false; } setYaz(); });
setYaz(); $('#m-sinav').onclick = () => basla('sinav'); $('#m-serbest').onclick = () => basla('serbest'); $('#m-izle').onclick = () => basla('sinav', null, true);
$('#b-dur').onclick = () => mola(true); $('#o-devam').onclick = () => mola(false); $('#o-bastan').onclick = () => basla(mod, gorev, izle); $('#o-menu').onclick = menuyeDon; $('#s-menu').onclick = menuyeDon; $('#o-yol').onclick = () => { mola(false); yolaKoy(); };
$('#o-ses').onclick = () => { ayar.ses = !ayar.ses; kaydet(); ayarYaz(); molaYaz(); }; $('#o-cizgi').onclick = () => { ayar.cizgi = !ayar.cizgi; kaydet(); ayarYaz(); molaYaz(); }; $('#o-vites').onclick = () => { ayar.vites = ayar.vites === 'oto' ? 'elle' : 'oto'; kaydet(); ayarYaz(); a.otomatik = ayar.vites === 'oto'; a.vites = 0; a.kod = 'N'; vitesKur(); boyut(); molaYaz(); };
let tamAc = () => {};
{ // tam ekran: telefonda sürüş başlarken kendiliğinden açılır ve ekran yan döner; düğmeyle kapatan için bir daha kendiliğinden açılmaz. Tarayıcı ya da uygulama izin vermiyorsa düğme görünmez
  const L = [$('#o-tam'), $('#b-tam')], d = document.documentElement; let kapatti = false;
  const yok = () => { for (const t of L) t.hidden = true; boyut(); if (durum === 'oyun') bildir('Bu uygulama tam ekrana izin vermiyor'); }, yan = () => { try { screen.orientation.lock('landscape').catch(() => {}); } catch { /* kilit yoksa telefon nasıl tutulursa öyle kalır */ } };
  const ac = hata => { try { Promise.resolve(d.requestFullscreen({ navigationUI: 'hide' })).then(() => { if (dokun) yan(); }, hata); } catch { hata(); } };
  if (!(d.requestFullscreen && document.fullscreenEnabled)) for (const t of L) t.hidden = true;
  else { tamAc = () => { if ((dokun || takim.vardi) && !kapatti && !document.fullscreenElement) ac(() => {}); }; for (const t of L) t.onclick = () => { kapatti = !!document.fullscreenElement; if (kapatti) document.exitFullscreen().catch(() => {}); else ac(yok); }; }
  document.addEventListener('fullscreenchange', () => { G.classList.toggle('tam', !!document.fullscreenElement); L[0].textContent = document.fullscreenElement ? 'Tam ekrandan çık' : 'Tam ekran'; boyut(); });
}
dokunca($('#k-ic'), () => kameraSec('ic')); dokunca($('#k-dis'), () => kameraSec('dis')); for (const [id, k] of [['b-sol', 'sol'], ['b-sag', 'sag'], ['b-dortlu', 'dortlu'], ['b-kontak', 'kontak'], ['b-kemer', 'kemer'], ['b-elf', 'elf'], ['b-far', 'far'], ['b-sil', 'silecek']]) dokunca(document.getElementById(id), () => { if (!izle) is[k](); });
for (const b of document.querySelectorAll('#hazirlik button')) dokunca(b, () => { if (b.dataset.is === 'elf' && a.elfreni === false) return; if (b.dataset.is === 'kontak' && a.motor) return; if (b.dataset.is === 'kemer' && a.kemer) return; if (b.dataset.is === 'sol' && a.sinyal < 0) return; if (b.dataset.is === 'far' && a.far || b.dataset.is === 'silecek' && a.silecek) return; is[b.dataset.is](); });
{ const b = $('#b-arka'); b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); arkaya = true; if (kamera !== 'ic') kameraSec('ic'); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { arkaya = false; }); }
addEventListener('touchstart', () => { if (!G.classList.contains('dok')) { G.classList.add('dok'); boyut(); } }, { once: true, passive: true });

/* ----------------------------------------------------------------------- yükleme */
function hataGoster(e) { console.error(e); inis.bitti = null; $('#yuk').hidden = false; for (const q of yukE) { q.firstElementChild.style.width = '0'; q.lastElementChild.textContent = 'Oyun açılamadı. Sayfayı yenileyip yeniden dene.'; } }
const indir = (yol, toplam) => dene(async () => {      // indirme ilerlemesi gerçek bayt sayısından gösterilir
  const c = await getir(yol); if (!c.body?.getReader) return c.json(); const o = c.body.getReader(), P = []; let n = 0; for (; ;) { const { done, value } = await o.read(); if (done) break; P.push(value); n += value.length; ilerleme(`Harita iniyor, ${(n / 1e6).toFixed(1).replace('.', ',')} MB`, Math.min(.4, n / toplam * .4)); }
  return JSON.parse(await new Blob(P).text());
});
async function kur(eski) {
  ayarYaz(); hudKamera(); boyut(); if (!r) { ilerleme('Bu tarayıcı 3B çizimi (WebGL) desteklemiyor.', 0); return; }
  const yf = Promise.allSettled(['500', '600', '700'].map(q => document.fonts.load(q + ' 20px "Barlow Semi Condensed"', 'AaĞğİıŞş'))); K = KALITE[kaliteSec()]; clioYukle(K.model).catch(() => {}); cevreIndir(K); W = await indir('dunya.json', 4.6e6); ilerleme('Harita açılıyor', .42); await yf; H = new Harita(W); aynaKur(); ekKur(); await dunyaKur(); requestAnimationFrame(dongu);
  if (eski?.s && eski.durum === 'oyun') { basla(eski.mod, eski.gorev, false, eski); mola(true); }
}
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ durum: durum === 'mola' ? 'oyun' : durum, mod, gorev, ...(S && !izle ? { s: S.s, o: S.o, gi: S.gi, puan: S.puan, hatalar: S.hatalar, sure: S.sure } : {}) }));
const ac = e => kur(e || {}).catch(hataGoster); hot?.ready ? hot.ready(ac) : ac(hot?.data);
// sınama kolaylığı: çizmeden hızlı ilerletme
window.oyun = { ilerlet(sn, dt = 1 / 60) { for (let i = 0; i < sn / dt && durum === 'oyun'; i++) adim(dt); }, get S() { return S; }, get a() { return a; }, get T() { return T; }, get D() { return D; }, get r() { return r; }, get durum() { return durum; }, get K() { return K; }, get olcu() { return olcu; }, get M() { return M; }, get kam() { return kam; }, get sahne() { return sahne; }, basla, yerlestir, kameraSec, bak, yor, ayar, ciz, hud, altyazi, bildir, sahneGuncelle, set arkaya(v) { arkaya = v; }, takim, kurulum, oynat, kayitci, tekrarAc, tekrarKapat, kayitlar, kosul, hava(saat, hava = ayar.hava) { ayar.saat = saat; ayar.hava = hava; havaKur(); isikYak(); } };
