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
APR=(652,744); LP=dict(ol=1.8,om=7.0,ok=12.3,cep=3.5,boy=10.6)      # L park: yol tarafı çizgisi, cep ağzı, cep dibi, cep eni, durma şeridi boyu
def strip(s0,s1,o0,o1,st=3):
    ss=np.linspace(s0,s1,max(2,int((s1-s0)/st)+1)); A=[];B=[]
    for s in ss: q,t,n=at(s); A.append(q+n*o0); B.append(q+n*o1)
    return Polygon(A+B[::-1])
apron0=strip(662,742,3,10.6).buffer(0); apron=strip(APR[0],APR[1],3,LP['ok']+.3).buffer(0)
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
side=kaldirim(asphalt,apron,[katilim.buffer(1.6)]); side0=kaldirim(asphalt0,apron0)
isl=[]
for x,y in RB:
    c=Point(x,y)
    for p in getattr(asphalt0,'geoms',[asphalt0]):
        for h in p.interiors:
            q=Polygon(h)
            if q.area<5008 and q.area>60 and q.distance(c)<30: isl.append(q.buffer(-1.1))
med=[]
for p in getattr(asphalt,'geoms',[asphalt]):
    for h in p.interiors:
        q=Polygon(h)
        if q.area>60: 
            i=q.buffer(-1.6)
            if 0<i.area and q.area<9000 and q.area/max(1,q.length)<4: med.append(i)
grass=unary_union(isl+med)
side=side.difference(grass).difference(bu); side0=side0.difference(grass).difference(bu)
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
        A=asphalt.intersection(bx); Sd=side.intersection(bx); Gr=grass.intersection(bx); G0=bx.difference(unary_union([A,Sd,Gr]))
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
paint=unary_union([route.interpolate(s).buffer(1) for s in(0,)]+[shapely.ops.substring(route,a,b).buffer(13) for a,b in((1020,1330),(1560,2330),(2560,2700),(3260,3560),(3860,4110),(5448,5648),(5888,6128))])
PP=4827; PN=5            # paralel park: hedef cebin başı ve cep sayısı; ilk cep göbek çıkışından (s 4748) 70 m sonra
sari=strip(PP-9-4,PP+9*(PN-1)+6,2,8,2)
def halka(g):
    for p in getattr(g,'geoms',[g]):
        for ring in [p.exterior,*p.interiors]:
            l=LineString(ring.coords).intersection(region)
            for q in getattr(l,'geoms',[l]):
                if q.geom_type=='LineString' and q.length>=1: yield q
eskiB=list(halka(asphalt0)); eskiY=[int(q.representative_point().within(paint)) for q in eskiB]; eskiT=STRtree(eskiB)
def sariydi(q):
    m=q.interpolate(.5,normalized=True); k=int(eskiT.nearest(m)); return eskiY[k] if eskiB[k].distance(m)<.4 else 0
for q0 in halka(asphalt):
    for q,y in [(g,1) for g in getattr(q0.intersection(sari),'geoms',[q0.intersection(sari)])]+[(g,None) for g in getattr(q0.difference(sari),'geoms',[q0.difference(sari)])]:
        if q.is_empty or q.geom_type!='LineString' or q.length<.3: continue
        c=np.array(q.segmentize(8).simplify(.02).segmentize(8).coords)
        m=q.interpolate(min(1,q.length/2)); e=q.interpolate(min(1,q.length/2)+.2); t=np.array([e.x-m.x,e.y-m.y]); n=np.array([t[1],-t[0]])/max(1e-9,np.hypot(*t))
        if asphalt.contains(Point(m.x+n[0]*.15,m.y+n[1]*.15)): c=c[::-1]
        curbs.append(dict(p=np.round(c,2).ravel().tolist(),y=sariydi(q) if y is None else y))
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
    if s['ow']:
        nl=3 if s['W']>=9 else 2 if s['W']>=6 else 1
        bos=kesisen(s)
        for k in range(1,nl): line(p,-h+.35+(s['W']-.7)/nl*k,.13,0,(4,6),lambda m,n,o:ain.contains(Point(m)) and bos(m,n))
        ek=lambda m,n,o:edge_ok(m,n,o) and bos(m,n)
        line(p,-h+.28,.14,0,None,ek); line(p,h-.28,.14,0,None,ek)
    elif s['cls']=='tertiary': bos=kesisen(s); line(p,0,.13,0,(3,4),lambda m,n,o:bos(m,n)); 
KQ=np.array([kat(l,0) for l in np.arange(KP['yer'],KL.length+.1,2)]); ainL=lambda m,n,o: ain.contains(Point(m))
def rota_o(m): s=route.project(Point(m)); c,t,n=at(s); return float((np.array(m)-c)@n)
line(KQ,3.22,.14,0,None,lambda m,n,o: ain.contains(Point(m)) and rota_o(m)<-4.55); line(KQ,0,.13,0,(4,6),lambda m,n,o: ain.contains(Point(m)) and rota_o(m)<-6)
line(KQ,-3.22,.14,0,None,lambda m,n,o: ain.contains(Point(m)) and rota_o(m)<-4.55); line(KQ,-4.78,.14,0,None,lambda m,n,o: ain.contains(Point(m)) and rota_o(m)<-5.4)
line(KQ,-8,.13,0,(4,6),ainL); line(KQ,-11.22,.14,0,None,ainL)
for a in np.arange(2378,2419,3): mk.append([*(at(a)[0]-at(a)[2]*4.5),*(at(a+1.5)[0]-at(a+1.5)[2]*4.5),.2,0])      # katılım boyunca kesik çizgi
_z=prep(strip(APR[0]-2,APR[1]-4,-1.2,1.2)); mk=[m for m in mk if isinstance(m[0],str) or not _z.contains(Point((m[0]+m[2])/2,(m[1]+m[3])/2))]
def across(s,o0,o1,L,w,gap,col=0):   # zebra along route
    q,t,n=at(s); o=o0
    while o<o1: a=q+n*(o+w/2)-t*L/2; b=a+t*L; mk.append([*a,*b,w,col]); o+=w+gap
def bar(s,o0,o1,w,col=0): q,t,n=at(s); mk.append([*(q+n*o0),*(q+n*o1),w,col])
HW=4.7
ZB=[1047,2290,3795,4657,4753,5478,5663,5903,3850,6088]
for s in ZB: across(s,-HW+.4,HW-.4,3.4,.5,.5)
for s in(284,290,300,306): bar(s,-HW+.3,HW-.3,.45)      # double optical bars before Kucuk Halkali
SIG=[dict(s=1140,ped=1),dict(s=1652,ped=0),dict(s=2275,ped=1),dict(s=3790,ped=1)]
for g in SIG: bar(g['s']-3.2,-HW+.3,HW-.3,.4); 
for s in(1143.5,3793.5): 
    q=strip(s,s+4,-HW+.2,HW-.2,1); mk.append(['P',np.round(np.array(q.exterior.coords)[:-1],2).tolist(),2])
for o in(-3,0,3): 
    for s in(1600,1625): mk.append(['A',*at(s)[0].tolist(),*at(s)[1].tolist(),o,0])
# yellow box junction near work-zone start
for k in range(-4,5):
    a,b=at(2012+k*1.1),at(2012+k*1.1); mk.append([*(at(2006)[0]+at(2006)[2]*k),*(at(2016)[0]+at(2016)[2]*(k*.6)),.12,1])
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
# 1) L park (videodaki düzen): her L'nin kısa kolu geri girilecek cep, uzun kolu durup geri vitese takılan şerit.
#    Şeridin yol tarafında üç duba, cebin iki yanında ve ağzında dubalar. Sondaki boş L sınavın cebidir; öncekilerde araç var.
LS=[660+12*k for k in range(5)]
for s0 in LS:
    l0,m0,k0,e,b=LP['ol'],LP['om'],LP['ok'],LP['cep'],LP['boy']
    outline(s0,s0+b,l0,m0,sides='lt'); outline(s0,s0+b,l0,k0,sides='b'); outline(s0+e,s0+b,l0,m0,sides='r'); outline(s0,s0+e,m0,k0,sides='rt')
    for a in(3.7,6.0,8.3): post(s0+a,l0)
    for a in(0,e):
        for o in(m0,m0+2.6,k0-.1): post(s0+a,o)
    post(s0+9.2,m0)
bays['dik']=dict(s0=LS[-1],s1=LS[-1]+LP['cep'],o0=LP['om'],o1=LP['ok'],ol=LP['ol'],boy=LP['boy'],bas=LS[0],poly=bayrect(LS[-1],LS[-1]+LP['cep'],LP['om'],LP['ok']))
# 2) emergency stop lane
outline(4545,4600,1.75,4.5,sides='l',col=0); cone(4548,1.8);cone(4562,1.8);cone(4598,1.8); bays['fren']=dict(s0=4548,s1=4602,o0=1.6,o1=4.7)
# 3) parallel park
for k in range(PN):
    s0=PP-9+k*9; outline(s0,s0+7.2,2.05,4.45)
    for a in(s0,s0+7.2): post(a,2.05); post(a,4.55)
bays['paralel']=dict(s0=PP,s1=PP+7.2,o0=2.05,o1=4.5,bas=PP-9,es=[PP-9+k*9 for k in range(PN) if k not in(0,2)],poly=bayrect(PP,PP+7.2,2.0,4.55))      # es: boş cepler (0 ve 2'de araç var)
# 4) hill start
outline(5176,5196,1.9,4.5,sides='l',col=0); cone(5178,1.95);cone(5196,1.95); bays['yokus']=dict(s0=5178,s1=5196,o0=1.7,o1=4.7)
# 5) 25 m reverse
outline(5400,5448,1.75,4.5,sides='lbt'); cone(5402,1.8);cone(5447,1.8); bays['geri']=dict(s0=5400,s1=5448,o0=1.6,o1=4.7)
# work zone: orange posts separating the single open lane
WZ=(1985,2235)
for s in np.arange(WZ[0],WZ[1],7): post(float(s),1.35+min(0,(s-WZ[0]-28)/28*1.0)*-1.6 if s<WZ[0]+28 else 1.35,1)
# ---------- furniture
lamps=[];signs=[];trees=[];walls=[];parked=[];people=[];gant=[]
ok_side=prep(side0.buffer(.2)); as2=prep(asphalt0.buffer(.25)); as2y=prep(asphalt.buffer(.25))
def off_edge(q,n,d0=4,mx=14):
    for d in np.arange(d0,mx,.25):
        if not as2.contains(Point(q+n*d)): return d
    return None
def putsign(s,kind,o=None,face=None,h=2.3,side_=1):
    q,t,n=at(s); d=o if o is not None else off_edge(q,n*side_)
    if d is None: return
    p=q+n*side_*(d+(.45 if o is None else 0)); signs.append([*np.round(p,2).tolist(),round(math.atan2(-t[1],-t[0]) if face is None else face,3),kind,h])
done=[]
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
wall(WZ[0]+20,WZ[1]-10,7.6,2.3,2); wall(1180,1560,8.6,2.2,1); wall(1690,1960,8.6,2.2,1); wall(5373,5476,8.4,5.2,1); wall(5253,5368,8.6,2.1,3); wall(4500,4650,8.6,2.2,1)
wall(2360,2470,7.8,4.2,1); wall(3440,3560,9,2.2,2); wall(3930,4030,9,2.2,5); wall(2560,2990,7.6,.8,4); wall(5528,5708,9.2,2,5)
# signs seen in the videos
for s in(4632,3895,5463,5888): putsign(s,'gobek'); 
for s in(4648,3930,5480,5908): putsign(s,'yolver')
for s in(1030,2260,3770,4650,4735,5470,5898): putsign(s,'yaya')
for s in(2600,1200,3600,4300,5108): putsign(s,'50')
for s in(1062,2470,3490,6108): putsign(s,'virajsag')
putsign(1985,'mecburisol',o=2.6); putsign(1940,'yolcalisma'); putsign(1900,'yolcalisma')
putsign(385,'durak',h=2.4); putsign(3700,'parkyasak'); putsign(5148,'virajsol'); putsign(5368,'yokusinis'); putsign(800,'dur'); putsign(5413,'sari',h=3.2)
for x,y in RB[:3]:
    for a in range(4):
        r=[q for q in isl if q.distance(Point(x,y))<12]
        if r:
            g=max(r,key=lambda q:q.area); th=a*math.pi/2+.6; e=LineString([(x,y),(x+80*math.cos(th),y+80*math.sin(th))]).intersection(g.boundary)
            if not e.is_empty: z=np.array(getattr(e,'geoms',[e])[0].coords[0]); signs.append([*np.round(z,2).tolist(),round(th,3),'sagdangit',1.6])
gant=[[2730,'Mahmutbey','Edirne · Ankara'],[1330,'Halkalı  İkitelli','Havalimanı'],[3480,'Güneşli','Bağcılar']]
gant=[[*np.round(at(s)[0],2).tolist(),round(math.atan2(-at(s)[1][1],-at(s)[1][0]),3),a,b] for s,a,b in gant]
# parked cars
def park(s0,s1,o,p=.6,rev=False,kinds=(0,0,1,1,2,2,3)):
    s=s0
    while s<s1:
        if random.random()<p:
            q,t,n=at(s); z=q+n*o; parked.append([*np.round(z,2).tolist(),round(math.atan2(t[1],t[0])+(math.pi if rev else 0)+random.uniform(-.02,.02),3),random.choice(kinds),random.randrange(8)])
        s+=random.uniform(6.2,8.5)
park(92,126,3.55,.55); park(192,236,3.55,.6); park(440,600,3.7,.45); park(330+110,600,-3.9,.6,True); park(4180,4300,3.6,.5); park(6308,6352,3.55,.5); park(3950,4000,3.6,.4); park(910,960,3.6,.5,kinds=(3,4,2)); park(3580,3720,3.6,.3)
for s0,kn,rk in zip(LS[:-1],(0,1,0,1),(0,1,0,0)): q,t,n=at(s0+LP['cep']/2); parked.append([*np.round(q+n*(LP['om']+2.75),2).tolist(),round(math.atan2(-n[1],-n[0]),3),kn,rk])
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
decks=[]
for s in el:
    l=LineString(s['p2'])
    if l.distance(route)>150 or s['i'] in(2527,2600): continue
    for a,b in lvl_ranges(s):
        a,b=max(0,a*l.length-62),min(l.length,b*l.length+62); q=resamp(np.array(shapely.ops.substring(l,a,b).coords),8); dd=np.linspace(0,b-a,len(q)); 
        f=np.minimum(1,np.minimum(dd,(b-a)-dd)/60); f=f*f*(3-2*f); decks.append(dict(p=np.round(q,2).tolist(),z=np.round(hgt(q)+6.6*f,2).tolist(),w=s['W']))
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
as3=prep(asphalt0.buffer(.35))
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
            if not all(as3.contains(Point(c)) for c in koy): continue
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
# yeni asfaltın ve köprülerin altında kalanları ayıkla; köprü rampası boyunca refüje selvi dik
yeniA=prep(asphalt.difference(asphalt0.buffer(.05)).buffer(1.1)); alt=[LineString(d['p']).buffer(d['w']/2+1.9,cap_style=2) for d in decks]; altP=[prep(g) for g in alt]
temiz=lambda L: [q for q in L if not yeniA.contains(Point(q[:2])) and not any(g.contains(Point(q[:2])) for g in altP)]
say=[len(trees),len(lamps),len(signs),len(people)]; trees=temiz(trees); lamps=temiz(lamps); signs=temiz(signs); people=[q for q in people if not yeniA.contains(Point(q[:2]))]; log('ayıklanan ağaç, lamba, levha, insan',[a-len(b) for a,b in zip(say,(trees,lamps,signs,people))])
for s,o,b in((2341.5,5.85,.92),(2348,5.8,1.0),(2354.5,5.75,.88),(2361,5.6,.8)): q,t,n=at(s); trees.append([*np.round(q-n*o,2).tolist(),3,b])
hb=map_coordinates(H,[(np.array([p[0].centroid.y for p in B])-gy0)/st,(np.array([p[0].centroid.x for p in B])-gx0)/st],order=1,mode='nearest')
bl=[]
for (p,fl,stl,D),h in zip(B,hb):
    c=np.array(p.exterior.coords)[:-1]; bl.append(dict(p=np.round(c,2).ravel().tolist(),f=int(fl),s=stl,d=int(D)))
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
W_=dict(grid=dict(x=gx0,y=gy0,s=st,nx=nx,ny=ny,h=b64(np.round(H*100-0),np.int16)),chunk=CH,chunks=list(chunks.values()),curbs=curbs,marks=[rnd(m) for m in mk],bld=bl,posts=posts,cones=cones,bays=bays,lamps=lamps,signs=signs,trees=trees,walls=walls,parked=parked,people=people,tent=tent,pylons=pyl,stops=stops,decks=decks,paths=paths,gantries=gant,signals=[dict(g,p=np.round(at(g['s'])[0],2).tolist(),t=np.round(at(g['s'])[1],4).tolist()) for g in SIG],
 route=np.round(resamp(np.array(route.coords),2),2).ravel().tolist(),rlen=RL,hw=HW)
json.dump(W_,open(OUT,'w'),separators=(',',':'),ensure_ascii=False)
import os; log('written',os.path.getsize(OUT)/1e6,'MB', {k:round(len(json.dumps(v))/1e3) for k,v in W_.items() if not isinstance(v,(int,float))})
# debug picture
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
