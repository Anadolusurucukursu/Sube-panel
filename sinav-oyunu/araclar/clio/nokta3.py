from nokta2 import *
def Y1(x,y): return (430+x/6,420+y/6)
def Y2(x,y): return (670+x/6,420+y/6)
EY={'arka_gobek':Y2(1088,897),'on_gobek':Y1(606,931),'lamba_on':Y2(1195,412),'ceyrek_lamba':Y2(1262,480),'ceyrek_tampon':Y2(1168,630),'cam_arka_uc':Y2(1020,245),'arka_kapi_ust':Y2(944,282),'arka_kapi_alt':Y2(718,870),'pan_arkaalt':Y2(690,900),'on_arka_kapi':Y2(300,418),
'kol_on':Y2(60,568),'kol_arka':Y2(228,556),'pan_tepe':Y2(232,837),'b_ust':Y2(370,133),'ar_cam_onust':Y2(425,155),'on_cam_arkaust':Y2(318,155),'gizli_ust':Y2(880,222),'gizli_alt':Y2(855,315),'kapi_tepe':Y2(905,160),'on_kapi_ust':Y1(908,487),'on_kapi_alt':Y1(955,935),'ucgen_ust':Y1(1172,264),'anten':Y2(940,117),'fin_ust':Y2(1140,200)}
P={a:list(v)+[EY.get(a)] for a,v in P.items()}; BOY.update(y=(1024,681))
