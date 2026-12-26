"""Zemin dokuları: asfalt, kaldırım plakası, dökme beton kaldırım, bordür taşı, çim, kuru toprak, kazılmış toprak, beton. Hepsi gerçek geometriden, döşenebilir.
  python zemin.py asfalt|kaldirim|dokme|bordur|cim|toprak|kazi|beton [kaba]
"""
import sys
from ortak import *


def tas_kalibi(r, say, malzeme, duzluk=.45, alt=2):
    """üstü aşınmış, köşeli çakıl"""
    L = []
    for i in range(say):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=alt, radius=.5); o = bpy.context.object; o.name = f'tas{i}'; m = o.data; n = len(m.vertices); P = np.zeros(3 * n, np.float32); m.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
        for _ in range(9):      # rastgele düzlemlerle yontulur: köşeli kırma taş
            d = r.normal(size=3); d /= np.linalg.norm(d); k = .30 + r.random() * .13; u = P @ d; P -= np.maximum(0, u - k)[:, None] * d
        P *= np.array([1, .72 + r.random() * .28, .62 + r.random() * .3]); u = .5 * duzluk; P[:, 2] = np.where(P[:, 2] > u * .62, u * .62 + (P[:, 2] - u * .62) * .12, P[:, 2]); m.vertices.foreach_set('co', P.ravel()); m.update(); m.shade_smooth(); m.materials.append(malzeme.m); L.append(o)
    return L


def asfalt(kaba):
    """2,2 m kare: iri ve ince kırma taş, aralarında ziftli harç; yer yer sökülmüş taş yuvaları"""
    s = temizle(); r = np.random.default_rng(5); T = (2.2, 2.2); N = 512 if kaba else 2048
    g1 = gurultu(r, 512, 5, 5); g2 = gurultu(r, 1024, 90, 3)
    t = M('tas'); b = t.yay(); o = t.d('ObjectInfo'); R = t.rampa((0, '#4f4e4c'), (.16, '#6b6a67'), (.42, '#828079'), (.62, '#8b8983'), (.8, '#97948c'), (.92, '#a8a397'), (1, '#c4bfb2')); t.bag(o, 'Random', R, 0); nz = t.d('TexNoise', Scale=420., Detail=3.); k = t.d('TexCoord'); t.bag(k, 'Object', nz, 'Vector'); c = t.karis('MULTIPLY', .5); q = t.rampa((.3, .72), (.7, 1.)); t.bag(nz, 0, q, 0); t.bag(R, 0, c, 6); t.bag(q, 0, c, 7); t.bag(c, 2, b, 0)
    h = M('harc'); b = h.yay(); nz = h.d('TexNoise', Scale=900., Detail=2.); k = h.d('TexCoord'); h.bag(k, 'Object', nz, 'Vector'); R = h.rampa((.25, '#4b4a48'), (.55, '#5f5e5b'), (.8, '#747169')); h.bag(nz, 0, R, 0); h.bag(R, 0, b, 0)
    pay = .03; n = 700 if kaba else 1700; izgara('harc', T[0] + 2 * pay, T[1] + 2 * pay, n, n, lambda X, Y: (ornekle(g2, T, X, Y) - .5) * .0022 + (ornekle(g1, T, X, Y) - .5) * .003 - .0008, h, -pay, -pay)
    K = tas_kalibi(r, 18, t); P = poisson(r, T, .0068, say=700000); n = len(P); b = np.where(r.random(n) < .34, .0125 + r.random(n) * .0055, .0068 + r.random(n) * .005); z = (ornekle(g1, T, P[:, 0], P[:, 1]) - .5) * .003 + r.normal(size=n) * .0006 - b * .10; dus = r.random(n) < .05; P, b, z = P[~dus], b[~dus], z[~dus]; print('taş', len(P))
    P3, B, D, E = sar(np.column_stack([P, z]), T, pay, b, r.random(len(P)) * 6.283, r.normal(size=(len(P), 2)) * .07); serp(K, P3, B, D, E)
    kamera(0, 0, *T); return T, N


def alanlar(T, pay, n):
    """dokunun biraz dışına taşan ızgaranın noktaları"""
    x = np.linspace(-pay, T[0] + pay, n + 1); ny = int(round(n * (T[1] + 2 * pay) / (T[0] + 2 * pay))); y = np.linspace(-pay, T[1] + pay, ny + 1); return *np.meshgrid(x, y), ny


def yuzey(ad, T, pay, n, ny, Z, C, tane=.06, olcek=500., benek=0.):
    o = izgara(ad, T[0] + 2 * pay, T[1] + 2 * pay, n, ny, lambda X, Y: Z, boyali(ad, tane, olcek, 0., benek), -pay, -pay); boya(o, C); return o


def gozenek(g, X, Y, K, es=.66):
    """beton yüzünde iğne delikleri: gürültünün yalnız tepeleri"""
    return yum((ornekle(g, K, X, Y) - es) / .06)


def catlak(r, X, Y, T, p0, aci, boy, adim=.012, oynak=.55, w=.0011):
    """kıvrılarak giden ince çatlağa uzaklık: 1 çatlağın içi, 0 dışı (döşenebilir)"""
    D = np.full(X.shape, 9.); p = np.array(p0, float); a = aci
    for _ in range(int(boy / adim)):
        q = p + adim * np.array([math.cos(a), math.sin(a)]); a += (r.random() - .5) * oynak; m = (p + q) / 2; dx = (X - m[0] + T[0] / 2) % T[0] - T[0] / 2; dy = (Y - m[1] + T[1] / 2) % T[1] - T[1] / 2; k = (np.abs(dx) < .02) & (np.abs(dy) < .02)
        if k.any():
            u = (q - p) / adim; t = np.clip(dx[k] * u[0] + dy[k] * u[1], -adim / 2, adim / 2); D[k] = np.minimum(D[k], np.hypot(dx[k] - t * u[0], dy[k] - t * u[1]))
        p = q
    return np.clip(1.6 - D / w, 0, 1)


def yum(t):
    t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)


def kaldirim(kaba):
    """2,4 m kare: 40 cm beton plakalar, şaşırtmalı; pahlı kenar, kum derz, yosun, kırık köşe, çatlak, sakız lekesi"""
    temizle(); r = np.random.default_rng(8); T = (2.4, 2.4); pay = .02; N = 600 if kaba else 2048; n = 640 if kaba else 1900; X, Y, ny = alanlar(T, pay, n); k = .4; j = .0022; G = [gurultu(r, 1024, h, o, s) for h, o, s in ((3, 5, .55), (18, 4, .5), (150, 3, .6), (6, 5, .5))]; g = [ornekle(q, T, X, Y) for q in G]
    s = np.floor(Y / k).astype(int); u = X / k + (s % 2) * .5; c = np.floor(u).astype(int); a = (u - c) * k; b = Y - s * k; no = (s % 6) * 6 + c % 6; d = np.minimum(np.minimum(a, k - a), np.minimum(b, k - b)); R = r.random((36, 8)); t = np.clip((d - j) / .006, 0, 1); Z = R[no, 0] * .0035 + (R[no, 1] - .5) * .009 * (a / k - .5) + (R[no, 2] - .5) * .009 * (b / k - .5) - .006 * (1 - np.sqrt(1 - (1 - t) ** 2))
    ka = np.hypot(np.minimum(a, k - a), np.minimum(b, k - b)); kr = np.where(R[no, 3] > .72, (R[no, 3] - .72) * .13, 0) * ((a > k / 2) == (R[no, 4] > .5)) * ((b > k / 2) == (R[no, 5] > .5)); kir = np.clip((kr + (g[2] - .5) * .022 - ka) / .004, 0, 1); Z = Z - kir * .006 + (g[2] - .5) * .0011
    ca = np.zeros(X.shape)
    for p0, ac, l in (((.35, .1), 1.2, .62), ((1.5, 1.35), .25, .5), ((2.05, 2.1), -.9, .45), ((.9, 1.75), 2.2, .3)):
        ca = np.maximum(ca, catlak(r, X, Y, T, p0, ac, l))
    Z -= ca * .003; der = d < j; Z = np.where(der, -.0065 + (g[2] - .5) * .004 + (g[1] - .5) * .003, Z)
    tas = np.array(lin('#b3aea3')); ton = (.86 + R[no, 6] * .24)[..., None] * (1 + (R[no, 7] - .5)[..., None] * np.array([.05, 0, -.07])); C = tas * ton * (1 + (g[0] - .5) * .5 + (g[1] - .5) * .28)[..., None]
    C *= (1 - .3 * np.exp(-np.maximum(d - j, 0) / .012) * (.5 + g[3]))[..., None]; yos = yum((g[3] - .53) * 9)[..., None]; dr = np.array(lin('#6b6253')) * (1 - yos) + np.array(lin('#4c5a34')) * yos; C = np.where(der[..., None], dr * (.8 + g[2][..., None] * .5), C); ya = (yum((g[3] - .55) * 9) * np.exp(-np.maximum(d - j, 0) / .006))[..., None]; C = C * (1 - .7 * ya) + np.array(lin('#5a6640')) * .7 * ya
    C *= (1 - .55 * ca)[..., None]; C = C * (1 - kir[..., None] * .22)
    for _ in range(34):      # sakız ve yağ lekeleri
        x, y = r.random(2) * T; q = .006 + r.random() ** 3 * .02; e = np.hypot((X - x + T[0] / 2) % T[0] - T[0] / 2, ((Y - y + T[1] / 2) % T[1] - T[1] / 2) * (1 + r.random() * .4)); C *= (1 - (.28 + r.random() * .3) * yum((q - e + (g[2] - .5) * .006) / .004))[..., None]
    go = gozenek(gurultu(r, 1024, 420, 2, .4), X, Y, T, .74) * (1 - der); Z -= go * .0012; C *= (1 - .3 * go)[..., None]; yuzey('plaka', T, pay, n, ny, Z, C, .13, 420., 1.); kamera(0, 0, *T); return T, N


def dokme(kaba):
    """3 m kare: yerinde dökme beton kaldırım; mala izi, dökülen yüzde görünen çakıl, kılcal çatlak, su ve yağ lekesi. Derzler oyunda bordüre dik çizilir"""
    temizle(); r = np.random.default_rng(44); T = (3., 3.); pay = .02; N = 640 if kaba else 2048; n = 640 if kaba else 1900; X, Y, ny = alanlar(T, pay, n); g = [ornekle(gurultu(r, 1024, h, o, s), T, X, Y) for h, o, s in ((3, 5, .55), (16, 5, .55), (170, 3, .6), (6, 6, .5), (46, 4, .55))]; mala = ornekle(gurultu(r, 1024, 5, 3, .5), T, X, Y)
    Z = (g[0] - .5) * .006 + (g[1] - .5) * .0022 + (g[2] - .5) * .0013 + np.sin((mala * 9 + X * .8) * 6.283) * .00035
    so = yum((g[3] * .62 + g[4] * .38 - .565) * 16); Z -= so * (.0022 + g[2] * .0016)      # yüzü dökülmüş yerler
    ca = np.zeros(X.shape)
    for p0, ac, l, w in (((.2, .5), .5, 1.7, .0011), ((1.4, 2.7), -1.1, 1.2, .0010), ((2.3, .3), 1.9, .9, .0012), ((2.6, 1.9), 2.9, .7, .0009)):
        ca = np.maximum(ca, catlak(r, X, Y, T, p0, ac, l, w=w))
    Z -= ca * .0026
    C = np.array(lin('#bab3a6')) * (1 + (g[0] - .5) * .34 + (g[1] - .5) * .3 + (g[4] - .5) * .2)[..., None] * (1 + (g[3] - .5)[..., None] * np.array([.10, .02, -.12]))
    le = yum((ornekle(gurultu(r, 1024, 4, 6, .52), T, X, Y) - .53) * 5) * (.4 + g[1]); C *= (1 - .15 * le)[..., None] * np.array([1., .985, .955]) ** le[..., None]; C = C * (1 - .30 * so[..., None]) + .30 * so[..., None] * np.array(lin('#8f887b')); C *= (1 - .5 * ca)[..., None]
    for _ in range(30):      # sakız, yağ, pas
        x, y = r.random(2) * T; q = .006 + r.random() ** 3 * .03; e = np.hypot((X - x + T[0] / 2) % T[0] - T[0] / 2, ((Y - y + T[1] / 2) % T[1] - T[1] / 2) * (1 + r.random() * .5)); k = yum((q - e + (g[2] - .5) * .008) / .006)[..., None] * (.16 + r.random() * .3); C = C * (1 - k) + k * np.array(lin(('#4a4640', '#4a4640', '#7d5a3c')[r.integers(3)]))
    go = gozenek(gurultu(r, 1024, 420, 2, .4), X, Y, T, .72) * (1 - so); Z -= go * .0011; C *= (1 - .26 * go)[..., None]; yuzey('dokme', T, pay, n, ny, Z, C, .12, 420., 1.)
    t = M('cakil'); b = t.yay(); o = t.d('ObjectInfo'); R = t.rampa((0, '#6f6b64'), (.3, '#8f897d'), (.6, '#a79f90'), (.85, '#b9b0a0'), (1, '#d3cbbb')); t.bag(o, 'Random', R, 0); t.bag(R, 0, b, 0); K = tas_kalibi(r, 12, t, .8)      # dökülen yüzde ortaya çıkan çakıl
    P = poisson(r, T, .0085 if not kaba else .014, say=300000); s_ = ornekle(gurultu(np.random.default_rng(45), 1024, 46, 4, .55), T, P[:, 0], P[:, 1]); ix = np.clip(((P[:, 0] + pay) / (T[0] + 2 * pay) * n).astype(int), 0, n); iy = np.clip(((P[:, 1] + pay) / (T[1] + 2 * pay) * ny).astype(int), 0, ny); v = so[iy, ix]; sec = (v > .35) & (r.random(len(P)) < .8); P = P[sec]; m = len(P); print('çakıl', m); b = .004 + r.random(m) ** 2 * .008; Q, B, D, E = sar(np.column_stack([P, Z[iy, ix][sec] - b * .16]), T, pay, b, r.random(m) * 6.283, r.normal(size=(m, 2)) * .12); serp(K, Q, B, D, E)
    kamera(0, 0, *T); return T, N


def bordur(kaba):
    """2 m boyunda iki bordür taşı, açılmış hâliyle: alt yarı yola bakan yüz, üst yarı taşın üstü"""
    temizle(); r = np.random.default_rng(12); T = (2., .34); pay = .01; N = 700 if kaba else 2048; n = 700 if kaba else 2400; X, Y, ny = alanlar(T, pay, n); K = (2., 2.); g = [ornekle(gurultu(r, 1024, h, o, s), K, X, Y) for h, o, s in ((3, 5, .55), (22, 4, .5), (170, 3, .6), (7, 5, .5), (60, 2, .5))]; a = X % 1.; d = np.minimum(a, 1 - a); no = (np.floor(X).astype(int) % 2); on = Y < .17; kn = np.abs(Y - .17); t = np.clip((d - .004) / .008, 0, 1)
    Z = -.008 * (1 - np.sqrt(1 - (1 - t) ** 2)) + (g[2] - .5) * .0016 + (g[1] - .5) * .0016 + np.array([0, .003])[no]; ki = np.clip(((g[4] - .69) * .12 - kn * .7 + .002) / .006, 0, 1); Z -= ki * .009; der = d < .004; Z = np.where(der, -.011, Z)
    C = np.array(lin('#c8c3b8')) * (1 + (g[0] - .5) * .55 + (g[1] - .5) * .3)[..., None] * np.array([.95, 1.05])[no][..., None]; C *= np.where(on, .62 + .38 * yum((Y - .015 + (g[3] - .5) * .05) / .06), 1.)[..., None]; C *= (1 - .42 * yum((g[1] - .56) * 7) * on * yum((Y - .03) / .02) * yum((.15 - Y) / .03) * yum((g[3] - .4) * 5))[..., None]      # dipte çamur, yüzde lastik sürtmesi
    C *= (1 + .16 * np.exp(-kn / .008))[..., None]; C *= (1 - .3 * np.exp(-np.maximum(d - .004, 0) / .014))[..., None]; C = np.where(der[..., None], np.array(lin('#57504a')), C); C = C * (1 - .12 * ki[..., None]); go = gozenek(gurultu(r, 1024, 360, 2, .4), X, Y, K, .74) * (1 - der); Z -= go * .0012; C *= (1 - .3 * go)[..., None]; yuzey('tas', T, pay, n, ny, Z, C, .13, 380., 1.); kamera(0, 0, *T); return T, N


def beton(kaba):
    """4 × 2 m yerinde dökme duvar: kalıp izleri, tij delikleri, hava boşlukları, yağmur ve kireç akıntısı"""
    temizle(); r = np.random.default_rng(31); T = (4., 2.); pay = .01; N = 700 if kaba else 2048; n = 700 if kaba else 2000; X, Y, ny = alanlar(T, pay, n); K = (4., 4.); g = [ornekle(gurultu(r, 1024, h, o, s), K, X, Y) for h, o, s in ((3, 6, .55), (24, 4, .5), (260, 2, .6), (8, 5, .5))]; dus = ornekle(gurultu(r, 1024, 70, 4, .6), (4., 60.), X, Y); ince = ornekle(gurultu(r, 1024, 190, 3, .6), (4., 40.), X, Y); u = X / 1.; pn = np.floor(u).astype(int) % 4; a = X % 1.; d = np.minimum(a, 1 - a); R = r.random((4, 4))
    Z = R[pn, 0] * .005 + (g[2] - .5) * .0012 + (g[1] - .5) * .003 + .0035 * np.exp(-(d / .0035) ** 2); dy = np.abs(Y - 1.02); Z += .003 * np.exp(-(dy / .003) ** 2)
    tj = np.zeros(X.shape); pas = np.zeros(X.shape)
    for i in range(4):
        for y in (.42, 1.5):
            for x in (.22, .78):
                e = np.hypot(X - i - x, Y - y); Z -= .012 * yum((.017 - e) / .004); tj = np.maximum(tj, yum((.019 - e) / .004)); pas = np.maximum(pas, np.exp(-((X - i - x) / .02) ** 2) * (Y < y) * np.exp(-(y - Y) / (.1 + .35 * R[i, 1])) * (.3 + .7 * r.random()))
    for _ in range(900):      # hava boşlukları
        x, y = r.random() * T[0], r.random() * T[1]; q = .0025 + r.random() ** 4 * .008; i0, i1 = np.searchsorted(X[0], (x - q * 2, x + q * 2)); j0, j1 = np.searchsorted(Y[:, 0], (y - q * 2, y + q * 2)); e = np.hypot(X[j0:j1, i0:i1] - x, Y[j0:j1, i0:i1] - y); Z[j0:j1, i0:i1] -= q * .7 * np.clip(1 - (e / q) ** 2, 0, 1)
    ca = np.maximum(catlak(r, X, Y, T, (1.35, 1.95), -1.6, 1.1, w=.0012), catlak(r, X, Y, T, (3.3, .1), 1.45, .8, w=.0010)); Z -= ca * .003
    C = np.array(lin('#bfbab0')) * (R[pn, 2] * .1 + .95)[..., None] * (1 + (g[0] - .5) * .55 + (g[1] - .5) * .2)[..., None]; ak = yum((dus - .5) * 5) * (.25 + .75 * yum((Y - .5) / 1.4)) * (.4 + ince * .9); C *= (1 - .46 * ak)[..., None] * np.array([1., 1., 1.]); ki = yum((ornekle(gurultu(r, 1024, 40, 4, .6), (4., 50.), X, Y) - .62) * 7) * yum((1.75 - Y) / .6); C = C * (1 - .3 * ki[..., None]) + .3 * ki[..., None] * np.array(lin('#e4e1da'))
    C *= (1 - .33 * yum((.26 - Y + (g[3] - .5) * .3) / .3))[..., None] * np.array([1., .97, .92]) ** yum((.3 - Y) / .3)[..., None]; C *= (1 - .3 * np.exp(-(d / .006) ** 2))[..., None]; C *= (1 - .5 * tj)[..., None]; C = C * (1 - .38 * pas[..., None]) + .38 * pas[..., None] * np.array(lin('#7a5a40')); C *= (1 - .5 * ca)[..., None]
    yuzey('duvar', T, pay, n, ny, Z, C, .1, 240., .5); kamera(0, 0, *T); return T, N


def ot_obegi(r, ad, say, boy, en, yat, renk, malzeme, yay=.02, kuru=0.):
    """tek öbek: her biri üç parçalı kıvrık sap. yat: yatıklık (0 dik, 1 yerde), renk: [dip, uç] çiftleri"""
    V, F, C = [], [], []
    for _ in range(say):
        f = r.random() * 6.283; q = math.sqrt(r.random()) * yay; x, y = math.cos(f) * q, math.sin(f) * q; h = boy * (.55 + r.random() * .6); w = en * (.7 + r.random() * .6); g = f + (r.random() - .5) * 2.4; e = yat * (.5 + r.random() * .7); a, b = renk[r.integers(len(renk))]; a, b = np.array(lin(a)), np.array(lin(b)); to = .8 + r.random() * .4; c, z = math.cos(g), math.sin(g); i = len(V)
        for k in range(4):
            t = k / 3; u = h * t * math.sin(min(1.5, e * (.5 + t))); v = h * t * math.cos(min(1.5, e * (.5 + t))); m = w * (1 - t ** 1.6) / 2 + .0002; V += [(x + c * u - z * m, y + z * u + c * m, v), (x + c * u + z * m, y + z * u - c * m, v)]; C += [(a + (b - a) * t) * to * (.45 + .55 * t)] * 2
        F += [(i, i + 1, i + 3, i + 2), (i + 2, i + 3, i + 5, i + 4), (i + 4, i + 5, i + 7, i + 6)]
    o = orgu(ad, V, F, malzeme, True); boya(o, C); return o


def cim(kaba):
    """2,4 m kare: 400 bin kadar ot sapı; biçilmiş çim, arada yonca ve kuru sap"""
    temizle(); r = np.random.default_rng(3); T = (2.4, 2.4); pay = .08; N = 640 if kaba else 2048; g1, g2 = gurultu(r, 512, 4, 5, .55), gurultu(r, 512, 11, 4); n = 500; X, Y, ny = alanlar(T, pay, n); g = ornekle(g1, T, X, Y); yuzey('toprak', T, pay, n, ny, (g - .5) * .02, np.array(lin('#4a3c2b')) * (.7 + g * .6)[..., None], .2, 200.)
    ot = boyali('ot', oynak=.22); Y1 = [('#2c3a16', '#5f7a34'), ('#304018', '#6d8a3c'), ('#2a3a18', '#567030'), ('#3a4218', '#7f8f45')]; K1 = [('#5b5230', '#a39560'), ('#4d4a28', '#8f8a50')]
    A = [ot_obegi(r, f'c{i}', 46, .052, .0032, .75, Y1, ot, .022) for i in range(9)] + [ot_obegi(r, f'k{i}', 40, .055, .003, .95, Y1[:2] + K1 * 2, ot, .022) for i in range(4)]
    P = poisson(r, T, .0205 if not kaba else .026); m = len(P); kuru = ornekle(g2, T, P[:, 0], P[:, 1]) + (r.random(m) - .5) * .25; sec = kuru < .56; h = (ornekle(g1, T, P[:, 0], P[:, 1]) - .5) * .02; print('öbek', m)
    for grup, s in ((A[:9], sec), (A[9:], ~sec)):
        p = P[s]; Q, B, D = sar(np.column_stack([p, h[s]]), T, pay, .75 + r.random(len(p)) * .5, r.random(len(p)) * 6.283); serp(grup, Q, B, D)
    kamera(0, 0, *T); return T, N


def toprak(kaba):
    """4 m kare: kuru toprak, çakıl, yatık kuru ot, seyrek yeşil yabani ot"""
    temizle(); r = np.random.default_rng(14); T = (4., 4.); pay = .12; N = 640 if kaba else 2048; G = [gurultu(r, 1024, h, o, s) for h, o, s in ((3, 6, .55), (26, 5, .55), (5, 5, .5), (9, 4, .5))]; n = 700 if kaba else 1700; X, Y, ny = alanlar(T, pay, n); g = [ornekle(q, T, X, Y) for q in G]; Z = (g[0] - .5) * .05 + (g[1] - .5) * .03; ta = np.array(lin('#8a7559')); tb = np.array(lin('#655240')); w = yum((g[2] - .3) * 2.5)[..., None]
    yuzey('toprak', T, pay, n, ny, Z, (ta * w + tb * (1 - w)) * (.72 + g[1] * .56)[..., None], .14, 260.); yer = lambda p: (ornekle(G[0], T, p[:, 0], p[:, 1]) - .5) * .05 + (ornekle(G[1], T, p[:, 0], p[:, 1]) - .5) * .03
    ct = M('cakil'); b = ct.yay(); o = ct.d('ObjectInfo'); R = ct.rampa((0, '#6d6250'), (.5, '#94886f'), (.85, '#ada390'), (1, '#c9c0ac')); ct.bag(o, 'Random', R, 0); ct.bag(R, 0, b, 0); K = tas_kalibi(r, 10, ct, .9); m = 1500 if kaba else 5200; p = r.random((m, 2)) * T; s = .006 + r.random(m) ** 5 * .035; Q, B, D, E = sar(np.column_stack([p, yer(p) + s * .1]), T, pay, s, r.random(m) * 6.283, r.normal(size=(m, 2)) * .25); serp(K, Q, B, D, E)
    ot = boyali('ot', oynak=.25); KU = [('#6b5a34', '#b7a067'), ('#5f5130', '#a58f5a'), ('#74653f', '#c9b57e'), ('#57502c', '#8f8a50')]; YE = [('#33401c', '#6f8440'), ('#3b451d', '#82904a'), ('#2f3c1c', '#5d7338')]
    A = [ot_obegi(r, f'k{i}', 34, .11, .0035, 1.15, KU, ot, .035) for i in range(8)] + [ot_obegi(r, f'y{i}', 30, .085, .0055, 1.0, YE + KU[:1], ot, .03) for i in range(6)] + [ot_obegi(r, f's{i}', 5, .13, .0028, 1.5, KU, ot, .05) for i in range(5)]
    P = poisson(r, T, .05 if kaba else .033); m = len(P); f = ornekle(G[2], T, P[:, 0], P[:, 1]) + (r.random(m) - .5) * .22; ye = ornekle(G[3], T, P[:, 0], P[:, 1]) + (r.random(m) - .5) * .2; z = yer(P); print('öbek', m)
    for grup, s, e in ((A[:8], (f < .52) & (ye < .60), 1.), (A[8:14], ye > .60, 1.), (A[14:], (f > .47) & (r.random(m) < .5), 1.)):
        p = P[s]; Q, B, D = sar(np.column_stack([p, z[s]]), T, pay, (.6 + r.random(len(p)) * .65) * e, r.random(len(p)) * 6.283); serp(grup, Q, B, D)
    kamera(0, 0, *T); return T, N


def kazi(kaba):
    """3 m kare: kepçeyle kazılmış toprak; kesekler, taşlar, ezilmiş tekerlek izi"""
    temizle(); r = np.random.default_rng(27); T = (3., 3.); pay = .12; N = 640 if kaba else 2048; G = [gurultu(r, 1024, h, o, s) for h, o, s in ((3, 7, .56), (17, 6, .6), (5, 5, .5))]; n = 700 if kaba else 1900; X, Y, ny = alanlar(T, pay, n); yuk = lambda x, y: (ornekle(G[0], T, x, y) - .5) * .16 + np.abs(ornekle(G[1], T, x, y) - .5) * .07 - .035 * np.exp(-((x - 1.1 + .06 * np.sin(y * 2.094)) / .13) ** 2) * (1 - .25 * np.abs(np.sin(y * 41.888 / 1. + x * 9)))
    Z = yuk(X, Y); g = ornekle(G[2], T, X, Y); w = yum((g - .3) * 2.5)[..., None]; C = (np.array(lin('#8b6a48')) * w + np.array(lin('#6d5138')) * (1 - w)) * (.7 + ornekle(G[1], T, X, Y) * .6)[..., None]; yuzey('toprak', T, pay, n, ny, Z, C, .16, 180.)
    ke = M('kesek'); b = ke.yay(); o = ke.d('ObjectInfo'); R = ke.rampa((0, '#5e452f'), (.5, '#7c5d40'), (1, '#977453')); ke.bag(o, 'Random', R, 0); ke.bag(R, 0, b, 0); ta = M('tas'); b = ta.yay(); o = ta.d('ObjectInfo'); R = ta.rampa((0, '#786f61'), (.6, '#a39a88'), (1, '#c9c1ae')); ta.bag(o, 'Random', R, 0); ta.bag(R, 0, b, 0)
    for K, m, e, us in ((tas_kalibi(r, 12, ke, 1.6, 3), 2600 if kaba else 9000, .055, 4), (tas_kalibi(r, 10, ta, 1.3), 500 if kaba else 1700, .06, 6)):
        p = r.random((m, 2)) * T; s = .007 + r.random(m) ** us * e; Q, B, D, E = sar(np.column_stack([p, yuk(p[:, 0], p[:, 1]) + s * .12]), T, pay, s, r.random(m) * 6.283, r.normal(size=(m, 2)) * .5); serp(K, Q, B, D, E)
    kamera(0, 0, *T); return T, N


def bitir(ad, T, N, son, guc=1., ton=None, kaba=False, ornek=14, kalite=(80, 84), oran=1.):
    w, h = (N, int(round(N * T[1] / T[0]))); renk = cek(ad + '_r', w, h, 'renk', 12 if kaba else ornek)[..., :3]; nor = normal_duzelt(cek(ad + '_n', w, h, 'normal', 6 if kaba else 8), guc=guc)
    boy = (son, int(round(son * h / w))); renk, nor = kucult(renk, boy), kucult(nor, boy); m = renk.reshape(-1, 3).mean(0); print(ad, 'ortalama', np.round(srgb(m) * 255, 1), 'yayılım', np.round(srgb(renk).std() * 255, 1))
    if ton is not None:      # ortalama ton oyundaki eski dokununkine getirilir; sokak sokak ayarlanan renkler bozulmaz
        renk = renk * (np.array(ton) / m)
    n2 = nor * 2 - 1; n2 /= np.linalg.norm(n2, axis=-1, keepdims=True); nor = n2 * .5 + .5; onizle(ad + '_on.png', srgb(renk), 2); onizle(ad + '_onn.png', nor, 1)
    if not kaba:
        yaz(ad + '.webp', srgb(renk), kalite[0]); yaz(ad + '_n.webp', nor, kalite[1])


if __name__ == '__main__':
    ad = sys.argv[1]; kaba = 'kaba' in sys.argv
    AYAR = dict(asfalt=(asfalt, 1024, (.1191, .1183, .1144)), kaldirim=(kaldirim, 1024, (.369, .3489, .3182)), dokme=(dokme, 1024, (.41, .388, .352)), bordur=(bordur, 1024, (.4717, .4552, .4292)), beton=(beton, 1024, (.4717, .4552, .4292)), cim=(cim, 1024, None), toprak=(toprak, 1024, None), kazi=(kazi, 1024, None))      # son: eski dokunun ortalama tonu; çim ve toprak kendi renginde kalır
    f, son, ton = AYAR[ad]; T, N = f(kaba); bitir(ad, T, N, son // 2 if kaba else son, 1., ton, kaba)
