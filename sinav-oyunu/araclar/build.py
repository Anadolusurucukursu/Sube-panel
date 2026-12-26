from net import *
import json, base64, random, sys, time, shapely, rasterio, mapbox_earcut as ec
from shapely.geometry import Polygon, MultiPolygon, box, MultiLineString
from shapely.ops import unary_union
from shapely.strtree import STRtree
from shapely.prepared import prep
from scipy.ndimage import minimum_filter,maximum_filter,gaussian_filter,map_coordinates
random.seed(7); rng=np.random.default_rng(7); T0=time.time()
def log(*a): print('%.1fs'%(time.time()-T0),*a,flush=True)
OUT=sys.argv[1]
R=json.load(open('map/route2.json'))
def dedupe(p):
    o=[p[0]]
    for q in p[1:]:
        if math.dist(q,o[-1])>.05:o.append(q)
    return np.array(o)
def smooth(p,cut=9):
    p=dedupe(p)
    if len(p)<3: return p
    o=[p[0]]
    for a,b,c in zip(p,p[1:],p[2:]):
        u,v=a-b,c-b; lu,lv=np.hypot(*u),np.hypot(*v); k=min(cut,.48*lu,.48*lv); s,e=b+u/lu*k,b+v/lv*k
        for t in np.linspace(0,1,7): o.append((1-t)**2*s+2*t*(1-t)*b+t*t*e)
    o.append(p[-1]); return dedupe(o)
def resamp(p,st):
    l=LineString(p); n=max(1,round(l.length/st)); return np.array([l.interpolate(i/n,normalized=True).coords[0] for i in range(n+1)])
def normals(p):
    t=np.gradient(p,axis=0); t/=np.maximum(1e-9,np.hypot(*t.T))[:,None]; return np.c_[t[:,1],-t[:,0]]   # right-hand side
route=LineString(R['pts']); near=route.buffer(170); fine=route.buffer(125)
by={s['i']:s for s in S}
# ---------- road chains
MAJ={'primary','secondary','tertiary'}
W1={'motorway':12.5,'trunk':10.4,'primary':9.4,'secondary':9.4,'tertiary':8.4}
def width(s):
    if s['name']=='Küçük Halkalı Caddesi': return 9.6
    if s['i']==2055 or s['name']=='2658. Sokak': return 9.6
    if s['cls']=='tertiary' and s['ow']==0: return 9.6
    if 'is_link' in s['flags']: return 6.4 if s['cls'] not in('motorway','trunk') else 7
    if s['cls'] in W1: return W1[s['cls']] if s['ow'] else 10.5
    return {'residential':7.2,'unclassified':7.2,'living_street':6,'service':4.6}.get(s['cls'],0)
use=[]
for s in S:
    if width(s)<=0 or s['cls']=='unknown': continue
    l=LineString(s['p'])
    if not l.intersects(near): continue
    s['W']=width(s); s['lvl']=max([q['value'] for q in (s['lv'] or [])]+[0]); use.append(s)
RB=[(8,-283),(4,378),(425,277),(-55,185),(462,720)]
for s in use:
    c=LineString(s['p']); m=c.interpolate(.5,normalized=True)
    s['rb']=s['cls'] in MAJ and c.length<90 and any(math.dist((m.x,m.y),q)<(48 if k in(0,1,2) else 46 if k==4 else 0) for k,q in enumerate(RB)) and s['name'] is None
    if s['rb']: s['W']=9.0
# shift dual carriageways apart so that a real median fits
one=[s for s in use if s['ow'] and s['cls'] in MAJ and not s['rb'] and s['name']]
lines=[LineString(s['p']) for s in one]; tree=STRtree(lines)
for s,l in zip(one,lines):
    p=resamp(np.array(s['p']),6); 
    if s['ow']<0: pass
    n=normals(p)*(1 if s['ow']>0 else -1); sh=np.zeros(len(p))
    for k,(q,nn) in enumerate(zip(p,n)):
        ray=LineString([q,q-nn*16]); best=99
        for j in tree.query(ray):
            if one[j] is s or one[j]['name']!=s['name']: continue
            x=lines[j].intersection(ray)
            if not x.is_empty: best=min(best,Point(q).distance(x))
        if best<16: sh[k]=np.clip((s['W']+1.5-best)/2,0,1.3)
    sh=gaussian_filter(sh,3,mode='nearest'); s['p2']=p+n*sh[:,None]
for s in use: s['p2']=smooth(np.array(s.get('p2',s['p'])))
log('roads',len(use))
# ---------- asphalt
el=[s for s in use if s['lvl']>=1]
def lvl_ranges(s): return [q['between'] or [0,1] for q in (s['lv'] or []) if q['value']>=1]
polys=[];ground_use=[]
for s in use:
    l=LineString(s['p2']); parts=[l]
    if s in el:
        g=l
        for a,b in lvl_ranges(s): g=g.difference(shapely.ops.substring(l,max(0,a*l.length-60),min(l.length,b*l.length+60)).buffer(.05))
        parts=[x for x in getattr(g,'geoms',[g]) if x.length>2]
    if parts: s['gp']=unary_union([x.buffer(s['W']/2,quad_segs=6) for x in parts]); polys.append(s['gp']); ground_use.append(s)
nodes={}
for s in ground_use:
    l=LineString(s['p'])
    for c in s['conn']: nodes.setdefault(c['connector_id'],[]).append((s,l.interpolate(c['at'],normalized=True)))
fill=[]
for k,v in nodes.items():
    if len(v)<2: continue
    pt=v[0][1]
    if not pt.within(near): continue
    big=max(s['W'] for s,_ in v); r=7 if sum(s['cls'] in MAJ for s,_ in v)>=2 else 5
    if min(s['W'] for s,_ in v)<5: r=3
    d=pt.buffer(26); u=unary_union([s['gp'].intersection(d) for s,_ in v])
    fill.append(u.buffer(r).buffer(-r).intersection(pt.buffer(21)))
# perpendicular parking apron on Oguzhan Sk (right side) - from the video
def at(s): q=route.interpolate(s); e=route.interpolate(s+.5); t=np.array([e.x-q.x,e.y-q.y])/.5; return np.array([q.x,q.y]),t,np.array([t[1],-t[0]])
rp=smooth(np.array(R['pts'])); route=LineString(rp); RL=route.length
APR=(652,744); LE=dict(om=7.0,ok=12.3,cep=3.5,yer=[660+12*k for k in range(5)])      # ilk L park düzeni: rastgele yerleşen araç, ağaç ve yayaların dizilişi değişmesin diye onlar buna göre dağıtılır
def strip(s0,s1,o0,o1,st=3):
    ss=np.linspace(s0,s1,max(2,int((s1-s0)/st)+1)); A=[];B=[]
    for s in ss: q,t,n=at(s); A.append(q+n*o0); B.append(q+n*o1)
    return Polygon(A+B[::-1])
apron0=strip(662,742,3,10.6).buffer(0); apron=strip(APR[0],APR[1],3,LE['ok']+.3).buffer(0)
asphalt=unary_union(polys+fill+[apron0]).buffer(.4).buffer(-.4).simplify(.03)
log('asphalt',asphalt.area)
# remove tiny holes, keep islands
def clean(g,mn):
    out=[]
    for p in getattr(g,'geoms',[g]): out.append(Polygon(p.exterior,[h for h in p.interiors if Polygon(h).area>mn]))
    return unary_union(out)
asphalt=clean(asphalt,2.0)
# asphalt0: eski düzen. Rastgele yerleşen ağaç, araç ve insanlar ona göre dağıtılır; yeni asfalt ve köprü altında kalanlar sonda ayıklanır
asphalt0=asphalt
# Taşocağı köprüsü (2600 gidiş, 2527 dönüş) iki yönü taşıyan tek köprüdür. Yolumuza değmeden sol yanda yere iner, sonra şeritleri soldan katılır.
# l: 2600 parçası boyunca metre, o: sağa kayma. Köprü ekseni -4, eni 15; rampa 684-763 (s 2288-2360); yerdeki şeritler 750'den düğüme kadar
KL=LineString(by[2600]['p2']); KP=dict(l0=684,l1=763,o=-4.0,w=15.0,yer=750)
def kat(l,o):
    q=KL.interpolate(l); a,b=KL.interpolate(max(0,l-1.5)),KL.interpolate(min(KL.length,l+1.5)); t=np.array([b.x-a.x,b.y-a.y]); t/=np.hypot(*t); return np.array([q.x+t[1]*o,q.y-t[0]*o])
def kserit(l0,l1,o0,o1,st=4):
    L=np.linspace(l0,l1,max(2,int((l1-l0)/st)+1)); return Polygon([kat(l,o1) for l in L]+[kat(l,o0) for l in L[::-1]]).buffer(0)
katilim=kserit(KP['yer'],KL.length,-11.5,3.5)
def yamala(g,ek,r):            # yalnız ek parçanın çevresini yumuşatarak birleştir; kalan yerler aynı kalır
    d=ek.buffer(12); y=unary_union([g.intersection(d),ek]).buffer(r).buffer(-r).intersection(ek.buffer(6)).simplify(.03); return unary_union([g,y,ek])
asphalt=clean(yamala(yamala(asphalt0,apron,.4),katilim,.6),2.0)
# Haritada iki yönün ekseni yer yer 5-6 m'ye kadar yaklaşıyor, yollar üst üste biniyor. Videoda arada refüj, bariyer ya da duvar var:
# karşı yönün ekseni güzergâhtan en az UZ(s) kadar sola alınır, arası refüj olur. Taşocağı ayrımında sağdaki kol (2558) açılır, arada taralı alan kalır.
UZ=[(2500,0),(2540,10.9),(2575,12.6),(2705,12.6),(2745,14.2),(2965,14.2),(3012,13.4),(3045,0),(3640,0),(3662,10.6),(3885,10.6),(3905,0)]
AYR=[(2625,0),(2655,1.3),(2707,4.2),(2750,4.0),(2792,1.0),(2815,0)]; KARSI=(2527,2530,2557,2464,2472); yol1={}
def tablo(T,s): return float(np.interp(s,[a for a,_ in T],[b for _,b in T],left=0,right=0))
def konum(p): z=route.project(Point(p)); c,t,n=at(min(RL-1,z)); return z,float((np.array(p)-c)@n),n
for i in (*KARSI,2558):
    q=resamp(np.array(by[i]['p2']),4); r=[]
    for p in q: z,o,n=konum(p); r.append(n*(tablo(AYR,z) if i==2558 else min(0,-tablo(UZ,z)-o) if -24<o<-3 else 0))
    yol1[i]=q+gaussian_filter(np.array(r),[2.0,0],mode='nearest')
def kesit(L,s,a=-26,b=26):       # s hizasında çizginin yan konumu (güzergâha en yakın olanı)
    q,t,n=at(s); x=LineString([q+n*a,q+n*b]).intersection(L); return min((float((np.array(g.coords[0])-q)@n) for g in getattr(x,'geoms',[x]) if not x.is_empty and g.geom_type=='Point'),key=abs,default=None)
def aralik(L,a,b,w):             # çizginin güzergâhın a-b arasına düşen parçası, w yarı enli yol olarak
    q=[p for p in resamp(np.array(L),4) if a<route.project(Point(p))<b]; return LineString(q).buffer(w,cap_style=2)
karsi=unary_union([aralik(yol1[2527],2496,2712,4.7),aralik(yol1[2557],2700,3040,4.7),aralik(yol1[2464],3820,3912,4.7),aralik(yol1[2472],3646,3840,4.7)])
ko=[LineString(yol1[i]) for i in (2527,2557,2472,2464)]
def refuj(a,b,uc):               # yolumuzun sol kenarı ile karşı yolun iç kenarı arası; uc: yuvarlak uç yarıçapı
    A=[];B=[]
    for s in np.linspace(a,b,int((b-a)/3)+1):
        o=[x for x in (kesit(l,s,-26,-3) for l in ko) if x is not None]
        if not o: continue
        q,t,n=at(s); A.append(q-n*4.72); B.append(q+n*min(-5.3,max(o)+4.7))
    g=Polygon(A+B[::-1]).buffer(0); return g.buffer(-uc,quad_segs=8).buffer(uc,quad_segs=8) if uc else g
REF=unary_union([refuj(2467,2984,.36),refuj(2970,2996,0),refuj(3673,3786,.5),refuj(3801,3897,.5)])
G=lambda s,o:at(s)[0]+at(s)[2]*o
burun=[(s,kesit(LineString(yol1[2558]),s,0,26)-3.5) for s in np.arange(2672,2707.1,3)]; ayrim=Polygon([G(s,4.5) for s,_ in burun]+[G(s,max(4.55,o+.3)) for s,o in burun[::-1]]).buffer(0)
_k=[p for p in resamp(np.array(yol1[2558]),3) if 2622<route.project(Point(p))<2709 and kesit(route,1) is not None]; kol=unary_union([LineString(_k).buffer(3.5,quad_segs=8),ayrim])
asphalt=clean(yamala(yamala(asphalt,karsi,.6),kol,.4).difference(REF),2.0)
# ---- videolardaki yol enleri. Sağ bordür her yerde 4,7 m'de değildir: iki şerit ve dar banket olan yerlerde yola yaklaşır (KEN: güzergâh metresi, bordürün yeri)
from scipy.interpolate import PchipInterpolator
KEN=[[(2308,4.7),(2332,3.15),(2470,3.15),(2497,4.7)],[(2955,4.7),(2985,3.35),(3060,2.95),(3102,3.05),(3130,4.5),(3166,4.5),(3194,2.9),(3216,2.55),(3298,2.55),(3326,4.7)]]
# 2660. Sokak ışığı (s 1284): sola ve geriye dönecek olanlar ana yoldan sağa ayrılan yan şeritte bekler, kendi yeşillerinde önümüzden geçer. YAN: yan şeridin dış kenarı; 1236'ya kadar kesik çizgi, sonra boyalı ayrım ve bordürlü ada (1256-1281, 3,7-4,7 arası).
# Yeri haritadaki dönüş kolundan (2069), kullanıcının sınav videosundan ve sokak kaydından
YAN=[(1186,5.95),(1196,6.3),(1206,7.0),(1216,7.5),(1228,7.7),(1262,7.8),(1280,7.9),(1287,7.4),(1296,6.2),(1306,5.5)]; ISIK2=1284; ADAO=4.2
egri=lambda T: PchipInterpolator(*zip(*T)); _ken=[(T[0][0],T[-1][0],egri(T)) for T in KEN]; _yan=egri(YAN)
def kenar(s):
    for a,b,g in _ken:
        if a<=s<=b: return float(g(s))
    return float(_yan(s)) if YAN[0][0]<=s<=YAN[-1][0] else 4.7
def bant(s0,s1,sol,sag,st=2):    # iki yanı s'ye bağlı şerit
    ss=np.linspace(s0,s1,max(2,int((s1-s0)/st)+1)); g=lambda u,s: u(s) if callable(u) else u; return Polygon([G(s,g(sol,s)) for s in ss]+[G(s,g(sag,s)) for s in ss[::-1]]).buffer(0)
yanyol=bant(YAN[0][0],YAN[-1][0],3.0,kenar); ADA=LineString([G(s,ADAO) for s in np.arange(1256,1281.5,2)]).buffer(.5,quad_segs=8)
# yol çalışması (metro şantiyesi): 1650'de karşı yola geçilir, ters akım şeridi dubalarla ayrılır, 2194'te kendi yolumuza dönülür. ICK: karşı yolun refüj tarafındaki kenarı (haritadan ölçülü;
# şantiye boyunca refüj açıklıkları kapalıdır), şerit bu kenarın yanından gider. GEC: şeridin ortası
ICK=[(1688,-7.6),(1700,-7.75),(1735,-7.9),(1780,-7.8),(1850,-7.7),(1872,-8.1),(1892,-8.8),(1920,-9.05),(1945,-8.7),(1975,-8.2),(2000,-8.05),(2030,-7.65),(2050,-7.7),(2080,-7.5),(2092,-7.35),(2110,-7.8),(2130,-8.55),(2142,-8.35),(2158,-7.6)]; ick=lambda s: float(np.interp(s,*zip(*ICK)))
GEC=[(1650,.1),*[(s,round(o-1.9,2)) for s,o in ICK],(2196,.1)]; _gec=PchipInterpolator(*zip(*GEC),extrapolate=False)
def gecis(s): return float(_gec(s)) if GEC[0][0]<=s<=GEC[-1][0] else .1
gecit=unary_union([bant(a,b,lambda s:gecis(s)-2.3,lambda s:gecis(s)+2.3) for a,b in((1654,1687),(2159,2192))]+[bant(2168,2184,-7.9,-4.4)])
kapa=bant(1691,2155,ick,-4.7).buffer(-.6).buffer(.6)      # şantiye boyunca kesintisiz refüj
def bordur(g,s,y,a=2.4,b=9.0): # s hizasında yolun kenarı: y=1 sağ, -1 sol; açıklıkta None
    o=np.arange(a,b,.04); q,t,n=at(s); X=q[None]+n[None]*(o*y)[:,None]; ic=shapely.contains_xy(g,X[:,0],X[:,1]); k=np.argmin(ic); return None if ic.all() or not ic[0] else float(o[k]*y)
def yuzey_(yan_,gec_,ada_,cikar): return clean(yamala(yamala(asphalt.difference(unary_union([bant(a,b,kenar,5.9 if a<2500 else 6.3) for a,b,_ in _ken]+cikar)),yan_,3.4),gec_,1.2).difference(ada_),.8)
# Rastgele dağıtılan park etmiş araçlar ve duvar parçaları bu kesimin ilk düzenine göre dizilir (sıra değişirse bütün harita değişir); yeri uymayanlar sonda ayıklanır
_g0=PchipInterpolator(*zip(*[(1986,.1),(2036,-9.95),(2060,-9.85),(2078,-9.6),(2096,-9.4),(2112,-9.9),(2130,-10.85),(2146,-10.4),(2160,-9.7),(2206,.1)])); _y0=egri([(1482,4.7),(1534,10.0),(1674,10.0)])
_c0,_c1=bordur(asphalt,1192,1),bordur(asphalt,1302,1)
ilk=yuzey_(bant(1482,1674,3.0,lambda s:float(_y0(s))).buffer(-2.4).buffer(2.4),unary_union([bant(a,b,lambda s:float(_g0(s))-2.3,lambda s:float(_g0(s))+2.3) for a,b in((1990,2034),(2160,2202))]+[bant(2172,2190,-7.9,-4.4)]),
 LineString([G(s,3.55) for s in np.arange(1539,1655,2)]).buffer(.6,quad_segs=8),[bant(1192,1302,lambda s:float(np.interp(s,(1192,1302),(_c0,_c1))),13)])
asphalt=yuzey_(yanyol,gecit,ADA,[bant(1186,1306,kenar,13),kapa])
# ---- Dilmenler göbeği: haritadaki halka adanın üstüne taşıyordu. Bordürün yarıçapı açık uydu görüntüsünden ve haritadaki çim alanından 18,6 m: içte düz beton halka, sonra çim.
# Güneydeki refüjün burnu haritadaki yerine uzar; kuzeydeki yol metro şantiyesiyle kapalı olduğu için ortasındaki refüjün ucu kalkar (kullanıcının sokak görüntüleri)
R4=dict(c=(424.3,274.9),r=18.6,cim=17.2); r4=lambda r: Point(R4['c']).buffer(r,quad_segs=32)
def delik(p): return max((Polygon(h) for g in getattr(ilk,'geoms',[ilk]) for h in g.interiors if Polygon(h).buffer(1).contains(Point(p))),key=lambda q:q.area)
_gr=unary_union([delik((418,236)),Polygon([(417,234),(422.4,234),(426.4,241.8),(415.4,244.6)])]).buffer(2.5,quad_segs=8).buffer(-3.7,quad_segs=8).buffer(1.2,quad_segs=8)
ilk,asphalt=[clean(unary_union([g,r4(24),Point(432.5,311).buffer(8.5)]).difference(unary_union([r4(R4['r']),_gr])),.8) for g in(ilk,asphalt)]
# ---- Oğuzhan Sokak sınav alanları (kullanıcının sokak görüntülerinden ölçüldü): T kavşağın karşısında yan yana iki U dönüşü kutusu, solunda arka arkaya
# dört L park istasyonu, sonra yola boyuna iki kutu daha. Batı bordürü alan boyunca dümdüzdür. Kavşakta güzergâh kıvrıldığı için yerler bu doğruya
# göre verilir: Od(s,o); s 640'tan sonra güzergâh metresinin kendisidir
LP=dict(ol=1.35,ic=1.75,om=6.7,ok=11.75,cep=4.1,boy=10.8); LS=[620+15.5*k for k in range(4)]; KK=11.85      # yol tarafındaki çift çizgi, cep ağzı, cep dibi, cep eni, durma şeridi boyu; bordür
UD=dict(s=[606.8,596.9],en=9.2,on=2.35)                                                                 # U dönüşü kutuları: güney kenarı 616 ve 606.1, önü yola açık
OP=at(640)[0]; OT=at(684)[0]-at(634)[0]; OT/=np.hypot(*OT); ON=np.array([OT[1],-OT[0]])
def Od(s,o): return G(s,o) if s>=640 else OP+OT*(s-640)+ON*o
def konumD(p): p=p[:2]; z,o,_=konum(p); v=np.array(p)-OP; return (z,o) if z>=640 else (640+float(v@OT),float(v@ON))
def bantD(s0,s1,sol,sag,st=1):
    ss=np.linspace(s0,s1,max(2,int((s1-s0)/st)+1)); g=lambda u,s: u(s) if callable(u) else u; return Polygon([Od(s,g(sol,s)) for s in ss]+[Od(s,g(sag,s)) for s in ss[::-1]]).buffer(0)
yumusak=lambda s,a,b: (lambda x:x*x*(3-2*x))(min(1,max(0,(s-a)/(b-a))))
def kenarL(s): return 3.9+(KK-3.9)*yumusak(s,524,538) if s<600 else 4.75+(KK-4.75)*(1-yumusak(s,738,750))      # batı bordürü: iki uçta eski yol kenarına iner
alan=bantD(524,750,3,kenarL); asphaltE=asphalt; ilkE=ilk; asphalt,ilk=[clean(yamala(g.difference(strip(646,746,4.72,18)),alan,1.0),.8) for g in(asphaltE,ilkE)]
def sinir(s): return gecis(s)-1.75 if 1688<s<2158 else float(np.interp(s,(1658,1688,2158,2170,2193),(gecis(1688)-1.75,gecis(1688)-1.75,gecis(2158)-1.75,gecis(2158)-1.6,-8.6)))      # karşı akımı ayıran dubalı dolu çizgi
def ickenar(s): # karşı yolun refüj tarafındaki kenarı
    o=np.arange(-10.2,-4.6,.04); q,t,n=at(s); X=q[None]+n[None]*o[:,None]; ic=shapely.contains_xy(asphalt,X[:,0],X[:,1]); k=np.argmin(ic); return float(o[k]) if not ic.all() else -8.2
log('asphalt yeni',asphalt.area-asphalt0.area)
# ---------- buildings
B=[]
Z=rasterio.open('map/dem.tif'); Zr=Z.read(1)
def rc(x,y): c=~Z.transform*(LON0+x/KX,LAT0+y/KY); return c[1]-.5,c[0]-.5
r0,c0=map(int,rc(-2000,2300)); r9,c9=map(int,rc(2100,-2000)); sz=Zr[r0:r9,c0:c9].astype(float)
g_=gaussian_filter(maximum_filter(minimum_filter(sz,5),3),1.7)
def hgt(P_): q=np.array([rc(*p) for p in P_]); return map_coordinates(g_,[q[:,0]-r0,q[:,1]-c0],order=1,mode='nearest')
def raw(P_): q=np.array([rc(*p) for p in P_]); return map_coordinates(sz,[q[:,0]-r0,q[:,1]-c0],order=1,mode='nearest')
LAND=[ # x,y,floors,style,  (from the videos)
 (-113,-61,6,'raw'),(-120,-58,6,'raw'),(-96,-158,8,'blue'),(-76,-200,22,'tower'),(-168,-93,11,'band'),(-165,-208,9,'band'),(-458,-510,3,'factory'),(-474,-397,3,'white'),
 (-635,-426,10,'teal'),(-638,36,21,'dark'),(-543,467,31,'grid'),(-571,485,3,'glass'),(-603,274,5,'glass'),(-604,340,6,'white'),(193,562,14,'balcony'),(101,431,12,'grid2'),
 (307,357,8,'glass'),(374,331,13,'grid'),(385,374,9,'white'),(328,78,3,'white'),(-91,-277,9,'glass'),(-15,-105,4,'white'),(13,-137,5,'white'),(28,-371,6,'orange'),(227,-289,12,'balcony'),(193,274,4,'white'),(-485,87,3,'factory'),(-478,-3,3,'factory'),(-496,-324,4,'factory'),(-632,-130,4,'white'),(-490,310,2,'glass')]
apre=prep(asphalt0.buffer(1.2)); as18=asphalt0.buffer(1.8)
for r in pq.read_table('map/building.parquet').to_pylist():
    g=W.loads(r['geometry'])
    for gg in getattr(g,'geoms',[g]):
        p=Polygon([P(*q[:2]) for q in gg.exterior.coords]).buffer(0)
        if p.is_empty or p.area<30: continue
        D=p.distance(route)
        if D>900: continue
        c=p.representative_point(); ex=float(raw([(c.x,c.y)])[0]-hgt([(c.x,c.y)])[0]); fl=r['num_floors'] or (r['height'] and r['height']/3.2)
        if D>260 and not (fl and fl>12) and not(ex>17 and p.area>250): continue
        st=None
        for x,y,f,sn in LAND:
            if math.dist((p.centroid.x,p.centroid.y),(x,y))<6: fl,st=f,sn
        if fl is None:
            A=p.area
            if ex>17 and A<2500: fl=min(28,ex/2.3)
            elif A>3000: fl=random.choice([2,3,3,4])
            elif A>900: fl=random.choice([4,5,6,7,8]) if ex>4 else random.choice([3,4,5])
            elif A>120: fl=random.choice([3,4,5,5,6])
            else: fl=1
        fl=max(1,round(fl))
        if st is None:
            A=p.area
            if fl>=14: st=random.choice(['balcony','grid2','tower','grid'])
            elif A>3000 and fl<5: st=random.choice(['factory','white','factory'])
            elif A>900: st=random.choice(['glass','band','white','grid','blue'])
            else: st=random.choice(['apt1','apt2','apt3','orange','apt1'])
        if D<140:
            if apre.intersects(p): p=p.difference(as18.intersection(box(*p.bounds).buffer(3))); p=max(getattr(p,'geoms',[p]),key=lambda q:q.area)
            if p.is_empty or p.area<30: continue
        p=shapely.geometry.polygon.orient(p.simplify(.35)); 
        if p.geom_type!='Polygon' or len(p.exterior.coords)<4: continue
        B.append((p,fl,st,D))
# keep landmark footprints that the data lacks: orange block and white frame block on Ordu Cd (seen in video)
bt=STRtree([b[0] for b in B])
def add(s,off,w,l,fl,st):
    q,t,n=at(s); c=q+n*off; e=[c+t*a*l/2+n*b*w/2 for a,b in((1,1),(1,-1),(-1,-1),(-1,1))]; p=shapely.geometry.polygon.orient(Polygon(e))
    hit=[k for k in bt.query(p) if B[k][0].intersects(p)]
    if hit: 
        k=max(hit,key=lambda k:B[k][0].area); B[k]=(B[k][0],fl,st,B[k][3]); return
    if not p.intersects(asphalt0.buffer(3)): B.append((p,fl,st,p.distance(route)))
add(5243,34,14,20,7,'orange'); add(5338,-42,22,40,13,'frame'); add(5068,-48,20,26,18,'balcony')
log('buildings',len(B))
bu=unary_union([b[0] for b in B if b[3]<140])
# ---------- sidewalks, islands, ground
maj=unary_union([s['gp'] for s in ground_use if s['cls'] in MAJ or s['name']in('Küçük Halkalı Caddesi','2658. Sokak')])
res=unary_union([s['gp'] for s in ground_use if s['cls'] in('residential','unclassified','living_street')])
def kaldirim(as_,ap,ek=[]):
    q=unary_union([maj.buffer(3.4),res.buffer(1.7),ap.buffer(2),*ek]).difference(as_)
    return unary_union([q, as_.buffer(.9).buffer(-.9).difference(as_), as_.buffer(2.2).buffer(-2.2).difference(as_)])
_ek=[katilim.buffer(1.6),karsi.buffer(3.4),kol.buffer(2.4),yanyol.buffer(3.4)]; side=kaldirim(asphalt,alan,_ek); sideE=kaldirim(asphaltE,apron,_ek); side0=kaldirim(asphalt0,apron0)
isl=[]
for x,y in RB:
    c=Point(x,y)
    for p in getattr(asphalt0,'geoms',[asphalt0]):
        for h in p.interiors:
            q=Polygon(h)
            if q.area<5008 and q.area>60 and q.distance(c)<30: isl.append(q.buffer(-1.1))
med=[]
for p in getattr(asphaltE,'geoms',[asphaltE]):
    for h in p.interiors:
        q=Polygon(h)
        if q.area>60: 
            i=q.buffer(-1.6)
            if 0<i.area and q.area<9000 and q.area/max(1,q.length)<4: med.append(i)
grass=unary_union([g for g in isl if g.distance(Point(R4['c']))>5]+[r4(R4['cim'])]+med)      # isl eski hâliyle kalır: ağaçların rastgele dizilişi ona bağlı
side,sideE=[q.union(r4(R4['r']).difference(r4(R4['cim']))).difference(grass).difference(bu) for q in(side,sideE)]; side0=side0.difference(grass).difference(bu)      # Dilmenler göbeğinde çimin çevresi taş döşeli
# bordür yola yaklaşınca kaldırım genişlemez, arkası toprak kalır; korkuluklu kesimde ve yol çalışması boyunca refüjde kaldırım yoktur
_yok=unary_union([bant(2322,2482,lambda s:kenar(s)+.35,9.2),bant(2985,3318,lambda s:kenar(s)+3.5,9.2),bant(1694,2156,-9.6,-4.95),bant(2193,2236,-8.6,-4.95),bant(2199,2272,4.95,8.6)]); side,sideE=side.difference(_yok.difference(asphalt.buffer(.35))),sideE.difference(_yok.difference(asphaltE.buffer(.35))); CEV=alan.buffer(14)      # alanın çevresi dışında zemin ve bordür nokta nokta eskisi gibi kalır
log('side',side.area,'islands',len(isl))
# ---------- tiles
CH=160; CELL=10
region=fine
minx,miny,maxx,maxy=region.bounds; chunks={}
def tri(g,sink,ox,oy):
    for p in getattr(g,'geoms',[g]):
        if p.geom_type!='Polygon' or p.area<.01: continue
        rings=[np.array(p.exterior.coords)[:-1]]+[np.array(h.coords)[:-1] for h in p.interiors]
        v=np.vstack(rings)[:,:2]; idx=ec.triangulate_float64(v,np.cumsum([len(r) for r in rings]).astype(np.uint32))
        b=len(sink[0]); sink[0].extend((v-[ox,oy]).tolist())
        for a,b1,c in idx.reshape(-1,3):
            A,B_,C=v[a],v[b1],v[c]; cr=(B_[0]-A[0])*(C[1]-A[1])-(B_[1]-A[1])*(C[0]-A[0])
            sink[1].extend((b+int(a),b+int(b1),b+int(c)) if cr>0 else (b+int(a),b+int(c),b+int(b1)))
def clip(g,Pg,a,b,c,d):                 # clip_by_rect delik içindeki karede yanlışlıkla tam kare döndürebiliyor; kesin kesişim
    q=box(a,b,c,d)
    if not Pg.intersects(q): return shapely.Polygon()
    if Pg.contains(q): return q
    return shapely.make_valid(g.intersection(q))
def b64(a,t): return base64.b64encode(np.asarray(a,dtype=t).tobytes()).decode()
ix0,ix1=math.floor(minx/CH),math.floor(maxx/CH); iy0,iy1=math.floor(miny/CH),math.floor(maxy/CH)
rest_all=None; Pf=prep(region)
for cx in range(ix0,ix1+1):
    for cy in range(iy0,iy1+1):
        bx=box(cx*CH,cy*CH,(cx+1)*CH,(cy+1)*CH)
        if not Pf.intersects(bx): continue
        ox,oy=(cx+.5)*CH,(cy+.5)*CH
        _as,_si=(asphalt,side) if CEV.intersects(bx) else(asphaltE,sideE); A=_as.intersection(bx); Sd=_si.intersection(bx); Gr=grass.intersection(bx); G0=bx.difference(unary_union([A,Sd,Gr]))
        lay={k:([],[]) for k in 'asgr'}; pr={k:prep(shapely.make_valid(g)) for k,g in(('a',A),('s',Sd),('g',Gr),('r',G0)) if not g.is_empty}
        for i in range(CH//CELL):
            for j in range(CH//CELL):
                x,y=cx*CH+i*CELL,cy*CH+j*CELL
                for k,g in(('a',A),('s',Sd),('g',Gr),('r',G0)):
                    if g.is_empty: continue
                    q=clip(g,pr[k],x,y,x+CELL,y+CELL)
                    if not q.is_empty: tri(q,lay[k],ox,oy)
        chunks[(cx,cy)]={'c':[ox,oy],**{k:{'v':b64(np.round(np.array(v or [[0,0]])*100),np.int16),'i':b64(i,np.uint16 if len(v)<65535 else np.uint32),'w':len(v)>=65535} for k,(v,i) in lay.items() if i}}
log('chunks',len(chunks))
# ---------- curbs (closed rings, asphalt on the left)
curbs=[]
sidep=prep(side.union(grass).buffer(.3))
# boyalı bordürler yalnız videolarda boyalı görünen yerlerde [s0,s1,o0,o1,1 canlı / 2 aşınmış]; kalan her yer boyasız beton
BOYA=[(1008,1112,-9.5,9.5,1),(1112,1132,3,9.5,1),(1112,1660,-9.8,-3.0,1),(1252,1286,3.2,5.2,1),(1296,1690,3.6,6.8,2),(1684,2164,-10.2,-6.6,1),(1690,2232,-21,-14.2,2),(2268,2347,-9,-3.6,1),(5430,5469,-9.5,-3.6,2),(5778,5896,-9,-3.6,2),(5896,5950,-9,-3.6,1),(5938,6030,-14,9.5,1),(6226,6254,-8,-3.6,2)]
PP=4827; PN=5            # paralel park: hedef cebin başı ve cep sayısı; ilk cep göbek çıkışından (s 4748) 70 m sonra
sari=strip(PP-9-4,PP+9*(PN-1)+6,2,8,2)
def halka(g):
    for p in getattr(g,'geoms',[g]):
        for ring in [p.exterior,*p.interiors]:
            l=LineString(ring.coords).intersection(region)
            for q in getattr(l,'geoms',[l]):
                if q.geom_type=='LineString' and q.length>=1: yield q
boya=[(strip(a,b,c,d,2).buffer(0),y) for a,b,c,d,y in BOYA]+[(sari,1)]
def kenarlar():
    for q in halka(asphaltE):
        if not q.intersects(CEV): yield q; continue
        k=q.difference(CEV); yield from getattr(shapely.ops.linemerge(k) if k.geom_type=='MultiLineString' else k,'geoms',[k])
    for q in halka(asphalt):
        if q.intersects(CEV): k=q.intersection(CEV); yield from getattr(shapely.ops.linemerge(k) if k.geom_type=='MultiLineString' else k,'geoms',[k])
for q0 in kenarlar():
    par=[]; kal=q0
    for g,y in boya:
        if not kal.intersects(g): continue
        i=shapely.ops.linemerge(kal.intersection(g)) if kal.intersection(g).geom_type=='MultiLineString' else kal.intersection(g); par+=[(x,y) for x in getattr(i,'geoms',[i])]; kal=kal.difference(g)
    if kal.geom_type=='MultiLineString': kal=shapely.ops.linemerge(kal)
    for q,y in par+[(g,0) for g in getattr(kal,'geoms',[kal])]:
        if q.is_empty or q.geom_type!='LineString' or q.length<.3: continue
        c=np.array(q.segmentize(8).simplify(.02).segmentize(8).coords)
        m=q.interpolate(min(1,q.length/2)); e=q.interpolate(min(1,q.length/2)+.2); t=np.array([e.x-m.x,e.y-m.y]); n=np.array([t[1],-t[0]])/max(1e-9,np.hypot(*t))
        if asphalt.contains(Point(m.x+n[0]*.15,m.y+n[1]*.15)): c=c[::-1]
        curbs.append(dict(p=np.round(c,2).ravel().tolist(),y=y))
log('curbs',len(curbs))
# ---------- markings  (quads: center polyline, width, dash)
mk=[]   # [x0,y0,x1,y1,w,col]
def line(p,off,w,col,dash=None,test=None):
    p=resamp(p,1.0); n=normals(p); q=p+n*off; k=0
    while k<len(q)-1:
        L=1 if dash is None else dash[0]
        e=min(len(q)-1,k+(4 if dash is None else dash[0]))
        a,b=q[k],q[e]; m=(a+b)/2
        if test is None or test(m,n[k],off): mk.append([*a,*b,w,col])
        k=e+(0 if dash is None else dash[1])
ain=prep(asphalt)
def edge_ok(m,n,off): s=1 if off>0 else -1; return ain.contains(Point(m)) and not ain.contains(Point(m+n*s*.75))
def hdg(c): c=np.array(c); d=c[-1]-c[0]; return math.atan2(d[1],d[0])
onem=lambda s: 2 if s['cls'] in('primary','trunk','motorway') else 1.5 if s['cls'] in('secondary',) else 1 if s['cls'] in MAJ or s['name'] in('Küçük Halkalı Caddesi',) else 0
def zeminde(s,l):
    g=l
    for a,b in lvl_ranges(s): g=g.difference(shapely.ops.substring(l,max(0,a*l.length-60),min(l.length,b*l.length+60)).buffer(.05))
    return [x for x in getattr(g,'geoms',[g]) if x.length>2]
eski={i:(by[i]['p2'],by[i].get('gp')) for i in yol1}
def eksen(yeni):                 # çizgi, köprü ve trafik yeni ekseni kullanır; ağaç ve direklerin rastgele dizilişi eskisini
    for i,q in yol1.items(): by[i]['p2'],by[i]['gp']=(q,unary_union([x.buffer(by[i]['W']/2,quad_segs=6) for x in zeminde(by[i],LineString(q))])) if yeni else eski[i]
eksen(1)
def rota_o(m): s=route.project(Point(m)); c,t,n=at(s); return float((np.array(m)-c)@n)
JT=STRtree([s['gp'] for s in ground_use]); JH=[LineString(s['p2']) for s in ground_use]
def kesisen(s):
    def f(m,n):
        P0=Point(m); th=math.atan2(n[0],-n[1])
        for k in JT.query(P0):
            z=ground_use[k]
            if z is s or not z['gp'].buffer(-.25).contains(P0): continue
            if onem(z)<1 and not z['rb']: continue
            l=JH[k]; d=l.project(P0); a,b=l.interpolate(max(0,d-2)),l.interpolate(min(l.length,d+2)); h=math.atan2(b.y-a.y,b.x-a.x)
            if abs(math.sin(h-th))>.16: return False
        return True
    return f
seen=set()
for s in ground_use:
    if s['i'] in(2527,2600) or s['rb'] or not (s['cls'] in MAJ or s['cls'] in('motorway','trunk') or s['name']in('Küçük Halkalı Caddesi',)): continue
    l=LineString(s['p2'])
    if l.distance(route)>120: continue
    p=s['p2'] if s['ow']>=0 else s['p2'][::-1]; h=s['W']/2
    if s['ow'] or s['i']==1908:
        nl=3 if s['W']>=9 or (s['name'] or '').startswith('Dilmenler') else 2 if s['W']>=6 else 1; s['nl']=nl
        bos=kesisen(s)
        for k in range(1,nl): line(p,-h+.35+(s['W']-.7)/nl*k,.13,0,(4,6),lambda m,n,o:ain.contains(Point(m)) and bos(m,n) and (s['i']!=2558 or rota_o(m)>5.6))
        ek=lambda m,n,o:edge_ok(m,n,o) and bos(m,n)
        line(p,-h+.28,.14,0,None,ek); line(p,h-.28,.14,0,None,ek)
    elif s['cls']=='tertiary': bos=kesisen(s); line(p,0,.13,0,(3,4),lambda m,n,o:bos(m,n)); 
KQ=np.array([kat(l,0) for l in np.arange(KP['yer'],KL.length+.1,2)]); ainL=lambda m,n,o: ain.contains(Point(m))
line(KQ,3.22,.14,0,None,lambda m,n,o: ain.contains(Point(m)) and rota_o(m)<-4.55); line(KQ,0,.13,0,(4,6),lambda m,n,o: ain.contains(Point(m)) and rota_o(m)<-6)
line(KQ,-3.22,.14,0,None,lambda m,n,o: ain.contains(Point(m)) and rota_o(m)<-4.55); line(KQ,-4.78,.14,0,None,lambda m,n,o: ain.contains(Point(m)) and rota_o(m)<-5.4)
line(KQ,-8,.13,0,(4,6),ainL); line(KQ,-11.22,.14,0,None,ainL)
for a in np.arange(2378,2419,3): mk.append([*(at(a)[0]-at(a)[2]*4.5),*(at(a+1.5)[0]-at(a+1.5)[2]*4.5),.2,0])      # katılım boyunca kesik çizgi
_z=prep(unary_union([strip(276,740,-1.2,1.2,2),bantD(560,640,-2.5,2.5)])); mk=[m for m in mk if isinstance(m[0],str) or not _z.contains(Point((m[0]+m[2])/2,(m[1]+m[3])/2))]      # görüntülerde Küçük Halkalı Caddesi ve sınav alanı boyunca orta çizgi yok
def across(s,o0,o1,L,w,gap,col=0):   # zebra along route
    q,t,n=at(s); o=o0
    while o<o1: a=q+n*(o+w/2)-t*L/2; b=a+t*L; mk.append([*a,*b,w,col]); o+=w+gap
def rotada(a,b,off,w,dash=None,col=0,test=None): line(np.array([at(s)[0] for s in np.arange(a,b+.1,2)]),off,w,col,dash,test)
_q=np.array([p for p in resamp(np.array(yol1[2527]),3) if 2468<route.project(Point(p))<2714])      # Taşocağı karşı yönü
for k in(1,2): line(_q,-4.35+2.9*k,.13,0,(4,6),lambda m,n,o: ain.contains(Point(m)))
line(_q,-4.42,.14,0,None,edge_ok); line(_q,4.42,.14,0,None,edge_ok)
def bar(s,o0,o1,w,col=0): q,t,n=at(s); mk.append([*(q+n*o0),*(q+n*o1),w,col])
HW=4.7
_kb={}
def kb(s,y):
    k=(int(round(s)),y)
    if k not in _kb: _kb[k]=bordur(asphalt,k[0],y)
    return _kb[k]
# Üç şeritli yolun ortası güzergâh çizgisinden yer yer 1,2 m sağdadır (harita iki yönü ayırırken yolu kaydırır). orta(s): orta şeridin ortası; örnek sürüş ve trafik de bunu izler
DIL=(5560,5962); SG=lambda s: 2.567 if DIL[0]<s<DIL[1] else 2.92      # şerit eni
_x=[];_y=[]
for s in range(0,int(RL)+1,2):
    if 262<s<812 or 1640<s<3952: _x.append(s); _y.append(0.); continue
    if 1190<s<1304: _x.append(s); _y.append(float(np.interp(s,(1190,1216,1304),(1.2,.75,.75)))); continue      # yan şerit boyunca iki şerit adanın solunda
    l,r=kb(s,-1),kb(s,1)
    if 1044<s<1080:      # sağ koldan ana yola katılım: yalnız sağ bordür var
        if r is not None and r<6: _x.append(s); _y.append(r-4.7)
        continue
    if l is not None and r is not None and abs(r-l-(8.4 if DIL[0]<s<DIL[1] else 9.4))<.25: _x.append(s); _y.append((l+r)/2)
_os=np.arange(0,RL+2,2); _oo=gaussian_filter(np.interp(_os,_x,_y),4,mode='nearest'); orta=lambda s: float(np.interp(s,_os,_oo))
# Dilmenler göbeğinde iç şeridin ortası: adanın 3 m dışından döner, kuzeyde teğet çıkar (sınav videosundaki iz). HALKA: [başı, sonu, dış şeridin uzaklığı]
HALKA=[[5478,5570,2.92]]; _a=np.radians(np.arange(-28,93,3)); IZ4=resamp(np.array([*[at(s)[0] for s in range(5436,5465,2)],*(np.array(R4['c'])+21.6*np.c_[np.cos(_a),np.sin(_a)]),*[at(s)[0] for s in range(5586,5612,2)]]),1.0)
IZ4=LineString(np.c_[gaussian_filter(IZ4[:,0],3.0,mode='nearest'),gaussian_filter(IZ4[:,1],3.0,mode='nearest')])
for _i,_s in enumerate(_os):
    if 5448<=_s<=5598:
        _k=kesit(IZ4,_s,-9,4)
        if _k is not None: _w=min(1,(_s-5448)/12,(5598-_s)/12); _oo[_i]=_w*_k+(1-_w)*_oo[_i]
log('yolun ortası',[(int(s),round(orta(s),2)) for s in range(0,6520,130)])
yolL=lambda s: orta(s)-(4.2 if DIL[0]<s<DIL[1] else 4.7) if kb(s,-1) is None or kb(s,-1)<orta(s)-5 else kb(s,-1)
yolR=lambda s: orta(s)+(4.2 if DIL[0]<s<DIL[1] else 4.7) if kb(s,1) is None or kb(s,1)>orta(s)+5 else kb(s,1)
ZB=[1047,2290,3795,4657,4753,5459,5663,5903,3850,6088]
for s in ZB: _n=int((yolR(s)-yolL(s)-.3)//1); _a=(yolL(s)+yolR(s)-_n+.5)/2; across(s,_a,_a+_n-.6,3.4,.5,.5)
SIG=[dict(s=1100,ped=1,o=6.65,sol=-4.3,ust=-.2),dict(s=ISIK2,ped=0,o=ADAO,sol=-4.6,ust=-.65),dict(s=2275,ped=1),dict(s=3790,ped=1)]
for g in SIG: bar(g['s']-3.2,yolL(g['s'])+.3,ADAO-.8 if g['s']==ISIK2 else yolR(g['s'])-.3,.4)
bar(ISIK2-3.2,ADAO+.85,kenar(ISIK2)-.3,.4); bar(1307.5,-14.8,-6.0,.4)      # yan şeridin ve karşı yönün dur çizgileri
for s,b_ in((1101.4,4.8),(3793.5,4)): 
    q=strip(s,s+b_,yolL(s+2)+.1,yolR(s+2)-.1,1); mk.append(['P',np.round(np.array(q.exterior.coords)[:-1],2).tolist(),2])
for o,k in((-2.9,0),(0,0),(2.9,1)): mk.append(['A',*at(3738)[0].tolist(),*at(3738)[1].tolist(),o,0,k])      # sağ şerit sağa döner
# Taşocağı ayrımı: önce sık kesik, sonra dolu çizgi; arada taralı alan
_s=[(2652,1.62),(2666,2.75),(2680,4.55)]+[(s,o+.3) for s,o in burun if s>2684]; tara=lambda s: float(np.interp(s,*zip(*_s)))-.2      # taralı alanın sağ kenarı
for (a,p),(b,r) in zip(_s,_s[1:]): mk.append([*G(a,p),*G(b,r),.14,0])
for s in np.arange(2664,2702,3.1):
    r=tara(s); l=1.75; m=(l+r)/2; w=(r-l)/2
    if w<.55: continue
    k=lambda A: ['P',[np.round(G(x,y),2).tolist() for x,y in A],0]
    r2=tara(min(2706,s+w+.4)); mk.append(k([(s+w,l),(s+w+.8,l),(s+.8,m),(s,m)])); mk.append(k([(s,m),(s+.8,m),(s+w+.8,r2),(s+w,r2)]))
# yavaşlatma çizgileri: şerit çizgisinde kesilen enine çubuklar
for s0,n in((2737,2),(2749,3),(2762,5),(5834,2),(5848,2)):
    for j in range(n):
        for o in((-1,0,1)): bar(s0+j*(.75 if s0<5000 else 1.6),orta(s0)+o*SG(s0)-(1.15 if s0<5000 else 1.02),orta(s0)+o*SG(s0)+(1.15 if s0<5000 else 1.02),.24)
# Şerit planı (videolardan): [baş, son, sol kenar, 1. şerit çizgisi, 2. şerit çizgisi, sağ kenar, 2. çizginin kesin yeri]
# k kesik, s sık kesik, d dolu, y sarı dolu, e kenar çizgisi (yalnız bordür boyunca), - yok. Çizgiler yolun ortasına göre SG/2 sağda ve solda; kesin yer verilirse güzergâha göredir.
# 2. çizgi "d" ve sağ kenar "-" ise: iki şerit, sağı banket. Göbeklerde, kavşak ağızlarında, dur çizgisi ile yaya geçidi arasında şerit çizgisi yoktur
_ay=lambda s: 1.5 if s<3292 else 1.55 if s>3424 else float(PchipInterpolator((3292,3330,3384,3424),(1.5,3.75,3.75,1.55))(s))      # Peyami Safa ayrımı: sağ çizgi açılır, sonra yumuşakça yerine döner
SP=[(820,1004,'ekke',0),(1004,1043.6,'edde',0),(1082,1087,'e--e',0),(1087,1096.2,'ekke',0),(1107.4,1150,'eks-',0),(1150,1187,'ekse',0),(1187,1237,'eks-',0),(1237,1241,'ekd-',0),(1241,1280.4,'edd-',0),(1304,1666,'ekd-',0),(2196,2236,'ekk-',0),(2236,2271.2,'edk-',0),
 (2294,2500,'ekd-',1.55),(2500,2590,'ekke',0),(2590,2652,'eks-',1.5),(2652,2945,'ekd-',1.5),(2945,2963,'eks-',1.5),(2963,3322,'ekd-',_ay),(3322,3404,'e--d',_ay),(3404,3476,'ekd-',_ay),(3476,3590,'ek--',0),(3590,3634,'ed--',0),
 (3634,3664,'-kk-',0),(3664,3725,'ekke',0),(3725,3786.2,'edke',0),(3799,3813,'ekke',0),(3813,3846.8,'edke',0),(3853.4,3946,'ekke',0),
 (4038.6,4046,'e--e',0),(4046,4150,'ekke',0),(4150,4171,'edk-',0),(4171,4181,'ekk-',0),(4212,4312,'ekke',0),(4312,4458,'ekk-',0),(4480,4545,'ekke',0),(4545,4572,'ekde',0),(4572,4601,'ekke',0),(4601,4636,'ekke',0),(4636,4653.6,'edke',0),(4660.4,4668,'ekke',0),
 (4756.6,5174,'ekke',0),(5174,5197,'ekde',0),(5197,5290,'ekke',0),(5290,5308,'ekye',1.75),(5308,5400,'edye',1.75),(5400,5448,'ed-e',0),(5448,5451,'edye',1.75),(5451,5456.6,'edde',1.75),(5461.4,5470,'edd-',1.7),(5578,5659.6,'ekke',0),(5666.4,5899.6,'ekke',0),(5906.4,5950,'ekke',0)]
BOS=[(4180,4212),(4458,4478)]      # refüj açıklığı: bu aralıkta kesik çizgi sürer, dolu çizgi kesilir
_mk=[m for m in mk if isinstance(m[0],str)]; _cz=[m for m in mk if not isinstance(m[0],str)]; _P=np.array([((m[0]+m[2])/2,(m[1]+m[3])/2) for m in _cz]); _T=STRtree([Point(p) for p in _P]); _at=set(); _yeni=[]
for a,b in((814,1672),(2194,3952),(4032,4672),(4748,5477),(5572,5954)):      # sürülen yoldaki bütün eski çizgiler kalkar; bir yolun üstünden iki kez geçilir, yer parça parça aranır
    for u in np.arange(a,b,40):
        v=min(b,u+40); L=LineString([at(s)[0] for s in np.arange(u-2,v+2.1,2)])
        for i in _T.query(bant(u,v,-6.8,6.8),predicate='contains'):
            m=_cz[i]
            if m[5]!=0 or min(abs(m[4]-w) for w in(.13,.131,.14))>1e-6: continue
            s=u-2+L.project(Point(_P[i])); c,_,n=at(s); o=float((_P[i]-c)@n)
            if max(yolL(s),-6.8)<o<min((kb(s,1) or yolR(s))+.1,6.8): _at.add(int(i))
for i,m in enumerate(_cz):       # refüj açıklığında yola çapraz kalan parçalar
    if m[5]==0 and abs(m[4]-.13)<1e-6:
        s,o,_=konum(_P[i])
        if any(a<s<b for a,b in((1664,1696),(1860,1886),(3318,3354),(4180,4203),(6229,6252))) and -10.5<o<-2:
            u=np.array(m[2:4])-m[:2]
            if abs(u@at(s)[1])/(np.hypot(*u)+1e-9)<.97: _at.add(i)
def kenarcizgi(a,b,y):           # bordürden .3 m içeride, onu izleyen kenar çizgisi
    P=[(s,kb(s,y)) for s in np.arange(math.ceil(a),b+.1,2)]; O=[None if o is None or abs(o)>6.3 else o-y*.3 for _,o in P]
    for i in range(len(P)-1):
        if O[i] is None or O[i+1] is None or abs(O[i+1]-O[i])>.3 or any(z-2<P[i][0]<z+.5 for z in ZB): continue
        _yeni.append([*G(P[i][0],O[i]),*G(P[i+1][0],O[i+1]),.14,0])
def cizgi(a,b,yer_,w,desen,col=0,acik=False):      # yer_(s): yan konum. Kesikler bütün güzergâhta aynı 10 m'lik diziye oturur, bölümler birleşirken çizgi kısalıp uzamaz
    if desen:
        dolu,bos=desen; T=dolu+bos
        for k in range(math.floor(a/T),math.ceil(b/T)+1):
            p,q=max(a,k*T),min(b,k*T+dolu)
            if q-p<min(1.3,dolu*.6): continue
            n=max(1,round((q-p)/2)); X=np.linspace(p,q,n+1)
            for u,v in zip(X,X[1:]): _yeni.append([*G(u,yer_(u)),*G(v,yer_(v)),w,col])
    else:
        n=max(1,round((b-a)/2)); X=np.linspace(a,b,n+1)
        for u,v in zip(X,X[1:]):
            m=(u+v)/2; o=yer_(m)
            if acik and (any(p<m<q for p,q in BOS) or ain.contains(Point(G(m,max(kenar(m),yolR(m))+.9)))): continue      # sağdaki sokak ağzında dolu çizgi kesilir
            _yeni.append([*G(u,yer_(u)),*G(v,yer_(v)),w,col])
for a,b,kod,o2 in SP:
    c1=lambda s: orta(s)-SG(s)/2; c2=o2 if callable(o2) else (lambda s,o2=o2: o2) if o2 else (lambda s: orta(s)+SG(s)/2)
    if kod[0]=='e': kenarcizgi(a,b,-1)
    if kod[3]=='e': kenarcizgi(a,b,1)
    if kod[3]=='d': cizgi(a,b,c2,.131,None)
    for h,c,sag in((kod[1],c1,0),(kod[2],c2,1)):
        if h=='k': cizgi(a,b,c,.13,(4,6))
        elif h=='d': cizgi(a,b,c,.131,None,0,sag and not(1187<=a<1283 or 2652<=a<2712 or a in(1004,4545,5174)))
        elif h=='y': cizgi(a,b,c,.15,None,1)
        elif h=='s': cizgi(a,b,c,.18,(1.4,1.3))
mk=_mk+[m for i,m in enumerate(_cz) if i not in _at]+_yeni; log('şerit planı: kalkan',len(_at),'yeni',len(_yeni))
_ay2=[(1238,2.45),(1242,2.72),(1246,3.15),(1250.5,3.8),(1255,4.5),(1259,4.9)]
for a,b in zip(_ay2,_ay2[1:]): mk.append([*G(*a),*G(*b),.14,0])
for s in np.arange(1188,1280,2): mk.append([*G(s,kenar(s)-.3),*G(s+2,kenar(s+2)-.3),.15,0])      # yan yola ayrılan şeridin sol çizgisi
def _sil(m):
    if isinstance(m[0],str) or m[5]!=0: return False
    s,o,_=konum(((m[0]+m[2])/2,(m[1]+m[3])/2)); return 1656<s<2194 and (abs(o-sinir(s))<1.0 or (abs(m[4]-.13)<1e-6 and sinir(s)<o<-4.5))
mk=[m for m in mk if not _sil(m) and not (not isinstance(m[0],str) and m[5]==0 and m[4]<.15 and (lambda z:1188<z[0]<1306 and 4.9<z[1]<8.6)(konum(((m[0]+m[2])/2,(m[1]+m[3])/2))))]      # yan şerit tek şerittir
for s in np.arange(1658,2191,3): mk.append([*G(s,sinir(s)),*G(s+3,sinir(s+3)),.17,0])
def diskenar(s):                 # karşı yolun dış kenarı
    o=np.arange(-12.5,-24,-.04); q,t,n=at(s); X=q[None]+n[None]*o[:,None]; ic=shapely.contains_xy(asphalt,X[:,0],X[:,1]); return float(o[np.argmin(ic)]) if not ic.all() else -18.
for s0,s1 in((1736,1741.4),(2149,2154.6)):      # karşı yoldaki iki kırmızı yaya geçidi: iki yanında çizgi, bizim şeridimizde önce üç takım çift enine çizgi
    mk.append(['P',np.round(np.array(bant(s0,s1,lambda s:diskenar(s)+.3,lambda s:ickenar(s)-.15).exterior.coords)[:-1],2).tolist(),2]); m_=(s0+s1)/2; a_,b_=diskenar(m_)+.3,ickenar(m_)-.15; bar(s1+.45,a_,b_,.3)
    for o in np.arange(a_+.2,b_-.6,1.3): bar(s0-.4,o,o+.7,.3)
    for u in(5,14,23):
        for v in(0,.62): bar(s0-u-v,sinir(s0-u)+.3,ickenar(s0-u)-.35,.16)
for s_,o_ in((1172,0),(1217,0),(1273,0),(1420,0),(1868,1)): mk.append(['A',*at(s_)[0].tolist(),*at(s_)[1].tolist(),gecis(s_) if o_ else orta(s_),0])
# ---------- exam bays
def bayrect(s0,s1,o0,o1): return np.round(np.array(strip(s0,s1,o0,o1,99).exterior.coords)[:-1],2).tolist()
posts=[];cones=[];bays={}
def outline(s0,s1,o0,o1,col=1,w=.13,sides='lrbt'):
    A=lambda s,o:at(s)[0]+at(s)[2]*o
    if 'l' in sides: 
        for a in np.arange(s0,s1-.1,4): mk.append([*A(a,o0),*A(min(s1,a+4),o0),w,col])
    if 'r' in sides:
        for a in np.arange(s0,s1-.1,4): mk.append([*A(a,o1),*A(min(s1,a+4),o1),w,col])
    if 'b' in sides: mk.append([*A(s0,o0),*A(s0,o1),w,col])
    if 't' in sides: mk.append([*A(s1,o0),*A(s1,o1),w,col])
def post(s,o,kind=0): q,t,n=at(s); posts.append([*np.round(q+n*o,2).tolist(),kind])
def cone(s,o): q,t,n=at(s); cones.append(np.round(q+n*o,2).tolist())
# 1) L park: her L'nin kısa kolu geri girilecek cep, uzun kolu durup geri vitese takılan şerit. Yol tarafı çift çizgi, dubalar iç çizgide.
#    Yolla kesişen kalın çizgi yoldan bordüre kadar kesintisizdir. İlk üçünde araç var, dördüncüsü sınavın cebidir.
def cz(a,b,w=.14,col=1,st=4):
    k=max(1,round(math.hypot(*(np.array(b)-a))/st)); q=[np.array(a)+(np.array(b)-a)*i/k for i in range(k+1)]
    for u,v in zip(q,q[1:]): mk.append([*u,*v,w,col])
def dc(s0,o0,s1,o1,w=.14,col=1): cz(Od(s0,o0),Od(s1,o1),w,col)
def postD(s,o,kind=0): posts.append([*np.round(Od(s,o),2).tolist(),kind])
def coneD(s,o): cones.append(np.round(Od(s,o),2).tolist())
HARF=dict(L=[[(0,1),(0,0),(.6,0)]],P=[[(0,0),(0,1),(.46,1),(.6,.87),(.6,.62),(.46,.48),(0,.48)]],A=[[(0,0),(.35,1),(.7,0)],[(.14,.34),(.56,.34)]],R=[[(0,0),(0,1),(.46,1),(.6,.87),(.6,.62),(.46,.48),(0,.48)],[(.3,.48),(.62,0)]],
 K=[[(0,0),(0,1)],[(.58,1),(0,.42)],[(.19,.6),(.62,0)]],N=[[(0,0),(0,1),(.6,0),(.6,1)]],I=[[(0,0),(0,1)]])
def yaz(m,p,x,y,h,w):            # yere boyayla yazı: p sol alt köşe, x okuma yönü, y harfin yukarısı
    u=0
    for c in m:
        if c==' ': u+=.5*h; continue
        for L in HARF[c]:
            q=[p+x*(u+a*h)+y*b*h for a,b in L]
            for i,(a,b) in enumerate(zip(q,q[1:])): e=(b-a)/np.hypot(*(b-a))*w*.42; mk.append([*(a-e),*(b+e),w,1])
        u+=(max(a for L in HARF[c] for a,_ in L)+.24)*h
def lyazi(s,o,k=1.0):            # yoldan bordüre bakınca okunur: büyük L, sağ altında PARK / ALANI
    x,y=Od(s-1,o)-Od(s,o),Od(s,o+1)-Od(s,o); p=Od(s,o); yaz('L',p+y*.5*k,x,y,.62*k,.11*k); yaz('PARK',p+x*.58*k+y*.34*k,x,y,.3*k,.055*k); yaz('ALANI',p+x*.58*k-y*.06*k,x,y,.3*k,.055*k)
for s0 in LS:
    l0,l1,m0,e,b=LP['ol'],LP['ic'],LP['om'],LP['cep'],LP['boy']; h=.08
    dc(s0,l0-h,s0,KK-.1,.16); dc(s0,l0,s0+b,l0,.16); dc(s0,l1,s0+b,l1,.16); dc(s0+b,l0-h,s0+b,m0+h,.12); dc(s0+e,m0,s0+b,m0,.14); dc(s0+e,m0,s0+e,KK-.1,.12)
    for a in(3.3,5.6,8.0): postD(s0+a,l1)
    for a in(0,e):
        for o in(m0,m0+2.1,KK-.3): postD(s0+a,o)
    postD(s0+8.8,m0); lyazi(s0+2.75,m0+1.5,1.15); lyazi(s0+b-1.1,l1+1.35,1.0)
bays['dik']=dict(s0=LS[-1],s1=LS[-1]+LP['cep'],o0=LP['om'],o1=LP['ok'],ol=LP['ol'],boy=LP['boy'],bas=LS[0],poly=bayrect(LS[-1],LS[-1]+LP['cep'],LP['om'],LP['ok']))
# 1b) U dönüşü (dar alanda geri dönüş): kavşağın karşısında yan yana iki kutu; önde üç duba, iki yan çizgi, çizgilerin ortasında ve bordür dibinde direkler.
#     x bordür boyunca kuzeye (kutuya girerken sağa), y yoldan bordüre
for s0 in UD['s']:
    s1=s0+UD['en']; f=UD['on']
    for s in(s0,s1): dc(s,f,s,KK-.1,.12); postD(s+(.1 if s==s0 else -.1),f+4.8); postD(s,KK-.3)
    for s in(s0,(s0+s1)/2,s1): coneD(s,f)
    postD((s0+s1)/2,KK-.3)
postD(UD['s'][0]+1.15,KK-1.0); _s=UD['s'][1]+UD['en']-2.9; dc(_s,UD['on']+.5,_s,UD['on']+1.9,.1)
bays['udonus']=dict(p=np.round(Od(UD['s'][0]+UD['en'],UD['on']),2).tolist(),x=np.round(-OT,5).tolist(),y=np.round(ON,5).tolist(),en=UD['en'],boy=round(KK-UD['on'],2),kutu=[0,round(UD['s'][0]-UD['s'][1],2)],poly=[np.round([Od(s+a,o) for a,o in((0,UD['on']),(UD['en'],UD['on']),(UD['en'],KK),(0,KK))],2).tolist() for s in UD['s']])
# 1c) dördüncü L'den sonra yola boyuna iki kutu daha: yalnız görünüş
for s0,s1,c in((693.0,702.6,693.0),(707.0,715.6,708.4)):
    dc(s0,2.2,s1,2.2,.12); dc(s1,2.2,s1,KK-.1,.1); coneD(c,6.9); postD(s0+.9,2.2); postD(s0+5.0,2.2); postD(s1,2.2); postD(s1,6.9); postD(s1,KK-.3); postD((s0+s1)/2,KK-.3)
    for o,y in((9.2,1),(4.5,-1)): q=Od(s0+4.6,o); mk.append(['A',*(q-ON*0).tolist(),*(OT*y).tolist(),0,0])
# 2) emergency stop lane
cone(4548,1.8);cone(4562,1.8);cone(4598,1.8); bays['fren']=dict(s0=4548,s1=4602,o0=1.6,o1=4.7)
# 3) parallel park
for k in range(PN):
    s0=PP-9+k*9; outline(s0,s0+7.2,2.05,4.45)
    for a in(s0,s0+7.2): post(a,2.05); post(a,4.55)
bays['paralel']=dict(s0=PP,s1=PP+7.2,o0=2.05,o1=4.5,bas=PP-9,es=[PP-9+k*9 for k in range(PN) if k not in(0,2)],poly=bayrect(PP,PP+7.2,2.0,4.55))      # es: boş cepler (0 ve 2'de araç var)
# 4) hill start
cone(5178,1.95);cone(5196,1.95); bays['yokus']=dict(s0=5178,s1=5196,o0=1.7,o1=4.7)
# 5) 25 m reverse
outline(5400,5448,1.75,4.5,sides='lbt'); cone(5402,1.8);cone(5447,1.8); bays['geri']=dict(s0=5400,s1=5448,o0=1.6,o1=4.7)
# work zone: orange posts separating the single open lane
WZ=(1985,2235)      # ağaçların rastgele dizilişinde boş bırakılan eski kesim
for s in np.arange(1572,1643,10): post(float(s),3.75,1)                             # sağ bordürden bir metre içeride
for s,o in((1650,3.3),(1656,2.5),(1662,1.2),(1667,-.5),(1671.5,-2.4),(1675,-4.2)): post(s,o,1)      # sağ bordürden refüj açıklığına
for s in np.arange(1664,2160,9): post(float(s),sinir(s)-.32,1)                      # karşıdan gelenle aramızda
for s in(2167,2175,2183,2190): post(s,sinir(s)-.3,1)
# ---------- furniture
lamps=[];signs=[];trees=[];walls=[];parked=[];people=[];gant=[]
ok_side=prep(side0.buffer(.2)); as2=prep(asphalt0.buffer(.25)); as2y=prep(ilk.buffer(.25))
def off_edge(q,n,d0=4,mx=14):
    for d in np.arange(d0,mx,.25):
        if not as2.contains(Point(q+n*d)): return d
    return None
def putsign(s,kind,o=None,face=None,h=2.3,side_=1):
    q,t,n=at(s); d=o if o is not None else off_edge(q,n*side_)
    if d is None: return
    p=q+n*side_*(d+(.45 if o is None else 0)); signs.append([*np.round(p,2).tolist(),round(math.atan2(-t[1],-t[0]) if face is None else face,3),kind,h])
eksen(0); done=[]
dual=[s for s in ground_use if s['cls'] in MAJ and not s['rb'] and LineString(s['p2']).distance(route)<110]
for s in dual:
    p=s['p2'] if s['ow']>=0 else s['p2'][::-1]; q=resamp(np.array(p),30); n=normals(q) if len(q)>1 else None
    for k in range(len(q)):
        d=off_edge(q[k],n[k],s['W']/2-.6,s['W']/2+3)
        if d is None: continue
        z=q[k]+n[k]*(d+.6)
        if any(math.dist(z,w)<20 for w in done) or bu.distance(Point(z))<.8: continue
        done.append(z); lamps.append([*np.round(z,2).tolist(),round(math.atan2(-n[k][1],-n[k][0]),3)])
# trees on sidewalks of dual roads + islands + open green
def tree(x,y,k=None,s=None):
    if any(True for i in ttree.query(Point(x,y).buffer(3.2)) ) if False else False: return
    trees.append([round(x,2),round(y,2),k if k is not None else random.choice([0,0,0,1,1,2]),round(s or random.uniform(.75,1.25),2)])
lampU=MultiPolygon([Point(l[:2]).buffer(3) for l in lamps]) if lamps else None
bu1=prep(bu.buffer(2.0)); tdone=set()
def tkey(z,r=4.5): return (round(z[0]/r),round(z[1]/r))
wallzone=unary_union([shapely.ops.substring(route,5378,5483).buffer(9),shapely.ops.substring(route,640,760).buffer(13),shapely.ops.substring(route,WZ[0],WZ[1]).buffer(9)])
for s in dual:
    p=s['p2'] if s['ow']>=0 else s['p2'][::-1]; q=resamp(np.array(p),9); n=normals(q) if len(q)>1 else []
    for k in range(len(n)):
        d=off_edge(q[k],n[k],s['W']/2-.6,s['W']/2+3)
        if d is None or random.random()<.22: continue
        z=q[k]+n[k]*(d+random.uniform(1.2,1.5)); Pz=Point(z)
        if tkey(z) in tdone or bu1.contains(Pz) or wallzone.contains(Pz) or as2.contains(Pz) or (lampU and lampU.contains(Pz)): continue
        cyp=2280<route.project(Pz)<2560 and Pz.distance(route)<14
        tdone.add(tkey(z)); tree(*z,3 if cyp else None)
for s in np.arange(2262,2480,6.5):     # cypress row on the median side, as in the video
    q,t,n=at(s); z=q-n*7.2
    if not as2.contains(Point(z)): tree(*z,3,random.uniform(.8,1.1))
for g in isl:
    for _ in range(int(g.area/110)+1):
        a,b,c,d=g.bounds; z=Point(random.uniform(a,c),random.uniform(b,d))
        if g.buffer(-2).contains(z): tree(z.x,z.y,random.choice([0,2]),.6)
free=region.difference(unary_union([asphalt0.buffer(4.5),bu.buffer(3)])); fp=prep(free); a,b,c,d=free.bounds
n0=0
for _ in range(9000):
    if n0>1500: break
    x,y=random.uniform(a,c),random.uniform(b,d)
    if (math.sin(x*.021)+math.cos(y*.017)+math.sin((x+y)*.009))>.1 and tkey((x,y),7) not in tdone and fp.contains(Point(x,y)): tdone.add(tkey((x,y),7)); tree(x,y,random.choice([0,1,2,2,4,4])); n0+=1
log('trees',len(trees),'lamps',len(lamps))
# walls along route: [pts],height,kind   0 tan concrete,1 grey concrete,2 corrugated fence,3 green fence,4 railing,5 white wall
def wall(s0,s1,o,h,k,st=8):
    pp=[at(s)[0]+at(s)[2]*o for s in np.arange(s0,s1+.1,st)]; run=[]
    for z in pp+[None]:
        if z is not None and not as2y.contains(Point(z)) and not bu.contains(Point(z)): run.append(np.round(z,2).tolist())
        else:
            if len(run)>1: walls.append([run,h,k])
            run=[]
wall(632,800,-7.4,2.6,0); wall(470,610,-8,1.9,5); wall(455,600,8,2.2,2); wall(845,1010,9,2.6,5); wall(830,1010,-20,1.6,1)
wall(2008,2196,7.6,2.3,2); wall(2202,2268,8.4,2.9,1); wall(1180,1478,8.6,2.2,1); wall(1506,1544,12.9,2.3,1,6); wall(1583,1668,12.9,2.4,2,6); wall(1690,1960,8.6,2.2,1); wall(5373,5476,8.4,5.2,1); wall(5253,5368,8.6,2.1,3); wall(4500,4650,8.6,2.2,1)
wall(2309,2333,3.75,.8,4,4); wall(2333,2489,3.6,.8,4,6); wall(2322,2452,9.4,.9,0); wall(3440,3560,9,2.2,2); wall(3930,4030,9,2.2,5); wall(2560,2712,-6.3,.8,4); wall(2712,2824,6.3,.8,4); wall(2716,2834,-5.7,1.3,6,6); wall(5528,5708,9.2,2,5)
# signs seen in the videos
def cit(P_,h=2.25): walls.append([[np.round(G(s,o),2).tolist() for s,o in P_],h,2])      # yol çalışmasını kapatan sac perde (refüjde, bir yerde bordüre dayanır)
cit([(1684,2.4),(1688.5,-5.2)]+[(s,-5.3) for s in range(1696,2156,8)]+[(2161,-5.2),(2184,4.2)])
for s in(4632,3895,5438,5888): putsign(s,'gobek'); 
for s in(4648,3930,5467,5908): putsign(s,'yolver')
for s in(1030,2260,3770,4650,4735,5453,5898): putsign(s,'yaya')
for s in(2600,1200,3600,4300,5108): putsign(s,'50')
_eskilev=[signs[-4]]
for s in(1062,2470,3490,6108): putsign(s,'virajsag')
_n=len(signs); putsign(1999,'mecburisol',o=2.1); putsign(1940,'yolcalisma'); putsign(1900,'yolcalisma'); putsign(1957,'30'); putsign(1690.5,'sagdangit',o=-6.4,h=1.7); _eskilev+=signs[_n:]; putsign(2299,'sagdangit',o=-6.2,h=1.7)
putsign(385,'durak',h=2.4); putsign(3700,'parkyasak'); putsign(5148,'virajsol'); putsign(5368,'yokusinis'); putsign(800,'dur'); putsign(5413,'sari',h=3.2)
for x,y in RB[:3]:
    for a in range(4):
        r=[q for q in isl if q.distance(Point(x,y))<12]
        if r:
            g=max(r,key=lambda q:q.area); th=a*math.pi/2+.6; e=LineString([(x,y),(x+80*math.cos(th),y+80*math.sin(th))]).intersection(g.boundary)
            if not e.is_empty: z=np.array(getattr(e,'geoms',[e])[0].coords[0]); signs.append([*np.round(z,2).tolist(),round(th,3),'sagdangit',1.6])
gant=[[2612,'Mahmutbey','Edirne · Ankara'],[1192,'Halkalı  İkitelli','Havalimanı'],[3480,'Güneşli','Bağcılar']]
gant=[[*np.round(at(s)[0],2).tolist(),round(math.atan2(-at(s)[1][1],-at(s)[1][0]),3),a,b] for s,a,b in gant]
# parked cars
def park(s0,s1,o,p=.6,rev=False,kinds=(0,0,1,1,2,2,3)):
    s=s0
    while s<s1:
        if random.random()<p:
            q,t,n=at(s); z=q+n*o; parked.append([*np.round(z,2).tolist(),round(math.atan2(t[1],t[0])+(math.pi if rev else 0)+random.uniform(-.02,.02),3),random.choice(kinds),random.randrange(8)])
        s+=random.uniform(6.2,8.5)
park(92,126,3.55,.55); park(192,236,3.55,.6); park(440,600,3.7,.45); park(330+110,600,-3.9,.6,True); park(4180,4300,3.6,.5); park(6308,6352,3.55,.5); park(3950,4000,3.6,.4); park(910,960,3.6,.5,kinds=(3,4,2)); park(3580,3720,3.6,.3)
for s0,kn,rk in zip(LE['yer'][:-1],(0,1,0,1),(0,1,0,0)): q,t,n=at(s0+LE['cep']/2); parked.append([*np.round(q+n*(LE['om']+2.75),2).tolist(),round(math.atan2(-n[1],-n[0]),3),kn,rk])
q,t,n=at(PP+9+3.6); parked.append([*np.round(q+n*3.2,2).tolist(),round(math.atan2(t[1],t[0]),3),0,0])
q,t,n=at(PP-9+3.6); parked.append([*np.round(q+n*3.2,2).tolist(),round(math.atan2(t[1],t[0]),3),1,1])
for s,o in((262,7),(258,7.6),(265,7.3),(130,7),(133,7.4),(600,7),(690,-6.4),(1048,7),(4660,7),(3800,7.2),(3802,7.6),(4808,6.6),(150,6.8),(4300,7),(5668,7.4)):
    q,t,n=at(s); z=q+n*o
    if not as2.contains(Point(z)): people.append([*np.round(z,2).tolist(),round(random.uniform(0,6.28),2),random.randrange(6)])
tent=np.round(at(150)[0]+at(150)[2]*11,2).tolist()
pyl=[]
for r in pq.read_table('map/infrastructure.parquet').to_pylist():
    q=P(*list(W.loads(r['geometry']).centroid.coords)[0]); 
    if r['class']=='power_tower' and Point(q).distance(route)<420: pyl.append(np.round(q,1).tolist())
stops=[]
for r in pq.read_table('map/infrastructure.parquet').to_pylist():
    if r['class']!='bus_stop': continue
    q=np.array(P(*list(W.loads(r['geometry']).centroid.coords)[0]))
    if Point(q).distance(route)<18:
        s=route.project(Point(q)); c,t,n=at(s); d=off_edge(c,n)
        if d and np.dot(q-c,n)>0: stops.append([*np.round(c+n*(d+1.7),2).tolist(),round(math.atan2(-n[1],-n[0]),3)])
# elevated decks
eksen(1); decks=[]
for s in el:
    l=LineString(s['p2'])
    if l.distance(route)>150 or s['i'] in(2527,2600): continue
    for a,b in lvl_ranges(s):
        a,b=max(0,a*l.length-62),min(l.length,b*l.length+62); ay=s['i']==2558; q=resamp(np.array(shapely.ops.substring(l,a,b).coords),5 if ay else 8); dd=np.linspace(0,b-a,len(q))      # ay: yolumuzun sağından yükselip üstümüzden geçen kol
        f=np.minimum(1,np.minimum(dd/(104 if ay else 60),((b-a)-dd)/60)); f=f*f*(3-2*f); decks.append(dict(p=np.round(q,2).tolist(),z=np.round(hgt(q)+6.6*f,2).tolist(),w=s['W']))
# ---------- traffic paths
Gm=graph({'primary','secondary','tertiary','residential','unclassified','trunk'}); Gs=graph({'primary','secondary','tertiary'})
def ends(s,fw): cs=sorted((c['at'],c['connector_id']) for c in s['conn']); return (cs[0],cs[-1]) if fw else (cs[-1],cs[0])
def chain(seq):
    o=[];cur=None
    for i in seq:
        s=by[i];best=None
        for fw in([True] if s['ow']==1 else [False] if s['ow']==-1 else [True,False]):
            a,b=ends(s,fw); p=[] if cur is None or cur==a[1] else (path(Gs,cur,a[1]) or path(Gm,cur,a[1]))
            if p is None: continue
            c=sum(abs(y-x)*LineString(q['p']).length for q,x,y in p)
            if best is None or c<best[0]: best=(c,p,(s,a[0],b[0]),b[1])
        if best is None: log('path fail',i); break
        o+=best[1]+[best[2]];cur=best[3]
    pts=[];tw=[]
    for s,a,b in o:
        l=LineString(s.get('p2',s['p'])); rev=b<a; q=shapely.ops.substring(l,min(a,b),max(a,b),normalized=True); c=np.array(q.coords)
        if len(c)<2: continue
        if rev:c=c[::-1]
        pts+=list(c)
        if s['ow']==0 and not s.get('rb'): tw.append(LineString(c))
    # drop near-duplicate joints then smooth
    p=dedupe(pts); p=resamp(smooth(p,6),2.0); f=gaussian_filter(p,[1.4,0],mode='nearest'); f[0]=p[0];f[-1]=p[-1]; U=unary_union([q.buffer(2.5,cap_style=2) for q in tw]) if tw else None
    TW.append([int(U is not None and U.contains(Point(q))) for q in f]); return f
TW=[]
RSEQ=[1940,1954,2071,2055,4152,2065,1927,2432,2555,2556,910,1004,2473,2449,1940,1963,1974,1671,1865,1869,1876,2455,2449,1895,1940]
main=chain(RSEQ)
PA=[main]
for sq in([1960,1941,1896,2464,2472,2481,1005],[1864,1950,2040,2051,2052,4152],[2512,2433,1908,1928,4149,4145],[2453,2454,1877,1867,1866,1865],[1909,1927],[4120,4145,2065,1927,2432],[1940,1963,2011,2014],[1865,1859,1857],[2524,2512],[2055,2071,1954,1963,2011,2014]):
    try:
        if sq==[1909,1927]: sq=[1920,1909,1928] if False else [1919,1909]
        PA.append(chain(sq))
    except Exception as e: log('skip',sq,e)
for k,p in enumerate(PA): log('yol',k,len(p),'tw',sum(TW[k]),[tuple(int(v) for v in p[i]) for i in range(0,len(p),max(1,len(p)//7))])
import re
# trafik çizgisi, güzergâhla aynı yönde gittiği yerde tam şeridin ortasına oturur (yalnız çıktıda; park etmiş araçların dizilişi değişmez)
def otur(p):
    d=np.zeros_like(p); n=len(p)
    for i in range(n):
        P0=Point(p[i]); s=route.project(P0); q=np.array(route.interpolate(s).coords[0]); o=np.hypot(*(q-p[i]))
        if o>2.4: continue
        t=np.array(route.interpolate(min(RL,s+1.5)).coords[0])-np.array(route.interpolate(max(0,s-1.5)).coords[0]); v=p[min(n-1,i+1)]-p[max(0,i-1)]
        if t@v/(np.hypot(*t)*np.hypot(*v)+1e-9)<.9: continue
        k=min(1,max(0,(2.4-o)/.8)); d[i]=(q-p[i])*k*k*(3-2*k)
    return p+gaussian_filter(d,[3.5,0],mode='nearest')
PO=[otur(p) for p in PA]
paths=[dict(p=np.round(p,2).ravel().tolist(),w=re.sub(r'(?<!1)1{1,9}(?!1)',lambda m:'0'*len(m[0]),''.join(map(str,t)))) for p,t in zip(PO,TW)]   # 20 m'den kısa iki yönlü işareti hatalıdır
log('paths',[len(p) for p in PA])
# extra parked cars on other carriageways and side streets, clear of every traffic lane and junction
plines=[LineString(p) for p in PA]; pkP=[Point(q[:2]) for q in parked]; random.seed(77); n1=0
def serit_bos(z):
    P0=Point(z)
    for l,tw in zip(plines,TW):
        if l.distance(P0)>7: continue
        d=l.project(P0); a=l.interpolate(max(0,d-1)); b=l.interpolate(min(l.length,d+1)); th=math.atan2(b.y-a.y,b.x-a.x); c=l.interpolate(d); o=(z[0]-c.x)*math.sin(th)-(z[1]-c.y)*math.cos(th)
        if any(abs(o-x)<2.35 for x in ([2.1] if tw[min(len(tw)-1,int(d/2))] else [-2.9,.1])): return False
    return True
as3=prep(ilkE.buffer(.35)); kenar_=ilkE.boundary
for s in ground_use:
    if s['rb'] or s['cls'] in('motorway','trunk') or s['name']=='Küçük Halkalı Caddesi': continue
    l=LineString(s['p2']); 
    if l.distance(route)>150 or l.length<30: continue
    big=s['cls'] in MAJ; bos=kesisen(s); yan=[1] if s['ow'] else [1,-1]; p=np.array(s['p2'] if s['ow']>=0 else s['p2'][::-1]); q=resamp(p,6.6); n=normals(q)
    if s['W']<5.6: continue
    for y in yan:
        for k in range(1,len(q)-1):
            if random.random()>(.3 if big else .5): continue
            z=q[k]+n[k]*y*(s['W']/2-1.12); P0=Point(z)
            if route.distance(P0)<(9 if big else 12) or bu.distance(P0)<2.2 or not bos(z,n[k]) or not serit_bos(z) or any(P0.distance(w)<5.7 for w in pkP): continue
            t=np.array([-n[k][1],n[k][0]]); koy=[z+t*a*2.3+n[k]*b*.92 for a in(-1,0,1) for b in(-1,1)]
            if not all(as3.contains(Point(c)) for c in koy) or kenar_.distance(P0)>1.7: continue      # kaldırım kenarı olmayan yere park edilmez
            th=math.atan2(-n[k][0]*-1,-n[k][1]) if False else math.atan2(n[k][0],-n[k][1]); 
            if y<0: th+=math.pi
            parked.append([*np.round(z,2).tolist(),round(th+random.uniform(-.025,.025),3),random.choice((1,1,1,2,2,2,0,3) if not big else (1,1,2,2,1,4)),random.randrange(8)]); pkP.append(P0); n1+=1
log('ek park',n1,'toplam',len(parked))
# people on the pavements near the route
n2=0; ppl=[Point(q[:2]) for q in people]
for _ in range(400):
    if n2>=34: break
    s_=random.uniform(150,RL-60); q,t,n=at(s_); d=off_edge(q,n,4,9)
    if d is None: continue
    z=q+n*(d+random.uniform(1.3,2.6)); P0=Point(z)
    if as2.contains(P0) or bu.distance(P0)<.7 or any(P0.distance(w)<25 for w in ppl) or not ok_side.contains(P0) or any(math.dist(z,w[:2])<1.3 for w in lamps+trees+signs): continue
    people.append([*np.round(z,2).tolist(),round(math.atan2(t[1],t[0])+random.choice((0,math.pi))+random.uniform(-.15,.15),2),random.randrange(6)]); ppl.append(P0); n2+=1
log('insan',len(people))
# bu kesimin levhaları gerçek yerlerine: rastgele dağıtılan insanlardan sonra
signs=[q for q in signs if not any(math.dist(q[:2],p_[:2])<.05 for p_ in _eskilev)]
putsign(1152,'50',o=6.9); putsign(1604,'yolcalisma',o=5.6); putsign(1620,'yolcalisma',o=5.6); putsign(1633,'30',o=5.6); putsign(1679.5,'mecburisol',o=.4)
# route positions are re-expressed on the driven centreline (carriageway centre)
ml=LineString(main); log('route len',route.length,'main',ml.length,'max dev %.1f'%max(Point(q).distance(ml) for q in rp))
# ---------- height grid
gx0,gy0,st=-1300,-1000,10; nx,ny=211,241
X,Y=np.meshgrid(gx0+np.arange(nx)*st,gy0+np.arange(ny)*st); H=hgt(np.c_[X.ravel(),Y.ravel()]).reshape(ny,nx); H=gaussian_filter(H,1.5)
def yer(x,y): return float(map_coordinates(H,[[(y-gy0)/st],[(x-gx0)/st]],order=1,mode='nearest')[0])      # oyundaki zemin yüksekliği
# Taşocağı köprüsü: batı ucunda 60 m'lik, doğu ucunda (sınav yolunun solunda) 79 m'lik rampa
a0=lvl_ranges(by[2600])[0][0]*KL.length-62; L_=np.r_[np.arange(a0,KP['l0'],8),np.linspace(KP['l0'],KP['l1'],17)]
def ramp(l):
    x=(l-a0)/60; f0=min(1,max(0,x)); f0=f0*f0*(3-2*f0); u=KP['l1']-l; m=KP['l1']-KP['l0']; c=14; k=1/(m-c); f1=0 if u<=0 else k*u*u/2/c if u<c else k*(u-c/2) if u<m-c else 1-k*(m-u)**2/2/c if u<m else 1; return min(f0,f1)
kq=np.array([kat(l,KP['o']) for l in L_]); decks.append(dict(p=np.round(kq,2).tolist(),z=[round(yer(*q)+.02+6.6*ramp(l),2) for q,l in zip(kq,L_)],w=KP['w'],k=4.0,o=1))
kw=KP['w']/2+.9; dl=[l for l in np.arange(KP['l0'],KP['l1']-3,4) if 6.6*ramp(l)<4.2]
hat=lambda P: [np.round(q,2).tolist() for q in P]
walls.append([hat([kat(dl[0],KP['o']-kw)]+[kat(l,KP['o']+kw) for l in dl]+[kat(dl[-1],KP['o']-kw)]+[kat(l,KP['o']-kw) for l in dl[::-1]]),4,9])      # 9: görünmez engel, gövdeyi köprü çizer
walls.append([hat([kat(l,-4.0) for l in np.arange(KP['l1']+4,KL.length-9,6)]+[at(s)[0]-at(s)[2]*5.25 for s in np.arange(2424,2466,7)]),.8,4])      # iki yön arasında bariyer
# Taşocağı ayrımındaki kol (ilk köprü): yolumuzun sağında dolu gövdeyle yükselir, istinat duvarı bitince üstümüzden geçer; refüjde üç kolon
K0=decks[0]; kp=np.array(K0['p']); kn=normals(kp); m_=0
while m_+1<len(kp) and Point(kp[m_+1]-kn[m_+1]*4.4).distance(route)>5.9: m_+=1
ic=[kp[i]-kn[i]*4.52 for i in range(m_+1)]; yk=[K0['z'][i]-yer(*ic[i])+.95 for i in range(m_+1)]
walls.append([[[*np.round(q,2).tolist(),round(h,2)] for q,h in zip(ic,yk) if h>1.05],1.0,6]); alan_=LineString(kp).buffer(3.7,cap_style=2)
K0.update(n=1,m=m_,c=[np.round(G(s,o),2).tolist() for s,o in((2852.5,-7.1),(2859,-7.1),(2865.5,-7.1),(2879,-21.2),(2885.5,-21.2)) if alan_.contains(Point(G(s,o)))]); log('kol: dolu gövde',m_,'s',round(route.project(Point(kp[m_]))),'kolon',len(K0['c']))
ky=[K0['z'][i]-yer(*kp[i]) for i in range(len(kp))]; ks=max(i for i in range(len(kp)) if ky[i]>2.6)+1
for y_ in(-1,1):                 # rampanın gövdesine yandan girilmesin
    for r_ in(range(1,m_+1),range(ks,len(kp)-1)): walls.append([[np.round(kp[i]+kn[i]*y_*4.3,2).tolist() for i in r_],1,9])
walls.append([[[*np.round(G(s,o),2).tolist(),h] for s,o,h in((2830,-5.7,1.3),(2839,-5.8,2.1),(2849.5,-6.1,4.4))],1.3,6])
yastik=[[*np.round(G(2703.8,6.9),2).tolist(),round(math.atan2(-at(2704)[1][1],-at(2704)[1][0]),3)]]; putsign(2709.5,'catal',o=6.9,h=1.55)
# karşı yolun dışındaki ağaç ve direkler yeni eksenle birlikte kayar
yE=[LineString(eski[i][0]) for i in(2527,2557)]; yY=[LineString(yol1[i]) for i in(2527,2557)]; dolu_=prep(asphalt.buffer(.8))
for q in trees+lamps:
    z,o,n=konum(q[:2])
    if not 2510<z<3040 or not -30<o<-4: continue
    e,y=[[x for x in (kesit(l,z,-26,-3) for l in L) if x is not None] for L in(yE,yY)]
    if e and y and o<max(e)-3:
        q[:2]=np.round(np.array(q[:2])+n*(max(y)-max(e)),2).tolist()
        if dolu_.contains(Point(q[:2])): q[0]=1e6
trees=[q for q in trees if q[0]<1e5 and not (lambda z:2700<z[0]<2836 and 4<z[1]<14)(konum(q[:2]))]; lamps=[q for q in lamps if q[0]<1e5]
for s in np.arange(2889,2962,9): trees.append([*np.round(G(float(s),-7.1),2).tolist(),int(s)%2,.72])
# yeni asfaltın ve köprülerin altında kalanları ayıkla; köprü rampası boyunca refüje selvi dik
yeniA=prep(asphalt.difference(asphalt0.buffer(.05)).buffer(1.1)); alt=[LineString(d['p']).buffer(d['w']/2+1.9,cap_style=2) for d in decks]; altP=[prep(g) for g in alt]
temiz=lambda L: [q for q in L if not yeniA.contains(Point(q[:2])) and not any(g.contains(Point(q[:2])) for g in altP)]
say=[len(trees),len(lamps),len(signs),len(people)]; trees=temiz(trees); lamps=temiz(lamps); signs=temiz(signs); people=[q for q in people if not yeniA.contains(Point(q[:2])) and not 2690<route.project(Point(q[:2]))<2850]; log('ayıklanan ağaç, lamba, levha, insan',[a-len(b) for a,b in zip(say,(trees,lamps,signs,people))])
for s,o,b in((2341.5,5.85,.92),(2348,5.8,1.0),(2354.5,5.75,.88),(2361,5.6,.8)): q,t,n=at(s); trees.append([*np.round(q-n*o,2).tolist(),3,b])
hb=map_coordinates(H,[(np.array([p[0].centroid.y for p in B])-gy0)/st,(np.array([p[0].centroid.x for p in B])-gx0)/st],order=1,mode='nearest')
bl=[]
for (p,fl,stl,D),h in zip(B,hb):
    c=np.array(p.exterior.coords)[:-1]; bl.append(dict(p=np.round(c,2).ravel().tolist(),f=int(fl),s=stl,d=int(D)))
# ---------- videodaki park düzeni: 4180-4320 arası sağ şerit boş, araçlar 4325-4455 arasındaki cepte durur
def yan(q): z,o,_=konum(q[:2]); return z,o
# aynı cadde sınavın başlangıcı (158 = 4368 = 6417) ve bitişidir (6430 = 4381): 4350-4402 arası boş kalır
RP=shapely.ops.substring(route,4150,4480)
def yer3(q): s=4150+RP.project(Point(q[:2])); p,t,n=at(s); return s,float((np.array(q[:2])-p)@n)
sag=[(yer3(q),q) for q in parked]; sag=[(s,q) for (s,o),q in sag if 2.4<o<4.8 and RP.distance(Point(q[:2]))<5]
tut=[min(sag,key=lambda x:abs(x[0]-u))[1] for u in(4229,4262)]; tas=[q for s,q in sag if s<4286 and q not in tut]; parked=[q for q in parked if q not in tas]
for k,s in enumerate((4338.6,4423.2,4437.2,4451.2)):
    if any(abs(yer3(q)[0]-s)<5.6 and 2.4<yer3(q)[1]<4.8 for q in parked): log('yer dolu',s); continue
    q0=tas[k%len(tas)]; p,t,n=at(s); parked.append([*np.round(p+n*3.55,2).tolist(),round(math.atan2(t[1],t[0])+(.012 if k%2 else -.015),3),q0[3] if q0[3]!=3 else 2,q0[4]])
log('4180-4460 park',sorted(round(yer3(q)[0]) for q in parked if RP.distance(Point(q[:2]))<5 and yer3(q)[1]>2.4))
# yol çalışması boyunca karşı yönde kenarda araç durmaz; yolun yeni yüzeyinde ya da kaldırımında kalanlar da kalkar
_yA=prep(asphalt.buffer(-.2)); parked=[q for q in parked if not (1646<yan(q)[0]<2250 and sinir(yan(q)[0])-4.9<yan(q)[1]<-5) and not (1180<yan(q)[0]<1310 and 4<yan(q)[1]<10) and not (1255<yan(q)[0]<1330 and -17<yan(q)[1]<-12) and not (1660<yan(q)[0]<2190 and -6<yan(q)[1]<30)]
for s,o,tip,renk in(): p,t,n=at(s); parked.append([*np.round(p+n*o,2).tolist(),round(math.atan2(t[1],t[0]),3),tip,renk])
_yB=prep(asphalt.buffer(.7)); trees=[q for q in trees if not(1100<konum(q[:2])[0]<2200 and _yB.contains(Point(q[:2])))]
for q in trees:                  # korkuluğun arkasında ağaç sırası yok, çalı var
    z,o,n=konum(q[:2])
    if 2304<z<2492 and 4<o<9: q[2]=4; q[:2]=np.round(np.array(q[:2])+n*(5.5+(z*7.3)%2.6-o),2).tolist()
wk=[LineString([c[:2] for c in w[0]]) for w in walls if len(w[0])>1 and w[2] in(0,1,2,3,5)]; trees=[q for q in trees if q[0]<1e5 and not (route.distance(Point(q[:2]))<22 and min(w.distance(Point(q[:2])) for w in wk)<.7)]
# ---------- Oğuzhan Sokak sınav alanının çevresi (sokak görüntülerinden): park eden araçlar, köşe duvarı, selvi sırası, direkler, ot kaplı yamaç, tel örgü, barakalar
def icD(q,a,b,c,e): s,o=konumD(q); return a<s<b and c<o<e
yonT,yonN=math.atan2(OT[1],OT[0]),math.atan2(-ON[1],-ON[0])      # güneye (yol boyunca) ve bordürden yola bakış
parked=[q for q in parked if not icD(q,520,640,.8,16) and not icD(q,640,752,1.5,16) and not (585<konum(q[:2])[0]<606 and 2<konum(q[:2])[1]<5)]
def aracD(s,o,th,tip,renk): parked.append([*np.round(Od(s,o),2).tolist(),round(th,3),tip,renk])
_y=(LP['ic']+LP['om'])/2
aracD(LS[0]+1.95,LP['om']+2.45,yonN+.02,1,1); aracD(LS[1]+1.85,LP['om']+2.6,yonN-.015,0,0)      # ilk iki istasyon dolu
aracD(590.2,KK-1.16,yonT+.01,1,0); aracD(583.4,KK-1.32,yonT,4,5); aracD(575.0,KK-1.45,yonT-.012,3,0); aracD(565.6,KK-1.5,yonT,3,5); aracD(556.4,KK-1.45,yonT+.01,3,3); aracD(547.6,KK-1.5,yonT,3,4)
_k=[G(s,float(np.interp(s,(604,614,632),(-8,-7.9,-7.4)))) for s in np.arange(604.5,632.1,2.75)]; log('köşe duvarı bordüre en yakın %.2f m'%min(asphalt.distance(Point(q)) for q in _k))
walls.append([[np.round(q,2).tolist() for q in _k],1.9,5])      # beyaz duvar köşeyi döner, sarı duvara bağlanır
_bos=prep(unary_union([asphalt.buffer(1.4),bu.buffer(1.5)])); random.seed(620); n3=0
for s in np.arange(606,772,2.05):      # duvarın arkasında sık çam sırası, arada tek tük selvi [.., boy çarpanı]
    o=-9.5 if s>632 else -10.4; z=Od(s+random.uniform(-.4,.4),o-random.uniform(0,.7)) if s>640 else G(s,o-random.uniform(0,1.6)); ince=random.random()<.16
    if _bos.contains(Point(z)) or (s<634 and random.random()<.35): continue
    trees.append([*np.round(z,2).tolist(),3,*((round(random.uniform(1.15,1.45),2),1) if ince else (round(random.uniform(2.0,2.6),2),round(random.uniform(.42,.56),2)))]); n3+=1
def lambaD(s,o,a): lamps.append([*np.round(Od(s,o),2).tolist(),round(a,3)])
for s in(610.0,641.5,673.0,704.5,735.5): lambaD(s,KK+.5,yonN)
for s in(654.0,681.0,708.0,738.0): lambaD(s,-5.4,yonN+math.pi)
for s in(556.0,558.4,560.8): q_,t_,n_=at(s); posts.append([*np.round(q_+n_*5.15,2).tolist(),0])      # kavşaktan önce sağ kaldırımın kenarındaki direkler
for a,b in((548,564),(570,588)): walls.append([[np.round(G(s,7.5),2).tolist() for s in np.linspace(a,b,4)],3.0,8])      # beyaz pano perde
SEV=dict(s0=538,adim=3,o=KK+2.05); _sv=lambda s: float(np.interp(s,(538,546,575,596,612,626,638,647,655,662),(0,1.2,1.6,1.75,2.0,3.1,4.1,3.7,1.7,0)))
sev=dict(p=np.round(Od(SEV['s0'],SEV['o']),2).tolist(),t=np.round(OT,5).tolist(),n=np.round(ON,5).tolist(),adim=3,h=[round(_sv(s),2) for s in np.arange(538,662.1,3)])
walls.append([[np.round(Od(s,KK+2.7),2).tolist() for s in np.arange(541,642,10)],2,9])      # yamacın dibi: görünmez engel
walls.append([[np.round(Od(s,KK+2.1),2).tolist() for s in np.arange(637,770,7)],1.9,7])      # tel örgü
for s,o,k,b in((545,9.5,4,1.3),(553,17.5,0,.8),(566,19,2,.95),(579,18,4,1.5),(586,20,0,.85),(601,19.5,4,1.4),(616.5,18.2,2,1.0),(623,20.5,0,.9),(634,22,4,1.7),(641,20.5,4,1.5),(650,17.5,4,1.2),(662.5,15.6,2,.62),(671,15.4,4,1.3),(689,15.8,0,.7),(696,16.6,2,.85),(701.5,16.2,0,.78),(708,17,2,.8),(716,16.4,4,1.5),(729,16.2,2,.7),(742,16.8,0,.75)): trees.append([*np.round(Od(s,o),2).tolist(),k,b])
trees=[q for q in trees if not _bos.contains(Point(q[:2])) or not icD(q,536,760,8,24)]
people+=[[*np.round(Od(661.8,KK+1.05),2).tolist(),round(yonN+.5,2),2],[*np.round(Od(605.0,KK+1.0),2).tolist(),round(yonN-.4,2),3]]
for q in people:                          # durağın arka camına denk gelenler durağın önünde beklesin
    for sx,sy,r in stops:
        c,s=math.cos(r),math.sin(r); u=(q[0]-sx)*c+(q[1]-sy)*s; v=(q[1]-sy)*c-(q[0]-sx)*s
        if abs(u)<1.3 and abs(v)<2.3: u,v=.3 if v<0 else .1,v*.75; q[0]=round(float(sx+u*c-v*s),2); q[1]=round(float(sy+u*s+v*c),2); q[2]=round(float(r+(.25 if v<0 else -.5)),2)
baraka=[[*np.round(Od(679,27.5),2).tolist(),round(yonT,3),27,10.5,3.3],[*np.round(Od(655.5,33),2).tolist(),round(yonT+.05,3),12,7,2.9],[*np.round(Od(664.6,18.8),2).tolist(),round(yonT,3),1.6,1.6,2.35]]      # beyaz depolar ve bekçi kulübesi
plaka=[[*np.round(Od(s,o),2).tolist(),round(a,3)] for s,o,a in((610.0,KK+.42,yonN),(641.5,KK+.42,yonN),(654.0,-5.32,yonN+math.pi))]; mobese=np.round(Od(619.2,KK+.75),2).tolist()
walls.append([[np.round(Od(619.1,KK+.7),2).tolist(),np.round(Od(619.3,KK+.8),2).tolist()],2,9]); log('sınav alanı: selvi',n3,'duba',len(posts),'koni',len(cones))
# şantiye: toprak yüzey, iş makinesi, su bariyerleri, toprak yığınları, sarı yön tablosu [tür, x, y, yön, ölçü...]
def esya(tur,s,o,a=0,*ek): p,t,n=at(s); return [tur,*np.round(p+n*o,2).tolist(),round(math.atan2(t[1],t[0])+a,3),*ek]
santiye=dict(zemin=[1690,2158,-4.5,4.5],esya=[esya('bariyer',1677.2,-2.4,.55,0),esya('bariyer',1678.7,-.9,.75,1),esya('bariyer',1680.4,2.2,.4,0),esya('bariyer',1681.4,3.7,.3,1),esya('tablo',1682.4,.9,.25),esya('kazici',1704,.6,math.pi-.25),
 *[esya('yigin',s,o,0,a,b) for s,o,a,b in((1697,-2.4,1.9,1.0),(1699,2.9,2.3,1.25),(1748,-1.6,2.6,1.4),(1772,1.8,2.9,1.5),(1836,.4,2.6,1.3),(1902,1.4,2.8,1.45),(1974,-1.2,2.5,1.3),(2046,1.6,2.9,1.5),(2118,-.8,2.4,1.2),(2148,1.9,2.2,1.1))],
 esya('bariyer',2168.6,-2.6,-.35,0),esya('bariyer',2172.8,-.6,-.4,1),esya('bariyer',2177.4,1.5,-.4,0),esya('bariyer',2181.6,3.4,-.4,1)])
santiye['toprak']=[[s,round(ick(s)+.27,2),-5.34] for s in range(1745,1800)]      # refüjde kazılmış toprak şerit
log('toprak şerit',len(santiye['toprak']),santiye['toprak'][:2],santiye['toprak'][-1])
lamps=[q for q in lamps if not any(math.dist(q[:2],e[1:3])<2.5 for e in santiye['esya'])]
# üst üste binen park hâlindeki araçlar (aynı cadde üç kez geçildiği için iki dizi çakışabiliyor)
BY=[(2.03,.87),(2.28,.89),(2.2,.91),(3.9,1.15),(3.0,1.02),(2.28,.89),(5.4,1.25)]
def kutu_(q): c,s=math.cos(q[2]),math.sin(q[2]); a,b=BY[q[3]]; a+=.25; return Polygon([(q[0]+c*x-s*y,q[1]+s*x+c*y) for x,y in((a,b),(a,-b),(-a,-b),(-a,b))])
KT_=[kutu_(q) for q in parked]; TT_=STRtree(KT_); at_=set()
for i,k in enumerate(KT_):
    for j in TT_.query(k,predicate='intersects'):
        if j<i and j not in at_: at_.add(i); break
log('üst üste park',len(at_),[tuple(round(v) for v in yan(parked[i])) for i in sorted(at_)][:20]); parked=[q for i,q in enumerate(parked) if i not in at_]
# ---------- trafik yolları (çıktı): yol çalışmasında ana akım karşı yola kayar; ucu yolun ortasında biten yollar devam eder, araç uçta kaybolmaz
def kaydir(p):
    r=p.copy()
    for i,q in enumerate(p):
        z,o,n=konum(q)
        if abs(o)<1.2 and GEC[0][0]<z<GEC[-1][0]: r[i]=q+n*(gecis(z)-.1)
    return r
KALAN=[(214,1),(454,1),(496,-1)]      # Küçük Halkalı Caddesi ve Oğuzhan Sokak: yol boyunda kalan araçlar (güzergâh metresi, yan)
_yk=[(k,*yan(q)) for k,q in enumerate(parked)]; _yk=[(k,s,o) for k,s,o in _yk if 150<s<812 and abs(o)<6 and s<610 or 740<s<812 and abs(o)<6]; _tut={min(_yk,key=lambda z:abs(z[1]-s)+(99 if z[2]*y_<0 else 0))[0] for s,y_ in KALAN}
parked=[q for k,q in enumerate(parked) if k in _tut or k not in {z[0] for z in _yk}]; log('L parka giden yolda kalkan araç',len(_yk)-len(_tut),'kalan',len(_tut))
parked=[q for q in parked if not (950<yan(q)[0]<965 and 2.4<yan(q)[1]<4.8)]      # Ordu Caddesi'nde sağa dönüş şeridini kapatan minibüs
# Ordu Caddesi'nin karşı kenarı: duran araçlar en az 22 m arayla
_o=sorted((yan(q)[0],k) for k,q in enumerate(parked) if 800<yan(q)[0]<1030 and -19<yan(q)[1]<-10); _s=-99; _at=set()
for s,k in _o:
    if s-_s<22: _at.add(k)
    else: _s=s
parked=[q for k,q in enumerate(parked) if k not in _at]; log('Ordu Caddesi karşı kenar: kalkan araç',len(_at),'kalan',len(_o)-len(_at))
_n=len(TW); PO[1]=otur(chain([1960,1941,1896,2464,2472,2481,1005,1002])); PO[8]=otur(chain([1865,1859,1857,1873,1876])); TW[1],TW[8]=TW[_n],TW[_n+1]
i6=next(i for i,q in enumerate(PO[6]) if abs(konum(q)[1])<1 and 1300<konum(q)[0]<2020 and konum(q)[0]>1544); PO[6]=PO[6][:i6]; TW[6]=TW[6][:i6]
PO[0]=kaydir(PO[0]); PO[6]=kaydir(PO[6])
# 2660. Sokak ışığı: sola dönen (yol 5) ve geri dönen (yol 11) araçlar yan şeritten çıkar, ana yolun önünden geçer. Yol 2 ayrımdan önce biter, devamı ana yol ya da yan şerittir
k2=[konum(q)[:2] for q in PO[2]]; iu=next(i for i,(z,o) in enumerate(k2) if 1134<z<1138 and abs(o)<1); iv=next(i for i,(z,o) in enumerate(k2) if i>iu and o<-9 and z<1268)
YO=6.3; _yo=PchipInterpolator((1116,1150,1180,1206,1236,1256,1290),(0,0,2.9,4.6,5.1,YO,YO)); giris=[G(s,float(_yo(s))) for s in np.arange(1118,ISIK2-.9,2)]
SK=np.array(by[2096]['p2']); SK=SK if by[2096]['p2'][0][0]>by[2096]['p2'][-1][0] else SK[::-1]; SK=np.array(resamp(SK,2.0))
_c=konum(SK[0]); log('2660. Sokak ucu',[round(v,1) for v in _c[:2]],SK[0].round(1).tolist(),SK[-1].round(1).tolist())
r_=8.6; s_=1292.6-r_; don5=[G(s_+r_*math.sin(f),YO-r_+r_*math.cos(f)) for f in np.linspace(0,math.pi/2,10)]
PO[5]=resamp(np.array([*giris,*don5,*[q for q in SK if -226<konum(q)[1]<-13]]),2.0); _u=len(resamp(np.array([*giris,*don5]),2.0)); TW[5]=[0]*(_u+5)+[1]*(len(PO[5])-_u-5)
r_=(YO+10.3)/2; s_=ISIK2-.4; don11=[G(s_+r_*math.sin(f),YO-r_+r_*math.cos(f)) for f in np.linspace(0,math.pi,16)]
yeni=resamp(np.array([*giris,*don11,*PO[2][iv:]]),2.0); bas=len(yeni)-len(PO[2])+iv; PO.append(yeni); TW=list(TW)[:len(PO)-1]; TW.append(([0]*max(0,bas)+list(TW[2][iv:])+[0]*9)[:len(yeni)]); PO[2]=PO[2][:iu+1]; TW[2]=TW[2][:iu+1]
# göbekten geçen trafik yolları yeni halkaya oturur: giriş ve çıkış en yumuşak eğriyle, içeride dış şeridin ortası
def halka4(p,w,R=24.6):
    c=np.array(R4['c']); w=list(w)+[0]*(len(p)-len(w)); r=np.hypot(*(p-c).T); I=np.where(r<33)[0]
    for a in reversed([x for x in np.split(I,np.where(np.diff(I)>1)[0]+1) if len(x)]):
        i0,i1=a[0],a[-1]; ac=np.unwrap(np.arctan2(*(p[i0:i1+1]-c).T[::-1]))
        if i0<8 or i1>len(p)-9 or ac[-1]-ac[0]<1.2: continue      # halkada başlayan ya da biten uç; ilk sağdan çıkan
        while r[i0]<38: i0-=1
        while r[i1]<38: i1+=1
        ac=np.unwrap(np.arctan2(*(p[i0:i1+1]-c).T[::-1])); yon=lambda i: (p[i+1]-p[i-1])/np.hypot(*(p[i+1]-p[i-1])); hal=lambda f: c+R*np.array([math.cos(f),math.sin(f)]); teg=lambda f: np.array([-math.sin(f),math.cos(f)])
        def egri(a,ta,b,tb):
            d=.38*np.hypot(*(b-a)); u=np.linspace(0,1,33)[:,None]; q=(1-u)**3*a+3*(1-u)**2*u*(a+ta*d)+3*(1-u)*u*u*(b-tb*d)+u**3*b; v=np.diff(q,axis=0); l=np.hypot(*v.T); k=np.abs(np.diff(np.unwrap(np.arctan2(v[:,1],v[:,0]))))/((l[1:]+l[:-1])/2); return q,k.max()+(1 if np.hypot(*(q-c).T).min()<R-1 else 0)
        g=min((egri(p[i0],yon(i0),hal(f),teg(f))[::-1]+(f,) for f in np.arange(ac[0]+.1,ac[0]+1.6,.05)),key=lambda z:z[0]); x=min((egri(hal(f),teg(f),p[i1],yon(i1))[::-1]+(f,) for f in np.arange(ac[-1]-1.6,ac[-1]-.05,.05)),key=lambda z:z[0])
        y=resamp(np.array([*g[1],*[hal(f) for f in np.arange(g[2]+.05,x[2]-.02,.05)],*x[1]]),2.0); log('halka4: giriş %.0f° çıkış %.0f° eğrilik %.3f %.3f nokta %d -> %d'%(math.degrees(g[2]),math.degrees(x[2]),g[0],x[0],i1-i0+1,len(y))); p=np.array([*p[:i0],*y,*p[i1+1:]]); w=w[:i0]+[w[i0]]*len(y)+w[i1+1:]
    return p,w
TW=list(TW)
for _k in range(len(PO)): PO[_k],TW[_k]=halka4(np.array(PO[_k]),TW[_k])
paths=[dict(p=np.round(p,2).ravel().tolist(),w=re.sub(r'(?<!1)1{1,9}(?!1)',lambda m:'0'*len(m[0]),''.join(map(str,t)))) for p,t in zip(PO,TW)]
_iki=[(s,LineString(s['p2'])) for s in ground_use if s.get('nl')==2 and not s['rb']]; _iT=STRtree([l for _,l in _iki]); log('iki şeritli tek yönlü yollar',sorted({(s['name'] or '-',s['cls'],s['W']) for s,_ in _iki}))
def ikili(p,w):
    out=list(w)
    for i,q in enumerate(p):
        if i>=len(out) or out[i]=='1': continue
        t_=p[min(len(p)-1,i+1)]-p[max(0,i-1)]
        for k in _iT.query(Point(q).buffer(2)):
            s,l=_iki[k]
            if l.distance(Point(q))>1.6: continue
            d=l.project(Point(q)); a,b=l.interpolate(max(0,d-1)),l.interpolate(min(l.length,d+1)); v=np.array([b.x-a.x,b.y-a.y]); c=abs(v@t_)/(np.hypot(*v)*np.hypot(*t_)+1e-9)
            if c>.93: out[i]='2'
    return ''.join(out)
for p,d in zip(PO,paths): d['w']=ikili(p,d['w'])
log('iki şeritte giden noktalar',[d['w'].count('2') for d in paths])
for k,p in enumerate(PO): z,o,_=konum(p[-1]); log('yol ucu',k,len(p),len(paths[k]['w']),'s %.0f o %.1f'%(z,o))
# kesişen kenar çizgilerinin taşan uçlarını kesişme noktasında bitir
def ucbudama(lim=3.6):
    K=[i for i,m in enumerate(mk) if not isinstance(m[0],str) and abs(m[4]-.14)<1e-6]; L=[LineString([mk[i][:2],mk[i][2:4]]) for i in K]; T=STRtree(L); n=0
    for a in range(len(K)):
        for b in T.query(L[a]):
            if b<=a: continue
            la,lb=LineString([mk[K[a]][:2],mk[K[a]][2:4]]),LineString([mk[K[b]][:2],mk[K[b]][2:4]]); q=la.intersection(lb)
            if q.geom_type!='Point' : continue
            for i,l in ((K[a],la),(K[b],lb)):
                d=l.project(q); r=l.length-d
                if min(d,r)<.02 or min(d,r)>lim: continue
                n+=1
                if d<r: mk[i][0],mk[i][1]=q.x,q.y
                else: mk[i][2],mk[i][3]=q.x,q.y
    # kesişmeden sonra tek başına kalan kısa parçaları at
    return n
log('uç budama',ucbudama())
def rnd(m): return [m[0]]+[x if isinstance(x,(int,list)) else round(x,2) for x in m[1:]] if isinstance(m[0],str) else [round(float(x),2) for x in m[:5]]+[int(m[5])]
mainr=route
# lamba direğiyle üst üste gelen levha sürücüye doğru öne alınır; direk arkasında kalır
for g in signs:
    c_,s_=math.cos(g[2]),math.sin(g[2]); y_=[l for l in lamps if math.dist(l[:2],g[:2])<1.7]
    if y_: f_=max((l[0]-g[0])*c_+(l[1]-g[1])*s_ for l in y_)+1.5; g[0]=round(g[0]+c_*f_,2); g[1]=round(g[1]+s_*f_,2)
# ---------- tanınan yapılar: js/nirengi.js bunları tabanlarından kendisi kurar; göbek ve üniversite köşesinin ağaçları, duvarları fotoğraflardaki gibi
for i_,a_ in {32:'avm',452:'blok',453:'blok',456:'camKule',457:'neo',459:'cerceve',460:'kampus',461:'halka',462:'kizilBlok',464:'kizilKule',489:'beyazKule',492:'komurKule'}.items(): bl[i_].update(s='ozel',ad=a_)
# videolarda görünen yapılar (js/cadde.js): kat sayısı haritadan, haritada yoksa videodaki açılardan
for i_,(a_,f_) in {74:('balans',20),15:('lamelli',11),16:('delikIkiz',38),19:('delikli',31),20:('delikli',31),50:('delikli',42),5:('delikli',28),4:('delikli',15),24:('panjurlu',5),94:('ucCam',11),724:('silindir',34),275:('acikKule',25),271:('siyahOfis',10),467:('ikili',10),465:('seritKule',23),
 167:('ikizKule',25),168:('kavisli',8),170:('terasli',10),37:('terasKizil',4),521:('kucukBlok',27),763:('kucukBlok',21),494:('kucukBlok',16),516:('kucukBlok',8),520:('kucukBlok',8),163:('kucukBlok',10),522:('kucukBlok',2),233:('iskelet',8)}.items(): bl[i_].update(s='ozel',ad=a_,f=f_)
for i_,(s_,f_) in {14:('dark',8),21:('white',3),234:('dark',8),174:('dark',10),175:('dark',7),10:('white',4),11:('white',4),225:('grid',10),519:('blue',8),517:('frame',7),799:('orange',8),476:('grid',12),470:('glass',9),722:('white',4),723:('glass',5)}.items(): bl[i_].update(s=s_,f=f_)
def ekB(x,y,th,w,h_,s0,s1,**k): c_,s_=math.cos(th),math.sin(th); q=[[round(x+c_*u*w/2-s_*v*h_/2,1),round(y+s_*u*w/2+c_*v*h_/2,1)] for u,v in((-1,-1),(1,-1),(1,1),(-1,1))]; bl.append(dict(p=[v for a in q for v in a],s='ozel',d=round(min(math.dist(a,at(m)[0]) for a in q for m in range(s0,s1,4))),**k))
ekB(254,699.5,.46,20,15,3480,3640,f=4,ad='lokanta'); ekB(-122,279,-.18,27,20,3950,4300,f=8,ad='kucukBlok',no='ek1')              # haritada olmayan iki yapı: köşe lokantası, göbeğin güneyindeki beyaz blok
def yakinA(L): return [i for i,q in enumerate(trees) if any(math.dist(q[:2],p_)<.6 for p_ in L)]
cik=yakinA([(6.22,413.28),(-13.13,364.42),(-2.69,375.59),(-27.2,380.57),(-13.81,376.88),(-6.08,374.11),(-6.71,369.14),(-5.02,391.68),(-9.86,391.59),(-26.14,379.35),(-3.8,364.21),(-3.18,361.06),(-14.94,385.05),
 (122.51,360.32),(113.79,362.57),(96.25,366.96),(87.52,369.22),(78.72,371.18),(69.98,373.37),(61.2,375.36),(52.51,377.47),(27.29,384.95),(19.63,400.16),(28.44,403.93),(42.19,392.57),(84.49,382.38),(-15.06,413.53),(-1.89,425.49),(-39.39,407.26),(-56.99,408.21)]); log('köşede kaldırılan ağaç',len(cik)); trees=[q for i,q in enumerate(trees) if i not in cik]
trees+=[[x,y,5,b] for x,y,b in((-13.4,371.5,1.05),(-14.2,378.4,1.1),(-17.2,384.4,1),(-25.3,377.3,1.05),(-26.0,388.6,.95),(-20.6,389.8,1.05),(-28.6,381.8,1),(-21.2,364.6,.95),(-9.6,362.2,1.05),(-2.4,365.8,1),(2.2,372.4,.95),(-4.6,389.6,1),(3.4,382.8,.9),(28.2,390.6,.8))]                                        # göbekteki seyrek kızıl fidanlar
trees+=[[25.6,398.6,1,2.35],[29.4,403.4,0,2.2],[22.6,394.6,1,.85],[87.4,383.6,2,1.5],[94.5,376.6,0,1.7],[104.8,371.9,1,1.75],[113.6,369.4,0,1.7],[122.6,366.6,1,1.75],[84.6,371.6,1,1.0]]             # köşedeki büyük çınar, duvar arkasındaki ağaçlar
trees+=[[x,y,t_,b] for x,y,t_,b in((-66,409.9,0,1.15),(-58.2,410.4,1,1.1),(-50.4,412.6,0,1.2),(-43.2,416,1,1.15),(-36.6,420.6,0,1.2),(-30.6,426,1,1.05),(-26.6,432.8,0,1.2),(-23.4,440.4,0,1.15),(-20,448.4,1,1.1),(-3.2,437.6,0,1.05),(3.4,447.6,1,1))]                        # turuncu blokların önündeki sıra
trees+=[[x,y,4,b] for x,y,b in((29.2,370.9,.42),(31.4,369.6,.36),(34.6,370.9,.55),(38.4,369.4,.4),(41.2,370.2,.62),(43.6,369.2,.5),(49.5,368.6,.45),(54,367.9,.38))]                                 # ayrım adasındaki güller
walls=[w for w in walls if math.dist(w[0][0][:2],(-1.37,429.86))>1]
for w in walls:
    if math.dist(w[0][0][:2],(-45.11,368.28))<1: w[2]=10                                                                    # yapım alanının mavi sac perdesi
def Gx(s,o): q,t,n=at(s); q=q+n*o; return [round(float(q[0]),2),round(float(q[1]),2)]
walls+=[[[[33.6,394.7],[32.1,394.1],[35.4,386.4],[36.9,386.8],[51.4,380.5],*[Gx(s_,7.9) for s_ in range(5925,5829,-8)]],2.6,9],[[[31.2,395.8],[26.2,400.2],[22.8,409],[24.2,421]],2.7,9],[[Gx(s_,7.9) for s_ in range(5829,5770,-10)],1.8,7]]
engel=[[25.4,371,.09],[-43.3,384.5,.09],[3.2,409.6,.05],[-12.5,396.3,.6],[-23,370,1.6]]
# ---- Küçük Halkalı Caddesi'nin başı: videodaki bahçe duvarları, tel örgü ve ağaçlar; yan sokak ağızları açık
for i_,s_ in {749:'blue',747:'glass',528:'white',529:'blue',527:'white',750:'blue'}.items(): bl[i_]['s']=s_
bl[749]['f']=5
for a_,b_,o_,h_,k_ in((292,344,-8.2,2,1),(352,362,-8.2,2.1,0),(377,405,-8.2,2.1,0),(411,463,-8.2,1.9,5),(292,335,8,2.4,1),(343,399,8,1.6,0),(343,399,8.35,2.7,7),(435,452,8,1.3,5),(435,452,8.35,2.7,7)): walls.append([[Gx(s_,o_) for s_ in [*range(a_,b_,12),b_]],h_,k_])
trees+=[[*Gx(s_,6.7+.2*(i_%2)),1,round(.78+.06*(i_*5%4),2)] for i_,s_ in enumerate((347,357,367,377,391,438,448))]+[[*Gx(s_,o_),t_,b_] for s_,o_,t_,b_ in((294,10.6,0,1.05),(303,11.2,2,1.2),(312,10.5,1,1.1),(321,11.4,0,1.0),(330,10.6,2,1.15),(458,10.6,0,1.1),(468,11.3,1,1.0),(479,10.7,2,1.25),(490,11.2,0,1.05),(300,-10.6,2,1.05),(318,-10.9,1,.85),(336,-10.6,2,1.1),(384,-10.7,0,.85),(398,-10.9,2,1.0),(420,-10.6,1,.95),(436,-11,0,1.0),(452,-10.7,2,1.1))]
# ---- Dilmenler göbeği ve çevresi (kullanıcının üç sokak görüntüsü, Eylül 2025; yapılar js/dilmenler.js'te). Kuzeydeki yol metro şantiyesiyle kapalı
C4=(424.3,274.9); uz4=lambda q: math.dist(q[:2],C4); rk=lambda a,r: [round(C4[0]+r*math.cos(math.radians(a)),2),round(C4[1]+r*math.sin(math.radians(a)),2)]
def dort(x,y,th,w,h_): c_,s_=math.cos(th),math.sin(th); return [v for u,k_ in((-1,-1),(1,-1),(1,1),(-1,1)) for v in (round(x+c_*u*w/2-s_*k_*h_/2,1),round(y+s_*u*w/2+c_*k_*h_/2,1))]
for i_,k_ in {476:dict(ad='plaza',f=9,p=[347,322.7,388.6,314.3,395.4,347.5,353.8,356]),477:dict(ad='beyazIzgara',f=9),470:dict(ad='kivrik',f=9,p=[330.3,372.7,276.3,382.9,273.8,366.5,283.1,364.4,284,361.8,300.2,358.5,303.1,357,304.8,355,305.9,352,305.9,347.8,304.1,335.2,306.4,332.9,322.5,330.6]),467:dict(ad='ucParca',f=8),475:dict(ad='kabin',f=2,p=[426,311.8,441,309.2,442,315.1,427,317.7]),
  468:dict(ad='iskele',f=10,p=[112,291,150,288,153,324,115,332],d=22),469:dict(ad='arduvaz',f=11,p=[146,226,177,219,182,241,151,248],d=80),521:dict(ad='mavili',f=21,p=dort(443,600,-.52,17.5,29)),724:dict(f=46)}.items(): bl[i_].update(s='ozel',**k_)
ekB(466,338,.3,11.5,9,5490,5540,f=2,ad='ev'); ekB(443,364,-.05,20,9.5,5490,5560,f=1,ad='barinak')
def kapali(m): x,y=((m[0]+m[2])/2,(m[1]+m[3])/2) if not isinstance(m[0],str) else m[1:3] if m[0]=='A' else m[1][0]; return 409<x<452 and 297.5<y<352 and uz4((x,y))>25.5
mk=[m for m in mk if not kapali(m)]
for a_ in range(100): mk.append([*rk(a_*3.6,19.05),*rk(a_*3.6+3.6,19.05),.13,0])      # adanın çevresindeki kenar çizgisi
for a_ in range(10): mk.append([*rk(-14+a_*2.75,23.1),*rk(-11.25+a_*2.75,23.1),.16,0])  # doğu yanda iki şeridi ayıran dolu çizgi
signs=[q for q in signs if not(q[3]=='sagdangit' and uz4(q)<40)]+[[*rk(a_,17.55),th_,'sagdangit',1.7] for a_,th_ in((107,1.66),(34,-.14),(-62,-1.9),(205,2.9))]+[[423.7,240.3,-2.12,'sagdangit',1.9]]
parked=[q for q in parked if not(427<q[0]<458 and 297<q[1]<386)]+[[399.9,308.9,2.76,1,1],[400.9,311.3,2.78,0,1],[402,313.7,2.75,1,5],[409,318.6,2.5,2,1]]
_xy=np.array([q[:2] for q in parked]); _n=0                                     # yan yana aynı tip ve renkte araç kalmasın (sınav alanı dışında)
for i,q in enumerate(parked):
    if 560<yan(q)[0]<780 and abs(yan(q)[1])<20: continue
    if any(parked[j][3:]==q[3:] for j in np.flatnonzero(np.hypot(*(_xy-_xy[i]).T)<9) if j!=i): parked[i]=[*q[:4],(q[4]+3)%8]; _n+=1
parked=[q for q in parked if math.hypot(q[0]+601.6,q[1]+325.65)>1]                    # 1145. metredeki yaya geçidinin önünü kapatan araç
log('rengi değişen duran araç',_n)
lamps=[[401.3,300.8,q[2]] if math.dist(q[:2],(407.9,302.2))<1 else [451.3,312.4,q[2]] if math.dist(q[:2],(451.84,291.46))<1 else q for q in lamps]
trees=[q for q in trees if not(uz4(q)<21 or (386<q[0]<456 and 299<q[1]<350) or (388<q[0]<400 and 299<q[1]<303) or (345<q[0]<397 and 303.5<q[1]<357) or (462<q[0]<488 and 268<q[1]<283))]
trees+=[[x,y,t_,b] for x,y,t_,b in((408,311.9,2,.95),(429.2,310.5,2,1.12),(432.4,309.9,2,.98),(431,310.3,5,1.0),(417.5,324.5,2,1.0),
 (386,307.6,5,1.1),(378.5,307.2,1,.8),(369,306.6,0,.78),(359.5,308,1,.85),(350.5,309.6,5,1.2),(391.5,307.6,3,.42),(382.6,306.6,3,.5),(373.4,306.9,3,.46),(364,306,3,.52),
 *[(389-i_*3.1,306.3+.7*(i_%2)+(.9 if i_>8 else 0),4,.62+.16*(i_%3)) for i_ in range(14)],
 (387.5,282.2,4,.85),(384.8,284.6,4,1.0),(381.5,281.6,4,.8),(378.6,284.4,4,1.05),(375,283.2,4,.8),(371.4,285.8,4,.7),(386.4,286.6,4,.7),
 (461,265.4,4,1.1),(464.4,266.6,4,1.25),(468,265.8,4,1.05),(471.8,265.2,4,1.2),(476,264.4,4,1.0),(480.4,263.8,4,1.1),
 (422,238.4,4,.9),(420.6,235.2,4,1.05),(419.4,231.6,4,.95),(418.6,228,4,1.1),(417.8,224.2,4,.95),(417.2,220.2,4,1.1),(416.4,215.8,4,.95),(415.4,211,4,1.05),
 *[(round(444.3+d_*math.cos(math.radians(a_)),1),round(267.9+d_*math.sin(math.radians(a_)),1),t_,b_) for a_,d_,t_,b_ in((82,45.5,5,.8),(79.5,44,4,1.9),(77,41,4,2.5),(74.5,39,4,2.3),(72,38,4,2.8),(69.3,36.5,4,2.4),(66.5,37,4,2.9),(63.5,36,4,2.6),(80.5,50,2,1.25),(77.6,48,0,1.05),(74.2,46,2,1.75),(70.8,45,1,1.2),(67.6,45,0,1.35),(64.2,44,2,1.95),(76,56,1,1.15),(71.6,55,0,1.3),(67,54,1,1.35),(62.2,52,0,1.3),(74.8,37.6,5,.62),(70.4,34.4,5,.6),(66.8,32.4,5,.66),(63.2,31.4,5,.58),(60.2,41,0,1.75),(57.4,38,1,1.7),(64.8,49,1,1.75))],(460.6,291.6,2,1.35),(464.4,288.6,4,1.9),(468.4,287,0,1.15),(471.6,283.8,4,1.8),(475.6,284.6,2,1.5),(480,280.8,4,1.9),(484.8,281.6,1,1.15),(489.4,277.4,4,1.7),(494,279,2,1.45),(465.6,294.2,1,1.2),(472.4,292.4,2,1.6),(480.6,290.6,0,1.25),(459.6,299.6,2,1.3),(489.4,288.4,1,1.2))]
for w in walls:
    if math.dist(w[0][0][:2],(408.14,306.65))<1: w[0]=[q for q in w[0] if q[0]<345]                                              # plazanın önünde beyaz duvar yok
walls+=[[[[426.2,309.6],[433,308.3],[439.6,306]],2.4,12],[[[439.6,306],[445.2,304],[450.6,301.3]],2.2,10],[[[450.6,301.3],[451.4,296.4],[453.1,291.8]],.75,11],[[[453.1,291.8],[455.2,290],[460.4,286.2],[465.2,282.6],[469.6,279.6],[476,276.8],[486,273.4],[497,270.6]],1.15,11],[[[374.2,267.6],[366.6,271.9],[361.4,273.6]],2.3,10],[[[361.4,273.6],[350,276.4],[338,279.2],[326,282.2]],2.2,12],
 [[[422.6,310.6],[422,316],[425.2,328],[428.4,341],[430.4,352]],2.6,2],[[rk(a_,r_) for a_,r_ in((44,29.2),(55,29.3),(65,29.8),(75,30.6),(85,31.6),(93,32.4))],.9,9],[[[403.4,305.9],[388,304.5],[372.2,303.3],[358.3,303.7],[345.4,306.6]],1.2,9],[[[412.9,311.6],[417.4,318],[420.6,325.4]],1,9]]
engel+=[[390.6,283.9,.09],[457.8,265.6,.09],[*rk(97.5,33.2),.8],[410.4,309.4,.75],[411.6,310.6,.75],*[[x,y,.66] for x,y in((396.3,313.6),(399.4,317.3),(403.6,322.4),(406.4,326.8))],[395.6,311.4,.09],[412.3,312.6,.09],[400.6,333,.09],*[[round(403.4+i_*1.5,2),round(306.3+i_*.325,2),.06] for i_ in range(5)]]
gec=dict(s0=GEC[0][0],o=[round(gecis(s)-.1,2) for s in range(GEC[0][0],GEC[-1][0]+1)],d=[round(sinir(s),2) for s in range(GEC[0][0],GEC[-1][0]+1)])      # sürülen şeridin yana kayması, metre metre
assert H.shape==(ny,nx) and (gx0,gy0,st)==(-1300,-1000,10),'yükseklik ızgarasının adları ezilmiş'
W_=dict(gecis=gec,santiye=santiye,sev=sev,baraka=baraka,plaka=plaka,mobese=mobese,grid=dict(x=gx0,y=gy0,s=st,nx=nx,ny=ny,h=b64(np.round(H*100-0),np.int16)),chunk=CH,chunks=list(chunks.values()),curbs=curbs,marks=[rnd(m) for m in mk],bld=bl,posts=posts,cones=cones,bays=bays,lamps=lamps,yastik=yastik,signs=signs,trees=trees,walls=walls,engel=engel,parked=parked,people=people,tent=tent,pylons=pyl,stops=stops,decks=decks,paths=paths,gantries=gant,signals=[dict(g,p=np.round(at(g['s'])[0],2).tolist(),t=np.round(at(g['s'])[1],4).tolist()) for g in SIG]+[dict(s=1304.5,es=1,yan=[[5.4,2.6],[-5.65,2.6]],p=np.round(G(1304.5,-10.5),2).tolist(),t=np.round(-at(1304.5)[1],4).tolist()),dict(s=ISIK2,es=1,ters=1,yan=[[2.85,2.6]],p=np.round(G(ISIK2,YO),2).tolist(),t=np.round(at(ISIK2)[1],4).tolist())],
 serit=dict(o=[round(orta(s)*100) for s in _os],dar=[*DIL,SG(5700)],en=SG(100),halka=HALKA),route=np.round(resamp(np.array(route.coords),2),2).ravel().tolist(),rlen=RL,hw=HW)
json.dump(W_,open(OUT,'w'),separators=(',',':'),ensure_ascii=False)
import os; log('written',os.path.getsize(OUT)/1e6,'MB', {k:round(len(json.dumps(v))/1e3) for k,v in W_.items() if not isinstance(v,(int,float))})
# debug picture
if not os.environ.get('RESIM'): sys.exit()
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
def show(ax,g,c,z=1):
    for p in getattr(g,'geoms',[g]):
        if p.geom_type!='Polygon' or p.is_empty:continue
        from matplotlib.path import Path; from matplotlib.patches import PathPatch
        v=[];k=[]
        for r_ in [p.exterior,*p.interiors]:
            q=np.array(r_.coords)[:,:2]; v+=q.tolist(); k+=[Path.MOVETO]+[Path.LINETO]*(len(q)-2)+[Path.CLOSEPOLY]
        ax.add_patch(PathPatch(Path(v,k),fc=c,ec='none',zorder=z))
fig,axs=plt.subplots(2,3,figsize=(21,14),dpi=80)
for ax,(x,y,r) in zip(axs.flat,[(-70,-70,60),(-385,-330,95),(-580,-420,60),(8,-285,60),(4,378,60),(425,277,60)]):
    b_=box(x-r,y-r,x+r,y+r); show(ax,b_,'#8a9a5b'); show(ax,side.intersection(b_),'#cfc8bb',2); show(ax,grass.intersection(b_),'#4a9c3a',3); show(ax,asphalt.intersection(b_),'#555',2); show(ax,bu.intersection(b_),'#b77',4)
    for m in mk:
        if not isinstance(m[0],str) and abs(m[0]-x)<r and abs(m[1]-y)<r: ax.plot([m[0],m[2]],[m[1],m[3]],color=['w','#fc0','r'][m[5]],lw=max(.7,m[4]*2.2),zorder=5)
    for q in posts: ax.plot(q[0],q[1],'r.',ms=3,zorder=6)
    ax.plot(*np.array(route.coords).T,'c-',lw=.6,zorder=6); ax.plot(*main.T,'m--',lw=.6,zorder=6)
    for i,t in enumerate(trees): 
        if abs(t[0]-x)<r and abs(t[1]-y)<r: ax.plot(t[0],t[1],'g^',ms=4,zorder=6)
    ax.set_xlim(x-r,x+r);ax.set_ylim(y-r,y+r);ax.set_aspect('equal')
plt.tight_layout(); plt.savefig('map/dbg.png'); log('done')
