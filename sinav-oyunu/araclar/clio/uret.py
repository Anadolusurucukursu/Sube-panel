# gövde: python uret.py [çıktı klasörü]
import sys; from yukle import govdesi; exec(govdesi('parca'))
import base64, os, tempfile
CIK=(sys.argv[1] if len(sys.argv)>1 else '../../clio')+'/'; os.makedirs(CIK,exist_ok=True); say('parcalar',len(PR))
# ---------------- raster: bölge başına konum, normal, sütun
KOLN=np.full(len(P_),np.nan); KOLN[idB.ravel()]=np.repeat(np.arange(nC)+jA,len(RB)); KOLN[idA.ravel()]=np.repeat(np.arange(nA),len(RA)); NIT=np.column_stack([P_,NR,np.nan_to_num(KOLN,nan=-1)])
def raster(b):
    x0,y0,w,h=KT[b]; M=np.full((h*SS_,w*SS_,7),np.nan,np.float32); q=QT[QB==b]
    pt={v:((upx(b,*uv[(b,int(v))])[0]-x0)*SS_,(upx(b,*uv[(b,int(v))])[1]-y0)*SS_) for v in np.unique(q)}
    for f4 in q:
        for t in((0,1,2),(0,2,3)):
            v=f4[list(t)]; p=np.array([pt[a] for a in v]); lo=np.floor(p.min(0)-1).astype(int); hi=np.ceil(p.max(0)+1).astype(int); lo=np.maximum(lo,0); X,Y=np.meshgrid(np.arange(lo[0],min(hi[0],w*SS_)),np.arange(lo[1],min(hi[1],h*SS_))); X=X+.5;Y=Y+.5
            d=(p[1,0]-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(p[1,1]-p[0,1])
            if abs(d)<1e-9: continue
            l1=((X-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(Y-p[0,1]))/d; l2=((p[1,0]-p[0,0])*(Y-p[0,1])-(X-p[0,0])*(p[1,1]-p[0,1]))/d; l0=1-l1-l2; i=(l0>=-.02)&(l1>=-.02)&(l2>=-.02)
            if i.any(): M[Y[i].astype(int),X[i].astype(int)]=l0[i][:,None]*NIT[v[0]]+l1[i][:,None]*NIT[v[1]]+l2[i][:,None]*NIT[v[2]]
    return M
import hashlib
IMZ=hashlib.md5(np.nan_to_num(NIT).tobytes()+np.asarray(QT).tobytes()+repr((list(QB),CH,KT,SN,DN,SS_)).encode()).hexdigest()[:10]
RS_=tempfile.gettempdir()+'/clio_rs'
def rs_al(b):                                       # konum rasterini sakla: boya denemeleri hızlı olsun
    os.makedirs(RS_,exist_ok=True); f='%s/%s_%s.npz'%(RS_,b,IMZ)
    if os.path.exists(f): z=np.load(f); return z['M'],z['d']
    M=raster(b); d=np.isfinite(M[...,0]); L,lab=cv2.distanceTransformWithLabels((~d).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); idx=np.zeros(lab.max()+1,np.int64); yy,xx=np.nonzero(d); idx[lab[yy,xx]]=yy*d.shape[1]+xx; M=M.reshape(-1,7)[idx[lab]]; os.makedirs('rs',exist_ok=True); np.savez(f,M=M.astype(np.float32),d=d); return M,d
def al(T,u,v):                                      # tuvalden örnekle: renk3,kat,pur,met,yuk,cam,isik3
    X=((u-T.u0)*T.ppm-.5).astype(np.float32); Y=((T.v1-v)*T.ppm-.5).astype(np.float32); r=lambda a:cv2.remap(a,X,Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); return np.dstack([r(T.renk),r(T.kat),r(T.pur),r(T.met),r(T.yuk*1000),r(T.cam),r(T.isik)])
def ic_maske(T):
    m=np.zeros((T.h,T.w),np.float32)
    for D_ in [T.dis]+([T.bant] if getattr(T,'bant',None) is not None else []): K,a=T.alan(D_); m[K]=np.maximum(m[K],a)
    return m
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(4) as ex:
    fs=dict(sol=ex.submit(yan_boya,True,1),sag=ex.submit(yan_boya,True,-1),arka=ex.submit(arka_boya),on=ex.submit(on_boya),ust=ex.submit(ust_boya)); TV={k:v.result() for k,v in fs.items()}
LT.ic=ic_maske(LT); FT_.ic=ic_maske(FT_); say('tuvaller')
# kaput yan aralığı: yüzeye oturtulmuş üç boyutlu eğri (iki izdüşümün sınırında çizgi kopmasın)
KPE=np.vstack([[(2.303,1.02,.641),(2.345,1.01,.660),(2.385,.995,.688)],E3('kaput')[::-1],E3('far_ust')[::-1]]); _l,_r,_=RI.intersects_location(KPE*[1,0,1]+[0,3,0],np.tile([0,-1.,0],(len(KPE),1)),multiple_hits=False); _k=KPE.copy(); _k[_r]=_l; KPE=np.where(np.abs(_k[:,1]-KPE[:,1])[:,None]<.03,_k,KPE)
ZBE=np.array([(1.50,.62),(1.575,.60),(1.60,.575),(1.66,.580),(1.80,.600),(1.965,.630),(2.12,.658),(2.225,.672),(2.268,.670),(2.303,.655),(2.345,.672),(2.385,.70),(2.413,.715),(2.48,.735),(2.564,.739),(2.654,.740),(2.741,.734),(2.795,.734),(2.949,.737),(3.089,.690),(3.208,.613),(3.312,.533)])
def cizgi3(C,X,Y,Z,E,w=.0050):                      # sac aralığı (üç boyutlu uzaklıkla)
    q=np.stack([X,Y,Z],-1); lo,hi=E.min(0)-.03,E.max(0)+.03; I=np.nonzero(((q>lo)&(q<hi)).all(-1)); 
    if not len(I[0]): return
    p=q[I].astype(np.float64); d=np.full(len(p),9.)
    for a,b in zip(E[:-1],E[1:]): v=b-a; t=np.clip(((p-a)@v)/(v@v),0,1); d=np.minimum(d,np.linalg.norm(p-a-t[:,None]*v,axis=1))
    c=C[I]; g=np.exp(-(d/.009)**2); c[:,:3]*=(1-.12*g)[:,None]; c[:,6]-=4.5*np.exp(-(d/(w*.62))**2); m=np.clip((w/2-d)*900+.5,0,1)[:,None]; c[:,:3]=c[:,:3]*(1-m)+np.array([20,21,23])*m; c[:,3:4]*=1-m; c[:,4:5]=c[:,4:5]*(1-m)+.8*m; C[I]=c
KAN=11; AT_=np.zeros((N,N,KAN),np.float32); AT_[...,:3]=BEYAZ; AT_[...,3]=1; AT_[...,4]=.2; AT_[...,5]=.03; DOLU=np.zeros((N,N),np.uint8); NM=np.zeros((N,N,2),np.float32)
def bolge(b):
    if b in('lamba','far'):
        T=LT if b=='lamba' else FT_; x0,y0,w,h=KT[b]; u=T.u0+(np.arange(w*SS_)+.5)/SS_/CH[b][2]; v=T.v1-(np.arange(h*SS_)+.5)/SS_/CH[b][2]; U,V=np.meshgrid(u,v); C=al(T,U,V); d=np.ones((h*SS_,w*SS_),bool)
    else:
        M,d=rs_al(b)
        if b in('yan','yanS','yanD','ust'):         # ince ağın dışında kalan benekler: düz izdüşümde yer doğrudan bilinir (seyrek örgü oraya taşar)
            x0,y0,w,h=KT[b]; M=M.copy(); UU,VV=np.meshgrid(SIN[b][0]+(np.arange(w*SS_)+.5)/SS_/CH[b][2],SIN[b][3]-(np.arange(h*SS_)+.5)/SS_/CH[b][2]); o=~d; M[o,0]=(UU if b=='ust' else 3.17-UU)[o]; M[o,2 if b=='ust' else 1]=VV[o]
            if b in('yan','ust'):                       # ön cam dibi ve direk: üçüncü koordinat yüzeyden ışınla bulunur
                q=o&(M[...,0]>1.45)&(M[...,0]<3.32); q&=(M[...,1]>.80) if b=='yan' else True; I_=np.nonzero(q); O_=np.column_stack([M[I_][:,0],M[I_][:,1] if b=='yan' else np.full(len(I_[0]),3.),np.full(len(I_[0]),3.) if b=='yan' else np.maximum(M[I_][:,2],.0015)]); l_,r_,_=RI.intersects_location(O_,np.tile([0,0,-1.] if b=='yan' else [0,-1.,0],(len(O_),1)),multiple_hits=False); ek_=2 if b=='yan' else 1; M[I_[0][r_],I_[1][r_],ek_]=l_[:,ek_]
        X,Y,Z=M[...,0],M[...,1],np.abs(M[...,2]); nx,ny,nz,ko=(M[...,k] for k in(3,4,5,6))
        if b in('arka','on'): kd=ys(Y,.50,.60)*.0 if b=='arka' else 1-ys(Y,.50,.60); w_=ys(np.abs(nz)/(np.abs(nx)+np.abs(nz)+1e-6),.56+.26*kd,.66+.26*kd)[...,None]; C=al(TV[b],Z,Y)*(1-w_)+al(TV['sol'],X,Y)*w_
        elif b in('yan','ust'):
            k_=((X>1.50)&(X<3.31)&(Y>.66)); u_=np.where(k_,1-ys(Z-np.interp(X,*ZBE.T),-.002,.002),0. if b=='yan' else 1.)[...,None]; C=al(TV['sol'],X,Y)*(1-u_)+al(TV['ust'],X,Z)*u_; cizgi3(C,X,Y,Z,KPE)      # ön cam, ızgara paneli ve kaput üstten; direk ve çamurluk yandan
        elif b in('yanS','yanD'): C=al(TV['sag'],X,Y)
        else: C=al(TV['arka'],Z,Y)
        if b in('arka','yan','on'):                 # uzak görünüş için lambalar gövdede de var
            for T,S,bn in((LT,SA_,('arka','yan')),(FT_,SF_,('on','yan'))):
                if b not in bn: continue
                s=np.interp(ko,np.arange(nA),S).astype(np.float32); ok=(ko<76) if T is LT else (ko>100); i=(s>T.u0)&(s<T.u1)&(Y>T.v0)&(Y<T.v1)&ok; ms=cv2.remap(T.ic,((s-T.u0)*T.ppm-.5).astype(np.float32),((T.v1-Y)*T.ppm-.5).astype(np.float32),cv2.INTER_LINEAR)*i; Q=al(T,s,Y); Q[...,6]=C[...,6]; C=C*(1-ms[...,None])+Q*ms[...,None]
    x0,y0,w,h=KT[b]; k=lambda a:cv2.resize(a.astype(np.float32),(w,h),interpolation=cv2.INTER_AREA); C=np.dstack([k(C[...,:4]),k(C[...,4:8]),k(C[...,8:])]); H=C[...,6]/1000; H=cv2.GaussianBlur(H,(0,0),.95); px=1/CH[b][2]; gx=np.gradient(H,axis=1)/px; gy=np.gradient(H,axis=0)/px; g_=np.hypot(gx,gy)+1e-9; e_=np.minimum(1,.6*np.tanh(g_/.6)/g_); gx=gx*e_; gy=gy*e_; return b,C,np.dstack([gx,gy]),k(d.astype(np.float32))>0
def on_hazirla():
    eks=[b for b in ['yan','arka','ust','on','arkacam','yanS','yanD'] if not os.path.exists('%s/%s_%s.npz'%(RS_,b,IMZ))]
    if eks:
        import multiprocessing as mp; ctx=mp.get_context('fork'); ps=[ctx.Process(target=rs_al,args=(b,)) for b in eks]
        for i in range(0,len(ps),4): [p.start() for p in ps[i:i+4]]; [p.join() for p in ps[i:i+4]]
cv2.setNumThreads(1); on_hazirla(); say('raster')
with ThreadPoolExecutor(4) as ex:
    for b,C,g,d in ex.map(bolge,['yan','arka','ust','on','arkacam','yanS','yanD','lamba','far']):
        x0,y0,w,h=KT[b]; AT_[y0:y0+h,x0:x0+w]=C; NM[y0:y0+h,x0:x0+w]=g; DOLU[y0:y0+h,x0:x0+w]=1
say('bolgeler')
# plaka, üçüncü fren, renk pulları
def dik(b,T): x0,y0,w,h=KT[b]; u=T.u0+(np.arange(w*2)+.5)/2/CH[b][2]; v=T.v1-(np.arange(h*2)+.5)/2/CH[b][2]; U,V=np.meshgrid(u,v); C=al(T,U,V); C=np.dstack([cv2.resize(C[...,a:a+4],(w,h),interpolation=cv2.INTER_AREA) for a in(0,4,8)][:3])[...,:KAN]; AT_[y0:y0+h,x0:x0+w]=C; DOLU[y0:y0+h,x0:x0+w]=1
T=Tuval((-.262,.262),(-.058,.058),2400,(238,239,236),0,.42,0); T.hat(yuvarla([(-.257,-.053),(.257,-.053),(.257,.053),(-.257,.053)],.008),.0026,(24,25,27),kapali=True); T.sek([(-.262,-.058),(-.222,-.058),(-.222,.058),(-.262,.058)],(24,66,158)); yaz(T,'TR',700,-.2415,-.030,.021,(240,242,245),hiza='orta'); yaz(T,'34 SINAV 4',700,.018,0,.074,(20,21,23),ara=.035,en=.80,hiza='orta'); dik('plaka',T)
T=Tuval((-.162,.162),(-.002,.030),2400,(112,8,13),1,.10,0); SSx,Yy=np.meshgrid(T.U,T.V); T.renk*=(1+.30*np.sin(SSx*2*np.pi/.018)*(np.abs(SSx)<.118))[...,None]; T.sek([(-.118,.004),(.118,.004),(.118,.024),(-.118,.024)],(196,16,25),op=.55); T.hat([(-.158,.0),(.158,.0),(.158,.028),(-.158,.028)],.004,(30,6,8),kapali=True); T.isikla(*T.alan([(-.14,.003),(.14,.003),(.14,.025),(-.14,.025)]),(1,0,0)); dik('stop3',T)
for a,(i,c,ka_,pu,me) in PAL.items(): x=PX0[0]+i*PX0[2]; AT_[PX0[1]:PX0[1]+PX0[2],x:x+PX0[2]]=np.r_[c,ka_,pu,me,0,0,0,float(a=='sinyal'),0]; DOLU[PX0[1]:PX0[1]+PX0[2],x:x+PX0[2]]=1
# ---------------- örtme: köşe rengi
from trimesh.creation import cylinder
def orten():
    V=[np.vstack([P_,P_*[1,1,-1]])]; F=[AG0.faces]; n=2*len(P_)
    for ad,tk,p,nn,uvp,f in PR:
        if ad not in('ayna','ruzgarlik','ruzgarlik_alt','kivrim'): continue
        for s in((1,-1) if tk==0 else(1,)): V.append(p*[1,1,s]); F.append((f if s>0 else f[:,::-1])+n); n+=len(p)
    for x in(0,2.589):
        for s in(1,-1): c=cylinder(.305,.19,sections=40); V.append(c.vertices+[x,.309,s*.735]); F.append(c.faces+n); n+=len(c.vertices)
    return RayMeshIntersector(trimesh.Trimesh(np.vstack(V),np.vstack(F),process=False),scale_to_box=False)
RO=orten(); rg=np.random.default_rng(3); K_=96
u1,u2=rg.random(K_),rg.random(K_); yo=np.stack([np.sqrt(u1)*np.cos(2*np.pi*u2),np.sqrt(u1)*np.sin(2*np.pi*u2),np.sqrt(1-u1)],1)
def ortme(p,n):
    t=nrm(np.cross(n,np.where(np.abs(n[:,[1]])<.9,[[0,1.,0]],[[1.,0,0]]))); b=np.cross(n,t); D=(yo[None,:,0,None]*t[:,None]+yo[None,:,1,None]*b[:,None]+yo[None,:,2,None]*n[:,None]).reshape(-1,3); O=np.repeat(p+n*.0025,K_,0); loc,ir,_=RO.intersects_location(O,D,multiple_hits=False); h=np.zeros(len(O)); h[ir]=np.exp(-np.linalg.norm(loc-O[ir],axis=1)/.45); return 1-h.reshape(-1,K_).mean(1)
AOG=ortme(P_,NR); say('ortme')
# ---------------- köşe tamponu
VP=[];VN=[];VU=[];VA=[];GR=[]; nv=0
def tampon(p,n,u,a): global nv; VP.append(p);VN.append(n);VU.append(u);VA.append(a); o=nv; nv+=len(p); return o
kim={}
def govde_kose(b,v):
    k=(b,int(v))
    if k not in kim: kim[k]=len(kim)
    return kim[k]
def ucg(q4): q4=np.array(q4); return np.vstack([q4[:,[0,1,2]],q4[:,[0,2,3]]]) if len(q4) else np.zeros((0,3),int)
def yon_duz(F,P,N_): g=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); s=(g*N_[F].sum(1)).sum(1)<0; F=F.copy(); F[s]=F[s][:,::-1]; return F
LG=[]
for tk in(0,1,2): LG.append(('govde',tk,0,[[govde_kose(b,v) for v in q] for q,b,s in zip(QT,QB,QS) if s==tk]))
# seyrek gövdeler: seçilmiş çizgiler
kes=lambda R,L:sorted({int(np.argmin(np.abs(R-a))) for a in L}); Sij=[k[1:] for k,b in zip(QK,QB) if b=='yanS']; Dij=[k[1:] for k,b in zip(QK,QB) if b=='yanD']; si,sj=np.array(Sij).T; di,dj=np.array(Dij).T
def seyrek(lod,ka,ra,kbk,rb):
    I=sorted(set(kes(KA,ka))|({si.min(),si.max()+1} if lod==1 else set())); J=sorted(set(kes(RA,ra))|({sj.min(),sj.max()+1} if lod==1 else set())); C_=kes(KA[jA:jC+1],kbk); W=kes(RB,rb); T3={0:[],1:[],2:[]}
    var=lambda b,q:all((b,int(v)) in uv for v in q)
    for a,b in zip(I[:-1],I[1:]):
        for c,d in zip(J[:-1],J[1:]):
            if z_['bosluk'][a,c]: continue
            q=[idA[a,c],idA[b,c],idA[b,d],idA[a,d]]; ic=a>=si.min() and b<=si.max()+1 and c>=sj.min() and d<=sj.max()+1
            B=['arka'] if KA[b]<=.96+1e-9 else ['on'] if KA[a]>=4.15-1e-9 and RA[d]<=7+1e-9 else ['ust'] if KA[a]>=3.36-1e-9 and RA[c]>=7-1e-9 else ['yan']; assert var(B[0],q),(B,a,b,c,d)
            if ic and lod==1: T3[1].append([govde_kose('yan',v) for v in q]); T3[2].append([govde_kose('yanS',v) for v in q])
            else: T3[0].append([govde_kose(B[0],v) for v in q])
    for a,b in zip(C_[:-1],C_[1:]):
        for c,d in zip(W[:-1],W[1:]):
            q=[idB[a,c],idB[b,c],idB[b,d],idB[a,d]]; B='arkacam' if KA[jA+b]<=.96+1e-9 else 'yan' if RB[d]<=5+1e-9 and not yatik(np.array(q)) else 'ust'; assert var(B,q),(B,a,b,c,d); T3[0].append([govde_kose(B,v) for v in q])
    for tk in(0,1,2):
        if T3[tk]: LG.append(('govde',tk,lod,T3[tk]))
seyrek(1,[0,.2,.38,.46,.54,.62,.70,.78,.87,.96,1.09,1.23,1.41,1.55,1.62,1.9,2.3,2.8,3.36,3.42,3.55,3.72,3.89,4.04,4.15,4.35,4.6,4.9,5.23],[0,1,2,3,4,5,6,7,8.5,10],[.54,.62,.70,.78,.87,.96,1.09,1.3,1.62,2.1,2.6,3.0,3.2,3.36],[0,1,2,3,5,5.6,6.2,7])
seyrek(2,[0,.46,.62,.78,.96,1.23,1.62,2.4,3.36,3.42,3.80,4.15,4.6,5.23],[0,1,3,5,7,10],[.54,.70,.96,1.62,2.6,3.36],[0,3,5,7])
kk=sorted(kim,key=kim.get); vi=np.array([k[1] for k in kk]); go=tampon(P_[vi],NR[vi],np.array([upx(b,*uv[(b,v)]) for b,v in kk]),AOG[vi])
for ad,tk,lod,q in LG: GR.append((ad,tk,lod,yon_duz(ucg(q),P_[vi],NR[vi])+go))
from collections import defaultdict
IL=[0,4,10,16,22,28,34,40]; JL=[0,3,7,10]
bir=defaultdict(list)
for ad,tk,p,n,u,f in PR: bir[(ad,tk)].append((p,n,u,f))
for (ad,tk),L in bir.items():
    o=0; pp=[];nn=[];uu=[];ff=[]
    for p,n,u,f in L: pp.append(p);nn.append(n);uu.append(u);ff.append(f+o); o+=len(p)
    p,n,u,f=map(np.vstack,(pp,nn,uu,ff)); a=ortme(p,nrm(n)); a=np.ones(len(a)) if ad in('lamba','far') else np.maximum(a,.45) if ad in('yazi','amblem','plaka','on_plaka','on_amblem','kol') else a; o=tampon(p,n,u,a); GR.append((ad,tk,0,yon_duz(f,p,n)+o))
    if ad in('lamba','far'): q=[(I0*11+J0,I1*11+J0,I1*11+J1,I0*11+J1) for I0,I1 in zip(IL[:-1],IL[1:]) for J0,J1 in zip(JL[:-1],JL[1:])]; GR.append((ad,tk,1,yon_duz(ucg(q),p,n)+o))
say('tampon',nv,'ucgen',{l:sum(len(g[3])*(2 if g[1]==0 else 1) for g in GR if g[2]==l) for l in(0,1,2)})
P=np.vstack(VP)-[1.411,0,0]; NN=nrm(np.vstack(VN)); UU=np.vstack(VU)/N; AA=np.concatenate(VA)
b64=lambda a:base64.b64encode(a.tobytes()).decode()
# yüzey sorguları: z(x,y), y(x,z)
xs=np.arange(-.62,3.5,.02); yy=np.arange(.16,1.48,.02); zz=np.arange(0,.94,.02)
def isinla(O,D): loc,ir,_=RI.intersects_location(O,np.repeat(np.array(D,float)[None],len(O),0),multiple_hits=False); r=np.zeros((len(O),3)); r[ir]=loc; return r
G=np.array([(x,y,3.) for x in xs for y in yy]); YZ=isinla(G,(0,0,-1))[:,2].reshape(len(xs),len(yy)); G=np.array([(x,3.,max(z,.0015)) for x in xs for z in zz]); YY=isinla(G,(0,-1,0))[:,1].reshape(len(xs),len(zz))
c=lambda p:[[round(float(a)-1.411,4),round(float(b),4)] for a,b in p]; ici=yuvarla([(2.303,-.03),(2.292,.32),(2.235,.60),(2.17,.632),(1.965,.592),(1.70,.540),(1.655,.50),(1.632,.25),(1.625,-.03)],[0,.05,.04,.03,.05,.04,.05,.05,0]); onc=[q for q in ici if q[1]>=0]; onc=np.vstack([onc,[(x,-z) for x,z in onc[::-1]]]); ar=yuvarla([(-.03,1.30),(.36,1.287),(.412,1.262),(.438,1.216),(.441,1.167),(.426,1.122),(.385,1.088),(.327,1.077),(.144,1.074),(.075,1.092),(.045,1.099),(-.03,1.099)],[0,.03,.03,.02,.02,.02,.03,.03,.03,.02,.02,0]); ar=np.array([q for q in ar if q[0]>=0]); ar=np.vstack([ar,ar[::-1]*[-1,1]])
J=dict(n=N,kose=int(nv),P=b64(np.round(P*1e4).astype(np.int16)),N=b64(np.round(NN*32767).astype(np.int16)),U=b64(np.round(UU*65535).clip(0,65535).astype(np.uint16)),A=b64(np.round(AA*255).clip(0,255).astype(np.uint8)),grup=[dict(ad=a,tk=t,lod=l,I=b64(f.astype(np.uint16))) for a,t,l,f in GR],cam=dict(on=c(onc),yan1=c(yuvarla(oncam,.02)),yan2=c(yuvarla(arcam,.02)),yan3=c(yuvarla(ucgen,.012)),arka=[[round(float(a),4),round(float(b),4)] for a,b in ar]),yuz=dict(x=[round(xs[0]-1.411,4),.02,len(xs)],y=[.16,.02,len(yy)],z=[0,.02,len(zz)],Z=b64(np.round(YZ*1e4).astype(np.int16)),Y=b64(np.round(YY*1e4).astype(np.int16))))
json.dump(J,open(CIK+'govde.json','w'),separators=(',',':')); say('govde.json',os.path.getsize(CIK+'govde.json')//1024,'KB')
# ---------------- dokular
L,lab=cv2.distanceTransformWithLabels((DOLU==0).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); idx=np.zeros(lab.max()+1,np.int64); a,b=np.nonzero(DOLU); idx[lab[a,b]]=a*N+b; dol=idx[lab]; AT_=AT_.reshape(-1,KAN)[dol].reshape(N,N,KAN); NM=NM.reshape(-1,2)[dol].reshape(N,N,2)*(L[...,None]<3)
gr=np.random.default_rng(5).normal(0,1,(N,N)).astype(np.float32); pl=(AT_[...,3]<.5)&(AT_[...,5]<.2)&(AT_[...,4]>.5); NM+=np.dstack([gr,np.roll(gr,7,0)])*.05*pl[...,None]
nn=np.dstack([-NM[...,0],-NM[...,1],np.ones((N,N),np.float32)]); nn/=np.linalg.norm(nn,axis=2)[...,None]; I8=lambda a:np.round(a).clip(0,255).astype(np.uint8)
def yazr(ad,a,**k): Image.fromarray(I8(a)).save(CIK+ad,**k); say(ad,os.path.getsize(CIK+ad)//1024,'KB')
with ThreadPoolExecutor(4) as ex:
    h=lambda a:cv2.resize(a.astype(np.float32),(N//2,N//2),interpolation=cv2.INTER_AREA)
    fs=[ex.submit(yazr,'renk.webp',AT_[...,:3],quality=93,method=5),ex.submit(yazr,'pm.webp',np.dstack([AT_[...,3]*255,AT_[...,4]*255,AT_[...,5]*255]),quality=92,method=5),ex.submit(yazr,'normal.webp',nn*127.5+127.5,lossless=True,method=4),ex.submit(yazr,'isik.webp',np.dstack([h(AT_[...,8+k]) for k in range(3)])*255,quality=90,method=5),ex.submit(yazr,'dolu.webp',np.dstack([255-h(AT_[...,7])*255]*3),quality=92,method=5)]; [f.result() for f in fs]
