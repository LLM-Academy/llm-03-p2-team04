# 거북_얼굴.png의 눈꺼풀을 아래로 늘여 눈을 감긴다. 0(원본)부터 12(완전히 감음)까지
import numpy as np
from PIL import Image
A=np.asarray(Image.open("거북_얼굴.png"),float); N=12
E=[dict(u=[(424,675),(430,668),(435,664.5),(445,662),(455,662),(465,664.5),(475,668.5),(486,675.5)],l=[(424,676),(430,681),(435,684),(445,685.5),(455,686.5),(465,687),(475,686.5),(480,683.5),(486,676)],t=[(420,658),(430,651.5),(440,648),(450,647),(460,648.5),(470,652),(480,658),(488,668)]),
   dict(u=[(578,693),(585,684.5),(595,681),(605,681),(620,683),(635,688),(650,693),(665,699),(675,703),(681,705)],l=[(578,694),(585,700),(592,702.5),(610,705.5),(625,708.5),(640,710.5),(655,711),(668,709.5),(675,707),(681,705.5)],t=[(578,680),(590,671),(600,668),(612,667),(625,668.5),(640,673),(655,681),(668,690),(682,703)])]
def curve(p,x): p=np.array(p); y=np.interp(x,p[:,0],p[:,1]); k=np.ones(5)/5; return np.convolve(np.pad(y,2,mode="edge"),k,"valid")
for n in range(N+1):
    c=n/N; o=A.copy()
    for e in E:
        x0,x1=e["u"][0][0],e["u"][-1][0]; xs=np.arange(x0,x1+1); s=(xs-x0)/(x1-x0); bow=np.sin(np.pi*s)
        u,l,t=(curve(e[k],xs) for k in "ult"); l=l+3.0*c*bow
        for i,x in enumerate(xs):
            edge=u[i]+(l[i]-u[i])*c; y=np.arange(int(t[i]),int(l[i])+7); src=t[i]+(y-t[i])*(u[i]-1.5-t[i])/max(1,edge-t[i]); src=np.minimum(src,u[i]-1.5); a=np.floor(src).astype(int); f=(src-a)[:,None]
            lid=A[a,x,:3]*(1-f)+A[a+1,x,:3]*f; w=np.clip(edge-y+.5,0,1)[:,None]*min(1,c*4)
            o[y,x,:3]=o[y,x,:3]*(1-w)+lid*w
        # 감은 눈의 선. 다 감길수록 또렷해진다
        for i,x in enumerate(xs):
            edge=u[i]+(l[i]-u[i])*c; h=.7+2.5*np.sin(np.pi*min(1,max(0,s[i])))**.6; y=np.arange(int(edge)-6,int(edge)+8); w=(np.clip(h-abs(y-edge)+.5,0,1)*np.clip(c*1.6-.2,0,1))[:,None]
            o[y,x,:3]=o[y,x,:3]*(1-w)+np.array([44,30,24])*w
    Image.fromarray(o.round().clip(0,255).astype("uint8")).save(f"거북_눈{n}.png")
r=Image.new("RGB",(1530,900),"#7a93b8")
for i,n in enumerate([0,3,6,8,10,12]): q=Image.open(f"거북_눈{n}.png").crop((385,540,755,840)).resize((505,410)); r.paste(q,((i%3)*510,(i//3)*450),q)
r.save("결과/눈감기.jpg",quality=92)
