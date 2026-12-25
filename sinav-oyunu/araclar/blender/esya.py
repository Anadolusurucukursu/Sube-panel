"""Sokak ve çatı eşyaları: sokak lambası, trafik ışığı, levha direği, durak, çöp kovası ve konteyneri, elektrik panosu, bank, baba, duba, koni, beton ve su dolu
bariyer, iş makinesi, çadır, masa, şemsiye, kulübe, kafes enerji direği; çatıda güneş enerjisi, çanak anten, baca, havalandırma, su deposu, soğutma grubu; cephede klima dış ünitesi.
  python esya.py [bak|kaba] [adlar]     cevre/esya.json (ağlar), esya.webp (renk + yumuşak gölge), esya_n.webp (yüzey yönü), esya_m.webp (pürüz, metal)
Her eşya kendi başlangıç noktasındadır; x yola ya da öne, y yukarı, z sağa. Marka, numara ve plaka yoktur."""
import sys, time
from scipy.ndimage import map_coordinates
from kabin_ortak import *
from ortak import temizle, yaz

K = Kabin(); PI = math.pi; _L = {}
HAVADA = {'isikkafa', 'isikkiris', 'levhad', 'levhar'}      # yerde durmayanlar


def g3(x, y, z, f, t=0):
    """üç boyutlu yumuşak gürültü (0-1)"""
    if t not in _L:
        _L[t] = np.random.default_rng(100 + t).random((32, 32, 32)).astype(np.float32)
    return map_coordinates(_L[t], [np.asarray(q, float) * f for q in np.broadcast_arrays(x, y, z)], order=1, mode='grid-wrap')


def fb(x, y, z, f, t=0, o=3):
    return sum(.5 ** i * g3(x, y, z, f * 2 ** i, t + i) for i in range(o)) / sum(.5 ** i for i in range(o))


def E(g, ad, a, kat=1., aci=35, yon=None):
    return K.ek(g + '.' + ad, a, grup=g, kat=kat, aci=aci, yon=yon)


def cubuk(a, b, w, h=None):
    """a'dan b'ye dikdörtgen kesitli çubuk"""
    h = h or w; return boru(np.array([a, b], float), 1, 4, kes=np.array([[w, h], [-w, h], [-w, -h], [w, -h]]) / 2)


def yolr(P, R, n):
    P = np.asarray(P, float); m = len(P); return boru(P, lambda q: float(np.interp(q * (m - 1), np.arange(m), R)), n)


def civata(x, y, z, r=.014, h=.014):
    return cevir([(0, h), (r, h), (r, 0)], 6, 'y').git(x, y, z)


# ---- sokak
def lamba():
    g = 'lamba'; t = np.linspace(0, 1.25, 7); q = PI / 2 + 1.25 - t; yay = np.column_stack([1.44 + 1.5 * np.cos(q), 8.15 + 1.5 * np.sin(q), 0 * q])
    E(g, 'govde', yolr([[0, .02, 0], [0, 1.2, 0], [0, 2.6, 0]], [.100, .0945, .088], 9), kat=.8); P = np.concatenate([[[0, 2.6, 0], [0, 5.4, 0], [0, 8.1, 0]], yay]); E(g, 'ust', yolr(P, [.088, .074, .060, *np.linspace(.055, .040, 7)], 7), kat=.34, aci=60)
    E(g, 'taban', kutu(.36, .026, .36, .004, 1).git(0, .013, 0), kat=1.1); E(g, 'taban', topla(*[prizma(np.array([(0, 0), (.075, 0), (.012, .14), (0, .14)]), .008, 0).git(-.004).git(0, .026, .092).don('y', PI / 4 + i * PI / 2) for i in range(4)]), kat=.8); E(g, 'civata', topla(*[civata(a * .145, .026, b * .145, .017, .020) for a in (-1, 1) for b in (-1, 1)]), kat=.8)
    X = [(1.30, .040, .040), (1.46, .050, .044), (1.58, .122, .056), (1.76, .142, .058), (2.04, .136, .050), (2.17, .070, .026)]; L = []
    for x, w, h in X:
        p = superP(w, h, 2.8, 12); L.append(np.column_stack([np.full(12, x), 9.640 + np.maximum(p[:, 1], -.034) * (1 if x > 1.45 else 1.05), p[:, 0]]))
    a = izg(np.array(L), kapali_u=True); n = len(a.V); a = topla(a, Ag(np.array(L[-1]), [tuple(range(12))], [np.array(L[-1])[:, [2, 1]]])); E(g, 'kafa', a, kat=1.2, aci=50)


def isik():
    g = 'isikkafa'
    for i in (-1, 0, 1):
        E(g, 'kutu', prizma(yuvarlakP(.300, .294, .045, 3), .165, .012, 1).git(-.112, i * .3), kat=1.3, aci=50); E(g, 'cember', cevir([(.134, 0), (.134, -.034), (.108, -.034), (.108, -.012)], 20, 'x').git(-.112, i * .3), kat=1.2)
        t = np.linspace(-.28, PI + .28, 13); u = np.stack([np.stack([np.full(13, -.140), .131 * np.sin(t) + i * .3, .131 * np.cos(t)], -1), np.stack([-.150 - .185 * ys(np.sin(t), -.35, .8), .126 * np.sin(t) + i * .3, .126 * np.cos(t)], -1)]); E(g, 'siper', isle(izg(u), kalinlik=.004), kat=1., aci=50)
    E(g, 'arka', prizma(yuvarlakP(.24, .84, .05, 3), .055, .02, 1).git(.05), kat=.8); E(g, 'levha', prizma(yuvarlakP(.56, 1.20, .07, 4), .010, .002, 1).git(.012), kat=1.2)
    for y in (-.36, .36):
        E(g, 'kol', cubuk([.09, y, 0], [.20, y, 0], .045, .03), kat=.8); E(g, 'kol', cevir([(.085, -.03), (.085, .03)], 12, 'y').git(.20, y, 0), kat=.8, yon='dis')
    g = 'isikdirek'; E(g, 'boru', yolr([[0, .02, 0], [0, 1.4, 0], [0, 2.92, 0]], [.070, .068, .062], 12), kat=.8); E(g, 'boru', cevir([(0, .018), (.05, .012), (.064, 0)], 12, 'y').git(0, 2.92, 0), kat=.6); E(g, 'taban', kutu(.30, .024, .30, .004, 1).git(0, .012, 0)); E(g, 'taban', topla(*[civata(a * .115, .024, b * .115, .015, .018) for a in (-1, 1) for b in (-1, 1)]), kat=.8)
    E(g, 'buton', prizma(yuvarlakP(.105, .205, .018, 4), .060, .010, 2).git(-.128, 1.06), kat=2.2, aci=50); E(g, 'dugme', cevir([(0, -.014), (.024, -.012), (.030, 0)], 14, 'x').git(-.128, 1.045), kat=2)
    g = 'isikmast'; E(g, 'boru', yolr([[0, .02, 0], [0, 2.2, 0]], [.135, .124], 14), kat=.7); E(g, 'boru', yolr([[0, 2.2, 0], [0, 4.4, 0], [0, 6.42, 0]], [.124, .112, .100], 12), kat=.34); E(g, 'boru', cevir([(0, .03), (.06, .022), (.102, 0)], 12, 'y').git(0, 6.42, 0), kat=.5); E(g, 'taban', kutu(.46, .03, .46, .005, 1).git(0, .015, 0)); E(g, 'taban', topla(*[civata(a * .185, .03, b * .185, .019, .024) for a in (-1, 1) for b in (-1, 1)]), kat=.8); E(g, 'taban', kutu(.06, .26, .26, .006, 1).git(0, 6.3, -.09), kat=.7)
    g = 'isikkiris'; E(g, 'boru', yolr([[0, 0, 0], [0, 0, .5], [0, 0, 1]], [.082, .070, .058], 10), kat=2.2, yon='dis')


def levha_diregi():
    g = 'levhad'; E(g, 'boru', yolr([[0, 0, 0], [0, .5, 0], [0, 1, 0]], [.032] * 3, 10), kat=1.3); E(g, 'boru', cevir([(0, .008), (.026, .006), (.034, 0), (.034, -.012)], 10, 'y').git(0, 1, 0))
    g = 'levhar'
    for y in (-.26, .26):
        E(g, 'ray', kutu(.018, .040, .62, .003, 1).git(.022, y), kat=1.); E(g, 'kelepce', cevir([(.040, -.020), (.040, .020)], 12, 'y').git(0, y), kat=1.2, yon='dis')


def koni_duba():
    E('koni', 'taban', kutu(.38, .034, .38, .008, 1).git(0, .017, 0), kat=1.6); E('koni', 'govde', cevir([(.150, .030), (.146, .055), (.128, .10), (.034, .725), (.028, .745), (0, .750)], 18, 'y'), kat=1.7, aci=60)
    E('duba', 'taban', cevir([(.100, 0), (.100, .016), (.080, .034), (.056, .046), (.044, .05)], 16, 'y'), kat=1.7); E('duba', 'govde', cevir([(.043, .04), (.0435, .50), (.0435, .515), (.0435, .60), (.043, .67), (.043, .77), (.043, .83), (.043, .93), (.0425, 1.00), (.034, 1.022), (0, 1.030)], 14, 'y'), kat=1.8, aci=60)


def bariyerler():
    g = 'beton'; P = np.array([(.30, 0), (.30, .10), (.17, .36), (.095, .90), (.075, .93), (-.075, .93), (-.095, .90), (-.17, .36), (-.30, .10), (-.30, 0)]); E(g, 'govde', isle(prizma(P, 1.64, .008, 1), 0).git(-.82), kat=1.5, aci=40)
    g = 'subar'; Y = [(0, .560, .222), (.02, .575, .230), (.19, .575, .230), (.235, .565, .150), (.48, .562, .148), (.53, .548, .086), (.735, .540, .080), (.765, .520, .064)]; L = []
    for y, a, b in Y:
        q = superP(a, b, 9, 32); L.append(np.column_stack([q[:, 0], np.full(32, y), q[:, 1]]))
    a = topla(izg(np.array(L), kapali_u=True), Ag(L[-1], [tuple(range(32))], [L[-1][:, [0, 2]]])); E(g, 'govde', a, kat=1.2, aci=40); E(g, 'kapak', cevir([(0, .018), (.034, .016), (.036, 0)], 12, 'y').git(.30, .765, 0), kat=1.4)


def konteyner():
    g = 'konteyner'; a, b, h0, h1 = .68, .52, .22, 1.18; L = []
    for y in (h0, h0 + .03, .5, .8, 1.10, h1):
        k = np.interp(y, [h0, h1], [.86, 1.]); q = superP(a * k, b * np.interp(y, [h0, h1], [.80, 1.]), 14, 36); L.append(np.column_stack([q[:, 0], np.full(36, y), q[:, 1]]))
    E(g, 'govde', topla(izg(np.array(L), kapali_u=True), Ag(L[0][::-1], [tuple(range(36))], [L[0][::-1][:, [0, 2]]])), kat=1.2, aci=40); q = superP(a + .018, b + .018, 14, 36); E(g, 'kenar', boru(np.column_stack([q[:, 0], np.full(36, h1), q[:, 1]]), .024, 6, kapali=True), kat=.7, aci=60)
    for u in (-.45, -.15, .15, .45):
        for e in (-1, 1):
            E(g, 'nervur', cubuk([u * .9, .30, e * (b * .825 + .010)], [u, 1.13, e * (b * .985 + .010)], .055, .026), kat=.7)
    t = np.linspace(0, PI, 13); X = np.linspace(-a - .012, a + .012, 7); E(g, 'kapak', izg(np.array([[(x, h1 + .012 + .235 * math.sin(q) ** .8, -(b + .02) * math.cos(q)) for q in t] for x in X])), kat=1.1, aci=60, yon=(0, 9, 0))
    for s in (-1, 1):
        P = np.array([(s * (a + .012), h1 + .012 + .235 * math.sin(q) ** .8, -(b + .02) * math.cos(q)) for q in t]); E(g, 'kapak', Ag(P, [tuple(range(13))], [P[:, [2, 1]]]), kat=1., yon=(9 * s, 1.2, 0)); E(g, 'tutamak', boru(np.array([[s * (a - .02), 1.02, -.16], [s * (a + .055), 1.02, -.15], [s * (a + .055), 1.02, .15], [s * (a - .02), 1.02, .16]]), .012, 6), kat=.8)
    for u in (-.50, .50):
        for e in (-.36, .36):
            E(g, 'teker', cevir([(0, -.024), (.05, -.026), (.092, -.022), (.100, -.010), (.100, .010), (.092, .022), (.05, .026), (0, .024)], 12, 'z').git(u, .100, e), kat=.9); E(g, 'catal', kutu(.10, .016, .10, .003, 1).git(u, .212, e), kat=.7); E(g, 'catal', topla(*[kutu(.050, .125, .006, 0).git(u, .150, e + s * .036) for s in (-1, 1)]), kat=.7)


def cop():
    g = 'cop'; z0 = .245; L = []
    for y, k in ((.70, .80), (.715, .86), (.95, .96), (1.12, 1.0), (1.135, 1.03), (1.15, 1.03)):
        q = superP(.175 * k, .135 * k, 4.5, 24); L.append(np.column_stack([q[:, 0], np.full(24, y), z0 + q[:, 1]]))
    E(g, 'govde', topla(izg(np.array(L), kapali_u=True), Ag(L[0][::-1], [tuple(range(24))], [L[0][::-1][:, [0, 2]]])), kat=1.8, aci=50); q = superP(.165, .125, 4.5, 24); E(g, 'ic', Ag(np.column_stack([q[:, 0], np.full(24, 1.128), z0 + q[:, 1]]), [tuple(range(24))]), kat=.8, yon=(0, 9, z0))
    t = np.linspace(0, PI, 9); E(g, 'sapka', isle(izg(np.array([[(.180 * math.cos(q) * k, 1.30 + .055 * math.sin(q), z0 + d) for q in t] for d, k in ((-.14, 1), (.13, 1))])), kalinlik=.006), kat=1.3, aci=50)
    for s in (-1, 1):
        E(g, 'govde', kutu(.010, .19, .16, 0).git(s * .172, 1.22, z0 - .03), kat=1.)
    for y in (.80, 1.08):
        E(g, 'kelepce', kutu(.05, .034, .14, .004, 1).git(0, y, .085), kat=.8); E(g, 'kelepce', cevir([(.102, -.016), (.102, .016)], 14, 'y').git(0, y), kat=.8, yon='dis')


def pano():
    g = 'pano'; E(g, 'kaide', kutu(.40, .16, 1.24, .012, 1).git(0, .07, 0), kat=.9); E(g, 'govde', kutu(.33, 1.16, 1.14, .012, 2).git(0, .73, 0), kat=1.4, aci=50); E(g, 'cati', kutu(.40, .045, 1.22, .014, 2).git(0, 1.325, 0), kat=1., aci=50)
    for z in (.04, -.04):
        E(g, 'mandal', kutu(.022, .12, .026, .005, 2).git(.172, .78, z), kat=2)
    for y in (.38, .73, 1.10):
        E(g, 'mentese', topla(*[cevir([(0, -.035), (.009, -.035), (.009, .035), (0, .035)], 8, 'y').git(.170, y, s * .555) for s in (-1, 1)]), kat=1.5)


def bank():
    g = 'bank'; L = []
    for i in range(5):
        L.append(kutu(.082, .036, 1.72, .008, 2).git(.215 - i * .098, .445 - abs(i - 1.4) * .004, 0))
    for i in range(3):
        L.append(kutu(.032, .086, 1.72, .008, 2).don('z', .24).git(-.262 - i * .027, .565 + i * .108, 0))
    for a in L:
        E(g, 'tahta', a, kat=1.2, aci=50)
    for z in (-.68, .68):
        E(g, 'demir', boru(np.array([[.215, .012, z], [.205, .24, z], [.225, .405, z]]), 1, 6, kes=superP(.026, .018, 4, 6)), kat=.8); E(g, 'demir', boru(egri([[-.250, .012, z], [-.205, .25, z], [-.225, .42, z], [-.268, .56, z], [-.345, .84, z]], 9), 1, 6, kes=superP(.026, .018, 4, 6)), kat=.8); E(g, 'demir', cubuk([.235, .415, z], [-.235, .400, z], .040, .034), kat=.8); E(g, 'demir', topla(kutu(.12, .012, .10, .003, 1).git(.215, .006, z), kutu(.12, .012, .10, .003, 1).git(-.25, .006, z)), kat=.8); E(g, 'demir', boru(egri([[.215, .43, z], [.235, .62, z], [.10, .655, z], [-.10, .64, z], [-.285, .62, z]], 11), .016, 7), kat=.8)


def baba():
    E('baba', 'boru', cevir([(.0, 0), (.095, 0), (.095, .012), (.060, .020), (.052, .030), (.052, .78), (.058, .785), (.058, .815), (.052, .82), (.050, .845), (.030, .862), (0, .866)], 14, 'y'), kat=1.3, aci=40)


def durak():
    g = 'durak'
    for x, z in ((-.62, -1.92), (-.62, 0), (-.62, 1.92), (.42, -1.92), (.42, 1.92)):
        E(g, 'demir', cubuk([x, 0, z], [x, 2.36, z], .070), kat=.8); E(g, 'demir', kutu(.16, .014, .16, .003, 1).git(x, .007, z), kat=.7)
    t = np.linspace(0, 1, 9); f = lambda x: 2.36 + .16 * np.sin((x + .78) / 1.62 * 1.9); X = -.78 + 1.62 * t; U = np.array([[(x, f(x) + .030, z) for x in X] for z in (-2.06, -.7, .7, 2.06)]); E(g, 'cati', izg(U), kat=.9, yon=(0, 99, 0), aci=50); E(g, 'tavan', izg(U - [0, .060, 0]), kat=.6, yon=(0, -99, 0), aci=50)
    for s in (-1, 1):
        E(g, 'alin', izg(np.array([[(x, f(x) - .040 + .080 * j, s * 2.066) for x in X] for j in (0, 1)])), yon=(0, 2.4, 99 * s), kat=.9)
    for x, w in ((-.786, .10), (.846, .17)):
        E(g, 'alin', kutu(.024, w, 4.14, .006, 1).git(x, float(f(x)) - .01, 0), kat=1.3 if x > 0 else .7)
    for y in (.22, 2.06):
        E(g, 'demir', cubuk([-.62, y, -1.92], [-.62, y, 1.92], .040), kat=.6); E(g, 'demir', cubuk([-.62, y, -1.92], [.42, y, -1.92], .040), kat=.6)
    for i in range(4):
        E(g, 'oturak', kutu(.085, .026, 2.5, .008, 2).git(-.20 - i * .098, .455, -.42), kat=.9)
    for z in (-1.4, .5):
        E(g, 'demir', cubuk([-.60, .425, z], [-.16, .425, z], .045), kat=.7); E(g, 'demir', cubuk([-.36, .425, z], [-.44, .02, z], .045), kat=.7)
    E(g, 'pano', kutu(1.18, 1.86, .15, .02, 2).git(-.10, 1.16, 1.95), kat=1.15, aci=50); E(g, 'pano_ayak', kutu(1.0, .22, .10, .006, 1).git(-.10, .11, 1.95), kat=.6)
    g = 'durakcam'
    for z in (-.96, .96):
        E(g, 'cam', kutu(.010, 1.78, 1.82, 0).git(-.62, 1.14, z), kat=.1)
    E(g, 'cam', kutu(.96, 1.78, .010, 0).git(-.10, 1.14, -1.92), kat=.1)


# ---- çatı ve cephe
def gunes():
    """güneş enerjili su ısıtıcı: iki düz kolektör, yatık depo, köşebent ayaklar. Kolektörler +x'e bakar"""
    g = 'gunes'; eg = math.radians(42)
    for z in (-.53, .53):
        E(g, 'kasa', kutu(1.98, .085, 1.00, .006, 1).don('z', -eg).git(.10, .92, z), kat=.7, aci=50); E(g, 'cam', kutu(1.90, .006, .92, 0).git(0, .046, 0).don('z', -eg).git(.10, .92, z), kat=1.)
    E(g, 'depo', cevir([(0, -1.03), (.20, -1.02), (.262, -.985), (.275, -.94), (.275, .94), (.262, .985), (.20, 1.02), (0, 1.03)], 13, 'z').git(-.80, 1.93, 0), kat=.8, aci=50)
    for s in (-1, 1):
        A = ([.84, .02, s * .98], [.84, .26, s * .98], [-.80, .02, s * .98], [-.80, 1.70, s * .98], [.84, .24, s * .98], [-.72, 1.62, s * .98], [.84, .05, s * .98], [-.80, .05, s * .98])
        for a, b in zip(A[::2], A[1::2]):
            E(g, 'ayak', cubuk(a, b, .042), kat=.5)
        E(g, 'ayak', cubuk([-.80, .9, s * .98], [.02, .05, s * .98], .032), kat=.5); E(g, 'ayak', kutu(.36, .05, .06, 0).git(-.80, 1.66, s * .72), kat=.5)
    E(g, 'ayak', cubuk([-.80, .85, -.98], [-.80, .85, .98], .036), kat=.5); E(g, 'hortum', boru(egri([[-.80, 1.66, .50], [-.74, 1.50, .62], [-.62, 1.60, .80], [-.58, 1.62, .98]], 5), .022, 4), kat=.5); E(g, 'hortum', boru(egri([[.83, .30, -.06], [.86, .16, -.4], [.62, .10, -1.10], [.10, .06, -1.25], [-.8, .03, -1.22]], 8), .020, 4), kat=.4)


def canak():
    g = 'canak'; m = 5; t = np.linspace(0, 2 * PI, 17)[:-1]; L = []
    for k in np.linspace(0, 1, m):
        r = .43 * k; L.append(np.column_stack([-.10 * (1 - k * k) * np.ones(16), r * 1.06 * np.sin(t), r * np.cos(t)]))
    a = izg(np.array(L[1:]), kapali_u=True); a = topla(a, Ag(L[1], [tuple(range(16))], [L[1][:, [2, 1]]])); a = isle(a, kalinlik=.012).don('z', .52); E(g, 'canak', a.git(.16, 1.22, 0), kat=1.2, aci=50)
    y = lambda x, q, z: (np.array([x * math.cos(.52) - q * math.sin(.52), x * math.sin(.52) + q * math.cos(.52), z]) + [.16, 1.22, 0]); E(g, 'kol', boru(np.array([y(.02, -.44, 0), y(.34, -.22, 0), y(.40, -.06, 0)]), .011, 5), kat=.7); E(g, 'lnb', cevir([(0, -.05), (.028, -.045), (.028, .05), (0, .055)], 7, 'x').don('z', .16).git(*y(.385, .0, 0)), kat=1.2)
    E(g, 'direk', boru(np.array([[0, 0, 0], [0, 1.28, 0]]), .024, 6), kat=.7); E(g, 'direk', cubuk([0, 1.18, 0], [.10, 1.20, 0], .05, .06), kat=.7); E(g, 'direk', kutu(.20, .010, .20, 0).git(0, .005, 0), kat=.6)
    for a in (0, 2.1, 4.2):
        E(g, 'direk', boru(np.array([[.34 * math.cos(a), .01, .34 * math.sin(a)], [0, .62, 0]]), .010, 4), kat=.5)


def klima():
    """klima dış ünitesi: duvara asılı, ön yüzü +x; başlangıç duvar üstünde alt orta"""
    g = 'klima'; E(g, 'govde', kutu(.28, .56, .80, .012, 2).git(.22, .28, 0), kat=1.5, aci=50); E(g, 'kapak', kutu(.27, .50, .030, .008, 1).git(.22, .27, .412), kat=1.); E(g, 'izgara', cevir([(.222, .001), (.222, .014), (.206, .016), (.206, .004)], 18, 'x').git(.360, .285, -.115), kat=1.2)
    for z in (-.28, .28):
        E(g, 'ayak', cubuk([0, -.02, z], [.40, -.02, z], .030), kat=.7); E(g, 'ayak', cubuk([.012, -.30, z], [.012, .02, z], .030, .012), kat=.7); E(g, 'ayak', cubuk([.02, -.27, z], [.33, -.03, z], .020, .012), kat=.6)
    E(g, 'boru', boru(egri([[.20, .16, .43], [.20, .10, .50], [.10, .02, .53], [.03, -.06, .52], [.03, -.42, .50]], 7), .022, 5), kat=.7)


def baca():
    g = 'baca'; E(g, 'govde', kutu(.62, 1.50, .62, .006, 1).git(0, .75, 0), kat=1., aci=40); E(g, 'baslik', kutu(.80, .09, .80, .012, 1).git(0, 1.545, 0), kat=1.)
    for z in (-.16, .16):
        E(g, 'pismis', cevir([(.070, .22), (.098, .22), (.090, .18), (.095, 0)], 9, 'y').git(0, 1.59, z), kat=1.)
    E(g, 'sac', cevir([(0, .10), (.17, .02), (.0, .045)], 9, 'y').git(0, 1.87, -.16), kat=.8); E(g, 'sac', topla(*[cubuk([.085 * math.cos(a), 1.80, -.16 + .085 * math.sin(a)], [.10 * math.cos(a), 1.89, -.16 + .10 * math.sin(a)], .012) for a in (0, 2.1, 4.2)]), kat=.6)


def mantar():
    g = 'mantar'; E(g, 'boru', cevir([(.13, 0), (.13, .04), (.095, .05), (.095, .46)], 11, 'y'), kat=.9); E(g, 'sapka', cevir([(0, .66), (.10, .652), (.18, .60), (.205, .53), (.205, .47), (.17, .50), (0, .52)], 12, 'y'), kat=1., aci=50)


def depo():
    """paslanmaz su deposu, dört ayak üstünde"""
    g = 'depo'; E(g, 'govde', cevir([(0, .30), (.38, .315), (.52, .37), (.55, .43), (.55, 1.47), (.50, 1.55), (.35, 1.61), (.17, 1.63), (.17, 1.68), (0, 1.69)], 16, 'y'), kat=.8, aci=50)
    for a in np.arange(4) * PI / 2 + PI / 4:
        E(g, 'ayak', cubuk([.46 * math.cos(a), 0, .46 * math.sin(a)], [.44 * math.cos(a), .44, .44 * math.sin(a)], .045), kat=.5)
    E(g, 'boru', boru(egri([[.0, .34, .56], [.02, .20, .60], [.05, .08, .70], [.05, .04, 1.2]], 6), .020, 4), kat=.5)


def sogutma():
    """çatı soğutma grubu: iki pervaneli dış ünite dizisi"""
    g = 'sogutma'; E(g, 'taban', topla(*[kutu(2.7, .12, .10, .006, 1).git(0, .06, z) for z in (-.55, .55)]), kat=.4); E(g, 'govde', kutu(2.60, 1.45, 1.40, .02, 2).git(0, .85, 0), kat=.8, aci=50)
    for x in (-.65, .65):
        E(g, 'halka', cevir([(.52, 0), (.52, .15), (.49, .17), (.47, .02)], 16, 'y').git(x, 1.575, 0), kat=.7); E(g, 'pervane', cevir([(0, .05), (.10, .05), (.10, .02), (.47, .02)], 16, 'y').git(x, 1.575, 0), kat=1., yon=(x, 99, 0))
    E(g, 'boru', boru(egri([[1.30, .5, .35], [1.55, .45, .35], [1.62, .2, .35], [1.62, .08, .35], [1.9, .05, .35], [2.6, .05, .35]], 9), .055, 5), kat=.4); E(g, 'boru', boru(egri([[1.30, .5, .10], [1.50, .45, .10], [1.56, .2, .10], [1.56, .08, .10], [1.9, .05, .10], [2.6, .05, .10]], 9), .045, 5), kat=.4)


def anten():
    g = 'anten'; E(g, 'cubuk', boru(np.array([[0, 0, 0], [0, 2.7, 0]]), .020, 6), kat=.4); E(g, 'cubuk', cubuk([-.62, 2.5, 0], [.62, 2.5, 0], .022), kat=.4)
    for i in range(9):
        w = .42 - .024 * i; E(g, 'cubuk', cubuk([-.56 + i * .14, 2.515, -w], [-.56 + i * .14, 2.515, w], .010), kat=.3)
    E(g, 'cubuk', kutu(.05, .09, .05, 0).git(-.40, 2.46, 0), kat=.5)
    for a in (0, 2.1, 4.2):
        E(g, 'cubuk', cubuk([.7 * math.cos(a), 0, .7 * math.sin(a)], [0, 1.5, 0], .010), kat=.3)


def pilon():
    """kafes enerji nakil direği, 34 m; int16 sınırı için 1/3 ölçekte. Kollar x boyunca, teller izolatörlerin ucuna (21, 26, 31 m) bağlanır"""
    g = 'pilon'; k = 1 / 3; f = lambda z: 3.2 - .11 * z if z < 22 else .78 - .02 * (z - 22); Z = [0, 4.6, 8.8, 12.5, 15.7, 18.4, 20.4, 22.6, 24.8, 27.6, 30, 32.6, 34.2]; C = ((1, 1), (1, -1), (-1, -1), (-1, 1))
    nk = lambda z, i: np.array([C[i % 4][0] * f(z), z, C[i % 4][1] * f(z)]) * k; ck = lambda a, b, w: cubuk(a, b, w * k)
    for i in range(4):
        E(g, 'demir', boru(np.array([nk(0, i), nk(22, i), nk(34.2, i)]), 1, 4, kes=np.array([[1, 1], [-1, 1], [-1, -1], [1, -1]]) * .095 * k), kat=.35); E(g, 'beton', kutu(.9 * k, .5 * k, .9 * k, .02, 1).git(*(nk(0, i) + [0, .10 * k, 0])), kat=.4); E(g, 'demir', ck(nk(34.2, i), np.array([0, 35.4, 0]) * k, .12), kat=.35)
        for a, b in zip(Z[:-1], Z[1:]):
            E(g, 'demir', topla(ck(nk(a, i), nk(b, i + 1), .085), ck(nk(a, i + 1), nk(b, i), .085), ck(nk(b, i), nk(b, i + 1), .085)), kat=.35)
    for z in (22, 27, 32):
        for s in (-1, 1):
            uc = np.array([6 * s, z + .4, 0]) * k; U = [np.array([s * f(z + 1.6), z + 1.6, e * f(z + 1.6)]) * k for e in (-1, 1)]; A = [np.array([s * f(z - .6), z - .6, e * f(z - .6)]) * k for e in (-1, 1)]; L = [ck(q, uc, .10) for q in (*U, *A)]
            for u in (.32, .64):
                L += [ck(U[0] + (uc - U[0]) * u, A[0] + (uc - A[0]) * u, .06), ck(U[1] + (uc - U[1]) * u, A[1] + (uc - A[1]) * u, .06), ck(A[0] + (uc - A[0]) * u, A[1] + (uc - A[1]) * u, .06), ck(U[0] + (uc - U[0]) * u, U[1] + (uc - U[1]) * u, .06)]
            E(g, 'demir', topla(*L), kat=.35); P = [(.02, 0)]
            for i in range(5):
                y = -.18 - i * .24; P += [(.035, y + .02), (.135, y - .05), (.035, y - .07)]
            E(g, 'izolator', cevir([(r * k, y * k) for r, y in P + [(.03, -1.4)]][::-1], 8, 'y').git(*uc), kat=.6, aci=50)


def yandan(P, z0, z1, pah=.02, bolum=2):
    """(x, y) yan görünüş çokgenini z0-z1 arasında uzatır"""
    P = np.asarray(P, float); return prizma(P, z1 - z0, pah, bolum).don('y', PI / 2).git(0, 0, z1)


def piston(g, a, b, r, z, oran=.55):
    a, b = np.array([*a, z], float), np.array([*b, z], float); m = a + (b - a) * oran; E(g, 'boya', boru(np.array([a, m]), r, 10), kat=.6); E(g, 'mil', boru(np.array([m, b]), r * .58, 8), kat=.6)
    for q in (a, b):
        E(g, 'demir', cevir([(0, -r * 1.3), (r * 1.25, -r * 1.3), (r * 1.25, r * 1.3), (0, r * 1.3)], 10, 'z').git(*q), kat=.5)


def kazici():
    """paletli kazıcı; önü +x, kabin solda (-z)"""
    g = 'kazici'
    for s in (-1, 1):
        t = np.linspace(-PI / 2, PI / 2, 8); H = np.array([(1.65 + .33 * math.cos(q), .36 + .33 * math.sin(q)) for q in t] + [(-1.65 - .33 * math.cos(q), .36 - .33 * math.sin(q)) for q in t]); yol = np.column_stack([H, np.full(len(H), s * 1.0)]); E(g, 'palet', boru(yol, 1, 4, kapali=True, kes=np.array([[.26, .025], [-.26, .025], [-.26, -.025], [.26, -.025]])), kat=.45, aci=25); u = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.vstack([H, H[:1]]), axis=0), axis=1))]); B_ = np.vstack([H, H[:1]]); L = []
        for q in np.arange(36) / 36 * u[-1]:
            p = np.array([np.interp(q, u, B_[:, 0]), np.interp(q, u, B_[:, 1])]); e = np.array([np.interp(min(q + .05, u[-1]), u, B_[:, 0]), np.interp(min(q + .05, u[-1]), u, B_[:, 1])]) - np.array([np.interp(max(0, q - .05), u, B_[:, 0]), np.interp(max(0, q - .05), u, B_[:, 1])]); L.append(kutu(.135, .022, .54, 0).git(0, -.034, 0).don('z', math.atan2(e[1], e[0])).git(p[0], p[1], s * 1.0))
        E(g, 'palet', topla(*L), kat=.45); E(g, 'demir', kutu(2.9, .30, .30, .03, 1).git(0, .37, s * .98), kat=.4)
        for x, r in ((1.62, .285), (-1.62, .285), (-.95, .10), (-.48, .10), (0, .10), (.48, .10), (.95, .10)):
            E(g, 'demir', cevir([(0, -.17), (r * .5, -.17), (r * .55, -.13), (r * .9, -.13), (r, -.10), (r, .10), (r * .9, .13), (r * .55, .13), (r * .5, .17), (0, .17)], 14, 'z').git(x, .36 if r > .2 else .185, s * 1.0), kat=.5)
    E(g, 'demir', kutu(1.9, .30, 1.6, .05, 1).git(0, .62, 0), kat=.35); E(g, 'demir', cevir([(0, 0), (.62, 0), (.62, .16), (0, .16)], 24, 'y').git(0, .77, 0), kat=.35)
    E(g, 'boya', kutu(3.0, .22, 2.45, .04, 2).git(-.45, 1.03, 0), kat=.5); E(g, 'boya', kutu(1.95, .92, 2.40, .07, 3).git(-.95, 1.60, 0), kat=.75, aci=50); E(g, 'boya', kutu(1.2, .55, .95, .05, 2).git(.42, 1.38, .72), kat=.55, aci=50)
    a = np.linspace(-1.15, 1.15, 13); X = [-1.70 - .55 * math.cos(q) ** .6 for q in a]; P = np.array([(x, 1.2 * math.sin(q) / math.sin(1.15)) for x, q in zip(X, a)] + [(-1.75, 1.2), (-1.75, -1.2)]); E(g, 'agirlik', prizma(np.column_stack([P[:, 1], P[:, 0]]), 1.02, .05, 2).don('z', -PI / 2).git(0, 2.05, 0), kat=.6, aci=50)
    E(g, 'kabin', kutu(1.35, 1.62, 1.02, .07, 3).git(.50, 1.98, -.70), kat=1.2, aci=50); E(g, 'boya', kutu(1.42, .07, 1.08, .025, 2).git(.49, 2.81, -.70), kat=.5, aci=50)
    E(g, 'boya', yandan([(.55, 1.30), (.42, 1.62), (.78, 2.15), (1.75, 4.05), (2.15, 4.52), (2.62, 4.72), (4.02, 4.52), (4.18, 4.30), (4.05, 4.12), (2.86, 4.20), (2.50, 4.02), (2.30, 3.70), (1.45, 1.95), (1.10, 1.35)], -.19, .19, .02, 2), kat=.65, aci=40); E(g, 'boya', yandan([(3.70, 4.30), (3.62, 4.62), (3.86, 4.78), (4.14, 4.55), (4.34, 4.15), (4.98, 2.02), (4.86, 1.86), (4.66, 1.90), (4.02, 3.70)], -.15, .15, .018, 2), kat=.7, aci=40)
    for z in (-.29, .29):
        piston(g, (1.12, 1.50), (2.10, 3.72), .078, z)
    piston(g, (2.62, 4.88), (3.84, 4.68), .072, 0); piston(g, (4.22, 4.30), (4.98, 2.36), .060, 0); E(g, 'demir', yandan([(4.92, 2.44), (5.04, 2.36), (4.98, 1.86), (4.86, 1.80)], -.12, .12, .01, 1), kat=.5)
    f = lambda q, r: (4.62 + r * math.cos(q), 1.36 + r * math.sin(q)); t = np.linspace(1.25, 5.35, 12); S = np.array([[(*f(q, .52 + .05 * math.sin(q)), z) for q in t] for z in (-.50, .50)]); E(g, 'kepce', isle(izg(S), kalinlik=.035), kat=.75, aci=50)
    for z in (-.50, .465):
        E(g, 'kepce', yandan([f(q, .50 + .05 * math.sin(q)) for q in t], z, z + .035, 0, 1), kat=.6)
    u = np.array(f(5.35, .50))
    for z in np.linspace(-.42, .42, 5):
        E(g, 'dis', kutu(.22, .05, .085, .012, 1).don('z', .72).git(u[0] + .06, u[1] + .06, z), kat=.9)
    E(g, 'demir', boru(np.array([[-1.25, 2.02, .75], [-1.25, 2.45, .75], [-1.32, 2.55, .75]]), .045, 10), kat=.5); ray = lambda P: E(g, 'demir', boru(np.array(P, float), .017, 6), kat=.4); ray([[-1.75, 2.05, 1.12], [-1.75, 2.42, 1.12], [-.15, 2.42, 1.12], [-.15, 2.05, 1.12]]); ray([[-1.0, 2.05, 1.12], [-1.0, 2.42, 1.12]]); ray([[1.02, 1.45, -.12], [1.10, 1.70, -.12], [1.10, 2.60, -.12], [1.02, 2.72, -.12]]); E(g, 'lamba', topla(*[kutu(.06, .10, .15, .012, 1).git(1.14, 2.90, z) for z in (-1.0, -.4)]), kat=1)


def cadir():
    """sınav çadırı: dört direkli, sivri tepeli branda"""
    g = 'cadir'; w = 1.95; L = []
    for k in np.linspace(0, 1, 9):
        q = np.array([(a * w * (1 - k), b * w * (1 - k)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); P = []
        for i in range(4):
            for u in np.linspace(0, 1, 7)[:-1]:
                c = q[i] + (q[(i + 1) % 4] - q[i]) * u; s = .10 * math.sin(PI * u) * (1 - k); P.append((c[0], 2.36 + 1.24 * k ** 1.75 - s * k * 1.4, c[1]))
        L.append(P)
    E(g, 'branda', isle(izg(np.array(L), kapali_u=True), kalinlik=.012), kat=.75, aci=30); U = np.array(L[0]); alt = U.copy(); alt[:, 1] -= .24 + .03 * np.sin(np.arange(24) * PI / 1.5); alt[:, [0, 2]] *= 1.004; E(g, 'etek', isle(izg(np.array([U, alt]), kapali_u=True), kalinlik=.008), kat=.8, aci=30)
    for x in (-w + .03, w - .03):
        for z in (-w + .03, w - .03):
            E(g, 'direk', cubuk([x, 0, z], [x, 2.38, z], .045), kat=.6); E(g, 'direk', kutu(.16, .012, .16, 0).git(x, .006, z), kat=.5)
    for z in (-w + .03, w - .03):
        E(g, 'direk', cubuk([-w, 2.30, z], [w, 2.30, z], .035), kat=.4); E(g, 'direk', cubuk([z, 2.30, -w], [z, 2.30, w], .035), kat=.4)


def masa_sandalye():
    g = 'sandalye'; n = 9; y = np.linspace(-1, 1, n); R = [(.215, .440, .205), (.20, .452, .212), (.06, .438, .205), (-.10, .432, .20), (-.175, .445, .20), (-.205, .49, .205), (-.235, .60, .212), (-.265, .74, .200), (-.285, .815, .165), (-.288, .828, .13)]; L = np.array([[(x - (.012 * (1 - q * q) if h > .5 else 0) + (.02 if h > .5 else 0) * abs(q) ** 2, h + .012 * q * q * (h < .5), w * q) for q in y] for x, h, w in R]); E(g, 'plastik', isle(izg(L), kalinlik=.008), kat=1.3, aci=50)
    for x, z, ex, ez in ((.18, -.185, .235, -.225), (.18, .185, .235, .225), (-.17, -.185, -.265, -.215), (-.17, .185, -.265, .215)):
        E(g, 'plastik', boru(np.array([[x, .44, z], [ex, 0, ez]]), 1, 4, kes=np.array([[.020, .020], [-.020, .020], [-.012, -.012], [.012, -.020]])), kat=.8)
    for s in (-1, 1):
        E(g, 'plastik', boru(egri([[.205, .43, s * .215], [.215, .56, s * .245], [.17, .635, s * .255], [-.05, .655, s * .255], [-.235, .67, s * .215]], 10), 1, 6, kes=superP(.024, .010, 3, 6)), kat=.8, aci=60)
    g = 'masa'; E(g, 'plastik', prizma(yuvarlakP(.80, .80, .09, 4), .028, .006, 2).don('z', -PI / 2).git(0, .73, 0), kat=1., aci=50)
    for a in (-1, 1):
        for b in (-1, 1):
            E(g, 'plastik', cubuk([a * .31, .70, b * .31], [a * .355, 0, b * .355], .05, .035), kat=.7)
        E(g, 'plastik', cubuk([a * .31, .685, -.31], [a * .31, .685, .31], .05, .02), kat=.5); E(g, 'plastik', cubuk([-.31, .685, a * .31], [.31, .685, a * .31], .05, .02), kat=.5)
    g = 'semsiye'; L = []
    for k in np.linspace(0, 1, 6):
        r = 1.42 * (1 - k); P = []
        for i in range(8):
            for u in (0, 1 / 3, 2 / 3):
                a0, a1 = i * PI / 4, (i + 1) * PI / 4; c = (1 - u) * np.array([math.cos(a0), math.sin(a0)]) + u * np.array([math.cos(a1), math.sin(a1)]); P.append((r * c[0], 2.02 + .50 * k ** .82 - .05 * math.sin(PI * u) * (1 - k), r * c[1]))
        L.append(P)
    E(g, 'bez', isle(izg(np.array(L), kapali_u=True), kalinlik=.010), kat=.7, aci=25); U = np.array(L[0]); alt = U - [0, .15, 0]; E(g, 'bez', isle(izg(np.array([U, alt]), kapali_u=True), kalinlik=.006), kat=.7); E(g, 'direk', boru(np.array([[0, 0, 0], [0, 2.58, 0]]), .022, 8), kat=.5); E(g, 'direk', cevir([(0, .07), (.05, .07), (.20, .05), (.24, .02), (.24, 0)], 18, 'y'), kat=.7)
    E(g, 'direk', topla(*[cubuk([0, 1.95, 0], [1.36 * math.cos(a), 2.0, 1.36 * math.sin(a)], .012) for a in np.arange(8) * PI / 4]), kat=.3)


def kulube():
    """bekçi kulübesi 1,6 x 1,6 m; kapısı +x'te"""
    g = 'kulube'; E(g, 'govde', kutu(1.60, 2.20, 1.60, .06, 3).git(0, 1.16, 0), kat=1., aci=50); E(g, 'cati', kutu(1.86, .13, 1.86, .05, 3).git(0, 2.31, 0), kat=.8, aci=50); E(g, 'kaide', kutu(1.52, .10, 1.52, 0).git(0, .05, 0), kat=.5); E(g, 'kol', kutu(.03, .025, .11, .006, 1).git(.825, 1.05, -.22), kat=1.5); E(g, 'kol', kutu(.05, .08, .26, .01, 1).git(.82, 2.10, 0), kat=1.2)


HEPSI = dict(pilon=pilon, kazici=kazici, cadir=cadir, masa=masa_sandalye, kulube=kulube, lamba=lamba, isik=isik, levha=levha_diregi, koni=koni_duba, bariyer=bariyerler, konteyner=konteyner, cop=cop, pano=pano, bank=bank, baba=baba, durak=durak, gunes=gunes, canak=canak, klima=klima, baca=baca, mantar=mantar, depo=depo, sogutma=sogutma, anten=anten)


# ---- boyama: renk, pürüz, metal; sonra leke, pas, toz ve ayrıntılar
GALV = ('#a0a6a8', .46, .72); KOYU = ('#363c40', .5, .15); SIYAH = ('#17191a', .48, 0)
SARI = ('#d2930f', .42, .05); BEYAZ = ('#e4e4df', .45, 0)
TABAN = {'pilon.demir': ('#9aa1a3', .45, .7), 'pilon.beton': ('#a9a59b', .95, 0), 'pilon.izolator': ('#5d3324', .16, 0), 'kazici.palet': ('#2f2c29', .72, .45), 'kazici.demir': ('#25282a', .6, .3), 'kazici.boya': SARI, 'kazici.mil': ('#d5d9db', .14, .95), 'kazici.agirlik': ('#33373a', .55, .1), 'kazici.kabin': SARI, 'kazici.kepce': ('#4a4238', .62, .55), 'kazici.dis': ('#8a8378', .4, .8), 'kazici.lamba': ('#e9e7dc', .15, 0),
         'cadir.branda': ('#e9e7df', .72, 0), 'cadir.etek': ('#e9e7df', .72, 0), 'cadir.direk': ('#c7cbcc', .4, .6), 'sandalye.plastik': BEYAZ, 'masa.plastik': BEYAZ, 'semsiye.bez': ('#b4342a', .85, 0), 'semsiye.direk': ('#d3d5d3', .4, .3), 'kulube.govde': ('#e2e3df', .4, 0), 'kulube.cati': ('#c4c8c6', .5, 0), 'kulube.kaide': ('#8d8a82', .9, 0), 'kulube.kol': ('#2a2d2f', .4, .3),
         'lamba.govde': GALV, 'lamba.ust': GALV, 'lamba.taban': ('#8d9294', .55, .7), 'lamba.civata': ('#84898a', .5, .8), 'lamba.kafa': ('#8b9194', .42, .35),
         'isikkafa.kutu': SIYAH, 'isikkafa.cember': ('#101112', .5, 0), 'isikkafa.siper': ('#131415', .62, 0), 'isikkafa.arka': SIYAH, 'isikkafa.levha': ('#141516', .55, 0), 'isikkafa.kol': GALV, 'isikdirek.boru': KOYU, 'isikdirek.taban': GALV, 'isikdirek.buton': ('#dba91a', .45, 0), 'isikdirek.dugme': ('#c5cacc', .3, .8), 'isikmast.boru': KOYU, 'isikmast.taban': GALV, 'isikkiris.boru': KOYU,
         'levhad.boru': ('#aab0b2', .4, .75), 'levhar.ray': ('#b1b6b8', .42, .75), 'levhar.kelepce': ('#a3a9ab', .42, .75), 'koni.taban': ('#c8411b', .62, 0), 'koni.govde': ('#e2501b', .5, 0), 'duba.taban': ('#1d1d1e', .8, 0), 'duba.govde': ('#cc3a19', .48, 0), 'beton.govde': ('#cbc8be', .92, 0), 'subar.govde': ('#e4e2da', .55, 0), 'subar.kapak': ('#3a3c3d', .6, 0),
         'konteyner.govde': ('#979d9e', .5, .55), 'konteyner.kenar': ('#8b9192', .5, .6), 'konteyner.nervur': ('#8f9596', .5, .55), 'konteyner.kapak': ('#9ca2a3', .48, .55), 'konteyner.tutamak': ('#7f8586', .45, .7), 'konteyner.teker': ('#1a1b1c', .85, 0), 'konteyner.catal': ('#7c8283', .5, .7), 'cop.govde': ('#4a5457', .5, .2), 'cop.ic': ('#0b0c0c', .95, 0), 'cop.sapka': ('#4a5457', .5, .2), 'cop.kelepce': GALV,
         'pano.kaide': ('#9e9b93', .95, 0), 'pano.govde': ('#b7b9b2', .68, 0), 'pano.cati': ('#a6a8a2', .7, 0), 'pano.mandal': ('#2a2c2e', .5, .2), 'pano.mentese': ('#8f9390', .5, .5), 'bank.tahta': ('#8b5a34', .62, 0), 'bank.demir': ('#22272a', .5, .25), 'baba.boru': ('#3d4448', .48, .2), 'durak.demir': ('#3a4045', .45, .2), 'durak.cati': ('#a9aeb0', .5, .3), 'durak.tavan': ('#dfe1de', .7, 0), 'durak.alin': ('#30363b', .42, .1), 'durak.oturak': ('#8b6440', .6, 0), 'durak.pano': ('#2f353a', .4, .15), 'durak.pano_ayak': ('#34393d', .5, .2), 'durakcam.cam': ('#c8d8d6', .06, 0),
         'gunes.kasa': ('#a6abad', .42, .7), 'gunes.cam': ('#0e1622', .07, 0), 'gunes.depo': ('#d6d8d5', .45, .1), 'gunes.ayak': GALV, 'gunes.hortum': ('#1c1d1e', .9, 0), 'canak.canak': ('#c6c9c6', .55, .1), 'canak.kol': GALV, 'canak.lnb': ('#d6d3c7', .5, 0), 'canak.direk': GALV, 'klima.govde': ('#dcdbd2', .5, 0), 'klima.kapak': ('#d5d4cb', .52, 0), 'klima.izgara': ('#c9c8bf', .5, 0), 'klima.ayak': GALV, 'klima.boru': ('#cfccbf', .85, 0),
         'baca.govde': ('#d2cabb', .95, 0), 'baca.baslik': ('#a59f94', .95, 0), 'baca.pismis': ('#a45a3b', .85, 0), 'baca.sac': GALV, 'mantar.boru': GALV, 'mantar.sapka': GALV, 'depo.govde': ('#c4c8c9', .27, .92), 'depo.ayak': GALV, 'depo.boru': ('#2a5d8c', .6, 0), 'sogutma.taban': ('#6f7577', .6, .5), 'sogutma.govde': ('#c6c9c6', .5, .15), 'sogutma.halka': ('#1b1d1e', .6, 0), 'sogutma.pervane': ('#0c0d0e', .9, 0), 'sogutma.boru': ('#b7bbbb', .4, .5), 'anten.cubuk': ('#a3a8a9', .42, .7)}


def boya():
    for ad in K.adlar:
        renk, pu, me = TABAN[ad]; b = K.al(ad); b.taban(renk, pu, me); m = K.i_ad = b.i; x, y, z = b.x, b.y, b.z; h = K.adlar.index(ad) * 1.7
        if me > .4:                                           # galvaniz: benekli kristal, akıntı izi
            b.carp(.90 + .20 * fb(x + h, y, z, 26, 1, 2)); K.pu[m] = kis(K.pu[m] * (.85 + .35 * fb(x, y + h, z, 9, 4, 2)), .05, 1); s = g3(x * 1.0 + h, y * .10, z * 1.0, 22, 6); b.carp(1 - .22 * ys(s, .58, .85) * (np.abs(b.ny) < .6))
        else:
            b.carp(.93 + .14 * fb(x + h, y, z, 5, 2, 3))
    A = K.al
    # yere yakın toz ve çamur
    for ad in ('lamba.govde', 'lamba.taban', 'isikdirek.boru', 'isikdirek.taban', 'isikmast.boru', 'isikmast.taban', 'koni.taban', 'koni.govde', 'duba.taban', 'duba.govde', 'beton.govde', 'subar.govde', 'konteyner.govde', 'konteyner.teker', 'konteyner.catal', 'konteyner.nervur', 'pano.kaide', 'pano.govde', 'bank.demir', 'baba.boru', 'durak.demir', 'durak.pano_ayak', 'durak.pano'):
        b = A(ad); k = np.exp(-b.y / .16) * (.35 + .9 * fb(b.x, b.y * .5, b.z, 9, 3)); b.sur(kis(k, 0, .8) - .5 + 0, None); K.c[b.i] += (np.array(lin('#8c8271'), np.float32) * .55 - K.c[b.i]) * kis(k * .75, 0, .7)[:, None]; K.pu[b.i] += (.95 - K.pu[b.i]) * kis(k, 0, .8); K.me[b.i] *= 1 - kis(k, 0, .8)
    pas = lambda b, s: b.sur(s * .02, '#6d3a1e', .9, 0, guc=.75)
    # sokak lambası: bakım kapağı, bağlantı kaynağı, LED penceresi, soğutma kanatları
    b = A('lamba.govde'); a = np.arctan2(b.z, -b.x) * .095; k = Kutu(a, b.y, -.048, .56, .048, .98, .014); b.oluk(k, .002, .002, .35); b.sur(Daire(a, b.y, 0, .92, .008), '#4c5052', .5, .6); b.oluk(b.y - 2.35, .004, -.002, .8)
    b = A('lamba.taban'); pas(b, fb(b.x, b.y, b.z, 14, 5) - .62)
    b = A('lamba.kafa'); alt = b.ny < -.45; p = en_az(Kutu(b.x, b.z, 1.605, -.098, 2.075, .098, .02), np.where(alt, 1., -1.)); b.sur(p, '#565c60', .12, 0); u, v = (b.x - 1.63) / .042, (b.z + .084) / .042; b.sur(en_az(.012 - np.hypot(u % 1 - .5, v % 1 - .5) * .042, p - .012), '#f3ecc8', .2, 0); ust = (b.ny > .3) & (b.x > 1.62) & (b.x < 2.08); b.oluk(np.where(ust, ((b.x / .034) % 1 - .5) * .034, 1), .004, .004, .5)
    # trafik ışığı: beyaz çerçeveli siyah levha, kapak derzleri
    b = A('isikkafa.levha'); on = np.where(b.nx < -.4, 1., -1.); b.sur(en_az(Kutu(b.z, b.y, -.268, -.588, .268, .588, .058), -Kutu(b.z, b.y, -.232, -.552, .232, .552, .03), on), '#e9e8e2', .35, 0)
    b = A('isikkafa.kutu'); [b.oluk(Kutu(b.z, b.y, -.136, i * .3 - .133, .136, i * .3 + .133, .03), .0015, .0015, .5) for i in (-1, 0, 1)]
    b = A('isikkafa.siper'); ic = b.nx * 0 + (b.y - np.round(b.y / .3) * .3) * b.ny + b.z * b.nz < 0; b.carp(np.where(ic, .6, 1.))
    b = A('isikdirek.buton'); o = np.where(b.nx < -.4, 1., -1.); b.oluk(Kutu(b.z, b.y, -.044, .966, .044, 1.154, .012), .0015, .001, .5); b.sur(en_az(Kutu(b.z, b.y, -.034, 1.095, .034, 1.142, .004), o), '#1c1d1e', .4, 0); b.sur(en_az(Yazi(b.z, b.y, 'BAS', 0, 1.119, .026), o), '#f2f0e6', .4, 0)
    # koni ve duba: yansıtıcı kuşaklar, sürtünme izleri
    b = A('koni.govde')
    for y0, y1 in ((.245, .395), (.465, .575)):
        b.sur(en_az(b.y - y0, y1 - b.y), '#ebe9e0', .32, 0)
    s = fb(b.x, b.y * .6, b.z, 30, 7, 2); b.sur((s - .66) * .02, '#3b3431', .8, 0, guc=.45)
    b = A('duba.govde')
    for y0 in (.52, .68, .84):
        b.sur(en_az(b.y - y0 + .0375, y0 + .0375 - b.y), '#efeee8', .3, 0)
    b.oluk(b.y - .4, .002, .001, .7); s = fb(b.x, b.y * .5, b.z, 34, 8, 2); b.sur((s - .67) * .02, '#2f2a28', .8, 0, guc=.45)
    # beton bariyer: yarısı sarı yarısı ak boya, kopuk köşeler, çatal yuvaları, akıntı
    b = A('beton.govde'); n = fb(b.x, b.y, b.z, 6, 9, 4); b.sur(-b.x + .004 * np.sin(b.y * 60), '#cba44f', .85, 0); b.carp(.84 + .3 * n); kopuk = fb(b.x, b.y, b.z, 15, 12, 3) - .655 - .05 * np.minimum(1, np.minimum(np.abs(b.y - .36), np.abs(.93 - b.y)) / .05); b.sur(kopuk * .06, '#a39d90', .95, 0, yuk=-.003, pah=.006); b.sur((kopuk - .06) * .06, '#857f73', .97, 0, yuk=-.003, pah=.006); b.sur((fb(b.x, b.y * 3, b.z, 21, 13, 3) - .66) * .03, '#7f796c', .95, 0, guc=.45); yan = np.where(np.abs(b.nz) > .5, 1., -1.)
    for u in (-.42, .42):
        b.sur(en_az(Kutu(b.x, b.y, u - .15, -.05, u + .15, .085, .01), yan), '#1b1a18', .95, 0)
    s = g3(b.x, b.y * .07, b.z, 24, 14); b.carp(1 - .35 * ys(s, .55, .9) * ys(b.y, .0, .9)); b.oluk(b.x, .003, .002, .5)
    # plastik bariyer: kalıp izi, sürtme, delikler
    b = A('subar.govde'); b.oluk(b.z, .002, -.001, .85); s = fb(b.x, b.y * 2, b.z, 13, 15, 3); b.sur((s - .62) * .03, '#8f8a80', .8, 0, guc=.5); b.sur(en_az(Kutu(b.x, b.y, -.42, .30, .42, .44, .03), np.where(np.abs(b.nz) > .5, 1., -1.)), None, yuk=-.004, pah=.01)
    for u in (-.3, .3):
        b.sur(en_az(Kutu(b.x, b.y, u - .1, -.05, u + .1, .07, .01), np.where(np.abs(b.nz) > .5, 1., -1.)), '#151515', .9, 0)
    # çöp konteyneri: pas, is, akıntı, kapak çizgileri
    for ad in ('konteyner.govde', 'konteyner.kapak', 'konteyner.nervur', 'konteyner.kenar'):
        b = A(ad); s = g3(b.x + 3, b.y * .14, b.z, 13, 17) * .6 + g3(b.x, b.y * .3, b.z, 31, 18) * .4; b.carp(1 - .42 * ys(s, .52, .82)); pas(b, fb(b.x, b.y * .6, b.z, 9, 19, 4) - .66 + .10 * np.exp(-np.abs(b.y - 1.18) / .05) + .06 * np.exp(-(b.y - .2) / .06))
    b = A('konteyner.kapak'); [b.oluk(b.x - u, .010, -.006, .9) for u in (-.45, 0, .45)]; b = A('konteyner.teker'); r = np.hypot(b.x - np.sign(b.x) * .5, b.y - .1); b.sur(.055 - r, '#8b8f90', .5, .6); b.oluk(r - .055, .004, .002, .4)
    # çöp kovası: delikli gövde
    b = A('cop.govde'); on = np.abs(b.ny) < .4; u = np.where(np.abs(b.nz) > np.abs(b.nx), b.x, b.z) / .026; v = b.y / .026; p = np.where(on & (b.y > .76) & (b.y < 1.06), .0065 - np.hypot((u + .5 * (np.floor(v) % 2)) % 1 - .5, v % 1 - .5) * .026, -1); b.sur(p, '#090a0a', .95, 0)
    # elektrik panosu: iki kapak, panjur, uyarı üçgeni, yırtık ilan artıkları
    b = A('pano.govde'); on = np.where(b.nx > .5, 1., -1.); [b.oluk(np.where(b.nx > .5, Kutu(b.z, b.y, s0, .20, s1, 1.27, .01), 1), .003, .004, .22) for s0, s1 in ((-.545, -.003), (.003, .545))]
    for z0 in (-.275, .275):
        for y0 in (.275, 1.165):
            k = en_az(Kutu(b.z, b.y, z0 - .15, y0 - .045, z0 + .15, y0 + .045, .004), on); b.sur(en_az(k, .008 - np.abs((b.y / .022) % 1 - .5) * .022), '#2b2c2b', .8, 0, yuk=-.003, pah=.004)
    U = np.array([(-.085, 0), (.085, 0), (0, .147)]) + [-.275, .86]; k = en_az(Cokgen(b.z, b.y, U), on); b.sur(k + .003, '#1b1b1a', .5, 0); b.sur(k - .009, '#e7bb1d', .45, 0); b.sur(en_az(Cizgi(b.z, b.y, [(-.262, .955), (-.288, .915), (-.268, .915), (-.280, .880)], .012), on), '#1b1b1a', .5, 0)
    for z0, y0, w, h_, c, t in ((.30, .84, .20, .28, '#d8d5c8', 31), (.20, .62, .14, .20, '#c7cdd0', 34), (-.36, .58, .21, .15, '#d9d2bb', 37)):
        k = en_az(Kutu(b.z, b.y, z0 - w / 2, y0 - h_ / 2, z0 + w / 2, y0 + h_ / 2, .002), on, (fb(b.x, b.y, b.z, 24, t, 3) - .47) * .12); b.sur(k, c, .85, 0, guc=.8)
    b.carp(1 - .25 * ys(g3(b.x, b.y * .1, b.z, 17, 21), .55, .85) * (np.abs(b.ny) < .5)); b = A('pano.kaide'); b.carp(.85 + .3 * fb(b.x, b.y, b.z, 12, 22, 4))
    # ahşap: damar, budak
    for ad in ('bank.tahta', 'durak.oturak'):
        b = A(ad); f = K.pno[b.i] * .37; w = fb(b.x * 1 + f, b.y + f, b.z * .06 + f, 34, 23, 3); d = np.sin((w * 9 + b.x * 30 + f * 9)) * .5 + .5; b.carp(.70 + .30 * w + .20 * d); b.carp(1 + .22 * (g3(f, f, 0 * f, 7, 24) - .5)); K.c[b.i] += (np.array(lin('#8f8878'), np.float32) - K.c[b.i]) * (.5 * ys(fb(b.x, b.y, b.z * .3, 7, 25), .5, .75))[:, None]
    b = A('baba.boru'); b.sur(en_az(b.y - .66, .745 - b.y), '#e6e3d6', .3, 0)
    # durak: yazı, afiş, çatı panelleri
    b = A('durak.alin'); on = np.where(b.nx > .5, 1., -1.); b.sur(en_az(Yazi(-b.z, b.y, 'DURAK', 0, 2.502, .092), on), '#f1f2ee', .4, 0); b.sur(en_az(.006 - np.abs(b.y - 2.428), on), '#c9a227', .4, 0); b = A('durak.cati'); [b.oluk(b.z - q, .004, .003, .5) for q in (-1.38, -.69, 0, .69, 1.38)]; b.carp(1 - .35 * fb(b.x, b.y, b.z, 3, 26, 4))
    b = A('durak.pano')
    for s in (-1, 1):
        o = np.where(b.nz * s > .5, 1., -1.); X, Y = (b.x + .10) * s, b.y - 1.16; k = en_az(Kutu(X, Y, -.53, -.85, .53, .85, .012), o); b.sur(k, '#dfe9ee', .12, 0); t = ys(Y + .25 * np.sin(X * 3.1), -.5, .55); K.c[b.i] += ((1 - t)[:, None] * np.array(lin('#1f6f8b')) + t[:, None] * np.array(lin('#bfe0e6')) - K.c[b.i]) * b.ort(k)[:, None]; b.sur(en_az(k, Daire(X, Y, .24, .42, .17)), '#f3c64a', .12, 0); b.sur(en_az(k, -.30 + .10 * np.sin(X * 6 + 1) - Y), '#2c5c43', .12, 0); b.sur(en_az(k, -.46 + .06 * np.sin(X * 9) - Y), '#1d4634', .12, 0); b.sur(en_az(k, Yazi(X, Y, 'KİRALIK', -.10, .09, .140)), '#ffffff', .12, 0); b.sur(en_az(k, Yazi(X, Y, 'REKLAM ALANI', -.02, -.09, .080)), '#ffffff', .12, 0); b.oluk(np.where(o > 0, Kutu(X, Y, -.545, -.865, .545, .865, .02), 1), .004, .004, .3)
    # güneş enerjisi: boru çizgileri, çerçeve; depo kuşakları
    b = A('gunes.cam'); b.sur(.010 - np.abs((b.z / .098) % 1 - .5) * .098, '#16202f', .10, 0); b.carp(1 + .5 * fb(b.x, b.y, b.z, 2, 27)[:]); b.sur((fb(b.x, b.y, b.z, 6, 28, 4) - .55) * .05, '#57564f', .5, 0, guc=.35)
    b = A('gunes.depo'); [b.oluk(b.z - q, .006, .003, .6) for q in (-.86, -.3, .3, .86)]; b.carp(1 - .3 * ys(g3(b.x, b.y * .3, b.z, 9, 29), .5, .85)); pas(b, fb(b.x, b.y, b.z, 8, 30, 4) - .72)
    b = A('canak.canak'); r = np.hypot(b.y - 1.22, b.z); pas(b, fb(b.x, b.y, b.z, 11, 32, 4) - .72 + .12 * np.exp(-r / .05)); b.carp(1 - .25 * ys(g3(b.x, b.y * .2, b.z, 15, 33), .55, .85))
    # klima: pervane ızgarası, yan panjur, etiket
    b = A('klima.govde'); on = np.where(b.nx > .5, 1., -1.); r = np.hypot(b.z + .115, b.y - .285); a = np.arctan2(b.y - .285, b.z + .115); k = en_az(.208 - r, on); b.sur(k, '#1a1c1d', .8, 0); q = np.where((a * 3 / (2 * PI) + r * 1.6) % 1 < .62, 1, 0) * (r > .05); K.c[b.i] += (np.array(lin('#4a4d4f')) - K.c[b.i]) * (b.ort(k) * q * .8)[:, None]; b.sur(en_az(k, .055 - r), '#35383a', .6, 0); b.sur(en_az(k + .004, .0028 - np.abs((r / .0165) % 1 - .5) * .0165), '#c8c7be', .45, .1, guc=.9); b.sur(en_az(k, .004 - np.abs((a * 4 / PI) % 1 - .5) * PI / 4 * r), '#c8c7be', .45, .1, guc=.9); b.oluk(np.where(b.nx > .5, b.z - .155, 1), .003, .003, .35)
    b.sur(en_az(Kutu(b.z, b.y, .22, .41, .34, .50, .004), on), '#e9eef0', .4, 0); b.sur(en_az(Kutu(b.z, b.y, .22, .478, .34, .50, .002), on), '#3a78ab', .4, 0); yan = np.where(np.abs(b.nz) > .5, 1., -1.); b.sur(en_az(yan, Kutu(b.x, b.y, .13, .07, .32, .49, .005), .007 - np.abs((b.y / .021) % 1 - .5) * .021), '#33363a', .8, 0, yuk=-.003, pah=.004)
    for ad in ('klima.govde', 'klima.kapak', 'klima.boru'):
        b = A(ad); b.carp(1 - .30 * ys(g3(b.x, b.y * .25, b.z, 14, 35), .52, .85)); pas(b, fb(b.x, b.y, b.z, 14, 36, 4) - .74 + .10 * np.exp(-b.y / .04))
    # baca: dökülmüş sıva altından tuğla, is
    b = A('baca.govde'); yan = np.abs(b.nz) > .5; u = np.where(yan, b.x, b.z); s = np.floor(b.y / .072); du = (u / .205 + .5 * (s % 2)) % 1; dv = (b.y / .072) % 1; t = np.minimum(np.minimum(du, 1 - du) * .205, np.minimum(dv, 1 - dv) * .072) - .006; ac = (fb(b.x, b.y, b.z, 4.5, 38, 4) - .585 + .10 * np.exp(-b.y / .3)) * .12; no = g3(np.floor(u / .205 + .5 * (s % 2)) * 1.7, s * 2.3, yan * 5., 1., 39); b.sur(ac, '#8f8a80', .97, 0, yuk=-.006, pah=.008); K.c[b.i] += ((np.array(lin('#8f4a31'))[None] * (.75 + .6 * no)[:, None]) - K.c[b.i]) * (b.ort(ac) * b.ort(t))[:, None]; K.k[b.i] += .004 * b.ort(ac) * b.ort(t)
    for ad in ('baca.govde', 'baca.baslik', 'baca.pismis', 'baca.sac'):
        b = A(ad); b.carp(1 - .34 * ys(g3(b.x, b.y * .16, b.z, 10, 41), .48, .85)); b.carp(1 - .55 * ys(b.y, 1.55, 1.82) * fb(b.x, b.y, b.z, 9, 42))
    b = A('depo.govde'); [b.oluk(b.y - q, .004, .002, .7) for q in (.43, 1.47)]; b.carp(1 - .18 * ys(g3(b.x, b.y * .1, b.z, 12, 43), .5, .85))
    # soğutma grubu: yan petek, panel derzleri, pervane
    b = A('sogutma.govde'); yan = np.abs(b.ny) < .5; u = np.where(np.abs(b.nz) > .5, b.x, b.z); w = np.where(np.abs(b.nz) > .5, 1.30, .70)
    for a0, a1 in ((-.95, -.05), (.05, .95)):
        k = np.where(yan & (np.abs(b.nz) > .5), Kutu(b.x, b.y, a0 * 1.24, .30, a1 * 1.24, 1.42, .01), -1); b.sur(k, '#2c2f31', .7, .3); b.sur(en_az(k - .004, .006 - np.abs((b.x / .024) % 1 - .5) * .024), '#7f8688', .5, .6, guc=.8); b.oluk(np.where(yan, k, 1), .004, .003, .4)
    b.oluk(np.where(yan, u, 1), .003, .002, .4); b.oluk(np.where(yan, np.abs(u) - w + .02, 1), .003, .002, .5); b.carp(1 - .25 * ys(g3(b.x, b.y * .15, b.z, 9, 45), .5, .85)); b = A('sogutma.pervane'); X = b.x - np.sign(b.x) * .65; r = np.hypot(X, b.z); a = np.arctan2(b.z, X); q = (a * 5 / (2 * PI) + r * 1.2) % 1; b.sur(np.where(r > .10, .30 - np.abs(q - .5), -1) * r * 1.2, '#5d6366', .5, .2); b.sur(.11 - r, '#777d80', .45, .3); b.sur(.003 - np.abs((r / .038) % 1 - .5) * .038, '#a5abad', .45, .6)


def boya2():
    A = K.al; pas = lambda b, s: b.sur(s * .02, '#6d3a1e', .9, 0, guc=.75); camur = '#8d7a5e'
    # kazıcı: çamur, sürtünme, panjur, camlar, siyah-sarı ikaz çizgileri
    for ad in ('palet', 'demir', 'boya', 'agirlik', 'kabin', 'kepce'):
        b = A('kazici.' + ad); k = np.exp(-b.y / (.55 if ad in ('palet', 'demir') else .5)) * (.25 + 1.1 * fb(b.x, b.y, b.z, 4, 51, 4)); K.c[b.i] += (np.array(lin(camur), np.float32) * .7 - K.c[b.i]) * kis(k * 1.1, 0, .85)[:, None]; K.pu[b.i] += (.95 - K.pu[b.i]) * kis(k, 0, .8); K.me[b.i] *= 1 - kis(k, 0, .8); b.carp(.85 + .28 * fb(b.x, b.y, b.z, 3, 52, 3))
        if ad == 'boya':
            s = fb(b.x, b.y, b.z, 14, 53, 4); b.sur((s - .74) * .04, '#7a5a30', .8, .2, guc=.8); yan = np.abs(b.nz) > .5; g = Kutu(b.x, b.y, -1.72, 1.32, -.98, 1.90, .02); b.sur(np.where(yan & (b.y < 2.1) & (b.x < 0), en_az(g, .011 - np.abs((b.y / .05) % 1 - .5) * .05), -1), '#1d1c1a', .8, 0, yuk=-.004, pah=.005); b.oluk(np.where(yan & (b.y < 2.1) & (b.x < 0), Kutu(b.x, b.y, -1.80, 1.22, -.90, 1.98, .02), 1), .004, .004, .4); b.oluk(np.where(yan & (b.y < 2.1) & (b.x < 0), Kutu(b.x, b.y, -.82, 1.22, -.06, 1.98, .02), 1), .004, .004, .4)
    b = A('kazici.agirlik'); b.sur(np.where(b.nx < -.2, en_az(.055 - np.abs(((b.y + b.z) / .22) % 1 - .5) * .22, .10 - np.abs(b.y - 1.22)), -1), '#d2930f', .45, 0)
    b = A('kazici.kabin'); X, Y = b.x - .5, b.y - 1.98; cam = np.where(np.abs(b.nz) > .5, en_cok(Kutu(X, Y, -.60, -.14, .60, .72, .05), Kutu(X, Y, .02, -.68, .60, .72, .05)), np.where(np.abs(b.nx) > .5, Kutu(b.z + .70, Y, -.42, -.30, .42, .72, .05), -1)); b.sur(cam + .022, '#17191a', .7, 0); b.sur(cam, '#1b2a30', .05, 0); b.sur(en_az(cam, .012 - np.abs(np.where(np.abs(b.nz) > .5, X + .02, 1))), '#17191a', .6, 0)
    b = A('kazici.kepce'); s = fb(b.x, b.y * 2, b.z, 7, 55, 4); b.sur((s - .55) * .05, '#8b7c66', .9, .1, guc=.8); b.sur((.60 - np.abs(s - .5) * 9) * .01, '#a19b90', .35, .8, guc=.5); b = A('kazici.palet'); b.sur((fb(b.x, b.y, b.z, 9, 56, 3) - .5) * .05, '#8a785d', .95, 0, guc=.8)
    # çadır: dikiş, kırışık, kir
    for ad in ('cadir.branda', 'cadir.etek'):
        b = A(ad); K.k[b.i] += .006 * (fb(b.x * 1.3, b.y * 4, b.z * 1.3, 2.2, 57, 3) - .5); b.carp(.90 + .14 * fb(b.x, b.y, b.z, 3, 58, 4)); b.oluk(np.minimum(np.abs(np.abs(b.x) - np.abs(b.z)), 1), .008, .002, .82)
    b = A('cadir.etek'); b.sur(.012 - np.abs(b.y - 2.17), '#b3392c', .75, 0)
    # plastik: güneşte sararma, çizik
    for ad in ('sandalye.plastik', 'masa.plastik'):
        b = A(ad); b.carp(.90 + .13 * fb(b.x, b.y, b.z, 12, 60, 3)); b.sur((fb(b.x, b.y, b.z * .3, 40, 61, 2) - .70) * .02, '#a7a294', .7, 0, guc=.4)
    b = A('sandalye.plastik'); arka = (b.y > .53) & (b.x < -.16) & (np.abs(b.z) < .155); b.sur(np.where(arka & (b.y < .755), .0085 - np.abs((b.z / .042) % 1 - .5) * .042, -1), '#4a4a47', .8, 0)
    b = A('semsiye.bez'); a = np.arctan2(b.z, b.x) / (PI / 4); b.sur(np.where(np.floor(a) % 2 == 0, 1., -1.) * np.minimum(a % 1, 1 - a % 1) * .5, '#e8e3d6', .85, 0); b.carp(.88 + .2 * fb(b.x, b.y, b.z, 4, 62, 3)); b.oluk(np.minimum(a % 1, 1 - a % 1) * np.hypot(b.x, b.z) * .78, .006, .002, .75)
    # kulübe: üç yanda pencere, önde camlı kapı, altta kuşak
    b = A('kulube.govde'); yan = np.abs(b.nz) > .5; u = np.where(yan, b.x, b.z); dik = np.abs(b.ny) < .4; on = b.nx > .5; p = np.where(dik & ~on, Kutu(u, b.y, -.60, 1.02, .60, 1.96, .05), -1); kapi = np.where(on, Kutu(b.z, b.y, -.40, .16, .40, 2.06, .02), 1); kc = np.where(on, Kutu(b.z, b.y, -.30, 1.02, .30, 1.94, .04), -1); b.oluk(kapi, .005, .005, .3)
    for q in (p, kc):
        b.sur(q + .035, '#24282b', .6, 0); b.sur(q, '#1f3036', .06, 0)
    b.sur(np.where(dik & ~on, en_az(p, .010 - np.abs(u)), -1), '#24282b', .6, 0); b.sur(np.where(dik, .09 - np.abs(b.y - .62), -1), '#2d5f8f', .45, 0); b.carp(1 - .25 * np.exp(-b.y / .25) * fb(b.x, b.y, b.z, 7, 63, 3)); b.carp(1 - .2 * ys(g3(b.x, b.y * .12, b.z, 16, 64), .55, .9))


def isik_ver():
    """gece ışık saçan yerler (cevre/esya_m.webp'nin kırmızı kanalı)"""
    A = K.al; T = K.ta; T[:] = 0; b = A('lamba.kafa'); T[b.i] = b.ort(np.where(b.ny < -.45, Kutu(b.x, b.z, 1.605, -.098, 2.075, .098, .02), -1.)); b = A('durak.pano'); T[b.i] = .55 * b.ort(np.where(np.abs(b.nz) > .5, Kutu(b.x + .10, b.y - 1.16, -.53, -.85, .53, .85, .012), -1.)); b = A('durak.alin'); T[b.i] = .8 * b.ort(np.where(b.nx > .5, Yazi(-b.z, b.y, 'DURAK', 0, 2.502, .092), -1.))


def golge_pisir(n, ornek):
    """yumuşak gölge: her eşya ayrı yerde, yerde duranlar zemin, klima duvar önünde"""
    s = temizle(); s.world.light_settings.distance = 1.6; s.cycles.samples = ornek; P0 = K.P; K.P = P0 + (K.grup[:, None, None] * np.array([40., 0, 0])); o = K.nesne(); K.P = P0
    for i, g in enumerate(K.gruplar):
        x = 40. * i
        if g == 'klima':
            orgu('d', B(np.array([[x, -4, -4], [x, 4, -4], [x, 4, 4], [x, -4, 4]], float)), [(0, 1, 2, 3)])
        elif g not in HAVADA:
            orgu('z', B(np.array([[x - 6, 0, -6], [x - 6, 0, 6], [x + 6, 0, 6], [x + 6, 0, -6]], float)), [(0, 1, 2, 3)])
    h = bpy.data.images.new('g', n, n, float_buffer=True); h.colorspace_settings.name = 'Non-Color'; m = bpy.data.materials.new('g'); t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeTexImage'); e.image = h; t.nodes.active = e; b = t.nodes.new('ShaderNodeBsdfDiffuse'); q = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(b.outputs[0], q.inputs[0]); o.data.materials.append(m)
    for k in s.objects:
        k.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', margin=0, use_clear=True); A = np.zeros(n * n * 4, np.float32); h.pixels.foreach_get(A); A = A.reshape(n, n, 4)[..., 0]; k = K.N // n; dolu = K.dolu[k // 2::k, k // 2::k]; i = distance_transform_edt(~dolu, return_distances=False, return_indices=True); A = A[i[0], i[1]]; return cv2.resize(cv2.GaussianBlur(A, (0, 0), .7), (K.N, K.N), interpolation=cv2.INTER_LINEAR)


def renk_resmi(ao):
    n = K.normal(1.); c = K.yay(K.c) * K.oy[..., None] * (.25 + .75 * ao[..., None]) ** 1.0; return kis(c, 0, 1), n


def onizle(adlar, w=1100, h=620, ornek=40):
    """boyanmış eşyaların yan yana çekimi"""
    s = temizle(); s.view_settings.view_transform = 'Standard'; s.view_settings.exposure = .2; s.cycles.samples = ornek; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'; x = 0.; P0 = K.P.copy(); sec = [i for i, g in enumerate(K.gruplar) if not adlar or g in adlar]; yer = {}
    t = np.isin(K.grup, sec); L = []
    for i in sec:
        q = P0[K.grup == i].reshape(-1, 3); a, b = q.min(0), q.max(0); yer[i] = np.array([x - a[0], 0. if K.gruplar[i] not in ('isikkafa', 'levhar', 'isikkiris', 'klima') else .9 - a[1], 0]); x += b[0] - a[0] + .55; L.append((a, b))
    kay = np.array([yer.get(int(g), np.zeros(3)) for g in K.grup]); P, N_, UV = K.P, K.Nr, K.UV; K.P, K.Nr, K.UV = (P0 + kay[:, None])[t], N_[t], UV[t]; o = K.nesne(); K.P, K.Nr, K.UV = P, N_, UV; ust = max(b[1] for _, b in L)

    def dok(a, ad):
        im = bpy.data.images.new(ad, K.N, K.N, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; a = a if a.ndim == 3 else np.dstack([a] * 3); im.pixels.foreach_set(np.concatenate([a, np.ones((K.N, K.N, 1))], -1).astype(np.float32).ravel()); q = tr.nodes.new('ShaderNodeTexImage'); q.image = im; return q
    c, n = renk_resmi(np.ones((K.N, K.N), np.float32)); m = bpy.data.materials.new('m'); tr = m.node_tree; tr.nodes.clear(); b = tr.nodes.new('ShaderNodeBsdfPrincipled'); q = tr.nodes.new('ShaderNodeOutputMaterial'); tr.links.new(b.outputs[0], q.inputs[0]); tr.links.new(dok(c, 'c').outputs[0], b.inputs['Base Color']); tr.links.new(dok(K.yay(K.pu), 'r').outputs[0], b.inputs['Roughness']); tr.links.new(dok(K.yay(K.me), 'k').outputs[0], b.inputs['Metallic']); nm = tr.nodes.new('ShaderNodeNormalMap'); tr.links.new(dok(n * .5 + .5, 'n').outputs[0], nm.inputs['Color']); tr.links.new(nm.outputs[0], b.inputs['Normal']); o.data.materials.append(m)
    orgu('z', B(np.array([[-60, 0, -60], [-60, 0, 60], [60, 0, 60], [60, 0, -60]], float)), [(0, 1, 2, 3)], M_('#8d8a84')); g = bpy.data.lights.new('g', 'SUN'); g.energy = 3.2; g.angle = .01; q = bpy.data.objects.new('g', g); q.rotation_euler = (.75, .2, .5); s.collection.objects.link(q); s.world.node_tree.nodes['Background'].inputs[1].default_value = .75
    kam = bpy.data.cameras.new('k'); kam.type = 'PERSP'; kam.lens_unit = 'FOV'; kam.angle = math.radians(30); k = bpy.data.objects.new('k', kam); s.collection.objects.link(k); s.camera = k; hed = np.array([x / 2 - .3, ust * .47, 0]); boy = max(x * h / w * 1.02, ust * 1.12) if w > h else ust * 1.12; d = max(x * .5 / math.tan(math.radians(15)) * 1.06, ust * .56 / (math.tan(math.radians(15)) * h / w)); y = np.array([-.42, .34, .86]) if 'arka' in sys.argv else np.array([.42, .34, .86]); from mathutils import Vector
    p = hed + y / np.linalg.norm(y) * d; k.location = B(p).tolist(); k.rotation_euler = (Vector(B(hed).tolist()) - Vector(B(p).tolist())).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x, s.render.resolution_y = w, h; s.render.film_transparent = False; f = os.path.join(GECICI, 'esya_' + '_'.join(adlar or ['hepsi'])[:40] + '.png'); s.render.filepath = f; bpy.ops.render.render(write_still=True); print(f)


def M_(renk):
    m = bpy.data.materials.new('zemin'); t = m.node_tree; t.nodes.clear(); b = t.nodes.new('ShaderNodeBsdfDiffuse'); q = t.nodes.new('ShaderNodeOutputMaterial'); b.inputs[0].default_value = (*lin(renk), 1); t.links.new(b.outputs[0], q.inputs[0]); return m


if __name__ == '__main__':
    t = time.time(); A = [a for a in sys.argv[1:] if a not in ('bak', 'kaba', 'arka')]; temizle()
    for ad, f in HEPSI.items():
        if not A or ad in A:
            f()
    S = {}
    for q in K.L:
        S[q['grup']] = S.get(q['grup'], 0) + sum(len(f) - 2 for f in q['a'].F)
    print(S, sum(S.values()), flush=True); bak = 'bak' in sys.argv; K.hazirla(1024 if bak or 'kaba' in sys.argv else 2048, .0014); SEC = set(K.adlar); boya(); boya2(); isik_ver(); print('boya', round(time.time() - t, 1), flush=True)
    if bak:
        onizle(K.gruplar if A else [])
    else:
        kaba = 'kaba' in sys.argv; ao = golge_pisir(512 if kaba else 1024, 24 if kaba else 160); print('gölge', round(time.time() - t, 1), flush=True); c, n = renk_resmi(ao); kl = GECICI if kaba else os.path.join(KOK, 'cevre'); j, nk = K.aktar(None, {}, 2500); y_ = os.path.join(kl, 'esya.json'); json.dump(j, open(y_, 'w'), separators=(',', ':')); print('köşe', nk, 'json', os.path.getsize(y_) // 1024, 'KB'); yaz('esya.webp', srgb(c), 86, cevir=False, klasor=kl); yaz('esya_n.webp', n * .5 + .5, 84, cevir=False, klasor=kl); yaz('esya_m.webp', np.dstack([K.yay(K.ta), K.yay(K.pu), K.yay(K.me)]), 84, cevir=False, klasor=kl)
    print('bitti', round(time.time() - t, 1), 'sn')
