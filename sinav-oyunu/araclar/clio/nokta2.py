from nokta import *
def M1(x,y): return (330+x/2.4,40+y/2.4)
def M2(x,y): return (40+x/2.5,30+y/2.5)
def Q1(x,y): return (560+x/3.6,150+y/3.6)
def Q2(x,y): return (160+x/3,150+y/3)
def R3(x,y): return (440+x/2.8,200+y/2.8)
def R4(x,y): return (40+x/2.4,210+y/2.4)
N=None
EK={ # ad: (m, q, R)
'arka_gobek':(M2(688,1219),Q2(1142,1052),N),'on_gobek':(M2(93,768),Q2(116,845),N),
'plaka_su':(N,Q1(877,1030),N),'plaka_sagu':(N,Q1(1222,982),N),'plaka_saga':(N,Q1(1250,1090),N),'plaka_sola':(N,Q1(905,1145),N),
'amblem_ust':(M1(1010,512),Q1(1022,473),N),'amblem_alt':(M1(1015,637),Q1(1050,602),N),
'clio_sol':(M1(925,697),Q1(985,665),N),'clio_sag':(M1(1100,690),Q1(1120,655),N),
'fin_ust':(M1(283,178),Q1(222,163),N),'fin_alt':(M1(350,312),Q1(350,290),N),'fin_cam_ust':(M1(345,158),Q1(300,138),N),
'spoy_acik':(M1(278,130),Q1(200,108),N),'anten':(M1(645,45),Q1(437,50),N),'fren_su':(M1(733,115),N,N),'fren_sagu':(M1(978,117),N,N),
'lamba_on':(M1(103,512),Q1(107,512),N),'lamba_ust_ara':(M1(393,535),Q1(483,493),N),'lamba_ic':(M1(617,583),Q1(703,545),N),'lamba_ic_alt':(M1(530,703),Q1(625,675),N),'lamba_alt_ara':(M1(418,703),Q1(518,680),N),'lamba_ic_R':(M1(1318,565),N,N),
'kapak_sol':(M1(478,845),Q1(603,828),N),'tutamak_sol':(M1(935,858),Q1(1003,843),N),'tutamak_sag':(M1(1085,845),Q1(1128,830),N),
'siyah_solalt':(M1(400,1190),Q1(548,1258),N),'refl_dis':(M1(228,1188),Q1(368,1240),N),'camurluk_alt':(M1(145,1170),Q1(252,1237),N),
'kol_on':(M2(301,554),Q2(480,580),R3(1052,577)),'kol_arka':(M2(357,570),Q2(573,570),R3(1112,577)),
'on_arka_kapi':(M2(440,412),Q2(660,415),N),'arka_kapi_ust':(M2(798,333),Q2(1148,262),N),'arka_kapi_alt':(M2(535,1055),Q2(870,960),N),
'on_kapi_ust':(N,Q2(262,482),N),'on_kapi_alt':(N,Q2(258,875),N),'pan_tepe':(M2(355,872),Q2(575,850),R3(1117,870)),'pan_arkaalt':(M2(530,1080),Q2(855,992),N),
'cam_arka_uc':(N,Q2(1232,187),N),'ceyrek_tampon':(M2(712,870),Q2(1192,723),N),'ceyrek_lamba':(M2(865,663),Q2(1345,517),N),'kemer_tepe':(N,Q2(1100,705),N)}
P={a:list(P[a])+list(EK.get(a,(N,N,N))) for a in P}
Y={ # yeni noktalar: (s,g,k,m,q,R)
'ar_cam_onust':(S2(973,137),G2(987,117),K2(962,207),M2(627,100),Q2(835,127),N),
'ar_cam_onalt':(S2(848,428),G2(880,373),K2(848,540),M2(497,398),Q2(722,397),N),
'ar_cam_arkaust':(S2(1262,168),G2(1285,150),N,M2(832,158),Q2(1130,125),N),
'on_cam_arkaust':(S2(897,137),G2(915,115),K2(898,212),N,Q2(768,137),N),
'gizli_ust':(S2(1258,235),G2(1283,208),K2(1205,283),M2(797,230),Q2(1128,188),N),
'gizli_alt':(S2(1205,345),G2(1240,303),K2(1170,393),M2(745,360),Q2(1078,293),N),
'kapi_tepe':(S2(1285,150),G2(1318,135),K2(1242,187),M2(853,137),Q2(1165,107),N),
'b_ust':(S2(940,113),G2(960,95),K2(937,183),M2(607,78),Q2(810,112),R3(985,148)),
'ucgen_ust':(S2(505,285),G2(527,228),K2(527,412),N,Q2(418,285),R3(795,205)),
'dlo_on':(N,N,N,N,N,R3(700,398)),
'sensor1':(N,N,N,M1(376,1012),Q1(535,1020),N),'sensor2':(N,N,N,M1(730,989),N,N),'sensor2_R':(N,N,N,M1(1284,933),N,N),
'R_on_gobek':(N,N,N,N,N,R3(635,995)),'R_arka_gobek':(N,N,N,N,N,R3(1357,940)),
'kaput_arka':(N,N,N,N,N,R3(612,322)),'kaput_kose':(N,N,N,N,N,R3(598,398)),'far_arkaust':(N,N,N,N,N,R3(490,415)),'far_arkaalt':(N,N,N,N,N,R3(490,627)),'far_ic':(N,N,N,N,N,R4(970,475)),
'on_kemer_tepe':(N,N,N,N,N,R3(705,633)),'cam_alt_kose':(N,N,N,N,N,R3(655,308)),'cam_ust_kose':(N,N,N,N,N,R3(775,95)),'cam_alt_kose_R':(N,N,N,N,N,R4(620,268)),'cam_ust_kose_R':(N,N,N,N,N,R4(940,93)),
'on_amblem_ust':(N,N,N,N,N,R4(573,455)),'on_amblem_alt':(N,N,N,N,N,R4(530,617)),
}
P.update({a:list(v) for a,v in Y.items()}); BOY.update(m=(1024,656),q=(1024,684),R=(1024,735))
