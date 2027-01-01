# 백양산 두꺼비 원본에서 왼쪽의 큰 두꺼비만 떼고, 눈을 13단계로 감기고, 둥근 깊이를 잰다. 원본은 그대로 둔다
import json, sys, numpy as np
from collections import deque
from PIL import Image, ImageFilter
import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
I=Image.open("../백양산-두꺼비산신-부드러운질감_261230_V0.1.png").convert("RGB").crop((40,40,1060,820)); A=np.asarray(I).astype(float); H,W=A.shape[:2]
# 바탕: 가장자리에서 이어진, 밝고 색이 옅은 곳(흰 바탕과 그림자)
mx,mn=A.max(2),A.min(2); yy=np.arange(H)[:,None]; like=((mx-mn)<np.where(yy>560,34,16))&(mn>np.where(yy>560,172,226)); foot=np.interp(np.arange(W),[0,90,220,300,372,392,430,480,560,584,592,680,770,800,850,990],[742,747,745,738,738,756,768,768,762,745,737,735,722,735,740,734]); like|=yy>foot; bg=np.zeros((H,W),bool); q=deque()
for x in range(W):
    for y in (0,H-1): q.append((y,x))
for y in range(H):
    for x in (0,W-1): q.append((y,x))
while q:
    y,x=q.popleft()
    if 0<=y<H and 0<=x<W and not bg[y,x] and like[y,x]: bg[y,x]=True; q.extend(((y+1,x),(y-1,x),(y,x+1),(y,x-1)))
m=Image.fromarray((~bg*255).astype("uint8")).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.3))
# 바깥 조각은 버리고 가장 큰 덩어리만 남긴다
M=np.asarray(m)>100; lab=np.zeros((H,W),int); n=0; best=(0,0)
for sy in range(0,H,8):
    for sx in range(0,W,8):
        if M[sy,sx] and not lab[sy,sx]:
            n+=1; c=0; q=deque([(sy,sx)]); lab[sy,sx]=n
            while q:
                y,x=q.popleft(); c+=1
                for a,b in ((y+1,x),(y-1,x),(y,x+1),(y,x-1)):
                    if 0<=a<H and 0<=b<W and M[a,b] and not lab[a,b]: lab[a,b]=n; q.append((a,b))
            best=max(best,(c,n))
keep=np.asarray(Image.fromarray(((lab==best[1])*255).astype("uint8")).filter(ImageFilter.MaxFilter(5))).astype(float)/255; al=np.asarray(m).astype(float)*keep
Image.fromarray(np.dstack([A,al]).round().astype("uint8")).save("몸.png")
# 눈꺼풀을 아래로 늘여 감긴다. 자리는 원본 그림의 화소
E=[dict(u=[(513,311),(514,300),(517,285),(523,270),(532,256),(545,245),(560,237),(575,234),(588,233),(600,234),(615,238),(630,246),(641,258),(648,273),(652,288),(654,302)],l=[(513,312),(530,310),(550,309),(570,309),(585,310),(610,310),(630,309),(645,306),(654,302)],t=[(513,255),(530,232),(550,217),(570,209),(590,206),(610,208),(630,215),(645,226),(654,240)]),
   dict(u=[(850,266),(852,250),(855,235),(858,225),(863,217),(870,212),(878,211),(888,213),(900,220),(908,232),(913,250),(917,268)],l=[(850,268),(854,271),(858,273),(865,274),(872,278),(885,278),(900,275),(912,271),(917,269)],t=[(850,196),(854,192),(870,187),(885,192),(900,204),(917,230)])]
box=(455,130,900,300); N=12; strip=Image.new("RGB",(box[2]-box[0],(box[3]-box[1])*(N+1)))
A2=np.asarray(I.filter(ImageFilter.GaussianBlur(5))).astype(float)
for n in range(N+1):
    c=n/N; o=A.copy()
    for e in E:
        x0,x1=e["u"][0][0],e["u"][-1][0]; xs=np.arange(x0,x1+1); s=(xs-x0)/(x1-x0)
        u,l,t=(np.interp(xs,*np.array(e[k],float).T) for k in "ult"); l0=l+1.; l=l+2.5*c*np.sin(np.pi*s)-13*c*c*np.sin(np.pi*s)
        for i,x in enumerate(xs):
            X=x-40; edge=u[i]+(l[i]-u[i])*c; y=np.arange(int(t[i]),int(l[i])+6); src=np.minimum(t[i]+(y-t[i])*(u[i]-3-t[i])/max(1,edge-t[i]),u[i]-3); a=np.floor(src).astype(int); f=(src-a)[:,None]
            lid=(A[a-40,X]*(1-f)+A[a-39,X]*f)*(1-.75*c)+(A2[a-46,X]*(1-f)+A2[a-45,X]*f)*.75*c; w=np.clip(edge-y+.5,0,1)[:,None]*min(1,c*4); o[y-40,X]=o[y-40,X]*(1-w)+lid*w
        # 아래 눈꺼풀도 조금 밀려 올라와 웃는 눈이 된다
        for i,x in enumerate(xs):
            X=x-40; y=np.arange(int(l[i]),int(l0[i])+3)
            if l0[i]-l[i]>1: q2=l0[i]+3+(y-l[i])*.45; a=np.floor(q2).astype(int); f=(q2-a)[:,None]; w=(np.clip(y-l[i]+.5,0,1)*np.clip(l0[i]+2-y,0,1))[:,None]; o[y-40,X]=o[y-40,X]*(1-w)+(A[a-40,X]*(1-f)+A[a-39,X]*f)*w
        for i,x in enumerate(xs):
            X=x-40; edge=u[i]+(l[i]-u[i])*c; h=1+4.2*np.sin(np.pi*min(1,max(0,s[i])))**.6; y=np.arange(int(edge)-9,int(edge)+10); w=(np.clip(h-abs(y-edge)+.5,0,1)*np.clip(c*1.6-.1,0,1))[:,None]
            o[y-40,X]=o[y-40,X]*(1-w)+np.array([52,34,24])*w
    strip.paste(Image.fromarray(o.round().clip(0,255).astype("uint8")).crop(box),(0,n*(box[3]-box[1])))
strip.save("눈.png")
# 깊이: 윤곽에서 안쪽으로 갈수록 둥글게 솟는다(칸 10화소)
k=10; g=np.asarray(Image.fromarray(al.astype("uint8")).resize((W//k,H//k),Image.BOX))>128; h,w=g.shape; 
for x in range(w):  # 바닥에 닿은 쪽은 둥글게 말리지 않는다
    r_=np.nonzero(g[:,x])[0]
    if len(r_) and r_[-1]>h*.72: g[r_[-1]:,x]=True
g=np.vstack([g]+[g[-1:]]*40); g=np.pad(g,1); d=np.where(g,1e9,0.)
ys,xs=np.nonzero(~g); P=np.stack([ys,xs],1)
for y,x in zip(*np.nonzero(g[:h+1])): d[y,x]=np.sqrt(((P-[y,x])**2).sum(1).min())
r=np.clip(d[1:h+1,1:-1]/24,0,1); z=np.sqrt(1-(1-r)**2); z=np.asarray(Image.fromarray((z*255).astype("uint8")).filter(ImageFilter.GaussianBlur(1.6)))
bbox=Image.fromarray(al.astype("uint8")).point(lambda v:255*(v>128)).getbbox()
json.dump({"w":W,"h":H,"box":bbox,"eye":box,"cols":w,"rows":h,"z":"".join("%02x"%v for v in z.ravel())},open("깊이.json","w"))
r=Image.new("RGB",(W*2,H),"#8aa0b8"); q=Image.open("몸.png"); r.paste(q,(0,0),q)
for i,n in enumerate([0,3,6,8,10,12]): e=strip.crop((0,n*170,445,n*170+170)); r.paste(e,(W+20+(i%2)*480,40+(i//2)*200))
r.save(sys.argv[1],quality=90); print(bbox)
