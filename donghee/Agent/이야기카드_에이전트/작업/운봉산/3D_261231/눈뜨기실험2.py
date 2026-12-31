"""실험용: 산신의 뜬 눈 여섯 가지. 원본과 조각/body.png는 고치지 않는다"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage as nd
B=Image.open("조각/body.png").convert("RGBA");A=np.asarray(B).astype(float);H,W=A.shape[:2];Y,X=np.mgrid[:H,:W].astype(float)
EYES=[((428,509),-15),((595,468),-17)];INK=(52,34,26,255)
def erase(which=(0,1)):
    o=A[...,:3].copy();dark=(o.max(2)<175)&(o[...,0]>=o[...,1]);m=np.zeros((H,W),bool)
    for j in which:
        c,a=EYES[j];t=np.radians(a);x,y=X-c[0],Y-c[1];u,v=x*np.cos(t)+y*np.sin(t),-x*np.sin(t)+y*np.cos(t);m|=dark&(np.abs(u)<62)&(np.abs(v)<25)
    m=nd.binary_dilation(m,iterations=6)&(o[...,0]>=o[...,1]);y0,y1,x0,x1=400,580,340,680;p=o[y0:y1,x0:x1];k=m[y0:y1,x0:x1];i=nd.distance_transform_edt(k,return_distances=False,return_indices=True);p[k]=p[i[0],i[1]][k]
    for _ in range(1500):
        q=(np.roll(p,1,0)+np.roll(p,-1,0)+np.roll(p,1,1)+np.roll(p,-1,1))/4;p[k]=q[k]
    s=A[560:600,440:520,:3];g=s-nd.gaussian_filter(s,(6,6,0));p[k]+=np.tile(g,(5,5,1))[:y1-y0,:x1-x0][k]*.8;return o
S=4;C=100*S
def bead(kind,side):
    im=Image.new("RGBA",(200*S,200*S));P=lambda d:(lambda x,y,r,q,f:d.ellipse([C+(x-r)*S,C+(y-q)*S,C+(x+r)*S,C+(y+q)*S],fill=f))
    rx,ry,dx={"까만 콩눈":(14,17,0),"반짝이는 눈":(25,31,0),"옆을 보는 눈":(23,27,0),"웃으며 뜬 눈":(22,26,0),"한쪽만 뜬 눈":(21,27,0),"깜짝 놀란 눈":(17,20,0)}[kind]
    E=P(ImageDraw.Draw(im))
    if kind in("옆을 보는 눈","깜짝 놀란 눈"):  # 흰자가 있는 눈
        w=(rx+3,ry+3) if kind=="옆을 보는 눈" else (27,31);E(0,1.5,w[0]+3,w[1]+3,(135,92,62,150));im=im.filter(ImageFilter.GaussianBlur(1.6*S));E=P(ImageDraw.Draw(im))
        for i in range(8):f=i/7;E(0,1.5*f,w[0]*(1-.05*f),w[1]*(1-.05*f),(int(232+20*f),int(214+30*f),int(190+42*f),255))
        rx,ry,dx=(15,19,9) if kind=="옆을 보는 눈" else (13,15,0)
    else:E(0,1.5,rx+2,ry+2,(120,78,52,130));im=im.filter(ImageFilter.GaussianBlur(2.4*S));E=P(ImageDraw.Draw(im))
    for i in range(12):q=1-i*.05;f=i/11;E(dx,-1.5*f,rx*q,ry*q,(int(40+26*f),int(26+16*f),int(21+12*f),255))
    if kind=="반짝이는 눈":
        for i in range(8):f=i/7;E(0,13,17*(1-.5*f),12*(1-.5*f),(int(66+58*f),int(42+34*f),int(30+18*f),255))
    im=im.filter(ImageFilter.GaussianBlur(.8*S));E=P(ImageDraw.Draw(im));h=min(1,rx/20);E(dx+7*h,-10*h,5.6*h+.6,6.6*h+.6,(255,244,226,255))
    if kind=="반짝이는 눈":E(-8,9,4,4.6,(255,238,214,235));E(9,11,2.2,2.4,(255,238,214,200))
    if kind=="웃으며 뜬 눈":  # 아랫눈꺼풀이 볼에 밀려 올라온다
        z=np.asarray(im).copy();yy,xx=np.mgrid[:200*S,:200*S];z[yy>C+(9+.014*((xx-C)/S)**2)*S]=0;im=Image.fromarray(z);E=P(ImageDraw.Draw(im))
        for j in range(121):x=-22+44*j/120;r=1.9*np.sin(np.pi*(.08+.84*j/120))**.7;E(x,10+.014*x*x,r,r,(150,96,66,255))
    lash={"반짝이는 눈":(-34,29,.017,2.8),"옆을 보는 눈":(-31,27,.017,3.1),"웃으며 뜬 눈":(-28,27,.017,3.1),"한쪽만 뜬 눈":(-29,26,.018,3.0)}.get(kind)
    if lash:
        y,w,b,q=lash
        for j in range(161):x=-w+2*w*j/160;r=q*np.sin(np.pi*(.08+.84*j/160))**.6;E(x,y+b*x*x,r,r,INK)
    return im
def paint(kind):
    js=(1,) if kind=="한쪽만 뜬 눈" else (0,1);o=erase(js)
    for j in js:
        c,a=EYES[j];L=np.asarray(bead(kind,j).rotate(-a,Image.BICUBIC,center=(C,C)).resize((200,200),Image.LANCZOS)).astype(float);x0,y0=c[0]-100,c[1]-98;w=L[...,3:]/255;o[y0:y0+200,x0:x0+200]=o[y0:y0+200,x0:x0+200]*(1-w)+L[...,:3]*w
    return Image.fromarray(np.dstack([o.clip(0,255),A[...,3]]).astype("uint8"))
K=["까만 콩눈","반짝이는 눈","옆을 보는 눈","웃으며 뜬 눈","한쪽만 뜬 눈","깜짝 놀란 눈"];w,h=560,548;o=Image.new("RGB",(3*(w+20)+20,2*(h+70)+10),"#fdf8ef");d=ImageDraw.Draw(o);F=ImageFont.truetype("C:/Windows/Fonts/malgunbd.ttf",28)
for i,n in enumerate(K):
    x,y=20+i%3*(w+20),i//3*(h+70);d.text((x+w/2,y+36),f"{i+1}. {n}",font=F,fill="#3b2f28",anchor="mm");q=paint(n).crop((60,150,860,860+73)).resize((w,h),Image.LANCZOS);o.paste(q,(x,y+66),q)
o.save("산신-눈뜨기실험2_261231_V0.1.png")
