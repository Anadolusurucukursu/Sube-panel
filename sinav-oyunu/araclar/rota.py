from net import *
import rasterio, json
from scipy.ndimage import minimum_filter,maximum_filter,gaussian_filter,map_coordinates
G=graph({'primary','secondary','tertiary','residential','unclassified','living_street'})
by={s['i']:s for s in S}
SEQ=[1940,1954,2071,2055,4152,2065,1927,2432,2555,2556,910,1004,2473,2449,1940,1963,1974,1671,1865,1869,1876,2455,2449,1895,1940]
# direction for two-way ones
def ends(s,fw):
    cs=sorted((c['at'],c['connector_id']) for c in s['conn']); return (cs[0],cs[-1]) if fw else (cs[-1],cs[0])
route=[];cur=None
for k,i in enumerate(SEQ):
    s=by[i]; best=None
    for fw in ([True] if s['ow']==1 else [False] if s['ow']==-1 else [True,False]):
        a,b=ends(s,fw)
        if cur is None: p=[];c=0
        else:
            p=path(G,cur,a[1]) if cur!=a[1] else []
            if p is None: continue
            c=sum(abs(y-x)*LineString(q['p']).length for q,x,y in p)
        if best is None or c<best[0]: best=(c,p,(s,a[0],b[0]),b[1])
    if best is None: print('FAIL',i); continue
    if best[0]>400: print('long',i,best[0])
    route+=best[1]+[best[2]]; cur=best[3]
pts=[];seq=[]
for s,a,b in route:
    q=sub(s,a,b); 
    pts+= q if not pts else q[1:]
    if not seq or seq[-1][0]!=s['i']: seq.append((s['i'],s['name'],len(pts)))
pts=np.array(pts); d=np.r_[0,np.cumsum(np.hypot(*np.diff(pts,axis=0).T))]
print('len',d[-1]); 
last=None
for i,n,k in seq:
    if n!=last: print(round(d[min(k,len(d))-1]),i,n); last=n
json.dump(dict(pts=pts.tolist(),d=d.tolist()),open("map/route2.json","w"))
# elevation
r=rasterio.open('map/dem.tif'); Z=r.read(1)
def rc(x,y): 
    lo=LON0+x/KX; la=LAT0+y/KY; c=~r.transform*(lo,la); return c[1]-.5,c[0]-.5
r0,c0=rc(-1600,1800); r1_,c1=rc(1600,-1600); r0,c0=int(r0),int(c0); sz=Z[r0:int(r1_)+1,c0:int(c1)+1].astype(float)
g=minimum_filter(sz,5); g=maximum_filter(g,3); g=gaussian_filter(g,1.6)
q=np.array([rc(*p) for p in pts]); raw=map_coordinates(sz,[q[:,0]-r0,q[:,1]-c0],order=1); sm=map_coordinates(g,[q[:,0]-r0,q[:,1]-c0],order=1)
for t in range(0,int(d[-1]),200): 
    j=np.searchsorted(d,t); print(t,'(%.0f,%.0f)'%tuple(pts[min(j,len(pts)-1)]),'raw %.1f sm %.1f'%(np.interp(t,d,raw),np.interp(t,d,sm)))
# carriageway spacing for divided roads
from shapely.strtree import STRtree
def spacing(i):
    s=by[i];ls=LineString(s['p']);m=ls.interpolate(.5,normalized=True);a=ls.interpolate(.49,normalized=True)
    h=math.atan2(m.y-a.y,m.x-a.x); best=99
    for o in S:
        if o['i']==i or o['cls'] not in('primary','secondary','tertiary'):continue
        l=LineString(o['p']); q=l.interpolate(l.project(m)); D=m.distance(q)
        if 3<D<best: best=D
    return round(best,1)
print({i:spacing(i) for i in [1940,1963,4152,2065,1927,2432,2556,2473,1974,1671,1865,1876,1895]})
