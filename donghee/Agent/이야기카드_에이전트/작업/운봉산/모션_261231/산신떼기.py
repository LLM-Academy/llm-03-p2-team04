"""이수의 산신 원본에서 몸, 왼팔, 오른팔, 뒷모습, 구름 덩이를 떼어 조각/ 에 새로 저장한다. 원본은 그대로 둔다.
손 뒤에 가려졌던 입과 턱은 산신-팔펼침_261230_V0.1.png에서 가져와 이음매 없이 메운다."""
import numpy as np
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
H=Path(__file__).resolve().parent; O=H/"조각"; O.mkdir(exist_ok=True)
A=np.asarray(Image.open(H.parents[5]/"leesu/산신/운봉산-수줍은구름_261228_V0.1.png").convert("RGB"),float)
hh,ww=A.shape[:2]
def curve(c,n=10):
    c=np.array(c,float);m=len(c);o=[]
    for i in range(m):
        a,b,d,e=c[i-1],c[i],c[(i+1)%m],c[(i+2)%m]
        for t in np.linspace(0,1,n,endpoint=False):o.append(tuple(.5*(2*b+(d-a)*t+(2*a-5*b+4*d-e)*t*t+(3*b-a-3*d+e)*t**3)))
    return o
def poly(c,soft=.7,grow=0):
    q=Image.new("L",(ww*3,hh*3));ImageDraw.Draw(q).polygon([(x*3,y*3) for x,y in curve(c)],fill=255)
    m=np.asarray(q.resize((ww,hh),Image.LANCZOS),float)/255
    if grow:m=np.clip(nd.distance_transform_edt(m<.5)*-1+grow+.5,0,1) if grow>0 else np.clip(nd.distance_transform_edt(m>.5)+grow+.5,0,1)
    return nd.gaussian_filter(m,soft)
def save(n,rgb,a,box):
    x0,y0,x1,y1=box;r=np.dstack([rgb,a*255]).clip(0,255).round().astype("uint8")[y0:y1,x0:x1];Image.fromarray(r).save(O/f"{n}.png")
# 바탕 지우기. 흰 바탕과 이어진 밝고 색 없는 곳, 발밑 그늘을 뺀다
sat=A.max(-1)-A.min(-1); bg=(A.min(-1)>236)&(sat<14); lab,_=nd.label(bg); ids=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
out=np.isin(lab,list(ids))
sz=nd.sum(bg,lab,range(1,lab.max()+1)); out|=np.isin(lab,[i+1 for i,s in enumerate(sz) if s>25 and nd.center_of_mass(lab==i+1)[0]<470])
Y,X=np.mgrid[:hh,:ww]
def fill_out(c): return poly(c)
solid=~out
# 발밑: 몸과 발의 아래 테두리를 손으로 이은 선보다 아래는 버린다
low=np.full(ww,2000.)
front=[(50,655),(62,700),(100,745),(165,768),(195,812),(250,848),(300,864),(357,866),(372,888),(410,904),(450,906),(490,896),(512,880),(524,882),(545,897),(590,904),(630,893),(653,868),(660,857),(720,852),(780,828),(830,785),(843,745),(900,720),(932,680),(936,640)]
back=[(1032,730),(1045,765),(1068,784),(1080,815),(1110,840),(1150,856),(1168,858),(1178,870),(1205,878),(1235,876),(1250,860),(1262,864),(1277,858),(1290,872),(1320,878),(1350,870),(1361,858),(1400,852),(1440,828),(1455,797),(1490,785),(1512,755),(1517,725)]
for P in(front,back):
    p=np.array(P);xs=np.arange(p[0,0],p[-1,0]+1);low[xs]=np.interp(xs,p[:,0],p[:,1])
# 발 언저리만 손으로 이은 선으로 자르고, 나머지 테두리는 색으로 찾는다
low=np.where(low<1999,nd.gaussian_filter1d(low,5),low); solid&=(sat>17)|(Y<470)|nd.binary_erosion(nd.binary_fill_holes(solid),iterations=6)
for (a,b,y0,E) in((60,960,835,((439,856,76,46),(588,853,69,47))),(1040,1520,838,((1209,846,43,33),(1319,846,42,32)))):
    feet=np.zeros_like(solid)
    for cx,cy_,rx,ry in E: feet|=((X-cx)/rx)**2+((Y-cy_)/ry)**2<1
    bl=low.copy(); x0,x1=int(E[0][0]-E[0][2]-6),int(E[1][0]+E[1][2]+6); bl[x0:x1]=np.minimum(np.linspace(low[x0],low[x1],x1-x0),E[0][1]+4)-1.5; body=(Y<=bl[None,:])&(sat>24)
    mid=(X>E[0][0])&(X<E[1][0])&(Y<E[0][1]+18)
    solid[:,a:b]=np.where(Y[:,a:b]>y0,(solid&(feet|mid|body))[:,a:b],solid[:,a:b])
solid&=~((Y>866)&~(((X>355)&(X<662))|((X>1168)&(X<1364))))
lab,n=nd.label(solid); keep=[i for i in range(1,n+1) if (lab==i).sum()>3000]; solid=np.isin(lab,keep); solid=nd.binary_fill_holes(solid)|False
solid&=~(out&(Y<470))
al=np.clip(nd.gaussian_filter(nd.binary_erosion(solid,iterations=1).astype(float),.9),0,1)
# 테두리의 흰 물을 안쪽 색으로 바꾼다
idx=nd.distance_transform_edt(~nd.binary_erosion(solid,iterations=3),return_indices=True)[1]; C=A[idx[0],idx[1]]; edge=nd.binary_erosion(solid,iterations=3)[...,None]; C=np.where(edge,A,C)
# 두 손
f=lambda P:[(300+x/3,380+y/3) for x,y in P]
L=f([(710,533),(770,538),(822,573),(857,640),(862,700),(842,782),(792,862),(722,937),(642,987),(560,1012),(498,1007),(428,972),(383,917),(373,860),(393,798),(438,733),(498,668),(558,608),(618,563),(665,540)])
R=f([(905,488),(960,484),(1022,498),(1092,538),(1162,588),(1217,648),(1257,708),(1285,770),(1286,826),(1257,872),(1206,908),(1140,922),(1070,912),(1008,872),(948,812),(898,752),(863,690),(838,622),(827,570),(848,523),(873,500)])
ml,mr=poly(L,.8,-2.5),poly(R,.8,-3)
save("왼팔",C,ml,(400,530,610,740)); save("오른팔",C,mr,(560,520,750,710))
# 손 뒤 메우기. 팔 펼친 그림을 두 눈에 맞춰 돌리고 늘린 뒤 기울기만 옮긴다
B=np.asarray(Image.open(H.parent/"산신-팔펼침_261230_V0.1.png").convert("RGB"),float)
s0,s1=np.array([695,255+380.]),np.array([962,157+380.]); d0,d1=np.array(f([(357,495)])[0]),np.array(f([(1125,285)])[0])
z=complex(*(s1-s0))/complex(*(d1-d0)); w=(X-d0[0]+1j*(Y-d0[1]))*z; SX,SY=w.real+s0[0],w.imag+s0[1]
G=np.dstack([nd.map_coordinates(B[...,k],[SY,SX],order=3,mode="nearest") for k in range(3)])
# 원본에 살짝 보이는 입도 함께 바꾼다
mouth=f([(690,500),(900,455),(930,500),(900,600),(700,600)])
M=nd.binary_dilation((poly(L,.1)+poly(R,.1)+poly(mouth,.1)+poly([(530,620),(560,590),(640,600),(700,640),(690,695),(610,698),(545,690)],.1))>.3,iterations=11); M=nd.binary_closing(np.pad(M,60),nd.iterate_structure(nd.generate_binary_structure(2,1),45))[60:-60,60:-60]|M
def clone(dst,src,M,keep):
    ys,xs=np.nonzero(M);n=len(ys);id_=-np.ones(M.shape,int);id_[ys,xs]=np.arange(n);r=[np.arange(n)];c=[np.arange(n)];v=[np.full(n,4.)];b=np.zeros((n,3))
    for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
        y,x=ys+dy,xs+dx;b+=(src[ys,xs]-src[y,x])*np.minimum(keep[ys,xs],keep[y,x])[:,None];j=id_[y,x];i=j>=0;r.append(np.nonzero(i)[0]);c.append(j[i]);v.append(np.full(i.sum(),-1.));b[~i]+=dst[y[~i],x[~i]]
    S=coo_matrix((np.concatenate(v),(np.concatenate(r),np.concatenate(c))),shape=(n,n)).tocsc();o=dst.copy()
    for k in range(3):o[ys,xs,k]=spsolve(S,b[:,k])
    return o.clip(0,255)
# 얼굴 아래로는 팔 펼친 그림의 무늬를 쓰지 않고 매끈하게 잇는다. 턱선은 살린다
keep=np.clip(2.2-2*np.hypot((X-570)/62,(Y-558)/34),0,1)
F=clone(C,G,M,keep)
# 턱선: 왼쪽 볼 끝과 오른쪽 볼 끝을 잇는 둥근 선 아래에 옅은 그늘을 드리운다
px=[395,440,500,560,620,672,713,735]; py=[650,664,672,667,650,622,588,560]
from scipy.interpolate import CubicSpline
cy=CubicSpline(px,py)(np.clip(X,395,735)); d=Y-cy; e=nd.gaussian_filter(M.astype(float),5)
sh=(d>-1.5)*np.exp(-np.maximum(d,0)/17)*.17*np.clip((X-395)/40,0,1)*np.clip((722-X)/60,0,1); face=(d<=0)*np.exp(np.minimum(d,0)/26)*.05
k=nd.gaussian_filter(sh+face,1.3)*e; F=F*(1-k[...,None]*np.array([.75,1.,1.35]))
hp=np.dstack([G[...,i]-nd.gaussian_filter(G[...,i],4) for i in range(3)]).mean(-1).clip(-5,5); F=(F+(hp*(1-keep)*e*1.2*(M>0))[...,None]).clip(0,255)
save("몸",F,al*(X<985),(40,20,960,920)); save("뒷모습",C,al*(X>1000),(1020,370,1530,890))
prev=Image.new("RGB",(1900,900),"#7fa0b8")
for n,p in(("몸",(0,0)),("뒷모습",(930,0)),("왼팔",(1450,0)),("오른팔",(1680,0))):
    i=Image.open(O/f"{n}.png");prev.paste(i,p,i)
import sys;prev.save(sys.argv[1])

z=Image.open(O/"몸.png");b=Image.new("RGB",(1400,760),"#7fa0b8");q=z.crop((280,460,760,900)).resize((960,880));b.paste(q,(0,-120),q);z=Image.open(O/"뒷모습.png");q=z.crop((60,400,440,520)).resize((760,240));b.paste(q,(700,0),q);z=Image.open(O/"몸.png");q=z.crop((60,760,360,900)).resize((600,280));b.paste(q,(800,300),q);b.save(sys.argv[1].replace(".png","z.png"))
