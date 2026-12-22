import pyarrow.parquet as pq, shapely.wkb as W, math, heapq, numpy as np
from shapely.geometry import LineString, Point
LAT0,LON0=41.0535,28.8195
KX=111320*math.cos(math.radians(LAT0)); KY=110950
def P(x,y): return ((x-LON0)*KX,(y-LAT0)*KY)
T=pq.read_table('map/segment.parquet').to_pylist()
S=[]
for i,r in enumerate(T):
    if r['subtype']!='road': continue
    g=W.loads(r['geometry']); 
    if g.geom_type!='LineString': continue
    p=np.array([P(*c[:2]) for c in g.coords])
    ow=0
    for a in (r['access_restrictions'] or []):
        if a['access_type']=='denied' and (a.get('when') or {}).get('heading') and not (a['when'].get('mode') or a['when'].get('using')):
            ow = 1 if a['when']['heading']=='backward' else -1
    S.append(dict(i=i,cls=r['class'],sub=r.get('subclass'),name=(r['names'] or {}).get('primary'),p=p,ow=ow,conn=r['connectors'],flags=[f for q in (r['road_flags'] or []) for f in q['values']],lv=r['level_rules'],sp=r['speed_limits'],w=r['width_rules']))
def graph(classes):
    G={}
    for s in S:
        if s['cls'] not in classes: continue
        ls=LineString(s['p']); L=ls.length
        cs=sorted((c['at'],c['connector_id']) for c in s['conn'])
        for (a,ca),(b,cb) in zip(cs,cs[1:]):
            d=(b-a)*L
            if s['ow']>=0: G.setdefault(ca,[]).append((cb,d,s,a,b))
            if s['ow']<=0: G.setdefault(cb,[]).append((ca,d,s,b,a))
    return G
def nodepos():
    N={}
    for s in S:
        ls=LineString(s['p'])
        for c in s['conn']: N[c['connector_id']]=ls.interpolate(c['at'],normalized=True).coords[0]
    return N
def sub(s,a,b):
    ls=LineString(s['p']); L=ls.length; r=b<a; lo,hi=min(a,b)*L,max(a,b)*L
    d=[0]+list(np.cumsum(np.hypot(*np.diff(s['p'],axis=0).T)))
    pts=[ls.interpolate(lo).coords[0]]+[tuple(q) for q,x in zip(s['p'],d) if lo+.01<x<hi-.01]+[ls.interpolate(hi).coords[0]]
    return pts[::-1] if r else pts
def path(G,src,dst):
    D={src:0};B={};h=[(0,src)]
    while h:
        d,u=heapq.heappop(h)
        if u==dst: break
        if d>D[u]: continue
        for v,w,s,a,b in G.get(u,[]):
            if d+w<D.get(v,1e18): D[v]=d+w;B[v]=(u,s,a,b);heapq.heappush(h,(d+w,v))
    if dst not in B: return None
    o=[];u=dst
    while u!=src: q=B[u];o.append(q[1:]);u=q[0]
    return o[::-1]
# roundabouts must run counter-clockwise (right-hand traffic); the data marks some arcs as two-way
def fix_rb(C=((6,-289,24),(-10,377,34),(425,274,34))):
    for s in S:
        if s['cls'] not in('primary','secondary','tertiary') or s['ow']!=0: continue
        m=np.array(LineString(s['p']).interpolate(.5,normalized=True).coords[0]); L=LineString(s['p']).length
        for x,y,r in C:
            v=m-[x,y]
            if L<60 and all(abs(math.dist(q,(x,y))-math.hypot(*v))<4 for q in s['p']) and math.hypot(*v)<r:
                t=s['p'][-1]-s['p'][0]; s['ow']=1 if v[0]*t[1]-v[1]*t[0]>0 else -1; print('rb',s['i'],s['ow'],'r%.0f'%math.hypot(*v))
fix_rb()
