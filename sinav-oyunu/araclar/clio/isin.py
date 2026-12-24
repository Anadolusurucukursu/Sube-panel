# görüntü noktasından ışın; düzlemle kesişim
import numpy as np, json
exec(open('coz.py').read().split("v0=np.concatenate")[0].split('x0P=')[0])
from nokta3 import *
CK={f:np.array(c) for f,c in json.load(open('cozum.json'))['C'].items()}
def isin(f,q):
    q=np.atleast_2d(np.array(q,float)); c=CK[f]; C=c[:3]; y,p,r=c[3:6]; F_=c[6]*1000
    ile=np.array([np.cos(p)*np.cos(y),np.sin(p),np.cos(p)*np.sin(y)]); sag=np.cross(ile,[0,1,0]); sag/=np.linalg.norm(sag); sag=-sag; yuk=np.cross(ile,sag)
    if yuk[1]<0: yuk=-yuk
    s2=np.cos(r)*sag+np.sin(r)*yuk; u2=-np.sin(r)*sag+np.cos(r)*yuk
    a=(q[:,0]-c[7]*100)/F_; b=-(q[:,1]-c[8]*100)/F_; d=ile+a[:,None]*s2+b[:,None]*u2; return C,d/np.linalg.norm(d,axis=1)[:,None]
def duzlem(f,q,eks,val):
    C,d=isin(f,q); t=(val-C[eks])/d[:,eks]; return C+d*t[:,None]
