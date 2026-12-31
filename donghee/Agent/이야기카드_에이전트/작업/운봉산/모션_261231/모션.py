"""운봉산 세 장의 움직임을 그린다. 720x800, 초당 24장.
   python 모션.py 2 t=0.5,3,6      그 순간만 시험으로 그려 결과/시험/ 에 둔다
   python 모션.py 2                한 장 전체를 그려 결과/ 에 영상(앞부분), 반복(3초), 이어보기를 만든다
좌표는 1199x1312 그림 기준. 산신은 그림을 통째로 흔들지 않고 팔 두 개와 몸을 따로 움직인다."""
import sys, math, subprocess, tempfile
from pathlib import Path
from functools import lru_cache
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from scipy import ndimage as nd
H=Path(__file__).resolve().parent; O=H/"조각"; R=H/"결과"; FPS=24; W,HH=1199,1312; TAU=2*math.pi
def ss(a,b,x): x=min(1,max(0,(x-a)/(b-a))); return x*x*x*(x*(6*x-15)+10)
mix=lambda a,b,k:a+(b-a)*k
@lru_cache(None)
def pic(n): return Image.open(O/f"{n}.png").convert("RGBA")
@lru_cache(None)
def base(n): return Image.open(H.parent/f"{n}.png").convert("RGB")
def tone(im,m):
    a=np.asarray(im,float).copy(); a[...,:3]*=np.array(m); return Image.fromarray(a.clip(0,255).astype("uint8"),im.mode)
def place(cv,sp,pivot,at,rot=0,sx=1,sy=None,alpha=1,shadow=None):
    """조각의 pivot 점을 화면의 at에 놓고 돌리고 늘린다. rot는 시계 방향 도"""
    sy=sx if sy is None else sy; a=math.radians(rot); c,s=math.cos(a),math.sin(a); w,h=sp.size
    P=[((x-pivot[0])*sx,(y-pivot[1])*sy) for x,y in((0,0),(w,0),(0,h),(w,h))]; Q=[(at[0]+c*x-s*y,at[1]+s*x+c*y) for x,y in P]
    x0,y0=math.floor(min(q[0] for q in Q))-1,math.floor(min(q[1] for q in Q))-1; x1,y1=math.ceil(max(q[0] for q in Q))+1,math.ceil(max(q[1] for q in Q))+1
    x0,y0,x1,y1=max(x0,0),max(y0,0),min(x1,cv.width),min(y1,cv.height)
    if x1<=x0 or y1<=y0 or alpha<=0: return
    dx,dy=x0-at[0],y0-at[1]
    t=sp.transform((x1-x0,y1-y0),Image.AFFINE,(c/sx,s/sx,(c*dx+s*dy)/sx+pivot[0],-s/sy,c/sy,(-s*dx+c*dy)/sy+pivot[1]),Image.BICUBIC)
    if shadow:
        ox,oy,bl,k=shadow; A=t.getchannel("A"); pad=Image.new("L",(t.width+4*bl,t.height+4*bl)); pad.paste(A,(2*bl,2*bl)); pad=pad.filter(ImageFilter.GaussianBlur(bl)).point(lambda v:v*k*alpha)
        cv.paste(Image.new("RGB",pad.size,(104,72,40)),(x0-2*bl+ox,y0-2*bl+oy),pad)
    m=t.getchannel("A"); cv.paste(t.convert("RGB"),(x0,y0),m if alpha>=1 else m.point(lambda v:v*alpha))
def cam(cv,cx,cy,w):
    h=w/.9; cx=min(max(cx,w/2),cv.width-w/2); cy=min(max(cy,h/2),cv.height-h/2)
    return cv.resize((720,800),Image.LANCZOS,box=(cx-w/2,cy-h/2,cx+w/2,cy+h/2))
@lru_cache(None)
def orb():
    y,x=np.mgrid[:200,:200]-99.5; r=np.hypot(x,y); core=np.clip((21-r)/2.5,0,1); halo=np.exp(-(r/30)**2)*.75+np.exp(-(r/60)**2)*.28
    halo*=np.clip((99-r)/25,0,1); f=np.clip(1-r/21,0,1)**.6
    return core,halo,f
def light(a,x,y,s,k=1,sq=1):
    """a: float 배열. 꼬마 빛 하나를 더한다"""
    core,halo,f=orb(); n=int(200*s)
    if n<6 or k<=0: return
    ix,iy=int(math.floor(x-n/2)),int(math.floor(y-n*sq/2)); m=max(3,int(n*sq)); X=(np.arange(n)+.5+ix-x+n/2)/s-.5; Y=(np.arange(m)+.5+iy-y+n*sq/2)/s/sq-.5
    G=np.meshgrid(Y,X,indexing="ij"); c,h,g=(nd.map_coordinates(q,G,order=1) for q in(core,halo,f))
    x0,y0,x1,y1=max(ix,0),max(iy,0),min(ix+n,a.shape[1]),min(iy+m,a.shape[0])
    if x1<=x0 or y1<=y0: return
    sl=np.s_[y0-iy:y1-iy,x0-ix:x1-ix]; c,h,g=(q[sl][...,None]*k for q in(c,h,g)); d=a[y0:y1,x0:x1]
    d+= (255-d)*np.array([1,.80,.30])*h*.85; col=np.array([255,200,70])+np.array([0,46,130])*g; d[:]=d*(1-c)+col*c
def warp(a,box,f):
    x0,y0,x1,y1=box; x0,y0,x1,y1=max(x0,0),max(y0,0),min(x1,a.shape[1]),min(y1,a.shape[0]); Y,X=np.mgrid[y0:y1,x0:x1].astype(float); dx,dy=f(X,Y); q=a[y0:y1,x0:x1].copy()
    C=[(Y-dy-y0),(X-dx-x0)]
    for k in range(3): a[y0:y1,x0:x1,k]=nd.map_coordinates(q[...,k],C,order=1,mode="nearest")
# ---------- 구름 덩이. 산신 몸의 덩이를 떼어 같은 점토로 만든다 ----------
@lru_cache(None)
def puffs():
    out=[]
    for n,cx,cy,rx,ry in(("몸",158,615,102,72),("몸",696,722,98,84),("뒷모습",200,376,102,80),("뒷모습",328,418,72,64),("몸",354,742,62,58)):
        s=pic(n).crop((cx-rx-6,cy-ry-6,cx+rx+6,cy+ry+6)); b=np.asarray(s,float).copy(); h,w=b.shape[:2]; y,x=np.mgrid[:h,:w]; d=np.hypot((x-w/2)/rx,(y-h/2)/ry)
        lum=1.05-.14*np.clip((y-h*.45)/(h*.55),0,1)*np.clip(d,0,1)**2-.10*np.clip((d-.72)/.28,0,1)**1.5; b[...,:3]*=lum[...,None]; b[...,:3]=np.minimum(b[...,:3]*np.array([1.0,1.02,1.10]),253)
        b[...,3]=255*nd.gaussian_filter(np.clip((1-d)*min(rx,ry)/1.6,0,1),.6)*(1-.9*np.clip((y/h-.60)/.38,0,1)**1.2); out.append((Image.fromarray(b.astype("uint8"),"RGBA"),(w/2,h/2)))
    return out
# ---------- 산신 앞모습 ----------
def sansin(cv,x,y,s,op,t,br=0):
    """op 0: 두 손으로 입을 가림, 1: 두 팔을 활짝 폄. 발 가운데(472,880)가 (x,y)에 놓인다"""
    body=pic("몸"); sx,sy=s*(1-.006*br),s*(1+.010*br); lean=1.2*math.sin(math.pi*op)
    place(cv,body,(472,872),(x,y),0,sx,sy)
    # 팔: 어깨(손 아래쪽 바깥 끝)를 축으로 바깥을 향해 돈다. 어깨는 가슴 앞에서 몸 옆으로 미끄러진다
    for n,piv,sh0,sh1,turn in(("왼팔",(46,176),(406,686),(196,660),-104),("오른팔",(152,154),(672,654),(716,640),92)):
        k=op; e=math.sin(math.pi*k); p=(mix(sh0[0],sh1[0],k),mix(sh0[1],sh1[1],k)-14*e); g=mix(1,1.32,k)
        q=(x+(p[0]-472)*sx,y+(p[1]-872)*sy); place(cv,pic(n),piv,q,turn*k+1.6*math.sin(TAU*t/3)*ss(.95,1,k),s*g*mix(1,.9,k),s*g,shadow=(int(3*s+3*k),int(6*s+4),max(3,int(10*s)),.30))
# ---------- 2장 ----------
DANCE=[(620,762,240,0),(830,922,330,.9),(1092,842,268,2.0),(738,618,170,3.0),(883,578,135,4.1),(993,654,170,5.0),(1137,611,155,1.4)]
def dance(a,t,amp=1):
    for fx,fy,h,ph in DANCE:
        s=math.sin(TAU*t/3*2+ph); s2=math.sin(TAU*t/3*2+ph-.9); up=abs(math.sin(TAU*t/3*2+ph)); L=math.sin(TAU*t/3*2+ph+.7)
        def f(X,Y):
            v=(fy-Y)/h; u=(X-fx)/h; side=np.clip(1.28-np.abs(u)/.62,0,1); side=side*side*(3-2*side); top=np.clip((1.3-v)/.25,0,1); bot=np.clip((v+.14)/.16,0,1); m=side*top*bot; V=np.clip(v,0,1.05)
            dx=h*amp*(.085*s*V**1.25-.05*s2*np.exp(-((v-.16)/.17)**2)); arm=np.exp(-((v-.68)/.2)**2)*np.clip((np.abs(u)-.12)/.33,0,1)**1.2
            dy=h*amp*(-.115*L*np.sign(u)*arm-.028*up*V); return dx*m,dy*m
        warp(a,(int(fx-.85*h),int(fy-1.35*h),int(fx+.85*h),int(fy+.2*h)),f)
def village(t):
    a=np.asarray(base("운봉산-2장-배경-날개없음_261230_V0.1"),float).copy(); dance(a,t); return a
@lru_cache(None)
def bank():
    """마을을 덮을 구름 덩이의 자리. (x, y, 크기, 종류, 뒤집기, 먼 정도, 나오는 때)"""
    r=np.random.default_rng(12); L=[]
    for row,(y,sz,n,far) in enumerate([(372,.62,15,1),(432,.78,13,.8),(505,.95,11,.6),(590,1.15,10,.42),(690,1.4,8,.25),(800,1.62,7,.12),(925,1.8,6,0),(1050,1.9,6,0)]):
        for i in range(n):
            x=-40+(W+80)*(i+.5)/n+r.uniform(-22,22)+(row%2)*40; yy=y+r.uniform(-16,16)+(26*math.sin(x/140+row) if row<3 else 0); d=math.hypot((x-400)/800,(yy-760)/620)
            L.append((x,yy,sz*r.choice([.78,1.0,1.28])*r.uniform(.94,1.08),int(r.choice(5,p=[.24,.22,.24,.2,.1])),r.random()<.5,far,d,r.uniform(0,TAU)))
    return L
@lru_cache(None)
def tinted(k,flip,far):
    im,_=puffs()[k]; im=im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im; a=np.asarray(im,float).copy(); a[...,:3]=a[...,:3]*(1-.34*far)+np.array([246,226,208])*.34*far; return Image.fromarray(a.astype("uint8"),"RGBA")
def clouds(cv,t,t0,rows=None,span=2.3):
    # 덩이 사이 틈으로 땅이 비치지 않게 옅은 구름을 먼저 깐다
    q=Image.new("L",(W//4,HH//4)); dr=ImageDraw.Draw(q)
    for x,y,s,k,fl,far,d,ph in bank():
        g=ss(t0+span*.62*d+.5,t0+span*.62*d+1.7,t); r=82*s*g/4
        if r>1: dr.ellipse((x/4-r,y/4-r*.5,x/4+r,y/4+r*.95),fill=255)
    cv.paste(Image.new("RGB",cv.size,(236,217,194)),(0,0),q.filter(ImageFilter.GaussianBlur(5)).resize(cv.size,Image.BICUBIC))
    for x,y,s,k,fl,far,d,ph in bank():
        if rows and not rows(y): continue
        g=ss(t0+span*.62*d,t0+span*.62*d+1.5,t)
        if g<=0: continue
        sp=tinted(k,fl,far); ox,oy=400,800; b=ss(t0+span,t0+span+1.2,t); q=mix(ox,x,.55+.45*g)+5*s*math.sin(TAU*t/3+ph)*b; yy=mix(oy,y,.7+.3*g)+3.5*s*math.sin(TAU*t/3+ph+1.3)*b
        place(cv,sp,(sp.width/2,sp.height/2),(q,yy),0,s*1.12*mix(.25,1,g),None,min(1,g*2.2),shadow=(0,int(-2*s),int(6+7*s),.17*(1-.5*far)))
A2=3.6; T2=(4.9,3.0)
def ch2(t):
    if t<A2: # 첫 컷: 마을에서 춤추는 선녀들
        cv=Image.fromarray(village(t).clip(0,255).astype("uint8")); e=ss(-.6,A2+.6,t); return cam(cv,mix(760,800,e),mix(610,625,e),mix(1010,900,e))
    t-=A2; cv=Image.fromarray(village(t+A2).clip(0,255).astype("uint8")) if t<3.9 else base("운봉산-2장-배경-날개없음_261230_V0.1").copy()
    op=ss(.75,2.35,t); clouds(cv,t,1.35)
    # 산신이 선 앞 언덕은 구름보다 앞에 있다
    hill=front2(); cv.paste(hill,(0,0),hill)
    sh=Image.new("L",(W,HH)); ImageDraw.Draw(sh).ellipse((170,1062,640,1132),fill=120); sh=sh.filter(ImageFilter.GaussianBlur(16)); cv.paste(Image.new("RGB",(W,HH),(52,56,20)),(0,0),sh)
    br=math.sin(TAU*t/3)*ss(2.4,3.4,t); sansin(cv,408,1106,.74,op,t,br); e=ss(0,4.6,t); return cam(cv,mix(560,600,e),mix(700,656,e),mix(1080,1175,e))
@lru_cache(None)
def front2():
    src=base("운봉산-2장-배경-날개없음_261230_V0.1").convert("RGBA"); q=Image.new("L",(W,HH)); ImageDraw.Draw(q).polygon([(-5,905),(45,905),(95,945),(130,985),(200,1005),(215,1050),(240,1078),(310,1090),(400,1085),(470,1105),(520,1142),(600,1132),(660,1100),(720,1078),(790,1080),(830,1110),(870,1050),(950,1060),(1020,1010),(1065,955),(1140,935),(1165,890),(1204,888),(1204,1317),(-5,1317)],fill=255)
    # 풀 테두리는 색으로 정확히 찾는다
    a=np.asarray(src.convert("RGB"),float); sand=(a[...,0]>a[...,1]+22)&(a[...,2]>70)&(a[...,0]>165)&(np.abs(a[...,1]-a[...,2])>20); lab,_=nd.label(sand); big=lab==lab[1000,520]; m=(np.asarray(q)>0)&~big; m=nd.binary_opening(m,iterations=2); m[1180:]=True
    src.putalpha(Image.fromarray((nd.gaussian_filter(m.astype(float),1)*255).astype("uint8"))); return src
# ---------- 1장 ----------
T1=(7.4,3.0); K=1270/699
def ch1(t):
    big=pic("큰구름"); a=np.asarray(Image.open(O/"배경1.png").convert("RGB"),float); ph=TAU*t/3
    pond=pond_mask(); Y,X=GRID1
    y0,y1=860,1262; sub=a[y0:y1].copy(); m=pond[y0:y1]; yy,xx=Y[y0:y1],X[y0:y1]
    refl=a # 빛의 물그림자를 먼저 얹고 물결로 함께 흔든다
    c=ss(-1.2,3.0,t); cy=mix(-262,0,c)+4*math.sin(ph)*ss(3.6,4.6,t)
    P=[]
    for i in range(7):
        s=1.75+.45*i; u=ss(s,s+2.3,t); end=1-i/6.6; q=mix(0,end,u); bob=ss(6.4,7.3,t)
        x=495+(335-495)*q-14*math.sin(math.pi*q); y=104+(274-104)*q+0*q; x=x*K+5*math.sin(ph+i*.9)*bob; y=y*K+7*math.sin(ph+i*.9+1.2)*bob; k=ss(s-.1,s+.5,t); P.append((x,y,k,i))
    w=np.zeros_like(a[y0:y1])
    for x,y,k,i in P:
        rx=(360+(x/K-335)*.70)*K; ry=(531+(274-y/K)*.66)*K; light(sub_view:=sub,rx,ry-y0,.62+.1*(ry-960)/250,k*.72,1.15)
    dx=(3.2*np.sin(yy/7.5+ph*2)+2.2*np.sin(yy/17-ph))*(.4+(yy-y0)/420)*m; dy=1.3*np.sin(yy/11+xx/90+ph)*m
    for k in range(3): a[y0:y1,:,k]=a[y0:y1,:,k]*(1-m)+m*nd.map_coordinates(sub[...,k],[np.arange(y1-y0)[:,None]+dy,xx+dx],order=1,mode="nearest")
    cv=Image.fromarray(a.clip(0,255).astype("uint8")); place(cv,big,(0,0),(-10+6*math.sin(ph)*ss(3.6,4.6,t),cy-4),0,1270/big.width*1.02)
    # 구름에서 막 나오는 빛은 구름 가장자리를 물들인다
    b=np.asarray(cv,float).copy()
    for x,y,k,i in P: light(b,x,y,.80-.03*i+.0*k,k)
    cv=Image.fromarray(b.clip(0,255).astype("uint8")); e=ss(-.5,6.8,t); return cam(cv,mix(700,640,e),mix(720,656,e),mix(1040,1180,e))
GRID1=np.mgrid[:1312,:1270].astype(float)
@lru_cache(None)
def pond_mask():
    q=Image.new("L",(1270,1312)); p=[(88,540),(130,522),(175,506),(230,497),(340,489),(450,492),(520,505),(585,528),(597,548),(592,568),(612,580),(655,590),(660,604),(606,610),(602,625),(575,640),(550,655),(520,672),(400,686),(352,680),(345,665),(250,652),(236,618),(200,597),(130,592)]
    ImageDraw.Draw(q).polygon([(x*K,y*K) for x,y in p],fill=255); m=np.asarray(q)>0; a=np.asarray(Image.open(O/"배경1.png").convert("RGB"),float); pad=nd.binary_dilation((a[...,1]>a[...,2]+45)&(a[...,1]>120)&m,iterations=3)
    return nd.gaussian_filter((nd.binary_erosion(m,iterations=5)&~pad).astype(float),5)
# ---------- 3장 ----------
T3=(7.4,3.0)
@lru_cache(None)
def dusk(n):
    """산신에게 노을빛을 입힌다. 해가 있는 오른쪽 테두리는 따뜻하게, 왼쪽은 보랏빛 그늘"""
    s=pic(n); a=np.asarray(s,float).copy(); h,w=a.shape[:2]; y,x=np.mgrid[:h,:w]; A=a[...,3]/255; g=np.clip(x/w,0,1)[...,None]
    a[...,:3]*=np.array([.80,.66,.70])*(1-g)+np.array([1.0,.82,.66])*g
    r=nd.gaussian_filter(A,9); gx=np.clip(-nd.sobel(r,1)*2.6-.15*nd.sobel(r,0),0,1)[...,None]; a[...,:3]+=(np.array([255,186,104])-a[...,:3])*gx*.62
    return Image.fromarray(a.clip(0,255).astype("uint8"),"RGBA")
@lru_cache(None)
def hillmask():
    a=np.asarray(pic("배경3").convert("RGB"),float); Y,X=np.mgrid[:HH,:W]; mist=np.clip((a[...,2]-a[...,1]-4)/30,0,1)*np.clip((a.sum(-1)-300)/90,0,1)*np.clip((Y-800)/30,0,1)*np.clip((1170-Y)/20,0,1)*np.clip((X-585)/30,0,1); return nd.gaussian_filter(mist,3)
def ch3(t):
    ph=TAU*t/3; a=np.asarray(pic("배경3").convert("RGB"),float).copy(); m=hillmask()[790:1180,570:]; q=a[790:1180,570:].copy(); Y,X=np.mgrid[:390,:W-570].astype(float)
    dx=(7*np.sin(ph+Y/45)+3*np.sin(ph*1+X/70))*m; dy=3*np.sin(ph+X/60)*m
    for k in range(3): a[790:1180,570:,k]=nd.map_coordinates(q[...,k],[Y+dy,X+dx],order=1,mode="nearest")
    for i in range(7): # 일곱 빛이 하늘로 멀어진다
        u=min(1,max(0,(t+1.5-.5*i)/5.2)); u=mix(u,u*u*(3-2*u),.6)
        x=mix(590,1070,u)+40*math.sin(math.pi*u)+4*math.sin(ph+i); y=mix(655,60,u**1.05); k=ss(0,.14,u)*(1-ss(.88,1,u)); light(a,x,y,mix(1.0,.2,u**.8),k)
    gy,gx=np.ogrid[:HH,:W]; glow=np.exp(-(((gx-815)/330.)**2+((gy-745)/250.)**2))[...,None]*(gy[...,None]<800); a+=glow*np.array([14,11,3])*math.sin(ph)*ss(6.6,7.3,t)
    lum=1-.06*ss(3,7,t); a[...,:3]*=np.array([lum,lum*.985,1-.02*ss(3,7,t)])
    cv=Image.fromarray(a.clip(0,255).astype("uint8")); up=ss(.3,1.9,t)*(1-.45*ss(5.9,7.1,t)); br=math.sin(ph)*ss(6.6,7.3,t); s=1.13; at=(338,966)
    sh=Image.new("L",(W,HH)); ImageDraw.Draw(sh).ellipse((120,930,560,990),fill=150); sh=sh.filter(ImageFilter.GaussianBlur(12)); cv.paste(Image.new("RGB",(W,HH),(58,34,40)),(0,0),sh)
    rot=3.2*up; sx,sy=s*(1-.008*up-.007*br),s*(1+.022*up+.015*br); piv=(231,494); r=math.radians(rot)
    # 오른팔을 들어 천천히 두 번 흔들고 내린다. 몸 뒤에서 나온다
    hi=ss(1.0,2.2,t)*(1-ss(5.2,6.4,t)); wv=math.sin(TAU*(t-2.0)/1.3)*ss(1.9,2.4,t)*(1-ss(4.7,5.2,t)); p=((418-piv[0])*sx,(352-piv[1])*sy); q=(at[0]+p[0]*math.cos(r)-p[1]*math.sin(r),at[1]+p[0]*math.sin(r)+p[1]*math.cos(r))
    if hi>.01: place(cv,dusk("왼팔"),(46,176),(q[0]-120*(1-ss(0,.7,hi)),q[1]-10*(1-hi)),mix(52,8,hi)+13*wv,.98*mix(.8,1,hi))
    place(cv,dusk("뒷모습"),piv,at,rot,sx,sy)
    e=ss(-.4,7.2,t); return cam(cv,mix(560,600,e),mix(700,656,e),mix(1020,1179,e))
CH={1:(ch1,T1),2:(ch2,(A2+T2[0],3.0)),3:(ch3,T3)}
def frame(j):
    n,t=j; f=CH[n][0]
    if n==2 and abs(t-A2)<.5: # 두 컷을 0.5초 겹쳐 넘긴다
        global_a=ch2(min(t,A2-1e-3)) if t<A2 else ch2_a(t); 
        k=ss(A2-.0,A2+.5,t); return np.asarray(global_a if t<A2 else Image.blend(global_a,f(t),k))
    return np.asarray(f(t))
def ch2_a(t):
    cv=Image.fromarray(village(t).clip(0,255).astype("uint8")); e=ss(-.6,A2+.6,t); return cam(cv,mix(760,800,e),mix(610,625,e),mix(1010,900,e))
def write(F,out):
    import imageio_ffmpeg
    p=subprocess.Popen([imageio_ffmpeg.get_ffmpeg_exe(),"-f","rawvideo","-pix_fmt","rgb24","-s","720x800","-r","24","-i","-","-vf","scale=out_range=tv:out_color_matrix=bt709,format=yuv420p","-color_range","tv","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-c:v","libx264","-preset","medium","-crf","19","-movflags","+faststart","-an","-y","-loglevel","error",str(out)],stdin=subprocess.PIPE)
    for f in F:p.stdin.write(f.tobytes())
    p.stdin.close(); p.wait()
if __name__=="__main__":
    n=int(sys.argv[1]); arg=sys.argv[2] if len(sys.argv)>2 else ""; (R/"시험").mkdir(parents=True,exist_ok=True)
    if arg.startswith("t="):
        T=[float(x) for x in arg[2:].split(",")]
        with Pool(min(6,len(T))) as p: F=p.map(frame,[(n,t) for t in T])
        S=Image.new("RGB",(364*min(4,len(F)),404*-(-len(F)//4)),"white")
        for i,f in enumerate(F): S.paste(Image.fromarray(f).resize((360,400),Image.LANCZOS),(i%4*364,i//4*404))
        S.save(R/"시험"/f"{n}장.jpg",quality=92); Image.fromarray(F[-1]).save(R/"시험"/f"{n}장-끝.png")
    else:
        a,b=CH[n][1]; N,L=round(a*FPS),round(b*FPS)
        with Pool(8) as p: F=p.map(frame,[(n,i/FPS) for i in range(N+L)],chunksize=6)
        write(F[:N],R/f"s{n}-영상.mp4"); write(F[N:],R/f"s{n}-반복.mp4"); write(F+F[N:],R/f"운봉산-{n}장-모션_261231_V0.1.mp4")
        Image.fromarray(F[0]).save(R/f"s{n}-처음.webp",quality=86); Image.fromarray(F[N+40]).save(R/f"s{n}-끝.webp",quality=86)
        d=lambda x,y:round(float(np.abs(x.astype(int)-y).mean()),2); print(n,"장",N,"+",L,"이음매",d(F[-1],F[N]),"옆 장",d(F[N+10],F[N+11]),"앞뒤 이음",d(F[N-1],F[N]))
