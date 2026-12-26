"""Ağaçlar ve otlar: tek tek yapraklardan kurulu dal parçaları (oyunda saydam kart), ışığa doğru dallanan gövde, uzaktan görünüm, ot öbekleri.
  python agac.py dal <tür> [kaba]      cevre/agac_<doku>.webp, agac_<doku>_n.webp    iki dal parçası + kabuk şeridi (doku: TUR'daki d, verilmezse türün sırası)
  python agac.py agac                  cevre/agac.json                               gövde ağı ve kart yerleri
  python agac.py uzak [kaba]           cevre/agac_uzak.webp, agac_uzak_n.webp        her ağacın yandan görünüşü (tek atlas)
  python agac.py ot [kaba]             cevre/ot.webp                                 dört ot öbeği
"""
import base64, json, sys
from ortak import *
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter

# tür: yaprak biçimi, boyu, eni; renkler; taç merkezi y, yarıçapları; gövde kalınlığı; kart boyu; kart sayısı; değişik sayısı
TUR = [
    dict(ad='ihlamur', yap='yurek', b=.085, e=.068, renk=['#50632f', '#5f7538', '#6d8344', '#475a2b', '#7c8f4e'], y=4.9, R=(2.55, 2.0), g=.105, kart=1.28, say=235, tur=2, h0=2.3, kabuk='#71675a', yar=.55),
    dict(ad='akcaagac', yap='cinar', b=.095, e=.1, renk=['#8a7f38', '#9c8b40', '#7a7633', '#6b7034', '#ab954b', '#8f7638', '#7d7a36'], y=5.5, R=(2.35, 2.6), g=.12, kart=1.3, say=240, tur=2, h0=2.4, kabuk='#7b6f60', yar=.35),
    dict(ad='mese', yap='oval', b=.062, e=.036, renk=['#43572d', '#4f6535', '#3a4c28', '#5b7240', '#66793f'], y=3.3, R=(1.9, 1.75), g=.085, kart=1.0, say=215, tur=2, h0=1.45, kabuk='#665b4e', yar=.75),
    dict(ad='servi', yap='pul', b=0, e=0, renk=['#2d4530', '#38533a', '#44604a', '#56744f'], y=3.8, R=(.62, 3.4), g=.1, kart=.85, say=190, tur=1, h0=.35, kabuk='#5d5044', yar=.6),
    dict(ad='cali', yap='oval', b=.042, e=.022, renk=['#48622f', '#577639', '#3c5328', '#6d8846', '#7d8f4a'], y=.62, R=(1.05, .6), g=.03, kart=.56, say=135, tur=2, h0=.06, kabuk='#64594c', yar=.3),
    dict(ad='erik', yap='oval', b=.06, e=.034, renk=['#594648', '#664f50', '#4a393d', '#755d5c', '#5c4a46'], y=3.1, R=(.95, 1.35), g=.042, kart=.72, say=62, tur=1, h0=1.55, kabuk='#5b4d45', yar=.3),
    # d: kart dokusunun sırası (başka türünkini kullanabilir); bic: dik gövdeli, kattan kata dallanan taç
    dict(ad='cam', d=6, yap='igne', b=.075, e=.0056, renk=['#3f5630', '#4c6638', '#35492b', '#5b7542', '#6b7a45'], y=6.5, R=(2.7, 1.25), g=.17, kart=1.15, say=250, tur=2, h0=4.7, kabuk='#62584f', yar=1.),
    dict(ad='ladin', d=6, yap='igne', bic='koni', b=.075, e=.0056, renk=['#3f5630', '#4c6638', '#35492b', '#5b7542', '#6b7a45'], y=4.1, R=(2.0, 4.0), g=.15, kart=1.12, say=270, tur=2, h0=.7, kabuk='#554c45', yar=.7),
    dict(ad='kavak', d=0, yap='yurek', bic='sutun', b=.085, e=.068, renk=['#50632f'], y=6.4, R=(1.0, 5.6), g=.15, kart=1.0, say=290, tur=1, h0=1.2, kabuk='#8b8676', yar=.5),
    dict(ad='gurgen', d=2, yap='oval', bic='oval', b=.062, e=.036, renk=['#43572d'], y=4.5, R=(1.45, 2.75), g=.1, kart=.95, say=280, tur=1, h0=1.8, kabuk='#6f675c', yar=.4),
    dict(ad='cicek', d=7, yap='oval', b=.07, e=.024, renk=['#4a6334', '#587341', '#3f562d', '#6c8450'], cicek=['#d5628a', '#e489a6', '#c24a70', '#efb0c0'], y=2.75, R=(1.15, 1.0), g=.045, kart=.74, say=95, tur=1, h0=1.4, kabuk='#7a6c5c', yar=.3),
    dict(ad='sonbahar', d=8, yap='cinar', b=.095, e=.1, renk=['#96704f', '#8f7d58', '#7b5f48', '#7d8560', '#68724f', '#a39270', '#847656', '#646d50'], y=5.35, R=(1.95, 2.7), g=.11, kart=1.14, say=184, tur=2, h0=2.2, kabuk='#6a6056', yar=.45),
    # yaprağının çoğunu dökmüş, dalları görünen ince taç
    dict(ad='seyrek', d=8, yap='cinar', b=.095, e=.1, renk=['#8a624c'], y=5.3, R=(1.55, 2.75), g=.095, kart=.95, say=50, tur=1, h0=2.1, kabuk='#6a6056', yar=.45),
]
KW, KH, KB = 448, 512, 128      # atlas: iki dal parçası, sağda kabuk


class Orgu:
    def __init__(self):
        self.V, self.F, self.C, self.n = [], [], [], 0

    def ekle(self, V, F, C):
        self.V.append(np.asarray(V, float)); self.F += [tuple(i + self.n for i in f) for f in F]; self.C.append(np.broadcast_to(np.asarray(C, float), (len(V), 3))); self.n += len(V)

    def boru(self, P, R, renk, k=5):
        P = np.asarray(P, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; a = np.cross(T, [.3, .2, .93]); a /= np.linalg.norm(a, axis=1)[:, None]; b = np.cross(T, a); f = np.arange(k) / k * 6.2832; V = (P[:, None] + np.asarray(R)[:, None, None] * (a[:, None] * np.cos(f)[None, :, None] + b[:, None] * np.sin(f)[None, :, None])).reshape(-1, 3)
        self.ekle(V, [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(len(P) - 1) for j in range(k)], renk)

    def bitir(self, ad, m, en=0, boy=0):
        V = np.concatenate(self.V)
        if boy:      # karta sığdırılır
            V[:, 1] *= boy / V[:, 1].max(); V[:, 0] *= min(1.15, en / np.abs(V[:, 0]).max()); V[:, 1] = np.maximum(V[:, 1], -.01)
        o = orgu(ad, V, self.F, m, True); boya(o, np.concatenate(self.C)); self.son = V; return o


def yaprak_malzeme():
    """mat yaprak: ışığın üçte biri arkadan geçer"""
    m = boyali('yaprak', .1, 160.); b = next(n for n in m.t.nodes if n.type == 'BSDF_DIFFUSE'); tr = m.d('BsdfTranslucent'); q = b.inputs[0].links[0].from_socket; m.t.links.new(q, tr.inputs[0]); x = m.d('MixShader'); x.inputs[0].default_value = .33; m.bag(b, 0, x, 1); m.bag(tr, 0, x, 2); m.bag(x, 0, m.son, 0); return m


def yaprak(r, o, p, yon, ust, q, renk, buy=1.):
    """tek yaprak: p sap dibi, yon boy ekseni, ust yüzün baktığı yön; ortadan katlı, ucu aşağı kıvrık"""
    yon = yon / np.linalg.norm(yon); yan = np.cross(ust, yon); yan /= np.linalg.norm(yan) + 1e-9; ust = np.cross(yon, yan); b = q['b'] * buy; e = q['e'] * buy; kat = .18 + r.random() * .5; kiv = .1 + r.random() * .6; c = np.array(lin(renk[r.integers(len(renk))])) * (.8 + r.random() * .42) * np.array([1 + (r.random() - .5) * .16, 1, 1 + (r.random() - .5) * .2]); sap = b * (.16 + r.random() * .2)
    if q['yap'] == 'cinar':      # beş loblu
        YA = [(0, 1.), (7, .8), (13, .68), (18, .7), (27, .43), (36, .6), (42, .72), (51, .9), (59, .7), (66, .62), (78, .38), (90, .5), (106, .58), (120, .4), (150, .27)]; A = np.array([(-f, l) for f, l in YA[:0:-1]] + YA); f = np.radians(A[:, 0]); l = A[:, 1] * (.94 + r.random(len(A)) * .12); n = len(A); x = np.cos(f) * l * b * .78; y = np.sin(f) * l * e * .74; X = np.r_[.0, x * .5, x] + .2 * b; Y = np.r_[0, y * .5, y]; dam = np.isin(np.abs(A[:, 0]), (0, 51, 106)); C = np.r_[1.25, np.where(dam, 1.2, .96), np.where(dam, 1.04, .88)]; F = [(0, 1 + i, 2 + i) for i in range(n - 1)] + [(1 + i, 1 + n + i, 2 + n + i, 2 + i) for i in range(n - 1)]
    else:
        t = np.linspace(0, 1, 8); w = e / 2 * (np.sin(np.pi * t ** (.62 if q['yap'] == 'yurek' else .9)) ** (.8 if q['yap'] == 'yurek' else .95)); w[0] = e * .02; X, Y, C = [], [], []
        for i, u in enumerate(t):
            for k, ck in ((-1, .9), (-.55, 1.02 if i % 2 else .94), (0, 1.26), (.55, 1.02 if i % 2 else .94), (1, .9)):
                X.append(u * b - abs(k) * w[i] * (.32 if q['yap'] == 'yurek' and u < .2 else 0)); Y.append(k * w[i]); C.append(ck)
        X, Y, C = map(np.array, (X, Y, C)); F = [(i * 5 + j, i * 5 + j + 1, i * 5 + j + 6, i * 5 + j + 5) for i in range(7) for j in range(4)]
    u = X / b; Z = kat * np.abs(Y) - kiv * b * u * u * .5 + np.sin(u * 9 + r.random() * 6) * np.abs(Y) * .13; V = p + (X + sap)[:, None] * yon + Y[:, None] * yan + Z[:, None] * ust; o.ekle(V, F, c * C[:, None]); s = b * .012 + .0006; o.ekle([p - yan * s, p + yan * s, p + yon * (sap + b * .06) + yan * s, p + yon * (sap + b * .06) - yan * s], [(0, 1, 2, 3)], np.array(lin('#7d7a42')) * .9)


def surgun(p, a, boy, kiv, n=7, z=0.):
    """düzlemde kıvrılan ince dal: p başlangıç, a yön açısı (0 = +y), kiv toplam dönüş"""
    P = [np.array(p, float)]; d = boy / (n - 1)
    for i in range(n - 1):
        f = a + kiv * i / (n - 1); P.append(P[-1] + d * np.array([math.sin(f), math.cos(f), z]))
    return np.array(P)


def dal(r, tur):
    """bir kartı dolduran dal parçası: 1 birim = kart boyu; dip (0, 0), tepe (0, 1), en ±.4375"""
    q = dict(TUR[tur]); k = q['kart']; o = Orgu(); renk = q['renk']; od = np.array(lin(q['kabuk'])) * .75
    if q['yap'] == 'pul':      # servi: yassı, yelpaze gibi dallanan pullu sürgün
        def yel(p, a, boy, kal, kat, z):
            P = surgun(p, a, boy, (r.random() - .5) * .3 - a * .25, 7, z); c = np.array(lin(renk[min(3, kat + int(r.random() * 2))])) * (.8 + r.random() * .45); o.boru(P, np.linspace(kal, kal * .6, 7), c, 4)
            if kat < 3:
                m = [21, 13, 9][kat]
                for i in range(m):
                    f = (i + .6) / m; e = P[0] + (P[-1] - P[0]) * f if False else P[min(5, int(f * 6))] + (P[min(6, int(f * 6) + 1)] - P[min(5, int(f * 6))]) * (f * 6 % 1); s = 1 if i % 2 else -1; yel(e, a + s * (.52 + r.random() * .3), boy * [.5, .42, .4][kat] * (1.12 - f * .72) * (.75 + r.random() * .5), max(.0042, kal * .8), kat + 1, z * .4 + (r.random() - .5) * [.5, .35, .25][kat])
        yel((0, 0, 0), 0., .97 * k, .0062, 0, 0.); L = o; say = -1
    elif q['yap'] == 'igne':      # çam: sürgünlerin çevresinde demet demet iğne
        S = []; ana = surgun((0, 0, 0), (r.random() - .5) * .1, .9 * k, (r.random() - .5) * .35, 9); S.append((ana, .0075 * k)); m = 19; say = 0
        for i in range(m):
            f = .06 + .88 * (i + r.random() * .5) / m; j = min(7, int(f * 8)); p = ana[j] + (ana[j + 1] - ana[j]) * (f * 8 - j); t = 1 if i % 2 else -1; b = k * .44 * math.sin(math.pi * min(1, .24 + f * .66)) ** .7 * (.8 + r.random() * .35); y = surgun(p, t * (1.0 - f * .42 + (r.random() - .5) * .25), b, -t * (.45 + r.random() * .4), 7, (r.random() - .5) * .5); S.append((y, .004 * k))
            for h in range(4):
                g = .24 + .19 * h + r.random() * .09; j = min(5, int(g * 6)); p2 = y[j] + (y[j + 1] - y[j]) * (g * 6 - j); t2 = 1 if h % 2 else -1; S.append((surgun(p2, t * (1.0 - f * .42) + t2 * .7, b * .42 * (1.1 - g * .5), -t2 * .3, 5, (r.random() - .5) * .7), .0026 * k))
        for P, kal in S:
            o.boru(P, np.linspace(kal, kal * .5, len(P)), od, 5); L = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); n = int(L * 360)
            for i in range(n):
                f = min(.999, max(.08, (i + r.random()) / n)); w = f * (len(P) - 1); j = int(w); w -= j; p = P[j] + (P[j + 1] - P[j]) * w; d = P[j + 1] - P[j]; d /= np.linalg.norm(d); a = r.random() * 6.283; e1 = np.cross(d, [0, 0, 1.]); e1 /= np.linalg.norm(e1); e2 = np.cross(d, e1); ac = .55 + r.random() * .5 - .35 * (f > .93); yon = d * math.cos(ac) + (e1 * math.cos(a) + e2 * math.sin(a) * .7) * math.sin(ac); b = q['b'] * (.7 + r.random() * .5); yn = np.cross(yon, [r.normal() * .4, r.normal() * .4, 1.]); yn /= np.linalg.norm(yn); c = np.array(lin(renk[r.integers(len(renk))])) * (.75 + r.random() * .55); eg = np.array([0, -.006, 0]); o.ekle([p - yn * q['e'] * .4, p + yn * q['e'] * .4, p + yon * b * .6 + yn * q['e'] * .5 + eg * .3, p + yon * b + eg, p + yon * b * .6 - yn * q['e'] * .5 + eg * .3], [(0, 1, 2, 4), (4, 2, 3)], c); say += 1
    else:
        S = []; ana = surgun((0, 0, 0), (r.random() - .5) * .1, .93 * k, (r.random() - .5) * .4, 9); S.append((ana, .0065 * k, 0)); m = 11
        for i in range(m):
            f = .1 + .84 * (i + r.random() * .5) / m; j = min(7, int(f * 8)); p = ana[j] + (ana[j + 1] - ana[j]) * (f * 8 - j); s = 1 if i % 2 else -1; b = k * .47 * math.sin(math.pi * min(1, .2 + f * .72)) ** .8 * (.8 + r.random() * .38); a = s * (.95 - f * .45 + (r.random() - .5) * .3); y = surgun(p, a, b, -s * (.35 + r.random() * .4), 7, (r.random() - .5) * .55); S.append((y, .0035 * k, 1))
            for h in range(max(2, int(b / (.105 * k ** .5)))):
                g = .22 + .7 * (h + r.random() * .6) / max(2, int(b / (.105 * k ** .5))); j = min(5, int(g * 6)); p2 = y[j] + (y[j + 1] - y[j]) * (g * 6 - j); s2 = 1 if h % 2 else -1; S.append((surgun(p2, a + s2 * (.6 + r.random() * .4), b * .42 * (1.15 - g * .6), -s2 * .3, 5, (r.random() - .5) * .8), .002 * k, 2))
        say = 0
        for P, kal, kat in S:
            o.boru(P, np.linspace(kal, kal * .4, len(P)), od, 5 if kat == 0 else 4); L = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); ar = q['b'] * [.62, .5, .42][kat] * (1 if q['yap'] != 'cinar' else 1.05); n = max(2, int(L / ar))
            for i in range(n + 1):
                f = (i + r.random() * .5) / n if i < n else 1.; f = min(1, max(.06 if kat else .1, f)); j = min(len(P) - 2, int(f * (len(P) - 1))); w = f * (len(P) - 1) - j; p = P[j] + (P[j + 1] - P[j]) * w; d = P[j + 1] - P[j]; d /= np.linalg.norm(d); s = 1 if i % 2 else -1; a = 0 if i == n else s * (.7 + r.random() * .5); c, z = math.cos(a), math.sin(a); yon = np.array([d[0] * c + d[1] * z, d[1] * c - d[0] * z, d[2] + (r.random() - .5) * .9]); ust = np.array([r.normal() * .5, r.normal() * .5 + .15, 1.]); yaprak(r, o, p + np.array([0, 0, .004 * s]), yon, ust, q, renk, .72 + r.random() * .5); say += 1
        for P, kal, kat in S if 'cicek' in q else []:      # dal uçlarında çiçek salkımı
            if kat == 0 and r.random() < .5 or kat == 2 and r.random() < .3:
                continue
            for _ in range(9 if kat else 14):
                m = P[-1] + r.normal(size=3) * [.030, .030, .018] - (P[-1] - P[-2]) * r.random() * .8; ust = np.array([r.normal() * .55, r.normal() * .55, 1.]); ust /= np.linalg.norm(ust); a = np.cross(ust, [0, 1., .1]); a /= np.linalg.norm(a); c = np.cross(ust, a); rn = np.array(lin(q['cicek'][r.integers(len(q['cicek']))])) * (.85 + r.random() * .3); by = .016 + r.random() * .007
                for j in range(5):
                    f = (j + r.random() * .2) / 5 * 6.283; y = a * math.cos(f) + c * math.sin(f); z = np.cross(ust, y); o.ekle([m, m + y * by * .5 + z * by * .34 + ust * .003, m + y * by + z * by * .22 + ust * .005, m + y * by - z * by * .22 + ust * .005, m + y * by * .5 - z * by * .34 + ust * .003], [(0, 1, 2, 3, 4)], rn * np.array([1., 1., 1.]))
                o.ekle(m + ust * .004 + (a * np.cos(np.arange(5) * 1.2566)[:, None] + c * np.sin(np.arange(5) * 1.2566)[:, None]) * by * .16, [tuple(range(5))], lin('#f0d08a'))
    ob = o.bitir(f'dal{tur}', yaprak_malzeme(), k * .428, k * .985); V = o.son; print(q['ad'], 'yaprak', say, 'köşe', len(V), 'taşma', np.round([np.abs(V[:, 0]).max() / k, V[:, 1].max() / k, np.abs(V[:, 2]).max() / k], 2)); return ob


def doldur(renk, a):
    """saydam yerlerin rengi en yakın yaprağın rengiyle dolar; küçük boylarda koyu kenar oluşmaz"""
    w = a[..., None].astype(np.float32); L = [(renk * w, w)]
    while min(L[-1][0].shape[:2]) > 2:
        c, k = L[-1]; b = (max(1, c.shape[1] // 2), max(1, c.shape[0] // 2)); L.append((cv2.resize(c, b, interpolation=cv2.INTER_AREA), cv2.resize(k, b, interpolation=cv2.INTER_AREA)[..., None]))
    y = L[-1][0] / np.maximum(L[-1][1], 1e-5)
    for c, k in L[-2::-1]:
        y = cv2.resize(y, (c.shape[1], c.shape[0]), interpolation=cv2.INTER_LINEAR); t = np.clip(k, 0, 1); y = np.where(t > 1e-4, c / np.maximum(k, 1e-5), y) * t + y * (1 - t)
    return y


def kabuk(r, q, w, h):
    """gövde kabuğu: 35 cm (yarım çevre, aynalanır) × 1,4 m, boyuna döşenebilir"""
    temizle(); n = 512; ny = 1024; T = (.35, 1.4); X, Y = np.meshgrid(np.linspace(0, T[0], n + 1), np.linspace(0, T[1], ny + 1)); y = q['yar']; g = gurultu(r, 512, 6, 5, .55); g2 = gurultu(r, 512, 26, 4, .55); k = ornekle(gurultu(r, 512, 12, 3, .5), (.7, 7.), X + (ornekle(g, (.7, 1.4), X, Y) - .5) * .05, Y); ya = np.abs(k - .5) * 2; c = np.clip(ya * 2.4, 0, 1) ** .6; Z = c * .012 * y + ornekle(g2, (.7, 1.4), X, Y) * .005; l = ornekle(g, (.7, 1.4), X, Y); C = np.array(lin(q['kabuk'])) * (.55 + .45 * c + (l - .5) * .7)[..., None]; C = C * (1 - .35 * yum2((l - .58) * 8))[..., None] + .35 * yum2((l - .58) * 8)[..., None] * np.array(lin('#8f927c')); o = izgara('kabuk', T[0], T[1], n, ny, lambda a, b: Z, boyali('kabuk', .16, 260.)); boya(o, C); kamera(0, 0, *T); renk = kucult(cek('kabuk_r', w * 2, h * 2, 'renk', 24)[..., :3], (w, h)); nor = kucult(normal_duzelt(cek('kabuk_n', w * 2, h * 2, 'normal', 6)), (w, h)); return renk, nor


def yum2(t):
    t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)


def dal_dokusu(tur, kaba):
    q = TUR[tur]; k = q['kart']; S = 1 if kaba else 3; renk = np.zeros((KH, 2 * KW + KB, 3), np.float32); alfa = np.zeros((KH, 2 * KW + KB), np.float32); nor = np.zeros_like(renk); nor[:] = (.5, .5, 1)
    for i in range(2):
        temizle(); dal(np.random.default_rng(100 * tur + i + 7), tur); dunya_isigi(1.); kamera(-k * KW / KH / 2, 0, k * KW / KH, k, uzak=5); a = cek(f'dal{tur}{i}_r', KW * S, KH * S, 'renk', 12 if kaba else 20, saydam=True); n = normal_duzelt(cek(f'dal{tur}{i}_n', KW * S, KH * S, 'normal', 4, saydam=True)); al = a[..., 3]; c = doldur(a[..., :3], (al > .5) * al); c = cv2.resize(c, (KW, KH), interpolation=cv2.INTER_AREA); n = np.where(al[..., None] > .5, n, np.array([.5, .5, 1])); n = cv2.resize(n.astype(np.float32), (KW, KH), interpolation=cv2.INTER_AREA); al = cv2.resize(al, (KW, KH), interpolation=cv2.INTER_AREA)
        ke = np.minimum(np.arange(KW), KW - 1 - np.arange(KW)); al *= np.clip(ke / 5, 0, 1)[None]; al[:5] *= np.linspace(0, 1, 5)[:, None]; x = i * KW; renk[:, x:x + KW] = c; alfa[:, x:x + KW] = al; nor[:, x:x + KW] = n; print('doluluk', round(float((al > .4).mean()), 3), 'renk', np.round(srgb((c * al[..., None]).sum((0, 1)) / al.sum()) * 255))
    bb = 10; c, n = kabuk(np.random.default_rng(tur + 50), q, KB - bb, KH); x = 2 * KW; renk[:, x + bb:] = c; nor[:, x + bb:] = n; alfa[:, x + bb:] = 1; renk[:, x:x + bb] = c[:, :1]
    onizle(f'agac{tur}_on.png', srgb(renk) * alfa[..., None] + (1 - alfa[..., None]) * .75); onizle(f'agac{tur}_onn.png', nor); n2 = nor * 2 - 1; nor = n2 / np.linalg.norm(n2, axis=-1, keepdims=True) * .5 + .5
    if not kaba:
        d = q.get('d', tur); yaz(f'agac_{d}.webp', np.dstack([srgb(renk), alfa]), 84); yaz(f'agac_{d}_n.webp', cv2.resize(nor, ((2 * KW + KB) // 2, KH // 2), interpolation=cv2.INTER_AREA), 80)


def tac_noktalari(r, q, n):
    """taç hacmine dağılmış, büyümeyi çeken noktalar: tek yumurta değil, birkaç lobun birleşimi"""
    R = np.array([q['R'][0], q['R'][0], q['R'][1]]) * .9; L = []; say = 7 if q['ad'] != 'cali' else 5
    for i in range(say):
        f = i * 2.4 + r.random(); u = -.45 + 1.25 * (i + r.random() * .6) / say; s = math.sqrt(max(0, 1 - u * u)) * .55; L.append((np.array([math.cos(f) * s, math.sin(f) * s, u * .62]), .42 + r.random() * .16))
    P = []
    while len(P) < n:
        p = r.random((4000, 3)) * 2 - 1; p = p[(p ** 2).sum(1) < 1]; ic = np.zeros(len(p), bool)
        for c, y in L:
            ic |= ((p - c) ** 2).sum(1) < y * y
        ic |= (p ** 2).sum(1) < .3; P += list(p[ic])
    P = np.array(P[:n]) * R; P[:, 2] += q['y']; return P[P[:, 2] > .12]


def iskelet(r, q):
    """uzay kolonileştirme: gövde ucundan başlayan dallar çekim noktalarına doğru büyür. Eksenler: z yukarı"""
    kc = q['ad'] == 'cali'; ad = .17 if not kc else .07; D, A = [], []      # yerler, ata
    if q['yap'] == 'pul':
        for i in range(24):
            D.append(np.array([math.sin(i * .5) * .02, math.cos(i * .4) * .02, i * .3])); A.append(i - 1)
        for i in range(2, 23):
            for k in range(3):
                f = i * 2.4 + k * 2.1; e = q['R'][0] * (1 - (i / 23.5) ** 1.9) * .7; y = D[i]; a = i
                for j in range(1, 4):
                    D.append(y + np.array([math.cos(f) * e * j / 3, math.sin(f) * e * j / 3, .12 * j])); A.append(a); a = len(D) - 1
    elif 'bic' in q:      # gövde tepeye kadar sürer; her katta çepeçevre dallar
        b = q['bic']; H = q['y'] + q['R'][1] * (.97 if b != 'koni' else .99); n = int(H / .3); s1 = r.random() * 6
        for i in range(n + 1):
            D.append(np.array([math.sin(i * .35 + s1) * .035 - math.sin(s1) * .035, math.cos(i * .3 + s1) * .035 - math.cos(s1) * .035, H * i / n])); A.append(i - 1)
        for i in range(max(1, int(q['h0'] / .3)), n - 1):
            u = (i * H / n - q['h0']) / (H - q['h0']); e = q['R'][0] * dict(koni=(1 - u) ** .85 * min(1, .55 + u * 4), sutun=min(1, .45 + u * 2.6) * (1 - u ** 3.2) ** .8, oval=math.sqrt(max(.02, 1 - (u * 2 - 1) ** 2)) ** .9)[b] * .86; yuk = dict(koni=-.05, sutun=.34, oval=.2)[b]
            for k in range(dict(koni=5, sutun=4, oval=5)[b]):
                f = i * 2.4 + k * 6.283 / dict(koni=5, sutun=4, oval=5)[b] + r.random() * .5; m = max(2, int(e / .38) + 1); y = D[i]; a = i; ek = e * (.82 + r.random() * .34)
                for j in range(1, m + 1):
                    t = j / m; D.append(y + np.array([math.cos(f + t * .2) * ek * t, math.sin(f + t * .2) * ek * t, (yuk * ek * t * 2.2 if b != 'koni' else (.10 * t - .34 * t * t) * ek) + r.normal() * .02])); A.append(a); a = len(D) - 1
    else:
        if kc:
            D.append(np.array([0., 0, -.05])); A.append(-1)
            for k in range(6):
                f = k * 1.05 + r.random() * .5; D.append(np.array([math.cos(f) * .1, math.sin(f) * .1, .06])); A.append(0)
        else:
            n = int(q['h0'] / .3); s1, s2 = r.random(2) * 6
            for i in range(n + 1):
                z = q['h0'] * i / n; D.append(np.array([math.sin(z * .8 + s1) * .05 - math.sin(s1) * .05, math.cos(z * .9 + s2) * .05 - math.cos(s2) * .05, z])); A.append(i - 1)
        P = tac_noktalari(r, q, 900 if q['ad'] not in ('erik', 'cicek') else 240 if q['ad'] == 'erik' else 420); et, ol = (1.5, .42) if not kc else (.6, .15)
        if q['ad'] in ('erik', 'cicek'):
            ol = .3
        for _ in range(160):
            T = cKDTree(np.array(D)); u, i = T.query(P); yak = u < (et if _ > 12 else 9); G = {}
            for p, j in zip(P[yak], i[yak]):
                G.setdefault(int(j), []).append(p)
            yeni = []
            for j, L in G.items():
                L = np.array(L) - D[j]; g = (L / np.linalg.norm(L, axis=1)[:, None]).mean(0); g += r.normal(size=3) * .12 + np.array([0, 0, .1]); g /= np.linalg.norm(g) + 1e-9; y = D[j] + g * ad
                if T.query(y)[0] > ad * .45:
                    yeni.append((y, j))
            if not yeni:
                break
            for y, j in yeni:
                D.append(y); A.append(j)
            u, _i = cKDTree(np.array(D)).query(P); P = P[u > ol]
            if len(P) < 3:
                break
    D = np.array(D); A = np.array(A); C = [[] for _ in D]
    for i, a in enumerate(A):
        if a >= 0:
            C[a].append(i)
    us = 1.95; Y = np.zeros(len(D))      # kalınlık: dalların kesit toplamı korunur
    for i in range(len(D) - 1, -1, -1):
        Y[i] = 1. if not C[i] else sum(Y[c] for c in C[i])
    K = q['g'] * (Y / Y.max()) ** (1 / us); return D, A, C, K


def zincir(D, A, C, K, en_ince):
    """dalları uzun parçalara ayırır: her çatalda en kalın çocuk devam eder"""
    Z, sira = [], [(int(np.nonzero(A < 0)[0][0]), -1)]
    while sira:
        i, on = sira.pop(); L = [on] if on >= 0 else []; L.append(i)
        while C[i]:
            k = sorted(C[i], key=lambda c: -K[c]); sira += [(c, i) for c in k[1:]]; i = k[0]; L.append(i)
        if K[L[1] if len(L) > 1 else L[0]] >= en_ince and len(L) > 1:
            Z.append(L)
    return Z


def seyrelt(P, K, tol):
    """kırık çizgiyi az noktayla anlatır (Douglas-Peucker)"""
    tut = [0, len(P) - 1]
    def bol(a, b):
        if b <= a + 1:
            return
        d = P[b] - P[a]; l = np.linalg.norm(d) + 1e-9; m = P[a + 1:b] - P[a]; u = np.clip(m @ d / l / l, 0, 1); e = np.linalg.norm(m - u[:, None] * d, axis=1) + np.abs(K[a + 1:b] - (K[a] + (K[b] - K[a]) * u)) * .8; j = int(e.argmax())
        if e[j] > tol:
            tut.append(a + 1 + j); bol(a, a + 1 + j); bol(a + 1 + j, b)
    bol(0, len(P) - 1); return sorted(tut)


def agac(tur, no):
    """bir ağacın bütün verisi: gövde ağı (dokulu) ve yaprak kartları"""
    q = TUR[tur]; r = np.random.default_rng(1000 + tur * 10 + no); D, A, C, K = iskelet(r, q); V, N, U, F = [], [], [], []; ust = 0; x0, x1 = (2 * KW + 14) / (2 * KW + KB), 1 - 4 / (2 * KW + KB)
    kalan = dict(erik=260, cali=230, servi=240, cicek=300, ladin=420, kavak=360, gurgen=360, cam=460).get(q['ad'], 620)      # dal üçgeni bütçesi: kalın ve uzun dallar önce
    Z = zincir(D, A, C, K, .004); Z.sort(key=lambda L: -K[L[min(1, len(L) - 1)]] * (len(L) + 3))
    for L in Z:
        if len(F) > kalan:
            break
        P = D[L]; k = K[L].copy(); ko = len(L) > 1 and A[L[0]] >= 0
        if L[0] != int(np.nonzero(A < 0)[0][0]):
            k[0] = k[1]      # çatalda ince dal gövdenin içinden çıkar
        elif q['ad'] != 'cali':
            k[0] *= 1.45
        s = seyrelt(P, k, .025 if q['ad'] != 'cali' else .02); P = P[s]; k = k[s]; e = 8 if k.max() > .07 else 5 if k.max() > .04 else 3; T = np.gradient(P, axis=0) if len(P) > 2 else np.repeat(P[1:] - P[:1], 2, 0); T /= np.linalg.norm(T, axis=1)[:, None]; a = np.cross(T, [.31, .2, .02] if abs(T[0, 2]) > .8 else [0, 0, 1.]); a /= np.linalg.norm(a, axis=1)[:, None]; b = np.cross(T, a); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n0 = ust
        for i in range(len(P)):
            for j in range(e + 1):
                f = j / e * 6.28318; y = a[i] * math.cos(f) + b[i] * math.sin(f); V.append(P[i] + y * k[i]); N.append(y); m = abs(j / e * 2 - 1); U.append((x0 + (x1 - x0) * m, l[i] / 1.4 + L[0] * .137)); ust += 1
        for i in range(len(P) - 1):
            for j in range(e):
                p = n0 + i * (e + 1) + j; F += [(p, p + 1, p + e + 2), (p, p + e + 2, p + e + 1)]
    # kartlar: uç dallara ve ince dalların boyuna; yüzleri dışa dönük
    uc = [i for i in range(len(D)) if K[i] <= max(np.percentile(K, 70), .012 if q['ad'] != 'cali' else 0) and K[i] < .035 and (q['yap'] == 'pul' or D[i][2] > q['h0'] * .9 or q['ad'] == 'cali')]; uc = np.array(uc if q['yap'] != 'pul' else [i for i in uc if i >= 24]); uc = uc if 'bic' not in q else np.array([i for i in range(len(D)) if K[i] < .035 and A[i] >= 0 and (abs(D[i][:2]).max() > .12 or D[i][2] > q['y'] + q['R'][1] * .86)]); w = np.array([1.6 if not C[i] else .7 for i in uc]); m = q['say']; sec = r.choice(uc, size=m, p=w / w.sum(), replace=len(uc) < m); merkez = np.array([0, 0, q['y'] - (.1 if q['ad'] != 'cali' else .45)]); Rk = np.array([q['R'][0], q['R'][0], q['R'][1]]); kart = []
    for i in sec:
        p = D[i] + r.normal(size=3) * .04 * q['kart']; dal_ = D[i] - D[A[i]]; dal_ /= np.linalg.norm(dal_) + 1e-9; g = (p - merkez) / Rk; dis = np.linalg.norm(g); g /= dis + 1e-9; b = q['kart'] * (.78 + r.random() * .4) * (.8 if dis < .5 else 1.)
        if q['yap'] == 'pul':
            y = np.array([g[0] * .45, g[1] * .45, 1.]) + r.normal(size=3) * .14; nr = np.array([g[0], g[1], .1]) + r.normal(size=3) * .55; b *= 1.08 - .42 * (p[2] / 7)
        elif q.get('bic') == 'koni':      # ladin: dallar yatay, uçları sarkık, tepede dik
            te = max(0., (p[2] - q['y']) / q['R'][1] - .72) * 4; ya = np.array([g[0], g[1], 0]) / (np.hypot(g[0], g[1]) + 1e-6); y = dal_ * .5 + ya * .7 + np.array([0, 0, -.16 + te]) + r.normal(size=3) * .2; nr = np.array([ya[0] * .5, ya[1] * .5, 1. - .5 * te]) + r.normal(size=3) * .42; b *= 1.12 - .55 * min(1, p[2] / (q['y'] + q['R'][1]))
        elif 'bic' in q:
            y = dal_ * .5 + g * .35 + np.array([0, 0, .75 if q['bic'] == 'sutun' else .35]) + r.normal(size=3) * .26; nr = g * .9 + np.array([0, 0, .15]) + r.normal(size=3) * .5
        else:
            y = dal_ * .7 + g * .5 + np.array([0, 0, .12]) + r.normal(size=3) * .38; nr = g * .75 + np.array([0, 0, .25]) + r.normal(size=3) * .62
        y /= np.linalg.norm(y); nr -= (nr @ y) * y; nr /= np.linalg.norm(nr) + 1e-9; x = np.cross(y, nr); kart.append((p - y * .06 * b, x * b * KW / KH / 2, y * b, int(r.random() < .5)))
    # kart köşelerinde gök ışığı: öbür kartların oluşturduğu yaprak bulutundan geçen ışık
    M = np.array([p + y * .5 for p, _, y, _ in kart]); s = q['kart'] * .34; H = r.normal(size=(40, 3)); H[:, 2] = np.abs(H[:, 2]) * 1.2 - .25; H /= np.linalg.norm(H, axis=1)[:, None]; AO = []
    for p, x, y, _ in kart:
        for c in (p - x, p + x, p + x + y, p - x + y):
            c = p + y * .5 + (c - p - y * .5) * .75; d = M - c; t = np.maximum(0, d @ H.T); u2 = (d ** 2).sum(1)[:, None] - t * t; yol = np.exp(-u2 / (2 * s * s)) * (t > .12); AO.append(float(np.exp(-yol.sum(0) * (.33 if q['yap'] != 'pul' else .16)).mean()))
    Q = np.array([c for p, x, y, _ in kart for c in (p - x, p + x, p + x + y, p - x + y)]); en = float(np.percentile(np.abs(Q[:, 0]), 99.3)) + .08 * q['kart']; boy = float(np.percentile(Q[:, 2], 99.6)) + .05 * q['kart']
    AO = np.array(AO); AO = np.clip(AO / np.percentile(AO, 93), 0, 1) ** .62; kar = r.permutation(len(kart)); print(q['ad'], no, 'dal üçgeni', len(F), 'kart', len(kart), 'boy', round(float(V and max(v[2] for v in V)), 2), 'AO', np.round(np.percentile(AO, [5, 50, 95]), 2)); return dict(V=np.array(V), N=np.array(N), U=np.array(U), F=np.array(F), kart=[kart[i] for i in kar], AO=AO.reshape(-1, 4)[kar], q=q, merkez=merkez, en=en, boy=boy)


HEPSI = [(t, n) for t, q in enumerate(TUR) for n in range(q['tur'])]


SUT = 5      # uzak atlasında yan yana ağaç (js/agac.js ile aynı; satır sayısı türlerden çıkar)


def uzak(kaba):
    from mathutils import Matrix
    n = 256; S = 1 if kaba else 3; sat = -(-len(HEPSI) // SUT); renk = np.zeros((n * sat, n * SUT, 3), np.float32); alfa = np.zeros(renk.shape[:2], np.float32); nor = np.zeros_like(renk); nor[:] = (.5, .5, 1)
    for i, (t, no) in enumerate(HEPSI):
        if len(sys.argv) > 3 and sys.argv[-1].isdigit() and int(sys.argv[-1]) != i:
            continue
        a = agac(t, no); temizle(); q = a['q']; D = [dal(np.random.default_rng(100 * t + j + 7), t) for j in range(2)]
        for d in D:
            d.hide_render = True
        for p, x, y, j in a['kart']:
            o = bpy.data.objects.new('k', D[j].data); bpy.context.scene.collection.objects.link(o); b = np.linalg.norm(y); X = x / np.linalg.norm(x); Y = y / b; R = np.eye(4); R[:3, 0], R[:3, 1], R[:3, 2] = X * b / q['kart'], Y * b / q['kart'], np.cross(X, Y) * b / q['kart']; R[:3, 3] = p; o.matrix_world = Matrix(R.tolist())
        g = orgu('govde', a['V'], a['F'], boyali('govde', .25, 30.), True); boya(g, np.tile(np.array(lin(q['kabuk'])) * .85, (len(a['V']), 1))); kamera(-a['en'], 0, 2 * a['en'], a['boy'], 'on'); c = bpy.context.scene.camera; h = int(round(n * S * a['boy'] / (2 * a['en']))); w = n * S
        if h > 900:
            w, h = int(w * 900 / h), 900
        re = cek(f'uzak{i}_r', w, h, 'renk', 10 if kaba else 28, saydam=True); no_ = normal_duzelt(cek(f'uzak{i}_n', w, h, 'normal', 4, saydam=True), 'on'); al = re[..., 3]; r2 = cv2.resize(doldur(re[..., :3], (al > .5) * al), (n - 8, n - 4), interpolation=cv2.INTER_AREA); n2 = cv2.resize(np.where(al[..., None] > .5, no_, np.array([.5, .5, 1])).astype(np.float32), (n - 8, n - 4), interpolation=cv2.INTER_AREA); al = cv2.resize(al, (n - 8, n - 4), interpolation=cv2.INTER_AREA); x, y = i % SUT * n, i // SUT * n; renk[y:y + n, x:x + n] = cv2.copyMakeBorder(r2, 4, 0, 4, 4, cv2.BORDER_REPLICATE); alfa[y + 4:y + n, x + 4:x + n - 4] = al; nor[y:y + n, x:x + n] = cv2.copyMakeBorder(n2, 4, 0, 4, 4, cv2.BORDER_REPLICATE); print(i, q['ad'], 'doluluk', round(float((al > .4).mean()), 2))
    onizle('uzak_on.png', srgb(renk) * alfa[..., None] + (1 - alfa[..., None]) * .8); onizle('uzak_onn.png', nor); n2 = nor * 2 - 1; nor = n2 / np.linalg.norm(n2, axis=-1, keepdims=True) * .5 + .5
    if not kaba:
        yaz('agac_uzak.webp', np.dstack([srgb(renk), alfa]), 84); yaz('agac_uzak_n.webp', nor, 82)


def ot(kaba):
    """dört ot öbeği, yandan (kare boyları OB): yeşil çim, kuru ot, geniş yapraklı yabani ot, papatyalı karışık"""
    n = 256; S = 2 if kaba else 4; OB = (.42, .62, .38, .5); renk = np.zeros((n, 4 * n, 3), np.float32); alfa = np.zeros((n, 4 * n), np.float32); YE = [('#2b3a18', '#6d8840'), ('#33441b', '#7f9849'), ('#2a3817', '#5d7638')]; KU = [('#6b5c36', '#c2ac74'), ('#5d5030', '#a9925c'), ('#7a6a42', '#d2bf8a')]
    for i in range(4):
        temizle(); r = np.random.default_rng(300 + i); o = Orgu(); b = OB[i]
        def sap(x, h, en, yat, c, uc=None, on=None):
            f = r.random() * 6.283; k = 9; a, u = np.array(lin(c[0])), np.array(lin(c[1])); to = .75 + r.random() * .5; P = []
            for j in range(k):
                t = j / (k - 1); e = yat * t * (.35 + .65 * t) * 1.3; P.append((x + math.cos(f) * h * t * math.sin(e), math.sin(f) * h * t * math.sin(e) * .8 + (on or 0), h * t * math.cos(e * .85)))
            P = np.array(P); w = en * (1 - np.linspace(0, 1, k) ** 2.2) / 2 + .0004; g = r.random() * 3.14 - 1.57; y = np.array([math.cos(g), math.sin(g), 0]); V = np.concatenate([P - y * w[:, None], P + y * w[:, None]]); t = np.linspace(0, 1, k)[:, None]; C = (a + (u - a) * t) * to; o.ekle(V, [(j, j + 1, k + j + 1, k + j) for j in range(k - 1)], np.concatenate([C, C])); return P
        say, boy = ((210, .36), (170, .4), (80, .22), (150, .32))[i]
        for _ in range(say):
            x = r.normal() * .075; h = boy * (.45 + r.random() * .75) * (1 - min(.5, abs(x) * 1.6)); P = sap(x, h, .0088 if i != 1 else .0066, .25 + r.random() * .9 + abs(x) * 2.2, (KU if i == 1 or r.random() < (.12 if i == 0 else .35) else YE)[r.integers(3)], on=r.normal() * .05)
        if i == 1:      # başaklı kuru saplar
            for _ in range(16):
                P = sap(r.normal() * .06, .42 + r.random() * .17, .0042, .15 + r.random() * .45, KU[r.integers(3)], on=r.normal() * .05); d = P[-1] - P[-2]; d /= np.linalg.norm(d); L = np.linspace(0, 1, 6)[:, None] * .055 * d + P[-1] - d * .03; o.boru(L, [.001, .0034, .0042, .0036, .0024, .0006], np.array(lin('#cdb57a')) * (.8 + r.random() * .4), 5)
        if i >= 2:      # geniş yapraklar
            q = dict(yap='oval', b=.13, e=.036)
            for _ in range(38 if i == 2 else 14):
                f = r.random() * 6.283; e = .35 + r.random() * .75; yon = np.array([math.cos(f) * math.cos(e), math.sin(f) * math.cos(e), math.sin(e)]); yaprak(r, o, np.array([r.normal() * .03, r.normal() * .03, .01 + r.random() * .06]), yon, np.array([0, 0, 1.]) + r.normal(size=3) * .2, q, ['#4a6630', '#5b7a3a', '#6f8a45', '#7d8a4c'], .6 + r.random() * .9)
        if i == 3:      # papatya
            for _ in range(13):
                P = sap(r.normal() * .08, .24 + r.random() * .19, .0036, .1 + r.random() * .4, YE[1], on=r.normal() * .05); m = P[-1]; ust = np.array([r.normal() * .5, -1. + r.random() * .5, .8]); ust /= np.linalg.norm(ust); a = np.cross(ust, [0, 0, 1.]); a /= np.linalg.norm(a); c = np.cross(ust, a)
                for j in range(13):
                    f = j / 13 * 6.283; y = a * math.cos(f) + c * math.sin(f); z = np.cross(ust, y); o.ekle([m + y * .004 - z * .0015, m + y * .004 + z * .0015, m + y * .017 + z * .0032, m + y * .0185, m + y * .017 - z * .0032], [(0, 1, 2, 3, 4)], lin('#f1eee4'))
                f = np.arange(8) / 8 * 6.283; o.ekle(m + ust * .003 + (a * np.cos(f)[:, None] + c * np.sin(f)[:, None]) * .0055, [tuple(range(8))], lin('#d9a52c'))
        o.bitir('ot', yaprak_malzeme()); z = orgu('yer', [(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [(0, 1, 2, 3)], boyali('yer')); boya(z, np.tile(lin('#5a4c38'), (4, 1))); kamera(-b / 2, 0, b, b, 'on', 3); a = cek(f'ot{i}_r', n * S, n * S, 'renk', 14 if kaba else 32, saydam=True); al = a[..., 3]; c = cv2.resize(doldur(a[..., :3], (al > .5) * al), (n, n), interpolation=cv2.INTER_AREA); al = cv2.resize(al, (n, n), interpolation=cv2.INTER_AREA); ke = np.minimum(np.arange(n), n - 1 - np.arange(n)); al *= np.clip(ke / 5, 0, 1)[None]; al[:4] = 0; renk[:, i * n:(i + 1) * n] = c; alfa[:, i * n:(i + 1) * n] = al; print('ot', i, 'doluluk', round(float((al > .4).mean()), 2))
    onizle('ot_on.png', srgb(renk) * alfa[..., None] + (1 - alfa[..., None]) * .75)
    if not kaba:
        yaz('ot.webp', np.dstack([srgb(renk), alfa]), 84)


def b64(a, tip):
    return base64.b64encode(np.asarray(a).astype(tip).tobytes()).decode()


def veri():
    L = []
    for t, n in HEPSI:
        a = agac(t, n); don = lambda v: np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1)      # oyunda y yukarı
        k = np.array([np.r_[don(p), don(x), don(y)] for p, x, y, _ in a['kart']]); L.append(dict(t=t, d=TUR[t].get('d', t), P=b64(np.round(don(a['V']) * 1000), '<i2'), N=b64(np.round(don(a['N']) * 127), 'i1'), U=b64(np.round(a['U'] * 8192), '<u2'), I=b64(a['F'].ravel(), '<u2'), K=b64(np.round(k * 1000), '<i2'), D=b64([c[3] for c in a['kart']], 'u1'), A=b64(np.round(a['AO'] * 255), 'u1'), m=[round(float(v), 3) for v in don(a['merkez'])], R=list(a['q']['R']), y=a['q']['y'], en=round(a['en'], 3), boy=round(a['boy'], 3)))
    y = os.path.join(CIKTI, 'agac.json'); json.dump(L, open(y, 'w'), separators=(',', ':')); print('agac.json', os.path.getsize(y) // 1024, 'KB')


if __name__ == '__main__':
    kaba = 'kaba' in sys.argv; is_ = sys.argv[1]
    if is_ == 'dal':
        dal_dokusu(int(sys.argv[2]), kaba)
    elif is_ == 'agac':
        veri()
    elif is_ == 'uzak':
        uzak(kaba)
    elif is_ == 'ot':
        ot(kaba)
