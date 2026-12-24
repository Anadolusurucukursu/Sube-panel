import sys; from yukle import govdesi; exec(govdesi('boya'))
from io import BytesIO
from fontTools.ttLib import TTFont
FT={}
def ft(ag):                                 # oyunun kendi yazı tipi
    if ag not in FT: f=TTFont('../../yazi/barlow-latin-%d.woff2'%ag); f.flavor=None; b=BytesIO(); f.save(b); FT[ag]=b.getvalue()
    return BytesIO(FT[ag])
def yazi(metin,ag,yuk_px,ara=0,en=1.0):     # yazı maskesi (büyük harf yüksekliği yuk_px)
    F=ImageFont.truetype(ft(ag),400); b=F.getbbox('H'); ch=b[3]-b[1]; x=0; I=Image.new('L',(int(400*len(metin)*1.2)+800,900),0); D=ImageDraw.Draw(I)
    for c in metin: D.text((200+x,200),c,font=F,fill=255); x+=F.getlength(c)+ara*ch
    B=I.getbbox(); H=F.getbbox('H'); I=I.crop((B[0],200+H[1]-120,B[2],200+H[3]+60)); k=yuk_px/ch; I=I.resize((max(1,round(I.width*k*en)),max(1,round(I.height*k))),Image.LANCZOS); return np.asarray(I,np.float32)/255,round(120*k)
def yaz(T,metin,ag,u,v,h,renk,ara=0,en=1.0,ters=False,hiza='sol',**kw): # v: harf tabanı değil, harf ortası; ters: aynalı yaz
    M,ust=yazi(metin,ag,h*T.ppm,ara,en); 
    if ters: M=M[:,::-1]
    x=(u-T.u0)*T.ppm; y=(T.v1-v)*T.ppm-h*T.ppm/2-ust; w=M.shape[1]; x0=int(round(x if hiza=='sol' else x-w if hiza=='sag' else x-w/2)); y0=int(round(y)); ya,xa_=max(0,-y0),max(0,-x0); M=M[ya:ya+max(0,T.h-max(0,y0)),xa_:xa_+max(0,T.w-max(0,x0))]; y0=max(0,y0); x0=max(0,x0); K=(slice(y0,y0+M.shape[0]),slice(x0,x0+M.shape[1])); T.boya(K,M,renk,**kw); return K,M
ayn=lambda p:np.array(p,float)
# ---------------- yan
def yan_boya(okul=True,yon=0):                    # yon: 1 sol, -1 sağ (yazılar ve depo kapağı)
    T=Tuval((-.66,3.5),(.17,1.46),1000)
    U,V=np.meshgrid(T.U,T.V)
    if okul:                                      # okul giydirmesi: turuncu dalga
        bz=lambda a,b,c,d,n=30:[tuple((1-t)**3*np.array(a)+3*(1-t)**2*t*np.array(b)+3*(1-t)*t*t*np.array(c)+t**3*np.array(d)) for t in np.linspace(0,1,n)]
        P=[(2.2,.2)]+bz((2.17,.30),(2.05,.545),(1.8,.505),(1.52,.555))+bz((1.52,.555),(1.0,.64),(.52,.72),(-.12,.955))+bz((-.12,.955),(-.02,.78),(.16,.62),(.40,.2)); K,m=T.alan(P); t=np.clip((2.3-U[K])/2.4,0,1)[...,None]; c=np.where(t<.45,np.array((178,58,36))*(1-t/.45)+np.array((217,96,43))*t/.45,np.array((217,96,43))*(1-(t-.45)/.55)+np.array((237,163,69))*(t-.45)/.55); T.renk[K]=T.renk[K]*(1-m[...,None])+c*m[...,None]
        P=bz((1.72,.2),(1.25,.42),(.62,.59),(-.06,.89))+bz((-.06,.89),(.52,.56),(1.02,.38),(1.28,.2)); T.sek(P,(244,194,122),op=.55)
    # cam kuşağı
    dis=np.vstack([[(2.272,.957),(2.287,.938),(2.281,.926),(2.262,.9215),(2.2,.9195),(2.12,.919)],E3('dlo_alt')[:-1,:2],[(.056,1.2)],E3('dlo_ust')[::-1,:2],[(2.12,1.052),(2.18,1.018),(2.235,.983)]]); T.sek(dis,**prl); T.hat(dis,.004,(48,50,52),0,.5,0,kapali=True,y=-.002)
    alt=E3('dlo_alt')[:,:2]; T.hat(alt[2:]+[0,.006],.013,(26,27,29),0,.45,0,y=.002)                       # cam altı fitili
    for p,r in((oncam,.02),(arcam,.02),(ucgen,.012)): q=yuvarla(p,r); T.hat(q,.007,(20,21,22),0,.6,0,kapali=True,y=-.0015); T.sek(q,**cam)
    T.sek(yuvarla(kopru,.02),(21,24,27),1,.06,0); T.hat(yuvarla(kopru,.02),.004,(8,8,9),0,.7,0,kapali=True,y=-.001)
    q=yuvarla(tutma,.014); T.sek(q,(9,10,11),0,.5,0,y=-.006); T.hat(q,.004,(44,46,48),0,.4,0,kapali=True); T.hat(np.array(tutma)[[0,3]]+[[-.006,-.008],[-.008,.01]],.006,(52,54,57),0,.35,0,yum=.002)
    T.hat([(1.133+.01,1.0),(1.036,1.345)],.004,(30,31,33),0,.5,0)
    # kapı aralıkları
    onk=np.vstack([[(2.115,1.066),(2.14,.99)],E3('on_kapi')[:,:2]]); T.aralik(kiv(onk[::2])); T.aralik(kiv(arakapi)); T.aralik(kiv(arkakapi)); T.aralik(E3('ceyrek')[:,:2]); T.aralik([(3.0,.668),(2.952,.652),(2.915,.622),(2.90,.603)]) if False else None
    T.aralik([(2.985,.68),(2.955,.655),(2.915,.62)],.004); T.aralik([(2.985,.68),(3.0,.667)],.004)
    # alt plastik panel, kapı altı, marşpiyel
    pu=E3('pan_ust')[:,:2]; pa=E3('pan_alt')[:,:2]; pan=np.vstack([pu,pa]); T.carp(*T.alan(np.vstack([pu+[0,.03],pa]),.012),.93); T.aralik(np.vstack([pa+[0,-.012]]),.005); K,m=T.sek(pan,**pls,y=.004); T.hat(pan,.004,(16,17,18),0,.7,0,kapali=True,y=-.002)
    i=pu[:,0]; ser=np.array([(x,np.interp(x,i[::-1],pu[::-1,1])-.014-.012*ys(x,.5,.62)) for x in np.linspace(.6,1.95,40)]); T.hat(ser,.0075,(176,182,187),0,.24,.9,y=.002)
    T.sek([(2.3,.17),(2.3,.232),(1.92,.234),(1.46,.236),(.85,.236),(.39,.232),(.3,.23),(.3,.17)],**pls)
    # kapı kolu: çanak, gövde rengi tutamak
    c=(1.262,.786); e=lambda a,b,n=40:[(c[0]+a*np.cos(t),c[1]-.003+b*np.sin(t)) for t in np.linspace(0,2*np.pi,n,endpoint=False)]; K,m=T.alan(e(.062,.036),.004); T.yuk[K]-=.012*m; K,m=T.alan(e(.056,.031),.003); T.carp(K,m,.70); K,m=T.alan([(1.2,.80),(1.33,.80),(1.325,.822),(1.21,.822)],.006); T.carp(K,m,.55); T.sek(yuvarla([(1.13,.776),(1.375,.781),(1.38,.797),(1.13,.801)],.01),BEYAZ,1,.2,.03,y=.004)
    if yon>=0: T.hat([(1.158,.788),(1.1581,.788)],.012,(90,94,98),0,.3,.8)
    # çamurluk dudakları
    for a in(E3('kemer')[:,:2],None):
        if a is None: k=[(2.961,.275),(2.956,.357),(2.939,.424),(2.904,.498),(2.855,.565),(2.793,.618),(2.710,.653),(2.628,.667),(2.546,.665),(2.464,.649),(2.383,.613),(2.316,.555),(2.263,.48),(2.23,.398),(2.214,.317),(2.209,.263)]; a=kiv(k,5)
        K,d=T.uzak(a,.06); T.yuk[K]+=.0030*(1-ys(d,.024,.034)); T.carp(K,np.exp(-((d-.034)/.007)**2),.95)
    # arka tampon etekleri (yan izdüşüm), alt siyah, yansıtıcı
    T.sek([(-.66,.17),(-.30,.17),(-.30,.36),(-.357,.3735),(-.40,.3745),(-.45,.3765),(-.66,.379)],**pls); T.hat([(-.357,.3735),(-.40,.3745),(-.45,.3765),(-.66,.379)],.003,(12,13,14),0,.8,0,y=-.003)
    refl=[(-.449,.3755),(-.53,.3765),(-.53,.349),(-.462,.348)]; T.sek(refl,KIR,1,.12,0,y=.002)
    # ön tampon: alt siyah, sis farı yuvası
    T.sek([(2.94,.17),(3.5,.17),(3.5,.243),(3.357,.243),(3.28,.239),(2.94,.236)],**pls)
    sis=[(3.5,.45),(3.350,.450),(3.313,.439),(3.278,.397),(3.250,.346),(3.279,.310),(3.331,.280),(3.357,.250),(3.5,.25)]; T.sek(sis,**pls,y=-.006); T.hat(sis[1:-1],.005,(18,19,20),0,.6,0)
    # far altı siyah bant
    ban=[(3.5,.71),(3.33,.70),(3.24,.70),(3.0,.70),(2.979,.672),(3.047,.627),(3.13,.602),(3.224,.587),(3.27,.594),(3.33,.62),(3.5,.63)]; T.sek(ban,**prl)
    # depo kapağı yalnız sağda
    if yon<0:
        d=np.array([(-.002,.960),(-.035,.957),(-.064,.941),(-.083,.890),(-.094,.857),(-.093,.838),(-.064,.812),(-.015,.820),(.039,.847),(.072,.878),(.073,.905),(.050,.940)]); q=kiv(np.vstack([d,d[:1]]),6); T.aralik(q,.0042,True)
    if okul and yon:
        L=(yon>0); kw=dict(kat=1,pur=.24,met=0); x=2.02 if L else .72                           # sol tarafta öne, sağ tarafta arkaya bakan ilk harf
        # tuval soldan sağa ileri gider: sol yanda yazı ters çevrilir
        yaz(T,'ANADOLU',700,2.02 if L else 1.435,.672,.102,(34,37,42),ara=.05,en=1.16,ters=L,hiza='sag' if L else 'sol',**kw)
        yaz(T,'SÜRÜCÜ KURSU',600,2.015 if L else 1.44,.598,.036,(70,75,80),ara=.36,en=1.05,ters=L,hiza='sag' if L else 'sol',**kw)
    return T
# ---------------- arka
LD_UST=np.array([(-.176,.959,.767),(-.215,.966,.763),(-.255,.970,.756),(-.292,.972,.739),(-.363,.972,.688),(-.397,.971,.658),(-.457,.963,.592),(-.488,.947,.517),(-.496,.939,.479),(-.507,.921,.405)])
LD_ALT=np.array([(-.176,.957,.768),(-.225,.911,.773),(-.263,.880,.773),(-.296,.862,.770),(-.354,.843,.753),(-.380,.830,.741),(-.403,.824,.715),(-.463,.817,.589),(-.485,.817,.514),(-.492,.830,.484),(-.499,.866,.451),(-.506,.902,.421),(-.507,.918,.408)])
def arka_boya():
    T=Tuval((-.03,.93),(.17,1.46),1400); Z,Y=np.meshgrid(T.U,T.V); zy=[2,1]
    # stop çevresindeki oyuk: dışa doğru eğimli bir pah
    d=np.vstack([LD_UST[:,zy],LD_ALT[::-1][1:-1][:,zy]]); K,m=T.alan(d); K2,u=T.uzak(d,.05,True); ic=np.zeros_like(u); a=T.alan(d); ic=np.zeros((T.h,T.w),np.float32); ic[a[0]]=a[1]; ic=ic[K2]; T.yuk[K2]-=.007*(1-ys(np.where(ic>.5,0,u),0,.026)); T.carp(K2,np.exp(-(np.where(ic>.5,0,u)/.006)**2),.80)
    # bagaj kapağı aralığı
    ka=E3('kapak_alt')[:,zy]; ka[:,0]=np.abs(ka[:,0]); ka=ka[np.argsort(-ka[:,0])]; by=E3('bos_yan')[:,zy]; alt=[(.519,.672),(.50,.6655),(.45,.6635),(.38,.6625),(.2,.6620),(-.03,.6620)]; g=np.vstack([kiv(by[::3]),alt]); T.aralik(g,.0052); K,m=T.alan([(-.03,.662),(.50,.6655),(.50,.630),(-.03,.632)],.008); T.carp(K,m,.90); K,d_=T.uzak(alt,.03); T.boya(K,np.clip((.0045-d_)*T.ppm+.5,0,1),(20,21,23),0,.8,0); T.yuk[K]-=.004*np.exp(-(d_/.005)**2)
    q=yuvarla([(-.12,.664),(.092,.664),(.074,.637),(-.12,.637)],.012); T.sek(q,(16,17,18),0,.7,0,y=-.010); K,m=T.alan([(-.12,.640),(.088,.640),(.10,.615),(-.12,.615)],.006); T.carp(K,m,.93)
    # tampon: çapraz siyah bölüm
    sy=np.array([(-.03,.5315),(.20,.531),(.325,.531),(.429,.5295),(.474,.525),(.512,.5115),(.543,.489),(.566,.462),(.588,.431),(.605,.406),(.620,.3785)]); etk=[(.655,.3775),(.70,.376),(.745,.3745),(.80,.373),(.93,.373),(.93,.17),(-.03,.17)]
    P=np.vstack([sy,etk]); T.carp(*T.alan(P,.004),.86); T.sek(P,**pls); T.hat(np.vstack([sy,etk[:-2]]),.004,(12,13,14),0,.8,0,y=-.0035)
    T.yuk[T.kutu(sy)]-=.004*T.alan(sy)[1]
    L=[[(.30,.531),(.429,.531),(.512,.5115),(.56,.47)],[(.313,.495),(.400,.502),(.473,.505),(.522,.506)],[(.313,.456),(.348,.460),(.373,.467),(.403,.476),(.435,.4765),(.490,.478),(.549,.484)],[(.293,.412),(.352,.418),(.393,.432),(.432,.445),(.487,.449),(.544,.451),(.572,.459)],[(.26,.386),(.367,.388),(.398,.403),(.437,.416),(.501,.418),(.561,.417),(.594,.420)],[(.26,.375),(.62,.378)]]
    ic=[(.318,.531),(.429,.5295),(.474,.525),(.512,.5115),(.543,.489),(.566,.462),(.588,.431),(.605,.406),(.612,.392),(.25,.387),(.285,.42),(.309,.474)]; K,m=T.alan(yuvarla(ic,.004)); y=Y[K]; z=Z[K][0]; h=np.zeros_like(y); s=np.zeros_like(y)
    for a,b in zip(L[:-1],L[1:]):
        ua=np.interp(z,*np.array(kiv(a)).T); ub=np.interp(z,*np.array(kiv(b)).T); t=(ua-y)/np.maximum(ua-ub,.004); i=(t>=0)&(t<1); h[i]=-.0075*t[i]**1.3; s[i]=t[i]
    T.yuk[K]+=h*m; T.renk[K]*=(1-.35*m*s**3)[...,None]
    for a in L[1:-1]: T.hat([p for p in kiv(a)+[0,-.0018] if p[0]<.60],.0022,(66,68,71),0,.45,0,op=.75)
    # plaka paneli ve etek kırımı
    pan=yuvarla([(-.33,.527),(.316,.527),(.302,.455),(.278,.408),(.235,.386),(-.33,.386)],[0,.012,.05,.05,.04,0]); K,m=T.sek(pan,(30,31,33),0,.55,0,y=.006); T.hat(pan,.004,(14,15,16),0,.7,0,y=-.003); T.hat(pan+[.004,-.003],.003,(70,72,75),0,.4,0,op=.5)
    ip=yuvarla([(-.33,.514),(.288,.514),(.276,.45),(.262,.42),(.232,.398),(-.33,.398)],[0,.01,.04,.04,.03,0]); K,m=T.alan(ip,.0015); T.yuk[K]-=.007*m
    T.hat([(-.03,.3825),(.24,.3825),(.61,.383)],.003,(60,62,65),0,.5,0,op=.6,y=-.002); K,m=T.alan([(-.03,.385),(.93,.385),(.93,.33),(-.03,.33)],.01); T.renk[K]*=(1+.10*m)[...,None]
    for z0 in np.arange(.16,.52,.07): T.hat([(z0,.33),(z0+.01,.29)],.004,(18,19,20),0,.8,0,y=-.003)
    # yansıtıcı
    r=[(.752,.3745),(.624,.3775),(.632,.3495),(.742,.3475)]; T.sek(np.array(r)+[[.004,.002],[-.004,.002],[-.003,-.004],[.004,-.004]],(14,14,15),0,.6,0,y=-.003); K,m=T.sek(r,KIR,1,.10,0,y=.004); T.renk[K]*=(1-.18*m*(np.sin(Z[K]*2*np.pi/.0045)>0))[...,None]; K,m=T.alan([(.752,.3745),(.624,.3775),(.626,.368),(.75,.366)],.002); T.boya(K,m*T.alan(r)[1][:m.shape[0],:m.shape[1]] if m.shape==T.alan(r)[1].shape else m*.5,(205,45,48),op=.35)
    # park sensörleri
    for c in((.651,.552),(.325,.560)):
        q=[(c[0]+.0105*np.cos(t),c[1]+.0105*np.sin(t)) for t in np.linspace(0,2*np.pi,24,endpoint=False)]; T.hat(q,.0024,(58,61,65),0,.6,0,kapali=True,y=-.002)
    # arka cam: siyah çerçeve, saydam bölüm, yan kanatçık
    ca=E3('cam_alt')[:,zy]; ca=ca[:27]; ca=np.array([p for p in ca if p[0]>-.02]); ca=ca[np.argsort(ca[:,0])]; cer=np.vstack([ca,[(.551,1.149),(.556,1.20),(.556,1.267),(.545,1.30),(.40,1.345),(-.03,1.385)],[(-.03,1.026)]]); T.sek(cer,**prl); T.hat(np.vstack([ca,[(.551,1.149),(.556,1.2),(.556,1.267)]]),.0045,(8,9,10),0,.7,0,y=-.0025)
    ici=yuvarla([(-.03,1.30),(.36,1.287),(.412,1.262),(.438,1.216),(.441,1.167),(.426,1.122),(.385,1.088),(.327,1.077),(.144,1.074),(.075,1.092),(.045,1.099),(-.03,1.099)],[0,.03,.03,.02,.02,.02,.03,.03,.03,.02,.02,0]); K,m=T.alan(ici,.0); T.sek(ici,**cam); T.sek([(.509,1.292),(.557,1.268),(.553,1.150),(.543,1.155),(.523,1.225)],(15,16,18),0,.42,0,y=.003); T.hat(np.array([(.509,1.292),(.523,1.225),(.546,1.153)]),.0035,(7,8,9),0,.6,0,y=-.002)
    return T
# ---------------- ön (standart tampon)
def on_boya():
    T=Tuval((-.03,.93),(.17,1.20),1300); Z,Y=np.meshgrid(T.U,T.V)
    ust=[(-.03,.722),(.06,.722),(.09,.7135),(.20,.7125),(.33,.714),(.46,.720),(.531,.698)]; alt=[(.531,.60),(.45,.602),(.36,.606),(.27,.602),(.20,.578),(.14,.532),(.10,.507),(.05,.498),(-.03,.498)]; P=np.vstack([ust,[(.575,.69),(.585,.612)],alt]); T.carp(*T.alan(P,.004),.86); T.sek(P,**prl); T.hat(np.vstack([kiv(ust)]),.005,(14,15,16),0,.7,0,y=-.004); T.hat(kiv(alt),.0045,(20,21,22),0,.6,0,y=-.003)
    pet=[(.07,.655),(.3,.655),(.45,.652),(.51,.645),(.51,.625),(.36,.628),(.27,.622),(.20,.598),(.15,.558),(.12,.545),(.10,.60)]; K,m=T.sek(pet,(9,10,11),0,.7,0,y=-.008); a=np.abs(np.sin((Z[K]+Y[K]*.8)*np.pi/.017))<.22; b=np.abs(np.sin((Z[K]-Y[K]*.8)*np.pi/.017))<.22; q=m*(a|b); T.boya(K,q,(38,40,42),0,.4,0); T.yuk[K]+=.004*q
    for y0,w,c in((.678,.012,(56,60,64)),(.6655,.006,KRM)): T.hat(kiv([(.085,y0),(.2,y0-.001),(.34,y0+.001),(.5,y0-.002)]),w,c,0,.16,.9 if c is KRM else .2,y=.003)
    T.sek(yuvarla([(-.03,.72),(.055,.72),(.112,.612),(.062,.51),(-.03,.505)],.02),(16,17,19),1,.14,0)
    # alt ızgara, plaka yeri, sis farı yuvaları, dudak
    iz=yuvarla([(-.03,.452),(.40,.452),(.455,.436),(.47,.40),(.44,.318),(.40,.298),(-.03,.298)],[0,.03,.02,.03,.03,.02,0]); T.carp(*T.alan(iz,.005),.85); K,m=T.sek(iz,(12,13,14),0,.7,0,y=-.012); q=m*(np.abs(np.sin(Y[K]*np.pi/.0245))<.24); T.boya(K,q,(44,46,48),0,.45,0); T.yuk[K]+=.007*q; q=m*(np.abs(np.sin(Z[K]*np.pi/.062))<.06); T.boya(K,q,(30,31,33),0,.5,0); T.hat(iz,.005,(20,21,22),0,.6,0,y=-.003)
    si=yuvarla([(.535,.448),(.66,.458),(.735,.44),(.755,.40),(.735,.335),(.69,.283),(.56,.283),(.525,.33)],.03); T.carp(*T.alan(si,.004),.86); T.sek(si,**pls,y=-.010); T.hat(si,.005,(18,19,20),0,.6,0,kapali=True,y=-.002); T.hat(kiv([(.55,.437),(.655,.446),(.72,.43),(.738,.395),(.722,.345)]),.010,KRM,0,.14,1,y=.004)
    for r,c,p,me in((.052,(20,21,22),.4,0),(.043,(168,175,180),.12,.9),(.034,(225,231,235),.06,.4),(.012,(250,252,253),.05,0)): T.sek([(.628+r*np.cos(t),.362+r*np.sin(t)) for t in np.linspace(0,2*np.pi,40,endpoint=False)],c,0,p,me)
    T.sek([(-.03,.17),(.93,.17),(.93,.237),(.7,.238),(.45,.243),(-.03,.245)],**pls); T.hat([(-.03,.245),(.45,.243),(.7,.238),(.93,.237)],.003,(14,15,16),0,.7,0,y=-.003)
    q=yuvarla([(.30,.548),(.36,.548),(.36,.494),(.30,.494)],.006); T.hat(q,.0022,(130,134,138),1,.3,0,kapali=True,y=-.0015)
    return T
# ---------------- üst
def ust_boya():
    T=Tuval((-.40,3.48),(-.03,.93),700); xz=[0,2]
    # ön cam ve kaput arkası panel
    kap=[(2.411,-.03),(2.409,.10),(2.399,.22),(2.377,.38),(2.346,.525),(2.324,.60),(2.303,.638),(2.268,.660),(2.225,.664)]; ck=[(2.12,.650),(1.965,.622),(1.80,.592),(1.66,.560),(1.60,.535),(1.575,.45),(1.555,.25),(1.548,-.03)]
    T.sek(np.vstack([kap,ck]),**prl); T.sek(np.vstack([kap,[(2.24,.675),(2.286,.55),(2.315,.35),(2.325,-.03)]]),(24,25,27),0,.7,0,y=-.006); T.aralik(kap,.006); T.hat(ck,.005,(16,17,18),0,.6,0,y=-.002)
    ici=yuvarla([(2.303,-.03),(2.292,.32),(2.235,.60),(2.17,.632),(1.965,.592),(1.70,.540),(1.655,.50),(1.632,.25),(1.625,-.03)],[0,.05,.04,.03,.05,.04,.05,.05,0]); T.sek(ici,**cam); T.sek(yuvarla([(1.70,-.03),(1.70,.07),(1.60,.085),(1.60,-.03)],[0,.02,.01,0]),**prl)
    # kaput: yan aralık, ön kenar, iki kıvrım
    T.aralik([(3.312,.531),(3.33,.46),(3.36,.33),(3.378,.17),(3.382,.09),(3.372,.075),(3.366,-.03)],.0055)
    for a in([(2.42,.585),(2.7,.56),(3.0,.47),(3.22,.33)],[(2.43,.30),(2.75,.27),(3.05,.19),(3.24,.11)]): K,d=T.uzak(kiv(a),.05); T.yuk[K]+=.0035*np.exp(-(d/.016)**2)
    # tavan kanalı ve arka ek yeri
    bu=E3('bos_ust')[:,xz]; T.aralik(np.vstack([[(.002,-.03),(.001,.2)],bu]),.005)
    return T
# ---------------- stop lambası: s = ağın çevresi boyunca uzunluk (y=.90), y yükseklik
KA=z_['KA'];RA=z_['RA'];RB=z_['RB'];idA=z_['idA'];idB=z_['idB']; PA=P_[idA]
def kesit(y,j0,j1):                                # her sütunun y yüksekliğindeki noktası (x,z)
    o=[]; 
    for i in range(PA.shape[0]):
        c=PA[i,j0:j1+1]; o.append([np.interp(y,c[:,1],c[:,0]),np.interp(y,c[:,1],c[:,2])])
    return np.array(o)
jA_=lambda a:int(np.argmin(np.abs(RA-a)))
def cevre(y0,i0,i1,j0,j1): q=kesit(y0,j0,j1); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; return d
SA_=cevre(.90,0,60,jA_(4),jA_(10)); SF_=SA_[-1]-SA_; 
def s_bul(p,S,j0,j1,i0,i1):                        # 3B nokta -> (s,y)
    o=[]
    for x,y,z in np.atleast_2d(p):
        q=kesit(y,j0,j1)[i0:i1+1]; a=q[:-1]; b=q[1:]-a; t=np.clip((([x,z]-a)*b).sum(1)/np.maximum((b*b).sum(1),1e-9),0,1); e=np.linalg.norm(a+b*t[:,None]-[x,z],axis=1); i=e.argmin(); o.append([S[i0+i]+(S[i0+i+1]-S[i0+i])*t[i],y])
    return np.array(o)
LJ=(jA_(5),jA_(8.5)); ls=lambda p: s_bul(p,SA_,*LJ,5,75)
def lamba_boya():
    ut=ls(LD_UST); al=ls(LD_ALT); dis=np.vstack([ut,al[::-1][1:-1]]); s0,s1=dis[:,0].min()-.012,dis[:,0].max()+.012; T=Tuval((s0,s1),(.803,.985),2600,(34,7,10),1,.06,0); SS,Y=np.meshgrid(T.U,T.V); T.dis=dis; T.ut=ut; T.al=al
    q3=lambda f,L:ls(at(f,L,(525,255),4.6)); G=ls([(-.440,.964,.597),(-.454,.814,.576)]); g=lambda y:np.interp(y,G[::-1,1],G[::-1,0])
    al2=lambda L,c,**k:T.sek(q3('s',L),c,**k)
    # zemin: koyu bordo cam altında kırmızı bölmeler
    T.sek(dis,(46,8,12)); go=q3('s',[(66,102),(200,96),(330,97),(450,101),(535,108),(545,285),(400,282),(230,280),(185,255),(145,228),(105,175)]); T.sek(yuvarla(go,.006),(104,8,14)); gi=q3('s',[(580,118),(700,138),(856,160),(842,184),(803,238),(764,288),(690,288),(612,287)]); T.sek(yuvarla(gi,.004),(112,8,14))
    k,m=T.alan(yuvarla(q3('s',[(88,112),(186,106),(243,196),(203,216),(150,196)]),.004)); T.boya(k,m,(196,14,24)); T.isikla(k,m,(.55,0,0)); T.renk[k]*=(1-.16*m*(np.sin((SS[k]*.7+Y[k])*2*np.pi/.0052)>.2))[...,None]
    # yuvarlak fren lambası: halkalı, petekli
    yv=yuvarla(q3('s',[(247,112),(256,190),(300,236),(420,248),(402,120)]),[.006,.03,.03,.008,.006]); k,m=T.alan(yv); c=yv.mean(0); r=np.hypot(SS[k]-c[0],(Y[k]-c[1])*1.1); T.boya(k,m,(150,10,17)); T.renk[k]*=(1+m*(.34*np.exp(-(r/.017)**2)-.26*np.exp(-((r-.033)/.007)**2)+.10*(np.sin(SS[k]*2*np.pi/.0042)*np.sin(Y[k]*2*np.pi/.0042)>.15)))[...,None]; T.isikla(k,m,(.9,0,0)); T.hat(yv,.0022,(66,6,10),kapali=True,y=-.001)
    # ışık kılavuzu
    kl=kiv(q3('s',[(200,104),(222,135),(243,172),(268,214),(300,243),(345,262),(440,267),(543,270)]),8); T.hat(kl,.0115,(176,14,22)); T.hat(kl,.0070,(236,34,42)); T.hat(kl+[0,.0012],.0018,(255,140,136),op=.8); k,d=T.uzak(kl,.03); T.isikla(k,np.clip((.0052-d)*T.ppm+.5,0,1),(1,0,0)); T.isikla(k,np.exp(-(d/.010)**2)*.5,(1,0,0))
    # üst kırmızı blok: yatay çizgili
    for L in([(432,124),(534,124),(541,166),(441,162)],):
        k,m=T.alan(yuvarla(q3('s',L),.002)); T.boya(k,m,(214,18,28)); T.renk[k]*=(1-.30*m*(np.sin(Y[k]*2*np.pi/.0058)>.35))[...,None]; T.isikla(k,m,(1,0,0))
    # iç bölüm: kırmızı alan, yatay ince çizgiler
    k,m=T.alan(yuvarla(q3('s',[(586,126),(700,144),(850,166),(836,190),(797,236),(755,282),(690,283),(614,282)]),.004)); T.boya(k,m,(206,16,26)); T.renk[k]*=(1-.34*m*(np.sin((Y[k]+.10*SS[k])*2*np.pi/.0062)>.40))[...,None]; T.isikla(k,m,(1,0,0))
    # saydam bölmeler: krom çerçeve, prizma dokusu, ampul
    def saydam(P,ren,isk,ampul):
        P=yuvarla(P,.005); T.hat(P,.0060,(74,8,12),kapali=True); T.hat(P,.0034,(206,212,216),0,.12,.9,kapali=True,y=.001); k,m=T.alan(P); a=(Y[k]-P[:,1].min())/(np.ptp(P[:,1])); T.boya(k,m,np.array((112,118,123))+a[...,None]*np.array((66,66,66))); d=(np.sin(SS[k]*2*np.pi/.0044)*np.sin(Y[k]*2*np.pi/.0044)); T.renk[k]*=(1+.24*m*np.sign(d)*np.abs(d)**.5)[...,None]
        for (u,v,r) in ampul: K,q=T.alan([(u+r*np.cos(t),v+r*.9*np.sin(t)) for t in np.linspace(0,2*np.pi,30,endpoint=False)],.0008); T.boya(K,q,(52,56,60)); T.hat([(u+r*.5*np.cos(t),v+r*.5*np.sin(t)) for t in np.linspace(.6,2.6,9)],.0014,(230,234,238))
        T.isikla(k,m,isk)
    P=q3('s',[(452,164),(546,167),(551,234),(520,237),(476,214),(456,182)]); c=P.mean(0); saydam(P,None,(0,1,0),[(c[0]-.004,c[1]-.002,.010)]); P=q3('s',[(600,181),(797,196),(770,237),(615,234)]); c=P.mean(0); saydam(P,None,(0,0,1),[(c[0]-.012,c[1]-.001,.009),(c[0]+.022,c[1],.007)])
    # siyah alt bant, dış çerçeve, kapak aralığı, üst parlama
    bn=np.vstack([ls([(-.296,.8625,.770),(-.332,.851,.762),(-.408,.848,.695),(-.458,.8415,.592),(-.478,.838,.531),(-.493,.837,.478)]),al[[9,8,7,6,5,4,3]]]); T.sek(bn,(27,28,30),0,.6,0,y=-.003); T.hat(bn[:6],.0025,(10,8,9),0,.6,0,y=-.002)
    T.hat(dis,.0085,(20,8,10),1,.12,0,kapali=True); K,u=T.uzak(dis,.012,True); T.yuk[K]-=.0040*np.exp(-(u/.0032)**2)
    gg=np.array([(g(v),v) for v in np.linspace(.80,.99,30)]); T.hat(gg,.017,(26,8,11)); T.hat(gg,.0056,(6,6,7),0,.8,0); K,d=T.uzak(gg,.03); T.yuk[K]-=.005*np.exp(-(d/.0035)**2)
    k,m=T.alan(np.vstack([ut-[0,.003],(ut-[0,.013])[::-1]]),.0022); T.boya(k,m,(120,78,84),op=.26)
    return T
if __name__=='__main__':
    import time
    from concurrent.futures import ThreadPoolExecutor
    t=time.time(); f={'yan':lambda:yan_boya(True,1),'arka':arka_boya,'on':on_boya,'ust':ust_boya,'lamba':lamba_boya}
    for a in sys.argv[1:] or f:
        T=f[a](); I=T.renk.clip(0,255).astype(np.uint8); cv2.imwrite('t_%s.jpg'%a,cv2.cvtColor(I,cv2.COLOR_RGB2BGR)); print(a,I.shape,round(time.time()-t,1))
