"""Camların arkası: pencerelerin ardındaki 16 oda ve 11 dükkânın içi, gerçek üç boyutlu odalardan çekilir.
  python oda.py pencere [kaba]            cevre/oda.webp            4 × 4 kare: 0-7 ev, 8-15 iş yeri (sol alttan)
  python oda.py dukkan <klasör> [kaba]    <klasör>/ic_<ad>.png      cephe.py zemin kat katmanlarına yerleştirir
"""
import sys
from ortak import *
from agac import Orgu


class Oda(Orgu):
    """dışarıdan içeri bakış: x sağa, y içeri (derinlik), z yukarı"""
    def __init__(self, tohum):
        super().__init__(); self.r = np.random.default_rng(tohum); self.isik = Orgu()

    def kutu(self, x, y, z, w, d, h, renk, oyna=0.):
        """x, y, z: sol, ön, alt köşe"""
        c = np.array(lin(renk) if isinstance(renk, str) else renk) * (1 + (self.r.random() - .5) * oyna); V = [(x + i * w, y + j * d, z + k * h) for k in (0, 1) for j in (0, 1) for i in (0, 1)]; self.ekle(V, [(0, 1, 5, 4), (1, 3, 7, 5), (3, 2, 6, 7), (2, 0, 4, 6), (4, 5, 7, 6), (0, 2, 3, 1)], c)

    def sil(self, x, y, z, r0, r1, h, renk, n=14, oyna=0.):
        c = np.array(lin(renk) if isinstance(renk, str) else renk) * (1 + (self.r.random() - .5) * oyna); f = np.arange(n) / n * 6.2832; V = [(x + math.cos(a) * r0, y + math.sin(a) * r0, z) for a in f] + [(x + math.cos(a) * r1, y + math.sin(a) * r1, z + h) for a in f]; self.ekle(V, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n, 2 * n))], c)

    def kure(self, x, y, z, r, renk, ez=1., oyna=0., n=10, m=6):
        c = np.array(lin(renk) if isinstance(renk, str) else renk) * (1 + (self.r.random() - .5) * oyna); V = []; F = []
        for j in range(m + 1):
            for i in range(n):
                a, b = i / n * 6.2832, (j / m - .5) * 3.1416; V.append((x + math.cos(a) * math.cos(b) * r, y + math.sin(a) * math.cos(b) * r, z + math.sin(b) * r * ez))
        for j in range(m):
            for i in range(n):
                F.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
        self.ekle(V, F, c)

    def panel(self, x, y, z, w, d, renk=(1., .95, .86)):
        """tavanda ışık paneli"""
        self.isik.ekle([(x, y, z), (x + w, y, z), (x + w, y + d, z), (x, y + d, z)], [(0, 3, 2, 1)], renk)

    def kabuk(self, w, d, h, duvar, yer, tavan='#e8e6e0', arka=None):
        e = .04; self.kutu(-e, 0, -e, w + 2 * e, d, e, yer); self.kutu(-e, 0, h, w + 2 * e, d, e, tavan); self.kutu(-e, 0, 0, e, d, h, duvar); self.kutu(w, 0, 0, e, d, h, duvar); self.kutu(-e, d, 0, w + 2 * e, e, h, arka or duvar)

    def perde(self, x, w, z0, z1, y, renk, kivrim=.05, gecir=.5, ad='perde'):
        """kıvrımlı kumaş; ayrı nesne, arkası sezilir"""
        n = max(24, int(w / .012)); X = np.linspace(x, x + w, n); f = np.cumsum(.10 + self.r.random(n) * .13); Y = y + np.sin(f) * kivrim + np.sin(f * .37) * kivrim * .4; m = 14; Z = np.linspace(z0, z1, m); V = [(X[i], Y[i] * 1. + (z1 - z) * .02 * math.sin(i * .3), z) for z in Z for i in range(n)]; F = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(m - 1) for i in range(n - 1)]; k = M(ad); b = k.yay(renk); t = k.d('BsdfTranslucent'); t.inputs[0].default_value = (*lin(renk), 1); q = k.d('MixShader'); q.inputs[0].default_value = .4; k.bag(b, 0, q, 1); k.bag(t, 0, q, 2); s = k.d('BsdfTransparent'); u = k.d('MixShader'); u.inputs[0].default_value = gecir; k.bag(q, 0, u, 1); k.bag(s, 0, u, 2); k.bag(u, 0, k.son, 0); orgu(ad, V, F, k, True)

    def kur(self, guc=6.):
        V = np.concatenate(self.V); o = orgu('oda', V, self.F, boyali('oda', .05, 60.)); boya(o, np.concatenate(self.C))
        if self.isik.V:
            k = M('isik'); e = k.d('Emission', Strength=guc); a = k.d('Attribute', dict(attribute_name='renk')); k.bag(a, 0, e, 0); k.bag(e, 0, k.son, 0); q = orgu('isik', np.concatenate(self.isik.V), self.isik.F, k); boya(q, np.concatenate(self.isik.C))


def goz(x, z, w, h, uzak=7.):
    """pencereyi (x, z, w × h, y = 0 düzlemi) tam dolduran, dışarıdan bakan kamera"""
    K = bpy.data.cameras.new('goz'); c = bpy.data.objects.new('goz', K); bpy.context.scene.collection.objects.link(c); bpy.context.scene.camera = c; c.location = (x + w / 2, -uzak, z + h * .5); c.rotation_euler = (math.pi / 2, 0, 0); K.sensor_width = max(w, h); K.lens = uzak; K.sensor_fit = 'AUTO'; K.clip_end = 60


def cekim(ad, w, h, ornek):
    s = bpy.context.scene; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.render.resolution_x, s.render.resolution_y = w, h; s.cycles.samples = ornek; s.cycles.max_bounces = 6; s.cycles.diffuse_bounces = 4; s.cycles.transparent_max_bounces = 12; s.view_layers[0].material_override = None; y = os.path.join(GECICI, ad + '.png'); s.render.filepath = y; bpy.ops.render.render(write_still=True); a = cv2.imread(y, cv2.IMREAD_UNCHANGED).astype(np.float32) / 65535; return a[..., [2, 1, 0]]


DUVAR = ['#d8d0c2', '#cfd3d0', '#dcd2bd', '#c9c1b4', '#d6c7b5', '#c4ccd1']


def masa(o, x, y, en=.8, renk='#7a5a3c', ortu=None):
    o.kutu(x, y, .72, en, en, .035, ortu or renk); [o.kutu(x + a, y + b, 0, .05, .05, .72, renk) for a in (.03, en - .08) for b in (.03, en - .08)]


def sandalye(o, x, y, renk='#5a4030', don=1):
    o.kutu(x, y, .43, .42, .42, .045, renk); [o.kutu(x + a, y + b, 0, .035, .035, .43, renk) for a in (.02, .36) for b in (.02, .36)]; o.kutu(x, y + (.38 if don > 0 else 0), .47, .42, .035, .45, renk)


def raflar(o, x, y, w, h, kat, urun, renk='#c9c4ba', d=.34):
    """raf takımı; ürünler yan yana aynı maldan birkaç tane dizilir"""
    o.kutu(x, y + d, 0, w, .03, h, renk); [o.kutu(x + a, y, 0, .03, d, h, renk) for a in (0, w - .03)]; e = (h - .12) / kat
    for k in range(kat):
        z = .1 + k * e; o.kutu(x, y, z - .025, w, d, .025, renk); u = x + .05
        while u < x + w - .12:
            tur, b, bo, c = urun(o.r); say = int(o.r.integers(2, 6)); bo = min(bo, e - .07)
            for _ in range(say):
                if u + b > x + w - .04:
                    break
                if tur == 'kutu':
                    o.kutu(u, y + .03, z, b * .94, .16, bo, c, .1); o.kutu(u + b * .12, y + .028, z + bo * .55, b * .7, .003, bo * .25, '#ece8dc')
                elif tur == 'sise':
                    o.sil(u + b / 2, y + .08, z, b * .46, b * .46, bo * .68, c, 10, .1); o.sil(u + b / 2, y + .08, z + bo * .68, b * .44, b * .16, bo * .2, c, 10); o.sil(u + b / 2, y + .08, z + bo * .88, b * .18, b * .18, bo * .1, '#e4e0d6', 8)
                elif tur == 'somun':
                    o.kure(u + b / 2, y + .13, z + bo * .42, b * .5, c, .8, .25)
                u += b
            u += .015 + o.r.random() * .03


def ev(i, kaba):
    """0-7: konut penceresi. 1,4 × 1,4 m açıklık, döşemeden 0,9 m yukarıda"""
    temizle(); o = Oda(40 + i); r = o.r; W, D, H = 3.6, 3.4, 2.7; X = 1.1; dunya_isigi(.8); o.kabuk(W, D, H, DUVAR[i % 6], '#8a6b4c'); w = 1.4; o.kutu(-.04, -.02, 0, X + .04, .1, H, '#cfcac0'); o.kutu(X + w, -.02, 0, W - X - w + .04, .1, H, '#cfcac0'); o.kutu(X, -.02, 0, w, .1, .9, '#cfcac0'); o.kutu(X, -.02, 2.3, w, .1, .4, '#cfcac0')
    o.kutu(.3, D - .5, 0, 1.5, .45, 2.1, '#6d5138'); [o.kutu(.35 + a * .5, D - .52, .1, .46, .02, 1.9, '#7d5f44') for a in range(3)]; o.kutu(2.1, D - .9, .0, 1.3, .8, .45, '#7c7a86'); o.kutu(2.1, D - .2, .45, 1.3, .2, .45, '#6f6d7a'); o.kutu(1.2, D - .03, 1.5, .7, .02, .5, '#4c5c66'); o.kutu(1.24, D - .035, 1.54, .62, .02, .42, '#b9a982'); o.sil(W / 2, D * .5, 2.05, .24, .13, .2, '#efe3c8'); o.sil(W / 2, D * .5, 2.25, .008, .008, .45, '#333')
    o.sil(2.2, .75, 0, .16, .2, .3, '#8a5236'); [o.kure(2.2 + r.normal() * .16, .75 + r.normal() * .1, .55 + r.random() * .5, .09 + r.random() * .05, '#3f5a2c', .5, .5) for _ in range(16)] if i in (0, 5) else None
    if i == 1:
        o.perde(X - .1, w + .2, .8, 2.42, .16, '#f2efe6', .035, .22)
    if i in (2, 6):
        o.perde(X - .05, .5, .5, 2.42, .2, '#b7a07c' if i == 2 else '#8e9aa0', .05, 0.); o.perde(X + w - .45, .5, .5, 2.42, .2, '#b7a07c' if i == 2 else '#8e9aa0', .05, 0.); o.perde(X, w, .8, 2.42, .3, '#f4f2ec', .03, .62, 'tul')
    if i == 3:
        o.perde(X - .1, w * .62, .5, 2.42, .16, '#a5735a', .05, 0.); o.perde(X + w * .5, w * .6, .5, 2.42, .2, '#f1eee6', .03, .4, 'tul')
    if i == 4:
        [o.kutu(X, .03, 2.3 - k * .05 - .046, w, .02, .044, '#d9d6cd') for k in range(12)]; o.perde(X, w, .8, 2.3, .3, '#f4f2ec', .03, .6, 'tul')
    if i == 5:
        for k in range(4):
            x = X + .22 + k * .32; o.sil(x, .16, .9, .06, .085, .13, '#9c5a3a'); [o.kure(x + r.normal() * .07, .16 + r.normal() * .03, 1.08 + r.random() * .18, .04 + r.random() * .035, ['#4a6a30', '#5e7f3c', '#b8433c'][int(r.random() * 2.3)], .6, .4) for _ in range(12)]
        o.perde(X, w, .8, 2.42, .34, '#f1ede2', .03, .5, 'tul')
    if i == 6:
        o.perde(X, w, .85, 1.55, .12, '#efe9da', .03, .25, 'yarim')
    if i == 7:
        [o.kutu(X, .03, 2.3 - k * .05 - .046, w, .02, .044, '#cfcbc0') for k in range(27)]
    if i in (0, 3, 5):
        o.isik.ekle([(W / 2 - .1, D * .5 - .1, 2.06), (W / 2 + .1, D * .5 - .1, 2.06), (W / 2 + .1, D * .5 + .1, 2.06), (W / 2 - .1, D * .5 + .1, 2.06)], [(0, 3, 2, 1)], (1, .8, .55))
    o.kur(9.); goz(X, .9, w, 1.4); return cekim(f'ev{i}', 256, 256, 24 if kaba else 72)


def buro(i, kaba):
    """8-15: iş yeri penceresi. 2,2 × 2,2 m açıklık"""
    temizle(); o = Oda(80 + i); r = o.r; W, D, H = 5., 6., 2.9; X, w = 1.4, 2.2; dunya_isigi(.75); o.kabuk(W, D, H, '#dcdcd8', '#7d8084', '#e9e9e6'); o.kutu(-.04, -.02, 0, X + .04, .1, H, '#c9cac8'); o.kutu(X + w, -.02, 0, W - X - w + .04, .1, H, '#c9cac8'); o.kutu(X, -.02, 0, w, .1, .4, '#c9cac8'); o.kutu(X, -.02, 2.6, w, .1, .3, '#c9cac8')
    for y in (1.2, 3.2, 5.):
        for x in (.7, 2.1, 3.5):
            if (i + int(x) + int(y)) % 4:
                o.panel(x, y, H - .01, .6, .6)
            else:
                o.kutu(x, y, H - .012, .6, .6, .01, '#f4f4f0')
    for y in (1.5, 3.4):
        for x in (.4, 2.0, 3.5):
            o.kutu(x, y, .7, 1.3, .7, .04, '#c8b291' if i % 2 else '#e5e5e1'); o.kutu(x + .03, y + .05, 0, .04, .6, .7, '#8d9093'); o.kutu(x + 1.23, y + .05, 0, .04, .6, .7, '#8d9093'); o.kutu(x + .4, y + .3, .86, .52, .03, .32, '#14171a'); o.kutu(x + .62, y + .3, .74, .08, .05, .12, '#2a2d30'); o.kutu(x + .4, y - .5, .45, .48, .46, .07, '#2c3036'); o.kutu(x + .4, y - .52, .52, .48, .06, .55, '#2c3036'); o.sil(x + .64, y - .27, .06, .03, .03, .4, '#777'); o.kutu(x + .1 + r.random() * .2, y + .15, .74, .21, .29, .02 + r.random() * .06, '#f1efe8')
    if i in (9, 11, 14):
        o.kutu(.1, D - .5, 0, 4.8, .4, 2., '#a9acae'); [o.kutu(.15 + k * .1, D - .52, .15 + .45 * j, .075, .05, .32, ['#3b5877', '#77342e', '#2f3a3a', '#d8d4c6', '#5b6b4a'][int(r.integers(5))], .3) for k in range(46) for j in range(4)]
    if i in (11, 15):
        o.kutu(2.55, .1, 0, .08, 5.8, H, '#c3c8ca')
    if i in (10, 12, 13):
        o.sil(3.3, .6, 0, .17, .2, .36, '#e2e2de'); [o.kure(3.3 + r.normal() * .16, .6 + r.normal() * .14, .7 + r.random() * .8, .09 + r.random() * .06, '#3d5a30', .45, .5) for _ in range(20)]
    kap = {8: .55, 9: 0, 10: 1., 11: .12, 12: .3, 13: 0, 14: .2, 15: .72}[i]
    for k in range(int(kap * 2.2 / .05)):      # jaluzi
        z = 2.6 - k * .05; y0 = .08; o.ekle([(X, y0, z - .034), (X + w, y0, z - .034), (X + w, y0 + .035, z - .012), (X, y0 + .035, z - .012)], [(0, 1, 2, 3)], np.array(lin('#d5d3cb')) * (.95 + r.random() * .1))
    o.kur(5.); goz(X, .4, w, 2.2); return cekim(f'buro{i}', 256, 256, 24 if kaba else 72)


CANLI = ['#a8322c', '#c98a2a', '#2f5d8c', '#3f7a46', '#e6e1d3', '#d9c27a', '#7a4a34', '#b95a34', '#8aa3b0', '#f0eee6', '#6d2f4a', '#d06a3a']


def dukkan(ad, kaba):
    """vitrin içi: 3,02 m en, 2,52 m boy, zeminden 0,3 m yukarıda başlar"""
    temizle(); o = Oda(sum(map(ord, ad))); r = o.r; W, D, H = 3.3, 4.6, 2.95; dunya_isigi(.42); mal = lambda L: (lambda q: (('kutu', .07 + q.random() * .11, .12 + q.random() * .16, L[q.integers(len(L))]) if q.random() < .62 else ('sise', .06 + q.random() * .035, .2 + q.random() * .1, L[q.integers(len(L))])))
    par = lambda c=(1., .94, .84): [o.panel(x, y, H - .02, .9, .14, c) for x in (.3, 1.9) for y in (.7, 2.1, 3.5)]
    if ad == 'market':
        o.kabuk(W, D, H, '#e4e2da', '#b9b3a6'); raflar(o, .1, D - .45, 3.1, 2.2, 6, mal(CANLI)); raflar(o, .5, 1.5, 2.3, 1.5, 4, mal(CANLI)); raflar(o, .05, 2.6, 1.1, 1.9, 5, mal(CANLI)); [o.kutu(.3 + k * .62, .35, 0, .5, .4, .32, '#b08a56', .1) for k in range(4)]; [o.kure(.4 + k * .62 + a * .13, .48 + b * .13, .36, .065, ['#c8421f', '#d8a32a', '#5d8a35', '#b9302c'][k], 1., .2) for k in range(4) for a in range(3) for b in range(2)]; par()
    elif ad == 'eczane':
        o.kabuk(W, D, H, '#eef0ee', '#d3d4d0'); raflar(o, .1, D - .45, 3.1, 2.3, 7, mal(['#f0efe9', '#e8ecee', '#c9dbe2', '#dfe8d9', '#efe3cf', '#d88a84', '#7fa8bd']), '#f2f3f1'); raflar(o, .05, 1.4, .9, 2., 6, mal(['#f0efe9', '#cfe0d0', '#e6d0c6', '#b7cfdc']), '#f2f3f1'); o.kutu(1.3, 2.4, 0, 1.8, .5, 1.02, '#dfe5e2'); o.kutu(1.3, 2.38, 1.02, 1.8, .56, .04, '#8fb09a'); o.kutu(2.2, 2.5, 1.06, .35, .04, .28, '#1d2124'); o.kutu(1.5, D - .5, 2.42, .34, .04, .11, '#2c8a4a'); o.kutu(1.615, D - .5, 2.305, .11, .04, .34, '#2c8a4a'); par((1, 1, .96))
    elif ad == 'firin':
        o.kabuk(W, D, H, '#c9a878', '#a08568', '#d9cdb8'); EK = lambda q: ('somun', .16 + q.random() * .07, .15, ['#b67a3c', '#c48c4a', '#a3682e', '#d2a262'][q.integers(4)]); raflar(o, .1, D - .5, 3.1, 2.1, 5, EK, '#7a5634', .4); o.kutu(.2, 1.9, 0, 2.9, .6, .95, '#6d4a2c'); o.kutu(.2, 1.88, .95, 2.9, .64, .04, '#d9d2c2'); [o.kure(.35 + k * .2, 2.1 + (k % 2) * .2, 1.05, .08, ['#c88f4c', '#b87838', '#e0b46c'][k % 3], .65, .2) for k in range(14)]; [o.kutu(.25 + k * .75, .3, .5, .6, .45, .05, '#8a6238') for k in range(4)]; [o.kure(.36 + k * .75 + a * .19, .42 + b * .2, .6, .085, '#bd8442', .7, .3) for k in range(4) for a in range(3) for b in range(2)]; [o.kutu(.25 + k * .75, .3, 0, .6, .45, .5, '#6d4a2c') for k in range(4)]; par((1, .82, .58))
    elif ad == 'kafe':
        o.kabuk(W, D, H, '#6a6258', '#7a6450', '#4a4640', '#3d4a42'); [(masa(o, x, y, .65, '#7d5b3c'), sandalye(o, x + .1, y - .5, '#3d3630', -1), sandalye(o, x + .1, y + .75, '#3d3630')) for x, y in ((.25, .8), (2.1, 1.0), (.4, 2.5))]; o.kutu(1.5, 3.3, 0, 1.7, .6, 1.05, '#5d4330'); o.kutu(1.5, 3.28, 1.05, 1.7, .64, .05, '#c9c0b0'); o.kutu(1.7, 3.5, 1.1, .6, .4, .42, '#a9adb0'); raflar(o, 1.5, D - .3, 1.7, 2.3, 4, mal(['#e9e4d8', '#7a5a3c', '#c9a56a', '#4a6a5a']), '#5d4330', .2); [(o.sil(x, y, 1.95, .17, .04, .16, '#2a2a2a'), o.sil(x, y, 2.1, .006, .006, .85, '#222'), o.panel(x - .08, y - .08, 1.96, .16, .16, (4., 2.6, 1.3))) for x, y in ((.6, 1.1), (2.4, 1.3), (.75, 2.8), (2.4, 3.4))]; o.kutu(.15, D - .06, 1.2, 1.1, .02, .9, '#1f2622')
    elif ad == 'kuafor':
        o.kabuk(W, D, H, '#d9cfd0', '#b9b2ac'); [(o.kutu(W - .05, y, .95, .03, .8, 1.15, '#9fb0b8'), o.kutu(W - .3, y - .05, .85, .3, .9, .05, '#efece6'), o.kutu(W - 1.15, y + .15, .42, .55, .55, .12, '#2a2528'), o.kutu(W - 1.2, y + .15, .5, .12, .55, .65, '#2a2528'), o.sil(W - .88, y + .42, 0, .22, .04, .42, '#b9bcbf')) for y in (.8, 2.1, 3.4)]; o.kutu(.1, .6, .42, .6, 1.6, .12, '#7a3f58'); o.kutu(.05, .6, .5, .14, 1.6, .5, '#7a3f58'); raflar(o, .3, D - .3, 1.6, 2., 5, mal(['#e8e4e0', '#c9a5b4', '#8a5a78', '#efe0c8', '#5b5560']), '#f0eeea', .2); par((1, .93, .9))
    elif ad == 'servis':
        o.kabuk(W, D, H, '#a9a59c', '#5e5c58', '#8e8b84'); [o.sil(.55 + (k % 2) * .75, D - .5, .2 * 1. + (k // 2) * .22, .3, .3, .2, '#1b1c1e', 18) for k in range(8)]; [o.kutu(1.9 + a * .75, 2.2, 0, .16, .3, 2.6, '#2f5d9a') for a in range(2)]; o.kutu(2.0, 1.6, .75, .75, 1.9, .5, '#8c2f2a'); o.kutu(2.05, 2.0, 1.25, .65, 1.1, .4, '#2a2f34'); o.kutu(.1, 1.2, 0, .7, .5, .95, '#b5302a'); [o.kutu(.12, 1.19, .1 + k * .16, .66, .02, .13, '#8f2520') for k in range(5)]; par((.9, .96, 1.))
    elif ad == 'emlak':
        o.kabuk(W, D, H, '#e6e0d0', '#a99a84'); [o.kutu(.25 + (k % 5) * .58, .12, 1.0 + (k // 5) * .52, .46, .008, .42, '#f6f3ea') for k in range(15)]; [o.kutu(.29 + (k % 5) * .58, .11, 1.16 + (k // 5) * .52, .38, .006, .22, ['#8aa7bd', '#b98a64', '#9db58a', '#c9bda4', '#a3795e'][int(r.integers(5))], .3) for k in range(15)]; o.kutu(.8, 2.4, .72, 1.7, .8, .05, '#6d4a30'); o.kutu(.85, 2.45, 0, .5, .7, .72, '#6d4a30'); o.kutu(1.4, 2.7, .77, .5, .04, .36, '#15181b'); sandalye(o, 1.3, 1.7, '#2c2f33', -1); sandalye(o, 1.4, 3.4, '#2c2f33'); raflar(o, .2, D - .35, 2.9, 1.9, 4, mal(['#3b5877', '#77342e', '#2f3a3a', '#d8d4c6']), '#8a6a48', .25); par()
    elif ad == 'lokanta':
        o.kabuk(W, D, H, '#c98f5e', '#8d5a3c', '#e2d5c0', '#b5764a'); [(masa(o, x, y, .75, '#6d4428', '#efe9da'), sandalye(o, x + .16, y - .5, '#6d4428', -1), sandalye(o, x + .16, y + .85, '#6d4428'), o.sil(x + .37, y + .37, .755, .11, .12, .015, '#f7f5ef'), o.sil(x + .6, y + .55, .755, .03, .03, .1, '#c23b2a', 8)) for x, y in ((.2, .8), (2.05, .9), (.25, 2.5), (2.1, 2.6))]; o.kutu(.2, D - .75, 0, 2.9, .6, 1.05, '#c9cccb'); o.kutu(.4, D - .6, 1.9, 2.4, .5, .5, '#b9bdbd'); [o.sil(.7 + k * .5, D - .45, 1.05, .16, .17, .16, '#9fa3a4') for k in range(5)]; par((1, .84, .62))
    elif ad == 'kirtasiye':
        KT = lambda q: ('kutu', .018 + q.random() * .05, .2 + q.random() * .1, ['#a13b34', '#365a86', '#3d7048', '#d2a53a', '#e3ded0', '#6d4a7a', '#c97040', '#4a4f55'][q.integers(8)]); o.kabuk(W, D, H, '#e6e1d4', '#a89a86'); raflar(o, .1, D - .4, 3.1, 2.3, 7, KT, '#a57f56', .3); raflar(o, .05, 1.6, 1.3, 1.7, 5, KT, '#a57f56', .3); raflar(o, 2.0, 1.2, 1.2, 1.3, 4, mal(CANLI), '#a57f56', .3); o.sil(1.6, .9, 0, .2, .2, .9, '#8f9598'); [o.kure(1.6 + math.cos(k) * .12, .9 + math.sin(k) * .12, 1.0 + k * .02, .06, CANLI[k % 12], 1., .2) for k in range(12)]; par()
    elif ad == 'terzi':
        o.kabuk(W, D, H, '#ddd3c2', '#8f7455'); o.kutu(.25, 1.95, 1.75, 2.8, .03, .03, '#8f9598'); [o.kutu(.3 + k * .125, 1.85 + r.random() * .06, .65 + r.random() * .25, .07, .42, 1.05 - r.random() * .2, ['#2b2f3a', '#5a4a3f', '#7d2f34', '#e6e0d2', '#3f5646', '#8a8f96', '#b99a6a'][int(r.integers(7))], .3) for k in range(22)]; masa(o, .6, .5, .9, '#7d5b3c'); o.kutu(.8, .8, .755, .42, .17, .26, '#d9d7cf'); o.kutu(1.12, .8, .9, .1, .17, .18, '#2f3a4a'); sandalye(o, .8, 1.5, '#5a4030'); raflar(o, .2, D - .4, 2.9, 2.2, 6, lambda q: ('kutu', .12 + q.random() * .1, .12, ['#5d6f8a', '#a3554a', '#c9b48a', '#7a8a6a', '#d9d2c4', '#4a3f4f'][q.integers(6)]), '#9a7a54', .3); par()
    elif ad == 'manav':
        o.kabuk(W, D, H, '#dad8c8', '#8f8a7c')
        for sat in range(4):
            for k in range(5):
                c = ['#c8321f', '#d9791f', '#e0b22a', '#4f7f2d', '#8aa83a', '#7a2f4a', '#b9a06a', '#c9502a'][int(r.integers(8))]; x, y, z = .1 + k * .63, .3 + sat * .42, .35 + sat * .27; o.kutu(x, y, z - .12, .6, .4, .1, '#a37d4e', .15); o.kutu(x, y - .005, z - .12, .6, .02, .18, '#b48c5a', .15); [o.kure(x + .07 + a * .092, y + .08 + b * .1, z + .03 + r.random() * .03, .052, c, .95, .3) for a in range(6) for b in range(4)]
        o.kutu(0, 2.0, 0, W, .1, 1.5, '#7a5a38'); raflar(o, .2, D - .4, 2.9, 2.2, 5, mal(CANLI)); par((1, .95, .82))
    o.kur(7.); goz(.14, .3, 3.02, 2.52, 6.); return cekim('ic_' + ad, 302 if kaba else 422, 252 if kaba else 352, 24 if kaba else 72)


def ton(a, hedef):
    """gündüz dışarıdan görünen iç mekân: en parlak yerleri kısılır, ortalaması hedefe çekilir"""
    a = a * (hedef / max(1e-4, float(np.percentile(a, 60)))); return a / (1 + a * .55)


if __name__ == '__main__':
    kaba = 'kaba' in sys.argv
    if sys.argv[1] == 'pencere':
        n = 256; A = np.zeros((4 * n, 4 * n, 3), np.float32)
        for i in range(16):      # hepsi aynı pozlamayla: açık oda karanlık, tül ve panjur aydınlık kalır
            a = ev(i, kaba) if i < 8 else buro(i, kaba); a = a * (.85 if i < 8 else .42); a = cv2.resize(a / (1 + a * .35), (n, n), interpolation=cv2.INTER_AREA); y, x = (3 - i // 4) * n, i % 4 * n; A[y:y + n, x:x + n] = a; print(i, flush=True)
        onizle('oda_on.png', srgb(A)); None if kaba else yaz('oda.webp', srgb(A), 82)
    else:
        L = [a for a in sys.argv[3:] if a != 'kaba'] or ['market', 'eczane', 'firin', 'kafe', 'kuafor', 'servis', 'emlak', 'lokanta', 'kirtasiye', 'terzi', 'manav']
        for ad in L:
            a = srgb(ton(dukkan(ad, kaba), .16)); cv2.imwrite(f'{sys.argv[2]}/ic_{ad}.png', (a[..., ::-1] * 255).clip(0, 255).astype(np.uint8)); print(ad, flush=True)
