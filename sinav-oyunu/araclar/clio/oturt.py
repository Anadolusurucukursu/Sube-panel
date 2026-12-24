exec(open('govde.py').read())
def normaller(P):
    n=np.zeros_like(P); a=P[Q[:,0]];b=P[Q[:,1]];c=P[Q[:,2]];d=P[Q[:,3]]; f=np.cross(c-a,d-b)
    for i in range(4): np.add.at(n,Q[:,i],f)
    n/=np.linalg.norm(n,axis=1)[:,None]+1e-12; return n
if normaller(P0)[idA[60,25]][2]<0: Q=Q[:,::-1]
# ikinci fark satırları
YUM={int(idA[i,j]):.22 for j in range(mA) if abs(RA[j]-7)<1e-9 for i in range(nA) if KA[i]<.5}
YUM.update({int(idA[i,j]):.45 for j in range(mA) if abs(RA[j]-4)<1e-9 for i in range(nA) if KA[i]<.6})
YUM.update({int(i):.3 for i in idA[jC:,-1]})
def fark(ids,P):                            # ids: çizgiler (dizi listesi), [::] ardışık köşeler
    I=[];J=[];V=[];r=0
    for L in ids:
        L=np.asarray(L); dik=abs(P[L[-1],1]-P[L[0],1])>.12; p=P[L]; h=np.maximum(np.linalg.norm(np.diff(p,axis=0),axis=1),.004)
        for i in range(1,len(L)-1):
            h1,h2=h[i-1],h[i]; w=((h1+h2)/2)**.5*(YUM.get(int(L[i]),1) if dik else 1); s=2/(h1+h2)*w; I+=[r]*3; J+=[L[i-1],L[i],L[i+1]]; V+=[s/h1,-s*(1/h1+1/h2),s/h2]; r+=1
    return sp.csr_matrix((V,(I,J)),shape=(r,N))
CZ=[idA[i][RA>=(1-1e-9 if any(a+1e-9<KA[i]<b-1e-9 for a,b in((.96,1.62),(3.42,4.15))) else 0)] for i in range(nA)]+[idA[:,j] for j in range(mA) if RA[j]>=1-1e-9]
for j in range(mA):
    if RA[j]<1-1e-9:
        for a,b in((0,.96),(1.62,3.42),(4.15,5.23)): CZ.append(idA[(KA>=a-1e-9)&(KA<=b+1e-9),j])
CZ+=[idB[i] for i in range(nC)]+[idB[:,j] for j in range(NB+1)]
CZ+=[np.r_[idA[jA+c,-4:-1],idB[c,:4]] for c in range(nC)]+[np.r_[idA[jA-w,-4:-1],idB[:4,w]] for w in range(1,NB+1)]
D2=fark(CZ,P0)
def ornekle(P,m=4):
    t=(np.arange(m)+.5)/m; u,v=np.meshgrid(t,t); u=u.ravel(); v=v.ravel(); W=np.stack([(1-u)*(1-v),u*(1-v),u*v,(1-u)*v],1); X=np.einsum('kc,qcd->qkd',W,P[Q]).reshape(-1,3); return X,W
EG=json.load(open('egriler.json'))
# gövde yüzeyinde kalması gereken eğriler ve sigma (m)
SG={'cam_alt':.002,'bos_ust':.004,'bos_yan':.003,'lamba_ust':.002,'lamba_alt':.003,'kemer':.004,'dlo_alt':.004,'dlo_ust':.004,'kapi1':.004,'kapi2':.004,'ceyrek':.003,'kapak_alt':.003,'on_kapi':.006,'kaput':.01,'far_ust':.01}
NOK={'sensor1':.003,'sensor2':.003,'amblem_alt':.008,'clio_sol':.004,'lamba_ic':.003,'lamba_on':.003,'kapak_sol':.003,'tutamak_sol':.004,'plaka_su':.02,'fin_ust':.003,'fin_alt':.003,'fin_cam_ust':.005,'ar_cam_onust':.006,'ar_cam_onalt':.006,'ar_cam_arkaust':.006,'on_cam_arkaust':.006,'b_ust':.004,'kapi_tepe':.005,'ucgen_ust':.006,'cam_alt_kose':.012,'cam_ust_kose':.006,'refl_dis':.004,'camurluk_alt':.003,'siyah_solalt':.005,'ceyrek_lamba':.003,'lamba_ust_ara':.003,'lamba_ic_alt':.003,'lamba_alt_ara':.003,'ceyrek_tampon':.004,'arka_kapi_ust':.004,'arka_kapi_alt':.005,'on_arka_kapi':.004}
KP=[];KS_=[];AD=[]
for a,s in SG.items():
    L=np.array(EG[a]); L=L[:27] if a=='cam_alt' else L[L[:,0]<-.39] if a=='lamba_alt' else L[:-6] if a=='kaput' else L; KP.append(L); KS_.append(np.full(len(L),s*len(L)**.5/3))
for a,s in NOK.items(): KP.append(np.array([Z0[a]]) if a in (Z0:=json.load(open('cozum.json'))['X']) else np.zeros((0,3))); KS_.append(np.full(len(KP[-1]),s))
AD=sum([[a]*len(L) for a,L in zip([*SG,*NOK],KP)],[]); KP=np.vstack(KP); KS_=np.concatenate(KS_); KP[:,2]=np.abs(KP[:,2])
yc=lambda F,*L:np.array([F(*p) for p in L]); cok=lambda P,n=3:np.vstack([P[:-1]+(P[1:]-P[:-1])*t for t in np.arange(n)/n]+[P[-1:]])
SL=[('s',yc(S1,(10,57),(100,55),(200,55),(300,58),(400,61))),('s',yc(S1,(1110,235),(1150,300),(1185,360))),('s',yc(S1,(1225,402),(1250,412),(1290,435),(1320,458),(1338,478))),('s',yc(S1,(1392,634),(1400,650),(1412,700),(1422,745),(1440,800),(1453,860),(1460,920),(1464,980),(1460,1030),(1453,1060))),
('g',yc(G1,(10,57),(100,53),(200,50),(300,49),(400,50),(500,54),(580,59))),('g',yc(G1,(1190,245),(1230,300),(1260,350))),('g',yc(G1,(1300,380),(1340,400),(1375,425))),('g',yc(G1,(1428,610),(1435,650),(1450,700),(1468,740),(1478,800),(1482,860),(1480,920),(1472,960))),
('m',yc(M1,(1230,230),(1260,290),(1280,340))),('m',yc(M1,(1310,400),(1350,410),(1400,440),(1435,478))),('m',yc(M1,(1480,640),(1500,720),(1508,800),(1510,880),(1508,960),(1495,1035))),
('q',yc(Q1,(5,68),(60,66),(120,65),(200,60),(280,57))),('q',yc(Q1,(1060,250),(1120,320),(1160,375))),('q',yc(Q1,(1200,418),(1230,430),(1270,455),(1295,485))),('q',yc(Q1,(1325,640),(1340,680),(1355,740),(1375,780),(1390,810),(1408,900),(1412,960),(1405,1040))),('q',yc(Q2,(1400,45),(1200,52),(1000,65),(900,75),(800,90),(700,115),(620,145),(540,190),(480,235),(430,280),(390,312))),('q',yc(Q2,(210,440),(150,480),(100,525),(60,580),(47,618))),
('y',yc(Y1,(100,668),(130,640),(180,605),(240,570),(300,540),(370,510),(450,483),(540,460),(660,437),(750,423),(830,407))),('y',yc(Y1,(900,378),(960,345),(1020,310),(1080,278),(1140,245),(1200,216),(1260,192),(1320,172),(1380,156),(1440,144))),('y',yc(Y2,(0,145),(60,133),(120,122),(180,114),(240,110),(360,108),(540,112),(740,117),(830,120))),('y',yc(Y2,(960,122),(1000,126),(1040,128))),
('y',yc(Y2,(1290,270),(1320,300),(1360,335))),('y',yc(Y2,(1400,370),(1415,390),(1430,425))),('y',yc(Y2,(1470,640),(1485,665),(1493,690),(1493,720))),('y',yc(Y2,(1490,790),(1495,835),(1491,860))),('y',yc(Y1,(60,845),(62,810),(70,760),(85,715)))]
CI=[];DI=[];SI=[]
for f,L in SL:
    L=cok(L); c,d=isin(f,L); 
    for q in d: CI.append(c); DI.append(q); SI.append(.004 if f!='y' else .005)
CI=np.array(CI);DI=np.array(DI);SI=np.array(SI)
P=P0.copy(); ag=float(sys.argv[1]) if len(sys.argv)>1 else .5; ag2=float(sys.argv[2]) if len(sys.argv)>2 else 1.2; ad=sys.argv[3] if len(sys.argv)>3 else 'ag.npz'
ek_z=sp.csr_matrix((np.ones(len(orta)),(np.arange(len(orta)),orta)),shape=(len(orta),N))
# orta çizgide ayna sürekliliği: komşu farkı (x,y) için ikinci fark = 2(P1-P0)
kom=[(idA[0,j],idA[1,j]) for j in range(mA)]+[(idA[-1,j],idA[-2,j]) for j in range(mA)]+[(idB[c,-1],idB[c,-2]) for c in range(1,nC-1)]
hk=np.array([max(.004,np.linalg.norm(P0[a]-P0[b])) for a,b in kom]); Do=sp.csr_matrix((np.r_[2/hk**1.5,-2/hk**1.5],(np.r_[np.arange(len(kom)),np.arange(len(kom))],np.r_[[a for a,b in kom],[b for a,b in kom]])),shape=(len(kom),N))
def koseGevset(P,nc=14,nw=18,it=400):
    P=P.copy(); K=P[idB[:nc+1,:nw+1]]
    for _ in range(it): K[1:-1,1:-1]=.25*(K[:-2,1:-1]+K[2:,1:-1]+K[1:-1,:-2]+K[1:-1,2:])
    P[idB[1:nc,1:nw]]=K[1:-1,1:-1]; return P
P0=koseGevset(P0); P=P0.copy()
for tur in range(5):
    X,W=ornekle(P); n=normaller(P); nq=(W[None,:,:,None]*n[Q][:,None]).sum(2).reshape(-1,3); nq/=np.linalg.norm(nq,axis=1)[:,None]; T=cKDTree(X)
    d,i=T.query(KP); sat=[];rhs=[];agr=[]
    def ekle(i,hed,s,nr):
        q,k=np.divmod(i,W.shape[0]); w=W[k]; r=np.arange(len(i)); m=[sp.csr_matrix(((w*nr[:,e:e+1]).ravel(),(np.repeat(r,4),Q[q].ravel())),shape=(len(i),N)) for e in range(3)]; g=1/s; sat.append(sp.hstack([sp.diags(g)@x for x in m])); rhs.append(g*(nr*hed).sum(1)); return np.abs(((X[i]-hed)*nr).sum(1))
    kaba=1/(1+(d/.06)**2)**.5; h1=ekle(i,KP,KS_/kaba,nq[i])
    # siluet: ışına en yakın, normali ışına dik örnek
    J=[];H=[];S_=[];NR=[]
    X4,nq4=X,nq; X,W2=ornekle(P,2); nq=(W2[None,:,:,None]*n[Q][:,None]).sum(2).reshape(-1,3); nq/=np.linalg.norm(nq,axis=1)[:,None]
    for z in range(len(CI)):
        en=None
        for ay in(1,-1):
            C=CI[z]*[1,1,ay]; dd=DI[z]*[1,1,ay]; v=X-C; t=v@dd; u=v-t[:,None]*dd; uz=np.sqrt((u**2).sum(1)); dik=np.abs(nq@dd); m=uz+dik*.25; m[(uz>.12)|(dik>.35)]=9; b=m.argmin()
            if m[b]<9 and (en is None or m[b]<en[0]): en=(m[b],b,C+dd*t[b])
        if en: J.append(en[1]); H.append(en[2]); S_.append(SI[z]); NR.append(nq[en[1]])
    W=W2; J=np.array(J); h2=ekle(J,np.array(H),np.array(S_),np.array(NR))
    print(tur,'egri %.1f mm (en cok %.1f)  siluet %d/%d %.1f mm (%.1f)'%(1000*np.sqrt((h1**2).mean()),1000*h1.max(),len(J),len(CI),1000*np.sqrt((h2**2).mean()),1000*h2.max()),flush=True)
    if tur==4: break
    Dg=sp.vstack([D2*(1/ag),Do*(1/ag)]); Dm=D2*(1/ag2); G=sp.vstack([sp.block_diag([Dg,Dg,D2*(1/ag)]),sp.eye(3*N)*(1/.15),*sat,sp.hstack([sp.csr_matrix((len(orta),2*N)),ek_z*1e4]),sp.block_diag([Dm,Dm,Dm])]).tocsr(); p0=P0.T.ravel(); b=np.concatenate([G[:Dg.shape[0]*2+D2.shape[0]+3*N]@p0,*rhs,np.zeros(len(orta)),np.zeros(3*Dm.shape[0])])
    P=sl.spsolve((G.T@G).tocsc(),G.T@b).reshape(3,N).T
AD=np.array(AD); print(' '.join('%s:%.0f/%.0f'%(a,1000*np.sqrt((h1[AD==a]**2).mean()),1000*h1[AD==a].max()) for a in [*SG,*NOK]))
np.savez(ad,P=P,P0=P0,Q=Q,idA=idA,idB=idB,KA=KA,RA=RA,RB=RB,bosluk=bosluk); print('kayma ort %.1f mm en cok %.1f mm'%(1000*np.linalg.norm(P-P0,axis=1).mean(),1000*np.linalg.norm(P-P0,axis=1).max()))

f=np.cross(P[Q[:,2]]-P[Q[:,0]],P[Q[:,3]]-P[Q[:,1]]); f/=np.linalg.norm(f,axis=1)[:,None]+1e-12; n=normaller(P); u=(f[:,None]*n[Q]).sum(2).min(1); b=np.argsort(u)[:8]; print('ters/kirik',(u<.5).sum(),(u<.8).sum(),[(round(float(u[i]),2),P[Q[i]].mean(0).round(2).tolist()) for i in b])
