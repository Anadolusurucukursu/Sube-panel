// Ordu Caddesi'nin fotoğraflardan okunan ayrıntıları (s 4740-5470). Solda: lastikçi, yeşil boyalı alçak duvar, trafo, kuru otlu tepe, balkonlu bloğun önü,
// paslı korkuluklu yamaç, inşaat alanı, resimli perdeler, satış ofisi. Sağda: sarı taralı cepler ve turuncu dubalar, şeritli kulenin önü, çim çit, yeşil istinat
// duvarı, beton istinat duvarı, spor salonu ve okul. Yapıların çizimi ordu.js'tedir. Araçlar: yama.js'teki X.
const PI = Math.PI, SAG = PI / 2, SOL = -PI / 2;      // eşyanın önü: SAG sağ kaldırımdan yola, SOL sol kaldırımdan yola bakar

export function ordu(X) {
  const { W, N, yon, bolge, sil, yik, duvarSil, yap, yeni, agac, park, cit, duvar, tepe, yer, tel, xy, esya, levha, levhaXY, isaret, resim, boya, duba, koni, cep, rs } = X, r = rs(4740);
  const calilik = (s0, s1, o0, o1, n, T = [4, 4, 2, 4, 11], k0 = .8) => { for (let i = 0; i < n; i++) agac(s0 + (s1 - s0) * r(), o0 + (o1 - o0) * r(), T[r() * T.length | 0], k0 + r() * .5); };

  // ---- göbekten çıkış ve lastikçi köşesi
  levha('yayag', 4751.6, 6.7, PI, .74, .74, 2.05); levha('yayag', 4751.6, -5.55, PI, .74, .74, 2.05);
  yap(267, 'lastikci', { f: 2 }); sil('agac', bolge(4766, 4799, -15.4, -40)); sil('park', bolge(4760, 4848, -15.6, -60)); for (const [s, o] of [[4773.5, -16.7], [4780.2, -16.6], [4786.6, -16.6]]) agac(s, o, 5, 1.05, 1.1);
  xy('kafesd', ...N(4769.8, -20.6), yon(4770), { s: [.7, .92, .7] }); tepe([[4763, -20.6], [4771.6, -21.2]], [[0, 0], [1.6, .5], [3.4, .7], [6, 0]], { uc: [2, 2], bos: 1 });
  cit('kapisiyah', [[4790.6, -19.1], [4792.6, -19.1]], 2.0); for (const s of [4791.1, 4792.2]) esya('blok', s, -19.5, SOL, { s: [.5, 1.6, .62], h: .8, bos: 1, renk: '#6f8a4a' });
  tepe([[4793, -19.3], [4803, -19.3]], [[0, 0], [2.6, .9], [6, 1.5], [12, 1.7], [15, 0]], { uc: [3, 0], bos: 1 });

  // ---- yeşil boyalı alçak duvar, arkasında çalılar; kalkan duvarlı ev ve köşe
  const Y1 = [[4798, -19.1], [4812, -19], [4824, -19.3], [4836, -19.8], [4843.5, -21.4]]; duvar('solukduvar', Y1, [1.35, 1.6], { kal: .3, c: '#79a676', kap: [.03, .09, '#8a9c84'] });
  tepe(Y1.map(([s, o]) => [s, o - .3]), [[0, 1.0], [3, 1.35], [9, 1.5], [12, 0]], { uc: [0, 2], bos: 1, tur: 'kuru', sik: 1.1 }); calilik(4799, 4835, -20.8, -26, 15, [4, 4, 4, 2], .95); yap(268, 'sivri', { f: 4 });
  yeni('hamEv', [N(4822, -29), N(4834, -29.6), N(4834.6, -39), N(4822.6, -38.4)], { f: 1, renk: '#b9a68c' }); esya('dolap', 4814.2, -18.4, SOL); sil('park', bolge(4806, 4832, -13, -16)); esya('konteyner', 4817.3, -14.55, SOL);
  for (const s of [4809.4, 4810.6, 4811.9, 4815.6, 4818.9, 4820.5, 4822.1, 4828]) duba(s, -14.75); boya(4805, -15.05, 4832, -15.15, .34, 1); esya('molozy', 4844.6, -24.6, 1, { s: [.7, .6, .7] });
  // cepler: sınav cebinin sarı taraması ve sonrasındaki dört cep
  for (const a of [4818.2, 4827.4, 4836.4, 4845.4]) boya(a, 2.25, a + 6.4, 4.45, .13, 1);
  for (const a of [4905.2, 4914.4, 4923.6, 4932.8]) cep(a, a + 3.3, 2.45, 4.5); boya(4866, 4.6, 4938, 4.55, .36, 1); X.bordur([N(4866, 4.86), N(4884, 4.82), N(4902, 4.82), N(4920, 4.84), N(4938, 4.86)], 2);

  // ---- yan sokağın karşısı: trafo, nöbetçi kulübesi, koyu ofis
  yap(269, 'koyuofis', { f: 7 }); sil('park agac', bolge(4858, 4884, -17.4, -31)); esya('trafo', 4865.4, -22, SOL, { s: [1.05, .98, 1.75], renk: '#e6dcae' }); cit('sac', [[4869.6, -21.2], [4873.6, -21.2]], 2.0, { renk: '#7fa08a' }); esya('kulube', 4877, -21.6, SOL, { renk: '#c9ccca' }); agac(4871.5, -23.4, 2, 1.1); agac(4866, -18.6, 0, 1);
  for (const s of [4862.6, 4864.4, 4898, 4899.7, 4904, 4905.3, 4909.4, 4910.6, 4911.8, 4916, 4917.2]) duba(s, -15.6); boya(4896, -16.2, 4920, -16.2, .34, 1);

  // ---- uzun yeşil duvar ve kuru otlu tepe
  const Y2 = [[4880.5, -20.5], [4900, -20.4], [4944, -20.5], [4956, -19.8], [4968, -18.9], [4980, -18.9], [4990, -20.1]]; duvar('solukduvar', Y2, [1.45, 1.75], { kal: .3, c: '#79a676', kap: [.03, .09, '#8a9c84'] }); yik(270);
  sil('agac', bolge(4880, 4992, -21, -44)); tepe(Y2.map(([s, o]) => [s, o - .35]), [[0, 1.25], [2.6, 2.1], [7, 3.5], [12.5, 4.3], [17, 4], [23, 0]], { uc: [5, 9], sik: .9 }); calilik(4888, 4984, -22.5, -34, 13); agac(4946, -30, 2, 1.1); agac(4972, -29, 11, .8);
  xy('ahsapd', ...N(4906, -19.4), 0, { s: [1.2, 1.05, 1.2], renk: '#a9a79f' }); xy('ahsapd', ...N(4951, -19.2), 0, { s: [1.2, 1.05, 1.2], renk: '#a9a79f' });

  // ---- sağ kaldırım: paslı alçak korkuluk, inşaat artıkları, konteyner
  cit('paskork', [[4906, 8.75], [4921, 8.7], [4936, 8.6]], 2.5); esya('kereste', 4926, 11.6, .3); esya('skont', 4934, 15.5, PI, { renk: '#eceeec' }); esya('molozy', 4917, 12.4, .4, { s: [.8, .5, .8] }); esya('kereste', 4943, 12.5, 1.2); for (const [s, o] of [[4909, 7.6], [4915.6, 6.3], [4923, 7.9], [4929.6, 6.2], [4937, 7.4], [4943.6, 6.4]]) esya('yaprakyer', s, o, r() * 6, { bos: 1 });
  calilik(4900, 4938, 11, 20, 7);

  // ---- şeritli kulenin önü: biçilmiş çit, bayrak direkleri, palmiye, giriş totemi, kollu bariyer
  yap(271, 'seritliKule', { f: 25 }); yap(275, 'podyum', { f: 3 }); sil('agac', bolge(4984, 5078, 9.4, 22)); for (let s = 4988; s < 5003; s += 2) esya('blok', s, 9.7, SAG, { s: [1, 1, 1], renk: '#a5b24a' }); for (let s = 5011; s < 5034; s += 2) esya('blok', s, 9.8, SAG, { s: [1, 1.15, 1], renk: '#a5b24a' });
  duvar('bdvar', [[5036, 9.3], [5056, 9.2], [5076, 9.1]], .75, { kal: .35, kap: [.03, .08] }); yer(bolge(4985, 5078, 8.7, 20.5), 's', .05); for (const [i, s] of [4990, 4993.4, 4996.8, 5000.2, 5003.6].entries()) { esya('bayrakd', s, 12.2, SAG); esya('flama', s, 12.2, SAG, { h: 8.6, bos: 1, renk: i % 2 ? '#dfe6ec' : '#f4f5f3' }); }
  levha('totem2', 4985.4, 10.8, PI, 1.25, 4.9, .15, { direk: 0 }); levha('totem2', 4985.4, 10.8, 0, 1.25, 4.9, .15, { direk: 0 }); esya('bariyerkol', 5005.2, 9.5, SAG); esya('bbaba', 5005.2, 9.2, 0, { renk: '#e2762a' }); for (const s of [5010, 5021, 5033, 5046, 5058]) esya('saksi', s, 13.4, SAG); for (const [s, o] of [[5040, 12], [5052, 12], [5064, 12.4]]) agac(s, o, 9, .75);
  for (const s of [4994, 5003, 5021, 5031, 5040, 5049]) esya('cukur', s, s % 2 ? 6.2 : 6.7, 0, { bos: 1 });

  // ---- turuncu balkonlu bloğun açık önü
  yap(228, 'turuncuBlok', { f: 16 }); sil('agac park', bolge(4992, 5072, -22, -34)); yer(bolge(4996, 5066, -21.4, -31.5), 'a', .04); cit('sac', [[4991.5, -21.6], [4995, -23.6], [4998.6, -27.6]], 2.0, { renk: '#6f9a78', duz: 1 }); for (const [s, t, c] of [[5012, 1, 2], [5018, 0, 0], [5033, 1, 4]]) park(s, -27.6, t, c, SAG); esya('konteyner', 5003.6, -23.4, SOL, { renk: '#3f73a8' });
  for (let s = 5006; s < 5064; s += 6.4) esya('baba', s, -21.9, 0);

  // ---- kuru otlu yamaç, eteğinde paslı alçak korkuluk; sol kenarda vinçli kamyon
  const S3 = [[5069, -20.4], [5088, -19.9], [5104, -19.4], [5126, -19.2], [5146, -19.1]]; sil('agac', bolge(5066, 5148, -20, -31)); cit('duzensiz', S3, 2.5, { renk: '#b08a6c' }); tepe(S3.map(([s, o]) => [s, o - .5]), [[0, .1], [3, 1.4], [7, 2.6], [10, 2.7], [14, 0]], { uc: [5, 4], sik: 1 }); calilik(5072, 5144, -21.5, -28, 10, [4, 2, 4, 1]);
  for (const s of [5086.6, 5088.6, 5090.6]) esya('konteyner', s, -18.6, SOL); sil('park', bolge(5108, 5160, -13, -16)); park(5122, -14.2, 3, 0, PI); park(5134, -14.2, 3, 2, PI); yap(225, 'kremOfis', { f: 8 }); yap(224, 'kirmiziBant', { f: 7 }); yap(229, 'yarimCam', { f: 8 });

  // ---- sağda çim çit, uzun sarı cep, direkteki yön levhaları
  sil('agac', bolge(5080, 5146, 8.4, 18)); cit('cimcit', [[5083, 8.95], [5100, 8.9], [5120, 8.9], [5142, 8.9]], 2.0); cep(5110, 5129, 2.5, 4.55, { capraz: 2, duba: 0 }); koni(5113.4, 4.3); koni(5125.6, 4.3); levha('oksol', 5129.6, 5.85, PI, .8, .8, 2.1, { direk: 0, e: .13 }); levha('oksol', 5188.6, 5.95, PI, .8, .8, 2.1, { direk: 0, e: .13 }); for (const s of [5095, 5113, 5122, 5140, 5149]) esya('cukur', s, 6.3, 0, { bos: 1 });
  esya('kamera', 5170, 9.6, PI);

  // ---- inşaat alanı: perde resimleri, fore kazık makinesi, iş makineleri
  yik(324); sil('agac park', bolge(5166, 5236, -20, -60)); { const P = cit('perde', [[5166, -19.7], [5186, -19.5], [5210, -19.4], [5234, -19.4]], 2.5); resim(P, [['pgri', 6], ['psiluet', 11], ['pkule', 6], ['psiluet', 11], ['pgri', 6], ['pyesil', 11], ['psiluet', 11], ['pgri', 6]], .2, 2.95, .1); }
  yer(bolge(5167, 5234, -20.4, -46), 'r', .05); esya('fore', 5189, -31, 2.2); esya('kazici', 5203, -28.5, .6, { renk: '#e2832c' }); esya('skont', 5222, -26, SOL); esya('kereste', 5213, -25, .3); esya('molozy', 5178, -26.5, 0, { s: [1.3, 1.2, 1.3] }); esya('damper', 5211, -36, 2.6, { renk: '#e9e9e4' }); esya('projektor', 5231, -42, SOL); yap(337, 'maviAyna', { f: 9 }); calilik(5240, 5290, -20.5, -30, 12, [0, 2, 11, 4], .9);

  // ---- sağda boyası solmuş yeşil istinat duvarı, üstünde ot, çalı ve ağaçlar
  duvarSil(18, 19); const Y3 = [[5207, 8.75], [5230, 8.75], [5256, 8.7], [5300, 8.7], [5331, 8.7]]; duvar('solukduvar', Y3, [2.35, 3.05], { kal: .35, c: '#83a07b', kap: [.05, .12, '#a4a99a'] }); sil('agac park', bolge(5206, 5333, 9, 25)); tepe(Y3.map(([s, o]) => [s, o + .35]), [[0, 2.1], [3, 3], [8, 4], [13, 4.2], [17, 0]], { uc: [6, 5], sik: 1.1 });
  calilik(5212, 5328, 10, 21, 34, [4, 4, 2, 0, 11, 7, 4], .9); yap(799, 'turuncuBina', { f: 8 });

  // ---- solda bordo, mor ve mavi resimli perdeler; altında moloz taş
  sil('agac park', bolge(5286, 5321, -19.4, -45)); sil('agac park', bolge(5336, 5404, -13, -45)); { const A = [[5288, -19.7], [5304, -19.6], [5320, -19.7]], B = [[5337, -19.6], [5360, -19.4], [5382, -19.4], [5402, -19.5]]; for (const [L, R] of [[A, [['pkizil', 12], ['pkule', 5], ['pmor', 12], ['pgri', 5]]], [B, [['psiluet', 13], ['pgri', 6], ['pmor', 12], ['pkizil', 12], ['pkule', 6], ['psiluet', 13], ['pgri', 6]]]]) { duvar('moloztas', L, .62, { kal: .5, ust: '#8d8578' }); const P = cit('perde', L.map(([s, o]) => [s, o - .1]), 2.5, { h: .6, bos: 1 }); resim(P, R, .8, 3.5, .11); } }
  for (const [s, o, t] of [[5291, -23, 11], [5299, -24.5, 11], [5307, -22.6, 0], [5316, -24, 11], [5341, -23, 11], [5350, -25, 1], [5359, -22.8, 11], [5368, -24.6, 11], [5378, -23, 0], [5388, -25, 11], [5397, -23, 11]]) agac(s, o, t, .85 + r() * .3); boya(5338, -13.1, 5402, -13.1, .13, 1); koni(5346, -14.6);

  // ---- sağda okul, yüksek beton istinat duvarı ve spor salonu
  duvarSil(17); const B1 = [[5350, 8.7], [5362, 8.65], [5374, 8.6]], B2 = [[5374, 8.6], [5396, 8.6], [5420, 8.6], [5444, 8.55], [5468, 8.5]]; duvar('istinat', B1, [2.9, 4.2], { kal: .4, kap: [.04, .12, '#b3b0a6'] }); duvar('istinat', B2, [4.2, 5.5], { kal: .4, kap: [.04, .12, '#b3b0a6'] }); cit('dikenli', B2, 2.5, { h: [4.3, 5.6], bos: 1 }); cit('dikenli', B1, 2.5, { h: [3, 4.3], bos: 1 });
  sil('agac park', bolge(5349, 5470, 9, 40)); tepe([...B1, ...B2.slice(1)].map(([s, o]) => [s, o + .3]), [[0, 3.6], [2, 4.2], [6.2, 4.4], [9, 4.4], [12, 0]], { uc: [4, 6], dalga: .04, tur: 'kuru', sik: 1 }); yap(343, 'okul', { f: 5 }); yap(339, 'kubbe', { f: 3 }); yik(338); calilik(5352, 5404, 10.4, 17, 13, [4, 0, 2, 4, 9], .9); calilik(5410, 5466, 9.7, 13.4, 14, [4, 4, 2], .8);
  xy('mono', ...N(5357, 11.6), yon(5357) + PI, { s: [.55, .78, .5], h: 2.6 }); levha('plastik', 5357, 11.6, PI, 4.1, 2.9, 7.5, { direk: 0, e: .16 }); isaret('yokusinis', 5365.4, 5.75); levha('tumsek', 5392, 5.8, PI, .82, .82, 2.0); sil('park', bolge(5400, 5452, -13, -24));

  // ---- satış ofisi: göbeğin güneybatısında iki katlı koyu cam yapı
  yeni('satisOfisi', [N(5408, -24.5), N(5438, -26.5), N(5437, -40), N(5407, -38)], { f: 2 }); sil('agac', bolge(5402, 5444, -20.5, -44)); yer(bolge(5404, 5441, -19.8, -24), 's', .05); for (const s of [5407, 5414, 5421, 5428, 5435]) { esya('pampas', s, -21.4, 0, { bos: 1 }); esya('lavanta', s + 3, -21.2, 0, { bos: 1 }); } for (const [s, o] of [[5405, -22.4], [5411, -22], [5425, -22.4], [5440, -24]]) agac(s, o, 5, 1.1);
}
