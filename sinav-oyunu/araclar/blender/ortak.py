"""Blender betiklerinin ortak parçaları: sahne, tepeden ya da karşıdan ortografik çekim, renk / yüzey yönü / yükseklik geçişleri, döşenebilir serpme.

Resimler Cycles ile çekilir. Renk geçişinde ışık yalnız her yönden eşit gelen gök ışığıdır; böylece dokuya girinti çıkıntının yumuşak karartısı pişer,
güneş ise oyunda yüzey yönüyle hesaplanır.
"""
import math, os, subprocess, sys, tempfile
import bpy, cv2
import numpy as np

KOK = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
CIKTI = os.path.join(KOK, 'cevre')
GECICI = os.environ.get('GECICI') or tempfile.mkdtemp(prefix='blender-')
os.makedirs(CIKTI, exist_ok=True); os.makedirs(GECICI, exist_ok=True)


def temizle():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.view_settings.view_transform = 'Raw'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_depth = '16'; s.render.image_settings.color_mode = 'RGBA'
    s.render.resolution_percentage = 100; s.cycles.use_adaptive_sampling = False; s.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'; s.cycles.use_denoising = False
    w = bpy.data.worlds.new('gok'); s.world = w; n = w.node_tree.nodes; n.clear(); b = n.new('ShaderNodeBackground'); o = n.new('ShaderNodeOutputWorld'); b.inputs[0].default_value = (1, 1, 1, 1); b.inputs[1].default_value = 1; w.node_tree.links.new(b.outputs[0], o.inputs[0])
    return s


def lin(h):
    """'#rrggbb' → doğrusal renk"""
    h = h if len(h) == 7 else '#' + ''.join(q * 2 for q in h[1:]); c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return tuple(np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4))


def srgb(a):
    a = np.clip(a, 0, 1)
    return np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)


def dogrusal(a):
    return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)


class M:
    """Kısa yazımlı malzeme kurucu: m = M('ad'); d = m.dugum('TexNoise', Scale=5); m.bag(d, 0, b, 'Base Color')"""
    def __init__(self, ad):
        self.m = bpy.data.materials.new(ad); self.t = self.m.node_tree; self.t.nodes.clear(); self.son = self.t.nodes.new('ShaderNodeOutputMaterial')

    def d(self, tip, _o=None, **k):
        q = self.t.nodes.new('ShaderNode' + tip)
        for a, b in (_o or {}).items():
            setattr(q, a, b)
        for a, b in k.items():
            q.inputs[a.replace('_', ' ')].default_value = b
        return q

    def bag(self, a, i, b, j):
        self.t.links.new(a.outputs[i], b.inputs[j]); return b

    def rampa(self, *D, tip='LINEAR'):
        q = self.d('ValToRGB'); r = q.color_ramp; r.interpolation = tip
        while len(r.elements) < len(D):
            r.elements.new(.5)
        for e, (p, c) in zip(r.elements, D):
            e.position = p; e.color = (*(lin(c) if isinstance(c, str) else (c, c, c) if np.isscalar(c) else c), 1)
        return q

    def karis(self, tip='MIX', f=1.):
        q = self.d('Mix', dict(data_type='RGBA', blend_type=tip)); q.inputs[0].default_value = f; return q

    def yay(self, renk=None):
        b = self.d('BsdfDiffuse'); self.bag(b, 0, self.son, 0)
        if isinstance(renk, str):
            b.inputs[0].default_value = (*lin(renk), 1)
        elif renk is not None:
            b.inputs[0].default_value = (*renk, 1)
        return b


def orgu(ad, V, F, malzeme=None, yumusak=False):
    m = bpy.data.meshes.new(ad); m.from_pydata(np.asarray(V, float).tolist(), [], [list(map(int, f)) for f in F]); o = bpy.data.objects.new(ad, m); bpy.context.scene.collection.objects.link(o)
    if yumusak:
        m.shade_smooth()
    if malzeme is not None:
        m.materials.append(malzeme.m if isinstance(malzeme, M) else malzeme)
    return o


def izgara(ad, w, h, nx, ny, z, malzeme=None, x0=0, y0=0):
    """z(X, Y) yüksekliğinde sık ızgara"""
    x = np.linspace(x0, x0 + w, nx + 1); y = np.linspace(y0, y0 + h, ny + 1); X, Y = np.meshgrid(x, y); Z = z(X, Y) if callable(z) else np.full(X.shape, float(z)); V = np.stack([X, Y, Z], -1).reshape(-1, 3).astype(np.float32)
    i = (np.arange(ny)[:, None] * (nx + 1) + np.arange(nx)).reshape(-1); F = np.stack([i, i + 1, i + nx + 2, i + nx + 1], 1).astype(np.int32)
    m = bpy.data.meshes.new(ad); m.vertices.add(len(V)); m.vertices.foreach_set('co', V.ravel()); m.loops.add(4 * len(F)); m.loops.foreach_set('vertex_index', F.ravel()); m.polygons.add(len(F)); m.polygons.foreach_set('loop_start', np.arange(0, 4 * len(F), 4, dtype=np.int32)); m.update(calc_edges=True); m.shade_smooth()
    o = bpy.data.objects.new(ad, m); bpy.context.scene.collection.objects.link(o)
    if malzeme is not None:
        m.materials.append(malzeme.m if isinstance(malzeme, M) else malzeme)
    return o


def boya(o, C):
    """köşe rengi (doğrusal); malzemede boyali() ile okunur"""
    C = np.asarray(C, np.float32).reshape(-1, 3); a = o.data.color_attributes.new('renk', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.column_stack([C, np.ones(len(C), np.float32)]).ravel())


def boyali(ad, tane=0., olcek=700., oynak=0., benek=0.):
    """rengi köşelerden alan mat malzeme. tane: ince gürültü, benek: betondaki kum taneleri ve gözenekler (hücre başına koyu ya da açık nokta), oynak: kopyadan kopyaya parlaklık farkı"""
    m = M(ad); b = m.yay(); a = m.d('Attribute', dict(attribute_name='renk')); q, i = a, 0
    if tane:
        z = m.d('TexNoise', Scale=olcek, Detail=3.); k = m.d('NewGeometry'); m.bag(k, 'Position', z, 'Vector'); r = m.rampa((.25, 1 - tane), (.75, 1 + tane)); m.bag(z, 0, r, 0); c = m.karis('MULTIPLY'); m.bag(q, i, c, 6); m.bag(r, 0, c, 7); q, i = c, 2
    if benek:
        for ol, es, D in ((230., .5, ((0, .52), (.13, .74), (.2, 1), (.72, 1), (.84, 1.2), (1, 1.34))), (95., .34, ((0, .6), (.05, .8), (.09, 1), (.93, 1), (1, 1.22)))):
            k = m.d('NewGeometry'); v = m.d('TexVoronoi', Scale=ol); m.bag(k, 'Position', v, 'Vector'); s = m.d('SeparateColor'); m.bag(v, 'Color', s, 0); r = m.rampa(*D); m.bag(s, 0, r, 0); w = m.rampa((es * .62, 1), (es, 0)); m.bag(v, 'Distance', w, 0); f = m.d('Math', dict(operation='MULTIPLY')); m.bag(w, 0, f, 0); f.inputs[1].default_value = benek; c = m.karis('MIX'); m.bag(f, 0, c, 0); c.inputs[6].default_value = (1, 1, 1, 1); m.bag(r, 0, c, 7); u = m.karis('MULTIPLY'); m.bag(q, i, u, 6); m.bag(c, 2, u, 7); q, i = u, 2
    if oynak:
        z = m.d('ObjectInfo'); r = m.rampa((0, 1 - oynak), (1, 1 + oynak)); m.bag(z, 'Random', r, 0); c = m.karis('MULTIPLY'); m.bag(q, i, c, 6); m.bag(r, 0, c, 7); q, i = c, 2
    m.bag(q, i, b, 0); return m


def serp(kalip, P, boy, don, egim=None):
    """kalip nesnelerini P (n×3) noktalarına serper: boy ölçek, don z ekseninde dönüş, egim (n×2) yatıklık. Yüz başına kopya kullanır; yüz binlerce kopya az bellek tutar."""
    n = len(P); no = np.arange(n) % len(kalip); boy = np.broadcast_to(boy, n); don = np.broadcast_to(don, n)
    for i, k in enumerate(kalip):
        s = no == i; q = P[s]; b = boy[s]; d = don[s]; e = egim[s] if egim is not None else np.zeros((len(q), 2)); c, z = np.cos(d), np.sin(d); u = np.stack([c, z, e[:, 0] * c - e[:, 1] * z], 1); u /= np.linalg.norm(u, axis=1)[:, None]
        nr = np.stack([-e[:, 0], -e[:, 1], np.ones(len(q))], 1); nr /= np.linalg.norm(nr, axis=1)[:, None]; u -= (u * nr).sum(1)[:, None] * nr; u /= np.linalg.norm(u, axis=1)[:, None]; v = np.cross(nr, u); h = (b / 2)[:, None]
        V = np.stack([q - u * h - v * h, q + u * h - v * h, q + u * h + v * h, q - u * h + v * h], 1).reshape(-1, 3); F = np.arange(4 * len(q)).reshape(-1, 4)
        ebe = orgu(f'{k.name}_serpme', V, F); ebe.instance_type = 'FACES'; ebe.use_instance_faces_scale = True; ebe.show_instancer_for_render = False; k.parent = ebe; k.location = (0, 0, 0)


def sar(P, T, pay, *E):
    """döşenebilirlik: kenara pay kadar yakın noktaların karşı kenardaki kopyaları"""
    say = len(P); Q = [np.arange(say)]; K = [np.zeros((say, 2))]
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            if i or j:
                x, y = P[:, 0] + i * T[0], P[:, 1] + j * T[1]; s = np.nonzero((x > -pay) & (x < T[0] + pay) & (y > -pay) & (y < T[1] + pay))[0]; Q.append(s); K.append(np.tile([[i * T[0], j * T[1]]], (len(s), 1)))
    s = np.concatenate(Q); k = np.concatenate(K); p = P[s].copy(); p[:, :2] += k
    return (p, *(np.asarray(e)[s] for e in E))


def poisson(r, T, en, boy=None, say=None):
    """döşenebilir, birbirine en fazla yaklaşan noktalar (basit eleme, ızgarayla): en az aralık en"""
    T = np.asarray(T, float); h = en / math.sqrt(2); nx, ny = max(1, int(T[0] / h)), max(1, int(T[1] / h)); G = -np.ones((nx, ny), int); L = []; hx, hy = T[0] / nx, T[1] / ny; m = say or int(T[0] * T[1] / en ** 2 * 6); C = r.random((m, 2)) * T
    for p in C:
        i, j = int(p[0] / hx) % nx, int(p[1] / hy) % ny; ok = G[i, j] < 0
        if ok:
            for a in range(-2, 3):
                for b in range(-2, 3):
                    g = G[(i + a) % nx, (j + b) % ny]
                    if g >= 0:
                        d = np.abs(L[g] - p); d = np.minimum(d, T - d)
                        if d[0] * d[0] + d[1] * d[1] < en * en:
                            ok = False; break
                if not ok:
                    break
        if ok:
            G[i, j] = len(L); L.append(p)
    return np.array(L)


def gurultu(r, n, hucre, oktav=4, sonum=.5):
    """döşenebilir gürültü alanı, n×n, 0-1"""
    o = np.zeros((n, n)); g = 1; top = 0; k = hucre
    for _ in range(oktav):
        if k > n:
            break
        L = r.random((k, k)); t = np.arange(n) * k / n; i = t.astype(int); f = t - i; f = f * f * (3 - 2 * f); j = (i + 1) % k; A = L[np.ix_(i, i)] * (1 - f) + L[np.ix_(i, j)] * f; B = L[np.ix_(j, i)] * (1 - f) + L[np.ix_(j, j)] * f; o += g * (A * (1 - f)[:, None] + B * f[:, None]); top += g; g *= sonum; k *= 2
    return o / top


def ornekle(g, T, X, Y):
    """döşenebilir alanı dünya koordinatında okur (iki yönlü ara değer)"""
    n = g.shape[0]; u = (X / T[0] % 1) * n; v = (Y / T[1] % 1) * n; i = u.astype(int) % n; j = v.astype(int) % n; a = u - np.floor(u); b = v - np.floor(v); i1 = (i + 1) % n; j1 = (j + 1) % n
    return (g[j, i] * (1 - a) + g[j, i1] * a) * (1 - b) + (g[j1, i] * (1 - a) + g[j1, i1] * a) * b


def kamera(x0, y0, w, h, yon='tepe', uzak=20):
    """w×h metrelik alanı tam dolduran ortografik kamera. tepe: yukarıdan (sağ +x, yukarı +y); on: karşıdan (sağ +x, yukarı +z)"""
    K = bpy.data.cameras.new('kamera'); K.type = 'ORTHO'; K.ortho_scale = max(w, h); K.clip_end = 100; c = bpy.data.objects.new('kamera', K); bpy.context.scene.collection.objects.link(c); bpy.context.scene.camera = c
    if yon == 'tepe':
        c.location = (x0 + w / 2, y0 + h / 2, uzak)
    else:
        c.location = (x0 + w / 2, -uzak, y0 + h / 2); c.rotation_euler = (math.pi / 2, 0, 0)
    return c


_gec = {}


def _gecis(ad, yon, z0, z1):
    m = M('gecis_' + ad); e = m.d('Emission'); m.bag(e, 0, m.son, 0)
    if ad == 'normal':
        g = m.d('NewGeometry'); a = m.d('VectorMath', dict(operation='MULTIPLY_ADD')); a.inputs[1].default_value = (.5, .5, .5); a.inputs[2].default_value = (.5, .5, .5); m.bag(g, 'Normal', a, 0); m.bag(a, 0, e, 0)
    else:
        g = m.d('NewGeometry'); s = m.d('SeparateXYZ'); m.bag(g, 'Position', s, 0); r = m.d('MapRange'); r.inputs[1].default_value = z0; r.inputs[2].default_value = z1; m.bag(s, 2 if yon == 'tepe' else 1, r, 0); m.bag(r, 0, e, 0)
    return m.m


def cek(ad, w, h, gecis='renk', ornek=64, yon='tepe', z0=0., z1=1., saydam=False):
    """resmi çeker, 0-1 arası float dizi döndürür (satır 0 üstte). gecis: renk, normal, yuk ya da hazır malzeme"""
    s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y = w, h; s.cycles.samples = ornek; s.render.film_transparent = saydam; v = s.view_layers[0]; v.material_override = None if gecis == 'renk' else gecis.m if isinstance(gecis, M) else _gecis(gecis, yon, z0, z1)
    if gecis != 'renk':
        s.cycles.max_bounces = 0
    else:
        s.cycles.max_bounces = 3; s.cycles.diffuse_bounces = 2; s.cycles.transparent_max_bounces = 16
    y = os.path.join(GECICI, ad + '.png'); s.render.filepath = y; bpy.ops.render.render(write_still=True); a = cv2.imread(y, cv2.IMREAD_UNCHANGED).astype(np.float32) / 65535; v.material_override = None
    return a[..., [2, 1, 0, 3]] if a.shape[2] == 4 else a[..., ::-1]


def dunya_isigi(guc):
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = guc


def kucult(a, n):
    return cv2.resize(a, (n, n) if np.isscalar(n) else n, interpolation=cv2.INTER_AREA)


def normal_duzelt(a, yon='tepe', guc=1.):
    """dünya eksenindeki yüzey yönünü dokunun u, v, dış eksenlerine çevirir ve boyunu bire getirir"""
    n = a[..., :3] * 2 - 1; q = np.stack([n[..., 0], n[..., 1], n[..., 2]], -1) if yon == 'tepe' else np.stack([n[..., 0], n[..., 2], -n[..., 1]], -1)
    q[..., :2] *= guc; q[..., 2] = np.maximum(q[..., 2], .05); q /= np.linalg.norm(q, axis=-1, keepdims=True); return q * .5 + .5


def yaz(yol, a, kalite=82, cevir=True, klasor=None):
    """webp yazar. cevir: oyunda dokunun ilk satırı v = 0 (alt) kabul edilir"""
    from PIL import Image
    a = np.clip(np.asarray(a) * 255 + .5, 0, 255).astype(np.uint8); a = a[::-1] if cevir else a; y = os.path.join(klasor or CIKTI, yol); Image.fromarray(a.squeeze()).save(y, 'WEBP', quality=kalite, method=6, **({'alpha_quality': 90, 'exact': True} if a.ndim == 3 and a.shape[2] == 4 else {})); print(yol, a.shape, f'{os.path.getsize(y) / 1024:.0f} KB', flush=True)


def onizle(yol, a, kat=1):
    cv2.imwrite(os.path.join(GECICI, yol), (np.clip(np.tile(a, (kat, kat, 1)), 0, 1)[..., [2, 1, 0]] * 255).astype(np.uint8))
