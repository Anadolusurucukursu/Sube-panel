"""Bina yüzleri: cephe_ciz.mjs'in döktüğü renk, maske ve kabartmadan gerçek kabartma kurar, gök ışığında çeker, sıva dokusu, akıntı ve kir ekler.
  python cephe.py katman <klasör> [kaba] [ad ...]     tek tek katmanları <klasör>/<ad>_s.npz olarak üretir (yarıda kalırsa kaldığı yerden sürer)
  python cephe.py atlas <klasör>                      cevre/cephe_<n>.webp (renk), cephe_<n>_m.webp (maske), cephe_<n>_n.webp (yüzey yönü) ve cephe.json
  python cephe.py oda                                 cevre/oda.webp: camların arkasında görünen 16 oda
"""
import json, sys, time
from ortak import *
N, SON, YAN = 1024, 512, 4


def oku(k, ad):
    c = cv2.imread(f'{k}/{ad}_c.png')[..., ::-1].astype(np.float32) / 255; m = cv2.imread(f'{k}/{ad}_m.png')[..., 0].astype(np.float32) / 255; h = np.fromfile(f'{k}/{ad}_h.f32', np.float32).reshape(N, N); return dogrusal(c)[::-1].astype(np.float32), m[::-1], h[::-1].copy()      # satır 0 altta


def dalga(r, W, H, boy, oktav=4, s=.55):
    """döşenebilir gürültü: iri hücresi yaklaşık boy metre"""
    kx, ky = max(1, round(W / boy)), max(1, round(H / boy)); g = np.zeros((N, N), np.float32); top = 0; a = 1.
    for o in range(oktav):
        nx, ny = kx << o, ky << o
        if max(nx, ny) > N:
            break
        L = r.random((ny, nx)).astype(np.float32); x = np.arange(N) * nx / N; y = np.arange(N) * ny / N; i, j = x.astype(int), y.astype(int); u, v = x - i, y - j; u = u * u * (3 - 2 * u); v = (v * v * (3 - 2 * v))[:, None]; i1, j1 = (i + 1) % nx, (j + 1) % ny; g += a * ((L[np.ix_(j, i)] * (1 - u) + L[np.ix_(j, i1)] * u) * (1 - v) + (L[np.ix_(j1, i)] * (1 - u) + L[np.ix_(j1, i1)] * u) * v); top += a; a *= s
    return g / top


def yum(t):
    t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)


def katman(k, ad, s, kaba):
    t0 = time.time(); c, m, h = oku(k, ad); W, H = s['HU'] * s['ak'], s['HV'] * s['kt']; r = np.random.default_rng(sum(map(ord, ad)) * 7); X, Y = np.meshgrid((np.arange(N) + .5) / N * W, (np.arange(N) + .5) / N * H); duvar = 1 - yum((m - .36) / .05); tas = duvar * yum((m - .1) / .08)
    if ad == 'kiremit':      # oluklu kiremit: yarım yuvarlak sırt, her sıra alttakinin üstüne biner
        a = X / .2 % 1; b = Y / (H / 7) % 1; h = (.03 * np.sin(np.pi * np.clip(a / .62, 0, 1)) + .006 * np.cos(a * 6.283) + .022 * (1 - b) + dalga(r, W, H, .2, 2) * .006).astype(np.float32)
    if ad == 'cati':
        h += dalga(r, W, H, .05, 3) * .006 + dalga(r, W, H, 1.2, 2) * .02
    if ad == 'cit':
        h += dalga(r, W, H, .3, 3) * .07
    oyuk = np.zeros((N, N), np.float32); d = min(s['der'], .34)
    for i, p in enumerate(s['pen']):
        if p:
            a, b = i % s['HU'], i // s['HU']; x0, x1 = round((a + p[0]) / s['HU'] * N), round((a + p[2]) / s['HU'] * N); y0, y1 = round((b + p[1]) / s['HV'] * N), round((b + p[3]) / s['HV'] * N); oyuk[max(0, y0):y1, max(0, x0):x1] = d
    # sıva ve taş yüzü: iri leke, mala izi, ince tane
    iri, orta, ince = dalga(r, W, H, 2.2, 5), dalga(r, W, H, .28, 4), dalga(r, W, H, .035, 2); sivah = (orta - .5) * .006 + (ince - .5) * .0032; duz = 1. if ad not in ('cit',) else 0.
    c = c * (1 + duvar * duz * ((iri - .5) * .34 + (orta - .5) * .16 + (ince - .5) * .16) + (m > .38) * (m < .6) * (ince - .5) * .08)[..., None]
    # çıkıntıların (denizlik, silme, tabela) altından süzülen akıntı: sütun sütun değişir, aşağı doğru söner
    ust = np.where(oyuk > 0, 0, h); al = np.zeros(N, np.float32); ak = np.zeros((N, N), np.float32); dy = H / N; su = yum((dalga(r, W, 1e-3, .09, 3, .6)[0] - .42) * 4) * (.35 + .65 * dalga(r, W, 1e-3, .5, 2)[0]); sn = math.exp(-dy / .62)
    for tur in range(2):
        for y in range(N - 1, -1, -1):
            cik = ust[(y + 1) % N] - ust[y]; al = np.where((oyuk[y] > 0) | (ust[y] > .05), 0, np.maximum(al * sn, np.where(cik > .035, su, 0))); ak[y] = al
    c = c * (1 - .36 * ak * duvar * (1 if ad != 'cit' else 0))[..., None] * np.array([1, .985, .96], np.float32) ** (ak * duvar)[..., None]
    # gök ışığında çekim
    temizle(); pay = 24; hh = np.pad(h - oyuk + sivah * duvar * .5, pay, 'wrap'); cc = np.pad(c, ((pay, pay), (pay, pay), (0, 0)), 'wrap'); n = N + 2 * pay; w0, h0 = W / N, H / N; o = izgara('yuz', w0 * (n - 1), h0 * (n - 1), n - 1, n - 1, lambda a, b: hh, boyali('yuz'), (.5 - pay) * w0, (.5 - pay) * h0); boya(o, np.clip(cc, 0, .92)); kamera(0, 0, W, H); sc = bpy.context.scene; sc.render.pixel_aspect_x, sc.render.pixel_aspect_y = (W / H, 1) if W >= H else (1, H / W); re = cek(f'cephe_{ad}', N, N, 'renk', 6 if kaba else 18)[::-1, :, :3]
    # vitrinin arkası: oda.py'nin çektiği dükkân içi (kendi ışığıyla), camın üstündeki doğrama kalır
    for od, u, v, w, b, alt in s.get('vit', []):
        a = cv2.imread(f'{k}/ic_{od}.png')[..., ::-1].astype(np.float32) / 255; a = dogrusal(a[int(round(a.shape[0] * (1 - alt))):])[::-1]; x0, x1, y0, y1 = (int(round(q * N)) for q in (u, u + w, v, v + b)); a = cv2.resize(a.astype(np.float32), (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA); q = yum((m[y0:y1, x0:x1] - .7) / .2)[..., None]; re[y0:y1, x0:x1] = re[y0:y1, x0:x1] * (1 - q) + a * q
    # yüzey yönü: pencere oyuğu sayılmaz (oyunda ayrıca gömülür)
    hn = h + sivah * duvar; nx = -(np.roll(hn, -1, 1) - np.roll(hn, 1, 1)) / (2 * w0); ny = -(np.roll(hn, -1, 0) - np.roll(hn, 1, 0)) / (2 * h0); kes = np.clip(np.hypot(nx, ny) / 1.4, 1, None); nor = np.stack([nx / kes, ny / kes, np.ones_like(nx)], -1); nor /= np.linalg.norm(nor, axis=-1, keepdims=True); f = N // SON; kc = lambda a: cv2.resize(a.astype(np.float32), (SON, SON), interpolation=cv2.INTER_AREA); nor = kc(nor); nor /= np.linalg.norm(nor, axis=-1, keepdims=True); re = kc(re); mm = kc(m)
    np.savez_compressed(f'{k}/{ad}_s.npz', c=(srgb(re) * 255 + .5).astype(np.uint8), m=(mm * 255 + .5).astype(np.uint8), n=(nor * 127.5 + 128).clip(0, 255).astype(np.uint8)); print(ad, f'{time.time() - t0:.1f} sn', 'ton', np.round(srgb(re.reshape(-1, 3).mean(0)) * 255), 'eski', np.round(srgb(oku(k, ad)[0].reshape(-1, 3).mean(0)) * 255), flush=True)


def atlas(k):
    M = json.load(open(f'{k}/katman.json')); L = list(M); n = YAN * YAN
    for q in range(-(-len(L) // n)):
        A = [np.zeros((YAN * SON, YAN * SON, 3), np.uint8), np.zeros((YAN * SON, YAN * SON), np.uint8), np.full((YAN * SON, YAN * SON, 3), 128, np.uint8)]
        for i, ad in enumerate(L[q * n:q * n + n]):
            z = np.load(f'{k}/{ad}_s.npz'); y, x = i // YAN * SON, i % YAN * SON
            for a, b in zip(A, 'cmn'):
                a[y:y + SON, x:x + SON] = z[b]
        from PIL import Image
        for a, e, o in ((A[0], '', dict(quality=80)), (A[1], '_m', dict(lossless=True)), (A[2], '_n', dict(quality=78))):
            y = os.path.join(CIKTI, f'cephe_{q}{e}.webp'); Image.fromarray(a).save(y, 'WEBP', method=6, **o); print(os.path.basename(y), os.path.getsize(y) // 1024, 'KB')
    for a in M:
        M[a].pop('tane', None); M[a].pop('vit', None)
    json.dump(dict(yan=YAN, katman=M), open(os.path.join(CIKTI, 'cephe.json'), 'w'), separators=(',', ':'))


if __name__ == '__main__':
    is_ = sys.argv[1]
    if is_ == 'katman':
        k = sys.argv[2]; M = json.load(open(f'{k}/katman.json')); kaba = 'kaba' in sys.argv; sec = [a for a in sys.argv[3:] if a != 'kaba'] or list(M)
        for ad in sec:
            if len(sys.argv) > 4 or not os.path.exists(f'{k}/{ad}_s.npz'):
                katman(k, ad, M[ad], kaba)
    elif is_ == 'atlas':
        atlas(sys.argv[2])
