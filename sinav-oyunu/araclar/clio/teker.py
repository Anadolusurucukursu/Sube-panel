# Tekerlek: altı kollu gümüş jant kapağı + 185/65 R15 lastik. Dış yüz +z. Yükseklik haritasından renk, normal ve örgü üretilir.
import numpy as np, cv2, json, base64
from PIL import Image
from scipy.ndimage import gaussian_filter
R=.309; RK=.2085; ys=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def sdf(u,v):                                      # açıklık: u yarıçap boyunca, v enine; dışarısı +
    w=.0292+np.clip(u-.127,0,1)*.235; q=np.where(u>.127,np.abs(v)-w,np.hypot(np.maximum(.127-u,0),v)-.0292); return np.maximum(q,-9)
def sdf2(u,v):                                     # içteki asıl delik
    w=.0165+np.clip(u-.128,0,1)*.16; q=np.where(u>.128,np.abs(v)-w,np.hypot(np.maximum(.128-u,0),v)-.0165); return np.maximum(q,u-.160)
def yuk(x,y):
    r=np.hypot(x,y); a=np.arctan2(y,x); k=np.round((a-np.pi/6)/(np.pi/3)); b=a-np.pi/6-k*np.pi/3; u=r*np.cos(b); v=r*np.sin(b); d=sdf(u,v); d2=sdf2(u,v)
    kol=np.cos(3*(a))**2                            # kol ortası
    yuz=.0760+.0090*ys(r,.045,.125)-.0125*ys(r,.150,.2085)
    ka=.0036*np.exp(-((d-.0075)/.0050)**2)*ys(r,.060,.085)*(1-ys(r,.194,.204))      # açıklığın kabarık kenarı
    ic=.0460+.0170*ys(r,.158,.2010)                   # içerideki eğimli yüz jant kenarına çıkar
    h=yuz+ka; t=1-ys(d,-.0125,.0005); h=h*(1-t)+ic*t; g=1-ys(d2,-.0040,.0020); h=h-.030*g
    kenar=ys(r,.1985,.2030); h=h*(1-kenar)+(.0735-.0045*ys(r,.2035,.2085))*kenar         # dış çember
    gb=1-ys(r,.0360,.0405); h=h+.0052*gb*(1-ys(r,.0,.034)*.25); h-=.0030*np.exp(-((r-.0415)/.0022)**2); h-=.0032*np.exp(-((r-.0262)/.0016)**2)*(np.cos(a*6)>-.72)
    d3=np.abs(x)/.0125+np.abs(y)/.0165; h+=.0022*(1-ys(d3,.92,1.02))*(ys(d3,.42,.52)); return h,g*(1-kenar),r,a,d
N=512; O=.2140; s=(np.arange(N*3)+.5)/(N*3)*2*O-O; X,Y=np.meshgrid(s,-s); H,G,r,a,d=yuk(X,Y); px=2*O/(N*3)
ao=np.ones_like(H)
for sg,k in((.004,26),(.010,16),(.022,7)): ao*=np.exp(-np.maximum(0,gaussian_filter(H,sg/px,truncate=2)-H)*k)
renk=np.empty((*H.shape,3),np.float32); renk[:]=(178,181,185); renk*=ao[...,None]; renk=renk*(1-G[...,None])+np.array((10,11,12))*G[...,None]
lk=ys(r,RK-.0004,RK+.0010); renk=renk*(1-lk[...,None])+np.array((26,27,29))*lk[...,None]; pur=.47*(1-lk)+.88*lk; pur=pur*(1-G)+.9*G; met=.30*(1-lk)*(1-G)
g0=np.random.default_rng(2).normal(0,1,H.shape).astype(np.float32); k=lambda q:cv2.resize(q.astype(np.float32),(N,N),interpolation=cv2.INTER_AREA)
gx=k(np.gradient(H,axis=1)/px*(1-lk)); gy=k(np.gradient(H,axis=0)/px*(1-lk))
# lastik şeridi: 30° (sırt boyu 162 mm); üstten alta dış yanak -> sırt -> iç yanak
prof=[(.2060,.0660),(.2110,.0700),(.2240,.0850),(.2430,.0925),(.2640,.0922),(.2830,.0860),(.2950,.0775),(.3035,.0670),(.3075,.0560),(.3090,.0420),(.3090,-.0420),(.3075,-.0560),(.3035,-.0670),(.2830,-.0860),(.2430,-.0925),(.2080,-.0700)]
pr=np.array(prof); L=np.r_[0,np.cumsum(np.hypot(*np.diff(pr,axis=0).T))]; NW,NH=256,512; vv=(np.arange(NH*3)+.5)/(NH*3)*L[-1]; uu=(np.arange(NW*3)+.5)/(NW*3); V=vv[:,None]; Ua=uu[None,:]; rr=np.interp(vv,L,pr[:,0])[:,None]; zz=np.interp(vv,L,pr[:,1])[:,None]; h=np.zeros((NH*3,NW*3))
sirt=ys(rr,.2975,.3010); 
for z0 in(-.0285,.0005,.0290): h-=.0065*np.exp(-((zz-z0)/.0034)**4)*(rr>.306)     # boyuna oluklar
f=(Ua*9+np.where(zz>0,1,-1)*(np.abs(zz)-.02)*28)%1; yiv=np.exp(-(((f-.5))/.085)**4); h-=.0042*yiv*ys(np.abs(zz),.0345,.0390)*sirt
f=(Ua*9+.5+zz*34)%1; h-=.0016*np.exp(-((f-.5)/.05)**4)*(np.abs(zz)<.0255)*(rr>.306)
h-=.0011*np.exp(-((rr-.2170)/.0013)**2)+.0009*np.exp(-((rr-.2870)/.0016)**2)-.0008*np.exp(-((rr-.2900)/.0016)**2)-.0008*np.exp(-((rr-.2560)/.0010)**2)
f=(Ua*18)%1; h+=.0008*(np.exp(-((f-.5)/.16)**4))*ys(rr,.2885,.2900)*(1-ys(rr,.2965,.2980))
aol=np.exp(-np.maximum(0,gaussian_filter(h,(9,9),mode=('nearest','wrap'))-h)*420); tr=np.empty((*h.shape,3),np.float32); tr[:]=(33,34,36); tr*=(aol*(1+.10*np.random.default_rng(4).normal(0,1,h.shape)*.25))[...,None]; kir=ys(rr,.300,.3085); tr=tr*(1-.35*kir[...,None])+np.array((62,60,57))*aol[...,None]*.35*kir[...,None]
kt=lambda q:cv2.resize(q.astype(np.float32),(NW,NH),interpolation=cv2.INTER_AREA); du=2*np.pi/12*.309/(NW*3); dv=L[-1]/(NH*3); tx=kt((np.roll(h,-1,1)-np.roll(h,1,1))/(2*du)); ty=kt(np.gradient(h,axis=0)/dv)
W=np.zeros((N,N+NW,3),np.float32); W[:,:N]=np.dstack([k(renk[...,i]) for i in range(3)]); W[:,N:]=np.dstack([kt(tr[...,i]) for i in range(3)])
nx=np.concatenate([-gx,-tx],1); ny=np.concatenate([gy*-1,-ty],1); nn=np.dstack([nx,ny,np.ones_like(nx)]); nn/=np.linalg.norm(nn,axis=2)[...,None]
pm=np.zeros_like(W); pm[:,:N,1]=k(pur)*255; pm[:,N:,1]=kt(.86-.10*sirt*np.ones_like(h)+0*h)*255; pm[:,:N,2]=k(met)*255
import sys; CIK=(sys.argv[1] if len(sys.argv)>1 else '../../clio')+'/'; I8=lambda q:np.round(q).clip(0,255).astype(np.uint8)
def png2(im): t=np.zeros((512,1024,3),np.float32); t[:,:N+NW]=im; t[:,N+NW:]=im[:,-1:]; return t
Image.fromarray(I8(png2(W))).save(CIK+'teker.webp',quality=92,method=5); Image.fromarray(I8(png2(nn*127.5+127.5))).save(CIK+'teker_n.webp',quality=95,method=5); Image.fromarray(I8(cv2.resize(png2(pm),(512,256),interpolation=cv2.INTER_AREA))).save(CIK+'teker_pm.webp',quality=92,method=5)
# ---- örgü
def orgu(AC,RD,PI,nS):
    P=[];NR=[];UV=[];F=[]; bas=0; A=np.radians([q+60*k+30 for k in range(6) for q in AC]); nA=len(A); e=1e-4
    P.append((0,0,float(yuk(np.array(0.),np.array(0.))[0]))); NR.append((0,0,1.)); UV.append((.5*N/1024,.5))
    for r_ in RD:
        for a_ in A:
            x,y=r_*np.cos(a_),r_*np.sin(a_); f=lambda x,y:float(yuk(np.array(x),np.array(y))[0]); z=f(x,y); n=np.array([-(f(x+e,y)-f(x-e,y))/2/e*0,-(f(x,y+e)-f(x,y-e))/2/e*0,1.]); P.append((x,y,z)); NR.append(n/np.linalg.norm(n)); UV.append(((x+O)/2/O*N/1024,(O-y)/2/O))
    for i in range(nA): F.append((0,1+i,1+(i+1)%nA))
    for j in range(len(RD)-1):
        for i in range(nA): a0=1+j*nA+i; a1=1+j*nA+(i+1)%nA; b0=a0+nA; b1=a1+nA; F+=[(a0,b0,b1),(a0,b1,a1)]
    # örgü normalleri yumuşak yüzden: ayrıntı normal haritasında
    o=len(P); pi=[prof[i] for i in PI]; li=[L[i] for i in PI]; m=len(pi); dp=np.gradient(np.array(pi),axis=0)
    for s_ in range(nS):
        for uc in(0,1):
            t=2*np.pi*(s_+uc)/nS; u=((s_%(nS//12))+uc)/(nS//12)
            for j,(r_,z_) in enumerate(pi): n=np.array([-dp[j][1],dp[j][0]]); n=-n if n@np.array([r_-.25,z_])<0 else n; n/=np.linalg.norm(n); P.append((r_*np.cos(t),r_*np.sin(t),z_)); NR.append((n[0]*np.cos(t),n[0]*np.sin(t),n[1])); UV.append(((N+1+u*(NW-2))/1024,li[j]/L[-1]))
        for j in range(m-1): a0=o+s_*2*m+j; b0=a0+m; F+=[(a0,b0,b0+1),(a0,b0+1,a0+1)]
    P,NR,UV,F=map(np.array,(P,NR,UV,F)); g=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); t=(g*NR[F].sum(1)).sum(1)<0; F[t]=F[t][:,::-1]; return P,NR,UV,F
b64=lambda q:base64.b64encode(q.tobytes()).decode()
def paket(q): P,NR,UV,F=q; return dict(P=b64(np.round(P*1e5).astype(np.int16)),N=b64(np.round(NR*32767).astype(np.int16)),U=b64(np.round(UV*65535).clip(0,65535).astype(np.uint16)),I=b64(F.astype(np.uint16)))
t0=orgu([-30,-21,-15.6,-13.2,-10.4,-5,0,5,10.4,13.2,15.6,21],[.024,.036,.041,.062,.084,.0945,.0985,.106,.118,.130,.158,.186,.1985,.2035,.2085],list(range(16)),60); t1=orgu([-30,-15,-10,0,10,15],[.041,.095,.106,.160,.1985,.2085],[0,2,4,6,9,10,12,14],24)
json.dump(dict(yakin=paket(t0),uzak=paket(t1)),open(CIK+'teker.json','w'),separators=(',',':'))
import os
print(len(t0[3]),len(t0[0]),len(t1[3]),[(f,os.path.getsize(CIK+f)//1024) for f in sorted(os.listdir(CIK))])
