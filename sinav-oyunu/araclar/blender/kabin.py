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


def cam_hep(P, n):
    """P noktalarının her cam kenarına uzaklığı (camın içi eksi)"""
    global CAMLAR
    CAMLAR = CAMLAR or cam3(); z = np.abs(P[:, 2]); L = []
    for k, (t, C, _) in CAMLAR.items():
        d = t.query(np.column_stack([P[:, 0], P[:, 1], z if k not in ('on', 'arka') else P[:, 2]]))[0]; ic = (Cokgen(P[:, 0], P[:, 2], C) > 0) & (n[:, 1] > .3) if k == 'on' else (Cokgen(P[:, 2], P[:, 1], C) > 0) & (n[:, 0] < -.25) if k == 'arka' else (Cokgen(P[:, 0], P[:, 1], C) > 0) & (np.abs(n[:, 2]) > .5); L.append(np.where(ic, -d, d))
    return np.stack(L, 1)


def cam_uzak(P, n):
    """en yakın cam kenarına uzaklık ve hangi cam"""
    L = cam_hep(P, n); no = L.argmin(1); return L[np.arange(len(P)), no], no


Y0 = .925                                    # kesitlerin kutup merkezi (z = 0, y = Y0)


def yuzeyde(x, f):
    """x kesitinde, merkezden f açısıyla çıkan ışının gövdeyi deldiği yer"""
    lo, hi = np.zeros_like(x), np.full_like(x, 1.2); c, s = np.cos(f), np.sin(f)
    for _ in range(26):
        m = (lo + hi) / 2; z, y = m * c, Y0 + m * s; ic = (y < G.ust(x, z)) & (z < G.yan(x, y)); lo = np.where(ic, m, lo); hi = np.where(ic, hi, m)
    return lo


@functools.lru_cache(None)
def _duzgun():
    x = np.arange(-2.02, .9601, .01); f = np.linspace(-.12, PI / 2, 176); X, F = np.meshgrid(x, f, indexing='ij'); r = yuzeyde(X, F).astype(np.float32); r = np.concatenate([r, r[:, -2:-14:-1]], 1); return cv2.GaussianBlur(r, (0, 0), 1.7, borderType=cv2.BORDER_REPLICATE)


def yuzey_y(x, f):
    """aynı yüzeyin 1,5 cm'lik pürüzleri alınmış hâli: kaplamada kırışık olmasın"""
    r = _duzgun(); return cv2.remap(r, ((np.asarray(f) + .12) / (PI / 2 + .12) * 175).astype(np.float32).reshape(-1, 1), ((np.asarray(x) + 2.02) / .01).astype(np.float32).reshape(-1, 1), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(float).reshape(np.shape(x))


def derin(P, s, D):
    """kaplamanın gövdeden içeri derinliği: camda sıfıra yuvarlanır"""
    D = D + (.030 - D) * ys(P[:, 1], 1.30, 1.36); D = D + (.018 * ys(np.abs(P[:, 0] + .455), .11, .05) * ys(P[:, 1], 1.36, 1.28)); D = np.where(P[:, 0] < .60, .010 + (D - .010) * np.sqrt(np.maximum(0, ys(P[:, 1] - pen(P[:, 0]), -.012, .022))), D); e = kis(s / .024, 0, 1); return .006 + (D - .006) * np.sqrt(1 - (1 - e) ** 2)


# ---- kaplama tek parça bir yüzeydir: (x, açı) düzleminde cam kenarları, onlardan dışa doğru yürüyen halkalar ve seyrek ara noktalar üçgenlenir; derinlik köşelerde hesaplanır
HALKA = (0, .0022, .0062, .0122, .0190, .0270); YAY = .66      # camdan uzaklıklar; açıyı metreye çeviren yarıçap


def uyar(V, uzun=.055, donus=.20):
    """kapalı yol: düz yerde seyrek, köşede sık noktalar"""
    Q = egri(V, kapali=True, tip='dogru', ara=.003); n = len(Q); w = 5; a = birim(np.roll(Q, -w, 0) - Q); b = birim(Q - np.roll(Q, w, 0)); k = np.arccos(kis((a * b).sum(1), -1, 1)) / w; k = np.convolve(np.concatenate([k[-9:], k, k[:9]]), np.ones(7) / 7, 'same')[9:-9]; s = np.concatenate([[0], np.cumsum(np.maximum(.003 / uzun, k / donus))]); m = int(round(s[-1])); return Q[np.searchsorted(s, np.arange(m) * s[-1] / m).clip(0, n - 1)]


def dis_yon(P):
    """gövde yüzeyinin dış yönü"""
    e = .004; f = np.arctan2(P[:, 1] - Y0, np.abs(P[:, 2])); g = lambda x, f: (lambda r: np.column_stack([x, Y0 + r * np.sin(f), r * np.cos(f)]))(yuzey_y(x, f)); x = P[:, 0]; a = g(x + e, f) - g(x - e, f); b = g(x, f + e) - g(x, f - e); q = birim(np.cross(b, a)); q *= np.sign((q * (np.column_stack([P[:, :2], np.abs(P[:, 2])]) - IC)).sum(1))[:, None]; q[:, 2] *= np.where(P[:, 2] < 0, -1, 1); return q


def kaplama():
    from mathutils import Vector
    from mathutils.geometry import delaunay_2d_cdt
    C = CAMLAR or cam3(); ad = list(C); N = []; kenar = []; cam_ = []; hucre = {}

    def nokta(q, r):                                          # r yakınında nokta varsa onu kullanır
        a, b = math.floor(q[0] / .013), math.floor(q[1] / .013)
        for i in range(a - 1, a + 2):
            for j in range(b - 1, b + 2):
                for m in hucre.get((i, j), ()):
                    if (N[m][0] - q[0]) ** 2 + (N[m][1] - q[1]) ** 2 < r * r:
                        return m
        N.append((float(q[0]), float(q[1]))); hucre.setdefault((a, b), []).append(len(N) - 1); return len(N) - 1
    ac = lambda P: np.column_stack([P[:, 0], np.arctan2(P[:, 1] - Y0, np.maximum(P[:, 2], 0)) * YAY]); UST = PI / 2 * YAY
    for i_, (k, (_, _, V)) in enumerate(C.items()):
        E_ = uyar(V[:-1]); orta = k in ('on', 'arka')
        if orta:                                              # simetri düzleminde yarıya böl: uçları tam ortada
            E_ = np.roll(E_, -int(np.argmax((E_[:, 2] < 0) & (np.roll(E_[:, 2], -1) >= 0))) - 1, 0); m = int(np.argmax(E_[:, 2] < 0)); u = lambda a, b: a + (b - a) * (a[2] / (a[2] - b[2])); E_ = np.concatenate([[u(E_[-1], E_[0])], E_[:m], [u(E_[m - 1], E_[m])]]); E_[[0, -1], 2] = 0
        n = len(E_); nr = dis_yon(E_); tg = birim(np.roll(E_, -1, 0) - np.roll(E_, 1, 0))
        if orta:
            tg[[0, -1]] = [[0, 0, 1], [0, 0, -1]]
        c = E_.mean(0) * ([1, 1, 0] if orta else 1); dis = np.cross(tg, nr); s_ = np.sign((dis * (E_ - c)).sum(1)); dis *= np.where(s_ == 0, 1, s_)[:, None] if orta else np.sign(s_.sum()); alt = dis; gizli = alt[:, 1] < -.62 if not orta else alt[:, 0] > .62 if k == 'on' else np.zeros(n, bool); P = E_.copy(); dur = np.zeros(n, bool); yol = np.zeros(n); once = 0.; onceki = None; son = n - 1 if orta else n
        for t in HALKA:
            for h in np.diff(np.linspace(once, t, max(2, int((t - once) / .003) + 2))):
                Q = P + dis * h; Q[:, 2] = np.where(E_[:, 2] == 0, 0, Q[:, 2]) if orta else Q[:, 2]; f = np.arctan2(Q[:, 1] - Y0, np.abs(Q[:, 2])); r = yuzey_y(Q[:, 0], f); Q = np.column_stack([Q[:, 0], Y0 + r * np.sin(f), r * np.cos(f)]); s, no = cam_uzak(Q, dis_yon(Q)); dur |= (no != i_) & (s < yol + h); P = np.where(dur[:, None], P, Q); yol = np.where(dur, yol, yol + h); nr = dis_yon(P); dis = birim(dis - nr * (dis * nr).sum(1)[:, None])
            once = t; q = ac(P); q[P[:, 2] < 1e-6, 1] = UST; no_ = [nokta(a, .0045 if e else .0010) if t == 0 or not g else -1 for a, g, e in zip(q, gizli, dur)]; kenar += [(no_[i], no_[(i + 1) % n]) for i in range(son) if no_[i] >= 0 and no_[(i + 1) % n] >= 0 and (t == 0 or not (dur[i] or dur[(i + 1) % n]))]
            if t == 0:
                cam_.append(q if not orta else np.concatenate([q, [[q[-1, 0], UST + .1], [q[0, 0], UST + .1]]]))
            else:
                kenar += [(a, b) for a, b, d_ in zip(onceki, no_, dur) if a >= 0 and b >= 0 and not d_]
            onceki = no_
    X, F = np.meshgrid(np.linspace(-1.93, .90, 46), np.linspace(0, UST, 16)); q = np.column_stack([X.ravel(), F.ravel()]); r = yuzey_y(q[:, 0], q[:, 1] / YAY); P = np.column_stack([q[:, 0], Y0 + r * np.sin(q[:, 1] / YAY), r * np.cos(q[:, 1] / YAY)]); s, _ = cam_uzak(P, dis_yon(P)); [nokta(a, .012) for a in q[s > HALKA[-1] + .014]]
    kenar = list({tuple(sorted(e)) for e in kenar if e[0] != e[1]}); V2, _, F_, *_ = delaunay_2d_cdt([Vector(a) for a in N], kenar, [], 0, 1e-6, False); V2 = np.array([tuple(v) for v in V2]); F_ = np.array([tuple(f) for f in F_]); o = V2[F_].mean(1); s = np.ones(len(F_), bool)
    for c in cam_:
        s &= Cokgen(o[:, 0], o[:, 1], c) < 0
    d1, d2 = V2[F_[:, 1]] - V2[F_[:, 0]], V2[F_[:, 2]] - V2[F_[:, 0]]; s &= np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]) > 1e-9; F_ = F_[s]; f = V2[:, 1] / YAY; r = yuzey_y(V2[:, 0], f); P = np.column_stack([V2[:, 0], Y0 + r * np.sin(f), r * np.cos(f)]); q = dis_yon(P); u = cam_hep(P, q); en = u.min(1); w = np.exp(-(u - en[:, None]) / .010); D = (w * [dict(on=.034, yan3=.026, arka=.045).get(k, .042) for k in ad]).sum(1) / w.sum(1); W = P - q * derin(P, np.maximum(en, 0), D)[:, None]; orta = np.abs(V2[:, 1] - UST) < 1e-6; W[orta, 2] = 0
    m = len(W); es = np.where(orta, np.arange(m), np.arange(m) + m); V = np.concatenate([W, W * [1, 1, -1]]); U = np.concatenate([V2, V2 * [1, -1] + [0, 2 * UST]]); F = [tuple(a) for a in F_] + [tuple(es[a[::-1]]) for a in F_]; g = [U[list(a)] for a in F_] + [U[a[::-1] + m] for a in F_]; k = np.unique(np.concatenate([np.asarray(a) for a in F])); ye = np.full(2 * m, -1); ye[k] = np.arange(len(k)); return Ag(V[k], [tuple(ye[list(a)]) for a in F], g)


K.kap = lambda: K.ek('tavan', kaplama(), yon=IC, kat=.62, aci=70)


# ---- torpido
KS = np.array([[.915, 1.056], [.87, 1.050], [.80, 1.034], [.72, 1.016], [.64, 1.003], [.585, .996], [.546, .986], [.523, .969], [.514, .946], [.520, .923], [.534, .909], [.545, .896], [.547, .862], [.543, .822], [.531, .803], [.513, .792], [.501, .768], [.497, .705], [.505, .625], [.532, .553], [.578, .492], [.655, .442], [.77, .41]])
KD = -.36                                    # göstergenin ortası (z)


def kesit(z):
    a = abs(z); q = ys(a, .46, .80); or_ = 1 - ys(a, .10, .17); k = np.arange(len(KS)); x, y = KS.T.copy(); x += .05 * q * (k > 4) + .012 * q * (k <= 4); y -= .010 * q * (k > 1); x += or_ * np.interp(k, [6, 7, 8, 14, 15, 17, 18], [0, .018, .03, .03, .024, .012, 0]); return np.column_stack([x, y])


def yuvaP(g=0., n=84):
    """gösterge yuvasının (z, y) biçimi: üstü yay, altı köşeleri yuvarlak dikdörtgen; g: dışa genişletme"""
    t = np.linspace(-PI / 2, 1.5 * PI, n, endpoint=False); c, s = np.cos(t), np.sin(t); f = lambda q, k: np.sign(q) * np.abs(q) ** k; return np.column_stack([np.where(s > 0, (.1665 + g) * f(c, .88), (.1665 + g) * f(c, .34)), .874 + np.where(s > 0, (.1205 + g) * f(s, .86), (.066 + g * .8) * f(s, .42))])


def torpido():
    zs = np.unique(np.round(np.concatenate([np.arange(-.78, .7801, .03), KD + np.arange(-.204, .2041, .012), [-.17, -.15, -.13, -.11, .11, .13, .15, .17]]), 4)); L = []
    for z in zs:
        e = egri(kesit(z), 64, tip='pchip'); w = np.minimum(.772, np.maximum(.3, G.yan(e[:, 0], np.maximum(.4, e[:, 1])) - .016)); L.append(np.column_stack([e, kis(z, -w, w)]))
    a = izg(np.array(L)); V = a.V; s = -Cokgen(V[:, 2] - KD, V[:, 1], yuvaP(.0085)); s = np.where(V[:, 0] > .70, .05, s); return kes(a, s)


def siper():
    """gösterge siperi: yuvayı çevreleyen kapalı halka; içi, yuvarlak dudağı ve dışı tek yüzey"""
    R = [(.606, -.004, 0), (.560, -.001, .3), (.512, 0, .8), (.490, .0018, 1), (.481, .0048, 1), (.4765, .0092, 1), (.4785, .0138, 1), (.4855, .0172, 1), (.500, .0192, .95), (.535, .0200, .8), (.58, .0190, .55), (.63, .0150, .25), (.69, .004, 0)]; L = []
    for x, g, e in R:
        P = yuvaP(g); h = kis((P[:, 1] - .874) / (.1205 + g), 0, 1); al = kis((.874 - P[:, 1]) / .066, 0, 1); L.append(np.column_stack([x + e * (.040 * (1 - h) ** 1.3 + .006 * al), P[:, 1], KD + P[:, 0]]))
    return izg(np.array(L), kapali_u=True)


def yastik(P, H, kenar=.006, kubbe=.004, n=72, x=0):
    """yıldız biçimli çokgenden yastık: yuvarlak kenar, hafif bombe; ön yüzü -x'e"""
    P = egri(P, n, kapali=True); m = P.mean(0); D = P - m; R = np.linalg.norm(D, axis=1).mean(); e = [(1, 0)] + [(1 - (1 - math.cos(a)) * kenar / R, math.sin(a)) for a in np.linspace(.35, PI / 2, 5)]; k0 = e[-1][0]; L = [(k, -(H - kenar) * (i > 0) - kenar * h if i else 0) for i, (k, h) in enumerate(e)] + [(k0 * q, -H - kubbe * (1 - q * q)) for q in (.86, .66, .42, .18)]; S = np.array([np.column_stack([np.full(n, x + h), m[1] + D[:, 1] * k, m[0] + D[:, 0] * k]) for k, h in L]); a = izg(S, kapali_u=True); i = len(a.V); a.V = np.concatenate([a.V, [[x - H - kubbe, m[1], m[0]]]]); b = (len(L) - 1) * n; u1 = a.U[-1]; a.F += [(b + j, b + (j + 1) % n, i) for j in range(n)]; a.U = None; return a


def menfez(r=.046):
    """yuvarlak yan menfez, ortası başlangıçta, -x'e bakar"""
    L = [('krom', cevir([(r + .0015, .010), (r + .006, .004), (r + .0068, -.004), (r + .0045, -.0095), (r + .0005, -.0105), (r - .002, -.007), (r - .0025, .002)], 48)), ('koyu', cevir([(r - .002, -.004), (r - .0045, -.0065), (r - .0075, -.0045), (r - .0085, .012), (r - .010, .040), (.001, .042)], 44)), ('koyu', cevir([(.0085, .010), (.0092, -.003), (.0075, -.0065), (.003, -.0075), (.0005, -.0075)], 24))]
    for i in range(-3, 4):
        h = i * .0112; w = math.sqrt(max(1e-5, (r - .009) ** 2 - h * h)) * 2; b = kutu(.020, .0022, w, .0009, 1).don('z', .32).git(.010, h, 0); L.append(('kanat', b))
    L += [('koyu', kutu(.012, 2 * (r - .010), .0026, .0008, 1).git(.017, 0, q)) for q in (-.019, .019)]; return L


def dikdortgen_menfez(w, h):
    """tabletin iki yanındaki dik menfez"""
    L = [('koyu', prizma(yuvarlakP(w + .003, h + .003, .0105), .020, .0010, 2, delik=yuvarlakP(w - .003, h - .003, .0075)).git(-.0012))]; n = 11
    for i in range(n):
        y = (i - (n - 1) / 2) * (h - .016) / (n - 1); L.append(('kanat', kutu(.0165, .0021, w - .004, .0009, 1).don('z', .42).git(.0095, y, 0)))
    L += [('saten', kutu(.0065, .010, .016, .0022, 2).git(.0002, 0, 0))]; return L


def torpido_kur():
    K.ek('torpido', torpido(), yon=GOZ, kat=1.05); K.ek('siper', siper(), yon='dis', kat=1.35, aci=60)
    # gösterge: çerçeve, halkalar, alt dudak
    egik = lambda a: a.don('z', -.3).git(.574, .884, KD); K.ek('kume', egik(prizma(yuvarlakP(.352, .196, .02), .02, .002, 2, delik=yuvarlakP(.312, .128, .012)).git(-.004)), kat=1.3); K.ek('kume', egik(prizma(yuvarlakP(.33, .15, .01), .002, 0).git(.0035)))
    for z in (-1, 1):
        K.ek('krom', egik(cevir([(.0535, .002), (.0545, -.004), (.0535, -.0075), (.0515, -.0082), (.0498, -.0065), (.0492, .001)], 64).git(0, -.005, z * .1004)), kat=1.2)
    # orta tablet
    T = lambda a: a.don('z', -.15).git(.476, .872, 0); tb = []; tb.append(('saten', prizma(yuvarlakP(.304, .212, .034, 8), .020, .0045, 4, delik=yuvarlakP(.280, .188, .026, 8)).git(.004))); tb.append(('tablet', levha(yuvarlakP(.293, .201, .029, 8), [yuvarlakP(.036, .150, .009) + [s * .1215, .010] for s in (-1, 1)], .014, .0030, 2).git(-.004)))
    for s in (-1, 1):
        tb += [(a, q.git(-.0045, .010, s * .1215)) for a, q in dikdortgen_menfez(.036, .150)]
    tb.append(('ekran', prizma(yuvarlakP(.184, .112, .006), .003, .0008, 1).git(-.0052, .036, 0)))
    for i in range(6):
        tb.append(('tus', kutu(.007, .0165, .0275, .0024, 2).git(-.0045, -.042, (i - 2.5) * .0308)))
    for i in (-1, 1):
        tb.append(('tus', kutu(.006, .012, .044, .002, 2).git(-.0045, -.071, i * .036)))
    tb.append(('koyu', prizma(yuvarlakP(.262, .170, .03, 6), .075, .006, 2).git(.0195, -.004)))
    for a, q in tb:
        K.ek(a, T(q), kat=6 if a == 'tus' else 1.3)
    # klima
    C = lambda a: a.don('z', -.27).git(.491, .712, 0); K.ek('saten', C(prizma(superP(.127, .049, 3.4, 48), .030, .004, 3).git(.004)), kat=1.1); K.ek('klima', C(prizma(superP(.121, .0435, 3.4, 48), .022, .003, 3).git(-.003)), kat=3.2)
    for i, z in enumerate((-.078, 0, .078)):
        dis = lambda a: 1 + .013 * math.cos(36 * a); K.ek('halka', C(cevir([(.0262, .004), (.0268, -.0035), (.0256, -.0062), (.0238, -.0066), (.0232, -.003)], 48).git(-.003, 0, z)), kat=1.2); K.ek('topuz', C(cevir([(.0215, .002), (.0212, -.010), (.0203, -.022)], 72, dis=dis).git(-.003, 0, z)), kat=1.6); K.ek('topuz_ust', C(cevir([(.0203, -.022), (.0192, -.0245), (.0172, -.0252), (.0148, -.0236), (.0006, -.0236)], 48).git(-.003, 0, z).don('x', (.6, -.5, .9)[i], (0, 0, z))), kat=4)
    # orta sütun, altında açık göz
    P = np.array([[.560, .800], [.520, .775], [.500, .735], [.490, .690], [.480, .660], [.468, .640], [.455, .612], [.440, .575], [.415, .542], [.375, .522], [.330, .510], [.318, .503], [.312, .490]]); e = egri(P, 26); L = []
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
        K.ek('tus', kutu(.010, .024, .030, .003, 2).don('y', -.12).git(.523, .795, -.655 + i * .036), kat=4)


# ---- direksiyon: simit, göbek, kollar; kendi ekseninde (x: mil, sürücü -x tarafında)
def direksiyon():
    D = lambda ad, a, **k: K.ek(ad, yer('dir', a), grup='dir', **k); n, m = 112, 22; R = .1835; V = []
    for t in np.linspace(0, 2 * PI, n, endpoint=False):
        q = min(abs((t - 2.42 + PI) % (2 * PI) - PI), abs((t - .72 + PI) % (2 * PI) - PI)); b = math.exp(-(q / .16) ** 2); f = np.linspace(0, 2 * PI, m, endpoint=False) + PI; ra = .0148 + .0042 * b * np.maximum(0, -np.cos(f)) + .0006 * np.cos(f); ax = .0168 + .0010 * b; r = R + ra * np.cos(f); V.append(np.column_stack([-ax * np.sin(f), r * np.sin(t), r * np.cos(t)]))
    a = izg(np.array(V), kapali_u=True, kapali_v=True); D('simit', a, kat=1.15, aci=80)
    P = [(-.080, .046), (-.045, .053), (0, .056), (.045, .053), (.080, .046), (.0885, .022), (.081, -.018), (.060, -.052), (.030, -.070), (0, -.075), (-.030, -.070), (-.060, -.052), (-.081, -.018), (-.0885, .022)]; D('gobek', yastik(P, .034, .011, .010, x=.012), kat=1.7, aci=60); D('koyu', yastik([(a * 1.03, b * 1.03) for a, b in P], .022, .003, 0, x=.034))
    am = [(0, .0262), (.0188, 0), (0, -.0262), (-.0188, 0)]; ic = [(0, .0128), (.0092, 0), (0, -.0128), (-.0092, 0)]; D('krom', prizma(am, .005, .0014, 2, delik=ic).git(-.0365), kat=1.4)
    for s in (1, -1):
        f = lambda P: [(s * a, b) for a, b in P]; D('koyu', prizma(f([(.060, .034), (.110, .026), (.176, .024), (.178, -.030), (.120, -.036), (.062, -.044)]), .020, .005, 3).git(.004)); D('siyah', prizma(f([(.082, .021), (.120, .0185), (.158, .0185), (.158, -.0205), (.120, -.0245), (.080, -.0275)]), .008, .0030, 3).git(-.0035), kat=1.3)
        D('saten', prizma(f([(.0800, -.0290), (.120, -.0262), (.168, -.0222), (.168, -.0275), (.120, -.0318), (.0785, -.0345)]), .008, .0018, 2).git(-.0040))
        D('koyu', prizma(f([(.012, -.050), (.050, -.054), (.074, -.118), (.080, -.168), (.052, -.176), (.030, -.130)]), .018, .005, 3).git(.004)); D('saten', prizma(f([(.040, -.064), (.0525, -.0640), (.0715, -.118), (.0755, -.160), (.0640, -.164), (.0560, -.122)]), .008, .0022, 2).git(-.0025), kat=1.1)
        for i in range(2):
            for j in range(2):
                D('tus', kutu(.007, .0135, .0235, .0024, 2).git(-.0048, .0072 - j * .0180, s * (.1025 + i * .0290)), kat=6)
    # kolon ve kumanda kolları (dönmez)
    S = lambda ad, a, **k: K.ek(ad, yer('dir', a), **k); L = []
    for x, h, w, y in ((.040, .047, .050, -.004), (.050, .052, .056, -.005), (.10, .057, .062, -.008), (.165, .066, .072, -.014), (.24, .080, .088, -.020)):
        t = np.linspace(0, 2 * PI, 36, endpoint=False); f = lambda q: np.sign(q) * np.abs(q) ** .72; L.append(np.column_stack([np.full(36, x), y + h * f(np.sin(t)), w * f(np.cos(t))]))
    S('kolon', izg(np.array(L), kapali_u=True), aci=50); S('koyu', prizma(superP(.05, .047, 2.6, 36), .003, 0).git(.040, -.004)); ek = cevir([(.013, .004), (.0145, -.001), (.0135, -.004), (.009, -.004), (.0085, .010), (.0005, .010)], 26, 'x'); S('koyu', ek.don('y', -PI / 2 + .3).git(.13, -.012, .066))
    for s, g in ((-1, 'kol'), (1, 'sabit')):
        J = lambda ad, a, **k: K.ek(ad, yer('dir', a), grup=g, **k); y = lambda t: (.078 - .012 * t, .020 + .012 * t, s * (.058 + .142 * t)); yol = np.array([y(t) for t in np.linspace(0, 1, 14)]); r = lambda t: np.interp(t, [0, .10, .62, .66, .70, .93, 1], [.0082, .0068, .0074, .0100, .0102, .0100, .0050]); J('kol', boru(yol, r, 18), kat=2.6); uc = np.array(y(1)); J('kol', isle(cevir([(.0052, -.001), (.0036, .0022), (.0008, .0032)], 14), 0).don('y', -s * PI / 2).git(*uc), kat=1.3)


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
    V = lambda ad, a, **k: K.ek(ad, yer('vit', a), grup='vit', **k); V('koruk', izg(np.array(L), kapali_u=True), aci=80); V('krom', cevir([(.0145, .100), (.0165, .103), (.0165, .110), (.0140, .114)], 28, 'y'), kat=1.2); V('topuzv', cevir([(.0120, .110), (.0140, .118), (.0185, .130), (.0222, .145), (.0240, .160), (.0236, .174), (.0212, .185), (.0180, .1905), (.0150, .1925)], 40, 'y').olcekle(x=1.06), kat=1.4, aci=60); V('vites_ust', cevir([(.0156, .1924), (.0148, .1934), (.0008, .1938)], 36, 'y').olcekle(x=1.06), kat=9)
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
        L = [np.column_stack([np.full(56, q[0, 0]), egri(q[:, 1:], 56, tip='pchip')]) for q in a]; gv = lambda q: G.yan(q[:, 0], np.maximum(.42, q[:, 1])) - .004

        def uc(q, dx, k):                                     # k: kalan derinlik payı
            z = gv(q); return np.column_stack([q[:, 0] + dx, q[:, 1], z - (z - q[:, 2]) * k])
        L = np.array([uc(L[0], -.0165, 0), uc(L[0], -.0155, .45), uc(L[0], -.0125, .75), uc(L[0], -.007, .93)] + L + [uc(L[-1], .007, .93), uc(L[-1], .0125, .75), uc(L[-1], .0155, .45), uc(L[-1], .0165, 0)]); K.cift('kapi', izg(L), yon=IC, kat=.95, aci=50)
    # direk altı kaplaması
    y = np.array([1.047, 1.044, 1.030, .98, .90, .80, .65, .5, .36, .27]); dr = np.array([.006, .030, .042, .046, .047, .047, .047, .047, .046, .044]); K.cift('direk', izg(np.array([[(x, q, float(G.yan(x, max(.42, q))) - d_ * (1 - .9 * abs((x + .47) / .088) ** 7)) for q, d_ in zip(y, dr)] for x in np.linspace(-.557, -.383, 15)])), yon=IC, kat=.8)
    # eşikler ve ayak yanı kaplamaları: taban ile kapı arasını kapatır
    for a, b in ((-1.02, .86),):
        X = np.linspace(a, b, 24); K.cift('esik', izg(np.array([[(x, .278, .66), (x, .286, .715), (x, .312, .735), (x, .334, .752), (x, .340, .775), (x, .340, float(G.yan(x, .42)) - .010)] for x in X])), yon=IC + [0, .4, 0], kat=.55, aci=50)
    K.cift('ayak', izg(np.array([[(x, y_, float(G.yan(x, max(.42, y_))) - .045) for y_ in (.27, .40, .55, .70, .85, .95)] for x in np.linspace(.565, .86, 8)])), yon=IC, kat=.5); K.ek('ayak', izg(np.array([[(.845 - .10 * ys(q, .5, .27), q, z) for q in (.25, .33, .42, .6, .8, 1.03)] for z in np.linspace(-.80, .80, 9)])), yon=GOZ, kat=.4)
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
        # cam düğmeleri
        if s < 0:
            zu = lambda x: float(G.yan(x, .77)) - .054 - .040; ko('siyah', kutu(.150, .006, .052, .002, 2).don('z', -.03).git(.195, .776, zu(.195)), kat=1.2)
            for i, (x, dz) in enumerate(((.235, -.012), (.235, .012), (.195, -.012), (.195, .012))):
                ko('tus', kutu(.027, .010, .0185, .003, 2).don('z', .10).git(x, .782, zu(x) + dz), kat=4.5)
            ko('tus', cevir([(.0125, 0), (.012, .008), (.0095, .0105), (.0005, .0108)], 26, 'y').git(.150, .778, zu(.150)), kat=1.6)
        else:
            zu = float(G.yan(.21, .77)) - .054 - .040; ko('siyah', kutu(.060, .006, .044, .002, 2).git(.21, .776, zu)); ko('tus', kutu(.027, .010, .0185, .003, 2).don('z', .10).git(.21, .782, zu), kat=4.5)
        zu = lambda x: float(G.yan(x, .77)) - .054 - .038; ko('siyah', kutu(.055, .006, .040, .002, 2).git(-.75, .776, zu(-.75))); ko('tus', kutu(.027, .010, .0185, .003, 2).don('z', .10).git(-.75, .782, zu(-.75)), kat=3)


# ---- koltuklar
def halka_kesit(P, n=40):
    return egri(np.asarray(P, float), n, kapali=True)


def yumusat_(L, n):
    """halkaları boyuna pürüzsüzleştirip uçlara doğru sıklaştırır"""
    A = np.array(L); t = np.linspace(0, 1, 160); q = np.linspace(0, 1, len(A)); D = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(A.mean(1), axis=0), axis=1) + .25 * np.abs(np.diff(np.ptp(A[:, :, 2], axis=1))) + 1e-5)]); D /= D[-1]; f = PchipInterpolator(D, A.reshape(len(A), -1)); X = f(t).reshape(160, -1); X = cv2.GaussianBlur(X.astype(np.float32), (1, 0), sigmaX=.01, sigmaY=2.2, borderType=cv2.BORDER_REPLICATE) if False else np.stack([np.convolve(np.pad(c, 5, mode='edge'), np.hanning(13)[1:-1] / np.hanning(13)[1:-1].sum(), 'valid') for c in X.T], 1); s = .5 - .5 * np.cos(np.pi * np.linspace(0, 1, n)); s = .55 * s + .45 * np.linspace(0, 1, n); return np.stack([np.interp(s, t, c) for c in X.T], 1).reshape(n, A.shape[1], 3)


def koltuk(z0):
    L = []
    for t in np.concatenate([np.linspace(0, .84, 16), [.89, .93, .96, .98, .993, 1]]):                          # arkalık: alttan üste; yan destekler öne çıkar
        h = .455 + .635 * t; eg = -.415 - .150 * t - .03 * math.sin(PI * t); w = np.interp(t, [0, .15, .45, .6], [.215, .232, .240, .238]) * (1 - (max(0, t - .60) / .405) ** 2.9) ** .42; k = np.interp(t, [0, .06, .9, .97, 1], [.55, 1, 1, .72, .30]); on = np.interp(t, [0, .2, .55, .8, 1], [.050, .062, .066, .046, .020]) * k; ka = np.interp(t, [0, .2, .7, 1], [.100, .105, .090, .055]) * k; bel = .016 * math.exp(-((t - .28) / .16) ** 2); d = ys(t, .97, 1.) * .04
        P = [(0, -.004 + bel), (.45, .002 + bel), (.62, .010), (.74, on * .72), (.86, on), (.97, on * .62), (1.0, -.02), (.985, -.062), (.90, -ka), (.5, -ka - .006), (0, -ka - .008)]; P = [(a * w, b) for a, b in P]; P = P + [(-a, b) for a, b in P[-2:0:-1]]; r = halka_kesit(P, 44); L.append(np.column_stack([eg + r[:, 1] * .97, np.full(44, h) + r[:, 1] * .22, z0 + r[:, 0]]))
    sirt = izg(yumusat_(L, 30), kapali_u=True); L = []
    for t in np.concatenate([np.linspace(0, .84, 13), [.89, .93, .96, .985, 1]]):                          # oturak: arkadan öne
        x = -.455 + .515 * t; y = .470 + .055 * t + .012 * math.sin(PI * t) - .07 * ys(t, .90, 1) * 1.; w = np.interp(t, [0, .2, .7, .95, 1], [.215, .235, .240, .225, .200]); k = np.interp(t, [0, .05, .88, .97, 1], [.6, 1, 1, .62, .25]); on = .034 * k * np.interp(t, [0, .5, .85, 1], [1, 1, .7, .2]); ka = .135 * k
        P = [(0, 0), (.45, .002), (.62, .006), (.74, on * .74), (.87, on), (.98, on * .55), (1., -.03), (.99, -.075), (.93, -ka), (.5, -ka), (0, -ka)]; P = [(a * w, b) for a, b in P]; P = P + [(-a, b) for a, b in P[-2:0:-1]]; r = halka_kesit(P, 44); L.append(np.column_stack([np.full(44, x), y + r[:, 1], z0 + r[:, 0]]))
    K.ek('koltuk', sirt, kat=.72, aci=70, yon='dis'); K.ek('koltuk', izg(yumusat_(L, 26), kapali_u=True), kat=.72, aci=70, yon='dis'); baslik(-.612, 1.200, z0, .250); K.ek('koyu', kutu(.46, .10, .44, .02, 2).git(-.20, .34, z0), kat=.5); K.ek('koyu', kutu(.13, .045, .05, .012, 2).git(-.40, .455, z0 + math.copysign(.250, z0)), kat=.6)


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
        e = uyar(V[:-1], .06, .22); r = .0042 if k in ('on', 'yan3') else .0060; ic = birim(IC - e); e = e + ic * (r * .55 + .001); a = boru(e, r, 5, kapali=True)
        if k == 'yan3':
            g = np.array([V[list(f)][:, 1].mean() < e[:, 1].mean() and abs(np.ptp(V[list(f)][:, 1])) < .5 * np.ptp(V[list(f)][:, 0]) for f in a.F for V in [a.V]]); a = Ag(a.V, [f for f, q in zip(a.F, g) if not q], [u for u, q in zip(a.U, g) if not q])
        if k in ('on', 'arka'):
            K.ek('fitil', a, kat=.55, aci=80)
        else:
            K.cift('fitil', a, kat=.55, aci=80)
    # taban ve basamaklar
    K.ek('hali', kutu(1.9, .02, 1.50, .004, 1).git(-.26, .27, 0), kat=.45); x = np.linspace(.62, .80, 9); K.ek('hali', izg(np.array([[(a, .275 + (a - .62) ** 1.35 * 2.3, z) for a in x] for z in np.linspace(-.72, .72, 12)])), yon=GOZ, kat=.45)
    for s in (-1, 1):
        K.ek('paspas', kutu(.62, .012, .44, .005, 2).git(.27, .287, s * .37), kat=.7)


def kur():
    K.kap(); torpido_kur(); direksiyon(); tunel_kur(); kapi_kur(); koltuk(-.36); koltuk(.36); arka_kur(); tavan_kur(); cerceve_kur()


# ---- boyama. tane: yüzey dokusu (0 düz, 1 plastik, 2 deri, 3 kumaş, 4 keçe/halı); oyunda yakından görünen ince doku buna göre eklenir
TANE = 4.
TABAN = dict(tavan=('#a4a29b', .96, 0, 4), torpido=('#2c2d2f', .80, 0, 1), siper=('#27282a', .84, 0, 1), kume=('#0d0e0f', .6, 0, 1), krom=('#e2e5e7', .10, 1, 0), halka=('#dadde0', .16, 1, 0), saten=('#a6aaad', .33, 1, 0), tablet=('#050506', .07, 0, 0), ekran=('#050607', .08, 0, 0), klima=('#060607', .08, 0, 0), serit=('#060607', .07, 0, 0), siyah=('#070708', .10, 0, 0), koyu=('#191a1c', .58, 0, 1), kanat=('#1c1d1f', .5, 0, 0), goz=('#09090a', .92, 0, 0), topuz=('#1b1c1e', .62, 0, 0), topuz_ust=('#25272a', .42, 0, 0), orta=('#262729', .8, 0, 1), kolon=('#242527', .8, 0, 1), kol=('#18191b', .44, 0, 0), simit=('#1f2021', .54, 0, 2), gobek=('#222325', .7, 0, 1), tus=('#1d1f21', .46, 0, 0), tunel=('#242527', .82, 0, 1), koruk=('#171819', .58, 0, 2), topuzv=('#18191b', .5, 0, 2), vites_ust=('#0b0c0d', .16, 0, 0), elf=('#1d1e20', .58, 0, 2), pedal=('#131314', .92, 0, 0), kapi=('#2b2c2e', .8, 0, 1), direk=('#2c2d2f', .8, 0, 1), hoparlor=('#17181a', .7, 0, 0), koltuk=('#25272b', .95, 0, 3), koltuk_arka=('#292b2f', .95, 0, 3), baslik=('#26282c', .95, 0, 3), pandizot=('#1b1c1e', .95, 0, 4), guneslik=('#a09e97', .92, 0, 1), lamba=('#bab8b2', .5, 0, 0), tutamak=('#a6a49e', .6, 0, 0), ayna=('#111214', .5, 0, 1), kemer=('#141517', .8, 0, 3), fitil=('#1a1b1d', .62, 0, 0), hali=('#141517', 1, 0, 4), paspas=('#191a1c', 1, 0, 4), esik=('#1e1f21', .76, 0, 1), ayak=('#141517', .96, 0, 4))
AK = '#d3d8dc'


def yerel(b, g):
    """pikselin takım ekseninde yeri"""
    p, rz, ry = TAKIM[g]; return Ag(np.column_stack([b.x, b.y, b.z]) - p, []).don('y', -ry).don('z', -rz).V.T


def pano(b, aci, m):
    return Ag(np.column_stack([b.x, b.y, b.z]) - m, []).don('z', -aci).V.T


def simge(b, ad, z, y, cz, cy, h, sec=None, renk=AK):
    """düğme üstü simgeler; (z, y) düzleminde h boyunda"""
    u, v = (z - cz) / h, (y - cy) / h; e = .11
    if ad == 'uclu':
        q = [(-.56, -.42), (.56, -.42), (0, .56)]; f = lambda k: Cokgen(u, v, [(a * k, c * k - (1 - k) * .06) for a, c in q]); s = en_cok(en_az(f(1.), -f(.74)), en_az(f(.46), -f(.18))); renk = '#ff3b2f'
    elif ad == 'kilit':
        s = en_cok(Kutu(u, v, -.38, -.5, .38, .12, .06), en_az(Daire(u, v, 0, .12, .30), -Daire(u, v, 0, .12, .18), v - .1))
    elif ad in ('oncam', 'arkacam'):
        P = [(-.62, -.38), (.62, -.38), (.46, .42), (-.46, .42), (-.62, -.38)] if ad == 'oncam' else [(-.58, -.4), (.58, -.4), (.58, .42), (-.58, .42), (-.58, -.4)]; s = en_cok(Cizgi(u, v, P, e), *[Cizgi(u, v, [(a, -.24), (a + .06, -.06), (a - .06, .1), (a, .28)], e * .9) for a in (-.24, 0, .24)])
    elif ad == 'yukari':
        s = Cokgen(u, v, [(-.42, -.28), (.42, -.28), (0, .36)])
    elif ad == 'asagi':
        s = Cokgen(u, v, [(-.42, .28), (.42, .28), (0, -.36)])
    elif ad == 'arti':
        s = en_cok(Kutu(u, v, -.42, -.075, .42, .075), Kutu(u, v, -.075, -.42, .075, .42))
    elif ad == 'eksi':
        s = Kutu(u, v, -.42, -.075, .42, .075)
    elif ad == 'cam':
        s = en_cok(Cizgi(u, v, [(-.5, -.34), (.5, -.34), (.5, .2), (.1, .42), (-.5, .42), (-.5, -.34)], e), Cizgi(u, v, [(-.5, .02), (.5, .02)], e))
    else:
        s = Yazi(z, y, ad, cz, cy, h * .8) / h
    s = s * h; s = np.where(sec, s, -1.) if sec is not None else s; b.sur(s, renk, .5, 0.)


def boya():
    r = np.random.default_rng(5); GU = gurultu(r, 512, 6, 5); GI = gurultu(r, 512, 48, 3); leke = lambda b, T, g=GU: ornekle(g, (T, T), b.x + .37 * b.y, b.z + .61 * b.y) - .5; U = 9.; A = lambda *ad, **k: K.al(*ad, **k)
    for ad, (c, pu, me, ta) in TABAN.items():
        b = A(ad)
        if len(b.i):
            b.taban(c, pu, me, ta / TANE); n = leke(b, .55); K.pu[b.i] = kis(K.pu[b.i] * (1 + .16 * n), .04, 1); b.carp(1 + (.10 if ta else .03) * n)
    # torpido: buğu çözücü ızgarası, torpido gözü, üst yastığın dikişi, diz paneli
    b = A('torpido'); s = Kutu(b.x, b.z, .866, -.53, .892, .53, .006); s = np.where(b.ny > .5, s, -1); b.sur(s, '#08080a', .95, yuk=-.004, pah=.003, tane=0); b.sur(np.where(s > .0015, .0022 - np.abs((b.z / .0125) % 1 - .5) * .0125, -1), '#232426', .7, yuk=.003, pah=.002)
    on = b.x < .58; s = np.where(on, Kutu(b.z, b.y, .166, .556, .602, .790, .018), -U); b.oluk(np.where(np.abs(s) < .02, s, U), .0013, .0024, .22); b.oluk(np.where(on & (b.z > .13), b.y - .8175, U), .0010, .0014, .4); s = np.where(on, Kutu(b.z, b.y, -.612, .560, -.168, .772, .02), -U); b.oluk(np.where(np.abs(s) < .02, s, U), .0011, .0018, .3)
    b.dikis(np.where((b.y > .93) & (np.abs(b.z - KD) > .215) & (b.x < .56), b.y - .9515, U), b.z, '#75797d'); b.oluk(np.where((np.abs(b.z - KD) > .215) & (b.x < .56), b.y - .9465, U), .0009, .0011, .5); b.sur(np.where(on, Yazi(b.z, b.y, 'AIRBAG', .515, .932, .0075), -1), '#54575a', .6)
    b = A('siper'); b.carp(kis(1 - 1.6 * (b.x - .50), .55, 1))                            # iç yüzü derinde matlaşır
    # tablet düğmeleri ve klima
    b = A('tus'); X, Y, Z = pano(b, -.15, (.476, .872, 0)); ic_ = (np.abs(X) < .025) & (np.abs(Z) < .13) & (np.abs(Y) < .1)
    for i, ad in enumerate(('kilit', 'oncam', 'uclu', 'arkacam', 'ECO', 'A')):
        simge(b, ad, Z, Y, (i - 2.5) * .0308, -.042, .0088, ic_ & (X < -.006))
    simge(b, 'MENÜ', Z, Y, -.036, -.071, .0072, ic_ & (X < -.006)); simge(b, 'SES', Z, Y, .036, -.071, .0072, ic_ & (X < -.006))
    X, Y, Z = yerel(b, 'dir'); d = (np.hypot(Y, Z) < .165) & (np.abs(X) < .02) & (X < -.0062)
    for s, L in ((1, (('arti', 'eksi'), ('RES', 'O'))), (-1, (('yukari', 'asagi'), ('OK', 'TEL')))):
        for i in range(2):
            for j in range(2):
                simge(b, L[i][j], Z, Y, s * (.1025 + i * .029), .0072 - j * .018, .0080, d)
    for x, ad in ((.235, 'cam'), (.195, 'cam'), (.21, 'cam'), (-.75, 'cam')):
        for dz in ((-.012, .012) if x in (.235, .195) else (0,)):
            for s in (1, -1):
                zu = float(G.yan(x, .77)) - .094 + dz + (.002 if x < 0 else 0); simge(b, ad, b.z * s, b.x, zu, x, .0095, (b.y > .783) & (np.abs(b.x - x) < .012) & (np.abs(b.z * s - zu) < .0095))
    for i, ad in enumerate(('oncam', 'arti', 'O')):
        simge(b, ad, b.z, b.y, -.655 + i * .036, .795, .010, (b.x < .521) & (b.z < -.55) & (b.y < .815))
    b = A('klima'); X, Y, Z = pano(b, -.27, (.491, .712, 0))
    for i, z in enumerate((-.078, 0, .078)):
        R, T = np.hypot(Z - z, Y), np.degrees(np.arctan2(Y, Z - z))
        for k in range(11):
            a = 225 - 27 * k; f = np.radians((T - a + 180) % 360 - 180) * R; s = en_az(.0005 + .0003 * (k % 5 == 0) - np.abs(f), .0016 - np.abs(R - .0308)); c = AK if i else '#%02x%02x%02x' % tuple(int(p_ + (q_ - p_) * k / 10) for p_, q_ in zip((70, 150, 235), (235, 72, 58))); b.sur(np.where(X < 0, s, -1), c, .5)
    b.sur(np.where(X < 0, Yazi(Z, Y, 'A/C', -.0392, -.0275, .0058), -1), AK, .5); simge(b, 'arkacam', Z, Y, .0392, -.0275, .0078, X < 0)
    b = A('topuz_ust'); X, Y, Z = pano(b, -.27, (.491, .712, 0))
    for z, a in ((-.078, .6), (0, -.5), (.078, .9)):
        c, s = math.cos(a), math.sin(a); u, v = (Z - z) * c - Y * s, (Z - z) * s + Y * c; b.sur(en_az(.0009 - np.abs(u), .0045 - np.abs(v - .0125)), '#f2f4f5', .5)
    # direksiyon: iç dikiş, deri ekleri
    b = A('simit'); X, Y, Z = yerel(b, 'dir'); R, T = np.hypot(Y, Z), np.arctan2(Y, Z); ic_ = R < .1760; b.oluk(np.where(ic_, X, U), .0008, .0012, .45)
    for q in (-.0030, .0030):
        b.dikis(np.where(ic_, X - q, U), T * .168 + q * .7, '#8c9094', ara=.0056, uz=.0036, en=.00065)
    for a in (.33, PI - .33, -.62, PI + .62):
        b.oluk(((T - a + PI) % (2 * PI) - PI) * R, .0009, .0013, .4)
    b.carp(1 - .16 * ys(np.abs((T + PI / 2) % PI - PI / 2), .95, .7)); b = A('gobek'); X, Y, Z = yerel(b, 'dir'); b.sur(np.where(X < 0, Yazi(Z, Y, 'AIRBAG', 0, -.0555, .0056), -1), '#5a5d60', .55); s = Kutu(Z, Y, -.0905, -.060, .0905, .0405, .03); b.oluk(np.where((X < -.004) & (Y > -.03), Y - .0395 + .9 * Z * Z, U), .0008, .0011, .45)
    b = A('kolon'); X, Y, Z = yerel(b, 'dir'); b.oluk(Y + .006 + .08 * (X - .04), .0011, .0018, .3)
    b = A('kol'); X, Y, Z = yerel(b, 'dir'); on = b.nx < .15
    for s, L in ((-1, ((.166, 'O'), (.180, 'A'))), (1, ((.166, 'O'), (.180, 'I'), (.192, 'II')))):
        for z, ad in L:
            b.sur(np.where(on & (Z * s > .14), Yazi(Z, Y, ad, s * z, .035, .0062), -1), AK, .5)
        b.oluk(np.where(Z * s > .1, Z * s - .1515, U), .0008, .0012, .3)
    # vites topuzu, el freni
    b = A('vites_ust'); X, Y, Z = yerel(b, 'vit'); L = [Kutu(Z, X, c - .0004, -.0044, c + .0004, .0044) for c in (-.0062, 0, .0062)] + [Kutu(Z, X, -.0066, -.0004, .0066, .0004)] + [Yazi(Z, X, m, z, x, .0038) for m, z, x in (('1', -.0062, .0083), ('3', 0, .0088), ('5', .0062, .0083), ('2', -.0062, -.0083), ('4', 0, -.0088), ('R', .0062, -.0083))]; b.sur(en_cok(*L), '#f0f2f3', .4)
    b = A('topuzv'); X, Y, Z = yerel(b, 'vit'); b.dikis(np.where(np.abs(Z) > .008, X, U), Y, '#85898c', en=.0005); b = A('koruk'); X, Y, Z = yerel(b, 'vit')
    for a in (PI / 4, 3 * PI / 4):
        b.dikis((X * math.sin(a) - Z * math.cos(a)), Y * 1.2, '#7b7f82', en=.0006)
    b = A('elf'); X, Y, Z = yerel(b, 'elf'); b.oluk(np.where(Y < .012, Z, U), .0008, .0012, .5); b.oluk(X - .118, .0009, .0014, .4); b.dikis(np.where(Y < .012, np.abs(Z) - .003, U), X, '#7b7f82')
    # tünel ve orta sütun ekleri
    b = A('tunel'); b.oluk(np.where(b.ny > .4, np.abs(b.z) - .1135, U), .0010, .0015, .4); b.oluk(np.where(b.ny > .3, b.x - .150, U), .0009, .0013, .4); b.oluk(np.where(b.ny > .3, b.x + .24, U), .0009, .0013, .4); b = A('orta'); b.oluk(np.where(b.nx < 0, b.y - .652, U), .0009, .0014, .35); b.sur(np.where(b.nx < 0, Yazi(b.z, b.y, '12V', .046, .553, .0062), -1), '#9aa0a5', .5)
    # kapı: kumaş göğüs, birleşim derzleri, hoparlör ızgarası, cep
    b = A('kapi'); a = np.abs(b.z); p_ = pen(b.x); al = b.y - (p_ - .072); ust = .802
    for x0, x1 in ((-.345, .555), (-1.13, -.615)):
        g = Kutu(b.x, b.y, x0, ust, x1, 1.4, .02); g = en_az(g, -al); b.sur(g, '#303339', .96, 0., tane=3 / TANE); b.oluk(np.where(np.abs(g) < .02, g, U), .0011, .0020, .3); b.dikis(np.where(np.abs(g - .006) < .01, g - .006, U), b.x + b.y, '#7c8085')
    b.oluk(np.where(np.abs(b.y - .690) < .03, b.y - .690, U), .0010, .0014, .4); b.oluk(b.y - .4715, .0012, .0022, .25); b.carp(np.where(b.y < .688, .86, 1)); b.sur(np.where((b.ny > .5) & (b.y > .74) & (b.y < .79), .004, -1), '#242527', .7, tane=2 / TANE)
    b = A('hoparlor'); u, v = b.x - .475, b.y - .405; q = .0098; w = v / (q * .866); sa = np.round(w); uu = u - (sa % 2) * q / 2; k = np.hypot(uu - np.round(uu / q) * q, v - sa * q * .866); b.sur(np.where(np.hypot(u, v) < .073, .0030 - k, -1), '#040405', .95, yuk=-.002, pah=.0015)
    # tavan ve direk kaplaması ekleri
    b = A('tavan'); a = np.abs(b.z); b.oluk(np.where((a > .47) & (b.x > .1), b.x - .268, U), .0011, .0018, .4); b.oluk(np.where((np.abs(b.x + .455) < .16) & (a > .4), b.y - 1.338, U), .0011, .0018, .4); b.oluk(np.where((b.x < -1.1) & (a > .4), b.y - 1.300, U), .0011, .0018, .4); s = np.where((b.y < 1.33) | (b.x < -1.55), .01, -1); b.sur(s, '#a09e97', .84, tane=1 / TANE); k = Kutu(b.x, b.z, .022, -.055, .122, .055, .015)
    b = A('direk'); b.oluk(np.where(b.y > .4, b.y - .93, U), .0008, .0010, .6); b = A('lamba'); b.oluk(np.where(b.ny < 0, Kutu(b.x, b.z, -.040, -.052, .030, .052, .008), U), .0010, .0014, .4); b.sur(np.where(b.ny < 0, Kutu(b.x, b.z, -.038, -.050, .028, .050, .008), -1), '#d9d8d3', .22); b.oluk(np.where(b.ny < 0, b.z, U), .0008, .0010, .5)
    for s in (-1, 1):
        b = A('guneslik'); g = np.where((b.ny < 0) & (b.z * s > 0), Kutu(b.x, b.z * s, .055, .262, .128, .388, .008), -U); b.oluk(np.where(np.abs(g) < .012, g, U), .0010, .0014, .45)
    b = A('guneslik'); b.dikis(np.where(b.ny < .2, .0105 - np.abs(b.x - .092) + .058, U), b.z, '#8a8882', en=.0004)
    # koltuklar: göğüs kumaşı, yan destekler, dikişler, enine kapitone
    b = A('koltuk'); z = b.z - .36 * np.sign(b.z); a = np.abs(z); si = (b.x < -.44) & (b.y > .50); on = np.where(si, b.nx > .15, b.ny > .15); g = np.where(on, .138 - a, -1); b.sur(g, '#33363c', .97, tane=3 / TANE); b.sur(np.where(on, .0013 - np.abs(a - .1285), -1), '#8b9096', .9)
    b.oluk(np.where(on, a - .138, U), .0016, .0042, .4)
    for q in (.1335, .1425):
        b.dikis(np.where(on, a - q, U), np.where(si, b.y, b.x), '#777b80', ara=.0065, uz=.0042, en=.0007)
    for q in (.60, .72, .84, .96):
        K.k[b.i] -= np.where(si & (g > 0), .0042 * np.exp(-((b.y - q) / .0062) ** 2) * ys(g, 0, .02), 0); b.carp(1 - np.where(si & (g > 0), .22 * np.exp(-((b.y - q) / .0035) ** 2), 0))
    for q in (-.33, -.21, -.09, .02):
        K.k[b.i] -= np.where(~si & (g > 0), .0042 * np.exp(-((b.x - q) / .0062) ** 2) * ys(g, 0, .02), 0); b.carp(1 - np.where(~si & (g > 0), .22 * np.exp(-((b.x - q) / .0035) ** 2), 0))
    b.oluk(np.where(~on | (a > .2), a - .2215, U), .0012, .0028, .45); b = A('koltuk_arka'); z = np.where(np.abs(b.z) > .1, np.abs(np.abs(b.z) - .36), 9); b.oluk(z - .165, .0014, .0035, .45); b.dikis(z - .160, b.x + b.y, '#6e7277'); b = A('baslik'); z = np.abs(b.z) - .36; b.oluk(np.where(b.nx > -.5, b.y - np.where(b.x > -1, 1.162, 1.052), U), .0012, .0025, .45)
    # kemer, paspas, ayna sırtı
    b = A('kemer'); b.carp(1 - .18 * (np.abs(((b.x + .455) / .0075) % 1 - .5) < .12)); b = A('paspas'); g = Kutu(b.x, np.abs(b.z), -.025, .165, .565, .575, .02); b.oluk(np.where(b.ny > .5, g - .008, U), .0022, .003, .5); b = A('pedal'); b.oluk(((b.y / .0125) % 1 - .5) * .0125, .0022, .0025, .6)
    # köşelerde parlayan, çukurda koyulaşan ince aşınma
    b = A('torpido', 'kapi', 'tunel', 'orta', 'kolon', 'esik', 'direk'); b.carp(1 + .07 * leke(b, .13, GI))


# ---- ışık
def gok_isinimi():
    """bakis göğünün yatay yüzeye verdiği ışık (E / pi)"""
    z = (np.arange(400) + .5) / 400; p = (z + 1) / 2; L = np.array([np.interp(p, [q[0] for q in GOK], [q[1][k] for q in GOK]) for k in range(3)]); return 2 * (L * z).mean(1)


def denoise(E, w):
    """atlasta gürültü giderme: komşu pikseller, uzaydaki yeri ve yönü yakın olduğu ölçüde katılır"""
    n = E.shape[0]; k = K.N // n; dolu = K.dolu[k // 2::k, k // 2::k]; p = np.zeros((K.N, K.N, 3), np.float32); p[K.dolu] = K.p; p = p[k // 2::k, k // 2::k]; q = np.zeros((K.N, K.N, 3), np.float32); q[K.dolu] = K.n; q = q[k // 2::k, k // 2::k]; T = np.zeros_like(E); W = np.zeros((n, n, 1), np.float32); px = k / K.sik
    for i in range(-w, w + 1):
        for j in range(-w, w + 1):
            g = lambda a: np.roll(a, (i, j), (0, 1)); a = np.exp(-(np.sum((g(p) - p) ** 2, -1) / (2 * (px * 2.2) ** 2 * 2.2)) - np.maximum(0, 1 - np.sum(g(q) * q, -1)) * 9)[..., None] * (g(dolu) & dolu)[..., None]; T += g(E) * a; W += a
    return np.where(W > 0, T / np.maximum(W, 1e-6), E), dolu


def isik_pisir(n, ornek):
    s = sahne(1.); E, o = K.isik(n, ornek, None); E = E / gok_isinimi(); E, dolu = denoise(E, 3); gi = K.gruplar.index('dir'); gr = np.full((K.N, K.N), -1); gr[K.dolu] = K.g; k = K.N // n; gr = gr[k // 2::k, k // 2::k]; d = (gr == gi) & dolu; q = np.zeros((K.N, K.N, 3)); q[K.dolu] = K.n; q = q[k // 2::k, k // 2::k]
    # direksiyon döner: kendi kendini örtmesi ile çevreden gelen ışık ayrılır; ikincisi yöne bağlı düz bir işlev olur
    bg = next(a for a in s.world.node_tree.nodes if a.type == 'BACKGROUND')
    for l in list(s.world.node_tree.links):
        if l.to_node == bg:
            s.world.node_tree.links.remove(l)
    bg.inputs[0].default_value = (1, 1, 1, 1); bpy.data.objects.remove(o)
    for a in [a for a in s.objects if a.type == 'MESH']:
        bpy.data.objects.remove(a)
    P, N_, UV = K.P, K.Nr, K.UV; t = K.grup == gi; K.P, K.Nr, K.UV = P[t], N_[t], UV[t]; O_, o = K.isik(n, max(32, ornek // 3), None); K.P, K.Nr, K.UV = P, N_, UV; O_, _ = denoise(O_, 2); O_ = kis(O_.mean(-1), 0, 1); A = np.column_stack([np.ones(d.sum()), q[d]]) * O_[d][:, None]; w = np.sqrt(np.maximum(O_[d], .02))[:, None]; C = np.linalg.lstsq(A * w, E[d] * w, rcond=None)[0]; E[d] = O_[d][:, None] * .5
    i = distance_transform_edt(~dolu, return_distances=False, return_indices=True); return E[i[0], i[1]], C


def panorama(w=256, ornek=96):
    """içerinin çepeçevre görüntüsü: R içerinin parlaklığı (gök ışığına oran), G pencere payı; parlak yüzeylerin yansıması için"""
    s = sahne(1.); o = K.nesne(); im = bpy.data.images.new('renk2', K.N, K.N, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.concatenate([K.yay(K.c), np.ones((K.N, K.N, 1), np.float32)], -1).ravel()); m = bpy.data.materials.new('p'); t = m.node_tree; t.nodes.clear(); a = t.nodes.new('ShaderNodeBsdfDiffuse'); q = t.nodes.new('ShaderNodeOutputMaterial'); r = t.nodes.new('ShaderNodeTexImage'); r.image = im; t.links.new(r.outputs[0], a.inputs[0]); t.links.new(a.outputs[0], q.inputs[0]); o.data.materials.append(m); c = bpy.data.cameras.new('p'); c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; c.clip_start = .03; k = bpy.data.objects.new('p', c); s.collection.objects.link(k); s.camera = k; k.location = B(np.array(PAN)).tolist(); k.rotation_euler = (PI / 2, 0, -PI / 2); s.render.resolution_x, s.render.resolution_y = w, w // 2; s.render.film_transparent = True; s.cycles.samples = ornek; s.cycles.max_bounces = 7; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'; s.render.filepath = os.path.join(GECICI, 'kabin_pan.exr'); bpy.ops.render.render(write_still=True); e = bpy.data.images.load(s.render.filepath); a = np.zeros(w * (w // 2) * 4, np.float32); e.pixels.foreach_get(a); a = a.reshape(w // 2, w, 4); al = kis(a[..., 3], 0, 1); return np.stack([(a[..., :3] @ [.3, .59, .11]) / gok_isinimi().mean(), 1 - al], -1)


PAN = (-.05, 1.02, 0.)                       # çepeçevre görüntünün çekildiği yer


# ---- yakından görünen ince doku: dört kat, her biri 256 × 256 (yüzey yönü RG, koyuluk B)
def ince():
    r = np.random.default_rng(9); n = 256; t = np.arange(n) / n; X, Y = np.meshgrid(t, t); L = []
    a = gurultu(r, n, 40, 3, .6); b_ = gurultu(r, n, 74, 2, .6); h = np.minimum(np.abs(a - .5) * 5, 1) ** .7 * .6 + b_ * .4; L.append((h, 2.0, .10))                                   # plastik: ince buruşuk
    p = r.random((420, 2)); D = [np.full((n, n), 9.), np.full((n, n), 9.)]
    for q in p:
        d = np.hypot((X - q[0] + .5) % 1 - .5, (Y - q[1] + .5) % 1 - .5); D[1] = np.where(d < D[0], D[0], np.minimum(D[1], d)); D[0] = np.minimum(D[0], d)
    h = ys((D[1] - D[0]) * 26, .02, .42) * (.9 + .1 * gurultu(r, n, 60, 2)); L.append((h, 2.4, .22))                                                                                             # deri: hücreler
    k = 32; u, v = X * k, Y * k; i, j = np.floor(u).astype(int), np.floor(v).astype(int); c = (i + j) % 2; fu, fv = np.abs(u % 1 - .5) * 2, np.abs(v % 1 - .5) * 2; h = np.where(c, np.sqrt(np.maximum(0, 1 - fu ** 2)) * (1 - .35 * fv ** 2), np.sqrt(np.maximum(0, 1 - fv ** 2)) * (1 - .35 * fu ** 2)); w = r.random((k, k))[j % k, i % k]; h = h * (.85 + .15 * w) + .12 * gurultu(r, n, 64, 2); L.append((h, 2.6, .34))          # kumaş: dokuma
    h = gurultu(r, n, 86, 2, .8) * .7 + gurultu(r, n, 30, 3) * .3; h = (h - h.min()) / np.ptp(h); L.append((h, 3.4, .30)); O_ = []                                                                                                                   # keçe
    for h, g, k in L:
        gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * g; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * g; m = birim(np.stack([-gx, -gy, np.ones_like(h)], -1)); O_.append(np.stack([m[..., 0] * .5 + .5, m[..., 1] * .5 + .5, 1 - k * (h.mean() - h) / max(1e-6, h.std()) * .5 - .5], -1))
    return np.concatenate(O_)


def yaz_(kaba, E, C, pan):
    from ortak import yaz
    kl = os.path.join(KOK, 'cevre') if not kaba else GECICI; j, nk = K.aktar(None, {k: v[0] for k, v in TAKIM.items()}); j['isikD'] = [[round(float(q), 4) for q in a] for a in C]; j['pan'] = PAN; j['takim'] = {k: [v[1], v[2]] for k, v in TAKIM.items()}; Y_ = os.path.join(kl, 'kabin.json'); json.dump(j, open(Y_, 'w'), separators=(',', ':')); print('köşe', nk, 'json', os.path.getsize(Y_) // 1024, 'KB')
    # ışık göz alışmasına göre açılır (0,68 üs): karanlık köşeler de ince basamaklarla saklanır; renk payı yumuşatılır
    g = np.maximum(E, 0) @ [.3, .59, .11]; q = cv2.GaussianBlur(E.astype(np.float32) / np.maximum(g, 1e-4)[..., None].astype(np.float32), (0, 0), 3); E = np.maximum(g, 0)[..., None] ** .68 * (1 + (kis(q, .6, 1.6) - 1) * .7)
    n = K.normal(); oy = K.oy; c = K.yay(K.c) * oy[..., None]; yaz('kabin.webp', srgb(kis(c, 0, 1)), 88, cevir=False, klasor=kl); yaz('kabin_n.webp', n * .5 + .5, 86, cevir=False, klasor=kl); m = np.stack([K.yay(K.ta), K.yay(K.pu), K.yay(K.me)], -1); yaz('kabin_m.webp', m, 90, cevir=False, klasor=kl); yaz('kabin_l.webp', srgb(kis(E, 0, 1)), 95, cevir=False, klasor=kl); yaz('kabin_p.webp', np.dstack([srgb(kis(pan[..., 0], 0, 1)), pan[..., 1], np.zeros(pan.shape[:2])]), 92, cevir=False, klasor=kl); yaz('kabin_i.webp', ince(), 92, cevir=False, klasor=kl)


# ---- son hâlinin sürücü gözünden çekimi (boyanmış atlasla)
def deneme(ad, ornek, w, h, L):
    s = sahne(1.); o = K.nesne(); N = K.N; m = bpy.data.materials.new('d'); t = m.node_tree; t.nodes.clear(); q = t.nodes.new('ShaderNodeOutputMaterial'); b = t.nodes.new('ShaderNodeBsdfPrincipled'); t.links.new(b.outputs[0], q.inputs[0]); n_ = K.normal(); R = lambda a, al: (lambda i: (setattr(i.colorspace_settings, 'name', 'Non-Color'), i.pixels.foreach_set(np.concatenate([a, np.ones((N, N, 1))], -1).astype(np.float32).ravel()), i)[-1])(bpy.data.images.new(al, N, N, float_buffer=True))
    def dok(a, al):
        i = t.nodes.new('ShaderNodeTexImage'); i.image = R(a, al); return i
    c = dok(K.yay(K.c) * K.oy[..., None], 'c'); t.links.new(c.outputs[0], b.inputs['Base Color']); r = dok(np.dstack([K.yay(K.pu), K.yay(K.me), np.zeros((N, N))]), 'r'); a = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(r.outputs[0], a.inputs[0]); t.links.new(a.outputs[0], b.inputs['Roughness']); t.links.new(a.outputs[1], b.inputs['Metallic']); e = dok(n_ * .5 + .5, 'n'); f = t.nodes.new('ShaderNodeNormalMap'); t.links.new(e.outputs[0], f.inputs['Color']); t.links.new(f.outputs[0], b.inputs['Normal']); o.data.materials.append(m); s.cycles.samples = ornek; s.cycles.max_bounces = 6; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.view_settings.view_transform = 'Standard'; s.view_settings.exposure = 1.6
    for i, (y, bk, fv, *g) in enumerate(L):
        goz_kamera(s, y, bk, fv, w, h); s.render.filepath = os.path.join(GECICI, f'{ad}_{i}.png'); bpy.ops.render.render(write_still=True)


# ---- kaba bakış: parça başına düz renk
RENK = dict(tavan='#a7a49d', torpido='#2e2f31', siper='#27282a', kume='#0c0d0e', krom='#cfd3d6', halka='#cfd3d6', saten='#9ea2a5', tablet='#070708', ekran='#101418', klima='#070708', serit='#070708', siyah='#0a0a0b', koyu='#1b1c1e', kanat='#1d1e20', esik='#1e1f21', ayak='#17181a', goz='#0b0b0c', topuz='#1f2022', topuz_ust='#2a2b2d', orta='#28292b', kolon='#242527', kol='#1c1d1f', simit='#1f2021', gobek='#232426', tus='#26282b', tunel='#28292b', koruk='#1a1b1c', topuzv='#1d1e20', vites_ust='#0e0f10', elf='#1f2022', pedal='#1a1a1b', kapi='#2f3032', direk='#8e8c86', hoparlor='#1c1d1f', koltuk='#2b2d31', koltuk_arka='#2b2d31', baslik='#242629', pandizot='#1d1e20', guneslik='#a19e97', lamba='#b9b7b1', tutamak='#9b9992', ayna='#121314', kemer='#17181a', fitil='#0c0d0e', hali='#161718', paspas='#1c1d1f')
METAL = dict(krom=.12, halka=.15, saten=.36)
PARLAK = dict(tablet=.07, klima=.08, serit=.08, siyah=.1, ekran=.1, kume=.3)


GOK = ((0, (.30, .29, .27)), (.485, (.34, .33, .31)), (.515, (1.25, 1.28, 1.30)), (.62, (.98, 1.05, 1.15)), (1, (.72, .86, 1.10)))


def sahne(gok=1.):
    """gök, yer ve dış kabuk (camlar açık)"""
    from ortak import temizle
    s = temizle(); w = s.world.node_tree; n = w.nodes; bg = n['Background'] if 'Background' in n else next(q for q in n if q.type == 'BACKGROUND'); g = n.new('ShaderNodeNewGeometry') if False else n.new('ShaderNodeTexCoord'); a = n.new('ShaderNodeSeparateXYZ'); r = n.new('ShaderNodeValToRGB'); m = n.new('ShaderNodeMapRange'); m.inputs[1].default_value = -1; m.inputs[2].default_value = 1; w.links.new(g.outputs['Generated'], a.inputs[0]); w.links.new(a.outputs[2], m.inputs[0]); w.links.new(m.outputs[0], r.inputs[0]); w.links.new(r.outputs[0], bg.inputs[0]); e = r.color_ramp.elements
    for p, c in GOK:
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
        o = orgu(a, B(q['a'].V), q['a'].F, M_[a]); o['grup'] = q['grup']; o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=math.radians(q['aci']))
    s.cycles.samples = ornek; s.cycles.max_bounces = 6; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.view_settings.view_transform = 'Standard'; s.view_settings.exposure = 1.6; s.render.image_settings.color_depth = '8'
    for i, (y, b, f, *g) in enumerate(L or [(GOZ, (1, -.10, .17), 88)]):
        for o in s.objects:
            o.hide_render = bool(g) and o.get('grup') in g[0]
        goz_kamera(s, y, b, f, w, h); s.render.filepath = os.path.join(GECICI, f'{ad}_{i}.png'); bpy.ops.render.render(write_still=True)


BAKIS = [(GOZ, (1, -.10, .17), 88), (GOZ + [0, 0, .1], (.62, -.42, .75), 80), (GOZ, (.55, -.22, -1), 84), (np.array([.45, 1.12, .1]), (-1, -.16, -.1), 90), (np.array([-.05, 1.08, -.36]), (1, -.32, 0), 52, ('dir',)), (np.array([-.12, 1.06, -.1]), (1, -.42, .16), 50), (np.array([-.25, 1.10, -.22]), (.62, -1, .30), 62), (np.array([-.2, .95, .25]), (.42, -.24, -1), 74), (np.array([-.15, 1.05, .15]), (1, -.55, .55), 80), (GOZ, (1, -.17, -.36), 34), (GOZ, (1, -.18, .95), 34)]

# parçaların kalan üçgen payı
ORAN = dict(kapi=.36, koltuk=.45, koltuk_arka=.34, baslik=.42, tutamak=.42, hoparlor=.5, torpido=.5, simit=.62, fitil=.72, siper=.62, elf=.6, koruk=.75, ayna=.5, krom=.55, kol=.6, gobek=.75, koyu=.45, saten=.45, tablet=.65, tunel=.4, kume=.5, klima=.6, orta=.5, topuz_ust=.6, halka=.6, siyah=.55, kolon=.8, kanat=.8, topuzv=.8, serit=.7)


def seyrelt():
    for q in K.L:
        r = ORAN.get(q['ad'], 1)
        if r < 1:
            a = q['a']; b = isle(a, seyrelt=r); q['a'] = b


if __name__ == '__main__':
    t = time.time(); kur(); print('model', round(time.time() - t, 1), 'sn; üçgen', sum(sum(len(f) - 2 for f in q['a'].F) for q in K.L), flush=True)
    if 'bak' in sys.argv:
        S = {}
        for q in K.L:
            S[q['ad']] = S.get(q['ad'], 0) + sum(len(f) - 2 for f in q['a'].F)
        print(sorted(S.items(), key=lambda a: -a[1])); n = [int(a) for a in sys.argv[1:] if a.isdigit()] or [0]; bakis('kabin_bak' + ''.join(map(str, n)), 10, 800, 450, [BAKIS[i] for i in n])
    else:
        kaba = 'kaba' in sys.argv; seyrelt(); K.hazirla(1024 if kaba else 2048); print('atlas', round(time.time() - t, 1), 'sn', flush=True); boya(); print('boya', round(time.time() - t, 1), 'sn', flush=True); K.normal()
        if 'dene' in sys.argv:
            n = [int(a) for a in sys.argv[1:] if a.isdigit()] or [0]; deneme('kabin_dene' + ''.join(map(str, n)), 16, 960, 540, [BAKIS[i] for i in n])
        else:
            pan = panorama(256, 24 if kaba else 128); print('panorama', round(time.time() - t, 1), 'sn', flush=True); E, C = isik_pisir(512 if kaba else 1024, 24 if kaba else 320); print('ışık', round(time.time() - t, 1), 'sn', C.round(3).tolist(), flush=True); yaz_(kaba, E, C, pan)
    print('bitti', round(time.time() - t, 1), 'sn')
