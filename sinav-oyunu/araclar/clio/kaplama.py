import time; T0=time.time()
from yukle import govdesi; exec(govdesi('far'))
N=2048; SS_=2
say=lambda *a:print('%5.1f'%(time.time()-T0),*a,flush=True)
# ---------------- köşe normalleri ve örtme (AO)
F4=Q_; f=np.cross(P_[F4[:,2]]-P_[F4[:,0]],P_[F4[:,3]]-P_[F4[:,1]]); NR=np.zeros_like(P_)
for i in range(4): np.add.at(NR,F4[:,i],f)
NR[np.abs(P_[:,2])<1e-6,2]=0; NR/=np.linalg.norm(NR,axis=1)[:,None]+1e-12
def yumusat(NR,tur=14):                             # normalleri yumuşat: 1-2 mm'lik dalgalar yansımayı bozmasın; keskin kıvrımlar korunur
    ke=np.unique(np.sort(np.vstack([F4[:,[0,1]],F4[:,[1,2]],F4[:,[2,3]],F4[:,[3,0]]]),1),axis=0); a,b=ke.T; or_=P_[:,2]<1e-6
    for _ in range(tur):
        w=np.exp(-((1-(NR[a]*NR[b]).sum(1))/.012)**2)[:,None]/(np.linalg.norm(P_[a]-P_[b],axis=1)[:,None]+.004); S=np.zeros_like(NR); W=np.zeros((len(NR),1)); np.add.at(S,a,NR[b]*w); np.add.at(S,b,NR[a]*w); np.add.at(W,a,w); np.add.at(W,b,w); NR=NR*.45+.55*S/np.maximum(W,1e-9); NR[or_,2]=0; NR/=np.linalg.norm(NR,axis=1)[:,None]+1e-12
    return NR
assert NR[idA[60,25],2]>0
# ---------------- rüzgârlık yüzeyi: tavandaki aralıktan teğet çıkar, arka ucu serbest; altında kalan gövde içeri alınır
from trimesh.proximity import closest_point
AG0=trimesh.Trimesh(np.vstack([P_,P_*[1,1,-1]]),np.vstack([F4[:,[0,1,2]],F4[:,[0,2,3]],F4[:,[0,2,1]]+len(P_),F4[:,[0,3,2]]+len(P_)]),process=False); NR2=np.vstack([NR,NR*[1,1,-1]])
def ustunde(q):                                     # gövdedeki en yakın nokta ve oradaki normal
    p,_,t=closest_point(AG0,q); T=AG0.triangles[t]; b=trimesh.triangles.points_to_barycentric(T,p); n=(NR2[AG0.faces[t]]*b[...,None]).sum(1); return p,n/np.linalg.norm(n,axis=1)[:,None]
GAP=np.array([(.003,1.4045,0),(.002,1.4035,.10),(.002,1.399,.20),(.002,1.389,.30),(-.001,1.377,.378),(.006,1.362,.42),(.004,1.352,.447),(-.009,1.341,.486),(-.039,1.327,.520),(-.071,1.295,.544),(-.100,1.267,.553)]); UC=np.array([(-.258,1.352,0),(-.256,1.351,.06),(-.250,1.3485,.127),(-.236,1.342,.21),(-.217,1.333,.294),(-.197,1.321,.36),(-.177,1.308,.419),(-.160,1.297,.462),(-.143,1.286,.50),(-.122,1.275,.532),(-.106,1.268,.552)])
RN=30; g_=kiv(GAP,8); u_=kiv(UC,8); sg=np.r_[0,np.cumsum(np.linalg.norm(np.diff(g_,axis=0),axis=1))]; su=np.r_[0,np.cumsum(np.linalg.norm(np.diff(u_,axis=0),axis=1))]; tt=np.linspace(0,1,RN+1); RG=np.stack([np.interp(tt*sg[-1],sg,g_[:,e]) for e in range(3)],1); RU=np.stack([np.interp(tt*su[-1],su,u_[:,e]) for e in range(3)],1); RG[0,2]=RU[0,2]=0
RG,gn=ustunde(RG); RG[0,2]=0; RT=(0,.035,.09,.18,.30,.44,.58,.72,.84,.93,1.); RZ=[]
for i in range(RN+1):
    a,b=RG[i],RU[i]; d=b-a; L=np.linalg.norm(d); t=d-gn[i]*(d@gn[i]); t/=np.linalg.norm(t)+1e-9; c1=a+t*L*.42; c2=b-(d/L*.7+t*.3)*L*.30; RZ.append([(1-q)**3*a+3*q*(1-q)**2*c1+3*q*q*(1-q)*c2+q**3*b+gn[i]*(.0016*min(1,q/.03)-.0010) for q in RT])
RZ=np.array(RZ); RZ[0,:,2]=0
_o=np.arange((RN+1)*len(RT)).reshape(RN+1,-1); _q=np.stack([_o[:-1,:-1],_o[1:,:-1],_o[1:,1:],_o[:-1,1:]],-1).reshape(-1,4); RUZ=trimesh.Trimesh(RZ.reshape(-1,3),np.vstack([_q[:,[0,1,2]],_q[:,[0,2,3]]]),process=False)
iv=np.nonzero((P_[:,0]<.03)&(P_[:,0]>-.30)&(P_[:,1]>1.24))[0]; _ri=RayMeshIntersector(RUZ,scale_to_box=False); gd=lambda p:np.linalg.norm(p[:,None]-RG[None],axis=2).min(1); it=np.zeros(len(P_))
for s in(1,-1):
    l,r,_=_ri.intersects_location(P_[iv]+NR[iv]*(-.0 if s>0 else 0),NR[iv]*s,multiple_hits=False); d=((l-P_[iv][r])*NR[iv][r]).sum(1); ok=np.abs(d)<.07; hd=.013*ys(gd(P_[iv][r]),.006,.045); it[iv[r[ok]]]=np.minimum(it[iv[r[ok]]],np.minimum(0,d[ok]-hd[ok]))
print('ruzgarlik altinda itilen kose',(it<0).sum(),'en cok %.1f mm'%(-1000*it.min())); P_=P_+NR*it[:,None]; PA=P_[idA]
f=np.cross(P_[F4[:,2]]-P_[F4[:,0]],P_[F4[:,3]]-P_[F4[:,1]]); NR=np.zeros_like(P_)
for i in range(4): np.add.at(NR,F4[:,i],f)
NR[np.abs(P_[:,2])<1e-6,2]=0; NR/=np.linalg.norm(NR,axis=1)[:,None]+1e-12; NR=yumusat(NR)
# ---------------- atlas yerleşimi: ad -> (x0,y0,piksel/m)
CH={'yan':(2,2,500),'arkacam':(1786,2,405),'arka':(2,614,838),'lamba':(812,614,1660),'on':(812,922,690),'far':(1390,922,920),'ust':(2,1536,555),'yanS':(774,1352,500),'yanD':(1786,232,500),'plaka':(1580,1190,880),'stop3':(1580,1300,1200)}
cells=[]                                            # (köşe4, bölge, takım)   takım: 0 iki yan, 1 yalnız sol, 2 yalnız sağ
nA=len(KA); jA=40; jC=104; nC=jC-jA+1; NB=len(RB)-1; arali=lambda j:RA[j+1]<=1+1e-9
SN=[(.60,2.12),(.565,.775)]; DN=[(-.125,.105),(.785,.985)]
U_ark=np.r_[0,np.cumsum(np.linalg.norm(np.diff(PA[:,jA_(4)][:,[0,2]],axis=0),axis=1))]; U_on=np.r_[np.cumsum(np.linalg.norm(np.diff(PA[::-1,jA_(3)][:,[0,2]],axis=0),axis=1))]; U_on=np.r_[0,U_on][::-1]
d_=np.linalg.norm(np.diff(PA,axis=1),axis=2); VL_=np.concatenate([np.zeros((nA,1)),np.cumsum(d_,axis=1)],1); VL_=VL_-VL_[:,[jA_(4)]]
eg=np.array([.77,.64]); eg/=np.linalg.norm(eg)
uv={}                                               # (bölge,köşe) -> (a,b) metre
def koy(b,v,a,h): uv[(b,int(v))]=(a,h)
def yanuv(b,v): koy(b,v,3.17-P_[v,0],P_[v,1])      # sol yandan bakış: ön solda
def dikdortgen(R):                                  # metre kutusunu kaplayan hücre dizini aralığı
    I=[];J=[]
    for i in range(nA-1):
        if KA[i]<.96-1e-9 or KA[i+1]>4.15+1e-9: continue
        for j in range(len(RA)-1):
            if z_['bosluk'][i,j]: continue
            p=P_[[idA[i,j],idA[i+1,j],idA[i+1,j+1],idA[i,j+1]]]; lo=p.min(0); hi=p.max(0)
            if hi[0]>R[0][0] and lo[0]<R[0][1] and hi[1]>R[1][0] and lo[1]<R[1][1]: I.append(i); J.append(j)
    return min(I),max(I),min(J),max(J)
SR=dikdortgen(SN); DR=dikdortgen(DN)
QT=[]; QB=[]; QS=[]; QK=[]                          # köşeler, bölge, takım, (i,j,A/B)
def ekle(q,b,s,k): QT.append(q); QB.append(b); QS.append(s); QK.append(k)
for i in range(nA-1):
    for j in range(len(RA)-1):
        if z_['bosluk'][i,j]: continue
        q=[idA[i,j],idA[i+1,j],idA[i+1,j+1],idA[i,j+1]]
        if KA[i+1]<=.96+1e-9:
            for v,(a,b) in zip(q,[(i,j),(i+1,j),(i+1,j+1),(i,j+1)]): koy('arka',v,U_ark[a],VL_[a,b])
            ekle(q,'arka',0,(0,i,j))
        elif KA[i]>=4.15-1e-9 and RA[j+1]<=7+1e-9:
            for v,(a,b) in zip(q,[(i,j),(i+1,j),(i+1,j+1),(i,j+1)]): koy('on',v,U_on[a],VL_[a,b])
            ekle(q,'on',0,(0,i,j))
        elif KA[i]>=3.36-1e-9 and RA[j]>=7-1e-9: [koy('ust',v,P_[v,0],P_[v,2]) for v in q]; ekle(q,'ust',0,(0,i,j))
        else:
            kes=lambda R:R[0]<=i<=R[1] and R[2]<=j<=R[3]
            [yanuv('yan',v) for v in q]
            if kes(SR): [yanuv('yanS',v) for v in q]; ekle(q,'yan',1,(0,i,j)); ekle(q,'yanS',2,(0,i,j))
            elif kes(DR): [yanuv('yanD',v) for v in q]; ekle(q,'yan',1,(0,i,j)); ekle(q,'yanD',2,(0,i,j))
            else: ekle(q,'yan',0,(0,i,j))
def yatik(q): n=np.abs(NR[q].mean(0)); return P_[q,0].mean()>1.5 and n[1]>.95*n[2]      # ön cam dibinde yatık yüzler üstten boyanır
for c in range(nC-1):
    for w in range(NB):
        q=[idB[c,w],idB[c+1,w],idB[c+1,w+1],idB[c,w+1]]
        if KA[jA+c+1]<=.96+1e-9: [koy('arkacam',v,P_[v,2],P_[v,0]*eg[0]+P_[v,1]*eg[1]) for v in q]; ekle(q,'arkacam',0,(1,c,w))
        elif RB[w+1]<=5+1e-9 and not yatik(q): [yanuv('yan',v) for v in q]; ekle(q,'yan',0,(1,c,w))
        else: [koy('ust',v,P_[v,0],P_[v,2]) for v in q]; ekle(q,'ust',0,(1,c,w))
QT=np.array(QT); QB=np.array(QB); QS=np.array(QS)
SIN={}                                              # bölge sınırları (metre)
for b in set(QB): a=np.array([uv[(b,int(v))] for v in np.unique(QT[QB==b])]); SIN[b]=(a[:,0].min(),a[:,0].max(),a[:,1].min(),a[:,1].max())
for v in np.unique(idB):                             # seyrek örgü iki izdüşümü de seçebilsin
    if P_[v,0]>.6: ('yan',int(v)) in uv or yanuv('yan',v); ('ust',int(v)) in uv or koy('ust',v,P_[v,0],P_[v,2])
LT=lamba_boya(); FT_=far_boya(); SIN['lamba']=(LT.u0,LT.u1,LT.v0,LT.v1); SIN['far']=(FT_.u0,FT_.u1,FT_.y0,FT_.v1); SIN['plaka']=(-.26,.26,-.056,.056); SIN['stop3']=(-.16,.16,0,.028)
PAL=dict(beyaz=(0,BEYAZ,1,.2,.03),prl=(1,PRL,1,.12,0),pls=(2,PLS,0,.62,0),krom=(3,KRM,0,.13,1),kirmizi=(4,KIR,1,.1,0),turuncu=(5,(226,120,34),1,.12,0),koyu=(6,(17,18,19),0,.85,0),metal=(7,(96,98,101),0,.45,.8),plkcer=(8,(22,23,25),0,.5,0),sinyal=(9,(204,209,213),1,.12,0)); PX0=(1580,1352,24)
def pal(a): return PX0[0]+PAL[a][0]*PX0[2]+PX0[2]/2,PX0[1]+PX0[2]/2
def upx(b,a,h): x0,y0,s=CH[b]; return x0+(a-SIN[b][0])*s,y0+(SIN[b][3]-h)*s
KT={b:(CH[b][0],CH[b][1],int(np.ceil((SIN[b][1]-SIN[b][0])*CH[b][2]))+1,int(np.ceil((SIN[b][3]-SIN[b][2])*CH[b][2]))+1) for b in CH}
if __name__=='__main__':
    for b,k in KT.items(): print('%-8s'%b,k,'->',k[0]+k[2],k[1]+k[3])
    im=np.zeros((N,N),np.uint8)
    for b,(x,y,w,h) in KT.items():
        if x+w>N or y+h>N or im[y-2:y+h+2,x-2:x+w+2].any(): print('CAKISMA/TASMA',b)
        im[y:y+h,x:x+w]=1
    print('dolu %.0f%%'%(100*im.mean()),len(QT))
