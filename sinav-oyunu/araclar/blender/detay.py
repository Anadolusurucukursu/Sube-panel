"""Sokağın ikinci eşya takımı: çit ve korkuluklar, oluklu sac perde, bahçe kapıları, bayrak ve projektör direkleri, trafo, şantiye makineleri, kamyonlar, budanmış bitkiler.
  python detay.py [bak|kaba] [adlar]     cevre/detay.json (ağlar), detay.webp (renk + yumuşak gölge), detay_n.webp (yüzey yönü), detay_m.webp (pürüz, metal)
Çit parçaları z boyunca 0'dan başlar, ön yüzü +x'tedir; oyunda uç uca dizilir ve yolun eğimine uyar. Marka, numara, plaka ve yazı yoktur."""
from esya import *
import esya

DK = []                     # boyama işlevleri
def boyar(f):
    DK.append(f); return f


def cita(P, w, h, y0=0.):
    """dik çıtalar: P [(z, üst y, eğim x)]"""
    return topla(*[cubuk([0, y0, z], [e, y, z], w, h) for z, y, e in P])


def disk(r, d, n, eksen='x'):
    return cevir([(0, -d / 2), (r, -d / 2), (r, d / 2), (0, d / 2)], n, eksen)


# ---- çit ve korkuluklar
def kivrik():
    """beton duvar üstünde ucu dışa kıvrık sivri çubuklar"""
    g = 'kivrik'; E(g, 'demir', topla(*[cubuk([0, y, 0], [0, y, 2.5], .016, .045) for y in (.14, .84)]), kat=.8)
    E(g, 'demir', topla(*[boru(np.array([[0, .02, z], [0, .90, z], [.055, 1.05, z], [.13, 1.14, z]]), lambda q: float(np.interp(q, [0, .66, .67, 1], [.0115, .0115, .011, .0025])), 4) for z in np.arange(20) * .125 + .0625]), kat=.7)
    E(g, 'direk', cubuk([0, 0, 0], [0, 1.22, 0], .075), kat=.9); E(g, 'direk', cevir([(0, .07), (.032, .05), (.044, .02), (.040, 0)], 8, 'y').git(0, 1.22, 0), kat=.9)


def halka():
    """iç içe geçmiş halkalı dövme demir"""
    g = 'halka'; E(g, 'demir', topla(*[cubuk([0, y, 0], [0, y, 2.0], .014, h) for y, h in ((.07, .045), (.30, .03), (.95, .03), (1.20, .045))]), kat=.8); L = []; t = np.arange(16) / 16 * 2 * PI
    for i in range(6):
        z = .167 + i * .333; L.append(boru(np.column_stack([0 * t + (.009 if i % 2 else -.009), .625 + .225 * np.sin(t), z + .225 * np.cos(t)]), 1, 4, kapali=True, kes=np.array([[.007, .010], [-.007, .010], [-.007, -.010], [.007, -.010]])))
    t = np.arange(10) / 10 * 2 * PI; L += [boru(np.column_stack([0 * t, 1.075 + .10 * np.sin(t), .125 + i * .25 + .10 * np.cos(t)]), 1, 4, kapali=True, kes=np.array([[.006, .008], [-.006, .008], [-.006, -.008], [.006, -.008]])) for i in range(8)]
    E(g, 'demir', topla(*L), kat=.8); E(g, 'demir', cita([(.02 + i * .1633, .30, 0) for i in range(12)], .012, .012, .07), kat=.6); E(g, 'demir', cubuk([0, 0, 0], [0, 1.32, 0], .06), kat=.8); E(g, 'demir', cevir([(0, .08), (.030, .062), (.042, .035), (.030, .008), (.038, 0)], 10, 'y').git(0, 1.32, 0), kat=.8)


def sivri():
    """taş ayaklar arasında sivri uçlu dik çubuklar"""
    g = 'sivri'; E(g, 'demir', topla(*[cubuk([0, y, 0], [0, y, 2.25], .014, .05) for y in (.16, 1.30)]), kat=.8); L = []
    for z in np.arange(20) * .1125 + .056:
        L += [cubuk([0, .02, z], [0, 1.50, z], .022), Ag([[-.017, 1.50, z - .017], [.017, 1.50, z - .017], [.017, 1.50, z + .017], [-.017, 1.50, z + .017], [0, 1.64, z]], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)][::1])]
    E(g, 'demir', topla(*L), kat=.7, yon='dis')
    g = 'tasayak'; E(g, 'tas', kutu(.55, 2.45, .55, .012, 1).git(0, 1.225, 0), kat=1.1); E(g, 'baslik', kutu(.66, .07, .66, .010, 1).git(0, 2.485, 0), kat=1.); E(g, 'baslik', kutu(.58, .06, .58, .008, 1).git(0, 2.55, 0), kat=.8); E(g, 'baslik', Ag([[-.27, 2.58, -.27], [.27, 2.58, -.27], [.27, 2.58, .27], [-.27, 2.58, .27], [0, 2.70, 0]], [(1, 0, 4), (2, 1, 4), (3, 2, 4), (0, 3, 4)]), kat=.8, yon='dis')
    g = 'panelk'; E(g, 'sac', kutu(.018, 1.42, 2.19, 0).git(0, .80, 1.125), kat=.8); E(g, 'demir', topla(*[cubuk([0, y, .02], [0, y, 2.23], .05, .05) for y in (.08, 1.53)], *[cubuk([0, .06, z], [0, 1.55, z], .05) for z in (.03, 2.22)]), kat=.7)


def siyahcit():
    """beyaz bahçe duvarının üstündeki siyah ferforje"""
    g = 'siyahcit'; E(g, 'demir', topla(*[cubuk([0, y, 0], [0, y, 2.25], .014, h) for y, h in ((.10, .04), (.80, .025), (.94, .04))]), kat=.8); L = []
    for i, z in enumerate(np.arange(18) * .125 + .0625):
        L.append(cubuk([0, 0, z], [0, 1.03 if i % 2 else 1.12, z], .016)); y = 1.03 if i % 2 else 1.12; L.append(Ag([[0, y - .01, z - .022], [.010, y + .02, z], [0, y - .01, z + .022], [-.010, y + .02, z], [0, y + .10, z]], [(1, 0, 4), (2, 1, 4), (3, 2, 4), (0, 3, 4)]))
    t = np.arange(8) / 8 * 2 * PI; L += [boru(np.column_stack([0 * t, .87 + .05 * np.sin(t), .125 + i * .25 + .05 * np.cos(t)]), .007, 3, kapali=True) for i in range(9)]; E(g, 'demir', topla(*L), kat=.7, yon='dis')


def tellicit():
    """koyu yeşil örtülü tel çit; tepesinde dikenli sarmal için eğik kollar"""
    g = 'yesiltel'; z = np.linspace(0, 2.5, 11); y = np.linspace(.10, 2.05, 7); r = np.random.default_rng(5); d = r.normal(size=(7, 11)) * .005; d[0] = d[-1] = 0; d[:, 0] = d[:, -1] = 0; P = np.stack([np.full((7, 11), .038) + d, np.repeat(y[:, None], 11, 1), np.repeat(z[None], 7, 0)], -1); a = izg(P); E(g, 'ortu', a, kat=1., yon=(9, 1, 1), aci=60); E(g, 'ortu', izg(P - [.004, 0, 0]), kat=.5, yon=(-9, 1, 1), aci=60)
    E(g, 'direk', boru(np.array([[0, 0, 0], [0, 2.10, 0], [.10, 2.34, 0]]), .030, 6), kat=.8); E(g, 'direk', topla(*[cubuk([.018, y, 0], [.018, y, 2.5], .012) for y in (.12, 1.08, 2.06)]), kat=.5)
    g = 'cimcit'; z = np.linspace(0, 2.0, 15); y = np.linspace(.04, 2.18, 15); d = r.random((15, 15)) * .05; dy = r.normal(size=(15, 15)) * .012; d[:, -1] = d[:, 0]; dy[:, -1] = dy[:, 0]; P = np.stack([.03 + d, y[:, None] + dy, np.repeat(z[None], 15, 0)], -1); E(g, 'cim', izg(P), kat=1.1, yon=(9, 1, 1), aci=80); E(g, 'arka', izg(np.stack([np.full((2, 2), -.01), [[.04, .04], [2.18, 2.18]], [[0, 2], [0, 2]]], -1)), kat=.4, yon=(-9, 1, 1)); E(g, 'ust', kutu(.07, .03, 2.0, .006, 1).git(.02, 2.19, 1.0), kat=.6); E(g, 'direk', cubuk([-.03, 0, 0], [-.03, 2.22, 0], .05), kat=.7)


def dikenli():
    """istinat duvarının tepesinde dışa eğik kollu dikenli tel ve koyu çubuklar"""
    g = 'dikenli'; E(g, 'demir', cubuk([0, 0, 0], [0, .92, 0], .055), kat=.8); E(g, 'demir', cubuk([0, .90, 0], [.34, 1.24, 0], .045), kat=.8); E(g, 'demir', topla(*[cubuk([0, y, 0], [0, y, 2.5], .014, .035) for y in (.10, .84)], cita([(z, .88, 0) for z in np.arange(1, 18) * .139], .016, .016, .02)), kat=.6)
    L = []
    for u in (.12, .52, .94):
        a = np.array([.34 * u, .90 + .34 * u, 0]); L.append(boru(np.array([a, a + [0, -.02, 1.25], a + [0, 0, 2.5]]), .0035, 3))
        for z in np.arange(1, 17) * .15:
            L.append(boru(np.array([a + [-.018, -.018, z], a + [.018, .018, z]]), .0025, 3))
    E(g, 'tel', topla(*L), kat=.4)


def duzensiz():
    """beton duvarın üstünde düzensiz lama demirler"""
    g = 'duzensiz'; r = np.random.default_rng(11); z = .06; P = []
    while z < 2.46:
        P.append((z, 1.02 + r.random() * .50, r.normal() * .03)); z += .11 + r.random() * .11
    E(g, 'demir', cita(P, .055, .010, .0), kat=.7); E(g, 'demir', topla(*[cubuk([-.012, y, 0], [-.012, y, 2.5], .012, .05) for y in (.20, .92)]), kat=.7); E(g, 'demir', cubuk([-.02, 0, 0], [-.02, 1.34, 0], .06), kat=.7)


def renklicit():
    """boyalı ahşap görünümlü bahçe çiti; rengi oyunda verilir"""
    g = 'renkli'; P = np.array([(-.037, 0), (.037, 0), (.037, .96), (0, 1.02), (-.037, .96)]); E(g, 'tahta', topla(*[prizma(P + [z, .02], .020, 0).git(.012) for z in np.arange(16) * .125 + .0625]), kat=.9); E(g, 'tahta', topla(*[cubuk([-.005, y, 0], [-.005, y, 2.0], .03, .06) for y in (.22, .78)]), kat=.7); E(g, 'tahta', cubuk([-.03, 0, 0], [-.03, 1.02, 0], .07), kat=.8)


def korkuluklar():
    g = 'yayacit'; b = lambda a, c, r, n=8: boru(np.array([a, c], float), r, n); E(g, 'demir', topla(b([0, 0, .03], [0, 1.02, .03], .024), b([0, 1.02, .01], [0, 1.02, 1.99], .024), b([0, .16, .03], [0, .16, 1.97], .018, 6), b([0, 0, 1.97], [0, 1.02, 1.97], .024)), kat=.9); E(g, 'demir', topla(*[b([0, .16, z], [0, 1.02, z], .0085, 5) for z in np.linspace(.15, 1.85, 14)]), kat=.6); E(g, 'demir', topla(*[kutu(.12, .010, .12, 0).git(0, .005, z) for z in (.03, 1.97)]), kat=.7)
    g = 'bejkork'; E(g, 'demir', topla(cubuk([0, 1.00, 0], [0, 1.00, 2.4], .075, .05), cubuk([0, .13, 0], [0, .13, 2.4], .05, .04), cubuk([0, .86, 0], [0, .86, 2.4], .03, .03)), kat=.9); E(g, 'demir', cita([(z, .98, 0) for z in np.arange(1, 17) * .1412], .028, .028, .13), kat=.7); E(g, 'demir', cubuk([0, 0, 0], [0, 1.06, 0], .10), kat=.9); E(g, 'demir', kutu(.13, .03, .13, .008, 1).git(0, 1.07, 0), kat=.9)
    g = 'borukork'; E(g, 'demir', topla(b([0, 0, 0], [0, .52, 0], .030), b([0, .50, 0], [0, .50, 2.5], .028), b([0, .27, 0], [0, .27, 2.5], .024)), kat=.9)
    g = 'paskork'; E(g, 'demir', topla(cubuk([-.02, 0, 0], [-.02, .95, 0], .05, .006), cubuk([0, 0, .022], [0, .95, .022], .006, .05), cubuk([.01, .90, 0], [.01, .90, 2.5], .008, .05), cubuk([.01, .48, 0], [.01, .47, 2.5], .008, .04)), kat=1.)


def sac_perde():
    """oluklu sac: iki levha üst üste biner, arkasında dikme ve kuşaklar. Rengi oyunda verilir"""
    for g, t in (('sac', 0), ('sacpas', 3)):
        r = np.random.default_rng(20 + t)
        for i in range(2):
            Z, X = [], []
            for k in range(6):
                for u, x in ((0, 0), (.055, 0), (.095, .034), (.150, .034)):
                    if k * .19 + u <= 1.03:
                        Z.append(k * .19 + u); X.append(x)
            Z = np.array(Z) - .015 + i * 1.0; Z = np.clip(Z, 0, 2.0) if i else np.clip(Z, 0, 2.0); y0, y1 = .03 + r.random() * .05, 2.14 + r.random() * .09; eg = (r.random() - .5) * .03; P = np.array([[(x + .004 * i + eg * (y - 1), y + .012 * math.sin(z * 5) * (y > 2), z) for x, z in zip(X, Z)] for y in (y0, 1.1, y1)]); E(g, 'levha', izg(P), kat=1., yon=(9, 1, 1), aci=20); E(g, 'levha', izg(P - [.003, 0, 0]), kat=.55, yon=(-9, 1, 1), aci=20)
        E(g, 'dikme', topla(cubuk([-.05, 0, 0], [-.05, 2.16, 0], .06), *[cubuk([-.03, y, 0], [-.03, y, 2.0], .04, .05) for y in (.45, 1.75)]), kat=.6)


def hoarding():
    """şantiye perdesi: düz levha, ince çerçeve, arkasında payandalar. Resmi oyunda önüne gelir"""
    g = 'perde'; E(g, 'levha', kutu(.024, 2.94, 2.47, .004, 1).git(0, 1.50, 1.25), kat=.8); E(g, 'cerceve', topla(cubuk([.004, 2.98, 0], [.004, 2.98, 2.5], .05, .045), cubuk([.004, .035, 0], [.004, .035, 2.5], .05, .06), cubuk([.0, .03, 0], [.0, 2.99, 0], .035, .045)), kat=.8); E(g, 'dikme', topla(cubuk([-.06, 0, 0], [-.06, 2.9, 0], .07), cubuk([-.09, 2.2, 0], [-1.15, .05, 0], .05), cubuk([-.05, 1.0, 0], [-.05, 1.0, 2.5], .05), cubuk([-.05, 2.2, 0], [-.05, 2.2, 2.5], .05)), kat=.5)


def kapilar():
    g = 'kapigri'; L = [cubuk([0, .13, 0], [0, .13, 6.0], .07, .12), cubuk([0, 1.82, 0], [0, 1.82, 6.0], .06, .07)] + [cubuk([0, .13, z], [0, 1.82, z], .06) for z in (.03, 2.0, 4.0, 5.97)] + [cubuk([0, .16, z], [0, 1.80, z], .034, .022) for z in np.arange(1, 47) * .1275]; E(g, 'demir', topla(*L), kat=.6); E(g, 'teker', topla(*[disk(.07, .04, 10, 'x').git(0, .07, z) for z in (.7, 5.3)]), kat=.8); E(g, 'ray', kutu(.05, .02, 7.2, 0).git(0, .01, 3.0), kat=.4); E(g, 'kilavuz', topla(cubuk([-.12, 0, 0], [-.12, 2.05, 0], .10), cubuk([.12, 0, 0], [.12, 2.05, 0], .10), cubuk([-.12, 2.02, 0], [.12, 2.02, 0], .10)), kat=.8)
    g = 'kapibar'; L = [cubuk([0, y, 0], [0, y, 3.0], .05, h) for y, h in ((.10, .10), (1.45, .06), (2.82, .08))] + [cubuk([0, .05, z], [0, 2.86, z], .07) for z in (.035, 2.965)] + [cubuk([0, .10, z], [0, 2.82, z], .035, .025) for z in np.arange(1, 25) * .12]; E(g, 'demir', topla(*L), kat=.6)
    g = 'kapisiyah'; E(g, 'sac', kutu(.03, 1.70, 1.93, .004, 1).git(0, .97, 1.0), kat=.8); E(g, 'sac', topla(*[kutu(.045, 1.62, .05, .006, 1).git(0, .97, z) for z in np.linspace(.17, 1.83, 11)]), kat=.6); E(g, 'demir', topla(*[cubuk([0, y, .02], [0, y, 1.98], .06, .06) for y in (.10, 1.85)], *[cubuk([0, .05, z], [0, 1.98, z], .07) for z in (.035, 1.965)], *[cubuk([0, 1.85, z], [0, 2.06 + .08 * math.sin((z - .1) / 1.8 * PI), z], .02) for z in np.linspace(.17, 1.83, 11)]), kat=.7)
    g = 'bariyerkol'; E(g, 'kutu', kutu(.34, 1.02, .30, .02, 2).git(0, .51, 0), kat=1.2); E(g, 'kapak', kutu(.38, .05, .34, .015, 2).git(0, 1.045, 0), kat=1.); E(g, 'kol', kutu(.045, .10, 4.1, .012, 1).git(.20, .93, 1.95), kat=1.); E(g, 'kapak', kutu(.10, .22, .30, .02, 1).git(.20, .93, -.05), kat=.8); E(g, 'kapak', cubuk([.20, 0, 3.92], [.20, .86, 3.92], .05), kat=.6)


# ---- kutular ve kaldırım
def kutular():
    g = 'trafo'; E(g, 'govde', kutu(2.10, 2.30, 2.70, .02, 2).git(0, 1.20, 0), kat=.9); E(g, 'cati', kutu(2.44, .13, 3.04, .02, 2).git(0, 2.41, 0), kat=.6); E(g, 'kaide', kutu(2.26, .14, 2.86, .015, 1).git(0, .06, 0), kat=.5)
    for z in (-.62, .62):
        E(g, 'kapi', kutu(.035, 1.92, 1.06, .006, 1).git(1.055, 1.12, z), kat=1.1); E(g, 'kol', kutu(.04, .15, .03, .008, 1).git(1.085, 1.12, z + (.42 if z < 0 else -.42)), kat=1.5)
    g = 'dolap'; E(g, 'govde', kutu(.44, 1.28, 1.24, .012, 2).git(0, .76, 0), kat=1.1); E(g, 'cati', kutu(.52, .05, 1.32, .014, 2).git(0, 1.425, 0), kat=.8); E(g, 'kaide', kutu(.46, .16, 1.28, .01, 1).git(0, .06, 0), kat=.7); E(g, 'kol', topla(*[kutu(.03, .13, .025, .006, 1).git(.232, .80, z) for z in (.05, -.05)]), kat=1.5)
    g = 'saksi'; E(g, 'govde', kutu(.60, .72, 1.40, .018, 2).git(0, .36, 0), kat=1.); E(g, 'toprak', izg(np.array([[(x, .67 + .02 * math.sin(x * 9 + z * 7), z) for z in np.linspace(-.65, .65, 6)] for x in (-.25, 0, .25)])), kat=.9, yon=(0, 9, 0))
    g = 'bbaba'; E(g, 'beton', cevir([(.0, 0), (.20, 0), (.20, .42), (.185, .50), (.13, .565), (.06, .59), (0, .595)], 14, 'y'), kat=1.1, aci=50)
    g = 'menhol'; E(g, 'beton', kutu(1.50, .07, 1.50, .012, 1).git(0, .025, 0), kat=.7); E(g, 'kapak', cevir([(0, .068), (.31, .068), (.33, .060)], 22, 'y'), kat=1.2)
    g = 'izgara'; E(g, 'demir', kutu(.50, .02, .62, .003, 1).git(0, .006, 0), kat=1.2)
    g = 'cukur'; r = np.random.default_rng(8); L = [kutu(.10, .10, 1.10, .008, 1).git(s * .55, .02, 0) for s in (-1, 1)] + [kutu(1.20, .10, .10, .008, 1).git(0, .02, s * .60) for s in (-1, 1)]; E(g, 'tas', topla(*L), kat=.9); X = np.linspace(-.51, .51, 8); E(g, 'toprak', izg(np.array([[(x, .012 + .05 * math.exp(-(x * x + z * z) / .1) + r.random() * .022, z) for z in np.linspace(-.56, .56, 8)] for x in X])), kat=1., yon=(0, 9, 0), aci=70)
    g = 'bank2'; E(g, 'beton', kutu(.50, .46, 1.90, .02, 2).git(0, .23, 0), kat=.8)


def direkler():
    g = 'projektor'; h = 14.6; E(g, 'boru', yolr([[0, 0, 0], [0, 1.2, 0], [0, 5, 0], [0, 10, 0], [0, h, 0]], [.19, .18, .15, .115, .08], 12), kat=.32); E(g, 'boru', kutu(.56, .035, .56, .005, 1).git(0, .018, 0), kat=.5); t = np.arange(14) / 14 * 2 * PI; E(g, 'boru', boru(np.column_stack([.55 * np.cos(t), 0 * t + h - .35, .55 * np.sin(t)]), .026, 5, kapali=True), kat=.4); E(g, 'boru', topla(*[cubuk([0, h - .35, 0], [.55 * math.cos(a), h - .35, .55 * math.sin(a)], .04) for a in np.arange(4) * PI / 2]), kat=.4)
    for i in range(4):
        a = i * PI / 2 + PI / 4; q = lambda A: A.don('z', -.62).git(.70, h - .10, 0).don('y', a); E(g, 'kafa', q(kutu(.16, .52, .60, .02, 1)), kat=.7); E(g, 'cam', q(kutu(.012, .42, .50, 0).git(.086)), kat=.8); E(g, 'boru', cubuk([.55 * math.cos(-a), h - .35, .55 * math.sin(-a)], [.70 * math.cos(-a), h - .12, .70 * math.sin(-a)], .05), kat=.4)
    g = 'kamera'; E(g, 'boru', yolr([[0, 0, 0], [0, 1.5, 0], [0, 6.0, 0]], [.085, .080, .058], 10), kat=.5); E(g, 'boru', cubuk([-.65, 5.6, 0], [.65, 5.6, 0], .06), kat=.6); E(g, 'boru', kutu(.34, .025, .34, .004, 1).git(0, .012, 0), kat=.6); E(g, 'kutu', kutu(.34, .52, .42, .015, 2).git(.20, 3.0, 0), kat=1.)
    for x, a in ((.55, .4), (-.55, 2.6)):
        E(g, 'kutu', kutu(.34, .12, .12, .02, 2).don('z', -.25).don('y', a).git(x, 5.74, 0), kat=1.1); E(g, 'cam', disk(.045, .01, 10, 'x').git(.176).don('z', -.25).don('y', a).git(x, 5.74, 0), kat=1.2)
    E(g, 'kutu', cevir([(0, 0), (.09, 0), (.11, .05), (.10, .14), (.05, .19), (0, .20)], 12, 'y').git(0, 6.0, 0), kat=1.)
    g = 'bayrakd'; E(g, 'boru', yolr([[0, 0, 0], [0, 4.5, 0], [0, 9.0, 0]], [.055, .046, .030], 9), kat=.5); E(g, 'boru', cevir([(0, .14), (.045, .11), (.06, .06), (.045, .015), (.025, 0)], 10, 'y').git(0, 9.0, 0), kat=.8); E(g, 'taban', kutu(.50, .22, .50, .02, 1).git(0, .08, 0), kat=.8)
    for g in ('bayrak', 'flama'):                       # 2,1 x 1,4 m; direk z = 0'da, rüzgârla dalgalanmış
        Z, Y = np.meshgrid(np.linspace(0, 2.1, 19), np.linspace(-1.4, 0, 9)); X = .16 * np.sin(Z * 3.1 + Y * .7) * (Z / 2.1) ** .6 + .05 * np.sin(Z * 7 + Y * 2.2) * (Z / 2.1); D = -.20 * (Z / 2.1) ** 1.6 - .04 * np.sin(Z * 3.1); uv = np.stack([Z, Y], -1); P = np.stack([X, Y + D, Z * .94], -1); E(g, 'bez', izg(P, uv=uv), kat=1.1, yon=(9, 0, 1), aci=80); E(g, 'bez', izg(P - [.004, 0, 0], uv=uv), kat=1.1, yon=(-9, 0, 1), aci=80)
    g = 'lambad'; E(g, 'boru', yolr([[0, .02, 0], [0, 1.3, 0], [0, 2.7, 0], [0, 6.0, 0], [0, 9.05, 0], [0, 9.10, 0]], [.092, .088, .082, .066, .050, .030], 9), kat=.62); E(g, 'boru', kutu(.34, .026, .34, .004, 1).git(0, .013, 0), kat=.9); E(g, 'boru', boru(np.array([[-.02, 8.96, 0], [1.34, 9.49, 0]]), .030, 7), kat=.5)      # düz konik direk, yukarı kalkık kısa kol, uzun yassı LED armatür
    L = []
    for x, w, h in ((1.20, .042, .036), (1.33, .060, .042), (1.42, .118, .048), (1.60, .134, .050), (1.98, .130, .044), (2.10, .080, .026)):
        p = superP(w, h, 3.2, 12); L.append(np.column_stack([np.full(12, x), 9.462 + (x - 1.27) * .17 + np.maximum(p[:, 1], -.030), p[:, 0]]))
    E(g, 'kafa', topla(izg(np.array(L), kapali_u=True), Ag(np.array(L[-1]), [tuple(range(12))], [np.array(L[-1])[:, [2, 1]]])), kat=1.1, aci=50); E(g, 'cam', kutu(.46, .010, .19, .003, 1).don('z', math.atan(.17)).git(1.74, 9.462 + .47 * .17 - .034, 0), kat=1.1); E(g, 'kafa', topla(*[kutu(.36, .022, .008, 0).don('z', math.atan(.17)).git(1.72, 9.462 + .45 * .17 + .055, z) for z in np.linspace(-.075, .075, 6)]), kat=.8)
    g = 'mono'; E(g, 'boru', yolr([[0, 0, 0], [0, 7.2, 0]], [.34, .30], 16), kat=.35); E(g, 'boru', kutu(.95, .06, .95, .008, 1).git(0, .03, 0), kat=.4); E(g, 'kasa', kutu(.42, 4.0, 8.0, .02, 1).git(0, 9.0, 0), kat=.30); E(g, 'kafes', topla(*[cubuk([-.24, 7.05, z], [-.24, 10.95, z], .08) for z in np.linspace(-3.9, 3.9, 9)], *[cubuk([-.24, y, -4], [-.24, y, 4], .07) for y in (7.1, 9.0, 10.9)], cubuk([0, 7.0, -4], [0, 7.0, 4], .26)), kat=.3); E(g, 'kafes', topla(*[kutu(.7, .03, .04, 0).git(.5, 6.9, z) for z in (-3, -1, 1, 3)], *[kutu(.12, .10, .34, .01, 1).git(.86, 6.95, z) for z in (-3, -1, 1, 3)]), kat=.6)


def elektrik():
    g = 'kafesd'; h = 9.6; f = lambda y: .30 - .19 * y / h; C = ((1, 1), (1, -1), (-1, -1), (-1, 1)); nk = lambda y, i: np.array([C[i % 4][0] * f(y), y, C[i % 4][1] * f(y)]); Z = np.array([0, 1.3, 2.5, 3.6, 4.6, 5.5, 6.3, 7.1, 7.9, 8.8, h])
    for i in range(4):
        E(g, 'demir', cubuk(nk(0, i), nk(h, i), .055), kat=.6); E(g, 'demir', topla(*[cubuk(nk(a, i + k % 2), nk(b, i + 1 - k % 2), .034, .008) for k, (a, b) in enumerate(zip(Z[:-1], Z[1:]))]), kat=.5)
    E(g, 'beton', kutu(.85, .34, .85, .02, 1).git(0, .08, 0), kat=.6); E(g, 'demir', topla(cubuk([0, h - .35, -1.15], [0, h - .35, 1.15], .09), cubuk([0, h - 1.25, -.85], [0, h - 1.25, .85], .08)), kat=.6); iz = lambda: cevir([(0, 0), (.03, 0), (.055, .03), (.03, .06), (.06, .10), (.03, .13), (.045, .17), (0, .19)], 9, 'y'); E(g, 'izolator', topla(*[iz().git(0, y, z) for y, z in ((h - .30, -1.08), (h - .30, 0), (h - .30, 1.08), (h - 1.21, -.78), (h - 1.21, .78))]), kat=1.2)
    g = 'ahsapd'; h = 8.6; E(g, 'agac', yolr([[0, 0, 0], [.02, 3, .01], [.03, 6, .03], [.03, h, .05]], [.15, .135, .115, .095], 9), kat=.7); E(g, 'agac', cevir([(0, .02), (.09, 0)], 9, 'y').git(.03, h, .05), kat=.6); E(g, 'agac', cubuk([.12, h - .45, -.95], [.12, h - .45, 1.05], .09, .11), kat=.7); E(g, 'demir', topla(cubuk([.12, h - .50, -.60], [.05, h - 1.15, .03], .03, .006), cubuk([.12, h - .50, .70], [.05, h - 1.15, .05], .03, .006)), kat=.6); E(g, 'izolator', topla(*[iz().git(.12, h - .40, z) for z in (-.88, -.35, .45, .98)]), kat=1.2)
    g = 'aynat'; E(g, 'boru', boru(np.array([[0, 0, 0], [0, 3.05, 0]], float), .038, 9), kat=.7); t = np.linspace(0, .40, 7); E(g, 'cam', cevir([(0, 0.)] + [(r, -.09 * (r / .4) ** 2) for r in t[1:]], 26, 'x').git(.17, 2.72, 0), kat=1.2, yon=(9, 2.7, 0), aci=60); E(g, 'cerceve', cevir([(.40, -.10), (.455, -.12), (.46, -.02), (.40, -.075)], 26, 'x').git(.17, 2.72, 0), kat=1., aci=50); E(g, 'cerceve', cevir([(0, -.17), (.30, -.16), (.455, -.12)], 26, 'x').git(.17, 2.72, 0), kat=.5, yon=(-9, 2.7, 0)); E(g, 'boru', cubuk([0, 2.72, 0], [.04, 2.72, 0], .07), kat=.7)
    g = 'isayak'; E(g, 'ayak', topla(cubuk([0, .05, -.55], [0, .05, .55], .06, .05), cubuk([-.42, .05, 0], [.42, .05, 0], .05, .06)), kat=.8); E(g, 'boru', cubuk([0, .04, 0], [0, 2.22, 0], .05), kat=1.2); E(g, 'lamba', cevir([(0, .17), (.05, .165), (.085, .13), (.09, .06), (.06, .01), (0, 0)], 12, 'y').git(0, 2.22, 0), kat=1.4); E(g, 'torba', topla(*[Ag(kutu(.34, .12, .22, .05, 2).V, kutu(.34, .12, .22, .05, 2).F).git(.18 * s, .10, .30 * s) for s in (-1, 1)]), kat=.9, aci=60)
    g = 'dirsek'; E(g, 'boru', yolr([[0, 0, 0], [0, 1.5, 0], [0, 7.6, 0]], [.20, .19, .155], 14), kat=.45); E(g, 'boru', kutu(.62, .04, .62, .006, 1).git(0, .02, 0), kat=.5); E(g, 'boru', topla(cubuk([0, 5.35, 0], [0, 5.35, 5.6], .13), cubuk([0, 7.15, 0], [0, 7.15, 5.6], .13), *[cubuk([0, 5.35, z], [0, 7.15, z], .07) for z in (1.0, 2.5, 4.0, 5.55)]), kat=.4)


# ---- şantiye
def gezer():
    """iki bacaklı köprülü vinç: açıklık z boyunca 18 m, boy 15 m"""
    g = 'gezer'; W, H = 9., 13.2
    for s in (-1, 1):
        for e in (-1, 1):
            E(g, 'boya', boru(np.array([[e * 3.1, .75, s * W], [e * .95, H, s * (W - .35)]]), 1, 4, kes=superP(.30, .38, 9, 4) if 0 else np.array([[.24, .30], [-.24, .30], [-.24, -.30], [.24, -.30]])), kat=.22)
        E(g, 'boya', kutu(7.0, .55, .60, .03, 1).git(0, .72, s * W), kat=.25); E(g, 'boya', cubuk([-2.1, 4.6, s * W * .99], [2.1, 4.6, s * W * .99], .28), kat=.25)
        for x in (-2.8, -1.8, 1.8, 2.8):
            E(g, 'teker', disk(.30, .18, 14, 'z').git(x, .32, s * W), kat=.5)
        L = [cubuk([.9 * e + 1.4, .9, s * (W + .42)], [.9 * e * .6 + .4, H, s * (W + .1)], .05) for e in (-.25, .25)] + [cubuk([1.4 - .06 * i - .22, .9 + i * .82, s * (W + .42 - .02 * i)], [1.4 - .06 * i + .22, .9 + i * .82, s * (W + .42 - .02 * i)], .03) for i in range(15)]; E(g, 'demir', topla(*L), kat=.2)
    for x in (-.95, .95):
        E(g, 'boya', kutu(.62, 1.35, 2 * W + 5.4, .03, 1).git(x, H + .75, 0), kat=.22)
    E(g, 'demir', topla(*[cubuk([-1.35, H + 2.4, z], [-1.35, H + 1.4, z], .05) for z in np.linspace(-11, 11, 15)], cubuk([-1.35, H + 2.4, -11], [-1.35, H + 2.4, 11], .05), cubuk([-1.35, H + 1.9, -11], [-1.35, H + 1.9, 11], .04)), kat=.2)
    for z in (-3.4, 4.6):
        E(g, 'kasa', kutu(2.5, .5, 1.9, .04, 1).git(0, H + 1.7, z), kat=.3); E(g, 'kasa', kutu(1.5, 1.1, 1.4, .05, 1).git(0, H + 2.3, z), kat=.35); E(g, 'kabin', kutu(1.3, 1.7, 1.3, .06, 2).git(1.95, H - .65, z), kat=.6); E(g, 'demir', topla(cubuk([0, H + 1.4, z - .25], [0, 7.2, z - .1], .03), cubuk([0, H + 1.4, z + .25], [0, 7.2, z + .1], .03)), kat=.2); E(g, 'kanca', kutu(.45, .7, .30, .05, 1).git(0, 6.9, z), kat=.5)


def fore():
    """fore kazık makinesi: paletli gövde, 19 m kule, burgu"""
    g = 'fore'
    for s in (-1, 1):
        t = np.linspace(-PI / 2, PI / 2, 7); H = np.array([(2.1 + .42 * math.cos(q), .46 + .42 * math.sin(q)) for q in t] + [(-2.1 - .42 * math.cos(q), .46 - .42 * math.sin(q)) for q in t]); E(g, 'palet', boru(np.column_stack([H, np.full(len(H), s * 1.35)]), 1, 4, kapali=True, kes=np.array([[.36, .03], [-.36, .03], [-.36, -.03], [.36, -.03]])), kat=.35, aci=25); E(g, 'demir', kutu(3.9, .42, .42, .04, 1).git(0, .47, s * 1.33), kat=.3)
        for x in (-2.08, -1.25, -.42, .42, 1.25, 2.08):
            r = .37 if abs(x) > 2 else .13; E(g, 'demir', disk(r, .34, 12, 'z').git(x, .46 if r > .2 else .20, s * 1.35), kat=.35)
    E(g, 'demir', kutu(2.4, .36, 2.2, .05, 1).git(0, .82, 0), kat=.3); E(g, 'boya', kutu(4.6, 1.25, 2.5, .08, 2).git(-1.1, 1.75, 0), kat=.45, aci=50); E(g, 'agirlik', kutu(.9, 1.35, 2.6, .10, 2).git(-3.5, 1.75, 0), kat=.45, aci=50); E(g, 'kabin', kutu(1.45, 1.65, 1.05, .08, 2).git(1.55, 2.05, -.98), kat=.8, aci=50); E(g, 'boya', kutu(1.7, .5, .9, .05, 1).git(-1.4, 2.6, .4), kat=.4)
    E(g, 'boya', kutu(.62, 18.2, .80, .03, 1).git(2.95, 10.2, 0), kat=.24); E(g, 'boya', topla(cubuk([1.1, 1.6, .55], [2.75, 6.6, .30], .26), cubuk([1.1, 1.6, -.55], [2.75, 6.6, -.30], .26), kutu(1.5, .7, 1.1, .05, 1).git(2.2, 1.35, 0)), kat=.35); E(g, 'boya', kutu(1.7, .7, 1.0, .06, 1).git(3.05, 19.6, 0), kat=.4)
    E(g, 'mil', boru(np.array([[3.75, 1.2, 0], [3.75, 19.2, 0]], float), .17, 10), kat=.25); E(g, 'boya', kutu(.95, 1.2, 1.15, .07, 1).git(3.6, 8.2, 0), kat=.5); E(g, 'demir', cevir([(0, 0), (.52, 0), (.55, .1), (.55, 1.7), (.42, 1.8), (0, 1.8)], 16, 'y').git(3.75, .35, 0), kat=.5); E(g, 'tel', topla(*[boru(np.array([[3.05, 19.9, z], [-2.0, 2.5, z]], float), .016, 4) for z in (-.2, .2)], boru(np.array([[3.75, 19.8, 0], [3.75, 19.2, 0]], float), .02, 4)), kat=.2)


def liftler():
    """cepheye bağlı direkli iskele (mastlı platform), 26 m"""
    g = 'mastlift'; h = 26.; C = ((1, 1), (1, -1), (-1, -1), (-1, 1)); nk = lambda y, i: np.array([C[i % 4][0] * .30, y, C[i % 4][1] * .30])
    for i in range(4):
        E(g, 'demir', cubuk(nk(0, i), nk(h, i), .06), kat=.25); E(g, 'demir', topla(*[cubuk(nk(k * 1.5, i + k % 2), nk(k * 1.5 + 1.5, i + 1 - k % 2), .035) for k in range(17)]), kat=.2)
    y = 11.4; E(g, 'boya', kutu(1.35, .14, 7.6, .01, 1).git(0, y, 0), kat=.4); E(g, 'demir', topla(*[cubuk([x, y, z], [x, y + 1.1, z], .04) for x in (-.65, .65) for z in np.linspace(-3.75, 3.75, 7)], *[cubuk([x, y + u, -3.75], [x, y + u, 3.75], .035) for x in (-.65, .65) for u in (.55, 1.1)], *[cubuk([-.65, y + u, z], [.65, y + u, z], .035) for z in (-3.75, 3.75) for u in (.55, 1.1)]), kat=.3); E(g, 'boya', kutu(1.0, 1.0, .9, .03, 1).git(0, y + .55, 0), kat=.5); E(g, 'beton', kutu(2.6, .35, 2.6, .02, 1).git(0, .15, 0), kat=.4)


def santiyelik():
    g = 'skont'; E(g, 'govde', kutu(2.36, 2.42, 5.96, 0).git(0, 1.33, 0), kat=.7); E(g, 'cerceve', topla(*[cubuk([x, .10, z], [x, 2.62, z], .14) for x in (-1.15, 1.15) for z in (-2.95, 2.95)], *[cubuk([x, y, -3.0], [x, y, 3.0], .10, .16) for x in (-1.17, 1.17) for y in (.16, 2.56)], *[cubuk([-1.17, y, z], [1.17, y, z], .10, .16) for z in (-2.97, 2.97) for y in (.16, 2.56)]), kat=.6); E(g, 'kapi', kutu(.04, 1.98, .92, .006, 1).git(1.19, 1.24, 1.9), kat=1.); E(g, 'cam', kutu(.05, 1.0, 1.25, .01, 1).git(1.19, 1.52, -.1), kat=1.); E(g, 'cam', kutu(.05, 1.0, 1.25, .01, 1).git(1.19, 1.52, -1.8), kat=1.)
    g = 'kereste'; r = np.random.default_rng(3); L = []
    for k in range(3):                                   # paletler
        for i in range(7):
            L.append(kutu(1.10, .022, .10, .002, 1).git(0, .13 + k * .15, -.52 + i * .172))
        for x in (-.48, 0, .48):
            L.append(kutu(.10, .09, 1.14, .003, 1).git(x, .07 + k * .15, 0))
    E(g, 'tahta', topla(*L), kat=.7); L = []
    for k in range(4):
        for i in range(9 - k):
            L.append(kutu(.11, .055, 3.6 + r.random() * .5, .004, 1).don('y', r.normal() * .02).git(1.25 + i * .122 + k * .04, .06 + k * .062, .4 + r.normal() * .12))
    E(g, 'tahta', topla(*L), kat=.55); E(g, 'tahta', topla(*[kutu(.03, 1.25, 2.4, .003, 1).don('z', .22 + i * .02).git(-.72 - i * .035, .62, .1 + i * .04) for i in range(3)]), kat=.6)
    g = 'molozy'; r = np.random.default_rng(12); L = []
    for i in range(46):
        u = r.random() ** .7; f = r.random() * 6.283; b = .10 + r.random() ** 2 * .34; a = isle(kutu(b, b * (.35 + r.random() * .5), b * (.6 + r.random() * .7), 0), 0); a.V += r.normal(size=a.V.shape) * b * .10; a.don('x', r.random() * 3).don('y', r.random() * 6).don('z', r.random() * 3); L.append(a.git(math.cos(f) * u * 1.5, .06 + .75 * (1 - u) ** 1.2 * (.6 + r.random() * .5), math.sin(f) * u * 1.15))
    E(g, 'beton', topla(*L), kat=.9); n = 14; Q = [[(u * 1.7 * math.cos(a), .62 * (1 - u) ** 1.3 + .02 + .05 * r.random() * (u < 1), u * 1.3 * math.sin(a)) for a in np.arange(n) / n * 2 * PI] for u in (1, .75, .5, .25, .02)]; E(g, 'toprak', izg(np.array(Q), kapali_u=True), kat=.8, yon='dis', aci=80)


# ---- kamyonlar (duran): önü +x
def tekerlek(g, x, z, r=.50, w=.30):
    s = 1 if z > 0 else -1; E(g, 'lastik', cevir([(r * .55, -w / 2), (r * .93, -w / 2), (r, -w * .36), (r, w * .36), (r * .93, w / 2), (r * .55, w / 2)], 18, 'z').git(x, r, z), kat=.7, aci=40); E(g, 'jant', cevir([(0, .02), (r * .22, .03), (r * .26, -.03), (r * .50, -.06), (r * .56, .0)], 14, 'z').olcekle(z=s).git(x, r, z + s * (w / 2 - .02)), kat=.9, yon=(x, r, z + s * 9))


def kamyon_on(g, x=0., en=1.22):
    """önü köşeli kamyon kabini; ön dingil x'te"""
    P = [(1.38, .62), (1.40, 1.25), (1.32, 1.72), (1.02, 2.72), (.92, 2.82), (-.70, 2.84), (-.78, 2.70), (-.78, .95), (-.60, .92), (-.45, 1.08), (.45, 1.08), (.62, .92), (.66, .62)]; E(g, 'kabin', yandan([(a + x, b) for a, b in P], -en, en, .045, 2), kat=1., aci=40); E(g, 'tampon', kutu(.22, .42, 2 * en + .04, .05, 2).git(x + 1.36, .55, 0), kat=.8)
    for s in (-1, 1):
        E(g, 'tampon', kutu(.14, .42, .16, .03, 2).git(x + 1.10, 2.05, s * (en + .20)), kat=.8); E(g, 'tampon', cubuk([x + 1.05, 2.25, s * en], [x + 1.10, 2.22, s * (en + .22)], .03), kat=.5); E(g, 'tampon', kutu(.55, .05, .22, .01, 1).git(x + .62, .42, s * (en - .10)), kat=.6)


def kamyonlar():
    for g in ('damper', 'mikser'):
        kamyon_on(g, 2.55); E(g, 'sase', topla(*[kutu(6.9, .26, .10, .006, 1).git(-.75, .92, s * .42) for s in (-1, 1)], kutu(.10, .20, .9, 0).git(-4.15, .92, 0), kutu(1.0, .50, .5, .04, 1).git(.75, .72, .95), kutu(.9, .55, .55, .05, 1).git(.8, .72, -.93)), kat=.45)
        for x in (2.55, -1.85, -3.20):
            for s in (-1, 1):
                tekerlek(g, x, s * (1.02 if x > 0 else .93), w=.30 if x > 0 else .54)
        E(g, 'sase', topla(*[kutu(2.9, .03, .56, .01, 1).git(-2.5, 1.10, s * .96) for s in (-1, 1)], kutu(.05, .45, 2.3, .01, 1).git(-4.18, .70, 0)), kat=.5); E(g, 'lamba', topla(*[kutu(.04, .11, .34, .008, 1).git(-4.21, .80, s * .85) for s in (-1, 1)]), kat=1.2)
    g = 'damper'; P = np.array([(-1.18, 1.22), (-1.24, 2.62), (-1.14, 2.62), (-1.08, 1.34), (1.08, 1.34), (1.14, 2.62), (1.24, 2.62), (1.18, 1.22)]); E(g, 'kasa', prizma(P, 5.0, .012, 1).git(-4.15), kat=.6); E(g, 'kasa', kutu(.07, 1.55, 2.36, .012, 1).git(.88, 2.0, 0), kat=.6); E(g, 'kasa', kutu(.07, 1.30, 2.34, .012, 1).don('z', .08).git(-4.18, 1.95, 0), kat=.6); E(g, 'kasa', topla(*[kutu(.10, 1.30, .07, .01, 1).git(x, 1.95, s * 1.235) for x in np.linspace(-3.8, .55, 7) for s in (-1, 1)], *[kutu(5.0, .10, .09, .01, 1).git(-1.65, 2.62, s * 1.22) for s in (-1, 1)]), kat=.45); E(g, 'kasa', kutu(1.25, .06, 2.30, .012, 1).git(1.45, 2.78 + .12, 0), kat=.5); X = np.linspace(-4.0, .8, 9); r = np.random.default_rng(4); E(g, 'toprak', izg(np.array([[(x, 2.18 + .42 * math.exp(-((x + 1.6) / 1.5) ** 2 - (z / .8) ** 2) + r.random() * .05, z) for z in np.linspace(-1.08, 1.08, 7)] for x in X])), kat=.6, yon=(0, 9, 0), aci=80)
    g = 'mikser'; e = lambda A: A.don('z', -.20).git(-1.55, 2.32, 0); E(g, 'kazan', e(cevir([(0, -2.55), (.52, -2.55), (.62, -2.45), (1.08, -.55), (1.14, .25), (1.02, 1.25), (.62, 1.95), (0, 2.0)], 24, 'x')), kat=.7, aci=30); E(g, 'kasa', topla(yandan([(-3.9, 1.05), (-3.55, 2.55), (-3.35, 2.55), (-3.0, 1.05)], -.62, .62, .02, 1), yandan([(.05, 1.05), (.20, 2.02), (.60, 2.02), (.90, 1.05)], -.55, .55, .02, 1), *[cubuk([-3.45, 2.5, s * .5], [-4.05, 3.0, s * .30], .07) for s in (-1, 1)]), kat=.5); E(g, 'kasa', isle(izg(np.array([[(-4.35 - .28 * k, 2.45 - 1.15 * k, .32 * math.sin(q) * (1 - .3 * k)) if 0 else (-4.30 - .35 * k + .16 * math.cos(q), 2.35 - 1.2 * k, .30 * math.sin(q)) for q in np.linspace(-1.9, 1.9, 9)] for k in (0, .5, 1)])), kalinlik=.012), kat=.7, aci=60); E(g, 'kasa', cevir([(.22, .0), (.52, .62), (.54, .62), (.24, 0)], 14, 'y').git(-4.05, 2.95, 0), kat=.7)


# ---- bitkiler ve destekler
def yumru(L, r, buy, tohum, cukur=.07, n=3):
    """yapraklı yüzey: bölünmüş küre, yaprak boyunda girintili"""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=n, radius=1.); o = bpy.context.object; V = np.array([v.co for v in o.data.vertices]); F = [tuple(p.vertices) for p in o.data.polygons]; bpy.data.objects.remove(o); q = np.random.default_rng(tohum); d = 1 + (q.random(len(V)) - .5) * 2 * cukur; return Ag(V[:, [0, 2, 1]] * d[:, None] * np.asarray(buy), [f[::-1] for f in F])


def bitkiler():
    g = 'top'; E(g, 'yaprak', yumru(0, 0, (.5, .48, .5), 4).git(0, .46, 0), kat=1.3, aci=80)
    g = 'blok'; r = np.random.default_rng(6); a = isle(kutu(.9, .80, 2.0, .10, 2), 0); bpy.context.view_layer.update(); X = isle(Ag(a.V, a.F), 0); L = []
    for (o, u, v, nu, nv) in (((.45, 0, -1.0), (0, 0, 2.0), (0, .8, 0), 16, 7), ((-.45, 0, 1.0), (0, 0, -2.0), (0, .8, 0), 16, 7), ((-.45, .8, -1.0), (0, 0, 2.0), (.9, 0, 0), 16, 8), ((-.45, 0, -1.0), (.9, 0, 0), (0, .8, 0), 8, 7), ((.45, 0, 1.0), (-.9, 0, 0), (0, .8, 0), 8, 7)):
        U, W = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)); P = np.array(o) + U[..., None] * np.array(u, float) + W[..., None] * np.array(v, float); L.append(izg(P))
    a = topla(*L); D = {}; ye = []; V = []
    for v in a.V:
        k = tuple(np.round(v, 4)); ye.append(D.setdefault(k, len(V))); V += [v] if D[k] == len(V) else []
    V = np.array(V); m = V - [0, .4, 0]; kos = np.maximum(0, np.abs(m) / [.45, .4, 1.0] - .80) / .20; yu = (kos ** 2).sum(1); V = V - m / np.linalg.norm(m, axis=1)[:, None] * np.maximum(0, yu - 1)[:, None] * .07; V += r.normal(size=V.shape) * .022 * (V[:, 1:2] > .02); F = [tuple(ye[i] for i in f) for f in a.F]; E(g, 'yaprak', Ag(V, F), kat=1.2, yon=None, aci=80)
    g = 'pampas'; r = np.random.default_rng(9); L, T = [], []
    for i in range(54):
        f = r.random() * 6.283; b = .55 + r.random() * .55; ya = .35 + r.random() * .75; t = np.linspace(0, 1, 5); X = .05 * r.random() + b * t * np.sin(ya * t); Y = b * t * np.cos(ya * t * 1.25); P = np.column_stack([X * math.cos(f), Y, X * math.sin(f)]); w = .011 * (1 - t ** 2.5) + .001; y = np.array([-math.sin(f), 0, math.cos(f)]); L.append(Ag(np.concatenate([P - y * w[:, None], P + y * w[:, None]]), [(j, j + 1, 5 + j + 1, 5 + j) for j in range(4)]))
    a = topla(*L); E(g, 'yaprak', a, kat=1.2, yon=(0, 99, 0)); E(g, 'yaprak', Ag(a.V - [0, .001, 0], [f[::-1] for f in a.F]), kat=.5)
    for i in range(9):
        f = r.random() * 6.283; b = 1.15 + r.random() * .55; ya = .10 + r.random() * .22; uc = np.array([math.sin(ya) * math.cos(f), math.cos(ya), math.sin(ya) * math.sin(f)]); E(g, 'sap', boru(np.array([[0, 0, 0], uc * b * .6, uc * b]), .0045, 3), kat=.6); t = np.linspace(0, 1, 6); T.append(boru(np.array([uc * b * (.68 + .42 * q) + np.array([math.cos(f), -.2, math.sin(f)]) * .10 * q * q for q in t]), lambda q: float(.005 + .040 * math.sin(PI * min(1, q * .92 + .08)) ** .7), 6))
    E(g, 'puskul', topla(*T), kat=1.2, aci=80)
    g = 'lavanta'; L, T = [], []; r = np.random.default_rng(15)
    for i in range(46):
        f = r.random() * 6.283; b = .22 + r.random() * .20; ya = r.random() * .7; uc = np.array([math.sin(ya) * math.cos(f), math.cos(ya), math.sin(ya) * math.sin(f)]); p = np.array([r.normal() * .06, 0, r.normal() * .06]); L.append(boru(np.array([p, p + uc * b]), .004, 3)); T.append(boru(np.array([p + uc * b * .72, p + uc * b * .92, p + uc * b * 1.18]), lambda q: .009 if .1 < q < .9 else .004, 4))
    E(g, 'sap', topla(*L), kat=1.); E(g, 'cicek', topla(*T), kat=1.4)
    g = 'destek'; E(g, 'tahta', topla(*[cubuk([a * .36, -.05, b * .36], [a * .36, .98, b * .36], .055) for a in (-1, 1) for b in (-1, 1)], *[cubuk([a * .36, y, -.40], [a * .36, y, .40], .022, .06) for a in (-1, 1) for y in (.55, .92)], *[cubuk([-.40, y, a * .36], [.40, y, a * .36], .022, .06) for a in (-1, 1) for y in (.60, .97)]), kat=1.)


def ekler():
    b = lambda a, c, r, n=8: boru(np.array([a, c], float), r, n)
    g = 'telcit'; E(g, 'direk', cubuk([0, 0, 0], [0, 1.62, 0], .045), kat=.8); E(g, 'tel', topla(*[boru(np.array([[.02, y, 0], [.02, y - .025, 1.5], [.02, y, 3.0]]), .0032, 3) for y in (.25, .58, .91, 1.24, 1.55)]), kat=.4)
    g = 'betontel'; E(g, 'beton', boru(np.array([[0, 0, 0], [0, 1.95, 0], [.05, 2.12, 0], [.30, 2.42, 0]]), 1, 4, kes=np.array([[.06, .06], [-.06, .06], [-.06, -.06], [.06, -.06]])), kat=.8); L = [boru(np.array([[.065, y, 0], [.065, y - .03, 1.5], [.065, y, 3.0]]), .0032, 3) for y in (.30, .62, .94, 1.26, 1.58, 1.88)] + [boru(np.array([[x, y, 0], [x, y - .03, 1.5], [x, y, 3.0]]), .0032, 3) for x, y in ((.12, 2.26), (.26, 2.42))]; E(g, 'tel', topla(*L), kat=.4)
    g = 'tabela'; E(g, 'levha', kutu(.05, 2.0, 3.0, .006, 1).git(.05, 2.2, 0), kat=.7); E(g, 'direk', topla(*[cubuk([-.02, 0, z], [-.02, 3.1, z], .08) for z in (-1.1, 1.1)], *[cubuk([0, y, -1.45], [0, y, 1.45], .04) for y in (1.4, 2.2, 3.0)]), kat=.6)
    g = 'fbaca'; E(g, 'boru', yolr([[0, 0, 0], [0, 1.6, 0], [0, 3.4, 0]], [.20, .20, .20], 12), kat=.7); E(g, 'boru', topla(*[cevir([(.20, -.03), (.225, -.03), (.225, .03), (.20, .03)], 12, 'y').git(0, y, 0) for y in (.4, 1.6, 2.8)]), kat=.7); E(g, 'boru', cevir([(0, .30), (.32, .10), (.32, .07), (0, .25)][::-1], 12, 'y').git(0, 3.45, 0), kat=.7); E(g, 'boru', topla(*[cubuk([.18 * math.cos(a), 3.35, .18 * math.sin(a)], [.24 * math.cos(a), 3.60, .24 * math.sin(a)], .02) for a in (0, 2.1, 4.2)]), kat=.5)
    g = 'pompa'; E(g, 'govde', kutu(.52, 1.72, .98, .03, 2).git(0, .98, 0), kat=1.2); E(g, 'kaide', kutu(.95, .16, 1.7, .03, 1).git(0, .06, 0), kat=.8)
    for s in (-1, 1):
        for z in (-.40, .40):
            E(g, 'hortum', boru(egri([[s * .27, 1.55, z], [s * .40, 1.60, z], [s * .46, 1.0, z], [s * .40, .45, z * .9], [s * .30, .62, z * .75], [s * .29, 1.02, z * .72]], 14), .017, 6), kat=.6); E(g, 'hortum', kutu(.07, .26, .07, .015, 1).git(s * .30, 1.10, z * .72), kat=1.)
    g = 'salincak'
    for x in (-1.6, 1.6):
        E(g, 'demir', topla(b([x, 2.25, 0], [x * 1.05, 0, .95], .032), b([x, 2.25, 0], [x * 1.05, 0, -.95], .032), b([x * 1.02, .8, .60], [x * 1.02, .8, -.60], .024, 6)), kat=.7)
    E(g, 'kiris', b([-1.7, 2.25, 0], [1.7, 2.25, 0], .036), kat=.8)
    for x in (-.75, .75):
        E(g, 'zincir', topla(*[b([x + e, 2.22, 0], [x + e, .52, .06], .007, 4) for e in (-.2, .2)]), kat=.4); E(g, 'oturak', kutu(.46, .04, .18, .012, 1).git(x, .50, .06), kat=1.)
    g = 'yaprakyer'; r = np.random.default_rng(31); L = []
    for i in range(150):
        x, z = r.normal() * .36, r.normal() * .62; a = r.random() * 6.283; w = .030 + r.random() * .030; e = r.normal() * .35; f = r.normal() * .35; h = .008 + r.random() * .028 + .05 * math.exp(-(x * x / .05 + z * z / .16)); P = [[-w, 0, 0], [0, 0, -w * .6], [w * 1.15, 0, 0], [0, 0, w * .6]]; q = Ag(P, [(0, 3, 2, 1)]).don('x', e).don('z', f).don('y', a); L.append(q.git(x, h, z))
    E(g, 'yaprak', topla(*L), kat=2.2, yon=(0, 99, 0))


HEPSI = dict(ek=ekler, kivrik=kivrik, halka=halka, sivri=sivri, siyahcit=siyahcit, tellicit=tellicit, dikenli=dikenli, duzensiz=duzensiz, renkli=renklicit, korkuluk=korkuluklar, sac=sac_perde, perde=hoarding, kapi=kapilar, kutu=kutular, direk=direkler, elektrik=elektrik, gezer=gezer, fore=fore, lift=liftler, santiye=santiyelik, kamyon=kamyonlar, bitki=bitkiler)
OLCEK = dict(gezer=.5, fore=.5, mastlift=1 / 3, projektor=.75)      # yerler 2 baytta tutulur (±13 m): büyükler küçültülerek saklanır, oyunda geri büyütülür
YUZEN = {'bayrak', 'flama'}
# atlastaki pay: yola uzak ve büyük parçalar seyrek, yol kıyısındakiler sık boyanır
SIK = {'skont': .55, 'damper': .52, 'mikser': .52, 'trafo': .68, 'kereste': .55, 'gezer': .45, 'fore': .45, 'mastlift': .45, 'mono': .32, 'perde': .5, 'tabela': .5, 'molozy': .7, 'pompa': .72, 'bayrak': .8, 'flama': .45, 'projektor': .7, 'dirsek': .6, 'lambad': .8, 'kafesd': .8, 'saksi': .8, 'bank2': .8, 'menhol': .8, 'blok': .9, 'fbaca': .7, 'kapigri': .85, 'kapibar': .85, 'kapisiyah': .8}

# ---- boyama: renk, pürüz, metal
KARA = ('#1b1d1f', .5, .1); AHSAP = ('#8d6a45', .8, 0); BETON = ('#b4afa4', .94, 0); GRI = ('#8b9093', .5, .15)
TABAN = {'kivrik.demir': ('#8f9792', .48, .2), 'kivrik.direk': ('#878e8a', .5, .2), 'lambad.boru': GALV, 'lambad.kafa': ('#9aa0a2', .42, .35), 'lambad.cam': ('#ece6c8', .15, 0), 'halka.demir': ('#17191a', .42, .15), 'sivri.demir': GRI, 'tasayak.tas': ('#b9b1a2', .93, 0), 'tasayak.baslik': ('#c4beb0', .9, 0), 'panelk.sac': ('#4b5155', .5, .1), 'panelk.demir': ('#3c4145', .5, .1),
         'siyahcit.demir': ('#141516', .45, .1), 'yesiltel.ortu': ('#4b5d51', .85, 0), 'yesiltel.direk': ('#4c6a57', .5, .3), 'cimcit.cim': ('#35552b', .9, 0), 'cimcit.arka': ('#2c4226', .95, 0), 'cimcit.ust': ('#2f3f33', .6, .1), 'cimcit.direk': ('#39453d', .5, .3),
         'dikenli.demir': ('#4c4742', .7, .3), 'dikenli.tel': ('#9a9c99', .5, .7), 'duzensiz.demir': ('#2f2a27', .65, .2), 'renkli.tahta': ('#efeee9', .55, 0), 'yayacit.demir': GALV, 'bejkork.demir': ('#b9a98c', .6, .05), 'borukork.demir': ('#22365c', .42, .1), 'paskork.demir': ('#6f4630', .9, .1),
         'sac.levha': ('#c6cbcc', .42, .35), 'sac.dikme': ('#8d9293', .55, .5), 'sacpas.levha': ('#b2b5b3', .55, .3), 'sacpas.dikme': ('#6f6a62', .7, .4), 'perde.levha': ('#e6e7e5', .5, 0), 'perde.cerceve': ('#c9cccb', .5, .2), 'perde.dikme': ('#8d9293', .55, .5),
         'kapigri.demir': ('#c3cad2', .5, .15), 'kapigri.teker': ('#2a2c2e', .6, .3), 'kapigri.ray': ('#6b5a4c', .7, .4), 'kapigri.kilavuz': ('#b9c0c8', .5, .15), 'kapibar.demir': ('#b4bcc6', .5, .15), 'kapisiyah.sac': ('#1c1e20', .42, .1), 'kapisiyah.demir': ('#141617', .42, .1), 'bariyerkol.kutu': ('#e0861c', .45, .05), 'bariyerkol.kapak': ('#3b3f42', .5, .1), 'bariyerkol.kol': ('#ecece7', .4, 0),
         'trafo.govde': ('#dccb9a', .85, 0), 'trafo.cati': ('#bdb6a5', .92, 0), 'trafo.kaide': ('#a7a196', .95, 0), 'trafo.kapi': ('#e4e2da', .5, .05), 'trafo.kol': ('#222426', .4, .3), 'dolap.govde': ('#dcdcd4', .5, .05), 'dolap.cati': ('#cfd0ca', .5, .05), 'dolap.kaide': ('#a29d93', .95, 0), 'dolap.kol': ('#26282a', .4, .3),
         'saksi.govde': ('#4a4d50', .8, 0), 'saksi.toprak': ('#5a4a3a', .98, 0), 'bbaba.beton': BETON, 'menhol.beton': BETON, 'menhol.kapak': ('#5b5753', .6, .6), 'izgara.demir': ('#4b4a48', .6, .6), 'cukur.tas': ('#aaa598', .93, 0), 'cukur.toprak': ('#6e5b45', .98, 0), 'bank2.beton': ('#c2beb4', .9, 0),
         'projektor.boru': GALV, 'projektor.kafa': ('#5b6164', .5, .3), 'projektor.cam': ('#dfe6e8', .08, 0), 'kamera.boru': ('#c9cdce', .42, .3), 'kamera.kutu': ('#e3e5e4', .4, 0), 'kamera.cam': ('#14181b', .05, 0), 'bayrakd.boru': ('#d8dbdb', .35, .3), 'bayrakd.taban': BETON, 'bayrak.bez': ('#d3121f', .75, 0), 'flama.bez': ('#eeeeea', .75, 0),
         'mono.boru': ('#2a5f96', .4, .1), 'mono.kasa': ('#e9ebea', .5, 0), 'mono.kafes': ('#8d9396', .5, .5), 'kafesd.demir': ('#7d7a74', .65, .5), 'kafesd.beton': BETON, 'kafesd.izolator': ('#4e2f24', .16, 0), 'ahsapd.agac': ('#57483b', .92, 0), 'ahsapd.demir': GALV, 'ahsapd.izolator': ('#6a4433', .16, 0),
         'aynat.boru': GALV, 'aynat.cam': ('#aebdc6', .06, 0), 'aynat.cerceve': ('#d14a20', .45, 0), 'isayak.ayak': ('#5d6164', .6, .4), 'isayak.boru': ('#e9e8e2', .4, 0), 'isayak.lamba': ('#e9a21a', .25, 0), 'isayak.torba': ('#b8a27c', .95, 0), 'dirsek.boru': GALV,
         'gezer.boya': ('#dd8716', .45, .05), 'gezer.teker': ('#2c2e30', .5, .6), 'gezer.demir': ('#a8771f', .55, .1), 'gezer.kasa': ('#d8861c', .5, .05), 'gezer.kabin': ('#df8a18', .45, .05), 'gezer.kanca': ('#d9a318', .5, .1), 'fore.palet': ('#33302d', .75, .4), 'fore.demir': ('#2f3234', .6, .3), 'fore.boya': ('#d4601c', .45, .05), 'fore.agirlik': ('#3a3d40', .55, .1), 'fore.kabin': ('#d4601c', .45, .05), 'fore.mil': ('#a9a59c', .35, .7), 'fore.tel': ('#4a4a49', .5, .5),
         'mastlift.demir': ('#a9adae', .5, .5), 'mastlift.boya': ('#4f6f8d', .5, .1), 'mastlift.beton': BETON, 'skont.govde': ('#e6e7e4', .5, .05), 'skont.cerceve': ('#2c5f9b', .45, .05), 'skont.kapi': ('#dfe1df', .5, .05), 'skont.cam': ('#e9eae8', .5, 0), 'kereste.tahta': ('#b08a5b', .85, 0), 'molozy.beton': ('#b6b0a4', .95, 0), 'molozy.toprak': ('#8f8069', .98, 0),
         'top.yaprak': ('#3f5f2a', .8, 0), 'blok.yaprak': ('#6f8a35', .8, 0), 'pampas.yaprak': ('#8a8f52', .8, 0), 'pampas.sap': ('#b7a877', .8, 0), 'pampas.puskul': ('#dccfac', .95, 0), 'lavanta.sap': ('#7c8a5c', .85, 0), 'lavanta.cicek': ('#6d5a9c', .85, 0), 'destek.tahta': ('#b99566', .85, 0)}
TABAN.update({'telcit.direk': ('#6f7a72', .55, .4), 'telcit.tel': ('#9a9c99', .5, .7), 'betontel.beton': BETON, 'betontel.tel': ('#8a8782', .6, .6), 'tabela.levha': ('#e7e8e5', .5, 0), 'tabela.direk': ('#80868a', .5, .5), 'fbaca.boru': ('#8b7f74', .6, .5), 'pompa.govde': ('#e6e8e6', .35, .05), 'pompa.kaide': ('#b9b5ab', .9, 0), 'pompa.hortum': ('#18191a', .6, 0),
              'salincak.demir': ('#c8372b', .4, .05), 'salincak.kiris': ('#e0b022', .4, .05), 'salincak.zincir': ('#9ea2a3', .4, .8), 'salincak.oturak': ('#26282a', .7, 0), 'yaprakyer.yaprak': ('#a86a2c', .85, 0)})
for g in ('damper', 'mikser'):
    TABAN.update({g + '.kabin': ('#eceae4', .3, .05), g + '.tampon': ('#3a3d40', .55, .05), g + '.sase': ('#2b2d2f', .6, .3), g + '.lastik': ('#1b1b1c', .85, 0), g + '.jant': ('#c3c6c6', .4, .5), g + '.lamba': ('#8e1f16', .2, 0), g + '.kasa': ('#e2e0d9', .5, .05), g + '.toprak': ('#8b7a60', .98, 0), g + '.kazan': ('#e8e8e4', .4, .1)})

esya.TABAN.clear(); esya.TABAN.update(TABAN)
renk_ = lambda c: np.array(lin(c), np.float32)


def A(ad):
    """parçanın boyası; küçültülmüş modellerde yerler gerçek metreye çevrilir"""
    b = K.al(ad); k = OLCEK.get(ad.split('.')[0], 1)
    if k != 1:
        b.x, b.y, b.z, b.px = b.x / k, b.y / k, b.z / k, b.px / k
    return b


def kat(b, a, c):
    """a (0-1) oranında c rengine karıştırır"""
    K.c[b.i] += (renk_(c) - K.c[b.i]) * kis(a, 0, 1)[:, None]


def pas(b, s, guc=.8):
    """s > 0 olan yerde pas; kenarı koyu, içi turuncu"""
    b.sur(s * .02, '#5b3420', .92, 0, guc=guc); b.sur((s - .06) * .02, '#7f4d2e', .95, 0, guc=guc * .5)


def akinti(b, f=14, t=0, alt=.52, ust=.86, guc=.25):
    """yukarıdan aşağı yağmur izi"""
    b.carp(1 - guc * ys(g3(b.x, b.y * .12, b.z, f, 70 + t), alt, ust) * (np.abs(b.ny) < .6))


def toz(b, boy=.22, guc=.7, c='#8c8271'):
    k = np.exp(-np.maximum(b.y, 0) / boy) * (.35 + .9 * fb(b.x, b.y * .5, b.z, 7, 3)); kat(b, k * guc, c); K.pu[b.i] += (.95 - K.pu[b.i]) * kis(k, 0, .8); K.me[b.i] *= 1 - kis(k, 0, .8)


def damar(b, eksen, koyu='#5f4329', f=30, t=0):
    """ahşap: lif, budak, çatlak; eksen: lif yönü"""
    q = [b.x, b.y, b.z]; q[eksen] = q[eksen] * .05; p = K.pno[b.i] * .37; w = fb(q[0] + p, q[1] + p, q[2] + p, f, 80 + t, 3); b.carp(.66 + .62 * w); kat(b, .55 * ys(np.sin(w * 26 + p * 9), .72, 1), koyu); b.carp(1 + .30 * (g3(p, p * 1.7, 0 * p, 5, 81) - .5))


@boyar
def b_cit():
    for ad in ('kivrik.demir', 'kivrik.direk', 'halka.demir', 'siyahcit.demir', 'sivri.demir', 'panelk.sac', 'panelk.demir', 'kapigri.demir', 'kapigri.kilavuz', 'kapibar.demir', 'kapisiyah.sac', 'kapisiyah.demir', 'yesiltel.direk', 'cimcit.direk', 'borukork.demir', 'yayacit.demir'):
        b = A(ad); toz(b, .10, .5); pas(b, fb(b.x, b.y, b.z, 13, 71, 4) - .80 + .15 * np.exp(-b.y / .06), .6); akinti(b, 18, 1, guc=.16)
    b = A('duzensiz.demir'); pas(b, fb(b.x, b.y * .5, b.z, 8, 72, 4) - .55, .7); akinti(b, 20, 2)
    b = A('dikenli.demir'); pas(b, fb(b.x, b.y, b.z, 9, 73, 4) - .52, .8)
    b = A('bejkork.demir'); pas(b, fb(b.x, b.y * .7, b.z, 7, 74, 4) - .60 + .16 * np.exp(-b.y / .14), .85); akinti(b, 16, 3)
    b = A('paskork.demir'); b.carp(.62 + .85 * fb(b.x, b.y, b.z, 11, 75, 4)); kat(b, .6 * ys(fb(b.x, b.y, b.z, 5, 76, 3), .55, .75), '#a56a3c')
    b = A('renkli.tahta'); q = K.pno[b.i]; n = np.floor(b.z / .125); b.carp(.90 + .16 * g3(n * 1.7, q * 0, q * 0, 1., 77)); b.carp(.92 + .16 * fb(b.x, b.y * .1, b.z, 30, 78, 2)); b.sur((fb(b.x, b.y * .6, b.z, 12, 79, 4) - .70) * .03, '#a18f76', .9, 0, guc=.7); toz(b, .10, .6)
    # taş ayak: sıra sıra taş, derz
    b = A('tasayak.tas'); yan = np.abs(b.nz) > .5; u = np.where(yan, b.x, b.z) + .275; s = np.floor(b.y / .205); d1 = (b.y / .205) % 1; kir = .275 + .10 * np.where(s % 2 == 0, 1, -1); dik = np.abs(u - kir); e = np.minimum(np.minimum(d1, 1 - d1) * .205, dik); no = g3(s * 2.1, (u > kir) * 3.3, yan * 5.1, 1., 82); b.carp(.78 + .42 * no); b.carp(.84 + .32 * fb(b.x, b.y, b.z, 16, 83, 4)); b.sur(.007 - e, '#7f786b', .97, 0, yuk=-.007, pah=.010); K.k[b.i] += .006 * (fb(b.x, b.y, b.z, 14, 84, 3) - .5); akinti(b, 9, 4); toz(b, .25)
    b = A('tasayak.baslik'); b.carp(.82 + .34 * fb(b.x, b.y, b.z, 12, 85, 4)); akinti(b, 11, 5, guc=.3)
    # yeşil örtü: iplik dokusu, kat izi, solma
    b = A('yesiltel.ortu'); b.carp(.78 + .5 * fb(b.x, b.y, b.z, 2.6, 86, 3)); K.k[b.i] += .004 * (fb(b.x, b.y * .3, b.z, 7, 87, 3) - .5); q = np.maximum(np.abs((b.z / .05) % 1 - .5), np.abs((b.y / .05) % 1 - .5)); b.carp(1 + .28 * ys(q, .40, .48)); kat(b, .35 * ys(fb(b.x, b.y, b.z, 1.2, 88, 3), .5, .8), '#5b7a5f'); toz(b, .3, .6)
    b = A('cimcit.cim'); w = fb(b.x, b.y * .35, b.z, 34, 89, 3); b.carp(.45 + 1.15 * w); kat(b, .35 * ys(fb(b.x, b.y, b.z, 3, 90, 3), .5, .75), '#5f7a3a'); K.k[b.i] += .010 * (w - .5)


@boyar
def b_sac():
    for ad, pasli in (('sac.levha', 0), ('sacpas.levha', 1)):
        b = A(ad); akinti(b, 17, 6, guc=.22); b.carp(.90 + .18 * fb(b.x, b.y, b.z, 2.2, 91, 3)); c = np.minimum(np.abs(b.y - .45), np.abs(b.y - 1.75)); d = np.abs(((b.z + .015) % .19) - .122); b.sur(.007 - np.hypot(c, d), '#6f7476', .5, .6, yuk=.003, pah=.005)
        i = np.floor((b.z + .015)); b.carp(1 + .13 * (g3(i * 1.9, 0 * i, 0 * i, 1., 92) - .5)); toz(b, .16, .8)
        if pasli:
            n = fb(b.x, b.y * .28, b.z, 7, 93, 4); s = n - .60 + .20 * np.exp(-b.y / .22) + .16 * np.exp(-np.maximum(0, 2.2 - b.y) / .18); pas(b, s, .85); kat(b, .45 * ys(n + .15 * g3(b.x, b.y * .05, b.z, 24, 94), .56, .78), '#9c6a45')
        else:
            pas(b, fb(b.x, b.y * .4, b.z, 9, 95, 4) - .76 + .14 * np.exp(-b.y / .10), .7)
    b = A('sacpas.dikme'); pas(b, fb(b.x, b.y, b.z, 7, 96, 4) - .55); b = A('perde.levha'); b.oluk(np.where(b.nx > .5, np.abs(b.z - 1.25), 1), .004, .003, .6); b.oluk(np.where(b.nx > .5, np.abs(b.y - 1.5), 1), .004, .003, .7); akinti(b, 9, 7, guc=.14); toz(b, .20, .7); b.carp(.94 + .1 * fb(b.x, b.y, b.z, 1.4, 97, 3))


@boyar
def b_kutu():
    b = A('trafo.govde'); K.k[b.i] += .004 * (fb(b.x, b.y, b.z, 40, 98, 2) - .5); b.carp(.86 + .24 * fb(b.x, b.y, b.z, 1.6, 99, 4)); akinti(b, 5, 8, guc=.32); toz(b, .35, .8); b.sur((fb(b.x, b.y, b.z, 3.2, 100, 4) - .66) * .1, '#b9ae97', .96, 0, yuk=-.003, pah=.02); yan = np.abs(b.nz) > .5; k = np.where(yan, Kutu(b.x, b.y, -.45, 1.70, .45, 2.10, .01), -1); b.sur(k, '#6f7270', .6, .2); b.sur(en_az(k, .012 - np.abs((b.y / .05) % 1 - .5) * .05), '#2a2c2c', .8, 0)
    b = A('trafo.kapi'); z = np.abs(b.z) - .62; on = b.nx > .5
    for y0, y1 in ((.30, .72), (1.52, 1.94)):
        k = np.where(on, Kutu(z, b.y, -.38, y0, .38, y1, .01), -1); b.oluk(np.where(on, k, 1), .004, .004, .5); b.sur(en_az(k - .01, .010 - np.abs((b.y / .042) % 1 - .5) * .042), '#55585a', .8, 0, yuk=-.004, pah=.006)
    U = np.array([(-.12, 0), (.12, 0), (0, .205)]) + [0, 1.10]; k = np.where(on, Cokgen(z, b.y, U), -1); b.sur(k + .005, '#1b1b1a', .5, 0); b.sur(k - .012, '#e7bb1d', .45, 0); b.sur(np.where(on, Cizgi(z, b.y, [(.018, 1.245), (-.018, 1.19), (.010, 1.19), (-.006, 1.135)], .014), -1), '#1b1b1a', .5, 0); akinti(b, 12, 9, guc=.3); pas(b, fb(b.x, b.y, b.z, 8, 101, 4) - .70 + .22 * np.exp(-np.maximum(0, b.y - .16) / .10)); toz(b, .3)
    b = A('trafo.cati'); b.carp(.8 + .35 * fb(b.x, b.y, b.z, 5, 102, 4)); akinti(b, 10, 10, guc=.4)
    b = A('dolap.govde'); on = np.where(np.abs(b.nx) > .5, 1., -1.); b.oluk(np.where(on > 0, np.abs(b.z), 1), .003, .004, .3); b.oluk(np.where(on > 0, np.abs(Kutu(b.z, b.y, -.59, .16, .59, 1.37, .01)), 1), .003, .004, .4)
    for z0 in (-.31, .31):
        for y0 in (.30, 1.24):
            b.sur(en_az(Kutu(b.z, b.y, z0 - .17, y0 - .05, z0 + .17, y0 + .05, .004), on, .008 - np.abs((b.y / .024) % 1 - .5) * .024), '#2b2c2b', .8, 0, yuk=-.003, pah=.004)
    k = en_az(Kutu(b.z, b.y, -.46, .62, -.20, .98, .002), on, (fb(b.x, b.y, b.z, 24, 103, 3) - .46) * .12); b.sur(k, '#d0c9b4', .9, 0, guc=.8); k = en_az(Kutu(b.z, b.y, .16, .52, .44, .80, .002), on, (fb(b.x, b.y, b.z, 24, 104, 3) - .50) * .12); b.sur(k, '#bfc7cb', .9, 0, guc=.8); akinti(b, 14, 11, guc=.28); pas(b, fb(b.x, b.y, b.z, 9, 105, 4) - .72 + .16 * np.exp(-np.maximum(0, b.y - .12) / .07)); toz(b, .22)
    for ad, f in (('saksi.govde', 3), ('bbaba.beton', 9), ('menhol.beton', 7), ('bank2.beton', 5), ('dolap.kaide', 9), ('trafo.kaide', 7), ('bayrakd.taban', 9), ('kafesd.beton', 7), ('mastlift.beton', 4), ('cukur.tas', 11), ('molozy.beton', 7)):
        b = A(ad); b.carp(.80 + .38 * fb(b.x, b.y, b.z, f, 106, 4)); b.sur((g3(b.x, b.y, b.z, 38, 107) - .84) * .02, '#7d776b', .97, 0, yuk=-.003, pah=.004, guc=.7); akinti(b, 8, 12, guc=.25); toz(b, .08, .5)
    b = A('molozy.beton'); q = g3(K.pno[b.i] * 0 + np.round(b.x * 3.1), np.round(b.y * 4), np.round(b.z * 3.1), .37, 108); kat(b, .85 * (q > .66), '#8b5a48'); kat(b, .6 * (q < .22), '#d9d5cb')
    b = A('menhol.kapak'); r = np.hypot(b.x, b.z); b.oluk(r - .295, .006, .004, .4); q = np.minimum(np.abs((b.x / .07) % 1 - .5), np.abs((b.z / .07) % 1 - .5)); b.sur(np.where(r < .28, (q - .17) * .07, -1), '#726d67', .5, .6, yuk=.004, pah=.006); pas(b, fb(b.x, b.y, b.z, 9, 109, 4) - .62)
    b = A('izgara.demir'); s = np.abs((b.z / .062) % 1 - .5) * .062 - .013; b.sur(np.where(b.ny > .5, en_az(Kutu(b.x, b.z, -.21, -.27, .21, .27, .01), -s, np.abs(b.x) - .012), -1), '#0c0c0c', .95, 0, yuk=-.02, pah=.008); kat(b, .5 * fb(b.x, b.y, b.z, 9, 110, 3), '#6b5846')
    for ad in ('cukur.toprak', 'saksi.toprak', 'molozy.toprak', 'damper.toprak', 'mikser.toprak'):
        b = A(ad); b.carp(.55 + .95 * fb(b.x, b.y, b.z, 9, 111, 5)); K.k[b.i] += .012 * (fb(b.x, b.y, b.z, 17, 112, 3) - .5); kat(b, .7 * (g3(b.x, b.y, b.z, 30, 113) > .80), '#b3aa98')
    b = A('cukur.toprak'); q = g3(b.x, b.y, b.z, 19, 114); kat(b, .85 * ys(q, .70, .76), '#a3682e'); kat(b, .85 * ys(g3(b.x, b.y, b.z, 22, 115), .76, .80), '#c49a45'); kat(b, .8 * ys(g3(b.x, b.y, b.z, 25, 116), .74, .80), '#5f7a35')


@boyar
def b_direk():
    b = A('kamera.kutu'); b.oluk(np.where(np.abs(b.nx) > .5, Kutu(b.z, b.y, -.18, 2.78, .18, 3.22, .01), 1), .003, .003, .4); akinti(b, 14, 13, guc=.2)
    b = A('projektor.cam'); b.carp(.85 + .2 * g3(b.x, b.y, b.z, 9, 117)); b = A('projektor.boru'); b.oluk(np.minimum(np.abs(b.y - 5), np.abs(b.y - 10)), .02, .004, .6); toz(b, .3, .4)
    b = A('bayrak.bez'); G = 1.4; u, v = b.u - b.u.min() if len(b.u) else b.u, b.v + .7 if len(b.v) else b.v; ay = en_az(Daire(u, v, .5 * G, 0, .25 * G), -Daire(u, v, (.5 + .0625) * G, 0, .2 * G)); m = (.5 + .0625 - .2 + .3333 + .125) * G; t = PI + np.arange(5) * 4 * PI / 5; yil = np.column_stack([m + .125 * G * np.cos(t), .125 * G * np.sin(t)]); b.sur(ay, '#f3f1ec', .75, 0); b.sur(Yildiz(u, v, yil), '#f3f1ec', .75, 0); b.sur(G / 30 - u, '#efece4', .75, 0); b.carp(.90 + .18 * fb(b.x, b.y, b.z, 3, 118, 2))
    b = A('flama.bez'); b.carp(.88 + .2 * fb(b.x, b.y, b.z, 3, 119, 2))
    b = A('mono.kasa'); b.sur(np.where(np.abs(b.nx) > .5, .14 - Kutu(b.z, b.y, -4, 7, 4, 11), 1), '#c9cdce', .5, .2); akinti(b, 5, 14, guc=.18); b = A('mono.boru'); toz(b, .5, .4); b.oluk(np.abs(b.y - 3.6), .015, .004, .7)
    b = A('ahsapd.agac'); damar(b, 1, '#2f251d', 26, 1); kat(b, .5 * ys(fb(b.x, b.y * .1, b.z, 14, 120, 3), .5, .75), '#8d8272'); b = A('kafesd.demir'); pas(b, fb(b.x, b.y * .5, b.z, 6, 121, 4) - .58, .7)
    b = A('aynat.cam'); y, z = b.y - 2.72, b.z; r = np.hypot(y, z) / .4; h = y - .02 + .25 * z * z; t = ys(h, -.01, .02); K.c[b.i] = (renk_('#8f9aa0')[None] * (1 - t)[:, None] + (renk_('#d5e2ea')[None] * (1 - ys(y, .0, .4))[:, None] + renk_('#8fb4d2')[None] * ys(y, .0, .4)[:, None]) * t[:, None]); kat(b, .85 * (np.abs(h) < .035 + .03 * fb(b.x, b.y, b.z, 12, 122, 2)), '#3f4d38'); b.sur(en_az(-h - .03, .020 + .10 * kis(-h, 0, 1) - np.abs(np.abs(z - .02) - .10 - .55 * kis(-h, 0, 1)) * .5), '#6d7276', .06, 0); b.carp(1 - .35 * r ** 4)
    b = A('aynat.cerceve'); b.carp(.92 + .15 * fb(b.x, b.y, b.z, 9, 123, 3)); b = A('isayak.boru'); b.sur(np.minimum((b.y / .5) % 1, 1 - (b.y / .5) % 1) * .5 - .125, '#c62a1e', .4, 0); toz(b, .15); b = A('isayak.torba'); b.carp(.7 + .5 * fb(b.x, b.y, b.z, 22, 124, 3)); K.k[b.i] += .004 * (g3(b.x, b.y, b.z, 60, 125) - .5)
    b = A('bariyerkol.kol'); b.sur(np.minimum(((b.z - .15) / .8) % 1, 1 - ((b.z - .15) / .8) % 1) * .8 - .2, '#c62a1e', .4, 0); b = A('bariyerkol.kutu'); b.oluk(np.where(np.abs(b.nz) > .5, Kutu(b.x, b.y, -.13, .12, .13, .90, .01), 1), .003, .003, .4); toz(b, .15)
    b = A('dirsek.boru'); toz(b, .4, .4)
    b = A('lambad.boru'); a = np.arctan2(b.z, -b.x) * .09; k = Kutu(a, b.y, -.045, .56, .045, .96, .012); b.oluk(np.where(b.y < 2, k, 1), .002, .002, .35); b.oluk(b.y - 3.1, .004, -.002, .8); toz(b, .3, .4); akinti(b, 20, 21, guc=.18); b = A('lambad.cam'); u, v = b.x / .042, b.z / .042; b.sur(.013 - np.hypot(u % 1 - .5, v % 1 - .5) * .042, '#fff8dc', .12, 0); b.oluk(np.minimum(np.abs((b.x / .115) % 1 - .5) * .115, 1), .003, .002, .5)
    b = A('destek.tahta'); damar(b, 1, '#7a5a36', 34, 2); b = A('kereste.tahta'); damar(b, 2, '#6e4f2e', 34, 3); q = g3(K.pno[b.i] * 0 + np.round(b.x * 8), np.round(b.y * 14), 0 * b.x, .41, 126); kat(b, .45 * (q > .6), '#8f8a7c')


def Yildiz(x, y, P):
    """beş köşeli yıldız: köşeler sırayla birleşince içi dolu"""
    o = np.zeros(np.shape(x), int); d = np.full(np.shape(x), 1e9)
    for (ax, ay), (bx, by) in zip(P, np.roll(P, -1, 0)):
        ex, ey = bx - ax, by - ay; t = kis(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1); d = np.minimum(d, np.hypot(x - ax - ex * t, y - ay - ey * t)); s = (bx - ax) * (y - ay) - (x - ax) * (by - ay); o += ((ay <= y) & (by > y) & (s > 0)).astype(int) - ((ay > y) & (by <= y) & (s < 0)).astype(int)
    return np.where(o != 0, d, -d)


@boyar
def b_santiye():
    for ad in ('gezer.boya', 'gezer.kasa', 'fore.boya', 'fore.kabin', 'gezer.kabin', 'mastlift.boya'):
        b = A(ad); b.carp(.84 + .28 * fb(b.x, b.y, b.z, 1.6, 127, 4)); akinti(b, 5, 15, guc=.28); pas(b, fb(b.x, b.y, b.z, 4, 128, 4) - .70, .7)
    b = A('gezer.boya'); toz(b, .7, .7); b = A('fore.boya'); toz(b, .9, .9, '#8d7a5e'); b.oluk(np.where((np.abs(b.nz) > .5) & (b.x < 1) & (b.y < 2.4), Kutu(b.x, b.y, -2.6, 1.25, -.9, 2.25, .03), 1), .01, .008, .4); y = b.y; b.sur(np.where((b.x > 2.5) & (b.y > 3) & (np.abs(b.nz) > .5), .035 - np.abs((y / .9) % 1 - .5) * .9, -1), '#7d3a14', .6, 0)
    for ad, x0, z0, y0, w, d, h in (('fore.kabin', 1.55, -.98, 2.05, 1.45, 1.05, 1.65), ('gezer.kabin', 1.95, None, 12.55, 1.3, 1.3, 1.7)):
        b = A(ad); z = b.z - z0 if z0 is not None else np.where(b.z > .6, b.z - 4.6, b.z + 3.4); X, Y = b.x - x0, b.y - y0; k = np.where(np.abs(b.nz) > .5, Kutu(X, Y, -w * .40, -h * .16, w * .40, h * .42, .06), np.where(np.abs(b.nx) > .5, Kutu(z, Y, -d * .40, -h * .28, d * .40, h * .42, .06), -1)); b.sur(k + .03, '#17191a', .7, 0); b.sur(k, '#1c2a30', .05, 0)
    b = A('gezer.kanca'); b.sur(.055 - np.abs(((b.y + b.z) / .22) % 1 - .5) * .22, '#1d1c1a', .5, 0); b = A('fore.agirlik'); b.sur(np.where(b.nx < -.2, en_az(.055 - np.abs(((b.y + b.z) / .22) % 1 - .5) * .22, .12 - np.abs(b.y - 1.35)), -1), '#d2930f', .45, 0)
    for ad in ('fore.palet', 'fore.demir', 'fore.mil'):
        b = A(ad); toz(b, .7, 1., '#8d7a5e'); b.carp(.8 + .4 * fb(b.x, b.y, b.z, 5, 129, 3))
    b = A('fore.mil'); b.sur(.03 - np.abs((b.y / .8 + np.arctan2(b.z, b.x - 3.75) / (2 * PI)) % 1 - .5) * .8 * .3, '#6e675d', .6, .4)
    # şantiye odası: dik oluklar, kapı, pencere
    b = A('skont.govde'); yan = np.abs(b.nz) > .5; u = np.where(yan, b.x, b.z); q = np.abs((u / .16) % 1 - .5); K.k[b.i] += np.where(np.abs(b.ny) < .5, .005 * ys(q, .20, .30), 0); b.carp(np.where(np.abs(b.ny) < .5, 1 - .05 * ys(q, .22, .30), 1)); akinti(b, 7, 16, guc=.24); toz(b, .3); pas(b, fb(b.x, b.y, b.z, 5, 130, 4) - .72, .7); b = A('skont.cerceve'); pas(b, fb(b.x, b.y, b.z, 6, 131, 4) - .68, .8); toz(b, .2)
    b = A('skont.cam'); z = np.where(b.z > -.95, b.z + .1, b.z + 1.8); on = b.nx > .5; k = np.where(on, Kutu(z, b.y - 1.52, -.56, -.44, .56, .44, .02), -1); b.sur(k, '#1f2c33', .05, 0); b.sur(en_az(k + .01, .022 - np.abs(z)), '#e4e5e3', .5, 0); b.sur(en_az(k, .26 + .1 * b.y - np.abs(z + .25)), '#33444d', .05, 0, guc=.5)
    b = A('skont.kapi'); b.oluk(np.where(b.nx > .5, Kutu(b.z, b.y, 1.50, .32, 2.30, 2.16, .02), 1), .005, .004, .4); b.sur(np.where(b.nx > .5, Daire(b.z, b.y, 1.56, 1.22, .03), -1), '#2a2d2f', .4, .3)


@boyar
def b_kamyon():
    for g in ('damper', 'mikser'):
        b = A(g + '.kabin'); X, y, z = b.x - 2.55, b.y, b.z; yan = np.abs(b.nz) > .5; on = b.nx > .25; b.carp(.93 + .1 * fb(b.x, b.y, b.z, 3, 132, 3))
        p = np.where(yan, Cokgen(X, y, [(-.10, 1.74), (1.10, 1.74), (.86, 2.52), (-.10, 2.52)]), -1); b.sur(p + .035, '#17191a', .6, 0); b.sur(p, '#18242a', .05, 0); b.oluk(np.where(yan, Cokgen(X, y, [(-.18, 1.12), (.42, 1.14), (.70, .98), (1.22, 1.0), (1.18, 1.74), (.92, 2.62), (-.18, 2.62)]), 1), .005, .005, .3); b.sur(np.where(yan, Kutu(X, y, -.12, 1.44, .06, 1.49, .01), -1), '#202325', .5, 0)
        c = np.where(on & ~yan, Kutu(z, y, -1.08, 1.76, 1.08, 2.60, .08), -1); b.sur(c + .04, '#17191a', .6, 0); b.sur(c, '#1a272e', .05, 0); [b.sur(np.where(on & ~yan, Cizgi(z, y, [(s, 1.80), (s + .55, 1.90)], .022), -1), '#0e0f10', .7, 0) for s in (-.75, .05)]
        k = np.where(on & ~yan, Kutu(z, y, -.86, 1.00, .86, 1.58, .04), -1); b.sur(k, '#202427', .6, 0); b.sur(en_az(k - .02, .014 - np.abs((y / .10) % 1 - .5) * .10), '#7d8386', .4, .5); toz(b, .7, .6, '#8d7a5e')
        b = A(g + '.tampon'); L = np.where((b.nx > .5) & (b.y < .9), Kutu(np.abs(b.z), b.y, .74, .44, 1.12, .66, .04), -1); b.sur(L + .012, '#9aa0a3', .3, .5); b.sur(L, '#e4e7e6', .08, 0); toz(b, .5, .5, '#8d7a5e')
        b = A(g + '.lamba'); b.sur(np.where(np.abs(b.z) > .92, 1., -1.), '#d98416', .2, 0); b = A(g + '.lastik'); toz(b, .5, .6, '#8d7a5e'); a = np.arctan2(b.y - .5, b.x - np.round((b.x + 3.2) / 1.35) * 1.35 + 3.2); b.sur(np.where(np.abs(b.nz) < .4, .012 - np.abs((a * 9 / PI) % 1 - .5) * .05, -1), '#0c0c0c', .9, 0, yuk=-.004, pah=.006); b = A(g + '.jant'); toz(b, .6, .6, '#8d7a5e'); b = A(g + '.sase'); toz(b, .8, .8, '#8d7a5e'); b = A(g + '.kasa'); b.carp(.82 + .3 * fb(b.x, b.y, b.z, 2.4, 133, 4)); toz(b, 1.2, .7, '#8d7a5e'); pas(b, fb(b.x, b.y, b.z, 5, 134, 4) - .68, .7); akinti(b, 7, 17, guc=.25)
    b = A('mikser.kazan'); c, s = math.cos(.20), math.sin(.20); X, Y = b.x + 1.55, b.y - 2.32; u, v = X * c - Y * s, X * s + Y * c; a = np.arctan2(b.z, v) / (2 * PI); b.sur(.06 - np.abs((u / 1.5 + a) % 1 - .5) * 1.5 * .5, '#c23a22', .4, 0); b.carp(.86 + .22 * fb(b.x, b.y, b.z, 3, 135, 4)); kat(b, .55 * ys(fb(b.x, b.y, b.z, 2, 136, 4) + .25 * ys(u, -1.2, -2.4), .62, .8), '#a7a196')


@boyar
def b_bitki():
    for ad, a, c in (('top.yaprak', '#7d9a48', '#1f3214'), ('blok.yaprak', '#b1bf55', '#36491b')):
        b = A(ad); w = fb(b.x, b.y, b.z, 26, 137, 3); kat(b, .85 * ys(w, .50, .70), a); kat(b, .9 * ys(.46 - w, 0, .16), c); K.k[b.i] += .016 * (w - .5); b.carp(.86 + .3 * fb(b.x, b.y, b.z, 3, 138, 3)); b.carp(.72 + .28 * ys(b.y, 0, .35))
    b = A('pampas.yaprak'); r = np.hypot(b.x, b.z); kat(b, ys(g3(np.arctan2(b.z, b.x) * 9, r, b.y * .2, 1.3, 139), .45, .7) * .8, '#c3b077'); b.carp(.55 + .6 * ys(np.hypot(r, b.y), .05, .6)); b = A('pampas.puskul'); w = fb(b.x, b.y * .3, b.z, 40, 140, 2); b.carp(.70 + .55 * w); K.k[b.i] += .006 * (w - .5); b = A('lavanta.cicek'); b.carp(.65 + .7 * fb(b.x, b.y, b.z, 45, 141, 2)); b = A('lavanta.sap'); b.carp(.55 + .6 * ys(b.y, .02, .25))


@boyar
def b_ek():
    b = A('telcit.direk'); pas(b, fb(b.x, b.y, b.z, 11, 142, 4) - .66); b = A('betontel.beton'); b.carp(.78 + .4 * fb(b.x, b.y, b.z, 9, 143, 4)); akinti(b, 12, 18, guc=.35); toz(b, .15); b = A('tabela.levha'); akinti(b, 6, 19, guc=.2); b.oluk(np.where(b.nx > .5, np.minimum(np.abs(b.z - .5), np.abs(b.z + .5)), 1), .003, .003, .6)
    b = A('fbaca.boru'); pas(b, fb(b.x, b.y * .5, b.z, 5, 144, 4) - .50 + .2 * ys(b.y, 2.4, 3.4), .85); b.carp(1 - .5 * ys(b.y, 3.2, 3.7) * fb(b.x, b.y, b.z, 6, 145, 3))
    b = A('pompa.govde'); on = np.where(np.abs(b.nx) > .5, 1., -1.); k = en_az(Kutu(b.z, b.y, -.34, 1.30, .34, 1.66, .02), on); b.sur(k, '#17191b', .3, 0); b.sur(en_az(k, Kutu(b.z, b.y, -.26, 1.49, .26, 1.61, .01)), '#9fb39a', .15, 0); b.sur(en_az(k, Kutu(b.z, b.y, -.26, 1.35, .26, 1.45, .01)), '#8fa58c', .15, 0); b.sur(en_az(Kutu(b.z, b.y, -.45, .18, .45, .60, .02), on), '#2a5fa3', .35, 0); b.sur(en_az(.03 - np.abs(b.y - .66), on), '#e8b92a', .35, 0); b.oluk(np.where(on > 0, Kutu(b.z, b.y, -.42, .70, .42, 1.24, .01), 1), .003, .003, .4); toz(b, .2, .5)
    b = A('yaprakyer.yaprak'); q = K.pno[b.i] * 0 + np.round(b.x * 9) * 3.1 + np.round(b.z * 9) * 1.7; w = g3(q, q * .7, 0 * q, .71, 146); kat(b, (w > .62) * 1., '#c69239'); kat(b, (w < .36) * 1., '#7a4a26'); kat(b, ((w > .47) & (w < .53)) * 1., '#8f8a3a'); b.carp(.75 + .5 * fb(b.x, b.y, b.z, 30, 147, 2))


def isik_ver2():
    T = K.ta; T[:] = 0
    for ad, k in (('projektor.cam', 1.), ('lambad.cam', 1.), ('isayak.lamba', .9), ('pompa.govde', 0)):
        b = K.al(ad); T[b.i] = k
    b = A('skont.cam'); z = np.where(b.z > -.95, b.z + .1, b.z + 1.8); T[b.i] = .35 * b.ort(np.where(b.nx > .5, Kutu(z, b.y - 1.52, -.56, -.44, .56, .44, .02), -1))


if __name__ == '__main__':
    t = time.time(); SEC = [a for a in sys.argv[1:] if a not in ('bak', 'kaba', 'arka')]; temizle(); esya.HAVADA |= YUZEN
    for ad, f in HEPSI.items():
        if not SEC or ad in SEC:
            f()
    for q in K.L:
        k = OLCEK.get(q['grup'], 1); q['kat'] *= SIK.get(q['grup'], 1)
        if k != 1:
            q['a'].olcekle(k, k, k); q['kat'] /= k
    S = {}
    for q in K.L:
        S[q['grup']] = S.get(q['grup'], 0) + sum(len(f) - 2 for f in q['a'].F)
    print(S, sum(S.values()), flush=True); bak = 'bak' in sys.argv; K.hazirla(1024 if bak or 'kaba' in sys.argv else 2048, .0014)
    for ad in K.adlar:
        b = K.al(ad); b.taban(*TABAN[ad]); h = K.adlar.index(ad) * 1.7
        if TABAN[ad][2] > .4:
            b.carp(.90 + .20 * fb(b.x + h, b.y, b.z, 26, 1, 2)); K.pu[b.i] = kis(K.pu[b.i] * (.85 + .35 * fb(b.x, b.y + h, b.z, 9, 4, 2)), .05, 1); b.carp(1 - .22 * ys(g3(b.x + h, b.y * .10, b.z, 22, 6), .58, .85) * (np.abs(b.ny) < .6))
        else:
            b.carp(.93 + .14 * fb(b.x + h, b.y, b.z, 5, 2, 3))
    for f in DK:
        f()
    isik_ver2(); print('boya', round(time.time() - t, 1), flush=True)
    if bak:                                                   # çit ve kapıların ön yüzü bakana döner
        for i, g in enumerate(K.gruplar):
            s = K.grup == i; q = K.P[s].reshape(-1, 3); e = q.max(0) - q.min(0)
            if e[2] > 1.4 * e[0] or g in ('trafo', 'dolap', 'kamera', 'isayak', 'aynat'):
                for X in (K.P, K.Nr):
                    X[s] = np.stack([-X[s][..., 2], X[s][..., 1], X[s][..., 0]], -1)
        onizle(K.gruplar if SEC else [], 1000, 540, 14)
    else:
        kaba = 'kaba' in sys.argv; ao = golge_pisir(512 if kaba else 1024, 24 if kaba else 160); q = np.zeros(len(K.c), np.float32); q[A('yesiltel.ortu').i] = 1; ao = np.where(K.yay(q) > .5, .95, ao); print('gölge', round(time.time() - t, 1), flush=True); c, n = renk_resmi(ao); kl = GECICI if kaba else os.path.join(KOK, 'cevre'); j, nk = K.aktar(None, {}, 2500); j['buyut'] = {k: round(1 / v, 4) for k, v in OLCEK.items()}; y_ = os.path.join(kl, 'detay.json'); json.dump(j, open(y_, 'w'), separators=(',', ':')); print('köşe', nk, 'json', os.path.getsize(y_) // 1024, 'KB'); yaz('detay.webp', srgb(c), 86, cevir=False, klasor=kl); yaz('detay_n.webp', n * .5 + .5, 84, cevir=False, klasor=kl); yaz('detay_m.webp', np.dstack([K.yay(K.ta), K.yay(K.pu), K.yay(K.me)]), 84, cevir=False, klasor=kl)
    print('bitti', round(time.time() - t, 1), 'sn')
