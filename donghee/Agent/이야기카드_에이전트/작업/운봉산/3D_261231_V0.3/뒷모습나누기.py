"""이수 원본에서 떼어 둔 산신 뒷모습(조각/back.png)을 산 모자와 구름 몸 두 조각으로 나눈다. back.png는 고치지 않는다"""
import numpy as np
from PIL import Image, ImageFilter
a=np.asarray(Image.open("조각/back.png").convert("RGBA")).astype(float);z=Image.open("조각/back_z.png").convert("RGB");H,W=a.shape[:2]
r,g,b,al=[a[...,i] for i in range(4)];green=(g>r+4)&(al>128)
low=np.full(W,-1.0)
for x in range(W):
    y=np.where(green[:,x])[0]
    if len(y)>8:low[x]=y.max()
ok=np.where(low>200)[0];x0,x1=ok.min(),ok.max();low=np.interp(np.arange(W),ok,low[ok])
low=np.convolve(np.pad(low,4,mode="edge"),np.ones(9)/9,"valid")+2
Y,X=np.mgrid[:H,:W];hat=(Y<=low[None,:])&(X>=x0-3)&(X<=x1+3)
# 챙 끝에 남는 초록 조각도 모자 쪽으로
gd=(b<.62*r)&(al>60)&(Y<325);side=(X<x0+45)|(X>x1-45);hat=hat|(gd&side)
hat=np.asarray(Image.fromarray((hat*255).astype('uint8')).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.MaxFilter(3)))>127
h=a.copy();h[...,3]=np.where(hat,al,0);Image.fromarray(h.astype("uint8")).save("조각/hat.png")
# 모자 아래에 숨은 몸: 바로 아래 색을 위로 이어 둥글게 채운다
m=a.copy();inside=((X-255)/178.0)**2+((Y-330)/118.0)**2<1
src=np.clip(2*(low[None,:]+6)-Y,0,H-1).astype(int);src=np.minimum(src,np.clip(low[None,:]+60,0,H-1).astype(int));f=a[src,X]
f[...,:3]=np.asarray(Image.fromarray(f[...,:3].astype("uint8")).filter(ImageFilter.GaussianBlur(5)))
m[hat]=f[hat];m[...,3]=np.where(hat,np.where(inside,255,0),al);Image.fromarray(m.astype("uint8")).save("조각/backb.png")
z.save("조각/hat_z.png")
Z=np.asarray(z.resize((W,H))).astype(float);k=np.clip((low[None,:]+14-Y)/60,0,1)[...,None];Image.fromarray((Z*(1-.62*k)).astype("uint8")).resize(z.size).save("조각/backb_z.png")
o=Image.new("RGB",(W*2+10,H),(90,120,200))
for i,n in enumerate(["hat","backb"]):q=Image.open(f"조각/{n}.png");o.paste(q,(i*(W+10),0),q)
o.save("결과/모자나누기-확인.png")
