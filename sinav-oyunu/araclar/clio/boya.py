# Gövde boyası: metre cinsinden izdüşüm tuvalleri (yan x,y / arka z,y / ön z,y / üst x,z). Hepsi elle tanımlı çizgilerden üretilir, fotoğraf pikseli kullanılmaz
from nokta_ag import *
import cv2
from PIL import Image, ImageDraw, ImageFont
EG=json.load(open('egriler.json')); E3=lambda a:np.array(EG[a])
def yuvarla(p,r=.03,k=6):
    p=[np.array(q,float) for q in p]; o=[]; n=len(p); r=[r]*n if np.isscalar(r) else r
    for i in range(n):
        a,b,c=p[i-1],p[i],p[(i+1)%n]; u=np.linalg.norm(a-b); v=np.linalg.norm(c-b); P=b+(a-b)*min(r[i],u*.45)/u; R=b+(c-b)*min(r[i],v*.45)/v
        for t in np.arange(k+1)/k: o.append((1-t)**2*P+2*t*(1-t)*b+t*t*R)
    return np.array(o)
def kiv(p,m=10):                      # açık yumuşak eğri (merkezcil Catmull-Rom)
    p=np.array(p,float); q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]); o=[]
    for i in range(1,len(q)-2):
        a,b,c,d=q[i-1:i+3]
        for t in np.arange(m)/m: o.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.array(o+[p[-1]])
BEYAZ=(243,245,247); PLS=(34,35,37); PRL=(13,14,16); CAMK=(17,21,25); KRM=(214,219,223); KIR=(150,12,18)
ys=lambda x,a,b: np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
class Tuval:
    def __init__(s,u,v,ppm,renk=BEYAZ,kat=1,pur=.2,met=.03):
        s.u0,s.u1=u; s.v0,s.v1=v; s.ppm=ppm; s.w=int(round((s.u1-s.u0)*ppm)); s.h=int(round((s.v1-s.v0)*ppm)); f=lambda v:np.full((s.h,s.w),v,np.float32)
        s.renk=np.empty((s.h,s.w,3),np.float32); s.renk[:]=renk; s.kat=f(kat); s.pur=f(pur); s.met=f(met); s.yuk=f(0); s.cam=f(0); s.isik=np.zeros((s.h,s.w,3),np.float32)
        s.U=s.u0+(np.arange(s.w,dtype=np.float32)+.5)/ppm; s.V=s.v1-(np.arange(s.h,dtype=np.float32)+.5)/ppm
    def px(s,p): p=np.atleast_2d(np.array(p,float))[:,:2]; return np.stack([(p[:,0]-s.u0)*s.ppm-.5,(s.v1-p[:,1])*s.ppm-.5],1)
    def kutu(s,p,ek=0): q=s.px(p); e=ek*s.ppm+3; x0,y0=np.floor(q.min(0)-e).astype(int); x1,y1=np.ceil(q.max(0)+e).astype(int); return slice(max(0,y0),max(0,min(s.h,y1+1))),slice(max(0,x0),max(0,min(s.w,x1+1)))
    def alan(s,p,yum=0):                 # (dilim, maske)
        K=s.kutu(p,yum*3); m=np.zeros((K[0].stop-K[0].start,K[1].stop-K[1].start),np.uint8)
        if m.size: cv2.fillPoly(m,[np.round((s.px(p)-[K[1].start,K[0].start])*256).astype(np.int32)],255,cv2.LINE_AA,8)
        m=m.astype(np.float32)/255
        if yum and m.size: m=cv2.GaussianBlur(m,(0,0),yum*s.ppm)
        return K,m
    def uzak(s,p,ek,kapali=False):       # çizgiye uzaklık (m)
        K=s.kutu(p,ek); m=np.full((K[0].stop-K[0].start,K[1].stop-K[1].start),255,np.uint8)
        if not m.size: return K,m.astype(np.float32)
        cv2.polylines(m,[np.round((s.px(p)-[K[1].start,K[0].start])*256).astype(np.int32)],kapali,0,1,cv2.LINE_8,8); return K,cv2.distanceTransform(m,cv2.DIST_L2,5)/s.ppm
    def boya(s,K,m,renk=None,kat=None,pur=None,met=None,cam=None,op=1):
        m=m*op; q=m[...,None]
        if renk is not None: s.renk[K]=s.renk[K]*(1-q)+np.asarray(renk,np.float32)*q
        for a,v in (('kat',kat),('pur',pur),('met',met),('cam',cam)):
            if v is not None: t=getattr(s,a); t[K]=t[K]*(1-m)+v*m
    def sek(s,p,renk=None,kat=None,pur=None,met=None,cam=None,op=1,yum=0,y=0): K,m=s.alan(p,yum); s.boya(K,m,renk,kat,pur,met,cam,op); s.yuk[K]+=y*m; return K,m
    def hat(s,p,w,renk=None,kat=None,pur=None,met=None,op=1,kapali=False,y=0,yum=0): K,d=s.uzak(p,w+4*yum+.004,kapali); m=np.clip((w/2-d)*s.ppm+.5,0,1) if not yum else np.exp(-(np.maximum(d-w/2,0)/yum)**2); s.boya(K,m,renk,kat,pur,met,None,op); s.yuk[K]+=y*m; return K,m
    def carp(s,K,m,c): s.renk[K]*=(1-m*(1-c))[...,None]
    def aralik(s,p,w=.0046,kapali=False,koyu=(20,21,23)): # sac aralığı: koyu çizgi, oluk, çevresinde hafif gölge
        K,d=s.uzak(p,.03,kapali); s.carp(K,np.exp(-(d/.009)**2),.88); s.yuk[K]-=.0045*np.exp(-(d/(w*.62))**2); s.boya(K,np.clip((w/2-d)*s.ppm+.5,0,1),koyu,0,.8,0)
    def isikla(s,K,m,c): s.isik[K]=np.maximum(s.isik[K],m[...,None]*np.array(c,np.float32))
cam=dict(renk=CAMK,kat=1,pur=.04,met=0,cam=1); prl=dict(renk=PRL,kat=1,pur=.12,met=0); pls=dict(renk=PLS,kat=0,pur=.62,met=0); krm=dict(renk=KRM,kat=0,pur=.14,met=1)
# ---------------- fotoğraflardan okunan yan ayrıntılar (x,y)
Y0=((560,430),6); Y1_=((740,430),6); yan=lambda L,o:at('y',L,*o)[:,:2]
oncam=yan([(372,397),(376,330),(395,222),(470,180),(560,145),(680,115),(800,101),(966,97),(890,350),(700,370),(500,386)],Y0); arcam=np.vstack([yan([(1085,95),(1190,97)],Y0),yan([(250,103),(428,118),(390,280),(330,292),(200,312),(0,330)],Y1_),yan([(1037,334)],Y0)])
ucgen=yan([(196,392),(204,346),(262,312),(350,262),(342,384)],Y0); kopru=yan([(485,110),(520,108),(560,140),(597,185),(585,205),(525,235)],Y1_); tutma=yan([(455,165),(490,170),(480,235),(435,250)],Y1_)
arakapi=np.vstack([yan([(1030,85),(995,215),(958,360),(930,500),(912,640),(895,770)],Y0),E3('kapi1')[-1:,:2]]); arkakapi=np.vstack([yan([(480,105),(500,190),(525,235),(548,285),(560,320),(567,360),(566,395),(540,440),(480,540),(400,660),(330,780)],Y1_),E3('kapi2')[-1:,:2]])
if __name__=='__main__':
    for a in ('oncam','arcam','ucgen','kopru','tutma','arakapi','arkakapi'): print(a,globals()[a].round(3).tolist())
