"""동희가 고른 첫 시안에서 움직일 것(빛, 큰 구름, 산신)과 옛날에 없던 것(다리, 고층 건물)을 지운 배경을 조각/ 에 만든다. 시안은 그대로 둔다."""
import numpy as np
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
H=Path(__file__).resolve().parent; O=H/"조각"; rng=np.random.default_rng(3)
def fill(I,M,grain=1.5):
    """둘레 색을 이어 부드럽게 메운다"""
    o=I.copy();ys,xs=np.nonzero(M);n=len(ys);h,w=M.shape;j=-np.ones(M.shape,int);j[ys,xs]=np.arange(n);r=[];c=[];v=[];b=np.zeros((n,3));dg=np.zeros(n)
    for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
        y,x=ys+dy,xs+dx;ok=(y>=0)&(y<h)&(x>=0)&(x<w);dg+=ok;y,x=y.clip(0,h-1),x.clip(0,w-1);q=j[y,x];i=ok&(q>=0);r.append(np.nonzero(i)[0]);c.append(q[i]);v.append(np.full(i.sum(),-1.));e=ok&(q<0);b[e]+=I[y[e],x[e]]
    r.append(np.arange(n));c.append(np.arange(n));v.append(dg);S=coo_matrix((np.concatenate(v),(np.concatenate(r),np.concatenate(c))),shape=(n,n)).tocsc()
    for k in range(3):o[ys,xs,k]=spsolve(S,b[:,k])
    o[ys,xs]+=nd.gaussian_filter(rng.normal(size=M.shape),1.2)[ys,xs][:,None]*grain*3;return o.clip(0,255)
def area(shape,polys=(),dots=()):
    m=Image.new("L",shape[1::-1]);d=ImageDraw.Draw(m)
    for p in polys:d.polygon(p,fill=255)
    for x,y,r in dots:d.ellipse((x-r,y-r,x+r,y+r),fill=255)
    return np.asarray(m)>0
im=lambda p:np.asarray(Image.open(H.parent/p).convert("RGB"),float)
put=lambda n,a:Image.fromarray(a.clip(0,255).round().astype("uint8")).save(O/f"{n}.png")
# 1장. 크게 늘려서(1270x1312) 쓴다
P=im("운봉산-3장-미리보기_261230_V0.1.png")[:724,:699]; Y,X=np.mgrid[:724,:699]
sky=(P[...,2]-P[...,0]); cl=np.clip((88-sky)/40,0,1)*(Y<142); solid=nd.binary_fill_holes(np.pad(cl>.4,((1,0),(1,1)),constant_values=True))[1:,1:-1]
lab,_=nd.label(solid); big=np.argmax(nd.sum(solid,lab,range(1,lab.max()+1)))+1; solid=(lab==big)&~((Y>127)&(X>452)&(X<512))
C=fill(P,area(P.shape,dots=[(495,94,24),(481,134,22)])&(Y<131),1); ca=nd.gaussian_filter(nd.binary_erosion(solid,border_value=1).astype(float),.8)
near=nd.distance_transform_edt(~nd.binary_erosion(solid,iterations=2,border_value=1),return_indices=True)[1]; CC=C[near[0],near[1]]
Image.fromarray(np.dstack([CC,ca*255]).clip(0,255).round().astype("uint8")[:150]).resize((1270,272),Image.LANCZOS).save(O/"큰구름.png")
M=nd.binary_dilation(solid,iterations=8)|((Y>120)&(Y<142)&(X>445)&(X<520))|((Y<142)&(sky<100)&(P.min(-1)>140)&(X<300))&~nd.binary_dilation((P[...,1]>P[...,2]+18)&(Y>60)&(X<240),iterations=3)
B=P.copy(); B[0]=[66,122,205]; M[0]=False
lights=area(P.shape,dots=[(495,94,30),(481,134,22),(464,159,21),(439,184,22),(421,200,19),(392,221,22),(362,247,22),(335,274,24)])
wl=area(P.shape,dots=[(360,531,25),(383,552,25),(404,571,25),(426,591,26),(448,614,26),(470,645,29),(484,672,12)])
B=fill(B,M|lights|wl,.5)
N=im("운봉산-3장-노을_261230_V0.1.png")
# 다리와 도시 자리: 3장의 산안개를 낮 빛으로 바꿔 놓는다
city=area(P.shape,[[(296,341),(420,340),(560,336),(699,336),(699,392),(660,412),(612,431),(560,447),(520,454),(470,456),(458,440),(432,433),(405,429),(386,428),(374,415),(362,410),(350,392),(322,377),(296,372)]])
B=fill(B,city,.3)
v=np.asarray(Image.fromarray(N[790:1140,600:1199].astype("uint8")).transpose(Image.FLIP_LEFT_RIGHT).resize((403,120),Image.LANCZOS),float); L=v@[.3,.59,.11]; q=np.clip((L-60)/115,0,1)[...,None]; q=q*q*(3-2*q)
tone=np.array([78,132,112])*(1-q)+np.array([226,236,240])*q; far=np.linspace(.5,.0,120)[:,None,None]; tone=tone*(1-far)+np.array([170,200,224])*far
V=np.zeros_like(B); V[336:456,296:699]=tone; m=nd.gaussian_filter(nd.binary_erosion(city,iterations=2,border_value=1).astype(float),1.3)*np.clip((Y-338)/26,0,1)
B=B*(1-m[...,None])+V*m[...,None]
put("배경1",np.asarray(Image.fromarray(B.round().astype("uint8")).resize((1270,1312),Image.LANCZOS),float))
# 3장
h,w=N.shape[:2]
d=[(639,459,62),(730,386,52),(813,325,44),(880,269,38),(936,221,32),(980,179,28),(1016,142,24),(1049,105,20)]
N=fill(N,area(N.shape,dots=d),1)
G=np.array([(100,770),(112,735),(150,690),(200,625),(225,570),(208,540),(210,500),(260,480),(262,440),(300,424),(370,430),(388,475),(430,490),(428,530),(385,550),(420,575),(520,650),(575,705),(578,760),(592,800),(588,850),(560,900),(500,955),(450,962),(395,984),(330,986),(300,980),(230,980),(218,955),(150,905),(108,870),(104,820)])
c=G.mean(0); G=[tuple(c+(p-c)*1.035) for p in G]; N=fill(N,area(N.shape,[G]),1.2); put("배경3",N)

o=Image.new("RGB",(1270,1312));o.paste(Image.open(O/"배경1.png"));import sys;o.save(sys.argv[1])
