import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
S=2; X0,Y0,WW,HT=-250,-92,830,1000; w,h=WW*S,HT*S
xs=(np.arange(w)/S+X0).astype('f4'); ys=(np.arange(h)/S+Y0).astype('f4')
which=sys.argv[1]; rng=np.random.default_rng(int(which)*7+1)
def blur(a,r):
    im=Image.fromarray(np.asarray(a,'f4'),'F') if False else None
    # separable box x3
    a=np.asarray(a,'f4')
    r=max(1,int(r*S))
    for ax in (0,1):
        for _ in range(2):
            p=np.pad(a,[(r+1,r) if i==ax else (0,0) for i in (0,1)],mode='edge'); c=np.cumsum(p,axis=ax,dtype='f8')
            a=((np.take(c,range(2*r+1,c.shape[ax]),ax)-np.take(c,range(0,c.shape[ax]-2*r-1),ax))/(2*r+1)).astype('f4')
    return a
def noise(r):
    n=rng.standard_normal((h,w)).astype('f4'); n=blur(n,r) if r else n; return n/n.std()
fuzz=noise(.5)*.6+noise(1.5)*.4; soft=noise(14); big=noise(40)
C=lambda s: np.array([int(s[i:i+2],16) for i in (1,3,5)],'f4')
def ramp(t,stops):
    p=[q[0] for q in stops]; c=np.array([C(q[1]) for q in stops]); return np.stack([np.interp(t,p,c[:,k]) for k in range(3)],-1).astype('f4')
img=np.zeros((h,w,3),'f4')
def box(x0,y0,x1,y1):
    a=lambda v,o,m:int(np.clip((v-o)*S,0,m)); return slice(a(y0,Y0,h),a(y1,Y0,h)),slice(a(x0,X0,w),a(x1,X0,w))
def over(sl,col,a): img[sl]=img[sl]*(1-a[...,None])+col*a[...,None]
def sky(stops,cloudy=.03):
    img[:]=ramp(ys,stops)[:,None,:]; img[:]=img*(1+big[...,None]*cloudy*.5+fuzz[...,None]*.012)
def glow(x,y,r,col,a):
    d=np.hypot(xs[None]-x,ys[:,None]-y)/r; k=np.clip(1-d,0,1)**2*a; img[:]=255-(255-img)*(1-C(col)/255*k[...,None])
def disc(x,y,r,col,edge=.8):
    d=np.hypot(xs[None]-x,ys[:,None]-y); a=np.clip((r-d)/edge+.5,0,1); lit=1-.02*np.clip((d/r),0,1)**2; over((slice(None),slice(None)),C(col)*lit[...,None],a)
def shadow(mask,sl,r,amt,col):  # 앞 물체가 뒤에 드리우는 부드러운 그늘
    pass
def hill(cx,ty,wd,ht,cs,p=2.0,skew=0,fur=1.1,tex=.05,ao=.34,aoc='#10243a'):
    # cs = 그늘, 바탕, 빛. 둥근 언덕을 왼쪽 위에서 비춘다
    u=(xs-cx)/wd; u=u-skew*np.exp(-u*u*2)*.3; top=ty+ht*(1-np.exp(-np.abs(u)**p*1.6))+ht*1.3*np.maximum(np.abs(u)-.75,0)**1.5
    d=ys[:,None]-top[None]-fuzz*fur; a=np.clip(d*S*.45+.5,0,1)
    if ao: k=np.clip(1+(ys[:,None]-top[None])/34,0,1)*(d<0); k=k**2*ao; img[:]=img*(1-k[...,None])+img*C(aoc)/255*k[...,None]
    v=np.clip(d/ht,0,1.6); rim=np.exp(-v*3.2); l=.52-.42*np.tanh(u*1.5)[None]*(1-.35*rim)+.34*rim-.30*np.clip(v-.25,0,1)+soft*.02
    l=np.clip(l+fuzz*tex,0,1); col=ramp(l,[(0,cs[0]),(.5,cs[1]),(1,cs[2])]); over((slice(None),slice(None)),col,a)
def ball(x,y,rx,ry,cs,fur=.7,tex=.05,flat=0,alpha=1):
    sl=box(x-rx-4,y-ry-4,x+rx+4,y+ry+4); X=(xs[sl[1]]-x)[None]/rx; Y=(ys[sl[0]]-y)[:,None]/ry
    if X.size==0 or Y.size==0: return
    f=fuzz[sl]; r=np.sqrt(X*X+Y*Y)+f*fur/max(rx,ry); a=np.clip((1-r)*min(rx,ry)*S*.5+.5,0,1)*alpha; z=np.sqrt(np.clip(1-r*r,0,1)); l=np.clip(.30-.36*X-.46*Y+.34*z+f*tex,0,1); over(sl,ramp(l,[(0,cs[0]),(.5,cs[1]),(1,cs[2])]),a)
def cone(x,y,s,cs): # 펠트 삼각나무. y는 밑동
    drop(x+4*s,y,24*s,6*s)
    for k,(yy,rw,hh) in enumerate([(0,23,30),(-20,18,28),(-38,12.5,30)]):
        b=y+yy*s; W_,H_=rw*s,hh*s; sl=box(x-W_-3,b-H_-4,x+W_+3,b+8*s); X=(xs[sl[1]]-x)[None]; Y=(ys[sl[0]]-b)[:,None]; f=fuzz[sl]
        t=np.clip(-Y/H_,0,1); half=W_*(1-t)**.72+.5; bot=5*s*np.sqrt(np.clip(1-(X/W_)**2,0,1)); a=np.clip((half-np.abs(X)+f*.6)*S*.6+.5,0,1)*np.clip((bot-Y+f*.6)*S*.6+.5,0,1)*(Y>-H_-1)
        l=np.clip(.62-.40*X/half-.25*np.clip(1-t*2.2,0,1)+.18*t+f*.05,0,1); over(sl,ramp(l,[(0,cs[0]),(.5,cs[1]),(1,cs[2])]),a)
def drop(x,y,rx,ry,a=.32,col='#0b1c30'):
    sl=box(x-rx*1.6,y-ry*1.6,x+rx*1.6,y+ry*1.6); r=np.hypot((xs[sl[1]]-x)[None]/rx,(ys[sl[0]]-y)[:,None]/ry); k=np.clip(1.5-r,0,1)*a; over(sl,C(col),k)
def cloud(x,y,s,cs,seed=0,alpha=1):
    r=np.random.default_rng(seed+50); B=[(-58,6,26),(58,8,25),(-32,-8,32),(34,-6,33),(0,-20,40),(-80,16,16),(82,17,15),(-14,10,30),(20,12,30)]
    for a,b,q in B: ball(x+(a+r.uniform(-6,6))*s,y+(b+r.uniform(-4,4))*s,q*s,q*s*.86,cs,fur=.45,tex=.03,alpha=alpha)
def puffs(y,n,rad,cs,seed,amp=16): # 구름바다 한 줄
    r=np.random.default_rng(seed)
    for i in np.argsort(r.random(n)):
        x=X0-20+(WW+40)*(i+r.uniform(-.3,.3))/(n-1); q=rad*r.uniform(.75,1.25); ball(x,y+r.uniform(-amp,amp)+q*.4,q*1.15,q,cs,fur=.6,tex=.03)
def sea(y0,y1,stops,wave=.05):
    sl=box(X0,y0,X0+WW,y1); Y=ys[sl[0]]; t=(Y-y0)/(y1-y0); c=ramp(t,stops)[:,None,:]*np.ones((1,w,1),'f4'); per=3+t*13; ph=np.cumsum(1/(per*S))*2*np.pi; ww=np.sin(ph[:,None]+np.sin(xs[None]*.035+ph[:,None]*.35)*1.3+soft[sl]*.5); c*=1+(ww*wave*(.4+t[:,None])+fuzz[sl]*.02)[...,None]; img[sl]=c
def glitter(x,y0,y1,w0,w1,col,n,a=.8):
    L=Image.new('L',(w,h),0); d=ImageDraw.Draw(L); r=np.random.default_rng(3)
    for i in range(n):
        t=(i+r.random())/n; y=y0+(y1-y0)*t**1.3; W_=(w0+(w1-w0)*t)*r.uniform(.25,1); X=x+r.normal()*(w0+(w1-w0)*t)*.5; H_=.8+t*1.8; d.rounded_rectangle([(X-W_/2-X0)*S,(y-H_/2-Y0)*S,(X+W_/2-X0)*S,(y+H_/2-Y0)*S],radius=H_*S/2,fill=int(255*a*r.uniform(.4,1)))
    over((slice(None),slice(None)),C(col),np.asarray(L.filter(ImageFilter.GaussianBlur(.6)),'f4')/255)
def paint(f,bl=.5): # 벡터 그림 한 겹 (화면 좌표)
    L=Image.new('RGBA',(w,h),(0,0,0,0)); d=ImageDraw.Draw(L); T=lambda *p:[((a-X0)*S,(b-Y0)*S) for a,b in p]; f(d,T); q=np.asarray(L.filter(ImageFilter.GaussianBlur(bl)),'f4'); al=q[...,3]/255; m=al>0; img[m]=img[m]*(1-al[m][:,None])+q[m][:,:3]*(1+fuzz[m][:,None]*.02)
def stars(n,y1):
    r=np.random.default_rng(9)
    for i in range(n): x,y,q=r.uniform(X0,X0+WW),r.uniform(Y0,y1),r.uniform(.6,1.7); ball(x,y,q,q,('#cfd8ff','#fff6da','#ffffff'),fur=0)
    for i in range(9): glow(r.uniform(X0,X0+WW),r.uniform(Y0,y1*.7),9,'#fff2c8',.55)
def path(pts,w0,w1,cs): # 구불구불한 흙길
    P=np.array(pts,'f4'); t=np.linspace(0,1,260); n=len(P)-1; B=np.zeros((260,2)); 
    from math import comb
    for i in range(n+1): B+=comb(n,i)*(t**i*(1-t)**(n-i))[:,None]*P[i]
    def f(d,T):
        for col,k in ((cs[0],1.16),(cs[1],1),(cs[2],.62)):
            for (x,y),q in zip(B,t): r=(w0+(w1-w0)*q)*k; a,b=T((x-r+(1-k)*3,y-r*.42),(x+r+(1-k)*3,y+r*.42)); d.ellipse([*a,*b],fill=col)
    paint(f,2)
def petals(n,cols,y0,y1,q0=1.5,q1=3.4):
    r=np.random.default_rng(4)
    for i in range(n): x,y,q=r.uniform(X0,X0+WW),r.uniform(y0,y1),r.uniform(q0,q1); ball(x,y,q*1.3,q*.8,cols[i%len(cols)],fur=.2)
def blossom(x,y,s,cs,tr=('#5b3a34','#8a5a4c')):
    drop(x+5*s,y,40*s,7*s)
    paint(lambda d,T:[d.line(T((x,y),(x+2*s,y-26*s),(x-3*s,y-50*s)),fill=tr[0],width=int(11*s*S),joint='curve'),d.line(T((x-2*s,y),(x,y-26*s),(x-5*s,y-50*s)),fill=tr[1],width=int(5*s*S),joint='curve'),d.line(T((x,y-28*s),(x+22*s,y-52*s)),fill=tr[0],width=int(6*s*S))],.7)
    for a,b,q in [(-30,-52,22),(32,-54,22),(-16,-72,26),(18,-76,26),(0,-58,28),(-40,-64,14),(42,-68,14),(2,-92,20)]: ball(x+a*s,y+b*s,q*s,q*s*.9,cs,fur=1.5,tex=.10)


def mount(cx,ty,wd,ht,cs,n=7,seed=0,haze=None,ha=0,fur=.8,ao=.22,aoc='#10243a',cap=None):
    # 산: 꼭대기에서 능선이 여러 갈래로 흘러내린다
    r=np.random.default_rng(seed+20); a=(xs-cx)/wd; ph=r.uniform(0,6.28,3)
    wob=(np.sin(xs*.045+ph[0])*5+np.sin(xs*.1+ph[1])*2.4)*np.clip(np.abs(a)*3,0,1); q=np.abs(a)
    top=ty+ht*(np.sqrt(q*q+.012)-.11)*(1.12-.18*np.clip(q,0,1.5))+wob
    d=ys[:,None]-top[None]-fuzz*fur; al=np.clip(d*S*.45+.5,0,1); front=d<0
    if ao: k=np.clip(1+(ys[:,None]-top[None])/30,0,1)*front; k=k**2*ao; img[:]=img*(1-k[...,None])+img*C(aoc)/255*k[...,None]
    y=ys[:,None]-ty; g=(xs[None]-cx)/(np.maximum(y,0)*wd/ht+wd*.10); fold=np.sin(g*n+soft*.55+big*.7+y*.012+ph[2]); fold=np.sign(fold)*np.abs(fold)**.7
    sub=np.sin(g*n*2.3+soft*.9+y*.03+ph[1]); amp=np.clip(y/(ht*.35),0,1)
    l=.56-.24*np.tanh(g*1.3)+(.17*fold+.06*sub)*amp+.22*np.exp(-np.maximum(d,0)/16)-.10*np.clip(y/ht,0,1.5)+fuzz*.045
    col=ramp(np.clip(l,0,1),[(0,cs[0]),(.5,cs[1]),(1,cs[2])])
    if cap: k=np.clip((ht*.20-y+fold*ht*.05+soft*3)/7,0,1)[...,None]*.9; col=col*(1-k)+ramp(np.clip(l+.1,0,1),[(0,cap[0]),(.6,cap[1]),(1,cap[2])])*k
    if haze: k=(np.clip(y/ht,0,1)**1.3*ha)[...,None]; col=col*(1-k)+C(haze)*k
    over((slice(None),slice(None)),col,al)
def grove(x0,x1,yf,n,s,cs,seed): # 산기슭 둥근 나무숲
    r=np.random.default_rng(seed)
    for x in np.sort(r.uniform(x0,x1,n)): y=yf(x)+r.uniform(-4,4)*s; q=r.uniform(7,12)*s; drop(x+2*s,y+q*.7,q,q*.35,.25); ball(x,y,q,q*.95,cs[int(r.integers(len(cs)))],fur=.6,tex=.08)

if which=='1': # 노을 산
    sky([(-92,'#4d6c9c'),(60,'#8a86ab'),(200,'#e08c84'),(320,'#f6ab84'),(440,'#ffd99c')]); glow(262,392,340,'#ffd27a',.8); disc(262,384,40,'#fffbe8')
    cl=('#d98a8c','#f9c3ae','#fff0de'); cloud(14,120,.7,('#8a7ba4','#c9a2b4','#f3cdbf'),1); cloud(345,196,.6,cl,2); cloud(-90,250,.8,cl,3); cloud(500,290,.8,cl,5); cloud(330,340,.36,cl,4)
    far=('#9a7a9e','#c998a4','#f2c3ae'); mount(150,396,170,120,far,6,1,'#ffd2a0',.75,ao=0); mount(400,372,190,150,far,6,2,'#ffd2a0',.7,ao=0); mount(-150,380,190,140,far,6,3,'#ffd2a0',.7,ao=0)
    mid=('#5d4a7c','#9a6a90','#eba58f'); mount(44,352,200,190,mid,8,4,'#f3a98a',.45,ao=.08); mount(505,380,170,190,mid,8,5,'#f3a98a',.45,ao=.08)
    sea(530,730,[(0,'#f3b592'),(.3,'#a98fa6'),(1,'#3f7f97')]); glitter(262,532,630,30,110,'#fff0c4',60)
    t=('#275f72','#4a9698','#a4d6be'); c=('#a65c58','#ea9c7c','#ffd3a4'); m=('#7d4a66','#c57486','#f3ab9c'); tr=('#235a68','#3f8c90','#8fd0bc'); ot=('#8b4a3c','#e08a5a','#ffcf94')
    mount(372,520,180,170,t,6,6); mount(-60,536,200,170,m,6,7); cone(392,628,.8,tr); cone(16,632,.85,ot); hill(360,628,230,120,c); hill(20,646,230,110,m)
    hill(190,690,340,130,('#b9775c','#f2bd8c','#ffe6bd'),p=2.4); path([(-60,800),(120,700),(260,790),(470,716)],10,20,('#d9a47e','#ffe9c6','#fff5de')); hill(10,808,230,120,m); hill(390,816,230,120,t)
if which=='2': # 푸른 바다 산
    sky([(-92,'#2f86c4'),(120,'#58aee0'),(300,'#93d3ee'),(440,'#e3f4ec')]); glow(60,20,260,'#fff3c0',.45)
    cl=('#9cc3dc','#e6f3fa','#ffffff'); cloud(335,120,.7,cl,1); cloud(18,200,.55,cl,2); cloud(-120,90,.9,cl,3); cloud(500,240,.9,cl,5)
    far=('#6fa3cc','#96c4de','#cfe8ee'); mount(20,372,190,130,far,6,1,'#dff2ee',.6,ao=0); mount(395,362,180,140,far,6,2,'#dff2ee',.6,ao=0); mount(-170,390,160,110,far,6,8,'#dff2ee',.6,ao=0)
    mount(222,322,215,205,('#256a9c','#4fa3c0','#c0ecdc'),9,3,'#bfe6e4',.45,ao=.06); cloud(300,392,.5,cl,6); cloud(96,428,.45,cl,7)
    r=np.random.default_rng(5)
    def city(d,T):
        for i in range(46):
            x=X0+i*18.4+r.uniform(-4,4); W_=r.uniform(9,14); H_=r.uniform(12,26)+(30 if 27<i<33 else 0)*r.uniform(.5,1); c=[('#fbf6ee','#d6dfe6'),('#fbdccb','#e2b9ad'),('#e8f1f5','#bccfdc')][i%3]; a,b=T((x,518-H_),(x+W_,522)); d.rounded_rectangle([*a,*b],radius=4,fill=c[0]); a,b=T((x+W_*.64,518-H_),(x+W_,522)); d.rounded_rectangle([*a,*b],radius=3,fill=c[1])
            for k in range(int(H_/6)-1): a,b=T((x+2,521-H_+k*6+2),(x+W_*.56,521-H_+k*6+3.6)); d.rectangle([*a,*b],fill='#a9c2d2')
    paint(city,.7); sea(518,700,[(0,'#9be3e4'),(.3,'#55bfda'),(1,'#2f97c6')],.06); glitter(200,524,620,40,160,'#ffffff',46,.5)
    # 풀밭 언덕과 굽이진 흙길
    gf=('#3f8f6e','#7cc088','#cdeaa6'); gn=('#4b8f4e','#8fc468','#dcee9c')
    mount(-90,560,170,170,('#1f7f8c','#4fb3a6','#b8ecc8'),6,9); mount(500,556,150,170,('#1f7f8c','#4fb3a6','#b8ecc8'),6,10)
    hill(330,602,300,120,gf,p=2.2); hill(20,622,300,120,gf,p=2.2); hill(200,632,460,190,gn,p=2.6,ao=.2)
    KY=[600,628,646,668,694,724,770,830,910]; KX=[250,268,300,300,246,186,156,170,220]; KW=[3,8,15,27,48,70,92,118,150]
    def smooth(k):
        v=np.interp(ys,KY,k); n=int(16*S); v=np.pad(v,n,mode='edge')
        for _ in range(2): v=np.convolve(v,np.ones(n+1)/(n+1),'same')
        return v[n:-n].astype('f4')
    cx,cw=smooth(KX),smooth(KW); at=lambda y,k: float(np.interp(y,ys,k))
    t=np.clip((ys-628)/280,0,1)[:,None]; X=(xs[None]-cx[:,None]); u=X/cw[:,None]; edge=cw[:,None]-np.abs(X)+(fuzz*1.2+soft*2.4)*(.25+t)
    a=np.clip(edge*S*.4+.5,0,1)*np.clip((ys[:,None]-634)/5,0,1)
    k=np.clip(1-np.abs(edge+4)/(4+12*t),0,1)*.22*(ys[:,None]>634); img[:]=img*(1-k[...,None])+img*C('#3a4a2c')/255*k[...,None]
    rut=np.exp(-((np.abs(u)-.42)/.17)**2); l=.52+.13*rut-.24*np.clip(np.abs(u),0,1)**5-.08*u+soft*.045+big*.03+fuzz*(.05+.05*t)
    over((slice(None),slice(None)),ramp(np.clip(l,0,1),[(0,'#8f5340'),(.35,'#c28465'),(.6,'#dda585'),(1,'#f6d0b2')]),a)
    r=np.random.default_rng(12); items=[]
    for i in range(150): # 길 위 잔돌
        y=644+260*r.random()**.8; v=r.uniform(-.85,.85); q=(.5+2.3*(y-640)/260)*r.uniform(.5,1.3); x=at(y,cx)+v*at(y,cw); drop(x+q*.4,y+q*.5,q*1.2,q*.6,.3,'#5a2f24'); ball(x,y,q*1.25,q*.85,[('#8d5a48','#c4917a','#ecccb8'),('#9a7a6a','#cdb5a6','#f3e6da')][i%2],fur=.2)
    sc=lambda y:.30+1.0*np.clip((y-620)/250,0,1)
    top=lambda x:636+.0006*(x-200)**2
    def off(x,y,m): return abs(x-at(y,cx))>at(y,cw)+m
    for i in range(1500): # 풀
        y=628+290*r.random()**.85; x=r.uniform(X0,X0+WW)
        if y>top(x)+3 and off(x,y,1): items.append((y,'g',x,0))
    for i in range(420): # 길가 풀
        y=642+268*r.random(); sd=r.choice([-1,1]); items.append((y,'g',at(y,cx)+sd*(at(y,cw)+r.uniform(-2,5)*sc(y)),1))
    for i in range(210): # 길가에 모여 핀 꽃
        y=644+262*r.random()**.9; sd=r.choice([-1,1]); x=at(y,cx)+sd*(at(y,cw)+(6+abs(r.normal())*42)*sc(y))
        if y>top(x)+4: items.append((y,'f',x,int(r.integers(5))))
    for i in range(120):
        y=640+266*r.random(); x=r.uniform(X0,X0+WW)
        if y>top(x)+6 and off(x,y,8*sc(y)): items.append((y,'f',x,int(r.integers(5))))
    F=[('#e2668c','#ff9ebb','#ffd6e2'),('#d9dcea','#ffffff','#ffffff'),('#e8a22e','#ffcf55','#ffeca6'),('#e0604a','#ff8f70','#ffc6ae'),('#8f78cc','#bca6ee','#e6dcff')]
    GR=['#4f9348','#5c9f4c','#86bd58','#b5da76']
    items.sort(key=lambda q:q[0])
    def plants(d,T):
        def el(x,y,a,b,c): p,q=T((x-a,y-b),(x+a,y+b)); d.ellipse([*p,*q],fill=c)
        def blade(x,y,dx,H,W_,c): d.polygon(T((x-W_,y),(x+dx*.45-W_*.5,y-H*.6),(x+dx,y-H),(x+dx*.45+W_*.6,y-H*.55),(x+W_,y)),fill=c)
        for y,kind,x,c in items:
            z=sc(y)
            if kind=='g':
                n=5 if c else 3
                for b in range(n): dx=(b-(n-1)/2)*3.4*z+r.uniform(-1.5,1.5)*z; blade(x+dx*.4,y,dx,r.uniform(7,13)*z*(1.15 if c else .8),1.25*z,GR[int(r.integers(4))])
            else:
                H=r.uniform(9,20)*z; q=r.uniform(3.4,5.0)*z; dx=r.uniform(-3,3)*z; fx,fy=x+dx,y-H; d.line(T((x,y),(x+dx*.3,y-H*.5),(fx,fy)),fill='#4c8a45',width=max(1,int(1.5*z*S))); blade(x,y-H*.2,4.5*z,5*z,1.3*z,GR[1]); blade(x,y-H*.1,-4.5*z,5*z,1.3*z,GR[2])
                P=[(fx+np.cos(k*1.2566-1.57)*q*1.02,fy+np.sin(k*1.2566-1.57)*q*.86) for k in range(5)]
                for px,py in P: el(px,py+.35*z,q*.80,q*.72,F[c][0])
                for px,py in P: el(px,py,q*.72,q*.64,F[c][1])
                for px,py in P: el(px-q*.16,py-q*.18,q*.32,q*.27,F[c][2])
                el(fx,fy+.3*z,q*.50,q*.44,'#c97a22' if c!=2 else '#a85f2a'); el(fx-q*.06,fy-q*.05,q*.40,q*.35,'#ffc93f' if c!=2 else '#e2954a')
    for x,y,q in [(352,668,9),(92,700,11),(330,742,15),(20,790,17)]: # 길가 바위
        drop(x+3,y+q*.55,q*1.5,q*.5,.35); ball(x,y,q*1.35,q*.85,('#7b7f86','#b4b6b6','#eceae2'),fur=.5,tex=.09); ball(x+q*1.1,y+q*.3,q*.7,q*.5,('#7b7f86','#aeb0b0','#e4e2da'),fur=.4,tex=.09)
    paint(plants,.45)
if which=='3': # 달밤 산
    sky([(-92,'#121a45'),(160,'#26316e'),(340,'#4b4f94'),(470,'#9a7cb4')]); stars(120,400); glow(300,372,250,'#ffe9b0',.45); disc(300,366,44,'#fff6da')
    cl=('#2b3570','#5862a4','#a3a3d6'); cloud(10,196,.65,cl,1); cloud(392,236,.5,cl,2); cloud(-120,280,.9,cl,3); cloud(500,320,.9,cl,5)
    far=('#4a4a90','#7a72b4','#c0abd8'); mount(190,404,170,130,far,6,1,'#a88cc4',.6,ao=0); mount(420,392,170,140,far,6,2,'#a88cc4',.6,ao=0); mount(-160,384,190,140,far,6,3,'#a88cc4',.6,ao=0)
    mount(60,344,205,215,('#1d2a66','#44549e','#a3b0e6'),9,4,'#7a74b8',.4,ao=.08); mount(470,430,170,180,('#1d2a66','#44549e','#a3b0e6'),8,5,'#7a74b8',.4,ao=.08); cloud(210,482,.55,cl,6)
    b=('#1f3d70','#3c74a4','#8cc6dc'); v=('#3d2a6c','#7052a6','#bb9de2'); a=('#1d2a63','#40509a','#8a95da'); tc=('#1a3d62','#2f7590','#80cfd0')
    mount(330,516,190,170,v,7,6); mount(-50,540,190,170,b,7,7); cone(386,616,.8,tc); cone(14,640,.9,('#4a3580','#8464bc','#cbb0f0')); hill(370,626,220,120,b); hill(20,650,220,110,v); hill(190,700,330,130,a,p=2.4); hill(10,812,230,120,b); hill(400,816,240,120,v)
    for x,y in [(-20,600),(84,664),(330,574),(368,656),(150,560),(60,800),(336,808)]: glow(x,y,40,'#ffb45a',.7); ball(x,y,3.4,4.4,('#ff9a3c','#ffd27a','#fff6d0'),fur=0)
if which=='4': # 봄 벚꽃 산
    sky([(-92,'#6d8fcf'),(120,'#a5a4d8'),(280,'#e3a9c6'),(430,'#ffdccb')]); glow(300,400,280,'#fff0c4',.55)
    cl=('#d79fbe','#fbe3ea','#ffffff'); cloud(342,150,.65,cl,1); cloud(12,236,.5,cl,2); cloud(-110,120,.9,cl,3); cloud(500,250,.8,cl,5)
    far=('#a894cc','#cdb4dc','#f4dbe6'); mount(40,378,180,130,far,6,1,'#ffe2d8',.65,ao=0); mount(410,366,180,140,far,6,2,'#ffe2d8',.65,ao=0); mount(-170,370,180,140,far,6,3,'#ffe2d8',.65,ao=0)
    mount(318,374,190,190,('#8a78bc','#b99fd6','#f6d8e6'),8,12,'#f4bcd0',.5,ao=.05); mount(196,344,215,205,('#6f62ac','#a58ccc','#f3d0e4'),9,4,'#f4bcd0',.5,ao=.06); cloud(110,452,.5,cl,6)
    p=('#c05c86','#f094b0','#ffd3dc'); l=('#7f68b4','#b59ada','#ead8f8'); m=('#5aa79a','#96d6bc','#dbf6da'); cr=('#d79c86','#fbd0b4','#fff0dc'); bl=('#d45f8c','#ff9dbd','#ffe2ea'); b2=('#d98aa6','#ffd0dc','#ffffff')
    mount(-60,500,190,180,l,7,5); mount(420,508,190,170,p,7,6); grove(-60,120,lambda x:590+abs(x-20)*.1,13,1,[bl,b2,p],1); grove(280,450,lambda x:584+abs(x-360)*.1,12,1,[b2,bl],2); hill(40,602,210,120,p); hill(350,606,220,120,m); hill(190,694,340,130,cr,p=2.4); path([(-40,860),(90,740),(280,810),(330,706)],24,8,('#e8bda2','#fff0dc','#fffaf0')); blossom(414,756,1.0,bl); blossom(-44,770,1.1,bl); hill(20,812,230,120,l); hill(400,820,230,120,p)
    petals(64,[('#e8799c','#ffb3c8','#ffe6ec'),('#f3b4c6','#ffe0e8','#ffffff')],20,880)
if which=='5': # 구름 위 산
    sky([(-92,'#3f63b4'),(120,'#6f8fd6'),(280,'#a9b4ea'),(400,'#f0cfdc'),(480,'#ffe9cc')]); glow(318,400,320,'#ffe6a8',.7); disc(322,384,32,'#fffdf0')
    cl=('#93a2d8','#e4e6f8','#ffffff'); cloud(350,130,.7,cl,1); cloud(16,206,.5,cl,2); cloud(-120,130,.9,cl,3); cloud(500,240,.9,cl,5)
    far=('#7f8ecc','#a9b6e4','#e8e4f6'); sn=('#c4cdf0','#f4f4ff','#ffffff'); mount(20,386,150,150,far,6,1,'#f6dce0',.6,ao=0); mount(400,404,150,140,far,6,2,'#f6dce0',.6,ao=0); mount(-170,370,160,160,far,6,3,'#f6dce0',.6,ao=0); mount(540,380,150,150,far,6,8,'#f6dce0',.6,ao=0)
    mount(290,372,180,190,('#4c68b4','#84a2da','#dbe4fa'),8,12,'#d8cdea',.4,ao=.05); mount(168,340,200,210,('#34509e','#6a8bcc','#cfdcf8'),9,4,'#d8cdea',.4,ao=.06); puffs(536,34,24,('#c3aed8','#f5e0ea','#fffaf4'),1,10)
    pk=('#24608f','#4c9cc2','#b4e6ea'); mount(330,508,130,170,pk,7,5); mount(6,520,130,170,('#4a4a9c','#7f7cc8','#cfc6f2'),7,6); mount(520,500,130,170,pk,7,7); mount(-190,500,130,170,pk,7,9); cone(352,574,.6,('#1f6a80','#3aa49c','#a4e4c8')); cone(26,590,.6,('#3b4c96','#6f86cc','#bccdf4'))
    puffs(616,34,27,('#a9a8dc','#e9e4f7','#ffffff'),2,10); puffs(664,32,30,('#9fb2e2','#e2ebfb','#ffffff'),3,12); puffs(720,30,34,('#a5b4e6','#eaeffc','#ffffff'),4,12); puffs(780,28,38,('#97a9e0','#dfe7fb','#ffffff'),6,12); puffs(842,26,42,('#8398d6','#d3dff7','#ffffff'),8,12); puffs(900,14,50,('#7288cc','#c3d2f2','#f4f8ff'),9,8)
o=Image.fromarray(np.clip(img,0,255).astype('u1')); o.save(f'bg{which}.webp',quality=90); o.crop((500,184,1280,1872)).resize((390,844),3).save(f'crop{which}.png')
