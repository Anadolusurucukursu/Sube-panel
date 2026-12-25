"""Trafik araçlarının ortak kodu: gövdeyi kesit eğrilerinden örer; ayrıntıyı (cam, kapı aralığı, lamba, ızgara …) üç boyutlu yerinden dört yöne
(yan, ön, arka, üst) aynı anda çizer; kabartmayı Blender'da gök ışığında çekip renk, yüzey yönü ve pürüz dokusu yapar.
Eksenler oyundaki gibi: x ileri, y yukarı, z sağ. Ölçüler metre."""
import json, re, subprocess
from scipy.interpolate import PchipInterpolator
from ortak import *
YAN, ON, ARKA, USTT = 'yan', 'on', 'arka', 'ust'
PJ = [(0, .78), (.045, .93), (.14, .975), (.45, 1), (.8, .99), (1, .962)]


def tipler():
    """js/arac.js içindeki TIP tablosu"""
    t = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../js/arac.js'), encoding='utf8').read(); i = t.index('export const TIP = {') + len('export const TIP = '); j = t.index('\nconst PJ'); return json.loads(subprocess.run(['node', '-e', f'console.log(JSON.stringify({t[i:j].strip().rstrip(";")}))'], capture_output=True, text=True, check=True).stdout)


def egri(P):
    P = np.array(sorted(P), float); f = PchipInterpolator(P[:, 0], P[:, 1]); a, b = P[0], P[-1]; return lambda x: np.where(np.asarray(x) <= a[0], a[1], np.where(np.asarray(x) >= b[0], b[1], f(np.clip(x, a[0], b[0]))))


class Govde:
    def __init__(self, P):
        self.P = P; self.U, self.A, self.E, self.B, self.C = (egri(P[k]) for k in ('ust', 'alt', 'en', 'bel', 'cati')); self.on, self.arka = P['on'], P['arka']; self.yuk = max(q[1] for q in P['ust']); self.en = max(q[1] for q in P['en'])

    def kesit(self, x, k=8):
        """x'teki yarım kesit: alttan tavan ortasına (y, z)"""
        a = float(self.A(x)); w = float(self.E(x)); u = max(a + .06, float(self.U(x))); b = min(float(self.B(x)), u - .015); r = min(float(self.C(x)), w * .97); h = b - a; p = [(a + y * h, w * z) for y, z in PJ]; g = u - b; z5 = w * .962; p += [(b + g * .12, z5 - (z5 - r) * .05), (b + g * .5, z5 - (z5 - r) * .44), (b + g * .86, z5 - (z5 - r) * .93), (b + g * .96, r * .9), (b + g * .995, r * .5), (u, 0.)]
        p = np.array(p); n = len(p); d = lambda s, t: math.sqrt(math.hypot(*(s - t))) or 1e-6; o = []; t = np.arange(k)[:, None] / k
        for i in range(n - 1):
            p1, p2 = p[i], p[i + 1]; p0 = p[i - 1] if i else 2 * p1 - p2; p3 = p[i + 2] if i < n - 2 else np.array([p[n - 2][0], -p[n - 2][1]]); e, f, l = d(p0, p1), d(p1, p2), d(p2, p3); v = p2 - p1; M = v + f * ((p1 - p0) / e - (p2 - p0) / (e + f)); R = v + f * ((p3 - p2) / l - (p3 - p1) / (f + l)); o.append((2 * t ** 3 - 3 * t ** 2 + 1) * p1 + (t ** 3 - 2 * t ** 2 + t) * M + (t ** 3 - t ** 2) * R + (3 * t ** 2 - 2 * t ** 3) * p2)
        q = np.vstack(o + [p[-1:]]); q[:, 1] = np.maximum(0, q[:, 1]); return q

    def orgu(self, nx, k):
        t = np.arange(nx + 1) / nx; q = .5 - .5 * np.cos(np.pi * t); f = t * .45 + q * .55; xs = self.on + (self.arka - self.on) * f; return xs, np.stack([self.kesit(x, k) for x in xs])


class Yuz:
    """bir yönden bakış: her pikselin gövdedeki yeri (X, Y, Z), rengi, boya payı, pürüzü, metalliği ve kabartması"""
    def __init__(self, G, yon, ppm, kutu):
        self.G, self.yon, self.ppm = G, yon, ppm; self.u0, self.u1, self.v0, self.v1 = kutu; w, h = int(round((self.u1 - self.u0) * ppm)), int(round((self.v1 - self.v0) * ppm)); self.w, self.h_ = w, h; u = self.u0 + (np.arange(w) + .5) / ppm; v = self.v0 + (np.arange(h) + .5) / ppm; U, V = np.meshgrid(u, v); self.U0, self.V0 = U, V; D = np.full((h, w), np.nan)
        if yon == YAN:
            for i, x in enumerate(u):
                if G.arka <= x <= G.on:
                    q = G.kesit(x); D[:, i] = np.interp(v, q[:, 0], q[:, 1], np.nan, np.nan)
            self.X, self.Y, self.Zs = U, V, D
        elif yon == USTT:
            for i, x in enumerate(u):
                if G.arka <= x <= G.on:
                    q = G.kesit(x); j = int(np.argmax(q[:, 1])); D[:, i] = np.interp(np.abs(v), q[j:, 1][::-1], q[j:, 0][::-1], np.nan, np.nan)
            self.X, self.Y, self.Zs = U, D, -V
        else:
            s = 1 if yon == ON else -1; uc = G.on if s > 0 else G.arka; z = np.abs(u); L = np.concatenate([np.linspace(0, .35, 260), np.linspace(.352, 2.6, 420)]); onceki = np.zeros((h, w), bool)
            for d in L:
                x = uc - s * d; q = G.kesit(x); zy = np.interp(v, q[:, 0], q[:, 1], -1, -1)[:, None]; ic = (zy >= z[None]) & ~onceki; D[ic] = x; onceki |= ic
            m = np.isnan(D); D = np.where(m, np.nan, cv2.GaussianBlur(np.where(m, uc - s * 2.6, D), (0, 0), max(.8, ppm * .004))); self.X, self.Y, self.Zs = D, V, U * (-1 if s > 0 else 1)
        self.dolu = ~np.isnan(D); self.D = D * (-1 if yon == ARKA else 1); self.X, self.Y, self.Zs = (np.where(self.dolu, a, 99.) for a in (self.X, self.Y, self.Zs)); self.Z = np.abs(self.Zs); s = (h, w); self.c = np.ones((*s, 3), np.float32); self.b = np.ones(s, np.float32); self.p = np.full(s, .2, np.float32); self.m = np.zeros(s, np.float32); self.k = np.zeros(s, np.float32); self.lamba = np.zeros(s, np.float32)
    # ---- uzaklık alanları: + içeride (m). duzlem: yan (x, y), on (z, y), ust (x, z)
    _g = {}

    def _oku(self, A, kut, o, duzlem, isaretli=False, dis=-1.):
        a, b = {'yan': (self.X, self.Y), 'on': (self.Zs if isaretli else self.Z, self.Y), 'ust': (self.X, self.Zs if isaretli else self.Z)}[duzlem]; return cv2.remap(A, ((a - kut[0]) * o - .5).astype(np.float32), ((b - kut[1]) * o - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=dis)

    def alan(self, P, duzlem='yan', yum=0, isaretli=False):
        P = np.array(P, float); P = yumusat(P, True) if yum else P; an = ('a', P.tobytes()); pay = .16
        if an not in Yuz._g:
            a = P.min(0) - pay; b = P.max(0) + pay; o = min(1000., 4200 / (b - a).max()); n = np.maximum(4, ((b - a) * o).astype(int)); M = np.zeros((n[1], n[0]), np.uint8); cv2.fillPoly(M, [((P - a) * o * 16).round().astype(np.int32)], 255, shift=4); Yuz._g[an] = ((cv2.distanceTransform(M, cv2.DIST_L2, 5) - cv2.distanceTransform(255 - M, cv2.DIST_L2, 5)) / o + np.where(M > 0, -.5, .5) / o).astype(np.float32), a, o
        A, a, o = Yuz._g[an]; return self._oku(A, a, o, duzlem, isaretli, -pay)

    def cizgi(self, P, duzlem='yan', yum=0, isaretli=False):
        """çizgiye uzaklık (m), hep +"""
        P = np.array(P, float); P = yumusat(P, False) if yum else P; an = ('c', P.tobytes()); pay = .1
        if an not in Yuz._g:
            a = P.min(0) - pay; b = P.max(0) + pay; o = min(1000., 4200 / (b - a).max()); n = np.maximum(4, ((b - a) * o).astype(int)); M = np.full((n[1], n[0]), 255, np.uint8); cv2.polylines(M, [((P - a) * o * 16).round().astype(np.int32)], False, 0, 1, shift=4); Yuz._g[an] = (cv2.distanceTransform(M, cv2.DIST_L2, 5) / o).astype(np.float32), a, o
        A, a, o = Yuz._g[an]; return self._oku(A, a, o, duzlem, isaretli, pay)

    def ortu(self, s):
        return np.clip(s * self.ppm + .5, 0, 1)
    # ---- boyama
    def sur(self, s, renk, puruz=None, metal=0., boya=0., yuk=None, pah=.003):
        """s alanını boyar; yuk: çıkıntı (+) ya da çukur (-), pah: kenar eğimi"""
        o = self.ortu(s) if s.dtype != bool else s.astype(np.float32); r = np.array(lin(renk) if isinstance(renk, str) else renk, np.float32) if not isinstance(renk, np.ndarray) else renk; self.c = self.c * (1 - o[..., None]) + r * o[..., None]; self.b = self.b * (1 - o) + boya * o; self.m = self.m * (1 - o) + metal * o
        if puruz is not None:
            self.p = self.p * (1 - o) + puruz * o
        if yuk is not None:
            self.yuk(s, yuk, pah)

    def yuk(self, s, h, pah=.003):
        self.k += h * np.clip(s / pah + .5, 0, 1)

    def aralik(self, d, w=.0045, der=.009):
        """kapı, kaput aralığı: koyu dar oyuk"""
        o = np.clip((w / 2 - d) * self.ppm + .5, 0, 1); self.k -= der * np.clip((w * .9 - d) / (w * .6), 0, 1); self.c *= 1 - .9 * o[..., None]; self.b *= 1 - o; self.p = self.p * (1 - o) + .8 * o

    def hat(self, s_, a, ust=.02, alt=.12):
        """gövde kat çizgisi: s_ > 0 üst taraf; üstte kısa, altta uzun yumuşayan sırt"""
        self.k += a * np.where(s_ > 0, np.exp(-(s_ / ust) ** 2), np.exp(-(s_ / alt) ** 2))

    def bitir(self, ad, ornek=10, yer=True):
        """gök ışığında çekim → renk × gölge; kabartmadan yüzey yönü"""
        w, h, ppm = self.w, self.h_, self.ppm; o = 1 / ppm; dl = self.dolu; m0 = float(np.nanmin(self.D)) - .02 if dl.any() else 0; D = np.where(dl, self.D, m0); D = yay(D, dl, 6) + np.where(dl, self.k, 0); temizle(); k = min(1., 1500 / w); nx, ny = int(w * k), int(h * k); Dk = cv2.resize(D.astype(np.float32), (nx, ny), interpolation=cv2.INTER_AREA); C = cv2.resize(np.where(dl[..., None], self.c, .2).astype(np.float32), (nx, ny), interpolation=cv2.INTER_AREA)
        dx, dy = w * o / nx, h * o / ny; g = izgara('y', dx * (nx - 1), dy * (ny - 1), nx - 1, ny - 1, lambda a, b: Dk, boyali('y'), dx / 2, dy / 2); boya(g, np.full(C.shape, .5))
        if yer and self.yon != USTT:
            q = orgu('yer', [(-3, -self.v0, m0 - 1), (w * o + 3, -self.v0, m0 - 1), (w * o + 3, -self.v0, 6), (-3, -self.v0, 6)], [(3, 2, 1, 0)], boyali('yer')); boya(q, np.full((4, 3), .16))
        kamera(0, 0, w * o, h * o, uzak=30); sc = bpy.context.scene; sc.render.pixel_aspect_x = sc.render.pixel_aspect_y = 1; sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'; A = cek('a_' + ad, nx, ny, 'renk', ornek * 2)[::-1, :, :3].mean(-1) / .5; sc.cycles.use_denoising = False; A = cv2.resize(A.astype(np.float32), (w, h), interpolation=cv2.INTER_LINEAR); A = np.clip(A, 0, 1.15); koyu = A[..., None] ** (.9 if self.yon == USTT else .8); c = self.c * np.clip(koyu, 0, 1)
        z = cv2.GaussianBlur(self.k.astype(np.float32), (0, 0), max(.5, ppm * .0012)); a = -(np.roll(z, -1, 1) - np.roll(z, 1, 1)) * ppm / 2; b = -(np.roll(z, -1, 0) - np.roll(z, 1, 0)) * ppm / 2; t = np.clip(np.hypot(a, b) / 1.6, 1, None); n = np.stack([a / t, b / t, np.ones_like(a)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); n[~dl] = (0, 0, 1)
        return yay(np.where(dl[..., None], c, 0), dl, 8), n, yay(self.b * np.clip(koyu[..., 0], 0, 1), dl, 8), yay(self.p, dl, 8), yay(self.m, dl, 8)      # boya: rengin beyaz boyadan gelen payı; oyunda araç rengiyle çarpılır


def yay(a, dl, n):
    """dolu pikselleri kenardan dışarı yayar (dokunun kenarında saçak olmasın)"""
    a = np.where(dl[..., None] if a.ndim == 3 else dl, a, 0).astype(np.float32); w = dl.astype(np.float32); son = a.copy(); d = dl.copy()
    for s in (2, 6, 18):
        g = cv2.GaussianBlur(w, (0, 0), s); q = cv2.GaussianBlur(a, (0, 0), s) / (np.maximum(g, 1e-5)[..., None] if a.ndim == 3 else np.maximum(g, 1e-5)); y = ~d & (g > 1e-3); son[y] = q[y]; d |= y
    if (~d).any():
        son[~d] = a[dl].mean(0) if dl.any() else 0
    return son


def yumusat(P, kapali, n=10):
    """noktalardan geçen yumuşak eğri (merkezcil Catmull-Rom)"""
    P = np.array(P, float); m = len(P); o = []; al = (lambda i: P[i % m]) if kapali else (lambda i: P[i] if 0 <= i < m else 2 * P[0] - P[1] if i < 0 else 2 * P[-1] - P[-2]); t = np.arange(n)[:, None] / n
    for i in range(m if kapali else m - 1):
        p0, p1, p2, p3 = al(i - 1), al(i), al(i + 1), al(i + 2); d = lambda a, b: max(1e-6, math.hypot(*(a - b)) ** .5); e, f, l = d(p0, p1), d(p1, p2), d(p2, p3); v = p2 - p1; M = v + f * ((p1 - p0) / e - (p2 - p0) / (e + f)); R = v + f * ((p3 - p2) / l - (p3 - p1) / (f + l)); o.append((2 * t ** 3 - 3 * t ** 2 + 1) * p1 + (t ** 3 - 2 * t ** 2 + t) * M + (t ** 3 - t ** 2) * R + (3 * t ** 2 - 2 * t ** 3) * p2)
    return np.vstack(o + ([] if kapali else [P[-1:]]))


def kose(P, r, n=5):
    """çokgenin köşelerini yuvarlar"""
    P = np.array(P, float); m = len(P); r = np.broadcast_to(r, m); o = []
    for i in range(m):
        a, p, b = P[i - 1], P[i], P[(i + 1) % m]; u, v = a - p, b - p; lu, lv = np.linalg.norm(u), np.linalg.norm(v); q = min(r[i], lu * .48, lv * .48); s, e = p + u / lu * q, p + v / lv * q; t = np.linspace(0, 1, n)[:, None]; o.append((1 - t) ** 2 * s + 2 * t * (1 - t) * p + t ** 2 * e)
    return np.vstack(o)


kutu = lambda a, b, c, d, r=0.: kose([(a, b), (c, b), (c, d), (a, d)], r) if r else np.array([(a, b), (c, b), (c, d), (a, d)], float)
