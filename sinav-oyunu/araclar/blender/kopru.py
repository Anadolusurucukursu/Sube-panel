"""Oyunla Blender arasındaki köprü: Clio'yu oyunun dosyalarından Blender'a alır, resmini çeker, Blender'daki örgüyü oyunun biçimine geri yazar.

Kurulum: Python 3.13 ile `pip install bpy==5.3.1` (Blender'ın kendisi bu paketin içindedir, ekran gerekmez).
  python kopru.py sina                              oyundan al, geri yaz, karşılaştır
  python kopru.py resim <çıktı.png> [açı] [yük] [uzak] [örnek]   Cycles ile resim (açı 0: tam arka, 180: tam ön; derece)
  python kopru.py blend <çıktı.blend>               Blender'da açılacak dosya
"""
import base64, json, math, os, sys
import bpy
import numpy as np

KOK = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'clio'))
AKS, TEKER_Z = (1.178, -1.411), .753          # js/arac.js içindeki TIP.clio
TEKER_R = .309


def coz(b, tip):
    return np.frombuffer(base64.b64decode(b), tip)


def b64(a):
    return base64.b64encode(a.tobytes()).decode()


def oku():
    """Oyundaki gövde: sol yarının köşeleri ve parçaların üçgenleri."""
    j = json.load(open(os.path.join(KOK, 'govde.json')))
    return dict(P=coz(j['P'], '<i2').reshape(-1, 3) / 1e4, N=coz(j['N'], '<i2').reshape(-1, 3) / 32767, U=coz(j['U'], '<u2').reshape(-1, 2) / 65535,
                grup=[dict(ad=g['ad'], tk=g['tk'], lod=g['lod'], I=coz(g['I'], '<u2').reshape(-1, 3)) for g in j['grup']])


def parca(v, ad=None, lod=0):
    """js/clio.js içindeki clioG ile aynı: iki yanı birden kurulmuş örgü. tk 0: iki yan, 1: yalnız sol, 2: yalnız sağ, 3: ortadaki tek parça."""
    P, N, U, I, n = [], [], [], [], 0
    for g in v['grup']:
        if g['lod'] != lod or ad and g['ad'] not in ad:
            continue
        for s in ((-1, 1) if g['tk'] == 0 else (1,) if g['tk'] == 2 else (-1,)):
            k, q = np.unique(g['I'], return_inverse=True)
            q = q.reshape(-1, 3) + n
            m = np.array([1, 1, s])
            P.append(v['P'][k] * m); N.append(v['N'][k] * m); U.append(v['U'][k]); I.append(q if s > 0 else q[:, [0, 2, 1]]); n += len(k)
    return tuple(np.concatenate(q) for q in (P, N, U, I))


# oyun: x ileri, y yukarı, z sağ. Blender: x ileri, y sol, z yukarı
def bl(p):
    return np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)


def oyun(p):
    return np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)


def orgu(ad, P, N, U, I, malzeme=None):
    m = bpy.data.meshes.new(ad)
    m.from_pydata(bl(P).tolist(), [], I.tolist())
    uv = m.uv_layers.new(name='UVMap')
    k = np.zeros(len(m.loops), np.int32); m.loops.foreach_get('vertex_index', k)
    w = U[k].copy(); w[:, 1] = 1 - w[:, 1]
    uv.data.foreach_set('uv', w.astype(np.float32).ravel())
    m.shade_smooth()
    m.normals_split_custom_set_from_vertices(bl(N).tolist())
    o = bpy.data.objects.new(ad, m); bpy.context.scene.collection.objects.link(o)
    if malzeme:
        m.materials.append(malzeme)
    return o


def geri(o):
    """Blender nesnesinden oyunun dizileri: konum, normal, doku yeri, üçgenler."""
    m = o.data; n = len(m.vertices); P = np.zeros(3 * n, np.float32); m.vertices.foreach_get('co', P)
    m.calc_loop_triangles(); I = np.zeros(3 * len(m.loop_triangles), np.int32); m.loop_triangles.foreach_get('vertices', I)
    L = len(m.loops); k = np.zeros(L, np.int32); m.loops.foreach_get('vertex_index', k); uv = np.zeros(2 * L, np.float32); m.uv_layers.active.data.foreach_get('uv', uv)
    c = np.zeros(3 * L, np.float32); m.corner_normals.foreach_get('vector', c)
    U = np.zeros((n, 2)); U[k] = uv.reshape(-1, 2); U[:, 1] = 1 - U[:, 1]; N = np.zeros((n, 3)); N[k] = c.reshape(-1, 3)
    return oyun(P.reshape(-1, 3)), oyun(N), U, I.reshape(-1, 3)


def dugum(m, tip, **o):
    d = m.node_tree.nodes.new(tip)
    for a, b in o.items():
        setattr(d, a, b)
    return d


def malzeme(ad):
    m = bpy.data.materials.new(ad)
    m.node_tree.nodes.clear(); return m, m.node_tree.links.new, dugum(m, 'ShaderNodeOutputMaterial')


def resimD(m, ad, veri=False):
    d = dugum(m, 'ShaderNodeTexImage', image=bpy.data.images.load(os.path.join(KOK, ad), check_existing=True))
    if veri:
        d.image.colorspace_settings.name = 'Non-Color'
    return d


def boya(kapali=('dolu.webp',), dok=('renk.webp', 'pm.webp', 'normal.webp'), renk=(.813, .831, .846, 1), vernik=True):
    """Gövde ve teker malzemesi: oyundaki dokular; cam bölgesinde koyu, parlak cam; iç yüzde koyu döşeme."""
    m, bag, son = malzeme('clio_' + dok[0].split('.')[0])
    b = dugum(m, 'ShaderNodeBsdfPrincipled'); r = resimD(m, dok[0]); p = resimD(m, dok[1], True); n = resimD(m, dok[2], True); a = dugum(m, 'ShaderNodeSeparateColor'); y = dugum(m, 'ShaderNodeNormalMap')
    c = dugum(m, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); c.inputs[0].default_value = 1; c.inputs[7].default_value = renk
    bag(r.outputs[0], c.inputs[6]); bag(c.outputs[2], b.inputs['Base Color']); bag(p.outputs[0], a.inputs[0]); bag(a.outputs[1], b.inputs['Roughness']); bag(a.outputs[2], b.inputs['Metallic']); bag(n.outputs[0], y.inputs['Color']); bag(y.outputs[0], b.inputs['Normal'])
    if vernik:
        bag(a.outputs[0], b.inputs['Coat Weight']); b.inputs['Coat Roughness'].default_value = .045
    ust = b.outputs[0]
    if kapali:
        d = resimD(m, kapali[0], True); e = dugum(m, 'ShaderNodeSeparateColor'); esik = dugum(m, 'ShaderNodeMath', operation='GREATER_THAN'); esik.inputs[1].default_value = .5
        cam, say, par, fr, geo, ic = (dugum(m, t) for t in ('ShaderNodeMixShader', 'ShaderNodeBsdfTransparent', 'ShaderNodeBsdfGlossy', 'ShaderNodeFresnel', 'ShaderNodeNewGeometry', 'ShaderNodeBsdfDiffuse'))
        say.inputs[0].default_value = (.30, .36, .34, 1); par.inputs['Roughness'].default_value = .02; fr.inputs[0].default_value = 1.52; ic.inputs[0].default_value = (.03, .03, .031, 1)
        bag(fr.outputs[0], cam.inputs[0]); bag(say.outputs[0], cam.inputs[1]); bag(par.outputs[0], cam.inputs[2])
        yuz, tum = dugum(m, 'ShaderNodeMixShader'), dugum(m, 'ShaderNodeMixShader'); bag(geo.outputs['Backfacing'], yuz.inputs[0]); bag(ust, yuz.inputs[1]); bag(ic.outputs[0], yuz.inputs[2])
        bag(d.outputs[0], e.inputs[0]); bag(e.outputs[1], esik.inputs[0]); bag(esik.outputs[0], tum.inputs[0]); bag(cam.outputs[0], tum.inputs[1]); bag(yuz.outputs[0], tum.inputs[2]); ust = tum.outputs[0]
    bag(ust, son.inputs[0]); return m


def duz(ad, renk, puruz):
    m, bag, son = malzeme(ad); b = dugum(m, 'ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (*renk, 1); b.inputs['Roughness'].default_value = puruz; bag(b.outputs[0], son.inputs[0]); return m


def kutu(ad, boy, yer, m, pah=.04, don=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=yer, rotation=don); o = bpy.context.object; o.name = ad; o.scale = boy; bpy.ops.object.transform_apply(location=False, rotation=False)
    if pah:
        q = o.modifiers.new('pah', 'BEVEL'); q.width = pah; q.segments = 4
    o.data.materials.append(m); return o


def cukur(m):
    """Çamurluk içi: oyunda js/arac.js çizer, gövde dosyasında yoktur."""
    n, R = 40, .385; a = np.linspace(-.13, math.pi + .13, n)
    for x in AKS:
        for s in (1, -1):
            h = [(x + R * math.cos(q), s * y, .318 + R * math.sin(q)) for y in (.765, .505) for q in a] + [(x, s * .505, .318)]
            g = bpy.data.meshes.new('cukur'); g.from_pydata(h, [], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)] + [(n + i, n + i + 1, 2 * n) for i in range(n - 1)]); g.materials.append(m); bpy.context.scene.collection.objects.link(bpy.data.objects.new('cukur', g))


def araba(kabin=True):
    v = oku(); g = boya(); A = [orgu(ad, *parca(v, [ad]), g) for ad in dict.fromkeys(q['ad'] for q in v['grup'] if q['lod'] == 0)]
    w = json.load(open(os.path.join(KOK, 'teker.json')))['yakin']; P, N, U, I = coz(w['P'], '<i2').reshape(-1, 3) / 1e5, coz(w['N'], '<i2').reshape(-1, 3) / 32767, coz(w['U'], '<u2').reshape(-1, 2) / 65535, coz(w['I'], '<u2').reshape(-1, 3).astype(np.int32)
    tm = boya((), ('teker.webp', 'teker_pm.webp', 'teker_n.webp'), (1, 1, 1, 1), False)
    for x in AKS:
        for s in (1, -1):
            o = orgu('teker', P, N, U, I, tm); o.location = (x, -s * TEKER_Z, TEKER_R); o.rotation_euler = (0, 0, 0 if s > 0 else math.pi); A.append(o)
    cukur(duz('cukur', (.008, .008, .009), .95))
    if kabin:
        k, d = duz('kabin', (.012, .012, .013), .8), duz('dosek', (.03, .031, .034), .9); kutu('taban', (2.7, 1.2, .13), (-.1, 0, .275), k, 0); kutu('gogus', (.45, 1.25, .28), (.62, 0, .82), k)
        for y in (.36, -.36):
            kutu('minder', (.5, .48, .16), (-.12, y, .5), d); kutu('sirt', (.14, .46, .62), (-.42, y, .82), d, .06, (0, -.28, 0)); kutu('baslik', (.09, .26, .17), (-.53, y, 1.22), d, .05, (0, -.2, 0))
        kutu('arka_minder', (.5, 1.15, .16), (-.95, 0, .52), d); kutu('arka_sirt', (.14, 1.15, .55), (-1.25, 0, .8), d, .06, (0, -.3, 0))
        bpy.ops.mesh.primitive_torus_add(location=(.33, .36, .93), rotation=(0, math.radians(68), 0), major_radius=.18, minor_radius=.016); bpy.context.object.data.materials.append(k)
    return A


def sahne(aci=28, yuk=1.35, uzak=6.2, w=1600, h=900, ornek=48):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = ornek; s.cycles.use_denoising = True; s.cycles.max_bounces = 8; s.cycles.transparent_max_bounces = 12; s.render.resolution_x, s.render.resolution_y = w, h; s.render.resolution_percentage = 100; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    d = bpy.data.worlds.new('gok'); s.world = d
    n = d.node_tree.nodes; n.clear(); g = n.new('ShaderNodeTexSky'); b = n.new('ShaderNodeBackground'); o = n.new('ShaderNodeOutputWorld'); g.sun_elevation = math.radians(38); g.sun_rotation = math.radians(200); g.sun_size = math.radians(1.2); b.inputs[1].default_value = .11; d.node_tree.links.new(g.outputs[0], b.inputs[0]); d.node_tree.links.new(b.outputs[0], o.inputs[0])
    m, bag, son = malzeme('asfalt'); q = dugum(m, 'ShaderNodeBsdfPrincipled'); z = dugum(m, 'ShaderNodeTexNoise'); r = dugum(m, 'ShaderNodeValToRGB'); t = dugum(m, 'ShaderNodeBump'); k = dugum(m, 'ShaderNodeTexCoord'); z.inputs['Scale'].default_value = 90; z.inputs['Detail'].default_value = 8; r.color_ramp.elements[0].color = (.045, .046, .048, 1); r.color_ramp.elements[1].color = (.15, .15, .15, 1); t.inputs['Strength'].default_value = .35; t.inputs['Distance'].default_value = .004; q.inputs['Roughness'].default_value = .85
    bag(k.outputs['Object'], z.inputs['Vector']); bag(z.outputs[0], r.inputs[0]); bag(r.outputs[0], q.inputs['Base Color']); bag(z.outputs[0], t.inputs['Height']); bag(t.outputs[0], q.inputs['Normal']); bag(q.outputs[0], son.inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=400); bpy.context.object.data.materials.append(m)
    a = math.radians(aci); K = bpy.data.cameras.new('kamera'); K.lens = 50; c = bpy.data.objects.new('kamera', K); s.collection.objects.link(c); c.location = (-uzak * math.cos(a), uzak * math.sin(a), yuk)
    from mathutils import Vector
    c.rotation_euler = (Vector((-.1, 0, .68)) - c.location).to_track_quat('-Z', 'Y').to_euler(); s.camera = c


def temizle():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def sina():
    v = oku(); temizle(); en = [0, 0, 0]; say = 0
    for ad in dict.fromkeys(q['ad'] for q in v['grup'] if q['lod'] == 0):
        P, N, U, I = parca(v, [ad]); a, b, c, i = geri(orgu(ad, P, N, U, I)); say += len(I); assert i.shape == I.shape and (np.sort(i, 1) == np.sort(I, 1)).all(), ad
        k = (np.linalg.norm(b, axis=1) > .5) & (np.linalg.norm(N, axis=1) > .5); b, N = b[k] / np.linalg.norm(b[k], axis=1)[:, None], N[k] / np.linalg.norm(N[k], axis=1)[:, None]      # sıfır alanlı üçgenin yönü olmaz
        en = [max(x, y) for x, y in zip(en, (np.abs(a - P).max(), np.degrees(np.arccos(np.clip((b * N).sum(1), -1, 1))).max(), np.abs(c - U).max()))]
    print(f'{say} üçgen gidip geldi. En büyük fark: konum {en[0] * 1000:.3f} mm, yüzey yönü {en[1]:.2f} derece, doku yeri {en[2] * 2048:.3f} piksel')


if __name__ == '__main__':
    is_, *q = sys.argv[1:] or ['sina']
    if is_ == 'sina':
        sina()
    else:
        temizle(); araba(); sahne(*map(float, q[1:4]), **({'ornek': int(q[4])} if len(q) > 4 else {}))
        if is_ == 'blend':
            bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(q[0]))
        else:
            bpy.context.scene.render.filepath = os.path.abspath(q[0]); bpy.ops.render.render(write_still=True)
