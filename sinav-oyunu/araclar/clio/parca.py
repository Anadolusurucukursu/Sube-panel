from yukle import govdesi; exec(govdesi('kaplama'))
from scipy.interpolate import LinearNDInterpolator
PR=[]                                               # (ad, takım, P, N, UV px, F)   takım: 0 ayna, 1 sol, 2 sağ, 3 tek
def nrm(v): return v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-12)
def izgara(P,kapali_u=False,yon=None):              # P: a x b x 3 -> normaller ve yüzler
    a,b=P.shape[:2]; du=np.gradient(P,axis=0) if not kapali_u else np.roll(P,-1,0)-np.roll(P,1,0); dv=np.gradient(P,axis=1); n=nrm(np.cross(du,dv)); I=np.arange(a*b).reshape(a,b); r=a if kapali_u else a-1; i=np.arange(r)[:,None]; j=np.arange(b-1)[None]; i2=(i+1)%a; q=np.stack([np.broadcast_to(x,(r,b-1)) for x in (I[i,j],I[i2,j],I[i2,j+1],I[i,j+1])],-1).reshape(-1,4); F=np.vstack([q[:,[0,1,2]],q[:,[0,2,3]]])
    return P.reshape(-1,3),n.reshape(-1,3),F
def yonelt(P,N_,F,dis):                             # dis: beklenen dış yön (vektör veya merkez noktadan uzak)
    g=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); t=(g*dis(P[F].mean(1))).sum(); 
    if t<0: F=F[:,::-1]
    if (N_*dis(P)).sum()<0: N_=-N_
    return P,N_,F
def koyp(ad,tk,P,N_,F,uvp): 
    uvp=np.broadcast_to(np.array(uvp,float),(len(P),2)) if np.ndim(uvp)==1 else uvp; PR.append((ad,tk,np.asarray(P,float),np.asarray(N_,float),np.asarray(uvp,float),np.asarray(F,int)))
def duz(ad,tk,L,uvp,dis):                           # düz çokgen (dışbükey), köşeleri ayrı
    L=np.array(L,float); n=nrm(np.cross(L[1]-L[0],L[2]-L[0])); F=np.array([(0,i,i+1) for i in range(1,len(L)-1)]); 
    if n@np.array(dis)<0: n=-n; F=F[:,::-1]
    koyp(ad,tk,L,np.repeat(n[None],len(L),0),F,uvp)
def kutu3(ad,tk,c,ex,ey,ez,h,uvp,yuzler='xXyYzZ',uvz=None): # yönlü kutu; h yarı boylar
    c=np.array(c,float); E=[np.array(e,float) for e in(ex,ey,ez)]
    for a in range(3):
        for s,k in((-1,'xyz'[a]),(1,'XYZ'[a])):
            if k not in yuzler: continue
            b,d=(a+1)%3,(a+2)%3; o=c+s*h[a]*E[a]; L=[o+u*h[b]*E[b]+v*h[d]*E[d] for u,v in((-1,-1),(1,-1),(1,1),(-1,1))]; duz(ad,tk,L,uvz(k,L) if uvz and uvz(k,L) is not None else uvp,s*E[a])
# yüzey sorguları
ark_=(NR[:,0]<-.25)&(P_[:,0]<.05); XA=LinearNDInterpolator(np.vstack([P_[ark_][:,[2,1]],P_[ark_][:,[2,1]]*[-1,1]]),np.r_[P_[ark_][:,0],P_[ark_][:,0]])
on_=(NR[:,0]>.25)&(P_[:,0]>2.9)&(P_[:,1]<.80); XO=LinearNDInterpolator(np.vstack([P_[on_][:,[2,1]],P_[on_][:,[2,1]]*[-1,1]]),np.r_[P_[on_][:,0],P_[on_][:,0]])
ya_=(NR[:,2]>.3); ZY=LinearNDInterpolator(P_[ya_][:,[0,1]],P_[ya_][:,2])
def kolon(S,s,y,j0,j1):                             # çevre uzunluğu s, yükseklik y -> 3B nokta ve normal
    k=np.interp(s,S if S[0]<S[-1] else S[::-1],np.arange(len(S)) if S[0]<S[-1] else np.arange(len(S))[::-1]) if len(S)==nA else np.interp(s,S,np.arange(len(S))); i=int(min(k,nA-2)); t=k-i; r=[]
    for M in(PA,NR[idA]):
        q=[]
        for ii in(i,i+1): c=PA[ii,j0:j1+1]; q.append([np.interp(y,c[:,1],M[ii,j0:j1+1,e]) for e in range(3)])
        r.append(np.array(q[0])*(1-t)+np.array(q[1])*t)
    return r[0],nrm(r[1])
# 1-2 ---- lamba yamaları: dış çizgi arasında örülmüş ızgara, kenarı gövdeye batık
def yama3(ad,T,S,J,nu,nv,bol,kab):
    ut=T.ut[np.argsort(T.ut[:,0])]; al=T.al[np.argsort(T.al[:,0])]; a0=max(ut[0,0],al[0,0]); a1=min(ut[-1,0],al[-1,0]); t=np.linspace(0,1,nu+1); t=.5-.5*np.cos(np.pi*t)*(.35)-.5*(1-2*t)*.65; s=a0+(a1-a0)*t; tv=np.linspace(0,1,nv+1); tv=tv*.6+.4*(.5-.5*np.cos(np.pi*tv)); P=np.zeros((nu+1,nv+1,3)); U=np.zeros((nu+1,nv+1,2)); D=np.vstack([T.dis,T.dis[:1]])
    for i in range(nu+1):
        lo=np.interp(s[i],*al.T); hi=np.interp(s[i],*ut.T)
        for j in range(nv+1):
            y=lo+(hi-lo)*tv[j]; p,n=kolon(S,s[i],y,*J); a=D[:-1]; b=D[1:]-a; w=np.clip((([s[i],y]-a)*b).sum(1)/np.maximum((b*b).sum(1),1e-12),0,1); e=np.linalg.norm(a+b*w[:,None]-[s[i],y],axis=1).min()
            P[i,j]=p+n*(kab*(1-np.exp(-e/.006))-.0035*np.exp(-(e/.0028)**2)); U[i,j]=upx(bol,s[i],y)
    p,n,F=izgara(P); koyp(ad,0,*yonelt(p,n,F,lambda q:nrm(q-np.array([1.3,.8,0]))),U.reshape(-1,2))
yama3('lamba',LT,SA_,LJ,40,10,'lamba',.0045)
yama3('far',FT_,SF_,FJ,40,10,'far',.005)
# 3 ---- rüzgârlık: yüzeyi kaplama.py kurdu; burada ince arka kenar ve koyu alt yüz eklenir
ns=RN; X=RZ; U=RU; G=RG; p,n,F=izgara(X); p,n,F=yonelt(p,n,F,lambda q:np.array([0,1.,0])); n=n.reshape(ns+1,-1,3); n[:,0]=gn; n[:,1]=nrm(n[:,1]+2*gn); n[:,2]=nrm(2*n[:,2]+gn); koyp('ruzgarlik',0,p,n.reshape(-1,3),F,pal('beyaz'))
kal=np.array([.018*min(1,.28+.72*np.linalg.norm(U[i]-G[i])/.10) for i in range(ns+1)]); al1=X[:,-1]; r1=al1+np.stack([-.0035*kal/.018,-.42*kal,0*kal],1); r2=al1+np.stack([.004*np.ones(ns+1),-kal,0*kal],1); r3=al1+np.stack([.05*np.minimum(1,kal/.018),-kal-.006*kal/.018,0*kal],1); r0=al1+np.stack([-.0022*kal/.018,-.14*kal,0*kal],1); R=np.stack([al1,r0,r1,r2],1); p,n,F=izgara(R); koyp('ruzgarlik',0,*yonelt(p,n,F,lambda q:np.array([-1.,-.2,0])),pal('beyaz'))
cami=np.array([[XA(z,y) for z,y in zip(U[:,2],np.minimum(U[:,1]-.052,1.292))]]).ravel(); cm=np.stack([np.nan_to_num(cami,nan=-.20)+.012,np.minimum(U[:,1]-.052,1.292),U[:,2]*.985],1); cm=np.where((kal[:,None]>.0168),cm,r2+[.03,-.004,0]); R=np.stack([r2,r2*.5+r3*.5,r3,cm],1); p,n,F=izgara(R); koyp('ruzgarlik_alt',0,*yonelt(p,n,F,lambda q:np.array([-.3,-1.,0])),pal('pls'))
# üçüncü fren lambası yuvası
hx=lambda y:-.262+.10*(1.341-y); ud=[(0,1.3415),(.196,1.3405),(.170,1.3095),(0,1.3085)]; L=[(hx(y)-.004,y,z) for z,y in ud]; duz('yuva',0,L,pal('beyaz'),(-1,-.2,0)); gr=[(p_[0]+.055,p_[1]+(.004 if k<2 else .0),p_[2]*.97) for k,p_ in enumerate(L)]
for a,b in((0,1),(1,2),(2,3)): duz('yuva',0,[L[a],L[b],gr[b],gr[a]],pal('beyaz'),(0,1,0) if a==0 else(0,0,1) if a==1 else(0,-1,0))
q=[(-.147,1.3375),(.147,1.3375),(.138,1.3185),(-.138,1.3185)]; duz('stop3',3,[(hx(y)-.0052,y,z) for z,y in q],np.array([upx('stop3',z,(y-1.3185)/.019*.028) for z,y in q]),(-1,-.2,0))
# 4 ---- yan kanatçık: cam ile direk arasında, arkaya çıkan ince kenar
ka=np.array([(-.142,1.286,.509),(-.186,1.225,.524),(-.236,1.156,.545)]); kb=np.array([(-.104,1.267,.556),(-.168,1.206,.565),(-.248,1.150,.556)]); kc=ka+np.array([(-.020,.006,.004),(-.024,.004,.006),(-.004,0,.002)]); f=lambda q:kiv(q,5); A_,B_,C_=f(ka),f(kb),f(kc); R=np.stack([B_+[.001,0,.001],B_*.5+C_*.5+[-.002,.001,.003],C_],1); p,n,F=izgara(R); koyp('kanat',0,*yonelt(p,n,F,lambda q:np.array([-.2,.2,1.])),pal('prl')); R=np.stack([C_,A_+[.004,0,-.002]],1); p,n,F=izgara(R); koyp('kanat',0,*yonelt(p,n,F,lambda q:np.array([-.4,0,-1.])),pal('prl'))
# 5 ---- baklava amblem (arka ve ön): kırıklı halka
def baklava(ad,xf,yc,h,w,hi,wi,kalin,yuk,yon):
    o=np.array([(0,h),(w,0),(0,-h)]); i=np.array([(0,hi),(wi,0),(0,-hi)]); s=(o*.52+i*.48); P=lambda q,d:np.array([xf(q[0],yc+q[1])+yon*d,yc+q[1],q[0]])
    for a,b in((0,1),(1,2)):
        for A,B,da,db in((o,s,.0,yuk),(s,i,yuk,yuk*.45)): duz(ad,0,[P(A[a],da+kalin),P(A[b],da+kalin),P(B[b],db+kalin),P(B[a],db+kalin)],pal('krom'),(yon,.1,0))
        duz(ad,0,[P(o[a],kalin),P(o[b],kalin),P(o[b],-.004),P(o[a],-.004)],pal('krom'),(0,1 if a==0 else -1,.8)); duz(ad,0,[P(i[a],yuk*.45+kalin),P(i[b],yuk*.45+kalin),P(i[b],0),P(i[a],0)],pal('metal'),(0,-1 if a==0 else 1,-.8))
    duz(ad,0,[P(i[0],.0012),P(i[1],.0012),P(i[2],.0012)],pal('beyaz' if yon<0 else 'prl'),(yon,.1,0))
xa=lambda z,y:float(XA(z,y)); xo=lambda z,y:float(np.nan_to_num(XO(z,y),nan=3.40))
baklava('amblem',xa,.923,.0585,.0465,.029,.0225,.0035,.0085,-1)
baklava('on_amblem',lambda z,y:3.412-.10*max(0,y-.60)-.05*z,.612,.081,.0635,.040,.030,.002,.016,1)
# 6 ---- CLIO harfleri: krom şerit
def serit(yol,w,h,kapali=False):
    q=np.array(yol,float); m=len(q); t=np.roll(q,-1,0)-np.roll(q,1,0)
    if not kapali: t[0]=q[1]-q[0]; t[-1]=q[-1]-q[-2]
    t=nrm(t); nn=np.stack([-t[:,1],t[:,0]],1); k=np.ones(m)
    e=nrm(np.roll(q,-1,0)-q); g=nrm(q-np.roll(q,1,0)); c=np.sqrt(np.clip((1+(e*g).sum(1))/2,.3,1)); c[[0,-1]]=c[[0,-1]] if kapali else 1; k=1/c
    S=[(-w/2,-.002),(-w/2,h*.55),(-w/2+.0014,h),(w/2-.0014,h),(w/2,h*.55),(w/2,-.002)]; R=np.array([[(*(q[i]+nn[i]*o*k[i]),d) for o,d in S] for i in range(m)]); P=np.array([[(xa(z,y)-d,y,z) for z,y,d in r] for r in R]); r=range(m if kapali else m-1)
    for j in range(5):
        for i in r: duz('yazi',3,[P[i,j],P[(i+1)%m,j],P[(i+1)%m,j+1],P[i,j+1]],pal('krom'),(-1,0,0) if j==2 else -np.array([.3,nn[i][1]*(1 if j<2 else -1),nn[i][0]*(1 if j<2 else -1)]))
    if not kapali:
        for i,s in((0,-1),(m-1,1)): duz('yazi',3,P[i],pal('krom'),(0,s*t[i][1],s*t[i][0]))
def golgelik(L,w,kapali=False):
    q=np.array(L,float); m=len(q); t=np.roll(q,-1,0)-np.roll(q,1,0)
    if not kapali: t[0]=q[1]-q[0]; t[-1]=q[-1]-q[-2]
    t=nrm(t); nn=np.stack([-t[:,1],t[:,0]],1); a=np.array([(xa(*(q[i]-nn[i]*w/2))-.0007,q[i][1]-nn[i][1]*w/2,q[i][0]-nn[i][0]*w/2) for i in range(m)]); b=np.array([(xa(*(q[i]+nn[i]*w/2))-.0007,q[i][1]+nn[i][1]*w/2,q[i][0]+nn[i][0]*w/2) for i in range(m)])
    for i in range(m if kapali else m-1): k=(i+1)%m; duz('yazi',3,[a[i],a[k],b[k],b[i]],pal('prl'),(-1,0,0))
_serit=serit
def serit(L,w,h,kapali=False):
    L=[tuple(v) for v in L]; q=np.array(L); e0=nrm(q[0]-q[1])*.0013; e1=nrm(q[-1]-q[-2])*.0013; _serit(L,w,h,kapali); golgelik(L if kapali else [tuple(q[0]+e0)]+L[1:-1]+[tuple(q[-1]+e1)],w+.0026,kapali)
yc,hh,w=.812,.0118,.0058; yay=lambda cx,cy,rx,ry,a,b,n=7:[(cx+rx*np.cos(t),cy+ry*np.sin(t)) for t in np.radians(np.linspace(a,b,n))]
serit([(.060,yc+hh)]+yay(.078,yc+hh-.007,.007,.007,90,0,1)[:0]+[(.082,yc+hh)]+yay(.084,yc+hh-.006,.0085,.006,80,10,4)+yay(.084,yc-hh+.006,.0085,.006,-10,-80,4)+[(.082,yc-hh),(.060,yc-hh)],w,.0042)
serit([(.0385,yc+hh+w/2),(.0385,yc-hh),(.0125,yc-hh)],w,.0042); serit([(-.0135,yc+hh+w/2),(-.0135,yc-hh-w/2)],w,.0042)
ox,ow=-.062,.0185; serit(yay(ox+ow-.006,yc+hh-.006,.006,.006,80,10,4)+yay(ox+ow-.006,yc-hh+.006,.006,.006,-10,-80,4)+yay(ox-ow+.006,yc-hh+.006,.006,.006,-100,-170,4)+yay(ox-ow+.006,yc+hh-.006,.006,.006,170,100,4),w,.0042,True)
# 7 ---- plakalar
def plaka(ad,ust,alt,yon,hw=.26):
    u=np.array([ust[0],ust[1],0]); a=np.array([alt[0],alt[1],0]); ey=nrm(u-a); c=(u+a)/2; ex=np.array([ey[1],-ey[0],0])*yon; ez=np.array([0,0,1.]); 
    if ex[0]*yon<0: ex=-ex
    kutu3(ad,3,c-ex*.006,ex,ey,ez,(.007,.062,hw+.006),pal('plkcer')); kutu3(ad,3,c+ex*.0022,ex,ey,ez,(.0012,.056,hw),pal('beyaz'),uvz=lambda k,L:np.array([upx('plaka',(q-c)@ez*(-1 if yon<0 else 1),(q-c)@ey) for q in L]) if k=='X' else None)
plaka('plaka',(-.5985,.5115),(-.6065,.3985),-1); plaka('on_plaka',(3.4475,.4585),(3.4555,.3455),1)
# 8 ---- arka silecek: yuvarlak kesitli göbek ve kol, altında lastiği taşıyan ince gövde
def cubuk(ad,tk,yol,uv,n1=12,kat=5):                 # yol: (z, y, camdan yükseklik, yarı en, yarı kalınlık)
    q=np.array(yol,float); t=np.linspace(0,len(q)-1,(len(q)-1)*kat+1); q=np.stack([np.interp(t,np.arange(len(q)),q[:,e]) for e in range(5)],1); P=np.array([[xa(z,y)-.72*d,y+.69*d,z] for z,y,d,_,_ in q]); T_=nrm(np.gradient(P,axis=0)); nn=nrm(np.array([-.72,.69,0])); B=nrm(np.cross(T_,nn)); a=np.linspace(0,2*np.pi,n1,endpoint=False); c=np.sign(np.cos(a))*np.abs(np.cos(a))**.6; s_=np.sign(np.sin(a))*np.abs(np.sin(a))**.6
    R=P[:,None]+B[:,None]*(q[:,3][:,None]*c)[...,None]+nn*(q[:,4][:,None]*s_)[...,None]; p,n,F=izgara(np.swapaxes(R,0,1),True); M=np.tile(P,(n1,1)); n=np.where(((p-M)*n).sum(1,keepdims=True)<0,-n,n); koyp(ad,tk,p,n,F,uv)
cubuk('silecek',3,[(.026,1.0625,.006,.004,.004),(.022,1.0635,.010,.014,.010),(.006,1.0665,.015,.0195,.015),(-.014,1.070,.017,.0195,.0155),(-.034,1.0735,.018,.0165,.0135),(-.055,1.0765,.019,.0125,.0095),(-.10,1.0805,.021,.0105,.0075),(-.18,1.0865,.021,.009,.006),(-.255,1.091,.018,.0068,.0048),(-.268,1.0915,.017,.002,.002)],pal('pls')); cubuk('silecek',3,[(-.030,1.0893,.005,.0015,.002),(-.040,1.0897,.007,.0045,.006),(-.19,1.0945,.009,.007,.008),(-.335,1.0978,.007,.0045,.006),(-.345,1.098,.006,.0015,.002)],pal('koyu'),n1=8,kat=3)
# 9 ---- kapı kolu
zk=lambda x,y:float(ZY(x,y)); xs=np.linspace(1.128,1.378,15); R=[]
for x in xs:
    e=(x-1.128)/.25; k=np.clip(min(e,1-e)/.10,0,1)**.5; yy=.7885+.010*(e-.5); h=.0098*(.35+.65*k); d=.026*k+.004; z0=zk(x,yy); R.append([(x,yy-h,z0-.004),(x,yy-h,z0+d*.55),(x,yy-h*.45,z0+d),(x,yy+h*.45,z0+d),(x,yy+h,z0+d*.55),(x,yy+h,z0-.004)])
p,n,F=izgara(np.array(R)); koyp('kol',0,*yonelt(p,n,F,lambda q:np.array([0,0,1.])),pal('beyaz'))
# 10 ---- dış ayna: ayak + başlık (gövde rengi kapak, siyah alt), dış yanda sinyal camı
cz,cy,hz,hy=.876,1.011,.100,.063; prof=[(1.846,.93),(1.850,1.0),(1.876,1.03),(1.905,1.0),(1.935,.93),(1.957,.82),(1.978,.65),(1.992,.42),(1.999,.18),(2.0,.01)]; ce=lambda t,n_:np.sign(np.cos(t))*np.abs(np.cos(t))**n_; se=lambda t,n_:np.sign(np.sin(t))*np.abs(np.sin(t))**n_
tha=np.radians(np.r_[np.linspace(-12,192,17),np.array([204,218,234,252,270,288,306,324,336])]); nt=len(tha); R=np.array([[(x-.0075*np.clip(ce(t,.72),-1,1)**2*(1 if x>1.87 else 0),cy+hy*s*se(t,.72)*(1-.13*np.clip(ce(t,.72),0,1))+.004*(x-1.85)/.15,cz+hz*s*ce(t,.72)) for t in tha] for x,s in prof]); p,n,F=izgara(np.swapaxes(R,0,1),True); p,n,F=yonelt(p,n,F,lambda q:nrm(q-np.array([1.89,cy,cz]))); nn_=n.reshape(nt,len(prof),3); nn_[:,-1]=nrm(np.array([1,.06,.12])); nn_[:,-2]=nrm(nn_[:,-3]*.45+nn_[:,-1]*.55); n=nn_.reshape(-1,3); nb_=len(prof)-1; qi=np.arange(nt*nb_); ti=np.tile(qi//nb_,2); hi_=np.tile(qi%nb_,2); alt=ti>=16; sn_=(ti>=24)&(hi_>=2)&(hi_<=4)
def alt_kume(ad,tk,p,n,F,uvp): u,i=np.unique(F,return_inverse=True); koyp(ad,tk,p[u],n[u],i.reshape(-1,3),uvp)
alt_kume('ayna',0,p,n,F[~alt],pal('beyaz')); alt_kume('ayna',0,p,n,F[alt&~sn_],pal('prl')); alt_kume('ayna',0,p,n,F[sn_],pal('sinyal')); th=np.linspace(0,2*np.pi,28,endpoint=False)
R=np.array([[(1.8475,cy+(hy*k-.0005)*se(t,.72)*(1-.13*np.clip(ce(t,.72),0,1)),cz+(hz*k-.0005)*ce(t,.72)) for t in th] for k in(.95,.885)]); p,n,F=izgara(np.swapaxes(R,0,1),True); koyp('ayna',0,*yonelt(p,n,F,lambda q:np.array([-1.,0,0])),pal('prl'))
R=np.array([[(1.8475+a*.010,cy+(hy*.885)*se(t,.72)*(1-.13*np.clip(ce(t,.72),0,1)),cz+(hz*.885)*ce(t,.72)) for t in th] for a in(0,1)]); p,n,F=izgara(np.swapaxes(R,0,1),True); koyp('ayna',0,*yonelt(p,n,F,lambda q:nrm(np.array([1.85,cy,cz])-q)),pal('koyu'))
st=[((1.990,.848,.796),.021,.018),((1.984,.862,.802),.024,.020),((1.972,.892,.818),.031,.023),((1.952,.928,.833),.041,.026),((1.930,.962,.847),.049,.030),((1.916,.988,.856),.052,.034)]; R=np.array([[(c[0]+a*ce(t,.8),c[1]+.2*a*ce(t,.8),c[2]+b*se(t,.8)) for t in np.linspace(0,2*np.pi,14,endpoint=False)] for c,a,b in st]); p,n,F=izgara(np.swapaxes(R,0,1),True); koyp('ayna',0,*yonelt(p,n,F,lambda q:nrm(q*[1,0,1]-np.array([1.955,0,.828]))),pal('prl'))
# 11 ---- anten
R=np.array([[(.150+.052*(1-h)*np.cos(t)-.012*h+(.022*(1-h) if np.cos(t)>0 else 0),1.413+.034*h,.021*(1-h)**.8*np.sin(t)) for t in np.linspace(0,2*np.pi,16,endpoint=False)] for h in(0,.35,.7,.92,1)]); p,n,F=izgara(np.swapaxes(R,0,1),True); koyp('anten',3,*yonelt(p,n,F,lambda q:nrm(q-np.array([.15,1.40,0]))),pal('koyu'))
d=nrm(np.array([-.52,.854,0])); a0=np.array([.138,1.440,0]); R=np.array([[a0+d*s+r*(np.cos(t)*np.array([d[1],-d[0],0])+np.sin(t)*np.array([0,0,1.])) for t in np.linspace(0,2*np.pi,7,endpoint=False)] for s,r in((0,.0042),(.03,.0036),(.19,.0026),(.20,.0004))]); p,n,F=izgara(np.swapaxes(R,0,1),True); koyp('anten',3,*yonelt(p,n,F,lambda q:q-(a0+np.outer((q-a0)@d,d))),pal('koyu'))
# 12 ---- kenar kıvrımları: çamurluk ağzı ve alt kenarların içe dönüşü
j1=jA_(1)
def kivrim(ids,vec,uv,ad='kivrim'): L=P_[ids]; R=np.stack([L,L+vec*.25,L+vec],1); p,n,F=izgara(R); return p,n,F
for a,b,cx in((.96,1.62,0),(3.42,4.15,2.589)):
    ids=idA[(KA>=a-1e-9)&(KA<=b+1e-9),j1]; p,n,F=kivrim(ids,np.array([0,0,-.075]),None); koyp('kivrim',0,*yonelt(p,n,F,lambda q:nrm((np.array([cx,.31,0])-q)*[1,1,0])),pal('koyu'))
for a,b,v in((0,.96,.12),(1.62,3.42,.14),(4.15,5.23,.12)):
    ids=idA[(KA>=a-1e-9)&(KA<=b+1e-9),0]; hn=NR[ids]*[1,0,1]; u_e=np.linalg.norm(P_[ids]-P_[ids[-1 if a==0 else 0]],axis=1); v=v*np.clip(.12+u_e/.16,0,1)[:,None] if a!=1.62 else v; hn=nrm(hn); hn=nrm(hn+np.roll(hn,1,0)+np.roll(hn,-1,0)); p,n,F=kivrim(ids,-hn*v+np.array([0,.012,0]),None); koyp('kivrim',0,*yonelt(p,n,F,lambda q:np.array([0,-1.,0])),pal('koyu'))
for i,s in((np.argmin(abs(KA-.96)),1),(np.argmin(abs(KA-1.62)),-1),(np.argmin(abs(KA-3.42)),1),(np.argmin(abs(KA-4.15)),-1)):
    ids=idA[i,:j1+1]; p,n,F=kivrim(ids,np.array([0,0,-.075]),None); koyp('kivrim',0,*yonelt(p,n,F,lambda q:np.array([s,0,0.])),pal('koyu'))
# 13 ---- egzoz ucu
R=np.array([[(-.455+.15*s+.35*r*np.sin(t),.247+r*np.sin(t)+.075*s,.30+r*np.cos(t)) for t in np.linspace(0,2*np.pi,14,endpoint=False)] for s,r in((.12,.017),(0,.0205),(0,.0225),(1,.0225))]); p,n,F=izgara(np.swapaxes(R,0,1),True); koyp('egzoz',3,*yonelt(p,n,F,lambda q:nrm((q-np.array([0,.275,.30]))*[0,1,1])),pal('koyu'))
if __name__=='__main__':
    print('ucgen',sum(len(p[5])*(2 if p[1]==0 else 1) for p in PR)); 
    from collections import Counter
    c=Counter(); [c.update({p[0]:len(p[5])}) for p in PR]; print(dict(c)); print([p[0] for p in PR if not np.isfinite(p[2]).all()])
