"""Gökyüzü: hacimli kümülüs bulutları ve ince tüy bulutlar, oyunun güneşiyle aynı yönden aydınlatılır.
  python gok.py [kaba] [tohum]     cevre/gok.webp: 360° yatay, 0-66° yükseklik; renk (örtücülükle çarpılmamış) + örtücülük. Mavi gök oyunda hesaplanır, bant yapmaz
Bulut yoğunluğu üç boyutlu gürültüden gelir; her pikselin ışını bulutun içinden adım adım yürütülür, her adımda güneşe doğru kalınlık ölçülür. (Cycles'ın hacim çekimi
aynı görüntüyü saatlerde, gürültülü veriyor; bu yüzden burada ayrı hesap var.) Birim: km. x doğu, y kuzey, z yukarı.
Düşey eksen ufka yakın sıklaşır: v = (yükseklik / 66°) ^ 0.7"""
import sys, time
from multiprocessing import get_context
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree
from ortak import *
GUNES = np.array([-.42, -.52, .74]); GUNES = GUNES / np.linalg.norm(GUNES); UST, UV = 66., .7; ALT, TEPE = 1.05, 2.75


def perlin3(r, n, f):
    """n³ döşenebilir gradyan gürültüsü, f hücre"""
    g = r.normal(size=(f, f, f, 3)); g /= np.linalg.norm(g, axis=-1, keepdims=True); t = np.arange(n) * f / n; i = t.astype(int); u = (t - i).astype(np.float32); s = u * u * u * (u * (u * 6 - 15) + 10); o = np.zeros((n, n, n), np.float32)
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                G = g[np.ix_((i + a) % f, (i + b) % f, (i + c) % f)].astype(np.float32); d = G[..., 0] * (u - a)[:, None, None] + G[..., 1] * (u - b)[None, :, None] + G[..., 2] * (u - c)[None, None, :]; w = [s if q else 1 - s for q in (a, b, c)]; o += d * w[0][:, None, None] * w[1][None, :, None] * w[2][None, None, :]
    return o


def worley3(r, n, f):
    """n³ döşenebilir hücre gürültüsü: 1 hücre ortası, 0 sınır"""
    k = np.stack(np.meshgrid(*[np.arange(f)] * 3, indexing='ij'), -1).reshape(-1, 3); P = (k + r.random(k.shape)) / f; t = (np.arange(n) + .5) / n; Q = np.stack(np.meshgrid(t, t, t, indexing='ij'), -1).reshape(-1, 3); d = cKDTree(P, boxsize=1.).query(Q, workers=2)[0]; return np.clip(1 - d.reshape(n, n, n).astype(np.float32) * f / 1.05, 0, 1)


def esle(x, a, b, c, d):
    return c + (x - a) / (b - a) * (d - c)


def alanlar(tohum, kaba):
    r = np.random.default_rng(int(tohum * 100)); n = 64 if kaba else 96; p = sum(perlin3(r, n, f) * g for f, g in ((3, 1.), (6, .5), (12, .25))); p = np.clip(.5 + p * .62, 0, 1); w = worley3(r, n, 4) * .6 + worley3(r, n, 8) * .28 + worley3(r, n, 16) * .12; taban = np.clip(esle(p, 0, 1, w * .75, 1), 0, 1); taban = (taban - taban.min()) / (taban.max() - taban.min())
    d = worley3(r, n, 5) * .55 + worley3(r, n, 10) * .30 + worley3(r, n, 20) * .15; m = 1024; h = gurultu(r, m, 14, 3, .5); b = gurultu(r, m, 5, 3, .5); h = (h - h.mean()) / h.std(); b = (b - b.mean()) / b.std(); hava = np.clip(.5 + .27 * (h * .8 + b * .6), 0, 1); tuy = gurultu(r, m, 6, 8, .62); return taban.astype(np.float32), d.astype(np.float32), hava.astype(np.float32), tuy.astype(np.float32)


T_BOY, D_BOY, H_BOY = 5.2, 1.15, 68.


def oku3(A, x, y, z, boy):
    n = A.shape[0]; k = n / boy; return map_coordinates(A, np.stack([x * k, y * k, z * k]), order=1, mode='grid-wrap', prefilter=False)


def yogunluk(G, x, y, z, ince=True):
    """bulut yoğunluğu, 0-1: altı düz, tepesi karnabahar gibi"""
    taban, d, hava, _ = G; h = (z - ALT) / (TEPE - ALT); n = hava.shape[0]; c = map_coordinates(hava, np.stack([y * n / H_BOY, x * n / H_BOY]), order=1, mode='grid-wrap', prefilter=False); c = np.clip((c - .56) / .30, 0, 1); o = np.zeros_like(x); s = (c > .01) & (h > 0) & (h < 1)
    if not s.any():
        return o
    x, y, z, h, c = x[s], y[s], z[s], h[s], c[s]; tepe = .20 + .80 * c * (.80 + .20 * np.sin(x * 2.1 + 1.7 * np.sin(y * 1.3)) * np.cos(y * 1.7 + x * .6)); g = np.clip(h / .06, 0, 1) * np.clip((tepe - h) / (tepe * .75), 0, 1) ** .55; b = oku3(taban, x, y, z * 1.1, T_BOY); q = np.clip(esle(b * (.55 + .45 * g), 1 - c * g * .82 - .06, 1, 0, 1), 0, 1) * np.clip(c * 3, 0, 1)
    if ince:
        k = q > 0; e = oku3(d, x[k], y[k], z[k], D_BOY) * .66 + oku3(d, y[k] + .31, z[k] + .17, x[k], D_BOY * .31) * .34; e = np.where(h[k] < .10, 1 - e, e); q[k] = np.clip(esle(q[k], (1 - e) * .60, 1, 0, 1), 0, 1)
    o[s] = q; return o


def serit(a):
    """görüntünün j0-j1 satırları"""
    G, W, H, j0, j1, N, tohum = a; r = np.random.default_rng(j0 + 7); v = (np.arange(j0, j1) + .5) / H; e = np.radians(UST * v ** (1 / UV)); u = ((np.arange(W) + .5) / W - .5) * 2 * math.pi; E, U = np.meshgrid(e, u, indexing='ij'); D = np.stack([np.sin(U) * np.cos(E), np.cos(U) * np.cos(E), np.sin(E)], -1).reshape(-1, 3); m = len(D); t0, t1 = ALT / D[:, 2], np.minimum(TEPE / D[:, 2], 95.); t1 = np.maximum(t1, t0 + .01); dt = (t1 - t0) / N; T = np.ones(m); C = np.zeros((m, 3)); jit = r.random(m); sig = 34.; mu = D @ GUNES
    hg = lambda g: (1 - g * g) / (1 + g * g - 2 * g * mu) ** 1.5; faz = .62 * hg(.55) + .30 * hg(-.15) + .08 * np.minimum(hg(.9), 14.); gunes = np.array([1., .945, .86]) * 1.50; gok = np.array([.42, .56, .78]); yer = np.array([.46, .45, .42]); ad = np.array([.025, .06, .11, .19, .32, .55]); ub = np.array([.03, .04, .06, .10, .16, .30])
    for i in range(N):
        k = np.nonzero((T > .012) & (t0 + i * dt < 95.))[0]
        if not len(k):
            break
        t = t0[k] + (i + jit[k]) * dt[k]; P = D[k] * t[:, None]; q = yogunluk(G, *P.T); s = q > .004
        if not s.any():
            continue
        k, P, q, t = k[s], P[s], q[s], t[s]; tau = np.zeros(len(k))
        for a_, b_ in zip(ad, ub):
            tau += yogunluk(G, *(P + GUNES * a_).T, ince=a_ < .1) * b_ * sig
        h = (P[:, 2] - ALT) / (TEPE - ALT); isik = sum(w * np.exp(-tau * b) * (1 + (faz[k] - 1) * f) for w, b, f in ((.60, 1., 1.), (.30, .28, .5), (.24, .07, .2))); toz = 1 - .55 * np.exp(-q * 9.); ort = gok * (.27 + .50 * h ** .7)[:, None] + yer * (.30 * (1 - h) ** 2)[:, None]; L = gunes * (isik * toz)[:, None] + ort * (.55 + .45 * np.exp(-tau * .12))[:, None]
        g = np.exp(-q * sig * dt[k]); pus = np.exp(-t / 46.)[:, None]; L = L * pus + np.array([.74, .80, .86]) * (1 - pus); C[k] += (T[k] * (1 - g))[:, None] * L; T[k] *= g
    # ince tüy bulutlar: 8 km yukarıda, rüzgârla uzamış
    y = D[:, 2]; X, Y = D[:, 0] / y * 8, D[:, 1] / y * 8; c, z = math.cos(.5), math.sin(.5); A = X * c + Y * z; B = -X * z + Y * c; n = 1024; o = lambda a, b: map_coordinates(G[3], np.stack([b * n, a * n]), order=1, mode='grid-wrap', prefilter=False); s = o(A / 120 + .1 * o(A / 60, B / 60), B / 26); w = o(A / 90 + .3, B / 90 + .7); f = np.clip((s - .50) / .28, 0, 1) ** 1.5 * np.clip((w - .42) / .22, 0, 1) * .42 * np.clip((y - .10) / .22, 0, 1); C += (T * f)[:, None] * np.array([1.02, 1.03, 1.05]); T *= 1 - f; al = 1 - T; return C.reshape(j1 - j0, W, 3).astype(np.float32), al.reshape(j1 - j0, W).astype(np.float32)


def hesapla(W, H, N, tohum, kaba):
    G = alanlar(tohum, kaba); s = np.linspace(0, H, 65 if not kaba else 17).astype(int); L = [(G, W, H, a, b, N, tohum) for a, b in zip(s[:-1], s[1:])]
    with get_context('fork').Pool(int(os.environ.get('CEK', 4))) as p:
        R = p.map(serit, L, chunksize=1)
    return np.concatenate([q[0] for q in R]), np.concatenate([q[1] for q in R])


def isle(C, al):
    """adım kumunu yumuşat, rengi örtücülüğe böl ve kenarın dışına yay"""
    b = lambda a, s: cv2.GaussianBlur(np.concatenate([a[:, -48:], a, a[:, :48]], 1), (0, 0), s)[:, 48:-48]; C, al = b(C, .75), b(al, .75); c = C / np.maximum(al, 1e-3)[..., None]; w = al.copy(); d = (al > .06).astype(np.float32)
    for s in (2, 6, 18):
        g = b(w, s); k = b(C, s) / np.maximum(g, 1e-5)[..., None]; c = c * d[..., None] + k * (1 - d[..., None]); d = np.maximum(d, (g > .02).astype(np.float32))
    c = np.where(d[..., None] > 0, c, .95); v = (np.arange(len(al)) + .5) / len(al); return c, al * np.clip((1 - v) / .08, 0, 1)[:, None]


if __name__ == '__main__':
    kaba = 'kaba' in sys.argv; tohum = next((float(a) for a in sys.argv[1:] if a != 'kaba'), 1.); t = time.time(); W, H = (1024, 216) if kaba else (3072, 640); c, al = isle(*hesapla(W, H, 90 if kaba else 220, tohum, kaba)); print('örtü', round(float(al.mean()), 3), 'renk', np.percentile(c[al > .5], [1, 10, 50, 90, 99], axis=0).round(2).tolist(), round(time.time() - t), 'sn')
    s = np.sin(np.radians(UST * ((np.arange(H) + .5) / H) ** (1 / UV)))[:, None, None]; g = np.array([.47, .645, .85]) * (1 - s ** .5) + np.array([.085, .235, .60]) * s ** .5; g = g + (np.array([.76, .80, .825]) - g) * np.exp(-s * 8.5) * .72; on = np.clip((g * (1 - al[..., None]) + c * al[..., None]) / 1.2, 0, 1); cv2.imwrite(os.path.join(GECICI, 'gok_on.png'), (srgb(on)[::-1, :, ::-1] * 255).astype(np.uint8))
    if not kaba:
        yaz('gok.webp', np.dstack([srgb(np.clip(c / 1.6, 0, 1)), al]), 86, cevir=False)
