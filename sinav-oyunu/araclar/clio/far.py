from yukle import govdesi; exec(govdesi('boya2'))
# far: s = ön ortadan çevre boyunca uzunluk (y=.74)
q_=kesit(.74,jA_(3),jA_(9)); SF_=np.r_[np.cumsum(np.linalg.norm(np.diff(q_[::-1],axis=0),axis=1)[::1])]; SF_=np.r_[0,SF_][::-1]
FJ=(jA_(3.6),jA_(8.6)); 
def sf(p):                                        # SF_ sütun sırası ters: s_bul doğrudan çalışır
    return s_bul(p,SF_,*FJ,100,144)
FO=((430,500),8)
def far_cizgi():
    ut=E3('far_ust'); al=at('y',[(655,60),(622,88),(590,112),(530,152),(478,205),(432,249),(350,272),(262,299),(205,303),(180,292),(164,270)],*FO); ut2=ut.copy(); ut2[:,2]=0
    # üst çizginin z'si ağdan (yan görünüş y ve x ile)
    from scipy.spatial import cKDTree
    m=P_[P_[:,0]>2.4]; o=[]
    for x,y,z in ut:
        q=kesit(y,*FJ)[100:145]; a=q[:-1]; b=q[1:]-a; t=np.clip(((([x,z]-a)*b).sum(1))/np.maximum((b*b).sum(1),1e-9),0,1); e=np.linalg.norm(a+b*t[:,None]-[x,z],axis=1); i=e.argmin(); r=a[i]+b[i]*t[i]; o.append([r[0],y,r[1]])
    return np.array(o),al
def far_boya():
    ut3,al3=far_cizgi(); ut=sf(ut3); al=sf(al3); dis=np.vstack([ut,al[1:-1]]); s0,s1=dis[:,0].min()-.012,dis[:,0].max()+.012; y0,y1=dis[:,1].min()-.012,dis[:,1].max()+.012; T=Tuval((s0,s1),(y0-.055,y1),2000,(20,22,24),1,.05,0); T.y0=y0; T.bant=None; SS,Y=np.meshgrid(T.U,T.V); T.dis=dis; T.ut=ut; T.al=al; q=lambda L:sf(at('y',L,*FO))
    # farın altındaki siyah bant (yan fotoğraftan): gövde dokusuna farla birlikte basılır
    bp=np.array([(3.322,.640),(3.300,.618),(3.260,.597),(3.224,.586),(3.180,.590),(3.130,.600),(3.047,.624),(2.979,.667)]); l,r,_=RI.intersects_location(np.column_stack([bp,np.full(len(bp),3.)]),np.tile([0,0,-1.],(len(bp),1)),multiple_hits=False); l=l[np.argsort(r)]; bs=sf(l); al2=al[np.argsort(al[:,0])]; a0,a1=bs[:,0].min(),bs[:,0].max(); ara_=al2[(al2[:,0]>a0)&(al2[:,0]<a1)]; bs=bs[np.argsort(bs[:,0])]; T.bant=np.vstack([[(a0,np.interp(a0,*al2.T)+.004)],ara_+[0,.006],[(a1,np.interp(a1,*al2.T)+.004)],bs[::-1]]); T.sek(T.bant,**pls); T.hat(bs,.004,(12,13,14),0,.7,0,y=-.003)
    k,m=T.alan(dis); g=(Y[k]-y0)/(y1-y0); T.boya(k,m,np.array((58,62,66))+g[...,None]*np.array((60,62,64)))
    # üst bölme: parlak gümüş, içinde sinyal
    ub=np.vstack([ut-[0,.004],q([(645,64),(560,128),(480,151),(380,166),(250,206),(172,250)])]); k,m=T.alan(ub); g=(SS[k]-s0)/(s1-s0); T.boya(k,m,np.array((176,183,189))+(np.sin(g*9)[...,None]*.5+.5)*np.array((62,60,58))); T.renk[k]*=(1-.12*m*(np.sin((SS[k]+Y[k]*.6)*2*np.pi/.007)>.3))[...,None]; T.isikla(k,m,(0,1,0)); T.hat(q([(645,64),(560,128),(480,151),(380,166),(250,206),(172,250)]),.0035,(70,75,80)); si=sf(at('y',[(500,118),(560,95),(585,100),(530,140),(505,138)],*FO)); T.sek(yuvarla(si,.004),(214,132,52),op=.75)
    # iki reflektör: koyu çerçeveli krom çanak + ampul
    for c,r in(((232,250),.052),((362,212),.050)):
        o=q([c])[0]; k,m=T.alan([(o[0]+r*np.cos(t),o[1]+r*.80*np.sin(t)) for t in np.linspace(0,2*np.pi,50,endpoint=False)]); K2,m2=T.alan(np.vstack([ut-[0,.022],al[1:-1]])); M=np.zeros((T.h,T.w),np.float32); M[K2]=m2; m=m*M[k]; T.boya(k,m,(30,33,36)); d=np.hypot((SS[k]-o[0])/r,(Y[k]-o[1])/(r*.8)); an=np.arctan2(Y[k]-o[1],SS[k]-o[0]); T.boya(k,m*(d<.88),np.clip(np.array((96,104,112))+((np.sin(an*2+.7)*.5+.5)*(.35+.65*d))[...,None]*np.array((132,130,126))+((np.sin(an*18)>.55)*d)[...,None]*28,0,255)); T.boya(k,m*(d<.36),(44,48,53)); T.boya(k,m*(d<.24),(206,216,224)); T.boya(k,m*(np.hypot(SS[k]-o[0]-r*.25,Y[k]-o[1]-r*.3)<r*.12),(255,255,255))
    # gündüz ışıkları
    for L in([(160,275),(178,290),(204,297),(255,290),(280,262),(300,235),(330,205),(346,200)],[(265,286),(320,276),(360,262),(400,225),(440,180),(470,165),(492,163)]): p=kiv(q(L),8)+[0,.007]; T.hat(p,.0125,(60,66,71)); T.hat(p,.0085,(236,242,247),1,.1,0); T.hat(p+[0,.001],.003,(255,255,255))
    T.hat(dis,.010,(14,15,17),1,.1,0,kapali=True); K,u=T.uzak(dis,.012,True); T.yuk[K]-=.004*np.exp(-(u/.0032)**2)
    return T
if __name__=='__main__':
    T=far_boya(); print(T.w/T.ppm,T.h/T.ppm,T.u0,T.v0); cv2.imwrite('t_far.jpg',cv2.cvtColor(T.renk.clip(0,255).astype(np.uint8),cv2.COLOR_RGB2BGR))
