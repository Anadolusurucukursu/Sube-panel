// Tuşlar için sağ ayak: açık/kapalı tuşu, pedala gerçek bir ayak gibi basan harekete çevirir. three.js'ten bağımsızdır.
const kis = (v, a, b) => v < a ? a : v > b ? b : v, yumusak = (x, a, b) => { const t = kis((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export class Ayak {
  constructor() { this.sifirla(); }
  sifirla() { this.gaz = 0; this.fren = 0; this.sure = 0; }
  // W, S: tuşa basılı mı, a: araç, acil: hemen durmak gerekiyor mu
  bas(dt, W, S, a, acil) {
    const v = Math.abs(a.vx), geri = a.vites === -1;
    // Gaz: ayak, araç rahat hızlanacak kadar basar. Yokuşta kendiliğinden daha çok, direksiyon kırıkken, virajda ve geri giderken daha az.
    // Uzun basılırsa araç daha çok hızlansın diye sonuna kadar iner. Debriyaj basılı ya da vites boştayken devri 2000'de tutar.
    if (W) {
      this.sure += dt; const kirik = 1 - .65 * yumusak(Math.abs(a.dir), 90, 320) - .6 * yumusak(Math.abs(a.ay), 2, 4), ivme = geri ? .7 * (1 - 1.3 * yumusak(v, 1.8, 3.6)) : (1.5 + 1.4 * yumusak(this.sure, 1.2, 3.5)) * kirik, bos = !a.vites || a.kavrama > .6;
      this.gaz = kis(Math.max(this.gaz, .1) + kis(bos ? (2000 - a.rpm) * .0012 : (ivme - a.ivme * (geri ? -1 : 1)) * .38, -.9, .55) * dt, .06, 1);
    } else { this.sure = 0; this.gaz = Math.max(0, this.gaz - dt * 2.6); }
    // Fren: önce hafif, sonra sertleşir; durmaya yakın gevşer ki araç kafa atmadan dursun. Tehlikede hemen sonuna kadar basar.
    const tavan = acil ? 1 : .34 + .66 * yumusak(v, 1, 5.5);
    if (!S) this.fren = Math.max(0, this.fren - dt * 3); else if (this.fren > tavan) this.fren = Math.max(tavan, this.fren - dt * 2.2); else this.fren = Math.min(tavan, Math.max(this.fren, .13) + dt * (acil ? 6 : this.fren < .45 ? .55 : 1));
    return this;
  }
}
// öndeki araca ya da kırmızı ışığa çarpmamak için sert fren gerekiyor mu (m/s² cinsinden gereken yavaşlama)
export function gerekenFren(a, araclar, durma) {
  const c = Math.cos(a.th), s = Math.sin(a.th), v = Math.max(0, a.vx); let en = 0; if (v < 2) return 0;
  for (const t of araclar) { const dx = t.x - a.x, dy = t.y - a.y, on = dx * c + dy * s, yan = Math.abs(dx * s - dy * c); if (on < 2 || on > 45 || yan > .95 + t.b) continue; const f = Math.cos(t.th - a.th), u = Math.max(0, t.v * f), ara = on - 2.03 - t.a * Math.abs(f) - t.b * Math.sqrt(1 - f * f) - .8; if (v > u) en = Math.max(en, (v - u) ** 2 / (2 * Math.max(.3, ara))); }
  if (durma != null && durma > -1 && durma < 60) en = Math.max(en, v * v / (2 * Math.max(.5, durma)));
  return en;
}
