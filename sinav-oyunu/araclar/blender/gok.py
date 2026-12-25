"""Gökyüzü: hacimli kümülüs bulutları, ince tüy bulutlar; oyunun güneşiyle aynı yönden aydınlatılır.
  python gok.py [kaba|parca] [tohum]     cevre/gok.webp: 360° × 0-66° yükseklik, renk (çarpılmamış) + örtücülük. Mavi gök oyunda hesaplanır, bant yapmaz
Birim: 1 = 1 km. x doğu, y kuzey, z yukarı.
"""
import sys
from ortak import *
GUNES = np.array([-.42, -.52, .74]); GUNES = GUNES / np.linalg.norm(GUNES); UST = 66.; ALT, TEPE = 1.15, 2.45


def ag():
    """bulut alanı: geometri düğümleriyle yoğunluk ızgarası"""
    t = bpy.data.node_groups.new('bulut', 'GeometryNodeTree'); t.interface.new_socket('G', in_out='OUTPUT', socket_type='NodeSocketGeometry'); N, L = t.nodes, t.links

    def d(tur, *giris, **oz):
        n = N.new(tur); [setattr(n, k, v) for k, v in oz.items()]
        for i, g in enumerate(giris):
            if g is None:
                continue
            L.new(g, n.inputs[i]) if isinstance(g, bpy.types.NodeSocket) else setattr(n.inputs[i], 'default_value', g)
        return n

    def m(op, *g):
        return d('ShaderNodeMath', *g, operation=op).outputs[0]
    return t, N, L, d, m


def kur(kaba, tohum):
    t, N, L, d, m = ag(); P = N.new('GeometryNodeInputPosition').outputs[0]; ay = d('ShaderNodeSeparateXYZ', P).outputs; z = ay[2]; duz = d('ShaderNodeCombineXYZ', ay[0], ay[1], tohum * 3.7).outputs[0]

    def nz(v, olcek, detay, pur, ad='ShaderNodeTexNoise', **kw):
        n = N.new(ad); [setattr(n, k, q) for k, q in kw.items()]; L.new(v, n.inputs['Vector']); n.inputs['Scale'].default_value = olcek; n.inputs['Detail'].default_value = detay; n.inputs['Roughness'].default_value = pur; return n.outputs[0]
    ort = nz(duz, .26, 3., .55); h = m('DIVIDE', m('SUBTRACT', z, ALT), TEPE - ALT); k = m('MULTIPLY', m('SUBTRACT', ort, .505), 5.2); k = m('MINIMUM', k, 1.)      # k: örtü; bulutun ulaşacağı tepe
    # kabarcıklı gövde: parçalı Voronoi hücreleri, kaydırılmış
    ky = N.new('ShaderNodeTexNoise'); L.new(P, ky.inputs['Vector']); ky.inputs['Scale'].default_value = 1.4; ky.inputs['Detail'].default_value = 3.; kv = d('ShaderNodeVectorMath', ky.outputs[1], (.5, .5, .5), operation='SUBTRACT').outputs[0]; kv = d('ShaderNodeVectorMath', kv, None, None, .45, operation='SCALE'); kv.inputs['Scale'].default_value = .45; w = d('ShaderNodeVectorMath', P, kv.outputs[0], operation='ADD').outputs[0]
    b = nz(w, 1.9, 5., .56, 'ShaderNodeTexVoronoi', feature='SMOOTH_F1', normalize=True); ince = nz(w, 7.5, 5., .64)
    g = m('SUBTRACT', k, m('MULTIPLY', h, 1.05)); g = m('SUBTRACT', g, m('MULTIPLY', b, m('ADD', .62, m('MULTIPLY', h, .5)))); g = m('SUBTRACT', g, m('MULTIPLY', m('SUBTRACT', ince, .44), m('ADD', .3, m('MULTIPLY', h, .5)))); dip = m('MULTIPLY', h, 14.); dip.node.use_clamp = True; g = m('MULTIPLY', m('MULTIPLY', g, 9.), dip); g.node.use_clamp = True
    v = N.new('GeometryNodeVolumeCube'); L.new(g, v.inputs['Density']); R = 13.; v.inputs['Min'].default_value = (-R, -R, ALT); v.inputs['Max'].default_value = (R, R, TEPE); a = .05 if kaba else .024
    for e, q in zip('XYZ', (2 * R / a, 2 * R / a, (TEPE - ALT) / a)):
        v.inputs['Resolution ' + e].default_value = int(q)
    mt = N.new('GeometryNodeSetMaterial'); L.new(v.outputs[0], mt.inputs['Geometry']); ck = N.new('NodeGroupOutput'); L.new(mt.outputs[0], ck.inputs[0])
    M_ = bpy.data.materials.new('bulut'); q = M_.node_tree.nodes; q.clear(); s = q.new('ShaderNodeVolumePrincipled'); s.inputs['Color'].default_value = (1, 1, 1, 1); s.inputs['Density'].default_value = 24.; s.inputs['Anisotropy'].default_value = .45; o = q.new('ShaderNodeOutputMaterial'); M_.node_tree.links.new(s.outputs[0], o.inputs['Volume']); mt.inputs['Material'].default_value = M_
    c = bpy.data.objects.new('bulut', bpy.data.meshes.new('b')); bpy.context.scene.collection.objects.link(c); u = c.modifiers.new('g', 'NODES'); u.node_group = t


def isiklar():
    s = bpy.context.scene; l = bpy.data.lights.new('gunes', 'SUN'); l.energy = 3.6; l.angle = .01; l.color = (1, .95, .88); o = bpy.data.objects.new('gunes', l); s.collection.objects.link(o)
    from mathutils import Vector
    o.rotation_euler = Vector(GUNES).to_track_quat('Z', 'Y').to_euler()
    w = bpy.data.worlds.new('gok'); s.world = w; n, L = w.node_tree.nodes, w.node_tree.links; n.clear(); g = n.new('ShaderNodeNewGeometry'); a = n.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Incoming'], a.inputs[0]); r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .0; e[0].color = (.16, .33, .68, 1); e[1].position = 1.; e[1].color = (.4, .41, .41, 1); x = e.new(.42); x.color = (.42, .56, .76, 1); x = e.new(.5); x.color = (.62, .68, .74, 1); x = e.new(.53); x.color = (.44, .45, .45, 1)
    p = n.new('ShaderNodeMath'); p.operation = 'MULTIPLY_ADD'; p.inputs[1].default_value = .5; p.inputs[2].default_value = .5; L.new(a.outputs[2], p.inputs[0]); L.new(p.outputs[0], r.inputs[0]); b = n.new('ShaderNodeBackground'); L.new(r.outputs[0], b.inputs[0]); b.inputs[1].default_value = .85; o = n.new('ShaderNodeOutputWorld'); L.new(b.outputs[0], o.inputs[0])


def cekim(kaba, parca):
    s = bpy.context.scene; K = bpy.data.cameras.new('k'); c = bpy.data.objects.new('k', K); s.collection.objects.link(c); s.camera = c; c.rotation_euler = (math.pi / 2, 0, 0); K.type = 'PANO'; q = K if hasattr(K, 'panorama_type') else K.cycles; q.panorama_type = 'EQUIRECTANGULAR'; q.latitude_min = 0; q.latitude_max = math.radians(UST); q.longitude_min = -math.pi if not parca else -math.pi * .1; q.longitude_max = math.pi if not parca else math.pi * .3
    W = 1536 if kaba else 3072; H = int(round(W * UST / 360 / 4)) * 4; W = W // 5 if parca else W; s.render.resolution_x, s.render.resolution_y = W, H; s.render.film_transparent = True; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.color_depth = '16'; C = s.cycles; C.samples = 10 if kaba else 8 if parca else 20; C.use_denoising = True; C.denoiser = 'OPENIMAGEDENOISE'; C.volume_bounces = 14; C.max_bounces = 14; C.transparent_max_bounces = 16; s.view_layers[0].material_override = None
    y = os.path.join(GECICI, 'gok.exr'); s.render.image_settings.file_format = 'OPEN_EXR'; s.render.filepath = y; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(y); a = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(H, W, 4)      # satır 0 altta


def isle(a):
    """örtücülüğün kumunu al, altları aydınlat, rengi kenarın dışına yay"""
    al = np.clip(a[..., 3], 0, 1); al8 = cv2.fastNlMeansDenoising((np.pad(al, ((0, 0), (24, 24)), 'wrap') * 255).astype(np.uint8), None, 14, 5, 15).astype(np.float32)[:, 24:-24] / 255; al = cv2.GaussianBlur(np.pad(al8, ((0, 0), (8, 8)), 'wrap'), (0, 0), .7)[:, 8:-8]; c = a[..., :3] / np.maximum(a[..., 3:], .02); w = np.clip(a[..., 3], 0, 1) ** 2 + 1e-5
    for s in (1.2, 4, 14):      # örtücülüğe göre ağırlıklı yayma: kenarda koyu saçak kalmasın
        g = cv2.GaussianBlur(w, (0, 0), s); k = cv2.GaussianBlur(c * w[..., None], (0, 0), s) / np.maximum(g, 1e-6)[..., None]; q = np.clip(w / .25, 0, 1)[..., None]; c = c * q + k * (1 - q); w = np.maximum(w, g * .5)
    L = c @ np.array([.3, .5, .2]); y = np.interp(L, [0, .2, .45, .75, 1.05, 1.6], [.4, .5, .68, .92, 1.12, 1.25]); c = c / np.maximum(L, 1e-3)[..., None]; c = (c * .6 + np.array([.97, 1., 1.05]) * .4) * y[..., None]; return c, al


if __name__ == '__main__':
    kaba = 'kaba' in sys.argv; parca = 'parca' in sys.argv; tohum = next((float(a) for a in sys.argv[1:] if a not in ('kaba', 'parca', 'isle')), 1.); y = os.path.join(GECICI, f'gok{"_k" if kaba else "_p" if parca else ""}.npy')
    if 'isle' not in sys.argv:
        temizle(); kur(kaba, tohum); isiklar(); np.save(y, cekim(kaba, parca))
    a = np.load(y); print('örtü', a[..., 3].mean()); c, al = isle(a); H, W = al.shape; s = np.sin(np.radians((np.arange(H) + .5) / H * UST))[:, None, None]; g = np.array([.47, .645, .85]) * (1 - s ** .5) + np.array([.085, .235, .60]) * s ** .5; on = np.clip((g * (1 - al[..., None]) + c * al[..., None]) / 1.25, 0, 1); cv2.imwrite(os.path.join(GECICI, 'gok_on.png'), (srgb(on)[::-1, :, ::-1] * 255).astype(np.uint8))
    if not kaba and not parca:
        yaz('gok.webp', np.dstack([srgb(np.clip(c / 1.3, 0, 1)), al]), 84, cevir=False)
