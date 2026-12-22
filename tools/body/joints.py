import numpy as np
from bp import stl
from scipy.optimize import least_squares
def sphere(P):
    c0=P.mean(0);r0=np.linalg.norm(P-c0,axis=1).mean()
    s=least_squares(lambda x:np.linalg.norm(P-x[:3],axis=1)-x[3],[*c0,r0],loss='soft_l1').x;return s[:3],s[3]
fem,_=stl('FMA24474');tib,_=stl('FMA24477');tal,_=stl('FMA24482');hum,_=stl('FMA23130');rad,_=stl('FMA23464');uln,_=stl('FMA23467');cla,_=stl('FMA13322');sk,_=stl('FMA7163')
J={}
top=fem[fem[:,2]>fem[:,2].max()-60];hd=top[top[:,0]>np.percentile(top[:,0],45)]   # cabeza (medial)
c,r=sphere(hd);J['hip']=c;print('hip',c.round(1),'r',round(r,1))
con=fem[fem[:,2]<fem[:,2].min()+35];J['knee']=np.array([(con[:,0].min()+con[:,0].max())/2,(con[:,1].min()+con[:,1].max())/2,con[:,2].min()+22])
J['ankle']=np.array([tal[:,0].mean(),np.percentile(tal[:,1],60),tal[:,2].max()-8])
t=hum[hum[:,2]>hum[:,2].max()-45];hh=t[t[:,0]>np.percentile(t[:,0],40)];c,r=sphere(hh);J['shoulder']=c;print('sh',c.round(1),'r',round(r,1))
e=hum[hum[:,2]<hum[:,2].min()+28];J['elbow']=np.array([(e[:,0].min()+e[:,0].max())/2,(e[:,1].min()+e[:,1].max())/2,e[:,2].min()+14])
w=np.concatenate([rad[rad[:,2]<rad[:,2].min()+12],uln[uln[:,2]<uln[:,2].min()+12]]);J['wrist']=(w.min(0)+w.max(0))/2
J['clav']=cla[np.argmax(cla[:,0])]
hand=sk[(sk[:,0]<-200)&(sk[:,2]<J['wrist'][2])];print('hand bbox',hand.min(0).round(1),hand.max(0).round(1))
for k,v in J.items():print(k,(v/10).round(2))
d=lambda a,b:np.linalg.norm(J[a]-J[b])/10
print('thigh',d('hip','knee'),'shin',d('knee','ankle'),'ua',d('shoulder','elbow'),'fa(wrist)',d('elbow','wrist'),'hip-sh dz',(J['shoulder'][2]-J['hip'][2])/10,'height',sk[:,2].max()/10)
np.save('/tmp/src3d/joints.npy',J,allow_pickle=True)
