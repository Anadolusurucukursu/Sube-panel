"""Clio 4'ün içi: torpido, gösterge siperi, orta tablet, klima, menfezler, direksiyon, vites, el freni, kapı döşemeleri, koltuklar, direk ve tavan kaplaması.
  python kabin.py [kaba|bak]     clio/ic.json (ağ), clio/ic.webp (renk + doku payı), clio/ic_n.webp (yüzey yönü), clio/ic_m.webp (pürüz, metal, ışık)
bak: atlas kurmadan sürücünün gözünden kaba çekim. Ölçüler m; x ileri, y yukarı, z sağa; başlangıç aracın ortası, yer düzlemi."""
import sys, time
from scipy.spatial import cKDTree
from kabin_ortak import *

G = Govde(); K = Kabin(); PI = math.pi
GOZ = np.array([-.285, 1.165, -.36]); IC = np.array([-.2, .95, 0.])
# hareketli takımlar: dönme noktası ve duruş (z, sonra y ekseninde açı; oyundaki 'YZX' sırası)
TAKIM = dict(dir=((.272, .862, -.36), -.42, 0), kol=((.272, .862, -.36), -.42, 0), vit=((.27, .49, 0), 0, 0), elf=((-.13, .5, .02), 0, 0), ayna=((.3, 1.283, 0), -.06, -.28))


def yer(g, a):
    """takımın kendi eksenindeki ağı araçtaki yerine koyar"""
    p, rz, ry = TAKIM[g]; return a.don('z', rz).don('y', ry).git(*p)


# ---- direk ve tavan kaplaması: gövdenin iç yüzü, cam kenarlarında yuvarlanarak cama iner
def cam3():
    """cam kenarlarının üç boyutlu yolu ve içeride mi sınaması"""
    L = {}
    for k, P in G.cam.items():
        Q = egri(np.concatenate([P, P[:1]]), tip='dogru', ara=.0015)
        if k == 'on':
            V = np.column_stack([Q[:, 0], G.ust(Q[:, 0], Q[:, 1]), Q[:, 1]])
        elif k == 'arka':
            V = np.column_stack([arka_x(Q[:, 0], Q[:, 1]), Q[:, 1], Q[:, 0]])
        else:
            V = np.column_stack([Q[:, 0], Q[:, 1], G.yan(Q[:, 0], Q[:, 1])])
        L[k] = (cKDTree(V), P, V)
    return L


def arka_x(z, y):
    a, b = np.full(np.shape(z), -1.5), np.full(np.shape(z), -2.03)
    for _ in range(26):
        m = (a + b) / 2; u = G.ust(m, z) > y; a = np.where(u, m, a); b = np.where(u, b, m)
    return (a + b) / 2


CAMLAR = None


def cam_uzak(P, n):
    """P noktalarının en yakın cam kenarına uzaklığı (camın içi eksi) ve hangi cam"""
    global CAMLAR
    CAMLAR = CAMLAR or cam3(); s = np.full(len(P), 9.); no = np.zeros(len(P), int); z = np.abs(P[:, 2])
    for i, (k, (t, C, _)) in enumerate(CAMLAR.items()):
        Q = np.column_stack([P[:, 0], P[:, 1], z if k not in ('on', 'arka') else P[:, 2]]); d = t.query(Q)[0]; ic = (Cokgen(P[:, 0], P[:, 2], C) > 0) & (n[:, 1] > .3) if k == 'on' else (Cokgen(P[:, 2], P[:, 1], C) > 0) & (n[:, 0] < -.25) if k == 'arka' else (Cokgen(P[:, 0], P[:, 1], C) > 0) & (np.abs(n[:, 2]) > .5); d = np.where(ic, -d, d); u = d < s; s[u] = d[u]; no[u] = i
    return s, no


Y0 = .925                                    # kesitlerin kutup merkezi (z = 0, y = Y0)


def yuzeyde(x, f):
    """x kesitinde, merkezden f açısıyla çıkan ışının gövdeyi deldiği yer"""
    lo, hi = np.zeros_like(x), np.full_like(x, 1.2); c, s = np.cos(f), np.sin(f)
    for _ in range(26):
        m = (lo + hi) / 2; z, y = m * c, Y0 + m * s; ic = (y < G.ust(x, z)) & (z < G.yan(x, y)); lo = np.where(ic, m, lo); hi = np.where(ic, hi, m)
    return lo


def derin(P, s, no, ad):
    """kaplamanın gövdeden içeri derinliği: camda sıfıra yuvarlanır"""
    D = np.select([no == ad.index('on'), no == ad.index('yan3'), no == ad.index('arka')], [.034, .026, .045], .042); D = np.where(P[:, 1] > 1.33, .030, D); D = D + (.018 * ys(np.abs(P[:, 0] + .455), .11, .05) * ys(P[:, 1], 1.36, 1.28)); e = kis(s / .024, 0, 1); return .004 + (D - .004) * np.sqrt(1 - (1 - e) ** 2)


KES = .036                                   # cam çevresindeki yuvarlak şeridin eni; ızgara buradan sonra başlar


def kaplama():
    xs = np.concatenate([np.arange(-1.98, -1.2, .02), np.arange(-1.2, .9, .0145)]); fs = np.linspace(0, PI / 2, 100); X, F = np.meshgrid(xs, fs, indexing='ij'); r = cv2.GaussianBlur(yuzeyde(X, F).astype(np.float32), (0, 0), .8).astype(float); P = np.stack([X, Y0 + r * np.sin(F), r * np.cos(F)], -1); a = np.gradient(P, axis=0); b = np.gradient(P, axis=1); n = birim(np.cross(b, a)); n *= np.sign((n * (P - IC)).sum(-1, keepdims=True)); m = X.shape; p, q = P.reshape(-1, 3), n.reshape(-1, 3); s, no = cam_uzak(p, q); ad = list(CAMLAR); V = p - q * derin(p, np.maximum(s, 0), no, ad)[:, None]; ort = np.arange(len(V)) % m[1] == m[1] - 1; V[ort, 2] = 0; s = s - KES
    # cam çevresinden kes: işaret değiştiren her kenarda çizginin geçtiği nokta yeni köşe olur
    V = list(V); W = np.array(V); kose = {}; F = []; iyi = s > 0

    def gecis(a, b):
        k = (a, b) if a < b else (b, a)
        if k not in kose:
            f = s[a] / (s[a] - s[b]); kose[k] = len(V); V.append(W[a] + (W[b] - W[a]) * f)
        return kose[k]
    no_ = np.arange(len(p)).reshape(m)
    for i in range(m[0] - 1):
        for j in range(m[1] - 1):
            c4 = (no_[i, j], no_[i + 1, j], no_[i + 1, j + 1], no_[i, j + 1]); u = [iyi[a] for a in c4]
            if all(u):
                F.append(c4)
            elif any(u):
                f = []
                for a, b in zip(c4, c4[1:] + c4[:1]):
                    f += [a] if iyi[a] else []; f += [gecis(a, b)] if iyi[a] != iyi[b] else []
                F += [f] if len(f) > 2 else []
    V = np.array(V); F = [f for f in F if V[list(f)][:, 0].max() > -1.93]; kul = np.unique(np.concatenate([np.asarray(f) for f in F])); ye = np.full(len(V), -1); ye[kul] = np.arange(len(kul)); return isle(Ag(V[kul], [ye[list(f)] for f in F]), seyrelt=.16)


def serit_kur():
    """camların çevresindeki yuvarlak şerit: camdan başlayıp kaplamanın tam derinliğine iner. İki cam arasındaki direkte iki şerit orta çizgide buluşur"""
    cam3_ = CAMLAR or cam3(); ad = list(cam3_); T = np.array([0, .0022, .006, .011, .017, .024, .032, KES + .006])
    for k, (_, _, V) in cam3_.items():
        E_ = egri(V[:-1], kapali=True, tip='dogru', ara=.03 if k in ('on', 'arka') else .024); n = len(E_)

        def yon_(P):                                          # yüzeyin dış yönü
            e = .004; f = np.arctan2(P[:, 1] - Y0, np.abs(P[:, 2])); g = lambda x, f: (lambda r: np.column_stack([x, Y0 + r * np.sin(f), r * np.cos(f)]))(yuzeyde(x, f)); x = P[:, 0]; a = g(x + e, f) - g(x - e, f); b = g(x, f + e) - g(x, f - e); q = birim(np.cross(b, a)); q *= np.sign((q * (np.column_stack([P[:, :2], np.abs(P[:, 2])]) - IC)).sum(1))[:, None]; q[:, 2] *= np.where(P[:, 2] < 0, -1, 1); return q
        nr = yon_(E_); tg = birim(np.roll(E_, -1, 0) - np.roll(E_, 1, 0)); dis = np.cross(tg, nr); dis *= np.sign((dis * (E_ - E_.mean(0))).sum(1).sum()); P = E_.copy(); L = []; yol = np.zeros(n); dur = np.zeros(n, bool); once = 0.; i_ = ad.index(k)
        for t in T:
            for h in np.diff(np.linspace(once, t, max(2, int((t - once) / .003) + 2))):
                Q = P + dis * h; f = np.arctan2(Q[:, 1] - Y0, np.abs(Q[:, 2])); r = yuzeyde(Q[:, 0], f); Q = np.column_stack([Q[:, 0], Y0 + r * np.sin(f), r * np.cos(f) * np.where(Q[:, 2] < 0, -1, 1)]); q = yon_(Q); s, no = cam_uzak(Q, q); dur |= (no != i_) & (s < yol + h); P = np.where(dur[:, None], P, Q); yol = np.where(dur, yol, yol + h); nr = yon_(P); dis = birim(dis - nr * (dis * nr).sum(1)[:, None])
            once = t; L.append(P - nr * derin(P, yol, np.full(n, i_), ad)[:, None])
        L = np.array(L); alt = (np.cross(tg, yon_(E_)) * np.sign((np.cross(tg, yon_(E_)) * (E_ - E_.mean(0))).sum())); gizli = alt[:, 1] < -.62 if k in ('yan1', 'yan2', 'yan3') else alt[:, 0] > .62 if k == 'on' else np.zeros(n, bool); a = izg(L, kapali_u=True); F, U = [], []
        for no_, (f, u) in enumerate(zip(a.F, a.U)):
            if not (gizli[no_ % n] and gizli[(no_ + 1) % n]):
                F.append(f); U.append(u)
        a = Ag(a.V, F, U); (K.ek if k in ('on', 'arka') else K.cift)('tavan', a, yon=IC, kat=.62, aci=70)


K.kap = lambda: (K.cift('tavan', kaplama(), yon=IC, kat=.62, aci=70), serit_kur())


# ---- torpido
KS = np.array([[.915, 1.056], [.87, 1.050], [.80, 1.034], [.72, 1.016], [.64, 1.003], [.585, .996], [.546, .986], [.523, .969], [.514, .946], [.520, .923], [.534, .909], [.545, .896], [.547, .862], [.543, .822], [.531, .803], [.513, .792], [.501, .768], [.497, .705], [.505, .625], [.532, .553], [.578, .492], [.655, .442], [.77, .41]])
KD = -.36                                    # göstergenin ortası (z)


def kesit(z):
    a = abs(z); q = ys(a, .46, .80); oy = 1 - ys(abs(z - KD), .150, .176); or_ = 1 - ys(a, .10, .17); k = np.arange(len(KS)); x, y = KS.T.copy(); x += .05 * q * (k > 4) + .012 * q * (k <= 4); y -= .010 * q * (k > 1)
    x += oy * np.interp(k, [5, 6, 7, 13, 14, 15, 16], [0, .06, .095, .095, .05, .012, 0]); y -= oy * np.interp(k, [4, 6, 8, 9], [0, .006, .02, 0]) * 1.; x += or_ * np.interp(k, [6, 7, 8, 14, 15, 17, 18], [0, .018, .03, .03, .024, .012, 0])
    y = np.minimum(y, np.interp(x, [.5, .6, .7, .8, .92], [2, 2, 2, 2, 2])); return np.column_stack([x, y])


def torpido():
    zs = np.unique(np.round(np.concatenate([np.arange(-.78, .7801, .03), KD + np.array([-.185, -.176, -.168, -.16, -.152, -.144, .144, .152, .16, .168, .176, .185]), [-.17, -.15, -.13, -.11, .11, .13, .15, .17]]), 4)); L = []
    for z in zs:
        e = egri(kesit(z), 64, tip='pchip'); w = np.minimum(.772, np.maximum(.3, G.yan(e[:, 0], np.maximum(.4, e[:, 1])) - .016)); L.append(np.column_stack([e, kis(z, -w, w)]))
    return izg(np.array(L))


def siper():
    """gösterge siperi: içi, yuvarlak dudağı ve dışı tek yüzey"""
    R = [(.600, .160, .110, 0), (.555, .163, .113, .3), (.507, .1665, .1165, .8), (.488, .169, .119, 1), (.480, .1715, .1215, 1), (.4765, .175, .125, 1), (.478, .179, .129, 1), (.484, .1825, .1325, 1), (.497, .185, .135, .95), (.53, .188, .1365, .8), (.575, .191, .134, .55), (.63, .196, .127, .25), (.69, .204, .114, 0)]; t = np.linspace(-.16, PI + .16, 46); L = []
    for x, a, b, e in R:
        c, s = np.cos(t), np.sin(t); f = lambda q, k: np.sign(q) * np.abs(q) ** k; z = KD + a * f(c, .88) * (1 + .02 * (s < 0)); y = .874 + (b + .004) * f(s, .86); h = kis(s, 0, 1); L.append(np.column_stack([x + e * .040 * (1 - h) ** 1.3, y, z]))
    return izg(np.array(L))


def yastik(P, H, kenar=.006, kubbe=.004, n=72, x=0):
    """yıldız biçimli çokgenden yastık: yuvarlak kenar, hafif bombe; ön yüzü -x'e"""
    P = egri(P, n, kapali=True); m = P.mean(0); D = P - m; R = np.linalg.norm(D, axis=1).mean(); e = [(1, 0)] + [(1 - (1 - math.cos(a)) * kenar / R, math.sin(a)) for a in np.linspace(.35, PI / 2, 5)]; k0 = e[-1][0]; L = [(k, -(H - kenar) * (i > 0) - kenar * h if i else 0) for i, (k, h) in enumerate(e)] + [(k0 * q, -H - kubbe * (1 - q * q)) for q in (.86, .66, .42, .18)]; S = np.array([np.column_stack([np.full(n, x + h), m[1] + D[:, 1] * k, m[0] + D[:, 0] * k]) for k, h in L]); a = izg(S, kapali_u=True); i = len(a.V); a.V = np.concatenate([a.V, [[x - H - kubbe, m[1], m[0]]]]); b = (len(L) - 1) * n; u1 = a.U[-1]; a.F += [(b + j, b + (j + 1) % n, i) for j in range(n)]; a.U = None; return a


def menfez(r=.046):
    """yuvarlak yan menfez, ortası başlangıçta, -x'e bakar"""
    L = [('krom', cevir([(r + .0015, .010), (r + .006, .004), (r + .0068, -.004), (r + .0045, -.0095), (r + .0005, -.0105), (r - .002, -.007), (r - .0025, .002)], 48)), ('koyu', cevir([(r - .002, -.004), (r - .0045, -.0065), (r - .0075, -.0045), (r - .0085, .012), (r - .010, .040), (.001, .042)], 44)), ('koyu', cevir([(.0085, .010), (.0092, -.003), (.0075, -.0065), (.003, -.0075), (.0005, -.0075)], 24))]
    for i in range(-3, 4):
        h = i * .0112; w = math.sqrt(max(1e-5, (r - .009) ** 2 - h * h)) * 2; b = kutu(.020, .0022, w, .0009, 1).don('z', .32).git(.010, h, 0); L.append(('koyu', b))
    L += [('koyu', kutu(.012, 2 * (r - .010), .0026, .0008, 1).git(.017, 0, q)) for q in (-.019, .019)]; return L


def dikdortgen_menfez(w, h):
    """tabletin iki yanındaki dik menfez"""
    L = [('koyu', prizma(yuvarlakP(w + .004, h + .004, .011), .010, .0012, 2, delik=yuvarlakP(w - .004, h - .004, .008)).git(-.004)), ('koyu', prizma(yuvarlakP(w - .002, h - .002, .009), .002, 0).git(.030))]; n = 9
    for i in range(n):
        y = (i - (n - 1) / 2) * (h - .016) / (n - 1); L.append(('koyu', kutu(.021, .0021, w - .005, .0009, 1).don('z', .36).git(.012, y, 0)))
    L += [('koyu', kutu(.012, h - .008, .0024, .0008, 1).git(.020, 0, 0)), ('saten', kutu(.007, .010, .016, .0022, 2).git(-.0015, 0, 0))]; return L


def torpido_kur():
    K.ek('torpido', torpido(), yon=GOZ, kat=1.05); K.ek('siper', siper(), yon=GOZ * [1, 0, 1] + [0, .93, 0], kat=1.35, aci=60)
    # gösterge: çerçeve, halkalar, alt dudak
    egik = lambda a: a.don('z', -.3).git(.574, .884, KD); K.ek('kume', egik(prizma(yuvarlakP(.352, .176, .02), .02, .002, 2, delik=yuvarlakP(.312, .128, .012)).git(-.004)), kat=1.3); K.ek('kume', egik(prizma(yuvarlakP(.33, .15, .01), .002, 0).git(.0035)))
    for z in (-1, 1):
        K.ek('krom', egik(cevir([(.0535, .002), (.0545, -.004), (.0535, -.0075), (.0515, -.0082), (.0498, -.0065), (.0492, .001)], 64).git(0, -.005, z * .1004)), kat=1.2)
    P = np.array([[.600, .815], [.575, .812], [.548, .806], [.528, .800], [.517, .792], [.514, .781], [.520, .768], [.545, .757]]); K.ek('siper', izg(np.array([np.column_stack([P, np.full(len(P), KD + q * .178)]) for q in np.linspace(-1, 1, 14)])), yon=GOZ)
    # orta tablet
    T = lambda a: a.don('z', -.15).git(.476, .872, 0); tb = []; tb.append(('saten', prizma(yuvarlakP(.304, .212, .034, 8), .020, .0045, 4).git(.004))); tb.append(('tablet', prizma(yuvarlakP(.293, .201, .029, 8), .014, .0032, 3).git(-.004)))
    for s in (-1, 1):
        tb += [(a, q.git(-.0045, .010, s * .1215)) for a, q in dikdortgen_menfez(.036, .150)]
    tb.append(('ekran', prizma(yuvarlakP(.184, .112, .006), .003, .0008, 1).git(-.0052, .036, 0)))
    for i in range(6):
        tb.append(('tus', kutu(.007, .0165, .0275, .0024, 2).git(-.0045, -.042, (i - 2.5) * .0308)))
    for i in (-1, 1):
        tb.append(('tus', kutu(.006, .012, .044, .002, 2).git(-.0045, -.071, i * .036)))
    tb.append(('koyu', prizma(yuvarlakP(.262, .170, .03, 6), .075, .006, 2).git(.022, -.004)))
    for a, q in tb:
        K.ek(a, T(q), kat=1.5 if a in ('tablet', 'tus', 'ekran') else 1.1)
    # klima
    C = lambda a: a.don('z', -.27).git(.491, .712, 0); K.ek('saten', C(prizma(superP(.127, .049, 3.4, 48), .030, .004, 3).git(.004)), kat=1.1); K.ek('klima', C(prizma(superP(.121, .0435, 3.4, 48), .022, .003, 3).git(-.003)), kat=1.6)
    for i, z in enumerate((-.078, 0, .078)):
        dis = lambda a: 1 + .013 * math.cos(36 * a); K.ek('halka', C(cevir([(.0262, .004), (.0268, -.0035), (.0256, -.0062), (.0238, -.0066), (.0232, -.003)], 48).git(-.003, 0, z)), kat=1.2); K.ek('topuz', C(cevir([(.0215, .002), (.0212, -.010), (.0203, -.022)], 72, dis=dis).git(-.003, 0, z)), kat=1.6); K.ek('topuz_ust', C(cevir([(.0203, -.022), (.0192, -.0245), (.0172, -.0252), (.0148, -.0236), (.0006, -.0236)], 48).git(-.003, 0, z).don('x', (.6, -.5, .9)[i], (0, 0, z))), kat=1.8)
    # orta sütun, altında açık göz
    P = np.array([[.560, .800], [.520, .775], [.500, .735], [.490, .690], [.480, .660], [.468, .640], [.455, .612], [.440, .575], [.415, .542], [.375, .522], [.330, .512]]); e = egri(P, 26); L = []
    for t in np.linspace(-1, 1, 19):
        w = .150; r = max(0., abs(t) - .80) / .20; L.append(np.column_stack([e[:, 0] + .040 * r ** 2.2, e[:, 1] - .004 * r ** 2, np.full(len(e), np.sign(t) * min(abs(t), 1) * w)]))
    L = [L[0] + [.16, -.01, 0]] + L + [L[-1] + [.16, -.01, 0]]; K.ek('orta', izg(np.array(L)), yon=GOZ + [0, 0, .36], aci=50); gz = prizma(yuvarlakP(.205, .062, .014), .055, .003, 2, delik=yuvarlakP(.194, .051, .009)); K.ek('koyu', gz.don('z', -.42).git(.445, .612, 0)); K.ek('goz', prizma(yuvarlakP(.2, .058, .012), .002, 0).don('z', -.42).git(.500, .590, 0)); pr = cevir([(.0125, .002), (.0135, -.003), (.0115, -.005), (.0102, -.002), (.0098, .012), (.0005, .013)], 28)
    for z in (-.055, .0):
        K.ek('koyu', pr.kopya().don('z', -.42).git(.485, .603, z)); K.ek('krom', cevir([(.0095, .004), (.0085, .003), (.0082, .012)], 20).don('z', -.42).git(.485, .603, z))
    # yan menfezler
    for s in (-1, 1):
        z = s * .628; k = egri(kesit(z), 200, tip='pchip'); j = np.argmin(np.abs(k[:, 1] - .862) + 9 * (k[:, 0] > .7)); x = k[j, 0]
        for a, q in menfez():
            K.ek(a, q.don('y', s * .16).don('z', -.10).git(x - .010, .862, z), kat=1.25)
    # yolcu tarafı: parlak şerit, altında krom çizgi, torpido gözü kolu
    Z = np.linspace(.158, .572, 30); L = []; L2 = []
    for z in Z:
        t = (z - .158) / .414; k = egri(kesit(z), 200, tip='pchip'); y0 = .862 - .002 * t; h = .0300 * (1 - .28 * t ** 2); x = np.interp(y0, k[60:140, 1][::-1], k[60:140, 0][::-1]) if False else k[np.argmin(np.abs(k[:, 1] - y0) + 9 * (k[:, 0] > .7)), 0]; a = np.linspace(-1, 1, 13); L.append(np.column_stack([x - .013 * (1 - np.abs(a) ** 3.2) + .006 * (np.abs(a) ** 6), y0 + h * a, np.full(13, z)])); L2.append([x - .006, y0 - h - .0035, z])
    K.ek('serit', izg(np.array(L)), yon=GOZ, kat=1.1); K.ek('krom', boru(egri(np.array(L2), 40), .0022, 8)); K.ek('koyu', kutu(.016, .020, .105, .006, 3).git(.499, .745, .385))
    # sürücü solunda far ayarı ve düğmeler
    for i in range(3):
        K.ek('tus', kutu(.010, .024, .030, .003, 2).don('y', -.12).git(.523, .795 - 0 * i, -.655 + i * .036), kat=1.3)


# ---- direksiyon: simit, göbek, kollar; kendi ekseninde (x: mil, sürücü -x tarafında)
def direksiyon():
    D = lambda ad, a, **k: K.ek(ad, yer('dir', a), grup='dir', **k); n, m = 112, 22; R = .1835; V = []
    for t in np.linspace(0, 2 * PI, n, endpoint=False):
        q = min(abs((t - 2.42 + PI) % (2 * PI) - PI), abs((t - .72 + PI) % (2 * PI) - PI)); b = math.exp(-(q / .16) ** 2); f = np.linspace(0, 2 * PI, m, endpoint=False) + PI; ra = .0148 + .0042 * b * np.maximum(0, -np.cos(f)) + .0006 * np.cos(f); ax = .0168 + .0010 * b; r = R + ra * np.cos(f); V.append(np.column_stack([-ax * np.sin(f), r * np.sin(t), r * np.cos(t)]))
    a = izg(np.array(V), kapali_u=True, kapali_v=True); D('simit', a, kat=1.15, aci=80)
    P = [(-.080, .046), (-.045, .053), (0, .056), (.045, .053), (.080, .046), (.0885, .022), (.081, -.018), (.060, -.052), (.030, -.070), (0, -.075), (-.030, -.070), (-.060, -.052), (-.081, -.018), (-.0885, .022)]; D('gobek', yastik(P, .034, .011, .010, x=.012), kat=1.25, aci=60); D('koyu', yastik([(a * 1.03, b * 1.03) for a, b in P], .022, .003, 0, x=.034))
    am = [(0, .0262), (.0188, 0), (0, -.0262), (-.0188, 0)]; ic = [(0, .0128), (.0092, 0), (0, -.0128), (-.0092, 0)]; D('krom', prizma(am, .005, .0014, 2, delik=ic).git(-.0365), kat=1.4)
    for s in (1, -1):
        f = lambda P: [(s * a, b) for a, b in P]; D('koyu', prizma(f([(.060, .034), (.110, .026), (.176, .024), (.178, -.030), (.120, -.036), (.062, -.044)]), .020, .005, 3).git(.004)); D('siyah', prizma(f([(.082, .021), (.120, .0185), (.158, .0185), (.158, -.0205), (.120, -.0245), (.080, -.0275)]), .008, .0030, 3).git(-.0035), kat=1.3)
        D('saten', prizma(f([(.0800, -.0290), (.120, -.0262), (.168, -.0222), (.168, -.0275), (.120, -.0318), (.0785, -.0345)]), .008, .0018, 2).git(-.0040))
        D('koyu', prizma(f([(.012, -.050), (.050, -.054), (.074, -.118), (.080, -.168), (.052, -.176), (.030, -.130)]), .018, .005, 3).git(.004)); D('saten', prizma(f([(.040, -.064), (.0525, -.0640), (.0715, -.118), (.0755, -.160), (.0640, -.164), (.0560, -.122)]), .008, .0022, 2).git(-.0025), kat=1.1)
        for i in range(2):
            for j in range(2):
                D('tus', kutu(.007, .0135, .0235, .0024, 2).git(-.0048, .0072 - j * .0180, s * (.1025 + i * .0290)), kat=1.7)
    # kolon ve kumanda kolları (dönmez)
    S = lambda ad, a, **k: K.ek(ad, yer('dir', a), **k); L = []
    for x, h, w, y in ((.040, .047, .050, -.004), (.050, .052, .056, -.005), (.10, .057, .062, -.008), (.165, .066, .072, -.014), (.24, .080, .088, -.020)):
        t = np.linspace(0, 2 * PI, 36, endpoint=False); f = lambda q: np.sign(q) * np.abs(q) ** .72; L.append(np.column_stack([np.full(36, x), y + h * f(np.sin(t)), w * f(np.cos(t))]))
    S('kolon', izg(np.array(L), kapali_u=True), aci=50); S('koyu', prizma(superP(.05, .047, 2.6, 36), .003, 0).git(.040, -.004)); ek = cevir([(.013, .004), (.0145, -.001), (.0135, -.004), (.009, -.004), (.0085, .010), (.0005, .010)], 26, 'x'); S('koyu', ek.don('y', -PI / 2 + .3).git(.13, -.012, .066))
    for s, g in ((-1, 'kol'), (1, 'sabit')):
        J = lambda ad, a, **k: K.ek(ad, yer('dir', a), grup=g, **k); y = lambda t: (.078 - .012 * t, .020 + .012 * t, s * (.058 + .142 * t)); yol = np.array([y(t) for t in np.linspace(0, 1, 14)]); r = lambda t: np.interp(t, [0, .10, .62, .66, .70, .93, 1], [.0082, .0068, .0074, .0100, .0102, .0100, .0050]); J('kol', boru(yol, r, 18), kat=1.3); uc = np.array(y(1)); J('kol', isle(cevir([(.0052, -.001), (.0036, .0022), (.0008, .0032)], 14), 0).don('y', -s * PI / 2).git(*uc), kat=1.3)


# ---- orta tünel, vites, el freni, pedallar
def tunel_kur():
    e = np.array([[.47, .515], [.40, .508], [.30, .497], [.20, .490], [.05, .482], [-.10, .474], [-.30, .468], [-.55, .462], [-.78, .455]]); e = egri(e, 26); L = []; KE = [(-.158, .27), (-.150, .36), (-.140, -.055), (-.132, -.022), (-.120, -.006), (-.106, .0), (-.092, .001), (-.05, 0), (0, 0), (.05, 0), (.092, .001), (.106, 0), (.120, -.006), (.132, -.022), (.140, -.055), (.150, .36), (.158, .27)]
    for x, y in e:
        L.append([(x, q if q > .2 else y + q, z) for z, q in KE])
    K.ek('tunel', izg(np.array(L)), yon=(0, 2, 0), aci=50)
    # vites plakası ve körüğü
    p = superP(.074, .098, 3, 48); d = superP(.060, .083, 2.8, 48); K.ek('saten', isle(prizma(p, .006, .002, 2, delik=d).don('z', -PI / 2), 0).git(.262, .5005, 0), kat=1.1); L = []
    for i, t in enumerate(np.linspace(0, 1, 17)):
        a = np.linspace(0, 2 * PI, 40, endpoint=False); k = 1 - t; b = .5 + .5 * math.cos(i * PI); w = .0145 + .0465 * k ** 1.15 + .0040 * b * k ** .5; u = .0145 + .0690 * k ** 1.2 + .0045 * b * k ** .5; f = 1 + .05 * k * np.cos(4 * a + i * .3) * b; L.append(np.column_stack([u * np.cos(a) * f, np.full(40, .012 + .092 * t - .010 * k * k), w * np.sin(a) * f]))
    V = lambda ad, a, **k: K.ek(ad, yer('vit', a), grup='vit', **k); V('koruk', izg(np.array(L), kapali_u=True), aci=80); V('krom', cevir([(.0145, .100), (.0165, .103), (.0165, .110), (.0140, .114)], 28, 'y'), kat=1.2); V('topuzv', cevir([(.0120, .110), (.0140, .118), (.0185, .130), (.0222, .145), (.0240, .160), (.0236, .174), (.0212, .185), (.0180, .1905), (.0150, .1925)], 40, 'y').olcekle(x=1.06), kat=1.4, aci=60); V('vites_ust', cevir([(.0156, .1924), (.0148, .1934), (.0008, .1938)], 36, 'y').olcekle(x=1.06), kat=2.2)
    # el freni
    E = lambda ad, a, **k: K.ek(ad, yer('elf', a), grup='elf', **k); yol = np.array([[-.01, .004, 0], [.04, .010, 0], [.08, .0135, 0], [.11, .0145, 0], [.15, .0155, 0], [.19, .0150, 0], [.225, .0135, 0]]); r = lambda t: np.interp(t, [0, .3, .42, .48, .6, .85, .97, 1], [.0165, .0135, .0135, .0165, .0178, .0172, .0150, .0120]); E('elf', boru(egri(yol, 34), r, 22), aci=70, kat=1.1); E('krom', cevir([(.0092, -.004), (.0092, .010), (.0075, .0135), (.0004, .0142)], 20).git(.225, .0135, 0), kat=1.2); K.ek('koyu', kutu(.14, .022, .062, .009, 3).git(-.105, .482, .02))
    for x, z in ((.045, .066), (-.33, 0)):
        K.ek('koyu', cevir([(.040, .000), (.0415, .004), (.040, .0065), (.0375, .0065), (.0362, .002), (.0345, -.030), (.0335, -.046), (.0005, -.047)], 40, 'y').git(x, .478 if x > 0 else .468, z), kat=.9)
    # pedallar
    for z, w, h, x, y in ((-.455, .058, .062, .628, .365), (-.350, .068, .062, .625, .365), (-.225, .046, .115, .648, .345)):
        K.ek('pedal', kutu(.012, h, w, .005, 2).don('z', .42).git(x, y, z)); K.ek('koyu', boru(np.array([[x + .012, y + .01, z], [x + .055, y + .08, z], [x + .075, y + .17, z], [x + .07, y + .27, z]]), .0085, 8))


# ---- kapılar
PEN = np.array([[.72, .940], [.42, .957], [0, .972], [-.27, .993], [-.53, 1.014], [-.8, 1.034], [-1, 1.06], [-1.3, 1.13]])


def pen(x):
    return np.interp(-np.asarray(x, float), -PEN[:, 0], PEN[:, 1])


def kapi_z(x, y):
    """kapı kaplamasının iç yüzü (yarım genişlik): kapi() ile aynı kesit"""
    k = _kapi(np.array([x]))[0]; j = np.argsort(k[:, 1]); return float(np.interp(y, k[j, 1], k[j, 2]))


def _kapi(xs, arka=False):
    L = []
    for x in xs:
        p = float(pen(x)); A = float(ys(x, .47, .36) * ys(x, -.40, -.30)) if not arka else float(ys(x, -.60, -.68) * ys(x, -1.04, -.95)); C = float(ys(x, .62, .54) * ys(x, -.34, -.24)) if not arka else 0.
        Q = [(.004, p + .004), (.020, p + .013), (.042, p + .012), (.058, p + .000), (.0655, p - .022), (.064, p - .055), (.060, p - .090), (.056, p - .118), (.054, .835), (.054, .800)]; t = .054; Q += [(t + .004 * A, .782), (t + .036 * A, .7745), (t + .058 * A, .770), (t + .0675 * A, .760), (t + .069 * A, .745), (t + .064 * A, .728), (t + .048 * A, .712), (t + .022 * A, .700), (t, .682), (.052, .63), (.051, .56), (.051, .495), (.051 + .006 * C, .472), (.051 + .024 * C, .468), (.051 + .034 * C, .455), (.051 + .036 * C, .42), (.051 + .034 * C, .36), (.049 + .020 * C, .315), (.040, .285), (.020, .265)]
        Q = np.array(Q); y = Q[:, 1]; z = G.yan(x, np.maximum(.42, y)) - Q[:, 0]; L.append(np.column_stack([np.full(len(y), x), y, z]))
    return np.array(L)


def kapi_kur():
    on = _kapi(np.unique(np.concatenate([np.arange(-.40, .70, .055), [.47, .44, .41, .38, .35, -.29, -.31, -.33, -.35, -.37]]))); ar = _kapi(np.unique(np.concatenate([np.arange(-1.22, -.54, .05), [-.60, -.63, -.66, -.95, -.98, -1.01]])), True)
    for a in (on, ar):
        L = [np.column_stack([np.full(56, q[0, 0]), egri(q[:, 1:], 56, tip='pchip')]) for q in a]; uc = lambda q, dx: np.column_stack([q[:, 0] + dx, q[:, 1], np.maximum(q[:, 2], G.yan(q[:, 0], np.maximum(.42, q[:, 1])) - .008)]); ara = lambda q, dx: np.column_stack([q[:, 0] + dx, q[:, 1], q[:, 2] + .004]); L = np.array([uc(L[0], -.012), ara(L[0], -.007)] + L + [ara(L[-1], .007), uc(L[-1], .012)]); K.cift('kapi', izg(L), yon=IC, kat=.95, aci=50)
    # direk altı kaplaması
    y = np.array([1.02, .98, .90, .80, .65, .5, .36, .27]); K.cift('direk', izg(np.array([[(x, q, float(G.yan(x, max(.42, q))) - .058 + .02 * abs((x + .47) / .08) ** 3) for q in y] for x in np.linspace(-.555, -.385, 9)])), yon=IC, kat=.8)
    for s in (1, -1):
        def ko(ad, a, **k):
            K.ek(ad, a if s > 0 else a.olcekle(z=-1), **k)
        zz = lambda x, y: kapi_z(x, y)
        # kapı kolu: yuvası ve krom dili
        z = zz(.31, .868); P = superP(.066, .024, 2.8, 40); y = prizma(P, .010, .0015, 2, delik=superP(.060, .0185, 2.6, 40)); ko('koyu', y.don('y', PI / 2).git(.31, .868, z + .003)); ko('goz', prizma(superP(.062, .020, 2.6, 40), .001, 0).don('y', PI / 2).git(.31, .868, z + .006)); t = yastik([(a * .052, b * .0128) for a, b in superP(1, 1, 2.8, 28)], .008, .003, .0015, n=48).don('y', PI / 2); ko('krom', t.don('y', .10).git(.316, .868, z - .002), kat=1.4)
        # çekme kulpu
        yol = np.array([[.40, .800, zz(.40, .800) - .004], [.385, .805, zz(.385, .8) - .034], [.30, .806, zz(.3, .8) - .046], [.16, .803, zz(.16, .8) - .047], [.05, .797, zz(.05, .797) - .043], [.02, .790, zz(.02, .79) - .030], [.0, .778, zz(0, .78) - .012]]); ko('koyu', boru(egri(yol, 30), 1, 14, kes=superP(.0095, .0135, 2.6, 14)), aci=60)
        # hoparlör, tiz hoparlör
        z = zz(.475, .40); ko('hoparlor', cevir([(.081, .004), (.0835, .0), (.0815, -.0045), (.0775, -.0045), (.0755, -.0025), (.05, -.0055), (.0005, -.0065)], 56).don('y', PI / 2).git(.475, .405, zz(.475, .405) - .001), kat=1.1)
        ko('hoparlor', cevir([(.0225, .003), (.0235, -.001), (.0215, -.003), (.0205, -.0015), (.0005, -.0035)], 32).don('y', PI / 2 + .35).git(.632, .985, float(G.yan(.632, .985)) - .040))
        # cam düğmeleri
        if s < 0:
            zu = lambda x: float(G.yan(x, .77)) - .054 - .040; ko('siyah', kutu(.150, .006, .052, .002, 2).don('z', -.03).git(.195, .776, zu(.195)), kat=1.2)
            for i, (x, dz) in enumerate(((.235, -.012), (.235, .012), (.195, -.012), (.195, .012))):
                ko('tus', kutu(.027, .010, .0185, .003, 2).don('z', .10).git(x, .782, zu(x) + dz), kat=1.6)
            ko('tus', cevir([(.0125, 0), (.012, .008), (.0095, .0105), (.0005, .0108)], 26, 'y').git(.150, .778, zu(.150)), kat=1.6)
        else:
            zu = float(G.yan(.21, .77)) - .054 - .040; ko('siyah', kutu(.060, .006, .044, .002, 2).git(.21, .776, zu)); ko('tus', kutu(.027, .010, .0185, .003, 2).don('z', .10).git(.21, .782, zu), kat=1.6)
        zu = lambda x: float(G.yan(x, .77)) - .054 - .038; ko('siyah', kutu(.055, .006, .040, .002, 2).git(-.75, .776, zu(-.75))); ko('tus', kutu(.027, .010, .0185, .003, 2).don('z', .10).git(-.75, .782, zu(-.75)))


# ---- koltuklar
def halka_kesit(P, n=40):
    return egri(np.asarray(P, float), n, kapali=True)


def koltuk(z0):
    L = []
    for t in np.concatenate([np.linspace(0, .84, 16), [.89, .93, .96, .98, .993, 1]]):                          # arkalık: alttan üste; yan destekler öne çıkar
        h = .455 + .635 * t; eg = -.415 - .150 * t - .03 * math.sin(PI * t); w = np.interp(t, [0, .15, .45, .6], [.215, .232, .240, .238]) * (1 - (max(0, t - .60) / .405) ** 2.9) ** .42; k = np.interp(t, [0, .06, .9, .97, 1], [.55, 1, 1, .72, .30]); on = np.interp(t, [0, .2, .55, .8, 1], [.050, .062, .066, .046, .020]) * k; ka = np.interp(t, [0, .2, .7, 1], [.100, .105, .090, .055]) * k; bel = .016 * math.exp(-((t - .28) / .16) ** 2); d = ys(t, .97, 1.) * .04
        P = [(0, -.004 + bel), (.45, .002 + bel), (.62, .010), (.74, on * .72), (.86, on), (.97, on * .62), (1.0, -.02), (.985, -.062), (.90, -ka), (.5, -ka - .006), (0, -ka - .008)]; P = [(a * w, b) for a, b in P]; P = P + [(-a, b) for a, b in P[-2:0:-1]]; r = halka_kesit(P, 44); L.append(np.column_stack([eg + r[:, 1] * .97, np.full(44, h) + r[:, 1] * .22, z0 + r[:, 0]]))
    sirt = izg(np.array(L), kapali_u=True); L = []
    for t in np.concatenate([np.linspace(0, .84, 13), [.89, .93, .96, .985, 1]]):                          # oturak: arkadan öne
        x = -.455 + .515 * t; y = .470 + .055 * t + .012 * math.sin(PI * t) - .07 * ys(t, .90, 1) * 1.; w = np.interp(t, [0, .2, .7, .95, 1], [.215, .235, .240, .225, .200]); k = np.interp(t, [0, .05, .88, .97, 1], [.6, 1, 1, .62, .25]); on = .034 * k * np.interp(t, [0, .5, .85, 1], [1, 1, .7, .2]); ka = .135 * k
        P = [(0, 0), (.45, .002), (.62, .006), (.74, on * .74), (.87, on), (.98, on * .55), (1., -.03), (.99, -.075), (.93, -ka), (.5, -ka), (0, -ka)]; P = [(a * w, b) for a, b in P]; P = P + [(-a, b) for a, b in P[-2:0:-1]]; r = halka_kesit(P, 44); L.append(np.column_stack([np.full(44, x), y + r[:, 1], z0 + r[:, 0]]))
    K.ek('koltuk', sirt, kat=.72, aci=70, yon='dis'); K.ek('koltuk', izg(np.array(L), kapali_u=True), kat=.72, aci=70, yon='dis'); baslik(-.612, 1.200, z0, .250); K.ek('koyu', kutu(.46, .10, .44, .02, 2).git(-.20, .34, z0), kat=.5); K.ek('koyu', kutu(.13, .045, .05, .012, 2).git(-.40, .455, z0 + math.copysign(.250, z0)), kat=.6)


def superkure(a, b, c, k=3.4, n=30, m=16):
    """köşeleri yumuşak yastık (üstel elipsoit)"""
    f = lambda q: np.sign(q) * np.abs(q) ** (2 / k); u = np.linspace(-PI / 2, PI / 2, m); L = [np.column_stack([a / 2 * f(np.cos(v)) * f(np.sin(t)), np.full(n, b / 2 * f(np.sin(v))), c / 2 * f(np.cos(v)) * f(np.cos(t))]) for v in u for t in [np.linspace(0, 2 * PI, n, endpoint=False)]]; return izg(np.array(L), kapali_u=True)


def baslik(x, y, z, w, h=.165, d=.095):
    a = superkure(d, h, w); a.bic(lambda V: V * [1, 1, 1] + np.column_stack([-.10 * (V[:, 1]) - .018 * (V[:, 2] / w * 2) ** 2 * -1, np.zeros(len(V)), np.zeros(len(V))])); K.ek('baslik', a.git(x, y, z), kat=.72, aci=70, yon='dis')
    for s in (1, -1):
        K.ek('krom', boru(np.array([[x + .012, y - .05, z + s * .058], [x + .022, y - .135, z + s * .058]]), .0056, 10), kat=.8)


def arka_kur():
    f = lambda x, y, w, k: None
    for dz, w in ((-.36, .31), (.36, .31), (0, .062)):
        L = []; M_ = []
        for t in np.linspace(0, 1, 14):
            y = .45 + .57 * t; x = -1.150 - .195 * t; k = np.interp(t, [0, .07, .92, 1], [.5, 1, 1, .4]); P = superP(w, .062 * k, 5, 30); L.append(np.column_stack([x + P[:, 1], y + P[:, 1] * .3, dz + P[:, 0] * np.interp(t, [0, .05, .95, 1], [.97, 1, 1, .96])]))
            x = -1.20 + .52 * t; y = .405 + .035 * t; P = superP(w, .075 * k, 5, 30); M_.append(np.column_stack([np.full(30, x), y + P[:, 1], dz + P[:, 0] * np.interp(t, [0, .05, .95, 1], [.97, 1, 1, .96])]))
        K.ek('koltuk_arka', izg(np.array(L), kapali_u=True), kat=.5, aci=70, yon='dis'); K.ek('koltuk_arka', izg(np.array(M_), kapali_u=True), kat=.5, aci=70, yon='dis')
    for z in (-.36, .36):
        baslik(-1.385, 1.085, z, .235, .125, .075)
    K.ek('pandizot', kutu(.42, .018, 1.10, .006, 2).git(-1.62, 1.005, 0), kat=.5)


# ---- tavandakiler: güneşlikler, lamba, tutamaklar, dikiz aynası, kemerler
def tavan_kur():
    for s in (-1, 1):
        x0, z = .092, s * .325; y = lambda x: float(G.ust(x, .33)) - .034; a = kutu(.150, .014, .385, .0068, 4); eg = math.atan2(y(.165) - y(.02), .145); K.ek('guneslik', a.don('z', eg).git(x0, y(x0) - .006, z), kat=.8, aci=60); K.ek('koyu', boru(np.array([[.160, y(.160) - .004, s * .135], [.164, y(.164) + .002, s * .112], [.166, y(.166) + .016, s * .104]]), .005, 8), kat=.8)
    y = float(G.ust(.02, 0)) - .032; K.ek('lamba', isle(prizma(yuvarlakP(.150, .125, .030, 6), .016, .005, 3), 0).don('z', -PI / 2).git(.02, y - .012, 0).bic(lambda V: V + np.column_stack([np.zeros(len(V)), -.16 * (V[:, 0] - .02), np.zeros(len(V))])), kat=1.1)
    for z, x in ((.44, -.12), (-.44, -.80), (.44, -.80)):
        y = lambda q: float(G.ust(q, z * 1.13)) - .036; t = np.linspace(-1, 1, 21); yol = np.column_stack([x + .098 * t, [y(x + .098 * a) - .032 * (1 - abs(a) ** 5) for a in t], np.full(21, z * 1.10) - np.sign(z) * .010 * (1 - np.abs(t) ** 4)]); K.ek('tutamak', boru(yol, 1, 12, kes=superP(.0075, .0125, 2.6, 12)), aci=60, kat=.8)
        for q in (-1, 1):
            K.ek('tutamak', kutu(.034, .014, .034, .005, 2).git(x + q * .098, y(x + q * .098) - .004, z * 1.11), kat=.8)
    # dikiz aynası (yüzü oyunda canlı çizilir)
    A = lambda ad, a, **k: K.ek(ad, yer('ayna', a), grup='ayna', **k); P = superP(.129, .0385, 4.2, 56); A('ayna', yastik([(a, b) for a, b in P], .026, .016, .004, n=72).olcekle(x=-1).git(-.011), kat=1.1, aci=60); A('ayna', prizma(superP(.1285, .038, 4.2, 56), .0035, .0012, 2, delik=superP(.1215, .0315, 4.2, 56)).git(-.0135), kat=1.2)
    K.ek('ayna', boru(np.array([[.318, 1.283, 0], [.335, 1.300, 0], [.350, 1.314, 0]]), .0095, 14)); K.ek('ayna', kutu(.080, .030, .075, .010, 3).don('z', -.44).git(.368, 1.302, 0)); K.ek('ayna', kutu(.060, .012, .052, .005, 2).don('z', -.44).git(.352, 1.318, 0))
    # emniyet kemerleri
    for s in (-1, 1):
        zk = lambda y: float(G.yan(-.465, y)) - .068; P = np.array([[-.462, 1.205, zk(1.205)], [-.462, 1.10, zk(1.10) - .002], [-.460, .95, zk(.97) - .010], [-.455, .75, zk(.8) - .012], [-.45, .50, zk(.5) - .012], [-.45, .36, zk(.5) - .012]]); e = egri(P, 18); w = .0235; L = np.array([[(x - w, y, s * z), (x, y, s * (z - .0008)), (x + w, y, s * z)] for x, y, z in e]); K.ek('kemer', izg(L), yon=IC, kat=.8); K.ek('koyu', kutu(.062, .046, .016, .006, 3).git(-.462, 1.215, s * (zk(1.215) - .002))); K.ek('koyu', kutu(.028, .085, .010, .004, 2).git(-.462, 1.205, s * (zk(1.205) + .008)))


def cerceve_kur():
    """cam kenarı fitilleri: kaplamayla cam arasındaki ince siyah çizgi"""
    CC = CAMLAR or cam3()
    for k, (_, _, V) in CC.items():
        e = egri(V[:-1][::3], kapali=True, tip='dogru', ara=.032); c = e.mean(0); r = .0042 if k in ('on', 'yan3') else .0060; ic = birim(IC - e); e = e + ic * (r * .55 + .001); a = boru(e, r, 5, kapali=True)
        if k in ('on', 'arka'):
            K.ek('fitil', a, kat=.55, aci=80)
        else:
            K.cift('fitil', a, kat=.55, aci=80)
    # taban ve basamaklar
    K.ek('hali', kutu(1.9, .02, 1.42, .004, 1).git(-.26, .27, 0), kat=.45); x = np.linspace(.62, .80, 9); K.ek('hali', izg(np.array([[(a, .275 + (a - .62) ** 1.35 * 2.3, z) for a in x] for z in np.linspace(-.72, .72, 12)])), yon=GOZ, kat=.45)
    for s in (-1, 1):
        K.ek('paspas', kutu(.62, .012, .44, .005, 2).git(.27, .287, s * .37), kat=.7)


def kur():
    K.kap(); torpido_kur(); direksiyon(); tunel_kur(); kapi_kur(); koltuk(-.36); koltuk(.36); arka_kur(); tavan_kur(); cerceve_kur()


# ---- kaba bakış: parça başına düz renk
RENK = dict(tavan='#a7a49d', torpido='#2e2f31', siper='#27282a', kume='#0c0d0e', krom='#cfd3d6', halka='#cfd3d6', saten='#9ea2a5', tablet='#070708', ekran='#101418', klima='#070708', serit='#070708', siyah='#0a0a0b', koyu='#1b1c1e', goz='#0b0b0c', topuz='#1f2022', topuz_ust='#2a2b2d', orta='#28292b', kolon='#242527', kol='#1c1d1f', simit='#1f2021', gobek='#232426', tus='#26282b', tunel='#28292b', koruk='#1a1b1c', topuzv='#1d1e20', vites_ust='#0e0f10', elf='#1f2022', pedal='#1a1a1b', kapi='#2f3032', direk='#8e8c86', hoparlor='#1c1d1f', koltuk='#2b2d31', koltuk_arka='#2b2d31', baslik='#242629', pandizot='#1d1e20', guneslik='#a19e97', lamba='#b9b7b1', tutamak='#9b9992', ayna='#121314', kemer='#17181a', fitil='#0c0d0e', hali='#161718', paspas='#1c1d1f')
METAL = dict(krom=.12, halka=.15, saten=.36)
PARLAK = dict(tablet=.07, klima=.08, serit=.08, siyah=.1, ekran=.1, kume=.3)


def sahne(gok=1.):
    """gök, yer ve dış kabuk (camlar açık)"""
    from ortak import temizle
    s = temizle(); w = s.world.node_tree; n = w.nodes; bg = n['Background'] if 'Background' in n else next(q for q in n if q.type == 'BACKGROUND'); g = n.new('ShaderNodeNewGeometry') if False else n.new('ShaderNodeTexCoord'); a = n.new('ShaderNodeSeparateXYZ'); r = n.new('ShaderNodeValToRGB'); m = n.new('ShaderNodeMapRange'); m.inputs[1].default_value = -1; m.inputs[2].default_value = 1; w.links.new(g.outputs['Generated'], a.inputs[0]); w.links.new(a.outputs[2], m.inputs[0]); w.links.new(m.outputs[0], r.inputs[0]); w.links.new(r.outputs[0], bg.inputs[0]); e = r.color_ramp.elements
    for p, c in ((0, (.30, .29, .27)), (.485, (.34, .33, .31)), (.515, (1.25, 1.28, 1.30)), (.62, (.98, 1.05, 1.15)), (1, (.72, .86, 1.10))):
        q = e.new(p) if p not in (0, 1) else e[0 if p == 0 else -1]; q.color = (*c, 1)
    bg.inputs[1].default_value = gok; kabuk(); return s


def kabuk():
    """dış gövde: camların yeri dolu maskesiyle saydam, ışığı geri kalan her yerde keser"""
    j = G.j; P = G.al(j['P'], np.int16).reshape(-1, 3) / 1e4; U = G.al(j['U'], np.uint16).reshape(-1, 2) / 65535; m = bpy.data.materials.new('kabuk'); t = m.node_tree; t.nodes.clear(); q = t.nodes.new('ShaderNodeOutputMaterial'); d = t.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (.22, .22, .21, 1); s = t.nodes.new('ShaderNodeBsdfTransparent'); s.inputs[0].default_value = (.80, .83, .81, 1); x = t.nodes.new('ShaderNodeMixShader'); i = t.nodes.new('ShaderNodeTexImage'); a = cv2.imread(os.path.join(KOK, 'clio', 'dolu.webp'))[..., 1]; im = bpy.data.images.new('dolu', a.shape[1], a.shape[0]); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.repeat((a > 127).astype(np.float32)[..., None], 4, 2).ravel()); i.image = im; t.links.new(i.outputs[0], x.inputs[0]); t.links.new(s.outputs[0], x.inputs[1]); t.links.new(d.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], q.inputs[0])
    for g in j['grup']:
        if g['lod'] == 0 and g['ad'] == 'govde':
            I = G.al(g['I'], np.uint16).reshape(-1, 3)
            for s in ((1, -1) if g['tk'] == 0 else (1,) if g['tk'] == 2 else (-1,)):
                o = orgu('kabuk', B(P * [1, 1, s]), I, m); o.data.uv_layers.new(name='u').data.foreach_set('uv', U[I].reshape(-1).astype(np.float32))


def goz_kamera(s, yer_=GOZ, bak=(1, -.075, .17), fov=78, w=1280, h=720):
    from mathutils import Matrix, Vector
    c = bpy.data.cameras.new('g'); c.angle = math.radians(fov); c.clip_start = .02; o = bpy.data.objects.new('g', c); s.collection.objects.link(o); s.camera = o; f = Vector(B(np.asarray(bak, float)).tolist()).normalized(); r = f.cross(Vector((0, 0, 1))).normalized(); u = r.cross(f); o.matrix_world = Matrix((r, u, -f)).transposed().to_4x4(); o.location = B(np.asarray(yer_, float)).tolist(); s.render.resolution_x, s.render.resolution_y = w, h


def bakis(ad, ornek=24, w=960, h=540, L=None):
    """parçaları düz malzemeyle kur, verilen yerlerden çek"""
    s = sahne(1.); M_ = {}
    for q in K.L:
        a = q['ad']
        if a not in M_:
            m = M_[a] = bpy.data.materials.new(a); t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); b = t.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (*lin(RENK.get(a, '#ff00ff')), 1); b.inputs['Metallic'].default_value = 1. if a in METAL else 0.; b.inputs['Roughness'].default_value = METAL.get(a, PARLAK.get(a, .7)); t.links.new(b.outputs[0], o.inputs[0])
        o = orgu(a, B(q['a'].V), q['a'].F, M_[a]); o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=math.radians(q['aci']))
    s.cycles.samples = ornek; s.cycles.max_bounces = 6; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.view_settings.view_transform = 'Standard'; s.view_settings.exposure = 1.6; s.render.image_settings.color_depth = '8'
    for i, (y, b, f) in enumerate(L or [(GOZ, (1, -.10, .17), 88)]):
        goz_kamera(s, y, b, f, w, h); s.render.filepath = os.path.join(GECICI, f'{ad}_{i}.png'); bpy.ops.render.render(write_still=True)


BAKIS = [(GOZ, (1, -.10, .17), 88), (GOZ + [0, 0, .1], (.62, -.42, .75), 80), (GOZ, (.55, -.22, -1), 84), (np.array([.45, 1.12, .1]), (-1, -.16, -.1), 90)]

if __name__ == '__main__':
    t = time.time(); kur(); print('model', round(time.time() - t, 1), 'sn; üçgen', sum(sum(len(f) - 2 for f in q['a'].F) for q in K.L), flush=True); S = {}
    for q in K.L:
        S[q['ad']] = S.get(q['ad'], 0) + sum(len(f) - 2 for f in q['a'].F)
    print(sorted(S.items(), key=lambda a: -a[1])); 
    if 'bak' in sys.argv:
        n = [int(a) for a in sys.argv[1:] if a.isdigit()] or [0]; bakis('kabin_bak' + ''.join(map(str, n)), 20, 960, 540, [BAKIS[i] for i in n]); print('bitti', round(time.time() - t, 1), 'sn')
