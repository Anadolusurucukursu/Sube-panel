// Ordu Caddesi'nin fotoğraflardan okunan ayrıntıları (s 4740-5470). Solda: lastikçi, yüksek ev, yeşil boyalı alçak duvar, trafo, kuru otlu tepe, balkonlu bloğun önü,
// paslı korkuluklu yamaç, inşaat alanı, resimli perdeler, satış ofisi. Sağda: boş arsa ve cam ofis, sarı taralı cepler ve turuncu dubalar, şeritli kulenin önü,
// çim çit, yeşil istinat duvarı, beton istinat duvarı, spor salonu ve okul. Yapıların çizimi ordu.js'tedir. Araçlar: yama.js'teki X.
const PI = Math.PI, SAG = PI / 2, SOL = -PI / 2;      // eşyanın önü: SAG sağ kaldırımdan yola, SOL sol kaldırımdan yola bakar

export function ordu(X) {
  const { N, yon, bolge, sil, yik, duvarSil, yap, yeni, agac, park, insan, degis, tasi, kablo, cit, duvar, tepe, yer, yuzey, xy, esya, levha, levhaXY, resim, boya, duba, koni, cep, rs } = X, r = rs(4740);
  const calilik = (s0, s1, o0, o1, n, T = [4, 4, 2, 4, 11], k0 = .8, renk) => { for (let i = 0; i < n; i++) agac(s0 + (s1 - s0) * r(), o0 + (o1 - o0) * r(), T[r() * T.length | 0], k0 + r() * .5, 1, renk); };
  // kaldırımdaki ağaçlar: K [tip, ölçek, boy katsayısı, renk] sırayla; her ağaç biraz farklı. atla: her kaçıncı ağaç kalkar
  const dizi = (s0, s1, o0, o1, K, atla = 0) => degis(bolge(s0, s1, o0, o1), (q, i) => { const [t, k, b = 1, c] = K[i % K.length]; return atla && i % atla === atla - 1 ? null : [t, k * (.92 + r() * .16), b * (.93 + r() * .14), c]; });
  const ZEYTIN = '#e4deb0', SARI = '#efd692', KOYU = '#c4ccb4';

  // ---- kaldırım ağaçları: genç, çıplak gövdeli, oval taçlı; sağda koyu yeşil, solda sarımtırak
  dizi(4742, 4830, 5, 9.6, [[9, .95, .76, ZEYTIN], [2, 1.05, 1, KOYU], [9, .88, .74]]); dizi(4830, 4864, 5, 9.6, [[0, .86, 1, KOYU], [9, 1.1, .92], [0, .92, .95]]); dizi(4864, 4984, 5, 9.6, [[9, .95, .74, SARI], [2, 1.1, 1, ZEYTIN], [9, 1, .78, ZEYTIN], [11, .72, .95, SARI]]); dizi(4984, 5080, 5, 9.4, [[9, 1.1, .8, KOYU], [9, 1, .76], [2, 1.15, 1.05, KOYU]]);
  dizi(5080, 5152, 5, 9.4, [[9, 1, 1.02, KOYU], [2, 1.1, 1.05, ZEYTIN], [9, .95, .96, KOYU]]); dizi(5152, 5206, 5, 9.4, [[9, 1, .82, KOYU], [11, .75, .9, SARI], [9, .9, .78]]); dizi(5206, 5335, 5, 9.4, [[9, .6, .8], [2, .76, 1, ZEYTIN], [9, .54, .8, KOYU]]); dizi(5335, 5470, 5, 9.4, [[2, 1, 1], [9, .7, .8, ZEYTIN], [9, .9, .8, KOYU]]);
  dizi(4798, 4846, -13.5, -21, [[9, .64, .82, SARI], [9, .82, .74, ZEYTIN]], 2); dizi(4858, 4992, -13.5, -21, [[9, .95, .74, ZEYTIN], [2, 1.08, 1, SARI], [9, .88, .72]], 3); dizi(4992, 5070, -13.5, -22.5, [[9, 1.12, .8, ZEYTIN], [9, .95, .72, SARI]], 4); dizi(5070, 5160, -13.5, -21, [[2, 1.12, 1.02, SARI], [9, 1.02, .74, ZEYTIN]], 3);
  dizi(5160, 5290, -13.5, -21, [[9, .9, .66, SARI], [2, .98, .95, '#e8bf86'], [9, .95, .68, ZEYTIN]]); dizi(5290, 5470, -13.5, -21, [[11, .7, .85, SARI], [2, 1, 1, ZEYTIN], [9, .9, .7]]);

  // ---- göbekten çıkış: burundaki yön panoları, yaya geçidi levhaları, durma çizgisi, lamba direğindeki güzergâh levhası
  sil('levha', bolge(4732.5, 4738, 9.4, 13.4)); sil('agac', bolge(4734, 4764, 4.8, 9.8)); levha('yayag', 4749.4, 6.9, PI, .74, .74, 2.05); levha('yayag', 4757.4, -5.6, PI, .74, .74, 2.05); boya(4748.7, -4.25, 4748.7, 4.3, .42, 0);
  { const th = yon(4746) + PI, [x, y] = [31.9, -277.9]; levhaXY('yhava', x, y, th, 2.1, 1.05, 2.72); levhaXY('yaks', x, y, th, 2.1, 1.05, 1.6, { direk: 0 }); levhaXY('okluk', x, y, th, 1, .5, 1.02, { direk: 0 }); levhaXY('okluk', x, y, th, 1, .5, .48, { direk: 0 }); }
  tasi('lamba', 4772, 6.1, 4757.6, 6.2); levha('guzergah', 4757.6, 6.2, PI, 1.15, 1.15, 2.2, { direk: 0, e: .15 });

  // ---- sağda boş arsa: kuru toprak, asfalt otopark, uzun cam ofis, arkada alçak yapılar
  yik(139, 140); yuzey(bolge(4744, 4962, 8.5, 66), 'r', 'g'); sil('agac', bolge(4722, 4806, 9.8, 46)); sil('agac', bolge(4710, 4742, 6, 30)); yer(bolge(4760, 4806, 22, 60), 'a', .03); agac(4768.6, 10, 0, 1.18, 1.05, KOYU); calilik(4764, 4776, 9.6, 11.2, 5, [4, 4], .7); yeni('tealOfis', [[175.1, -315.4], [191.7, -326.6], [221.6, -280.7], [205, -269.5]], { f: 6, on: 3 });
  yeni('katli', [N(4924, 78), N(4952, 78), N(4952, 61), N(4924, 61)], { f: 3, F: 3.8, yuz: [['band', 3.3]], renk: '#cfcabd', alin: '#474d53', ic: 9 }); yeni('katli', [N(4876, 100), N(4900, 100), N(4900, 84), N(4876, 84)], { f: 1, F: 7.4, yuz: [['sacyuz', -1]], renk: '#eceeec', alin: '#dfe2e0', ust: 0 });
  esya('kafesd', 4846, 44, .4); agac(4820, 44, 0, .95, 1, ZEYTIN); agac(4856, 34, 2, 1.3); for (const [s, o, t, c] of [[4776, 52, 1, 0], [4783, 52.5, 1, 2], [4798, 50, 1, 3], [4770, 38, 2, 0]]) park(s, o, t, c, SAG); calilik(4775, 4900, 14, 46, 16, [4, 4, 2], .5, ZEYTIN);
  yuzey(bolge(4846, 5066, -8, -4.4), 's', 'g');

  // ---- lastikçi köşesi: direk, kuru otlu tümsek, sarmaşıklı kapı
  yap(267, 'lastikci', { f: 2, p: [[54.4, -243.4], [41.2, -245.1], [42.8, -257.6], [56, -255.7]] }); sil('agac', bolge(4766, 4800, -14, -40)); sil('park', bolge(4760, 4848, -15.6, -60)); for (const [s, o] of [[4774, -17], [4780.6, -16.8], [4787.4, -16.6]]) agac(s, o, 9, .6, .84, ZEYTIN);
  xy('kafesd', ...N(4768.4, -20.2), yon(4770), { s: [.7, .92, .7] }); tepe([[4761.5, -20.4], [4770, -21.4]], [[0, 0], [1.6, .5], [3.4, .7], [6, 0]], { uc: [2, 2], bos: 1 });
  cit('kapisiyah', [[4786.4, -19.4], [4790.4, -19.3]], 2.0); for (const s of [4787.2, 4788.6, 4789.8]) esya('blok', s, -19.6, SOL, { s: [.45, .9, .7], h: 1.72, bos: 1, renk: '#6f8a4a' });
  tepe([[4791.4, -19.3], [4799, -19.3]], [[0, 0], [2.6, 1], [6, 1.6], [12, 1.8], [18, 0]], { uc: [2, 0], bos: 1 });

  // ---- yeşil boyalı alçak duvar, arkasında çalılar; kör kalkan duvarlı yüksek ev ve arkasındaki kiremit çatılı ham ev
  const YESIL = '#869a92', Y1 = [[4798, -19.1], [4812, -19], [4824.6, -19.4], [4826.4, -21.4]]; duvar('solukduvar', Y1, [1.4, 1.7], { kal: .3, c: YESIL, kap: [.03, .1, '#b9beb4'] });
  tepe([[4798, -19.4], [4812, -19.3], [4825, -19.7]], [[0, 1.05], [3, 1.6], [9, 2.4], [16, 1.6], [22, 0]], { uc: [0, 2], bos: 1, tur: 'kuru', sik: 1.1 }); calilik(4799, 4823, -21.2, -25, 15, [4], 1.7); calilik(4799, 4822, -24, -31, 11, [4, 4, 0], 1.9, ZEYTIN); calilik(4800, 4822, -31, -40, 7, [4, 2, 0], 1.3);
  yap(268, 'sivri', { f: 4, kot: 2.3, p: [[93.8, -236.2], [106.5, -231.6], [101.4, -217.5], [88.7, -222.1]] }); yap(249, 'hamEv', { f: 4, renk: '#b3a28b', kor: [2, 3], cati: '#a9583b' });
  esya('dolap', 4814.2, -18.4, SOL); sil('park', bolge(4806, 4832, -13, -16)); esya('konteyner', 4817.3, -14.55, SOL); esya('molozy', 4834, -20.1, 1, { s: [.8, .55, .7] }); esya('molozy', 4843.4, -24.4, .2, { s: [.6, .5, .6] });
  for (const s of [4809.4, 4810.6, 4811.9, 4815.6, 4818.9, 4820.5, 4822.1, 4828]) duba(s, -14.75); boya(4805, -15.05, 4832, -15.15, .42, 1); insan(4806.5, -18.3, SOL, 2); insan(4807.6, -18.1, SAG, 5);
  // sınav cebinin aralarındaki taralı adacıklar ve sonrasındaki dört cep
  for (const a of [4825.1, 4834.1, 4843.1, 4852.1]) cep(a, a + 1.8, 2.2, 4.5, { capraz: 2, duba: 0 });
  for (const a of [4905.2, 4914.4, 4923.6, 4932.8]) cep(a, a + 3.3, 2.45, 4.5); boya(4866, 4.6, 4938, 4.55, .42, 1); X.bordur([N(4866, 4.86), N(4884, 4.82), N(4902, 4.82), N(4920, 4.84), N(4938, 4.86)], 2);

  // ---- yan sokağın karşısı: uzun trafo köşkü, nöbetçi kulübesi, koyu ofis
  yap(269, 'koyuofis', { f: 6, on: 3 }); sil('park agac', bolge(4858, 4884, -17.4, -31)); esya('trafo', 4865.4, -22, SOL, { s: [1.05, .98, 1.75], renk: '#e6dcae' }); cit('sac', [[4869.6, -21.2], [4873.6, -21.2]], 2.0, { renk: '#7fa08a' }); esya('kulube', 4877, -21.6, SOL, { renk: '#c9ccca' }); agac(4871.5, -23.4, 2, 1.25, 1.1, ZEYTIN); agac(4866, -18.6, 9, 1, .76, ZEYTIN);
  for (const s of [4862.6, 4864.4, 4895.6, 4896.9, 4898.2, 4899.5, 4904, 4905.3, 4908.6, 4909.9, 4911.2, 4912.5, 4916, 4917.2]) duba(s, -15.6); boya(4892, -16.2, 4922, -16.2, .46, 1);

  // ---- uzun yeşil duvar, arkasında hafifçe yükselen kuru otlu yamaç; direkler ve teller, duvar dibinde bekleyenler
  const Y2 = [[4880.5, -20.5], [4900, -20.4], [4944, -20.5], [4956, -19.8], [4968, -18.9], [4980, -18.9], [4990, -20.1]]; duvar('solukduvar', Y2, [1.5, 1.8], { kal: .3, c: YESIL, kap: [.03, .1, '#b9beb4'] }); yik(270);
  sil('agac', bolge(4880, 4992, -21, -60)); tepe(Y2.map(([s, o]) => [s, o - .35]), [[0, 1.3], [6, 1.8], [20, 2.2], [40, 1.3], [58, 0]], { uc: [6, 9], sik: 1.1, dalga: .07 }); calilik(4888, 4984, -23, -56, 11, [4, 4, 2], .7, ZEYTIN); agac(4938, -27, 9, 1.05, .82, SARI); agac(4966, -31, 9, 1, .78, ZEYTIN); agac(4900, -38, 4, 1.4);
  for (const [s, o] of [[4906, -19.4], [4951, -19.2], [4993, -21.2]]) xy('bayrakd', ...N(s, o), 0, { s: [1.7, .92, 1.7], renk: '#a4a7a8' }); kablo([[4768.4, -20.2], [4827.2, -22]], 7.7, 2, 1.4); kablo([[4840.6, -21.6], [4906, -19.4], [4951, -19.2], [4993, -21.2]], 7.7, 1, 1.1);
  for (const [s, o, d, t] of [[4925, -19.2, SOL, 3], [4932.4, -19.3, SOL + .5, 7], [4933.3, -19.1, SOL - .4, 1], [4940.4, -19.2, SOL, 6]]) insan(s, o, d, t); sil('park', bolge(4884, 4962, -12.6, -17.6)); park(4905.6, -14.3, 1, 0, PI); park(4914.4, -14.4, 1, 6, PI); park(4922.6, -14.4, 1, 0, PI);

  // ---- sağ kaldırım: paslı alçak korkuluk, turuncu sandıklar, çelik kirişler, konteyner
  cit('paskork', [[4906, 8.75], [4921, 8.7], [4936, 8.6]], 2.5); esya('kereste', 4926, 11.6, .3, { renk: '#d98a4a' }); esya('skont', 4934, 15.5, PI, { renk: '#eceeec' }); esya('molozy', 4917, 12.4, .4, { s: [.8, .5, .8] }); esya('kereste', 4943, 12.5, 1.2); esya('konteyner', 4922.4, 10.4, SAG, { renk: '#2f62a4' }); for (const [s, o] of [[4909, 7.6], [4915.6, 6.3], [4923, 7.9], [4929.6, 6.2], [4937, 7.4], [4943.6, 6.4]]) esya('yaprakyer', s, o, r() * 6, { bos: 1 });
  calilik(4900, 4938, 11, 20, 7);

  // ---- şeritli kulenin önü: beton bahçe duvarı, iki sıra biçilmiş çit, kollu bariyer, palmiye, bayrak direkleri; arkada koyu kaide
  yap(271, 'seritliKule', { f: 25 }); yap(275, 'podyum', { f: 3 }); yeni('podyum', [N(5033, 46), N(5061, 46), N(5061, 23), N(5033, 23)], { f: 3 }); sil('agac', bolge(4984, 5078, 9.4, 22)); yer(bolge(4985, 5078, 8.7, 20.5), 's', .05);
  for (let s = 4987; s < 5000.5; s += 2) { esya('blok', s, 9.6, SAG, { s: [1.3, 2.1, 1], renk: '#5f7442' }); esya('blok', s, 11, SAG, { s: [1.3, 2.7, 1], renk: '#52663c' }); } duvar('bdvar', [[5001.4, 8.9], [5001.5, 13]], 1.55, { kal: .32, kap: [.02, .06] }); duvar('bdvar', [[5002, 10], [5009.4, 9.9]], .95, { kal: .3, kap: [.02, .06] });
  for (let s = 5002.8; s < 5009.6; s += 2) { esya('blok', s, 9.25, SAG, { s: [.8, .62, 1], renk: '#6f8a42' }); esya('blok', s, 10.7, SAG, { s: [1.2, 2, 1], renk: '#a5b24a' }); } esya('bariyerkol', 5011, 8.6, SAG + PI); esya('bbaba', 5011, 8.2, 0, { s: [1, 1.7, 1], renk: '#e2762a' }); for (const [s, o, d, t] of [[5013.6, 8.6, SAG + .6, 2], [5017.5, 9.6, .4, 5], [5018.3, 9.3, -.6, 0]]) insan(s, o, d, t);
  for (let s = 5030; s < 5060; s += 2) esya('blok', s, 9.8, SAG, { s: [1, 1.15, 1], renk: '#a5b24a' }); duvar('bdvar', [[5060, 9.2], [5076, 9.1]], .75, { kal: .35, kap: [.03, .08] }); for (const [i, s] of [5019, 5021.6, 5024.2, 5026.8].entries()) { esya('bayrakd', s, 12.4, SAG); esya(i === 1 ? 'bayrak' : 'flama', s, 12.4, SAG, { h: 8.6, bos: 1, ...(i === 1 ? {} : { renk: i % 2 ? '#dfe6ec' : '#3b5f9e' }) }); }
  levha('totem2', 4985.4, 11.8, PI, 1.25, 4.9, .15, { direk: 0 }); levha('totem2', 4985.4, 11.8, 0, 1.25, 4.9, .15, { direk: 0 }); for (const s of [5021, 5033, 5046, 5058]) esya('saksi', s, 14.4, SAG); for (const [s, o] of [[5040, 12], [5052, 12], [5064, 12.4]]) agac(s, o, 9, .95, .8, KOYU);
  for (const s of [4994, 5003, 5021, 5031, 5040, 5049]) esya('cukur', s, s % 2 ? 6.2 : 6.7, 0, { bos: 1 });

  // ---- balkonlu bloğun açık önü
  yap(228, 'turuncuBlok', { f: 13 }); sil('agac park', bolge(4992, 5072, -22, -34)); yer(bolge(4996, 5066, -21.4, -31.5), 's', .04); cit('sac', [[4991.5, -21.6], [4995, -23.6], [4998.6, -27.6]], 2.0, { renk: '#6f9a78', duz: 1 }); for (const [s, t, c] of [[5008, 1, 2], [5011.4, 1, 0], [5016.6, 1, 3], [5031, 1, 6], [5049, 2, 3]]) park(s, -26.6, t, c, SAG); esya('konteyner', 5025.6, -22.6, SOL, { renk: '#2f62a4' });
  for (let s = 5006; s < 5064; s += 6.4) esya('baba', s, -21.9, 0); sil('park', bolge(4992, 5031, -12.6, -17.8)); agac(4997, -20.2, 0, 1.1, 1.04, ZEYTIN); agac(5012.6, -20.6, 2, 1.05, 1, SARI);

  // ---- kuru otlu yamaç, eteğinde paslı alçak korkuluk, arkasında sık ağaçlar; sol kenarda kurtarıcı ve vinçli kamyon
  yik(226, 227); const S3 = [[5069, -20.4], [5088, -19.9], [5104, -19.4], [5126, -19.2], [5146, -19.1]]; sil('agac', bolge(5066, 5148, -20.5, -66)); cit('paskork', S3, 2.5, { h: .05 }); tepe(S3.map(([s, o]) => [s, o - .5]), [[0, .1], [4, .7], [11, 1.5], [22, 2.2], [36, 0]], { uc: [8, 6], sik: .5, dalga: .08 }); calilik(5072, 5144, -23, -34, 6, [4, 4, 2], .8, ZEYTIN);
  for (const [s, o, t, k, b, c] of [[5080, -30, 0, 1.05, 1, ZEYTIN], [5090, -36, 1, 1.1, 1, '#d6dcb0'], [5098, -31, 0, 1.12, 1.05], [5106, -38, 1, 1.2, 1], [5112, -30, 9, 1.2, .95, SARI], [5120, -35, 0, 1.2, 1.05, KOYU], [5128, -29, 0, 1, .95, ZEYTIN], [5134, -37, 1, 1.05, 1], [5141, -28, 2, 1.3, 1, SARI], [5086, -46, 0, 1.2, 1], [5110, -50, 1, 1.25, 1, KOYU], [5132, -48, 0, 1.15, 1, ZEYTIN], [5074, -40, 9, 1.2, .9, ZEYTIN]]) agac(s, o, t, k, b, c);
  for (const s of [5111.4, 5113.4, 5115.4]) esya('konteyner', s, -18.4, SOL); yap(323, 'katli', { f: 2, yuz: [['hamsiva', 3.3]], renk: '#d9d2c6', cati: 'kirma', kiremit: '#a8573e' }); for (const [s, o, t, k, c] of [[5131, -22, 0, .95, SARI], [5138.6, -21.4, 1, .86, ZEYTIN], [5146, -21, 0, 1, '#d6dcb0'], [5153, -20.6, 1, .82, SARI]]) agac(s, o, t, k, 1, c); for (const [s, o, t, k, c] of [[5115.6, -21.2, 1, .84, '#e2b98c'], [5123.4, -21.8, 0, 1.02, '#dfe3b4']]) agac(s, o, t, k, 1, c); for (const [s, k] of [[5104.4, 1.05], [5131, 1]]) agac(s, 7.1, 9, k, 1.02, KOYU); sil('park', bolge(5108, 5160, -13, -16)); park(5122, -14.2, 3, 0, PI); park(5134, -14.2, 3, 2, PI); yap(225, 'kremOfis', { f: 8 }); yap(224, 'kirmiziBant', { f: 7 }); yap(229, 'yarimCam', { f: 6 });

  // ---- sağda çim çit, uzun sarı cep, direkteki yön levhaları
  sil('agac', bolge(5080, 5146, 9.4, 18)); cit('cimcit', [[5083, 8.95], [5100, 8.9], [5120, 8.9], [5142, 8.9]], 2.0); cep(5110, 5129, 2.5, 4.55, { capraz: 2, duba: 0 }); koni(5113.4, 4.3); koni(5125.6, 4.3); levha('oksol', 5130.2, 5.85, PI, .8, .8, 2.1, { direk: 0, e: .13 }); levha('oksol', 5189.2, 5.95, PI, .8, .8, 2.1, { direk: 0, e: .13 }); for (const s of [5095, 5113, 5122, 5140, 5149]) esya('cukur', s, 6.3, 0, { bos: 1 });
  esya('kamera', 5183.4, 7.4, PI); calilik(5150, 5206, 9.6, 17, 9, [2, 9, 4, 11], .85, KOYU);

  // ---- inşaat alanı: perde resimleri, fore kazık makinesi, iş makineleri; devamında kaldırım boyunca sık ağaç ve çalı, kenarda üç araç
  yik(324); sil('agac park', bolge(5166, 5236, -20.6, -60)); sil('park', bolge(5160, 5240, -12.6, -17)); { const P = cit('perde', [[5162, -19.7], [5180, -19.5], [5197, -19.5]], 2.5); resim(P, [['pgri', 5], ['psiluet', 9], ['pkule', 6], ['psiluet', 9], ['pgri', 5]], .2, 2.95, .1); } cit('sac', [[5197, -19.6], [5203, -22], [5236, -23.6]], 2.0, { renk: '#5d7fa6', duz: 1 });
  yer(bolge(5167, 5234, -24, -46), 'r', .05); esya('fore', 5202, -32, 2.2); esya('kazici', 5187, -28.5, .6, { renk: '#e2832c' }); esya('skont', 5222, -28, SOL); esya('skont', 5176, -27, SOL, { renk: '#dfe4e8' }); esya('kereste', 5213, -27, .3); esya('molozy', 5178, -34, 0, { s: [1.3, 1.2, 1.3] }); esya('damper', 5211, -38, 2.6, { renk: '#e9e9e4' }); esya('projektor', 5231, -44, SOL); yap(337, 'maviAyna', { f: 9 });
  calilik(5198, 5236, -20.2, -22.6, 15, [4, 4, 2, 4], 1.05, KOYU); calilik(5202, 5236, -20.8, -22.8, 5, [0, 9], .8, KOYU); calilik(5240, 5290, -20.5, -30, 12, [0, 2, 11, 4], .9); park(5183.6, -14.3, 1, 0, PI); park(5191.4, -14.2, 2, 0, PI); park(5199, -14.3, 1, 5, PI); sil('park', bolge(5216, 5262, -12.6, -17)); park(5224, -14.3, 1, 0, PI); park(5233.6, -14.3, 1, 3, PI);
  yik(799, 325, 336); yeni('turuncuBina', [[406.5, 2.7], [403.3, -10.9], [422.8, -15.4], [426, -1.8]], { f: 7 }); yap(322, 'katli', { f: 1, F: 4.4, yuz: [['vitrin', 3.3]], renk: '#d9d9d5', alin: '#25282b', ust: 0 }); yeni('katli', [N(5141, 95), N(5159, 95), N(5159, 76), N(5141, 76)], { f: 12, yuz: [['grid2', 3.3, 0, '#d8cfc8'], ['grid', 3.3], ['grid', 3.3], ['grid2', 3.3, 0, '#d8cfc8']], alin: '#5b5a5c', kose: '#6d4236' }); yeni('katli', [N(5260, 172), N(5276, 172), N(5276, 155), N(5260, 155)], { f: 12, yuz: [['beyaz', 3.3], ['dik', 1.65], ['beyaz', 3.3], ['dik', 1.65]], alin: '#3b4148' });

  // ---- sağda boyası solmuş yeşil istinat duvarı, üstünde kuru ot şeridi, sık çalı ve ağaçlar
  duvarSil(18, 19); const Y3 = [[5207, 8.75], [5230, 8.75], [5256, 8.7], [5300, 8.7], [5331, 8.7]]; duvar('solukduvar', Y3, [2.4, 2.75], { kal: .35, c: '#9ddad6', kap: [.05, .1, '#b4c4be'] }); sil('agac park', bolge(5206, 5333, 9, 25)); tepe(Y3.map(([s, o]) => [s, o + .35]), [[0, 2.15], [3.4, 3.1], [8, 4], [13, 4.2], [18, 0]], { uc: [14, 6], sik: .7 });
  calilik(5211, 5330, 12.2, 15, 34, [4, 4, 4, 2], 1.5); calilik(5211, 5330, 14.5, 22, 40, [4, 0, 2, 4, 2, 7], 1.05, '#d8e4c8'); calilik(5213, 5328, 15, 20, 18, [0, 2, 0], 1, '#e4ecd4');
  // okul servisi: arkasında siyah turuncu çapraz şeritli OKUL TAŞITI levhası
  park(5357, 3.55, 4, 0); levha('sokul', 5353.93, 3.55, PI, 1.7, .42, 1.02, { direk: 0, e: .02 });

  // ---- solda bordo, mor ve mavi resimli perdeler; altında moloz taş
  sil('agac park', bolge(5286, 5321, -21, -45)); sil('agac park', bolge(5336, 5404, -21, -45)); sil('park', bolge(5336, 5404, -13, -21)); { const A = [[5288, -19.7], [5304, -19.6], [5320, -19.7]], B = [[5337, -19.6], [5360, -19.4], [5382, -19.4], [5402, -19.5]]; for (const [L, R] of [[A, [['pkizil', 12], ['pkule', 5], ['pmor', 12], ['pgri', 5]]], [B, [['psiluet', 13], ['pgri', 6], ['pmor', 12], ['pkizil', 12], ['pkule', 6], ['psiluet', 13], ['pgri', 6]]]]) { duvar('moloztas', L, .62, { kal: .5, ust: '#8d8578' }); const P = cit('perde', L.map(([s, o]) => [s, o - .1]), 2.5, { h: .6, bos: 1 }); resim(P, R, .8, 3.5, .11); } }
  for (const [s, o, t] of [[5291, -23, 11], [5299, -24.5, 11], [5307, -22.6, 0], [5316, -24, 11], [5341, -23, 11], [5350, -25, 1], [5359, -22.8, 11], [5368, -24.6, 11], [5378, -23, 0], [5388, -25, 11], [5397, -23, 11]]) agac(s, o, t, .8 + r() * .25, 1, t === 11 ? undefined : ZEYTIN); boya(5338, -13.1, 5402, -13.1, .13, 1); koni(5346, -14.6);

  // ---- sağda okul, yüksek beton istinat duvarı ve spor salonu
  duvarSil(17); const B1 = [[5350, 8.7], [5362, 8.65], [5374, 8.6]], B2 = [[5374, 8.6], [5396, 8.6], [5420, 8.6], [5444, 8.55], [5468, 8.5]]; duvar('istinat', B1, [2.9, 4.2], { kal: .4, kap: [.04, .12, '#b3b0a6'] }); duvar('istinat', B2, [4.2, 5.5], { kal: .4, kap: [.04, .12, '#b3b0a6'] }); cit('dikenli', B2, 2.5, { h: [4.3, 5.6], bos: 1 }); cit('dikenli', B1, 2.5, { h: [3, 4.3], bos: 1 });
  sil('agac park', bolge(5349, 5470, 9.4, 40)); tepe([...B1, ...B2.slice(1)].map(([s, o]) => [s, o + .3]), [[0, 3.6], [2, 4.2], [6.2, 4.4], [9, 4.4], [12, 0]], { uc: [4, 6], dalga: .04, tur: 'kuru', sik: 1 }); yap(343, 'okul', { f: 5 }); yap(339, 'kubbe', { f: 3 }); yik(338); calilik(5352, 5388, 10.4, 17, 11, [4, 0, 2, 4, 9], .9); calilik(5400, 5466, 9.7, 12.4, 10, [4], .55);
  levha('pkizil', 5363.4, 8.36, SAG, 4.4, 2.5, .55, { direk: 0, e: .04 }); levha('pmor', 5434, 8.45, SAG, 8, 1.5, 4.6, { direk: 0, e: .05 }); calilik(5343, 5386, 10.6, 14, 11, [0, 9, 1, 0], 1, KOYU); calilik(5343, 5388, 10, 12.4, 12, [4, 4, 2], 1.3); agac(5444, 10.6, 0, .9, 1);
  yuzey(bolge(5418, 5468, -12, -4.3), 's', 'g'); calilik(5424, 5464, -5.4, -7.4, 9, [4], .5, ZEYTIN); levha('tumsek', 5392, 5.8, PI, .82, .82, 2.0); levha('sarilev', 5394.2, 5.5, PI, .82, .82, 2.5, { direk: 0, e: .13 }); sil('park', bolge(5400, 5452, -13, -24));

  // ---- satış ofisi: göbeğin güneybatısında iki katlı koyu cam yapı
  yeni('satisOfisi', [N(5408, -24.5), N(5438, -26.5), N(5437, -40), N(5407, -38)], { f: 2 }); sil('agac', bolge(5402, 5444, -20.5, -44)); yer(bolge(5404, 5441, -19.8, -24), 's', .05); for (const s of [5407, 5414, 5421, 5428, 5435]) { esya('pampas', s, -21.4, 0, { bos: 1 }); esya('lavanta', s + 3, -21.2, 0, { bos: 1 }); } for (const [s, o] of [[5405, -22.4], [5411, -22], [5425, -22.4], [5440, -24]]) agac(s, o, 5, 1.1);
}
