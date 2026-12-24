import numpy as np, json
from scipy.optimize import least_squares
from nokta3 import P,BOY
F=['s','g','k','m','q','R','y']; NK=len(F); ad=list(P); n=len(ad); ix={a:i for i,a in enumerate(ad)}
def R(w):
    t=np.linalg.norm(w)+1e-12; k=w/t; K=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
# kamera: konum C, yaw, pitch, roll, f, cx, cy. eksen: x ileri, y yukarı, z sol
def goz(c,X):
    C=c[:3]; y,p,r=c[3:6]; f=c[6]*1000
    ile=np.array([np.cos(p)*np.cos(y),np.sin(p),np.cos(p)*np.sin(y)]); sag=np.cross(ile,[0,1,0]); sag/=np.linalg.norm(sag)
    # x ileri, y yukarı, z sol: ileri x yukarı = sağ? (1,0,0)x(0,1,0)=(0,0,1)=sol -> ters
    sag=-sag; yuk=np.cross(ile,sag); 
    if yuk[1]<0: yuk=-yuk
    s2=np.cos(r)*sag+np.sin(r)*yuk; u2=-np.sin(r)*sag+np.cos(r)*yuk
    d=X-C; z=d@ile; return np.stack([c[7]*100+f*(d@s2)/z, c[8]*100-f*(d@u2)/z],-1),z
x0P=np.zeros((n,3)); x0P[:]=[-.3,.8,.5]
bas={'arka_gobek':(0,.309,.83),'on_gobek':(2.589,.309,.83),'kol_on':(1.35,.8,.85),'kol_arka':(1.17,.8,.85),'on_arka_kapi':(1.05,.95,.82),'arka_kapi_ust':(.2,1.1,.75),'arka_kapi_alt':(.55,.32,.84),'on_kapi_ust':(2.05,.92,.82),'on_kapi_alt':(1.95,.35,.84),'pan_tepe':(1.15,.45,.86),'pan_arkaalt':(.55,.28,.85),'cam_arka_uc':(.0,1.2,.7),'ceyrek_tampon':(-.2,.6,.85),'ceyrek_lamba':(-.3,.8,.8),'kemer_tepe':(0,.66,.86),'camurluk_alt':(-.35,.3,.83)}
for a in ad:
    if a in bas: x0P[ix[a]]=bas[a]
    elif a.endswith('_R') or 'sag' in a: x0P[ix[a]]=[-.55,.8,-.3]
bas.update({'ar_cam_onust':(.85,1.35,.62),'ar_cam_onalt':(.95,1.0,.78),'ar_cam_arkaust':(.2,1.3,.6),'on_cam_arkaust':(1.0,1.36,.62),'gizli_ust':(.2,1.25,.65),'gizli_alt':(.3,1.13,.7),'kapi_tepe':(.15,1.32,.6),'b_ust':(.95,1.38,.6),'ucgen_ust':(1.95,1.12,.7),'dlo_on':(2.2,.92,.76),'sensor1':(-.5,.55,.62),'sensor2':(-.6,.55,.2),'sensor2_R':(-.6,.55,-.2),'R_on_gobek':(2.589,.31,.8),'R_arka_gobek':(0,.31,.8),'kaput_arka':(2.3,.93,.7),'kaput_kose':(2.35,.88,.75),'far_arkaust':(2.7,.85,.75),'far_arkaalt':(2.75,.7,.78),'far_ic':(3.3,.7,.4),'on_kemer_tepe':(2.6,.66,.85),'cam_alt_kose':(2.25,.95,.68),'cam_ust_kose':(1.5,1.36,.55),'cam_alt_kose_R':(2.25,.95,-.68),'cam_ust_kose_R':(1.5,1.36,-.55),'on_amblem_ust':(3.42,.78,0),'on_amblem_alt':(3.44,.62,0)})
c0={'y':[1.3,.75,19.5,-1.5708,0,.018,2.4,5.12,3.4],'m':[-3.2,1.55,1.9,-.55,-.13,0,1.4,5.12,3.3],'q':[-3.0,1.3,3.3,-.8,-.08,0,1.1,5.12,3.4],'R':[7.5,1.3,2.6,-2.75,-.08,0,2.0,5.12,3.7],'s':[-3.6,1.55,3.4,-.72,-.12,0,1.4,5.12,3.2],'g':[-3.6,1.5,3.6,-.75,-.12,0,1.4,5.12,2.9],'k':[-5,1.2,3.4,-.5,-.05,0,2.0,5.12,3.4]}
def ac(v): return v[:9*NK].reshape(NK,9),v[9*NK:].reshape(n,3)
def art(v):
    C,X=ac(v); r=[]
    for k,f in enumerate(F):
        m=[i for i,a in enumerate(ad) if P[a][k] is not None]; q=np.array([P[ad[i]][k] for i in m]); p,z=goz(C[k],X[m]); r.append(((p-q)/1.0).ravel()); r.append(np.maximum(0,.5-z)*100)
        b=BOY[f]; r.append(np.array([(C[k][7]*100-b[0]/2)/(60 if f in 'sg' else 10),(C[k][8]*100-b[1]/2)/(60 if f in 'sg' else 10),C[k][5]/.03]))
    g=lambda a:X[ix[a]]
    ek=[(g('arka_gobek')-[0,.306,.825])/[.0005,.003,.012],(g('on_gobek')-[2.589,.306,.825])/[.002,.003,.012],[(g('arka_gobek')[2]-g('on_gobek')[2])/.003]]
    pl=[g('plaka_'+q) for q in('su','sagu','saga','sola')]
    ek+=[[(np.linalg.norm(pl[0]-pl[1])-.52)/.001,(np.linalg.norm(pl[3]-pl[2])-.52)/.001,(np.linalg.norm(pl[0]-pl[3])-.11)/.001,(np.linalg.norm(pl[1]-pl[2])-.11)/.001,(pl[0][2]+pl[1][2])/.004,(pl[3][2]+pl[2][2])/.004,(pl[0][1]-pl[1][1])/.002,(pl[3][1]-pl[2][1])/.002,(pl[0][0]-pl[1][0])/.002,(pl[3][0]-pl[2][0])/.002]]
    for a in('amblem_ust','amblem_alt','anten','on_amblem_ust','on_amblem_alt'): ek.append([g(a)[2]/.003])
    dy=g('R_on_gobek')[1]-.31; ek+=[(g('R_on_gobek')-[2.589,.33,.80])/[.003,.02,.02],(g('R_arka_gobek')-[0,.33,.80])/[.003,.02,.02],[(g('R_on_gobek')[1]-g('R_arka_gobek')[1])/.004,(g('R_on_gobek')[2]-g('R_arka_gobek')[2])/.01]]
    for a in('cam_alt_kose','cam_ust_kose'): ek.append((g(a)-g(a+'_R')*[1,1,-1])/.003)
    ek.append((g('sensor2')-g('sensor2_R')*[1,1,-1])/.003)
    for a,b in(('clio_sol','clio_sag'),('fren_su','fren_sagu'),('tutamak_sol','tutamak_sag')): ek.append([(g(a)[2]+g(b)[2])/.006,(g(a)[1]-g(b)[1])/.004,(g(a)[0]-g(b)[0])/.004])
    ek.append((g('lamba_ic')-g('lamba_ic_R')*[1,1,-1])/.004)
    ek.append(((X-x0P)/1.5).ravel()); return np.concatenate([np.concatenate(r),*[np.ravel(e) for e in ek]])
v0=np.concatenate([np.concatenate([c0[f] for f in F]),x0P.ravel()]); en=None
E0=json.load(open('cozum6.json')); v=np.concatenate([np.concatenate([E0['C'].get(f,c0[f]) for f in F]),np.array([E0['X'].get(a,x0P[ix[a]]) for a in ad]).ravel()])
for tur in range(1):
    en=least_squares(art,v,loss='soft_l1',f_scale=1.5,max_nfev=70,x_scale='jac'); print(round(en.cost,1),en.nfev)
C,X=ac(en.x)
for k,f in enumerate(F): print(f,'konum',C[k][:3].round(3),'yaw/pit/rol',np.degrees(C[k][3:6]).round(2),'f',round(C[k][6]*1000),'merkez',(C[k][7:]*100).round(0))
top=[]
for i,a in enumerate(ad):
    h=[]
    for k in range(NK):
        if P[a][k] is None: h.append('  -  '); continue
        p,_=goz(C[k],X[i][None]); d=p[0]-P[a][k]; h.append('%5.1f,%5.1f'%tuple(d)); top.append(d)
    print('%-15s x %6.3f y %6.3f z %6.3f   %s'%(a,*X[i],'  '.join(h)))
print('ort piksel hata',np.sqrt(np.mean(np.square(top))).round(2)); json.dump({'C':{f:C[k].tolist() for k,f in enumerate(F)},'X':{a:X[i].tolist() for i,a in enumerate(ad)}},open('cozum.json','w'))
