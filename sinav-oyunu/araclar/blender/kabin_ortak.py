"""Arabanın içi için ortak parçalar: ağ kurma, açılım, doku uzayında boyama, ışık pişirme, dışa aktarma. Birim m; x ileri, y yukarı, z sağa (oyunla aynı).
Her parça ölçüsü bilinen bir ağdır; hepsi tek atlasa dizilir. Renk, pürüz, girinti atlasın her pikselinin üç boyutlu yerine göre boyanır; ışık (camlardan giren gök ışığı
ve içerideki yansımaları) Cycles ile pişirilir."""
import base64, functools, json, math, os
import bpy, bmesh, cv2
import numpy as np
from ortak import KOK, GECICI, lin, srgb, gurultu, ornekle, orgu
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import distance_transform_edt

kis = np.clip; EPS = 1e-9
B = lambda V: np.stack([V[..., 0], -V[..., 2], V[..., 1]], -1)          # oyun → Blender
O = lambda V: np.stack([V[..., 0], V[..., 2], -V[..., 1]], -1)


def ys(x, a, b):
    t = kis((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def birim(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), EPS)


# ---- gövde yüzeyi (clio/govde.json): z(x, y) yarım genişlik, y(x, z) üst yüzey
class Govde:
    def __init__(self):
        j = json.load(open(os.path.join(KOK, 'clio', 'govde.json'))); y = j['yuz']; al = lambda s, t: np.frombuffer(base64.b64decode(s), t); self.cam = {k: np.array(v) for k, v in j['cam'].items()}; self.j = j; self.al = al
        self.x, self.y, self.z_ = y['x'], y['y'], y['z']; self.Z = al(y['Z'], np.int16).reshape(self.x[2], self.y[2]) / 1e4; self.Y = al(y['Y'], np.int16).reshape(self.x[2], self.z_[2]) / 1e4

    @staticmethod
    def ara(G, A, C, a, b):
        p = kis((a - A[0]) / A[1], 0, A[2] - 1.001); q = kis((b - C[0]) / C[1], 0, C[2] - 1.001); i, j = p.astype(int), q.astype(int); u, v = p - i, q - j; return (G[i, j] * (1 - v) + G[i, j + 1] * v) * (1 - u) + (G[i + 1, j] * (1 - v) + G[i + 1, j + 1] * v) * u

    def yan(self, x, y):
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); return self.ara(self.Z, self.x, self.y, x, y)

    def ust(self, x, z):
        x, z = np.broadcast_arrays(np.asarray(x, float), np.abs(np.asarray(z, float))); return self.ara(self.Y, self.x, self.z_, x, z)


# ---- ağlar. V: köşeler, F: çokgenler (üçgen ya da dörtgen), U: köşe başına ölçülü açılım (yoksa kendiliğinden açılır)
class Ag:
    def __init__(self, V, F, U=None):
        self.V = np.asarray(V, float).reshape(-1, 3); self.F = [tuple(map(int, f)) for f in F]; self.U = U

    def don(self, eksen, aci, m=(0, 0, 0)):
        c, s = math.cos(aci), math.sin(aci); i, j = {'x': (1, 2), 'y': (2, 0), 'z': (0, 1)}[eksen]; V = self.V - m; a, b = V[:, i].copy(), V[:, j].copy(); V[:, i] = a * c - b * s; V[:, j] = a * s + b * c; self.V = V + m; return self

    def git(self, x=0, y=0, z=0):
        self.V = self.V + np.array([x, y, z], float); return self

    def olcekle(self, x=1, y=1, z=1):
        self.V = self.V * np.array([x, y, z], float)
        if x * y * z < 0:
            self.F = [f[::-1] for f in self.F]; self.U = [u[::-1] for u in self.U] if self.U is not None else None
        return self

    def bic(self, f):
        self.V = np.asarray(f(self.V), float); return self

    def kopya(self):
        return Ag(self.V.copy(), list(self.F), None if self.U is None else list(self.U))

    def yansi(self):
        return self.kopya().olcekle(z=-1)


def topla(*L):
    """aynı türden ağları tek ağda birleştirir"""
    V, F, U, n = [], [], [], 0; u = all(a.U is not None for a in L); kay = 0.
    for a in L:
        V.append(a.V); F += [tuple(i + n for i in f) for f in a.F]; n += len(a.V)
        if u:
            U += [np.asarray(q) for q in a.U]
    return Ag(np.concatenate(V), F, U if u else None)


def izg(P, kapali_u=False, kapali_v=False, ters=False, uv=None):
    """(m, n, 3) nokta ızgarasından yüzey; açılım yay uzunluğuyla. u: n yönü, v: m yönü"""
    P = np.asarray(P, float); m, n = P.shape[:2]; Pu = np.concatenate([P, P[:, :1]], 1) if kapali_u else P; Pu = np.concatenate([Pu, Pu[:1]], 0) if kapali_v else Pu
    if uv is None:
        du = np.linalg.norm(np.diff(Pu, axis=1), axis=-1).mean(0); dv = np.linalg.norm(np.diff(Pu, axis=0), axis=-1).mean(1); u = np.concatenate([[0], np.cumsum(du)]); v = np.concatenate([[0], np.cumsum(dv)]); UV = np.stack(np.meshgrid(u, v), -1)
    else:
        UV = np.asarray(uv, float)
    F, U = [], []; M, N = Pu.shape[0] - 1, Pu.shape[1] - 1
    for j in range(M):
        for i in range(N):
            q = [(j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)]; q = q[::-1] if ters else q; F.append([(a % m) * n + b % n for a, b in q]); U.append([UV[a, b] for a, b in q])
    return Ag(P.reshape(-1, 3), F, U)


def kes(a, s, W=None):
    """köşe değerleri s ≤ 0 olan yanı keser; sınırda kenarın tam geçiş noktası yeni köşe olur. W: kesim kenarında kullanılacak yerler (yoksa ağın kendisi)"""
    V = list(a.V); W = a.V if W is None else W; kose = {}; F, U = [], []; iyi = s > 0
    for no, f in enumerate(a.F):
        u = None if a.U is None else a.U[no]; k = [iyi[i] for i in f]
        if all(k):
            F.append(f); U.append(u)
        elif any(k):
            g, w = [], []
            for j in range(len(f)):
                i, q = f[j], f[(j + 1) % len(f)]; m = (j + 1) % len(f)
                if iyi[i]:
                    g.append(i); w.append(None if u is None else u[j])
                if iyi[i] != iyi[q]:
                    h = s[i] / (s[i] - s[q]); e = (min(i, q), max(i, q))
                    if e not in kose:
                        kose[e] = len(V); V.append(W[i] + (W[q] - W[i]) * h)
                    g.append(kose[e]); w.append(None if u is None else np.asarray(u[j]) + (np.asarray(u[m]) - np.asarray(u[j])) * h)
            if len(g) > 2:
                F.append(tuple(g)); U.append(w)
    kul = np.unique(np.concatenate([np.asarray(f) for f in F])); ye = np.full(len(V), -1); ye[kul] = np.arange(len(kul)); return Ag(np.array(V)[kul], [ye[list(f)] for f in F], None if a.U is None else U)


def egri(P, n=0, kapali=False, tip='kubik', ara=None):
    """noktalardan geçen eğri, eşit aralıkla n nokta"""
    P = np.asarray(P, float); Q = np.concatenate([P, P[:1]]) if kapali else P; t = np.concatenate([[0], np.cumsum(np.maximum(np.linalg.norm(np.diff(Q, axis=0), axis=1), 1e-6) ** (.5 if tip == 'kubik' else 1))]); f = CubicSpline(t, Q, bc_type='periodic' if kapali else 'natural') if tip == 'kubik' else PchipInterpolator(t, Q) if tip == 'pchip' else (lambda s: np.stack([np.interp(s, t, Q[:, k]) for k in range(Q.shape[1])], -1))
    s = np.linspace(0, t[-1], 2000); R = f(s); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(R, axis=0), axis=1))]); n = n or max(4, int(L[-1] / ara)); e = np.linspace(0, L[-1], n + (1 if kapali else 0)); r = np.stack([np.interp(e, L, R[:, k]) for k in range(R.shape[1])], -1); return r[:-1] if kapali else r


def cevir(P, n=32, eksen='x', dis=0):
    """(yarıçap, boy) eğrisini eksen çevresinde döndürür. Düz yüzler (tekerlek göbeği gibi) düzlem, yanlar şerit olarak açılır; dis: yarıçapı dalgalandıran (açı → kat) işlev"""
    P = np.asarray(P, float); L = []; duz = [abs(b[1] - a[1]) < .8 * abs(b[0] - a[0]) for a, b in zip(P[:-1], P[1:])]; i = 0
    while i < len(duz):
        j = i
        while j + 1 < len(duz) and duz[j + 1] == duz[i]:
            j += 1
        q = P[i:j + 2]; t = np.linspace(0, 2 * math.pi, n, endpoint=False); k = np.array([dis(a) for a in t]) if dis else np.ones(n); R = q[:, 0][:, None] * k[None]; H = np.repeat(q[:, 1][:, None], n, 1); X = np.stack([H, R * np.cos(t), R * np.sin(t)], -1)
        if duz[i]:
            t2 = np.linspace(0, 2 * math.pi, n + 1); k2 = np.append(k, k[0]); r2 = q[:, 0][:, None] * k2; a = izg(X, kapali_u=True, uv=np.stack([r2 * np.cos(t2), r2 * np.sin(t2)], -1))
        else:
            a = izg(X, kapali_u=True)
        L.append(a); i = j + 1
    a = topla(*L); D = {}; ye = []; V = []                     # ortak halkaları kaynat
    for v in a.V:
        k = tuple(np.round(v, 6))
        if k not in D:
            D[k] = len(V); V.append(v)
        ye.append(D[k])
    F, U = [], []
    for f, u in zip(a.F, a.U):
        g = [ye[i] for i in f]; s = [i for i in range(len(g)) if g[i] != g[i - 1]]
        if len(s) > 2:
            F.append([g[i] for i in s]); U.append([u[i] for i in s])
    a = Ag(V, F, U); return a if eksen == 'x' else a.bic(lambda V: V[:, [1, 0, 2]] * [-1, 1, 1]) if eksen == 'y' else a.bic(lambda V: V[:, [2, 1, 0]] * [-1, 1, 1])


def boru(yol, r, n=12, kapali=False, kes=None, yukari=(0, 1, 0)):
    """yol boyunca kesit gezdirir. r: sayı ya da (yol boyu 0-1 → yarıçap); kes: n×2 birim kesit"""
    Y = np.asarray(yol, float); m = len(Y); T = birim(np.roll(Y, -1, 0) - np.roll(Y, 1, 0)) if kapali else birim(np.gradient(Y, axis=0)); u = np.asarray(yukari, float); u = np.array([1., 0, 0]) if abs(T[0] @ u) > .999 else u; A = np.zeros_like(Y); a = birim(np.cross(T[0], u))
    for i in range(m):
        a = birim(a - T[i] * (a @ T[i])); A[i] = a
    if kapali:                                                # dönüklüğü yola eşit dağıt
        b = birim(A[0] - T[0] * (A[0] @ T[0])); s = birim(A[-1] - T[0] * (A[-1] @ T[0])); w = math.atan2(np.cross(b, s) @ T[0], b @ s); k = -w * np.arange(m) / m; C = np.cross(T, A); A = A * np.cos(k)[:, None] + C * np.sin(k)[:, None]
    C = np.cross(T, A); t = np.linspace(0, 2 * math.pi, n, endpoint=False); K = np.stack([np.cos(t), np.sin(t)], -1) if kes is None else np.asarray(kes, float); R = np.array([r(q) for q in np.linspace(0, 1, m)]) if callable(r) else np.full(m, r); P = Y[:, None] + R[:, None, None] * (K[None, :, :1] * A[:, None] + K[None, :, 1:] * C[:, None]); return izg(P, kapali_u=True, kapali_v=kapali, ters=True)


def bpyden(o, uv):
    """değiştiricileri uygulanmış ağ → Ag"""
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh(); n = len(m.vertices); V = np.zeros(3 * n, np.float32); m.vertices.foreach_get('co', V); F = [tuple(p.vertices) for p in m.polygons]; U = None
    if uv and m.uv_layers:
        q = np.zeros(2 * len(m.loops), np.float32); m.uv_layers[0].data.foreach_get('uv', q); q = q.reshape(-1, 2); U = [q[p.loop_start:p.loop_start + p.loop_total] for p in m.polygons]
    a = Ag(V.reshape(-1, 3), F, U); e.to_mesh_clear(); return a


def isle(a, pah=0, bolum=3, aci=30, yumusat=0, kalinlik=0, seyrelt=0):
    """Blender değiştiricileri: pah (kenar yuvarlama), yumusat (alt bölme), kalinlik, seyrelt (kalan üçgen oranı)"""
    m = bpy.data.meshes.new('g'); m.from_pydata(a.V.tolist(), [], a.F); o = bpy.data.objects.new('g', m); bpy.context.scene.collection.objects.link(o)
    if a.U is not None:
        m.uv_layers.new(name='u').data.foreach_set('uv', np.concatenate([np.asarray(u, np.float32) for u in a.U]).ravel())
    if kalinlik:
        q = o.modifiers.new('k', 'SOLIDIFY'); q.thickness = kalinlik; q.offset = -1
    if pah:
        q = o.modifiers.new('p', 'BEVEL'); q.width = pah; q.segments = bolum; q.limit_method = 'ANGLE'; q.angle_limit = math.radians(aci); q.harden_normals = False
    if yumusat:
        q = o.modifiers.new('y', 'SUBSURF'); q.levels = q.render_levels = yumusat
    if seyrelt:
        q = o.modifiers.new('s', 'DECIMATE'); q.ratio = seyrelt; q.use_collapse_triangulate = True
    r = bpyden(o, a.U is not None and not pah and not kalinlik); bpy.data.objects.remove(o); bpy.data.meshes.remove(m); return r


def kutu(w, h, d, pah=.003, bolum=3):
    """w×h×d (x, y, z) kenarları yuvarlak kutu, ortası başlangıçta"""
    V = [[x * w / 2, y * h / 2, z * d / 2] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]; a = Ag(V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); return isle(a, pah=min(pah, min(w, h, d) * .499), bolum=bolum) if pah else a


def prizma(P, d, pah=.003, bolum=3, delik=None):
    """(z, y) çokgenini x yönünde d kalınlığında uzatır (ön yüzü -x'e bakar)"""
    P = np.asarray(P, float); al = .5 * np.sum(P[:, 0] * np.roll(P[:, 1], -1) - np.roll(P[:, 0], -1) * P[:, 1]); P = P if al > 0 else P[::-1]; n = len(P)
    if delik is None:
        V = np.concatenate([np.column_stack([np.zeros(n), P[:, 1], P[:, 0]]), np.column_stack([np.full(n, d), P[:, 1], P[:, 0]])]); F = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    else:                                                     # aynı köşe sayılı delik
        Q = np.asarray(delik, float); V = np.concatenate([np.column_stack([np.full(n, x), R[:, 1], R[:, 0]]) for x in (0, d) for R in (P, Q)]); k = lambda i, a: i % n + a * n; F = [f for i in range(n) for f in ((k(i, 0), k(i + 1, 0), k(i + 1, 1), k(i, 1)), (k(i + 1, 2), k(i, 2), k(i, 3), k(i + 1, 3)), (k(i + 1, 0), k(i, 0), k(i, 2), k(i + 1, 2)), (k(i, 1), k(i + 1, 1), k(i + 1, 3), k(i, 3)))]
    a = Ag(V, F); b = bmesh.new(); m = bpy.data.meshes.new('d'); m.from_pydata(a.V.tolist(), [], a.F); b.from_mesh(m); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(m); a = Ag([v.co for v in m.vertices], [tuple(p.vertices) for p in m.polygons]); b.free(); bpy.data.meshes.remove(m); return isle(a, pah=pah, bolum=bolum, aci=40) if pah else a


def levha(P, delikler, d, pah=.002, bolum=2):
    """birden çok deliği olan levha: (z, y) çokgenleri, x yönünde d kalınlık, ön yüzü -x'te"""
    c = bpy.data.curves.new('l', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = max(1e-5, d / 2 - pah); c.bevel_depth = pah; c.bevel_resolution = bolum; c.offset = -pah
    for Q in [P] + list(delikler):
        s = c.splines.new('POLY'); s.points.add(len(Q) - 1); s.use_cyclic_u = True
        for q, (z, y) in zip(s.points, np.asarray(Q, float)):
            q.co = (z, y, 0, 1)
    o = bpy.data.objects.new('l', c); bpy.context.scene.collection.objects.link(o); a = bpyden(o, False); bpy.data.objects.remove(o); bpy.data.curves.remove(c); D = {}; V = []; ye = []      # ortak köşeleri kaynat
    for v in a.V[:, [2, 1, 0]] * [-1, 1, 1] + [d / 2, 0, 0]:
        k = tuple(np.round(v, 6)); ye.append(D.setdefault(k, len(V))); V += [v] if D[k] == len(V) else []
    return Ag(V, [f for f in ([g[i] for i in range(len(g)) if g[i] != g[i - 1]] for g in ([ye[i] for i in f] for f in a.F)) if len(f) > 2])


def yuvarlakP(w, h, r, n=5):
    """köşeleri yuvarlak dikdörtgenin (z, y) çokgeni"""
    a, b = w / 2 - r, h / 2 - r; return np.array([[x + r * math.cos(t), y + r * math.sin(t)] for (x, y), t0 in (((a, b), 0), ((-a, b), math.pi / 2), ((-a, -b), math.pi), ((a, -b), 1.5 * math.pi)) for t in np.linspace(t0, t0 + math.pi / 2, n)])


def superP(a, b, k=2.6, n=32):
    t = np.linspace(0, 2 * math.pi, n, endpoint=False); f = lambda q: np.sign(q) * np.abs(q) ** (2 / k); return np.stack([a * f(np.cos(t)), b * f(np.sin(t))], -1)


def cevirt(a, yon):
    """yüzleri dışa (kapalı ağ) ya da verilen noktaya çevirir"""
    if yon is None or isinstance(yon, str):
        m = bpy.data.meshes.new('c'); m.from_pydata(a.V.tolist(), [], a.F); b = bmesh.new(); b.from_mesh(m); b.faces.ensure_lookup_table(); once = [f.normal.copy() for f in b.faces]; bmesh.ops.recalc_face_normals(b, faces=b.faces); ters = [f.normal.dot(n) < 0 for f, n in zip(b.faces, once)]; b.free(); bpy.data.meshes.remove(m)
        if yon == 'dis':                                       # uçları açık boru biçimleri: hacmin işaretiyle
            v = sum(np.dot(a.V[f[0]], np.cross(a.V[f[i]], a.V[f[i + 1]])) for f in a.F for i in range(1, len(f) - 1)); ters = [v < 0] * len(a.F)
    else:
        c = np.array([a.V[list(f)].mean(0) for f in a.F]); n = np.array([np.cross(a.V[f[2]] - a.V[f[0]], a.V[f[-1]] - a.V[f[1]]) if len(f) > 3 else np.cross(a.V[f[1]] - a.V[f[0]], a.V[f[2]] - a.V[f[0]]) for f in a.F]); ters = [(n * (np.asarray(yon) - c)).sum() < 0] * len(a.F)
    a.F = [f[::-1] if t else f for f, t in zip(a.F, ters)]; a.U = None if a.U is None else [np.asarray(u)[::-1] if t else u for u, t in zip(a.U, ters)]; return a


# ---- kabin: parçaları toplar
class Kabin:
    def __init__(self):
        self.L = []

    def ek(self, ad, a, grup='sabit', kat=1., aci=35, yon=None):
        """ad: boya adı, grup: birlikte hareket eden takım, kat: atlastaki sıklığı, aci: bundan keskin kenarlar sivri kalır, yon: açık yüzeyin baktığı nokta (kapalı parçalarda boş)"""
        a = cevirt(a, yon)
        self.L.append(dict(ad=ad, a=a, grup=grup, kat=kat, aci=aci)); return a

    def cift(self, ad, a, yon=None, **k):
        a = self.ek(ad, a, yon=yon, **k); y = np.asarray(yon) * [1, 1, -1] if yon is not None and not isinstance(yon, str) else yon; self.ek(ad, a.yansi(), yon=y, **k)

    def hazirla(self, N, bosluk=.0016):
        """üçgenlere böl, köşe yönlerini hesapla, açılımı olmayanları aç, hepsini atlasa diz"""
        X = dict(P=[], N=[], U=[], ad=[], grup=[], T=[]); adlar = []; gruplar = []; kay = 0.
        for q in self.L:
            a = q['a']; m = bpy.data.meshes.new('p'); m.from_pydata(B(a.V).tolist(), [], a.F); m.uv_layers.new(name='u'); o = bpy.data.objects.new('p', m); bpy.context.scene.collection.objects.link(o); m.shade_smooth(); m.set_sharp_from_angle(angle=math.radians(q['aci']))
            if a.U is not None:
                m.uv_layers[0].data.foreach_set('uv', np.concatenate([np.asarray(u, np.float32).reshape(-1, 2) for u in a.U]).ravel())
            else:
                bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.01, area_weight=0., correct_aspect=False, scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)
            m.calc_loop_triangles(); t = len(m.loop_triangles); I = np.zeros(3 * t, np.int32); m.loop_triangles.foreach_get('loops', I); J = np.zeros(3 * t, np.int32); m.loop_triangles.foreach_get('vertices', J); c = np.zeros(3 * len(m.vertices), np.float32); m.vertices.foreach_get('co', c); c = c.reshape(-1, 3); n = np.zeros(3 * len(m.loops), np.float32); m.corner_normals.foreach_get('vector', n); n = n.reshape(-1, 3); u = np.zeros(2 * len(m.loops), np.float32); m.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 2).astype(float)
            P = O(c[J]).reshape(-1, 3, 3); U = u[I].reshape(-1, 3, 2); al = .5 * np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1); ua = .5 * np.abs((U[:, 1, 0] - U[:, 0, 0]) * (U[:, 2, 1] - U[:, 0, 1]) - (U[:, 2, 0] - U[:, 0, 0]) * (U[:, 1, 1] - U[:, 0, 1])); s = al > 1e-10
            if a.U is None:
                U = U * math.sqrt(al.sum() / max(ua.sum(), 1e-12))
            k = q['ad'], q['grup']; X['P'].append(P[s]); X['N'].append(O(n[I]).reshape(-1, 3, 3)[s]); X['U'].append(U[s]); X['T'].append(U[s] * q['kat']); adlar += [q['ad']] if q['ad'] not in adlar else []; gruplar += [q['grup']] if q['grup'] not in gruplar else []; w = int(s.sum()); X['ad'].append(np.full(w, adlar.index(q['ad']))); X['grup'].append(np.full(w, gruplar.index(q['grup']))); bpy.data.objects.remove(o); bpy.data.meshes.remove(m); q['say'] = w; q['alan'] = float(al.sum())
        self.P, self.Nr, self.U0, T = (np.concatenate(X[k]) for k in 'PNUT'); self.ad = np.concatenate(X['ad']); self.grup = np.concatenate(X['grup']); self.adlar, self.gruplar = adlar, gruplar; self.kat = np.repeat([q['kat'] for q in self.L], [q['say'] for q in self.L]); self.no = np.repeat(np.arange(len(self.L)), [q['say'] for q in self.L]); self.N = N; self.dizle(T, bosluk)

    def dizle(self, T, bosluk):
        """atlas yerleşimi: Blender'ın paketleyicisi, sonra piksel başına üçgen"""
        n = len(T); V = np.column_stack([T.reshape(-1, 2), np.zeros(3 * n)])            # açılımın kendisi ağ olur; ortak kenarlar kaynatılınca adalar kalır
        anah = np.column_stack([np.repeat(self.no, 3), np.round(T.reshape(-1, 2) * 2e5), np.round(self.P.reshape(-1, 3) * 2e5)]).astype(np.int64); _, ilk, ters = np.unique(anah, axis=0, return_index=True, return_inverse=True); ters = ters.reshape(-1); m = bpy.data.meshes.new('atlas'); m.from_pydata(self.P.reshape(-1, 3)[ilk].tolist(), [], ters.reshape(-1, 3).tolist()); m.uv_layers.new(name='u').data.foreach_set('uv', T.reshape(-1).astype(np.float32)); o = bpy.data.objects.new('atlas', m); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
        assert len(m.loops) == 3 * n, 'yinelenen üçgen'; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM', rotate=True, rotate_method='ANY', scale=True, merge_overlap=False, margin_method='FRACTION', margin=bosluk, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); u = np.zeros(6 * n, np.float32); m.uv_layers[0].data.foreach_get('uv', u); self.UV = u.reshape(-1, 3, 2).astype(float); bpy.data.objects.remove(o)
        f = lambda U: .5 * np.abs((U[:, 1, 0] - U[:, 0, 0]) * (U[:, 2, 1] - U[:, 0, 1]) - (U[:, 2, 0] - U[:, 0, 0]) * (U[:, 1, 1] - U[:, 0, 1])); self.sik = math.sqrt(f(self.UV).sum() / f(T).sum()) * self.N; print('üçgen', n, 'sıklık', round(self.sik), 'px/m, doluluk', round(float(f(self.UV).sum()), 3), flush=True); self.tara()

    def tara(self):
        N = self.N; ti = np.full((N, N), -1, np.int32); bw = np.zeros((N, N, 3), np.float32); U = self.UV * N
        for t in range(len(U)):
            (ax, ay), (bx, by), (cx, cy) = U[t]; d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
            if abs(d) < 1e-9:
                continue
            x0, x1 = max(0, int(min(ax, bx, cx) - .5)), min(N - 1, int(max(ax, bx, cx) + .5)); y0, y1 = max(0, int(min(ay, by, cy) - .5)), min(N - 1, int(max(ay, by, cy) + .5)); X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); w1 = ((X - ax) * (cy - ay) - (cx - ax) * (Y - ay)) / d; w2 = ((bx - ax) * (Y - ay) - (X - ax) * (by - ay)) / d; w0 = 1 - w1 - w2; s = (w0 > -1e-4) & (w1 > -1e-4) & (w2 > -1e-4)
            if s.any():
                k = ti[y0:y1 + 1, x0:x1 + 1]; k[s] = t; b = bw[y0:y1 + 1, x0:x1 + 1]; b[s] = np.stack([w0, w1, w2], -1)[s]
        self.ti = ti; self.dolu = ti >= 0; self.j, self.i = np.nonzero(self.dolu); self.t = ti[self.dolu]; self.w = bw[self.dolu]; self.p = self.ic(self.P); self.n = birim(self.ic(self.Nr)); self.u = self.ic(self.U0); self.parca = self.ad[self.t]; self.g = self.grup[self.t]; self.pno = self.no[self.t]; n = len(self.t); self.c = np.full((n, 3), .03, np.float32); self.pu = np.full(n, .7, np.float32); self.me = np.zeros(n, np.float32); self.k = np.zeros(n, np.float32); self.ta = np.zeros(n, np.float32); self.px = 1 / (self.sik * self.kat[self.t])

    def ic(self, A):
        return np.einsum('ij,ijk->ik', self.w, A[self.t].reshape(len(self.t), 3, -1))

    # ---- boyama: bir adın piksellerinde
    def al(self, *ad, sec=None):
        s = np.isin(self.parca, [self.adlar.index(a) for a in ad if a in self.adlar])
        if sec is not None:
            s &= sec(self)
        return Boya(self, np.nonzero(s)[0])

    def yay(self, a, dolgu=0.):
        """piksel listesi → resim; ada dışı en yakın pikselle dolar"""
        N = self.N; o = np.full((N, N) + a.shape[1:], dolgu, np.float32); o[self.dolu] = a
        if not hasattr(self, 'yakin'):
            self.yakin = distance_transform_edt(~self.dolu, return_distances=False, return_indices=True)
        return o[self.yakin[0], self.yakin[1]]

    def normal(self, guc=1.):
        K = self.yay(self.k); d = self.yay(1 / self.px); K = cv2.GaussianBlur(K, (0, 0), .55); gx = np.zeros_like(K); gy = np.zeros_like(K); gx[:, 1:-1] = (K[:, 2:] - K[:, :-2]) / 2; gy[1:-1] = (K[2:] - K[:-2]) / 2; n = np.stack([-gx * d * guc, -gy * d * guc, np.ones_like(K)], -1); self.oy = kis(1 + 26 * np.minimum(0, K - cv2.GaussianBlur(K, (0, 0), 4)) / .004 * .02, .35, 1); return birim(n)

    # ---- ışık: gök camlardan girer, içeride yansır; değer engelsiz gök altındaki yatay yüzeye orandır
    def isik(self, n, ornek, kabuk):
        s = bpy.context.scene; o = self.nesne(); im = bpy.data.images.new('renk', self.N, self.N, float_buffer=True); a = np.concatenate([self.yay(self.c), np.ones((self.N, self.N, 1), np.float32)], -1); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(a.ravel()); h = bpy.data.images.new('isik', n, n, float_buffer=True); h.colorspace_settings.name = 'Non-Color'; m = bpy.data.materials.new('ic'); t = m.node_tree; t.nodes.clear(); b = t.nodes.new('ShaderNodeBsdfDiffuse'); q = t.nodes.new('ShaderNodeOutputMaterial'); r = t.nodes.new('ShaderNodeTexImage'); r.image = im; t.links.new(r.outputs[0], b.inputs[0]); t.links.new(b.outputs[0], q.inputs[0]); e = t.nodes.new('ShaderNodeTexImage'); e.image = h; t.nodes.active = e; e.select = True; o.data.materials.append(m)
        for k in bpy.context.scene.objects:
            k.select_set(False)
        o.select_set(True); bpy.context.view_layer.objects.active = o; s.cycles.samples = ornek; s.cycles.max_bounces = 7; s.cycles.diffuse_bounces = 6; s.cycles.transparent_max_bounces = 12; s.cycles.sample_clamp_indirect = 0; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=0, use_clear=True); E = np.zeros(n * n * 4, np.float32); h.pixels.foreach_get(E); E = E.reshape(n, n, 4)[..., :3]; return E, o

    def nesne(self):
        """atlas açılımıyla tek ağ (Blender)"""
        n = len(self.P); m = bpy.data.meshes.new('kabin'); m.from_pydata(B(self.P.reshape(-1, 3)).tolist(), [], np.arange(3 * n).reshape(-1, 3).tolist()); m.uv_layers.new(name='u').data.foreach_set('uv', self.UV.reshape(-1).astype(np.float32)); m.shade_smooth(); m.normals_split_custom_set(birim(B(self.Nr.reshape(-1, 3))).tolist()); o = bpy.data.objects.new('kabin', m); bpy.context.scene.collection.objects.link(o); return o

    def aktar(self, yol, merkez, olcek=1e4):
        """merkez: hareketli takımların dönme noktası (köşeler ona göre yazılır); olcek: bir metre kaç birim"""
        G = []; P = []; Nn = []; U = []; bas = 0
        for gi, g in enumerate(self.gruplar):
            s = self.grup == gi; p = self.P[s].reshape(-1, 3) - np.asarray(merkez.get(g, (0, 0, 0)), float); nr = birim(self.Nr[s].reshape(-1, 3)); u = self.UV[s].reshape(-1, 2); A = np.column_stack([np.round(p * olcek), np.round(nr * 127), np.round(u * 65535)]).astype(np.int64); _, ilk, ters = np.unique(A, axis=0, return_index=True, return_inverse=True); sira = np.argsort(ilk); yer = np.empty_like(sira); yer[sira] = np.arange(len(sira)); A = A[ilk[sira]]; I = yer[ters.reshape(-1)]; I = sirala(I, len(A)); ye = np.full(len(A), -1); _, q = np.unique(I, return_index=True); q = I[np.sort(q)]; ye[q] = np.arange(len(q)); A = A[q]; I = ye[I]; P.append(A[:, :3]); Nn.append(A[:, 3:6]); U.append(A[:, 6:]); G.append(dict(ad=g, bas=bas, say=len(A), I=b64(np.asarray(I, np.uint16)), uc=len(I) // 3)); assert len(A) < 65536; bas += len(A)
        P, Nn, U = (np.concatenate(q) for q in (P, Nn, U)); assert abs(P).max() < 32768; j = dict(sik=round(self.sik, 1), olcek=olcek, merkez={k: [round(float(q), 5) for q in v] for k, v in merkez.items()}, P=b64(P.astype(np.int16)), N=b64(Nn.astype(np.int8)), U=b64(np.minimum(U, 65535).astype(np.uint16)), grup=G); return j, len(P)


def b64(a):
    return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()


def sirala(I, n):
    """üçgen sırası korunur (Blender sırası zaten yerel)"""
    return np.asarray(I)


class Boya:
    """bir parçanın atlas pikselleri. x, y, z oyundaki yer; u, v parçanın kendi açılımı (m); s: işaretli uzaklık, + içeride"""
    def __init__(self, K, i):
        self.K, self.i = K, i; self.x, self.y, self.z = K.p[i].T; self.nx, self.ny, self.nz = K.n[i].T; self.u, self.v = K.u[i].T; self.px = K.px[i]

    def ort(self, s, yum=0.):
        return kis(s / np.maximum(self.px, yum) + .5, 0, 1)

    def taban(self, renk, puruz, metal=0., tane=0.):
        K, i = self.K, self.i; K.c[i] = lin(renk) if isinstance(renk, str) else renk; K.pu[i] = puruz; K.me[i] = metal; K.ta[i] = tane; return self

    def sur(self, s, renk=None, puruz=None, metal=None, yuk=0., pah=.002, tane=None, yum=0., guc=1.):
        K, i = self.K, self.i; a = self.ort(s, yum) * guc
        for A, d in ((K.pu, puruz), (K.me, metal), (K.ta, tane)):
            if d is not None:
                A[i] += (d - A[i]) * a
        if renk is not None:
            K.c[i] += (np.asarray(lin(renk) if isinstance(renk, str) else renk, np.float32) - K.c[i]) * a[:, None]
        if yuk:
            self.yuk(s, yuk, pah)
        return self

    def yuk(self, s, h, pah=.002):
        self.K.k[self.i] += h * ys(s / pah + .5, 0, 1); return self

    def oluk(self, s, en=.0012, derin=.0015, koyu=.45):
        """s = 0 çizgisi boyunca ince aralık; koyu: içinin kalan parlaklığı"""
        K, i = self.K, self.i; e = np.maximum(en, self.px * .8); a = np.exp(-(s / e) ** 2); K.k[i] -= derin * a; K.c[i] *= (1 - (1 - koyu) * a * kis(en / self.px * 1.4, .25, 1))[:, None]; return self

    def carp(self, f):
        self.K.c[self.i] *= np.asarray(f)[:, None] if np.ndim(f) == 1 else f; return self

    def dikis(self, s, boy, renk='#8f8f8c', ara=.0052, uz=.0034, en=.00055):
        """s = 0 çizgisinde dikiş; boy: çizgi boyunca uzaklık"""
        q = (boy / ara) % 1 - .5; a = np.minimum(en - np.abs(s), (uz / 2 - np.abs(q) * ara)); return self.sur(a, renk, .8, 0., yuk=.0005, pah=.0006)


# iki boyutlu biçimler (dizilerle): + içeride
def Kutu(x, y, x0, y0, x1, y1, r=0.):
    dx = np.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + r; dy = np.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r; return r - np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) - np.minimum(np.maximum(dx, dy), 0)


def Daire(x, y, cx, cy, r):
    return r - np.hypot(x - cx, y - cy)


def Cizgi(x, y, P, en):
    o = np.full(np.shape(x), 1e9)
    for (ax, ay), (bx, by) in zip(P[:-1], P[1:]):
        dx, dy = bx - ax, by - ay; t = kis(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + EPS), 0, 1); o = np.minimum(o, np.hypot(x - ax - t * dx, y - ay - t * dy))
    return en / 2 - o


def Cokgen(x, y, P):
    """çokgene işaretli uzaklık"""
    P = np.asarray(P, float); d = np.full(np.shape(x), 1e9); ic = np.zeros(np.shape(x), bool)
    for (ax, ay), (bx, by) in zip(P, np.roll(P, -1, 0)):
        ex, ey = bx - ax, by - ay; wx, wy = x - ax, y - ay; t = kis((wx * ex + wy * ey) / (ex * ex + ey * ey + EPS), 0, 1); d = np.minimum(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2); c = (y >= ay) != (y >= by); ic ^= c & (x < (bx - ax) * (y - ay) / (by - ay + EPS) + ax)
    return np.sqrt(d) * np.where(ic, 1, -1)


en_az = lambda *a: functools.reduce(np.minimum, a); en_cok = lambda *a: functools.reduce(np.maximum, a)


@functools.lru_cache(None)
def _harf(metin, kalin):
    from PIL import Image, ImageDraw, ImageFont
    F = [ImageFont.truetype(os.path.join(KOK, 'yazi', q), 96) for q in (kalin, kalin.replace('latin-ext', 'latin').replace('latin', 'latin-ext'))]; sec = lambda c: F[c in 'ĞğİŞş']; im = Image.new('L', (int(sum(sec(c).getlength(c) for c in metin)) + 40, 140)); q = 20.
    for c in metin:
        ImageDraw.Draw(im).text((q, 16), c, 255, sec(c)); q += sec(c).getlength(c)
    a = np.asarray(im) > 127; y, x = np.nonzero(a); a = np.pad(a[y.min():y.max() + 1, x.min():x.max() + 1], 12); return (distance_transform_edt(a) - distance_transform_edt(~a)).astype(np.float32), a.shape[0] - 24, a.shape[1] - 24


def Yazi(x, y, metin, cx, cy, h, kalin=None):
    """h yüksekliğinde, ortası (cx, cy) olan yazıya işaretli uzaklık"""
    a, H, W = _harf(metin, kalin or next(q for q in sorted(os.listdir(os.path.join(KOK, 'yazi'))) if '600' in q)); k = H / h; u = (x - cx) * k + W / 2 + 12; v = H / 2 + 12 - (y - cy) * k; i, j = np.round(u).astype(int), np.round(v).astype(int); s = (i >= 0) & (j >= 0) & (i < a.shape[1]) & (j < a.shape[0]); o = np.full(np.shape(x), -1.); o[s] = a[j[s], i[s]] / k; return o
