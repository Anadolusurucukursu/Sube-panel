from isin import *
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
z_=np.load('ag.npz'); P_=z_['P']; Q_=z_['Q']; T_=np.vstack([Q_[:,[0,1,2]],Q_[:,[0,2,3]]]); V_=np.vstack([P_,P_*[1,1,-1]]); F_a=np.vstack([T_,T_[:,::-1]+len(P_)])
AGM=trimesh.Trimesh(V_,F_a,process=False); RI=RayMeshIntersector(AGM,scale_to_box=False)
def at(f,pts,o,b):
    q=np.array(pts,float)/b+np.array(o); C,d=isin(f,q); loc,ir,_=RI.intersects_location(np.repeat(C[None],len(d),0),d,multiple_hits=False); r=np.full((len(d),3),np.nan); r[ir]=loc; return r
def yaz(ad,P,e=(2,1)): print('%-12s'%ad,' '.join('(%.3f,%.3f|%.3f)'%(p[e[0]],p[e[1]],p[({0,1,2}-set(e)).pop()]) for p in P))
