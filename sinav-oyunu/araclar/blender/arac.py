"""Trafikteki ve park hâlindeki araçların dokuları.
  python arac.py [kaba] [sedan van minibus otobus kamyon]     cevre/arac_<ad>.webp (renk + tekerlek boşluğu), _m (boya payı, pürüz, metal), _n (yüzey yönü), _l (yanan yerler: stop, sinyal, far)
  python arac.py teker [kaba]                                  cevre/teker.webp, teker_n.webp: jant ve lastik yüzleri
Her araç bir atlas: üstte sağ yan (solu da odur; otobüs ve minibüste sol ayrı), altta ön, arka, üst. Yerleşim cevre/arac.json dosyasında."""
import sys
from functools import reduce
from PIL import Image, ImageDraw, ImageFont
from arac_ortak import *
SIYAH, KROM, KOYU = '#1b1c1e', '#d5d9dc', '#0d0e10'
YAZI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../yazi/barlow-latin-700.woff2')
en_az = lambda *s: reduce(np.minimum, s)
en_cok = lambda *s: reduce(np.maximum, s)


# ---- aracın içi: gerçek koltuklar, kokpit; camlardan içeri giren ışıkla çekilir
def ic_kutu(c, d, r, m, don=0., yuv=3):
    """yuvarlak köşeli kutu; c merkez (x, y, z oyun ekseninde), d boyut, don: yana eksende yatıklık (derece)"""
    import bmesh
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1.); M_ = bpy.data.meshes.new('k'); b.to_mesh(M_); b.free(); o = bpy.data.objects.new('k', M_); bpy.context.scene.collection.objects.link(o); M_.materials.append(m.m); o.scale = (d[0], d[2], d[1]); o.location = (c[0], -c[2], c[1]); o.rotation_euler = (0, math.radians(don), 0)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.select_set(False)
    if r:
        q = o.modifiers.new('b', 'BEVEL'); q.width = r; q.segments = yuv; q.limit_method = 'NONE'; M_.shade_smooth()
    return o


def ic_halka(c, R, r, m, don):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=40, minor_segments=8, location=(c[0], -c[2], c[1]), rotation=(0, math.radians(don), 0)); o = bpy.context.object; o.data.materials.append(m.m); return o


def koltuk(x, z, y, en, m, b=.62, yatik=-14, bas=True, der=.5):
    ic_kutu((x, y, z), (der, .16, en), .06, m, -4); a = math.radians(yatik); ic_kutu((x - der * .46 + math.sin(a) * b * .5, y + .05 + b * .5, z), (.13, b, en), .055, m, yatik)
    if bas:
        for k in ([0] if en < .7 else [-en * .33, en * .33]):
            ic_kutu((x - der * .46 + math.sin(a) * (b + .15), y + .05 + b + .13, z + k), (.09, .19, .25), .045, m, yatik)


class Nokta:
    """yalnız yer bilgisi taşıyan sahte görünüş: pencere biçimlerini gövde yüzlerinde de sınamak için"""
    alan = Yuz.alan; cizgi = Yuz.cizgi; _oku = Yuz._oku; _g = Yuz._g

    def __init__(self, X, Y, Zs):
        self.X, self.Y, self.Zs, self.Z = X, Y, Zs, np.abs(Zs)


def ic_kur(tip, G, pencere):
    """gövde kabuğu (pencereleri açık) ve iç donanım"""
    temizle(); xs, S = G.orgu(420, 10); nj = S.shape[1]; V = []; C = []
    for s in (1, -1):
        V.append(np.stack([np.repeat(xs, nj), -S[..., 1].ravel() * s, S[..., 0].ravel()], 1))
    V = np.vstack(V); i, j = np.meshgrid(np.arange(len(xs) - 1), np.arange(nj - 1), indexing='ij'); a = (i * nj + j).ravel(); F = np.stack([a, a + nj, a + nj + 1, a + 1], 1); F = np.vstack([F, F[:, ::-1] + len(xs) * nj]); o = V[F].mean(1); n = Nokta(*(q.reshape(-1, nj - 1).astype(np.float32) for q in (o[:, 0], o[:, 2], -o[:, 1]))); F = F[(pencere(n) < -.022).ravel()]
    kab = orgu('kabuk', V, F, boyali('kabuk')); C = np.where((V[:, 2] > G.B(V[:, 0]) + .3 * (G.yuk - G.B(V[:, 0])))[:, None], .30, .035) * np.array([[1, .99, .96]]); boya(kab, C)
    d = M('doseme'); d.yay('#3a3c40'); k = M('kokpit'); k.yay('#2b2d30'); kr = M('direk'); kr.yay('#1c1d1f'); on = G.on; T = G.P.get('cab')
    if tip in ('sedan', 'van', 'suv'):
        v = .1 if tip == 'van' else .06 if tip == 'suv' else 0; x0 = T[0]; ic_kutu((x0 - .22, .74 + v, 0), (.5, .3, 1.5), .07, k, 6); ic_kutu((x0 - .3, .92 + v, .36), (.22, .1, .42), .05, k, 10); ic_halka((x0 - .52, .86 + v, -.36 + .72), .185, .016, kr, 64); ic_kutu((x0 - .5, .84 + v, .36), (.05, .09, .15), .02, kr, 26); ic_kutu((x0 - .75, .5 + v, 0), (.9, .3, .24), .05, k)
        for z in (.37, -.37):
            koltuk(x0 - 1.02, z, .5 + v, .52, d, .62)
        koltuk(x0 - 1.88, 0, .47 + v, 1.36, d, .52, -20); ic_kutu((-.3, .3, 0), (3.2, .06, 1.6), 0, kr)
        if tip == 'sedan':
            ic_kutu((-1.62, 1.0, 0), (.62, .05, 1.4), .02, k)
        else:
            ic_kutu((-1.75, .92 + v, 0), (.62, .03, 1.35), 0, k)
        ic_kutu((x0 - .42, G.yuk - .13, 0), (.02, .07, .25), .01, kr)
    elif tip == 'minibus':
        ic_kutu((2.12, 1.05, 0), (.55, .4, 1.8), .08, k, 8); ic_halka((1.72, 1.2, .45), .2, .017, kr, 58)
        for z in (.48, -.42):
            koltuk(1.12, z, .85, .5, d, .66)
        for x in (.15, -.75, -1.65, -2.45):
            for z in (.62, .1, -.62):
                koltuk(x, z, .82, .44, d, .62)
        ic_kutu((-.3, .62, 0), (5., .06, 1.8), 0, kr)
    elif tip == 'otobus':
        kl = M('koltuk'); kl.yay('#2d4a78'); ic_kutu((4.9, 1.1, 0), (.5, .5, 2.2), .08, k); ic_halka((4.45, 1.35, .6), .24, .02, kr, 40); koltuk(3.9, .6, .95, .5, d, .7)
        for x in np.arange(2.2, -5.0, -.86):
            for z in (.85, .4, -.4, -.85):
                if z > 0 and -.95 < x < .55:
                    continue
                koltuk(x, z, .85, .42, kl, .62, -8, False, .42)
        sr = M('boru'); sr.yay('#d8b429'); ic_kutu((-.3, .42, 0), (10.2, .06, 2.4), 0, kr)
        for x in (3.4, 1.4, -.6, -2.6, -4.2):
            for z in (.62, -.62):
                bpy.ops.mesh.primitive_cylinder_add(radius=.018, depth=2.2, location=(x, -z, 1.6)); bpy.context.object.data.materials.append(sr.m)
    else:
        ic_kutu((3.42, 1.3, 0), (.4, .4, 2.0), .07, k, 6); ic_halka((3.12, 1.5, .5), .23, .019, kr, 48); koltuk(2.72, .5, 1.12, .54, d, .72); koltuk(2.72, -.45, 1.12, .84, d, .72); ic_kutu((2.12, 1.75, 0), (.04, 1.3, 2.1), 0, k)
    w = bpy.context.scene.world.node_tree; w.nodes.clear(); g = w.nodes.new('ShaderNodeNewGeometry'); s = w.nodes.new('ShaderNodeSeparateXYZ'); r = w.nodes.new('ShaderNodeValToRGB'); b = w.nodes.new('ShaderNodeBackground'); c = w.nodes.new('ShaderNodeOutputWorld'); p = w.nodes.new('ShaderNodeMath'); p.operation = 'MULTIPLY_ADD'; p.inputs[1].default_value = -.5; p.inputs[2].default_value = .5
    w.links.new(g.outputs['Incoming'], s.inputs[0]); w.links.new(s.outputs[2], p.inputs[0]); w.links.new(p.outputs[0], r.inputs[0]); w.links.new(r.outputs[0], b.inputs[0]); w.links.new(b.outputs[0], c.inputs[0]); e = r.color_ramp.elements; e[0].position = .0; e[0].color = (.16, .155, .15, 1); e[1].position = 1; e[1].color = (1., 1.08, 1.2, 1); q = e.new(.49); q.color = (.2, .2, .2, 1); q = e.new(.53); q.color = (.42, .44, .47, 1); b.inputs[1].default_value = 1.25; bpy.context.view_layer.update()
    for o in list(bpy.context.scene.objects):      # yan çekimde sahne derinliğine göre yukarı kayar: göz camdan biraz aşağı bakar
        o['m'] = [v for r in o.matrix_world for v in r]


def ic_kay(t, y0):
    from mathutils import Matrix
    for o in bpy.context.scene.objects:
        if 'm' in o:
            m = Matrix([list(o['m'])[i * 4:i * 4 + 4] for i in range(4)]); k = Matrix(((1, 0, 0, 0), (0, 1, 0, 0), (0, t, 1, abs(t) * y0), (0, 0, 0, 1))); o.matrix_basis = Matrix(); q = bpy.data.objects.get('kok') or bpy.data.objects.new('kok', None); o.parent = q; o.matrix_parent_inverse = k @ m
    bpy.context.view_layer.update()


def ic_cek(F, ad, ornek):
    """kurulu içi F yönünden, F ile aynı kadrajda çeker; açık camların ardına bulanık bir sokak karartısı koyar"""
    w, h = F.u1 - F.u0, F.v1 - F.v0; c = kamera(F.u0, F.v0, w, h, 'tepe' if F.yon == USTT else 'on', 30); q = getattr(F, 'sol', False); ic_kay((-.17 if q else .17) if F.yon == YAN else 0, F.G.en * .86)
    if F.yon == ON:
        c.location = (30, F.u0 + w / 2, F.v0 + h / 2); c.rotation_euler = (math.pi / 2, 0, math.pi / 2)
    elif F.yon == YAN and q:      # sol yan: soldan çekilir, sağ yanla aynı yöne çevrilir
        c.location = (F.u0 + w / 2, 30, F.v0 + h / 2); c.rotation_euler = (math.pi / 2, 0, math.pi)
    elif F.yon == ARKA:
        c.location = (-30, -(F.u0 + w / 2), F.v0 + h / 2); c.rotation_euler = (math.pi / 2, 0, -math.pi / 2)
    sc = bpy.context.scene; k = min(1., 1400 / F.w); sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'; a = cek('ic_' + ad, int(F.w * k), int(F.h_ * k), 'renk', ornek, saydam=True)[::-1, ::-1 if q else 1]; sc.cycles.use_denoising = False; bpy.data.objects.remove(c); a = cv2.resize(a.astype(np.float32), (F.w, F.h_), interpolation=cv2.INTER_LINEAR)
    n = gurultu(np.random.default_rng(len(ad)), 256, 4, 3, .5); b, y = np.meshgrid(np.linspace(F.u0, F.u1, F.w), np.linspace(F.v0, F.v1, F.h_)); g = np.interp(y, [F.G.yuk * .6, F.G.yuk * .72, F.G.yuk * .86, F.G.yuk], [.05, .10, .30, .42]) * (.55 + .9 * ornekle(n, (3.1, 9.), b, y)); return a[..., :3] + (1 - a[..., 3:]) * g[..., None] * np.array([.95, 1., 1.06])


# ---- ortak çizim parçaları
def cam(F, s, koyu=.62, fitil=.014, cerceve=None):
    """cam: arkasında gerçek iç görüntü; çevresinde lastik fitil. s: biçim (+ içeride)"""
    if fitil:
        F.sur(s + fitil, cerceve or '#121314', .55, 0, 0, .002)
    t = np.array([.86, .96, .93]) * koyu; k = np.clip(s / .035, 0, 1); F.sur(s, (F.ic * t * (.72 + .28 * k)[..., None] + .004).astype(np.float32), .03, 0, 0); F.yuk(s, -.004, .004)


def kol(F, x, y, w=.2, h=.03, renk=None):
    """kapı kolu: oyuk ve üstünde kabarık kol"""
    s = F.alan(kutu(x - w * .55, y - .036, x + w * .5, y + .03, .03)); F.yuk(s, -.012, .02); F.b *= 1 - .0 * F.ortu(s); s = F.alan(kutu(x - w / 2, y - h / 2, x + w / 2, y + h / 2, h * .45)); F.golge(s, .014, .5); F.yuk(s, .026, .008)
    if renk:
        F.sur(s, renk, .18, 1.)


def kemer(F, P, renk=None, en=.035):
    """çamurluk ağzı: dudak ve koyu iç kenar"""
    for a in P['aks']:
        if P['arka'] < a < P['on']:
            r = np.hypot(F.X - a, F.Y - P['R'] - .01); y = F.yon == YAN; r = np.where(y, r, 9.); d = r - P['kem']; F.yuk(np.where(y, .03 - np.abs(d - .02), -1), .007, .02); o = np.clip((.012 - d) / .006, 0, 1) * y
            if renk:
                F.sur(np.where(y, en - np.abs(d - en), -1), renk, .7, 0, 0, .006)
            F.c *= 1 - .92 * o[..., None]; F.b *= 1 - o


def bosluk(F, P):
    """tekerlek boşluğu: dokuda saydam (alt kenara kadar)"""
    a = np.ones_like(F.X)
    if F.yon == YAN:
        for x in P['aks']:
            if P['arka'] < x < P['on']:
                r = np.hypot(F.U0 - x, F.V0 - P['R'] - .01); s = np.maximum(P['kem'] - r, np.where(F.V0 < P['R'] + .01, P['kem'] - np.abs(F.U0 - x), -1)); a *= 1 - F.ortu(s)
    return a


def plaka(F, y, no='34 OYUN 1', h=.112, w=.52, yuva=True):
    """plaka: beyaz zemin, mavi şerit, uydurma numara"""
    if F.yon not in (ON, ARKA):
        return
    x = -F.Zs if F.yon == ON else F.Zs; s = en_az(w / 2 - np.abs(x), h / 2 - np.abs(F.Y - y)); s = np.where(F.dolu, s, -1)
    if yuva:
        F.sur(s + .018, '#141517', .5, 0, 0, .004, .006)
    F.sur(s, '#eceeec', .35, 0, 0, .006, .003); n = 1200; im = Image.new('RGB', (n, int(n * h / w)), (236, 238, 236)); d = ImageDraw.Draw(im); q = im.size; d.rectangle((0, 0, n * .09, q[1]), fill=(31, 79, 163)); f = ImageFont.truetype(YAZI, int(q[1] * .9)); b = d.textbbox((0, 0), no, font=f); d.text((n * .545 - (b[0] + b[2]) / 2, q[1] / 2 - (b[1] + b[3]) / 2), no, font=f, fill=(20, 22, 25)); f = ImageFont.truetype(YAZI, int(q[1] * .26)); d.text((n * .018, q[1] * .66), 'TR', font=f, fill=(240, 240, 240)); d.rectangle((2, 2, n - 3, q[1] - 3), outline=(30, 32, 34), width=5)
    A = dogrusal(np.asarray(im, np.float32) / 255)[::-1]; A = cv2.GaussianBlur(A, (0, 0), max(.1, n / w / F.ppm * .42)); r = cv2.remap(A, (((x / w) + .5) * n - .5).astype(np.float32), (((F.Y - y) / h + .5) * q[1] - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); o = F.ortu(s)[..., None]; F.c = F.c * (1 - o) + r.reshape(F.c.shape) * o


def yazi(F, m, x0, y0, h, renk, duzlem, orta=True, kalin=.0):
    """gövdeye yazı ya da ışıklı tabela. duzlem: 'yan' (x, y) ya da 'on' (yatay, y)"""
    f = ImageFont.truetype(YAZI, 200); b = f.getbbox(m); im = Image.new('L', (b[2] - b[0] + 40, b[3] - b[1] + 40), 0); ImageDraw.Draw(im).text((20 - b[0], 20 - b[1]), m, font=f, fill=255); A = np.asarray(im, np.float32)[::-1] / 255; k = (b[3] - b[1]) / h; X = F.X if duzlem == 'yan' else -F.Zs if F.yon == ON else F.Zs; W = A.shape[1]; A = cv2.GaussianBlur(A, (0, 0), max(.1, k / F.ppm * .42)); r = cv2.remap(A, ((X - x0) * k + (W / 2 if orta else 20)).astype(np.float32), ((F.Y - y0) * k + 20).astype(np.float32), cv2.INTER_LINEAR, borderValue=0); F.sur((r - .5) / F.ppm, renk, .5); return r


def far(F, s, mer, ic='#23272b', serit=None, sinyal=None, kristal=True):
    """far: koyu gövde, krom yansıtıcılı mercekler, gündüz ışığı şeridi, sinyal bölmesi. mer: [(yatay |z|, y, yarıçap)]"""
    F.sur(s + .006, '#0b0c0d', .4, 0, 0, -.004, .004); F.sur(s, ic, .05, .35, 0); F.isik(s - .012, 2, .35); g = np.clip(s / .05, 0, 1); F.c *= (1 - .35 * (1 - g) * F.ortu(s))[..., None]
    if kristal:
        o = F.ortu(s - .008); t = .5 + .5 * np.sin(F.Y * 520); F.c = F.c * (1 + .5 * o * t)[..., None]
    for z, y, r in mer:
        d = np.hypot(F.Z - z, F.Y - y); t = en_az(r - d, s - .006); a = np.arctan2(F.Y - y, F.Z - z); F.sur(t, '#c3cad0', .06, .85, 0); F.sur(en_az(np.abs(d - r) * -1 + .004, s), '#eef1f3', .1, .9, 0); q = en_az(r * .66 - d, s - .006); F.sur(q, '#10161c', .02, 0, 0); F.sur(en_az(r * .30 - np.hypot(F.Z - z + r * .2, F.Y - y - r * .22), s), '#b9d2e6', .05, .3, 0); F.isik(en_az(r - d, s), 2, 1.); F.c *= (1 + .22 * F.ortu(t) * (1 - F.ortu(q)) * np.sin(a * 14))[..., None]
    if serit is not None:
        F.sur(en_az(serit, s - .008), '#f3f7fa', .1, 0, 0); F.isik(en_az(serit, s - .008), 2, .8)
    if sinyal is not None:
        F.sur(en_az(sinyal, s - .008), '#d98a3a', .12, .2, 0); F.isik(en_az(sinyal, s - .008), 1, 1.)


def stop(F, s, yatay=None, geri=None, sinyal=None, koyu='#4a060b', acik='#c2101c', adim=.026):
    """stop lambası: koyu kırmızı cam, içinde ışık kılavuzları; beyaz geri vites, turuncu sinyal"""
    F.sur(s + .006, '#0c0c0d', .4, 0, 0, -.004, .004); F.sur(s, koyu, .04, 0, 0); F.yuk(s, .008, .02); y = F.Y if yatay is None else yatay; r = np.abs((y / adim) % 1 - .5) * adim; t = en_az(adim * .27 - r, s - .012); F.sur(t, acik, .06, 0, 0); F.isik(s - .006, 0, .8); F.isik(t, 0, 1.); F.c *= (1 - .4 * (1 - np.clip(s / .03, 0, 1)) * F.ortu(s))[..., None]
    if geri is not None:
        g = en_az(geri, s - .008); F.sur(g + .003, '#2a0a0c', .1, 0, 0); F.sur(g, '#cfd3d4', .08, .1, 0); F.isik(g, 0, 0, sil=True)
    if sinyal is not None:
        g = en_az(sinyal, s - .008); F.sur(g + .003, '#2a0a0c', .1, 0, 0); F.sur(g, '#cf7418', .08, 0, 0); F.isik(g, 0, 0, sil=True); F.isik(g, 1, 1.)


def petek(F, s, adim=.03, renk='#0a0b0c', tel='#2c2f32', yat=False):
    """ızgara: derin boşluk önünde yatay çubuklar ya da petek"""
    F.sur(s, renk, .75, 0, 0, -.03, .008); x, y = F.Zs, F.Y
    if yat:
        r = np.abs((y / adim) % 1 - .5) * adim; t = en_az(adim * .2 - r, s - .004)
    else:
        a = (x / adim) % 1 - .5; b = ((y / adim * 1.7 + np.floor(x / adim) * .5) % 1 - .5) / 1.7; t = en_az(np.maximum(np.abs(a), np.abs(b) * 1.5) * adim - adim * .36, s - .004)
    F.sur(t, tel, .45, 0, 0); F.yuk(t, .02, .004)


def kirlet(F, r, guc=1.):
    """alt gövdede toz, tekerlek arkasında sıçrama"""
    P = F.G.P; n = gurultu(r, 512, 8, 5, .6); t = ornekle(n, (1.7, 1.1), np.where(F.dolu, F.X * .7 + F.Zs * .5, 0), np.where(F.dolu, F.Y, 0)); a = np.clip((.62 - F.Y) / .42, 0, 1) ** 1.6 * .4
    for x in P['aks']:
        a += .3 * np.exp(-((F.X - x + P['R'] * 1.5) / .28) ** 2) * np.clip((.8 - F.Y) / .5, 0, 1) * (F.yon == YAN)
    if F.yon == ARKA:
        a = np.maximum(a, np.clip((1.1 - F.Y) / .9, 0, 1) * .28)
    a = np.clip(a * (.35 + 1.3 * t) * guc, 0, .42) * F.dolu; F.sur_o(a, '#8d8577', .75); F.p = np.where(F.dolu, F.p + (t - .5) * .05, F.p)


def _golge(self, s, r, a):
    """biçimin çevresine yumuşak koyuluk"""
    self.c *= (1 - a * np.clip(1 + s / r, 0, 1) * (s < 0))[..., None]


def _isik(self, s, k, v, sil=False):
    o = self.ortu(s)
    if not hasattr(self, 'L'):
        self.L = np.zeros((*self.X.shape, 3), np.float32)
    self.L = self.L * (1 - o[..., None]) if sil else self.L
    if not sil:
        self.L[..., k] = np.maximum(self.L[..., k] * (1 - o), 0) + v * o


def _sur_o(self, o, renk, puruz):
    r = np.array(lin(renk), np.float32); self.c = self.c * (1 - o[..., None]) + r * o[..., None]; self.b = self.b * (1 - o); self.p = self.p * (1 - o) + puruz * o


Yuz.golge, Yuz.isik, Yuz.sur_o = _golge, _isik, _sur_o


# ---- binek araç
SED = dict(
    bant=[(.90, .965), (.62, 1.115), (.35, 1.262), (.12, 1.352), (-.05, 1.396), (-.32, 1.418), (-.6, 1.415), (-.9, 1.375), (-1.15, 1.285), (-1.4, 1.155), (-1.55, 1.058), (-1.2, 1.03), (-.3, 1.0), (.4, .975)],
    on=[(.66, 1.0), (.36, 1.205), (.14, 1.312), (-.02, 1.362), (-.195, 1.382), (-.215, 1.018)], ucgen=[(.80, .992), (.70, .992), (.70, 1.045)],
    ark=[(-.30, 1.022), (-.285, 1.385), (-.6, 1.388), (-.88, 1.347), (-1.06, 1.27), (-1.17, 1.195), (-1.15, 1.05)], kucuk=[(-1.215, 1.052), (-1.232, 1.17), (-1.33, 1.118), (-1.42, 1.066)],
    oncam=[(1.0, -.0), (.985, .4), (.925, .705), (.86, .742), (.5, .665), (.2, .60), (.115, .575), (.135, .3), (.145, 0)], arkacam=[(-1.02, 0), (-1.0, .3), (-.975, .53), (-1.05, .56), (-1.4, .635), (-1.66, .675), (-1.7, .4), (-1.71, 0)])


def sedan_cam(F):
    a = lambda k, d='yan': F.alan(SED[k], d); y = lambda s: np.where((F.Z > .5) & (F.Y > .9), s, -1); t = lambda s, u: np.where(F.Y > u, s, -1); return [en_cok(y(a('on')), y(a('ucgen')), y(a('ark')), y(a('kucuk'))), t(a('oncam', 'ust'), .95), t(a('arkacam', 'ust'), 1.1)]


def sedan(F):
    P = F.G.P; X, Y, Z, yn = F.X, F.Y, F.Z, F.yon == YAN; s_ = lambda P_, d='yan', **k: F.alan(P_, d, **k); r = np.random.default_rng(3)
    # gövde katları
    om = np.interp(X, [-2.2, -1.2, 0, 1.2, 1.9], [.905, .885, .855, .815, .765]); F.hat(np.where(yn, Y - om, 9), .010, .012, .10); al = np.interp(X, [-1., 0, 1.], [.50, .455, .415]); F.k += np.where(yn, .012 * np.exp(-((Y - al) / .035) ** 2) * np.clip((1.02 - np.abs(X)) / .15, 0, 1), 0)
    F.hat(np.where((F.yon == USTT) & (X > .95), Z - np.interp(X, [1., 2.1], [.60, .44]), 9), .007, .04, .02)
    kemer(F, P)
    # alt eşik, tampon altları
    F.sur(np.where(yn & (np.abs(X) < 1.0), .245 - Y, -1), SIYAH, .65, 0, 0, -.006, .01); F.sur(np.where((X > 1.75) & (Y < .5), .30 + .02 * (Z > .5) - Y, -1), SIYAH, .65, 0, 0, -.004, .01); F.sur(np.where((X < -1.7) & (Y < .55), .335 - Y, -1), SIYAH, .65, 0, 0, -.004, .01)
    # aralıklar
    if yn:
        K = [[(.955, .945), (.985, .80), (.975, .55), (.93, .40), (.90, .268)], [(-.255, 1.01), (-.262, .7), (-.25, .268)], [(-1.20, 1.03), (-1.19, .90), (-1.10, .76), (-.965, .62), (-.90, .47), (-.885, .268)], [(.90, .268), (-.885, .268)], [(1.70, .665), (1.76, .705), (1.86, .72)], [(-1.665, .69), (-1.78, .765), (-1.93, .79)], [(1.02, .945), (1.45, .895), (1.9, .815)]]
        for q in K:
            F.aralik(F.cizgi(q, yum=len(q) > 2))
        s = F.alan(kutu(-1.70, .80, -1.54, .94, .03)); F.aralik(np.abs(s), .004, .005)
    F.aralik(np.where((X > 1.0) & (Y > .7), np.abs(Z - np.interp(X, [1.0, 1.5, 1.9, 2.08], [.765, .725, .66, .60])), 9)); F.aralik(np.where((X > 1.7) & (Z < .6) & (Y > .6), np.abs(X - np.interp(Z, [0, .4, .6], [2.155, 2.13, 2.08])), 9))
    if F.yon in (ARKA, USTT):
        F.aralik(np.where((X < -1.6) & (Y < 1.12), F.cizgi([(.0, .575), (.46, .575), (.505, .62), (.52, .80)], 'on'), 9)); F.aralik(np.where((X < -1.72) & (Y > .98), np.abs(Z - .60), 9), .0045); F.aralik(np.where((X < -1.6) & (Z < .6) & (F.yon == USTT), np.abs(X + 1.735), 9)); F.hat(np.where((X < -1.9) & (Z < .62), Y - 1.055, 9), .012, .02, .03)
        F.yuk(np.where((X < -2.0), F.alan([(-.33, .795), (.33, .795), (.29, .615), (-.29, .615)], 'on', isaretli=True), -1), -.018, .02); F.hat(np.where((X < -1.9), Y - .56, 9), .008, .015, .05)
    # camlar
    if yn:
        b = np.where((Z > .45) & (Y > .9), s_(SED['bant']), -1); F.sur(b + .011, KROM, .16, 1., 0, .003, .005); F.sur(b, '#0e0f11', .14, 0, 0, -.002, .004)
    y, o, a = sedan_cam(F); cam(F, y, .60, .010); cam(F, o, .60, .026, '#0b0c0d'); cam(F, a, .5, .024, '#0b0c0d')
    if F.yon == USTT:
        t = np.where(a > .02, np.abs((X / .032) % 1 - .5) * .032, 9); F.c *= (1 - .25 * np.clip((.0016 - t) * F.ppm + .5, 0, 1))[..., None]; w = F.cizgi([(.99, -.08), (.94, -.62)], 'ust', isaretli=True); F.sur(np.where(Y < 1.2, .011 - w, -1), '#0a0a0b', .5, 0, 0, .012, .006); w = F.cizgi([(.99, .55), (.95, .02)], 'ust', isaretli=True); F.sur(np.where(Y < 1.2, .011 - w, -1), '#0a0a0b', .5, 0, 0, .012, .006); F.sur(en_az(.07 - np.abs(X + .93), .035 - Z), SIYAH, .3, 0, 0, .02, .02)
    # farlar
    f = np.where(X > 1.6, en_az(s_([(2.40, .585), (2.40, .755), (2.13, .782), (1.86, .795), (1.70, .80), (1.76, .745), (1.95, .665), (2.12, .60)]), s_([(.355, .60), (.36, .685), (.52, .735), (.70, .785), (.95, .82), (.95, .65), (.80, .625), (.6, .60)], 'on')), -1); far(F, f, [(.50, .672, .043), (.63, .69, .047)], serit=.012 - np.abs(Y - np.interp(Z, [.36, .6, .75, .9], [.622, .628, .66, .70])), sinyal=en_az(Z - .72, .016 - np.abs(Y - np.interp(Z, [.7, .88], [.755, .782]))))
    # ızgara, tampon ağzı, sis farı
    if F.yon == ON:
        g = s_([(-.33, .665), (.33, .665), (.30, .575), (-.30, .575)], 'on', isaretli=True); F.sur(g + .014, KROM, .14, 1., 0, .006, .006); petek(F, g, .024, yat=True); e = np.sqrt((F.Zs / .052) ** 2 + ((Y - .622) / .036) ** 2); F.sur((1 - e) * .036, KROM, .1, 1., 0, .02, .008); q = s_([(-.52, .335), (.52, .335), (.46, .495), (-.46, .495)], 'on', isaretli=True); petek(F, q, .034); q = s_([(.57, .325), (.80, .345), (.76, .50), (.60, .47)], 'on'); F.sur(q, SIYAH, .6, 0, 0, -.02, .012); d = np.hypot(Z - .675, Y - .41); F.sur(.047 - d, '#cfd5d9', .06, .8, 0, .01, .008); F.sur(.036 - d, '#8d979e', .05, .5, 0); plaka(F, .415, yuva=True)
    # stoplar
    b = np.where(X < -1.6, en_az(s_([(-1.80, .955), (-2.02, .985), (-2.45, .985), (-2.45, .775), (-2.02, .80), (-1.86, .87)]), s_([(.43, .955), (.62, .975), (1., .99), (1., .80), (.72, .785), (.47, .83)], 'on')), -1); stop(F, b, geri=en_az(.60 - Z, Y - .838, .905 - Y, X * -1 - 1.9), sinyal=en_az(Z - .625, .905 - Y, Y - .838, X * -1 - 2.0))
    if F.yon == ARKA:
        F.sur(en_az(.36 - Z, .012 - np.abs(Y - .845)), KROM, .14, 1., 0, .006, .006); plaka(F, .71); e = np.sqrt((F.Zs / .048) ** 2 + ((Y - .925) / .034) ** 2); F.sur((1 - e) * .034, KROM, .1, 1., 0, .012, .008); q = en_az(.09 - np.abs(Z - .66), .017 - np.abs(Y - .435)); F.sur(q + .004, '#141414', .5, 0, 0, -.004, .004); F.sur(q, '#8a0d14', .08, 0, 0); F.sur(en_az(.48 - Z, .018 - np.abs(Y - .30)), '#0b0b0c', .8, 0, 0, -.02, .01)
        q = np.hypot((Z - .56) / 1.35, Y - .262); F.sur(.036 - q, KROM, .2, 1., 0, .01, .006); F.sur(.027 - q, '#060606', .9, 0, 0, -.03, .005)
    if yn:
        kol(F, -.03, .885); kol(F, -.98, .915); F.sur(en_az(.05 - np.abs(X - 1.63), .011 - np.abs(Y - .755)), '#c98a3c', .1, 0, 0, .004, .004); F.isik(en_az(.05 - np.abs(X - 1.63), .011 - np.abs(Y - .755)), 1, 1.)
    kirlet(F, r)


# ---- kombi (kapalı hafif ticari)
VAN = dict(
    bant=[(1.27, 1.0), (1.02, 1.285), (.74, 1.535), (.5, 1.655), (.2, 1.69), (-1.0, 1.69), (-1.86, 1.66), (-1.99, 1.55), (-2.0, 1.12), (-1.6, 1.075), (-.3, 1.045)],
    on=[(1.10, 1.045), (.94, 1.24), (.70, 1.465), (.50, 1.585), (.31, 1.625), (.30, 1.055)], ucgen=[(1.195, 1.025), (1.145, 1.03), (1.145, 1.085)],
    oncam=[(1.35, 0), (1.335, .4), (1.27, .715), (1.2, .765), (.9, .742), (.5, .70), (.415, .665), (.45, .3), (.46, 0)], arkacam=[(-.635, 1.62), (.635, 1.62), (.665, 1.155), (-.665, 1.155)])


def van_cam(F):
    y = lambda s: np.where((F.Z > .55) & (F.Y > .95), s, -1); return [en_cok(*(y(F.alan(p)) for p in (VAN['on'], VAN['ucgen'], kutu(.20, 1.065, -.73, 1.625, .06), kutu(-.86, 1.085, -1.87, 1.60, .07)))), np.where(F.Y > .98, F.alan(VAN['oncam'], 'ust'), -1), np.where(F.X < -1.8, F.alan(kose(VAN['arkacam'], .06), 'on', isaretli=True), -1)]


def van(F):
    P = F.G.P; X, Y, Z, yn = F.X, F.Y, F.Z, F.yon == YAN; s_ = lambda P_, d='yan', **k: F.alan(P_, d, **k); r = np.random.default_rng(5)
    om = np.interp(X, [-2.1, 0, 1.3, 1.9], [.965, .945, .905, .87]); F.hat(np.where(yn, Y - om, 9), .012, .014, .09); kemer(F, P, SIYAH, .03)
    F.k += np.where(yn, .010 * np.exp(-((Y - .70) / .05) ** 2) * np.clip((1.0 - np.abs(X)) / .1, 0, 1), 0)
    F.sur(np.where(yn & (np.abs(X) < 1.02), .30 - Y, -1), SIYAH, .7, 0, 0, .006, .01); F.sur(np.where((X > 1.7) & (Y < .7), .44 - Y, -1), SIYAH, .7, 0, 0, .006, .01); F.sur(np.where((X < -1.75) & (Y < .7), .50 - Y, -1), SIYAH, .7, 0, 0, .008, .012)
    if yn:
        F.sur(en_az(.035 - np.abs(Y - .545), 1.0 - np.abs(X + .01)), SIYAH, .65, 0, 0, .012, .008)
        for q in ([(1.225, 1.0), (1.235, .8), (1.17, .6), (1.0, .42), (.96, .31)], [(.255, 1.06), (.25, .31)], [(-.79, 1.06), (-.795, .72), (-.90, .56), (-.985, .42), (-.99, .31)], [(.96, .31), (-.99, .31)], [(1.72, .70), (1.80, .78), (1.92, .81)], [(1.30, 1.0), (1.7, .935), (1.95, .86)]):
            F.aralik(F.cizgi(q, yum=len(q) > 2))
        F.sur(en_az(.013 - np.abs(Y - 1.005), .56 - np.abs(X + 1.42)), '#1a1b1c', .5, 0, 0, -.012, .006); s = F.alan(kutu(-1.62, .76, -1.44, .92, .03)); F.aralik(np.abs(s), .004, .005); F.aralik(np.where(X < -1.9, np.abs(X + 2.075), 9), .005)
    F.aralik(np.where((X > 1.35) & (Y > .7), np.abs(Z - np.interp(X, [1.3, 1.7, 2.0, 2.1], [.80, .76, .69, .62])), 9)); F.aralik(np.where((X > 1.7) & (Z < .62) & (Y > .6), np.abs(X - np.interp(Z, [0, .4, .62], [2.115, 2.10, 2.06])), 9))
    b = np.where((Z > .45) & (Y > .95) & yn, s_(VAN['bant'], yum=0), -1); F.sur(b, '#101113', .2, 0, 0, -.002, .004); y, o, a = van_cam(F); cam(F, y, .58, .010); cam(F, o, .6, .026, '#0b0c0d'); cam(F, a, .5, .03, '#0d0e0f')
    if F.yon == USTT:
        for q in ([(1.365, -.06), (1.30, -.64)], [(1.365, .58), (1.31, .02)]):
            F.sur(np.where(Y < 1.3, .012 - F.cizgi(q, 'ust', isaretli=True), -1), '#0a0a0b', .5, 0, 0, .012, .006)
        for x in np.linspace(-1.7, .1, 7):
            F.k += .006 * np.exp(-(np.abs(Z - .52) / .02) ** 2) * (Y > 1.7) / 7 * 7 / 7
        for z in (.2, .4):
            F.k += .005 * np.exp(-((Z - z) / .025) ** 2) * (Y > 1.72) * np.clip((X + 1.95) / .1, 0, 1) * np.clip((.1 - X) / .1, 0, 1)
    f = np.where(X > 1.5, en_az(s_([(2.3, .70), (2.3, .875), (2.05, .915), (1.70, .955), (1.74, .875), (1.93, .755), (2.1, .705)]), s_([(.43, .735), (.45, .83), (.62, .885), (.86, .945), (1., .95), (1., .74), (.68, .705)], 'on')), -1); far(F, f, [(.585, .795, .054), (.71, .81, .05)], serit=None, sinyal=en_az(Z - .745, .03 - np.abs(Y - .875)))
    if F.yon == ON:
        g = s_([(-.39, .80), (.39, .80), (.36, .69), (-.36, .69)], 'on', isaretli=True); F.sur(g + .012, SIYAH, .4, 0, 0, .004, .006); petek(F, g, .03, yat=True); e = np.hypot(F.Zs / .06, (Y - .745) / .042); F.sur((1 - e) * .042, KROM, .1, 1., 0, .02, .008); petek(F, s_([(-.56, .28), (.56, .28), (.5, .40), (-.5, .40)], 'on', isaretli=True), .036); d = np.hypot(Z - .68, Y - .37); F.sur(.05 - d, '#cfd5d9', .06, .8, 0, .01, .008); F.sur(.038 - d, '#8d979e', .05, .5, 0); plaka(F, .52)
    b = np.where(X < -1.8, en_az(s_([(-1.98, .86), (-2.4, .80), (-2.4, 1.52), (-2.03, 1.44)]), s_(kose([(.705, .82), (.70, 1.18), (.745, 1.44), (1., 1.5), (1., .82)], .03), 'on')), -1); stop(F, b, adim=.034, geri=en_az(.045 - np.abs(Y - .895), b - .012), sinyal=en_az(.05 - np.abs(Y - 1.36), b - .012))
    if F.yon == ARKA:
        for z in (-.69, .69):
            pass
        s = s_(kose([(-.675, .56), (.675, .56), (.69, 1.2), (.64, 1.69), (-.64, 1.69), (-.69, 1.2)], .06), 'on', isaretli=True); F.aralik(np.abs(s)); F.sur(en_az(.34 - Z, .032 - np.abs(Y - 1.02)), SIYAH, .35, 0, 0, .014, .01); plaka(F, .865); w = F.cizgi([(.02, 1.13), (-.42, 1.235)], 'on', isaretli=True); F.sur(.012 - w, '#0a0a0b', .5, 0, 0, .014, .006); F.sur(en_az(.10 - np.abs(Z - .70), .02 - np.abs(Y - .60)), '#8a0d14', .08, 0, 0); F.hat(Y - .74, .006, .02, .05); F.sur(en_az(.13 - Z, .016 - np.abs(Y - 1.715)), '#8a0d14', .08, 0, 0, .006, .006)
    if yn:
        kol(F, .43, .965); kol(F, .10, .965); F.sur(en_az(.05 - np.abs(X - 1.36), .012 - np.abs(Y - .80)), '#c98a3c', .1, 0, 0, .004, .004); F.isik(en_az(.05 - np.abs(X - 1.36), .012 - np.abs(Y - .80)), 1, 1.)
    kirlet(F, r, 1.2)


# ---- minibüs
MIN_ON = [(2.19, 1.235), (1.98, 1.50), (1.76, 1.80), (1.60, 1.975), (1.46, 2.02), (1.235, 2.02), (1.225, 1.225)]


def minibus_cam(F):
    y = lambda s: np.where((F.Z > .6) & (F.Y > 1.1), s, -1); return [en_cok(y(F.alan(MIN_ON)), *(y(F.alan(kutu(a, 1.265, b, 2.03, .05))) for a, b in ((1.06, .16), (.08, -.82), (-.90, -1.80), (-1.88, -2.74)))), np.where(F.Y > 1.15, F.alan([(2.47, 0), (2.45, .45), (2.385, .80), (2.30, .85), (1.95, .825), (1.50, .80), (1.405, .76), (1.43, .4), (1.44, 0)], 'ust'), -1), np.where(F.X < -2.5, en_cok(F.alan(kutu(.055, 1.32, .765, 2.06, .06), 'on'), -1), -1)]


def minibus(F):
    P = F.G.P; X, Y, Z, yn, sol = F.X, F.Y, F.Z, F.yon == YAN, F.sol; s_ = lambda P_, d='yan', **k: F.alan(P_, d, **k); r = np.random.default_rng(6)
    F.hat(np.where(yn & (X < 2.2), Y - 1.10, 9), .010, .012, .06); F.k += np.where(yn, .012 * (np.exp(-((Y - .62) / .02) ** 2) + np.exp(-((Y - .48) / .02) ** 2)) * np.clip((X + 2.8) / .1, 0, 1) * np.clip((1.5 - X) / .1, 0, 1), 0); kemer(F, P)
    F.sur(np.where(yn & (X < 1.5) & (X > -1.3), .335 - Y, -1), SIYAH, .7, 0, 0, .004, .01); F.sur(np.where((X > 2.35) & (Y < .9), .56 - Y, -1), '#26282a', .65, 0, 0, .008, .012); F.sur(np.where((X < -2.6) & (Y < .9), .50 - Y, -1), '#26282a', .65, 0, 0, .008, .012)
    F.sur(np.where(yn, en_az(.040 - np.abs(Y - .775), 2.62 - np.abs(X + .33)), -1), '#d65a28', .22); F.sur(np.where(yn, en_az(.010 - np.abs(Y - .845), 2.62 - np.abs(X + .33)), -1), '#d65a28', .22)
    if yn:
        K = [[(2.27, 1.20), (2.30, .95), (2.36, .72)], [(1.145, 2.12), (1.145, .36)], [(2.27, 1.21), (1.99, 1.56), (1.60, 2.06), (1.45, 2.12), (1.145, 2.12)], [(1.60, .36), (1.145, .36)], [(2.42, .74), (2.62, .93), (2.7, 1.02)], [(2.28, 1.24), (2.55, 1.14), (2.8, 1.0)]]
        if not sol:
            K += [[(-.86, 2.12), (-.86, .36)], [(1.145, .36), (-.86, .36)], [(1.145, 2.12), (-.86, 2.12)]]; F.sur(en_az(.014 - np.abs(Y - 1.16), 1.0 - np.abs(X + 1.90)), '#1a1b1c', .5, 0, 0, -.014, .006)
        else:
            s = F.alan(kutu(.62, .90, .82, 1.08, .03)); F.aralik(np.abs(s), .004, .005)
        for q in K:
            F.aralik(F.cizgi(q, yum=len(q) == 3))
        F.sur(np.where(Y > 1.1, s_(kose([(1.10, 1.225), (1.10, 2.07), (-2.80, 2.07), (-2.80, 1.225)], .07)), -1), '#0d0f11', .1, 0, 0, -.003, .004)
        F.aralik(np.where(X < -2.8, np.abs(X + 2.905), 9), .005)
    y, o, a = minibus_cam(F); cam(F, y, .5, .010); cam(F, o, .6, .032, '#0b0c0d'); cam(F, a, .45, .02, '#0d0e0f')
    if F.yon == USTT:
        for q in ([(2.50, -.08), (2.46, -.76)], [(2.50, .70), (2.47, .02)]):
            F.sur(np.where(Y < 1.5, .014 - F.cizgi(q, 'ust', isaretli=True), -1), '#0a0a0b', .5, 0, 0, .014, .006)
        s = np.where(Y > 2.4, s_(kutu(-.2, -.5, -1.5, .5, .1), 'ust', isaretli=True), -1); F.sur(s, '#dfe1e0', .5, 0, .6, .10, .05); q = np.abs((X / .06) % 1 - .5) * .06; F.c *= (1 - .45 * F.ortu(en_az(s - .12, .012 - q)))[..., None]; s = np.where(Y > 2.4, s_(kutu(.95, -.32, .35, .32, .05), 'ust', isaretli=True), -1); F.aralik(np.abs(s), .012, .012); F.yuk(s, .02, .02)
        for z in (.68, .30):
            F.k += .006 * np.exp(-((Z - z) / .02) ** 2) * (Y > 2.45) * (X < .8)
    f = np.where(X > 2.2, en_az(s_([(3.1, .80), (3.1, .99), (2.86, 1.04), (2.56, 1.12), (2.52, 1.05), (2.66, .88), (2.85, .81)]), s_([(.52, .83), (.54, .95), (.70, 1.02), (.92, 1.10), (1.05, 1.1), (1.05, .84), (.76, .80)], 'on')), -1); far(F, f, [(.665, .905, .058), (.80, .915, .052)], sinyal=en_az(Z - .82, .03 - np.abs(Y - 1.0)))
    if F.yon == ON:
        g = s_([(-.46, 1.0), (.46, 1.0), (.43, .74), (-.43, .74)], 'on', isaretli=True); F.sur(g + .014, '#1a1b1d', .4, 0, 0, .006, .008); petek(F, g, .042, yat=True); e = np.hypot(F.Zs / .07, (Y - .87) / .05); F.sur((1 - e) * .05, KROM, .1, 1., 0, .03, .01); petek(F, s_([(-.62, .36), (.62, .36), (.58, .47), (-.58, .47)], 'on', isaretli=True), .04); d = np.hypot(Z - .74, Y - .47); F.sur(.05 - d, '#cfd5d9', .06, .8, 0, .01, .008); F.sur(.038 - d, '#8d979e', .05, .5, 0); plaka(F, .625)
    b = np.where(X < -2.6, en_az(s_([(-2.87, .86), (-3.2, .82), (-3.2, 1.5), (-2.9, 1.48)]), s_(kose([(.845, .84), (.845, 1.46), (1.1, 1.46), (1.1, .84)], .03), 'on')), -1); stop(F, b, adim=.036, geri=en_az(.055 - np.abs(Y - .925), b - .012), sinyal=en_az(.06 - np.abs(Y - 1.38), b - .012))
    if F.yon == ARKA:
        s = s_(kutu(-.80, .52, .80, 2.22, .05), 'on', isaretli=True); F.aralik(np.abs(s)); F.aralik(np.where(s > 0, Z, 9), .008, .01)
        for y0 in (.72, 1.25, 2.12):
            F.sur(en_az(.045 - np.abs(Z - .83), .022 - np.abs(Y - y0)), '#d9dbdb', .4, 0, .8, .018, .008)
        F.sur(np.where(F.Zs > 0, F.alan(kutu(.05, 1.10, .20, 1.15, .015), 'on'), -1), SIYAH, .35, 0, 0, .02, .008); plaka(F, .80); F.sur(en_az(.10 - np.abs(Z - .78), .022 - np.abs(Y - .565)), '#8a0d14', .08, 0, 0); F.sur(en_az(.15 - Z, .018 - np.abs(Y - 2.36)), '#8a0d14', .08, 0, 0, .006, .006)
        for z in (.41,):
            F.k += .008 * np.exp(-((np.abs(Z - .41) - .27) / .02) ** 2) * (np.abs(Y - .85) < .22)
    if yn:
        kol(F, 1.32, 1.09, .19, .03, SIYAH)
        if not sol:
            kol(F, 1.00, 1.09, .19, .03, SIYAH)
        F.sur(en_az(.06 - np.abs(X - 2.32), .014 - np.abs(Y - .66)), '#c98a3c', .1, 0, 0, .004, .004); F.isik(en_az(.06 - np.abs(X - 2.32), .014 - np.abs(Y - .66)), 1, 1.)
        for x in (-2.7, -1.0, .8):
            F.sur(en_az(.035 - np.abs(X - x), .012 - np.abs(Y - .40)), '#c98a3c', .1)
    kirlet(F, r, 1.1)


# ---- belediye otobüsü: sağda iki geniş kapı, solda kesintisiz cam
OT_KAPI = [(4.72, 3.52), (.42, -.86)]


def otobus_pencere(sol):
    L = [(5.02, 3.62), (3.54, 2.10), (2.02, .56), (.48, -.92), (-1.0, -2.46), (-2.54, -4.0), (-4.08, -5.06)]; return L if sol else [q for q in [(3.42, 2.02), (1.94, .52), (-.96, -2.46), (-2.54, -4.0), (-4.08, -5.06)]]


def otobus_cam(F):
    y = lambda s: np.where((F.Z > .8) & (F.Y > .4), s, -1); sol = getattr(F, 'sol', False); L = [y(F.alan(kutu(a, 1.40, b, 2.50, .06))) for a, b in otobus_pencere(sol)]
    if not sol:
        for a, b in OT_KAPI:
            m = (a + b) / 2; L += [y(F.alan(kutu(a - .07, .56, m + .035, 2.40, .05))), y(F.alan(kutu(m - .035, .56, b + .07, 2.40, .05)))]
    return [en_cok(*L), np.where(F.X > 4.6, F.alan(kose([(-1.10, 1.22), (1.10, 1.22), (1.07, 2.48), (-1.07, 2.48)], .10), 'on', isaretli=True), -1), np.where(F.X < -4.6, F.alan(kutu(-.90, 1.72, .90, 2.50, .08), 'on', isaretli=True), -1)]


def otobus(F):
    P = F.G.P; X, Y, Z, yn, sol = F.X, F.Y, F.Z, F.yon == YAN, F.sol; s_ = lambda P_, d='yan', **k: F.alan(P_, d, **k); r = np.random.default_rng(7); F.b[:] = 1
    kemer(F, P, '#2a2c2e', .03); F.sur(np.where(yn, .40 - Y, -1), '#26282a', .65, 0, 0, .004, .01); F.sur(np.where(yn, en_az(.26 - np.abs(Y - .66), 5.2 - np.abs(X)), -1), '#2b62a8', .25); F.sur(np.where(yn, en_az(.02 - np.abs(Y - .97), 5.2 - np.abs(X)), -1), '#2b62a8', .25)
    if yn:
        for x in np.arange(-5.0, 5.1, .92):
            if all(abs(x - a) > P['kem'] + .08 for a in P['aks']):
                F.aralik(np.where((Y < 1.2) & (Y > .40), np.abs(X - x), 9), .007, .008)
        F.aralik(np.where(np.abs(X) < 5.2, np.abs(Y - 1.20), 9), .007, .008); F.sur(np.where(Y > 1.1, s_(kutu(5.16, 1.34, -5.12, 2.56, .08)), -1), '#0c0e10', .08, 0, 0, -.004, .004); F.k += .010 * np.exp(-((Y - 2.66) / .02) ** 2)
        if not sol:
            for a, b in OT_KAPI:
                m = (a + b) / 2; s = s_(kutu(a, .40, b, 2.52, .04)); F.sur(s, '#2a2d30', .3, 0, 0, -.012, .006); F.aralik(np.where((Y < 2.5) & (Y > .4), np.abs(X - m), 9), .014, .012)
                for x in (m + .10, m - .10):
                    F.sur(en_az(.013 - np.abs(X - x), .42 - np.abs(Y - 1.25)), '#c9ccce', .2, 1., 0, .03, .01)
        else:
            for x in (-4.72, -3.72):
                petek(F, s_(kutu(x - .4, .62, x + .4, 1.02, .02)), .03, yat=True)
            F.aralik(np.abs(s_(kutu(1.2, .55, 1.9, 1.0, .03))), .006)
        for x in (4.95, 1.35, -.95 if sol else -1.1, -4.9):
            F.sur(en_az(.04 - np.abs(X - x), .015 - np.abs(Y - .47)), '#c98a3c', .1, 0, 0, .004, .004)
    y, o, a = otobus_cam(F); cam(F, y, .52, .012); F.sur(np.where((X > 4.6) & (F.yon == ON), s_(kose([(-1.16, 1.14), (1.16, 1.14), (1.14, 2.96), (-1.14, 2.96)], .14), 'on', isaretli=True), -1), '#0c0e10', .07, 0, 0, -.002, .006); cam(F, o, .62, 0); cam(F, a, .45, .03, '#0c0e10')
    if F.yon == ON:
        s = s_(kutu(-.86, 2.60, .86, 2.88, .03), 'on', isaretli=True); F.sur(s, '#060607', .1); A = F.c.copy(); yazi(F, 'BAHÇEŞEHİR', 0, 2.665, .15, '#ff9a1e', 'on'); g = (np.abs((F.Zs / .021) % 1 - .5) < .33) & (np.abs((Y / .021) % 1 - .5) < .33); o_ = F.ortu(s)[..., None]; F.c = np.where(o_ > .5, A * (1 - g[..., None]) + F.c * g[..., None] + .15 * F.c, F.c)
        for q in ([(-.98, 1.20), (-.18, 1.25)], [(.10, 1.20), (.92, 1.25)]):
            F.sur(.014 - F.cizgi(q, 'on', isaretli=True), '#0a0a0b', .5, 0, 0, .02, .008)
        F.hat(Y - 1.02, .012, .015, .08); f = s_(kose([(.62, .76), (.66, .92), (1.02, .96), (1.12, .90), (1.10, .74)], .03), 'on'); far(F, f, [(.76, .84, .058), (.90, .85, .055)], sinyal=Z - .985); petek(F, s_(kutu(-.52, .76, .52, .92, .03), 'on', isaretli=True), .036, yat=True); e = np.hypot(F.Zs / .08, (Y - 1.0) / .055); F.sur((1 - e) * .055, KROM, .1, 1., 0, .02, .01); F.sur(np.where(Y < .7, .46 - Y, -1), '#26282a', .6, 0, 0, .006, .01); plaka(F, .585); d = np.hypot(Z - .86, Y - .55); F.sur(.05 - d, '#cfd5d9', .06, .8, 0, .01, .008)
    if F.yon == ARKA:
        F.sur(s_(kutu(-1.02, 1.62, 1.02, 2.86, .1), 'on', isaretli=True), '#0c0e10', .08, 0, 0, -.003, .005); cam(F, a, .45, .0); s = s_(kutu(-.44, 2.60, .44, 2.80, .02), 'on', isaretli=True); F.sur(s, '#060607', .1); yazi(F, '34 B', 0, 2.64, .12, '#ff9a1e', 'on'); s = s_(kutu(-.86, .62, .86, 1.50, .04), 'on', isaretli=True); F.aralik(np.abs(s), .008, .012); petek(F, s_(kutu(-.74, 1.08, .74, 1.42, .03), 'on', isaretli=True), .04, yat=True); plaka(F, .80); F.sur(np.where(Y < .7, .50 - Y, -1), '#26282a', .6, 0, 0, .008, .012)
        for y0, k in ((1.52, 's'), (1.36, 's'), (1.20, 't'), (1.04, 'g')):
            q = np.hypot(Z - 1.0, Y - y0); F.sur(.074 - q, '#0c0c0d', .4, 0, 0, -.004, .004)
            if k == 's':
                b = .066 - q; F.sur(b, '#a30f18', .05, 0, 0, .008, .02); F.isik(b, 0, 1.); F.c *= (1 + .5 * F.ortu(b) * np.cos(q * 420) ** 3)[..., None]
            else:
                F.sur(.066 - q, '#cf7418' if k == 't' else '#cfd3d4', .06, 0, 0, .008, .02); F.isik(.066 - q, 1, 1.) if k == 't' else None
        F.sur(en_az(.03 - np.abs(Z - 1.02), .06 - np.abs(Y - .60)), '#8a0d14', .08, 0, 0)
    if F.yon == USTT:
        for x0, x1 in ((3.2, 1.0), (-2.6, -4.6)):
            s = np.where(Y > 2.7, s_(kutu(x0, -.78, x1, .78, .1), 'ust', isaretli=True), -1); F.sur(s, '#d8dad9', .5, 0, 0, .14, .06); q = np.abs((X / .08) % 1 - .5) * .08; F.c *= (1 - .5 * F.ortu(en_az(s - .2, .014 - q)))[..., None]
        for x in (4.0, -.6, -1.9):
            F.aralik(np.where(Y > 2.7, np.abs(s_(kutu(x - .35, -.35, x + .35, .35, .05), 'ust', isaretli=True)), 9), .014, .014)
    kirlet(F, r, 1.2)


# ---- kamyon: düz burunlu kabin, kapalı kasa
class Kutu3:
    """düz yüzlü kutu: kasanın yanı ve arkası için gövde yerine geçer"""
    def __init__(self, P, on, arka, y0, y1, en):
        self.P = dict(P, aks=[]); self.on, self.arka, self.yuk, self.en = on, arka, y1, en; self.y0, self.y1 = y0, y1; self.B = lambda x: np.full(np.shape(x), y0)

    def kesit(self, x, k=8):
        a, b, w = self.y0, self.y1, self.en; return np.array([(a, 0), (a + 1e-4, w), (b - 1e-4, w), (b, 0)])


def kamyon_cam(F):
    return [np.where((F.Z > .7) & (F.Y > 1.3), F.alan(kose([(3.60, 1.50), (3.40, 2.20), (2.62, 2.22), (2.62, 1.46)], .05)), -1), np.where(F.X > 3.3, F.alan(kose([(-.98, 1.52), (.98, 1.52), (.92, 2.26), (-.92, 2.26)], .08), 'on', isaretli=True), -1)]


def kamyon(F):
    P = F.G.P; X, Y, Z, yn = F.X, F.Y, F.Z, F.yon == YAN; s_ = lambda P_, d='yan', **k: F.alan(P_, d, **k); r = np.random.default_rng(8); kasa = isinstance(F.G, Kutu3)
    if kasa:
        F.b[:] = 0; F.c[:] = lin('#dfe2e2'); F.p[:] = .45
        if yn:
            q = np.abs((X / .19) % 1 - .5) * .19; F.k += .012 * np.clip((q - .035) / .015, 0, 1); F.sur(en_az(.09 - np.abs(Y - 3.24), 9), '#a9afb2', .35, .6, 0, .02, .008); F.sur(np.where(Y < 1.2, .95 - Y, -1), '#a9afb2', .35, .6, 0, .02, .008)
            for x in (F.G.on - .05, F.G.arka + .05):
                F.sur(.05 - np.abs(X - x), '#a9afb2', .35, .6, 0, .02, .008)
            for x in np.linspace(F.G.arka + .4, F.G.on - .4, 6):
                F.sur(en_az(.075 - np.abs(X - x), .022 - np.abs(Y - .875)), '#d9a21c', .2)
        elif F.yon == ARKA:
            F.sur(.07 - np.abs(np.maximum(Z / 1.15, np.abs(Y - 2.05) / 1.25) * 1.15 - 1.10), '#a9afb2', .35, .6, 0, .02, .008); F.aralik(np.where((Y < 3.2) & (Y > .92), Z, 9), .012, .014)
            for z in (.28, .78):
                F.sur(en_az(.017 - np.abs(Z - z), 1.12 - np.abs(Y - 2.06)), '#c3c8cb', .3, .9, 0, .035, .012)
                for y0 in (1.0, 1.55, 2.5, 3.12):
                    F.sur(en_az(.045 - np.abs(Z - z), .03 - np.abs(Y - y0)), '#8f969a', .35, .8, 0, .045, .01)
            for z in (.28, .78):
                F.sur(en_az(.09 - np.abs(Z - z + .09), .016 - np.abs(Y - 1.32)), '#c3c8cb', .3, .9, 0, .05, .01)
            for y0 in (1.2, 2.0, 2.85):
                F.sur(en_az(.05 - np.abs(Z - 1.06), .03 - np.abs(Y - y0)), '#8f969a', .35, .8, 0, .03, .01)
            for z in np.linspace(.2, .95, 3):
                q = np.abs(((Z + Y * .0) / .22) % 1 - .5)
                F.sur(en_az(.10 - np.abs(Z - z), .024 - np.abs(Y - .845)), '#a30f18', .2)
        kirlet(F, r, .9); return
    F.hat(np.where(yn, Y - 1.30, 9), .012, .015, .08); kemer(F, P, '#26282a', .05); F.sur(np.where(Y < 1.1, .80 - Y, -1) if yn else np.where((X > 3.3) & (Y < 1.1), .74 - Y, -1), '#2a2c2e', .65, 0, 0, .006, .012)
    if yn:
        for q in ([(3.70, 1.44), (3.72, 1.0), (3.66, .86)], [(2.50, 2.32), (2.50, .84)], [(3.66, 1.46), (3.42, 2.32), (2.50, 2.32)], [(3.45, .84), (2.50, .84)]):
            F.aralik(F.cizgi(q, yum=0), .008, .012)
        F.sur(np.where(Y < .8, s_(kutu(2.45, .50, 3.60, .56)), -1), '#4a4e51', .4, .7, 0, .02, .01); kol(F, 2.68, 1.32, .2, .035, SIYAH); F.sur(en_az(.06 - np.abs(X - 3.76), .03 - np.abs(Y - 1.18)), '#c98a3c', .1, 0, 0, .004, .004); F.isik(en_az(.06 - np.abs(X - 3.76), .03 - np.abs(Y - 1.18)), 1, 1.)
    y, o = kamyon_cam(F); cam(F, y, .55, .02); cam(F, o, .6, .035, '#0b0c0d')
    if F.yon == ON:
        for q in ([(-.86, 1.50), (-.10, 1.56)], [(.06, 1.50), (.84, 1.56)]):
            F.sur(.013 - F.cizgi(q, 'on', isaretli=True), '#0a0a0b', .5, 0, 0, .02, .008)
        g = s_(kose([(-.70, 1.38), (.70, 1.38), (.62, 1.0), (-.62, 1.0)], .04), 'on', isaretli=True); F.sur(g + .016, '#17181a', .4, 0, 0, .008, .01); petek(F, g, .062, yat=True); e = np.hypot(F.Zs / .10, (Y - 1.20) / .07); F.sur((1 - e) * .07, KROM, .1, 1., 0, .04, .012); f = s_(kose([(.60, .74), (.60, .90), (.98, .93), (1.05, .74)], .03), 'on'); far(F, f, [(.70, .82, .058), (.83, .825, .052)], sinyal=Z - .91); plaka(F, .63); F.sur(en_az(.42 - Z, .035 - np.abs(Y - .50)), '#0b0b0c', .8, 0, 0, -.02, .01)
        for z in (.80, 0):
            F.sur(en_az(.05 - np.abs(Z - z), .018 - np.abs(Y - 2.40)), '#d98a3a', .1, 0, 0, .01, .008)
    kirlet(F, r, 1.2)


ARAC = {
    'sedan': (sedan, sedan_cam, dict(on=[2.13, .705, .63], arka=[-2.24, .89, .70], stop=[-2.4, -1.75, .7, 1.05, .38], sinyal=[[-2.4, -1.75, .7, 1.05, .38], [1.5, 2.4, .56, .86, .33]])),
    'van': (van, van_cam, dict(on=[2.1, .81, .65], arka=[-2.19, 1.12, .78], stop=[-2.4, -1.9, .74, 1.6, .66], sinyal=[[-2.4, -1.9, .74, 1.6, .66], [1.25, 2.4, .66, 1.0, .4]])),
    'minibus': (minibus, minibus_cam, dict(on=[2.86, .92, .74], arka=[-2.98, 1.15, .92], stop=[-3.2, -2.8, .78, 1.55, .8], sinyal=[[-3.2, -2.8, .78, 1.55, .8], [2.2, 3.2, .6, 1.15, .48]])),
    'otobus': (otobus, otobus_cam, dict(on=[5.38, .85, .86], arka=[-5.4, 1.44, 1.0], stop=[-5.6, -5.0, .9, 1.65, .88], sinyal=[[-5.6, -5.0, .9, 1.65, .88], [4.9, 5.6, .7, 1.0, .55]])),
    'kamyon': (kamyon, kamyon_cam, dict(on=[3.9, .83, .77], arka=[-3.89, .7, .92], stop=None, sinyal=[[3.4, 4.0, .7, 1.25, .55]])),
}
KASA = dict(on=1.875, arka=-3.875, y0=.8, y1=3.3, en=1.15)


def paket(L, W, ara=4):
    """dikdörtgenleri raflara dizer: [(ad, w, h)] → {ad: (x, y)}, toplam yükseklik"""
    o = {}; x = y = raf = 0
    for ad, w, h in L:
        if x and x + w > W:
            y += raf + ara; x = raf = 0
        o[ad] = (x, y); x += w + ara; raf = max(raf, h)
    return o, y + raf


def uret(ad, kaba):
    """bir aracın atlasını kurar"""
    P = tipler()[ad]; G = Govde(P); ciz, cam_, lam = ARAC[ad]; H = round(G.yuk + .04, 3); W = 1024 if kaba else 2048; x0, x1 = P['arka'] - .03, P['on'] + .03; boy = x1 - x0; g2 = G.en + .025; L = []
    if ad == 'kamyon':
        p = (W - 12) / (boy + 5.75 + 2.3); K = Kutu3(P, **KASA); L = [('kasa', YAN, (K.arka, K.on, K.y0, K.y1), p, K), ('yan', YAN, (x0, x1, 0, H), p, G), ('kasaA', ARKA, (-1.15, 1.15, K.y0, K.y1), p, K), ('on', ON, (-g2, g2, 0, H), p, G), ('ust', USTT, (x0, x1, -g2, g2), p, G), ('arka', ARKA, (-g2, g2, 0, H), p, G)]
    else:
        p = W / boy; q = min((W - 8) / (4 * g2 + boy), p * .72); L = [('yan', YAN, (x0, x1, 0, H), p, G)] + ([('sol', YAN, (x0, x1, 0, H), p, G)] if ad in ('minibus', 'otobus') else []) + [('on', ON, (-g2, g2, 0, H), q, G), ('arka', ARKA, (-g2, g2, 0, H), q, G), ('ust', USTT, (x0, x1, -g2, g2), q, G)]
    Yz = {}
    for k, yon, kt, p, g in L:
        w, h = int((kt[1] - kt[0]) * p), int((kt[3] - kt[2]) * p); F = Yz[k] = Yuz(g, yon, p, (kt[0], kt[0] + w / p, kt[2], kt[2] + h / p)); F.sol = k == 'sol'; F.L = np.zeros((*F.X.shape, 3), np.float32)
    Y, T = paket([(k, F.w, F.h_) for k, F in Yz.items()], W); T = int(math.ceil(T / 8)) * 8; A = {k: np.zeros((T, W, n), np.float32) for k, n in (('c', 4), ('m', 3), ('n', 2), ('l', 3))}; A['n'][:] = .5; R = {}; ic_kur(ad, G, lambda n: en_cok(*cam_(n)))
    for k, F in Yz.items():
        F.ic = ic_cek(F, ad + '_' + k, 12 if kaba else 40) if F.G is G else np.zeros((*F.X.shape, 3), np.float32)
    for k, F in Yz.items():
        ciz(F); a = bosluk(F, P); c, n, b, p, m = F.bitir(ad + '_' + k, 8 if kaba else 16); x, y = Y[k]; s = (slice(y, y + F.h_), slice(x, x + F.w)); A['c'][s] = np.dstack([srgb(np.clip(c, 0, 1)), a]); A['m'][s] = np.dstack([b, p, m]); A['n'][s] = n[..., :2] * .5 + .5; A['l'][s] = F.L; R[k] = [round(float(v), 5) for v in (x / W, y / T, F.w / W, F.h_ / T, F.u0, F.u1, F.v0, F.v1)]
    return A, dict(W=W, H=T, R=R, lamba=lam)


# ---- tekerlekler: 2 × 2 göz; 0 alaşım jant, 1 kapaklı sac jant, 2 minibüs, 3 kamyon ve otobüs
class TekerYuz(Yuz):
    def __init__(self, n, R):
        self.yon, self.ppm, self.w, self.h_ = ON, n / (2.04 * R), n, n; self.u0 = self.v0 = -1.02 * R; self.u1 = self.v1 = 1.02 * R; u = self.u0 + (np.arange(n) + .5) / self.ppm; self.X, self.Y = np.meshgrid(u, u); self.r = np.hypot(self.X, self.Y); self.a = np.arctan2(self.Y, self.X); self.D = np.zeros((n, n)); self.dolu = np.ones((n, n), bool); s = (n, n); self.c = np.ones((*s, 3), np.float32); self.b = np.zeros(s, np.float32); self.p = np.full(s, .85, np.float32); self.m = np.zeros(s, np.float32); self.k = np.zeros(s, np.float32); self.Z = self.Zs = self.X

    def dilim(self, n, kay=0.):
        """açıyı n eş dilime katlar: dilim ortasına göre yerel (radyal, teğet) konum"""
        w = 2 * math.pi / n; a = (self.a + kay + w / 2) % w - w / 2; return self.r * np.cos(a), self.r * np.sin(a)


def teker(n):
    J = '#b9bfc4'; C = []
    for tip, R in enumerate((.315, .315, .35, .48)):
        F = TekerYuz(n, R); r, q = F.r, F.r / F.u1 * 1.02; jr = (.665, .64, .62, .585)[tip]; g = gurultu(np.random.default_rng(tip), 256, 8, 4, .55); F.c[:] = lin('#222325'); F.c *= (.8 + .4 * ornekle(g, (.5, .5), F.X, F.Y))[..., None]
        F.k += np.where(q > jr, .016 * np.sin(np.pi * np.clip((q - jr) / (1.02 - jr), 0, 1)) ** .7, 0)
        for x in (.72, .74, .90, .915):
            F.k += .0025 * np.exp(-((q - x) / .006) ** 2)
        t_ = F.dilim(46)[1]; F.k += np.where(q > .93, .004 * (np.abs(t_) < .011), 0); s = en_az(.011 - np.abs(r - R * .82), .055 - np.abs(F.dilim(2, math.pi / 2)[1]), r); F.k += .0022 * (s > 0) * (np.sin(F.a * 90) > -.2)
        dip = en_az(jr * R - r)
        if tip == 0:
            F.sur(dip, '#141517', .7, 0, 0, -.075, .006); F.sur(en_az(.44 * R - r, r - .17 * R), '#7d8184', .35, .9, 0, .018, .004); F.sur(en_az(r - (jr - .05) * R, jr * R - r), J, .22, .85, 0, .078, .012); u, v = F.dilim(5); kol_ = -1.
            for e in (1, -1):
                f = np.clip((u - .1 * R) / (.54 * R), 0, 1); m = e * (.030 + .056 * f) * R / .315; en = (.0175 - .0050 * f) * R / .315; s = np.where(u > .06 * R, en_az(en - np.abs(v - m), (jr - .01) * R - r), -1); F.sur(s, J, .22, .85, 0); F.k += .072 * np.clip(s / .007 + .3, 0, 1) - .010 * np.clip(s / .007, 0, 1) * (1 - f)
            s = .20 * R - r; F.sur(s, J, .24, .85); F.k = np.where(s > 0, np.maximum(F.k, -.075 + .074 * np.clip(s / .010, 0, 1)), F.k); u, v = F.dilim(5, math.pi / 5); d_ = .0085 - np.hypot(u - .128 * R, v); F.sur(d_, '#1a1b1d', .5, .3, 0, -.02, .003); F.sur(.066 * R - r, '#34373a', .3, .3, 0, .006, .004); F.sur(.050 * R - r, J, .2, .9, 0, .002, .003)
        elif tip == 1:
            F.sur(dip, '#aeb4b9', .38, .35, 0, .008, .010); F.k -= .020 * np.clip((jr * R - .02 - r) / .05, 0, 1); u, v = F.dilim(9); s = en_az(.17 * R * .32 + .10 * (u - .36 * R) - np.abs(v), .56 * R - u, u - .33 * R); F.sur(s, '#0d0e10', .8, 0, 0, -.045, .006); s = .25 * R - r; F.yuk(s, .022, .02); F.sur(.095 * R - r, '#3a3e42', .35, .2, 0, .004, .004); F.sur(.07 * R - r, '#c9ced2', .2, .8, 0, .002, .003); F.hat(r - .60 * R, .004, .004, .004)
        elif tip == 2:
            F.sur(dip, '#a4aaaf', .42, .45, 0, .010, .010); F.k -= .055 * np.clip((jr * R - .025 - r) / .035, 0, 1); u, v = F.dilim(8); s = .024 - np.hypot(u - .42 * R, v); F.sur(s, '#0c0d0e', .8, 0, 0, -.04, .006); s = .25 * R - r; F.yuk(s, .036, .012); s = .13 * R - r; F.sur(s, '#5b5f63', .45, .5, 0, .028, .010); u, v = F.dilim(6); F.sur(.0105 - np.maximum(np.abs(u - .19 * R), np.abs(v)), '#8b9095', .35, .8, 0, .014, .003)
        else:
            F.sur(dip, '#b4b9bc', .48, .35, 0, .012, .014); F.k -= .085 * np.clip((jr * R - .03 - r) / .05, 0, 1); u, v = F.dilim(10); s = .027 - np.hypot(u - .43 * R, v); F.sur(s, '#0c0d0e', .8, 0, 0, -.05, .007); s = .33 * R - r; F.yuk(s, .02, .01); s = .19 * R - r; F.sur(s, '#84898d', .5, .4, 0, .085, .016); F.sur(.13 * R - r, '#6d7276', .5, .4, 0, .02, .006); u, v = F.dilim(10, math.pi / 10); F.sur(.0135 - np.maximum(np.abs(u - .262 * R), np.abs(v)), '#c7ccd0', .35, .8, 0, .034, .004)
        kir = np.clip(.22 + .5 * (ornekle(g, (.31, .31), F.X, F.Y) - .45), 0, .4) * np.where(q < jr, .45, .42); F.sur_o(kir, '#6f675b', .85); C.append(F.bitir(f'teker_{tip}', 24, yer=False))
    B = lambda i: np.vstack([np.hstack([C[0][i], C[1][i]]), np.hstack([C[2][i], C[3][i]])]); return B(0), B(1), np.dstack([np.zeros_like(B(3)), B(3), B(4)])


if __name__ == '__main__':
    kaba = 'kaba' in sys.argv
    if 'teker' in sys.argv:
        c, n, m = teker(256 if kaba else 512); c = srgb(np.clip(c, 0, 1)); onizle('teker_on.png', c[::-1])
        if not kaba:
            yaz('teker.webp', c, 86, cevir=False); yaz('teker_n.webp', kucult(n, 512) * .5 + .5, 84, cevir=False); yaz('teker_m.webp', kucult(m, 512), 84, cevir=False)
        sys.exit()
    L = [a for a in sys.argv[1:] if a in ARAC] or list(ARAC); J = os.path.join(CIKTI, 'arac.json'); B = json.load(open(J)) if os.path.exists(J) else {}
    for ad in L:
        t = __import__('time').time(); A, B[ad] = uret(ad, kaba); print(ad, A['c'].shape, round(__import__('time').time() - t, 1), 'sn', flush=True)
        if kaba:
            np.savez_compressed(os.path.join(GECICI, f'arac_{ad}.npz'), **A); q = A['c'][..., :3] * A['c'][..., 3:] + .5 * (1 - A['c'][..., 3:]); cv2.imwrite(os.path.join(GECICI, f'arac_{ad}.png'), (q[::-1, :, ::-1] * 255).astype(np.uint8)); cv2.imwrite(os.path.join(GECICI, f'arac_{ad}_n.png'), (np.dstack([A['n'], np.ones(A['n'].shape[:2])])[::-1, :, ::-1] * 255).astype(np.uint8)); continue
        yaz(f'arac_{ad}.webp', A['c'], 84, cevir=False); m = A['m']; m[..., 0] = cv2.dilate(m[..., 0], np.ones((3, 3))); yaz(f'arac_{ad}_m.webp', cv2.resize(m, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), 80, cevir=False); yaz(f'arac_{ad}_n.webp', np.dstack([A['n'], np.ones(A['n'].shape[:2], np.float32)]), 82, cevir=False); yaz(f'arac_{ad}_l.webp', cv2.resize(A['l'], None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA), 80, cevir=False); json.dump(B, open(J, 'w'), separators=(',', ':'))
