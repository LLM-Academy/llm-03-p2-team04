"""실험용: 산신의 감은 눈을 지우고 뜬 눈을 그려 비교 그림을 만든다. 원본과 조각/body.png는 고치지 않는다"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage as nd
B=Image.open("조각/body.png").convert("RGBA");A=np.asarray(B).astype(float);H,W=A.shape[:2];Y,X=np.mgrid[:H,:W].astype(float)
EYES=[((428,509),-15),((595,468),-17)]
def loc(c,a):
    t=np.radians(a);x,y=X-c[0],Y-c[1];return x*np.cos(t)+y*np.sin(t),-x*np.sin(t)+y*np.cos(t)
def erase():
    o=A[...,:3].copy();dark=o.max(2)<175;m=np.zeros((H,W),bool)
    for c,a in EYES:
        u,v=loc(c,a);m|=dark&(np.abs(u)<66)&(np.abs(v)<27)
    m=nd.binary_dilation(m,iterations=7);y0,y1,x0,x1=400,580,340,680;p=o[y0:y1,x0:x1];k=m[y0:y1,x0:x1]
    i=nd.distance_transform_edt(k,return_distances=False,return_indices=True);p[k]=p[i[0],i[1]][k]
    for _ in range(1500):
        q=(np.roll(p,1,0)+np.roll(p,-1,0)+np.roll(p,1,1)+np.roll(p,-1,1))/4;p[k]=q[k]
    src=A[560:600,440:520,:3];g=src-nd.gaussian_filter(src,(6,6,0));t=np.tile(g,(5,5,1))[:y1-y0,:x1-x0];p[k]+=t[k]*.8;return o
def paint(kind):
    o=erase();S=4
    for c,a in EYES:
        rx,ry={"동그란 눈":(21,28),"반쯤 뜬 눈":(22,22)}[kind];im=Image.new("RGBA",(200*S,200*S));d=ImageDraw.Draw(im);C=100*S
        E=lambda x,y,r,q,f:d.ellipse([C+(x-r)*S,C+(y-q)*S,C+(x+r)*S,C+(y+q)*S],fill=f)
        E(0,0,rx+2,ry+2,(120,78,52,120));im=im.filter(ImageFilter.GaussianBlur(3*S));d=ImageDraw.Draw(im)
        for i in range(12):q=1-i*.05;f=i/11;E(0,-1.5*f,rx*q,ry*q,(int(38+24*f),int(25+15*f),int(20+11*f),255))
        im=im.filter(ImageFilter.GaussianBlur(1.0*S));d=ImageDraw.Draw(im);E(7,-10 if kind=="동그란 눈" else -5,5.4,6.4,(255,243,224,255));E(-7,10,2.6,3,(255,232,205,130))
        if kind=="반쯤 뜬 눈":  # 윗눈꺼풀이 살짝 덮는다
            z=np.asarray(im).copy();yy,xx=np.mgrid[:200*S,:200*S];z[yy<C-(11-.010*((xx-C)/S)**2)*S]=0;im=Image.fromarray(z);d=ImageDraw.Draw(im)
        top=(lambda x:-ry-3+.018*x*x) if kind=="동그란 눈" else (lambda x:-12+.012*x*x)
        for j in range(161):
            x=-30+60*j/160;r=3.6*np.sin(np.pi*(.10+.82*j/160))**.6;E(x,top(x),r,r,(52,34,26,255))
        im=im.rotate(-a,Image.BICUBIC,center=(C,C)).resize((200,200),Image.LANCZOS);L=np.asarray(im).astype(float);x0,y0=c[0]-100,c[1]-100;w=L[...,3:]/255
        o[y0:y0+200,x0:x0+200]=o[y0:y0+200,x0:x0+200]*(1-w)+L[...,:3]*w
    return Image.fromarray(np.dstack([o.clip(0,255),A[...,3]]).astype("uint8"))
V=[("지금: 감고 웃는 눈",B)]+[(k,paint(k)) for k in("동그란 눈","반쯤 뜬 눈")]
s=.62;w,h=int(W*s),int(H*s);o=Image.new("RGB",(w*3+80,h+410),"#fdf8ef");d=ImageDraw.Draw(o);F=ImageFont.truetype("C:/Windows/Fonts/malgunbd.ttf",26)
for i,(n,im) in enumerate(V):
    x=20+i*(w+20);d.text((x+w/2,34),n,font=F,fill="#3b2f28",anchor="mm");q=im.resize((w,h),Image.LANCZOS);o.paste(q,(x,60),q)
    f=im.crop((300,360,740,620)).resize((w,int(w*260/440)),Image.LANCZOS);o.paste(f,(x,h+72),f)
o.save("산신-눈뜨기실험_261231_V0.1.png")
