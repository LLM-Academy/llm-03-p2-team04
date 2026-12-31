"""동희가 고른 '마. 살짝 내려온 눈꺼풀'(2026-12-31)에서 원본의 감은 눈까지 여섯 단계를 만든다. 조각/eye0.png(뜸) ~ eye4.png, eye5는 원본 그대로"""
exec(open("눈뜨기실험2.py",encoding="utf8").read().split('\nK=["')[0])
BX=(340,400,680,580);L5=lambda a,b,f:a+(b-a)*f
def lid(f):
    rx,ry=22,26;im=Image.new("RGBA",(200*S,200*S))
    def E(x,y,r,q,c):l=Image.new("RGBA",im.size);ImageDraw.Draw(l).ellipse([C+(x-r)*S,C+(y-q)*S,C+(x+r)*S,C+(y+q)*S],fill=c);im.alpha_composite(l)
    E(0,1.5,rx+2,ry+2,(120,78,52,120));im=im.filter(ImageFilter.GaussianBlur(2.4*S))
    for i in range(12):q=1-i*.05;g=i/11;E(0,-1.5*g,rx*q,ry*q,(int(44+24*g),int(29+15*g),int(23+11*g),255))
    for i in range(8):g=i/7;E(0,ry*.42,rx*.68*(1-.5*g),ry*.39*(1-.5*g),(int(66+20*g),int(43+12*g),int(32+6*g),90))
    im=im.filter(ImageFilter.GaussianBlur(1.6*S));E(rx*.28,-ry*.33,4.65,5.4,(255,242,222,215))
    y,b,w,r0=L5(-21,-11,f),L5(.012,.0058,f),L5(26,52,f**1.5),L5(3.2,4.6,f);z=np.asarray(im).copy();yy,xx=np.mgrid[:200*S,:200*S];top=y+b*((xx-C)/S)**2;v=(yy-C)/S;z[v<top]=0;z[v>L5(34,-8,f)-.004*((xx-C)/S)**2*(1-f)]=0
    im=Image.fromarray(z);d=ImageDraw.Draw(im)
    for j in range(261):x=-w+2*w*j/260;r=r0*np.sin(np.pi*(.08+.84*j/260))**.6;Y0=y+b*x*x;d.ellipse([C+(x-r)*S,C+(Y0-r)*S,C+(x+r)*S,C+(Y0+r)*S],fill=INK)
    return im
bead=lambda k,s:lid(k)
for n,f in enumerate((0,.25,.5,.72,.9)):paint(f).convert("RGB").crop(BX).save(f"조각/eye{n}.png")
Image.fromarray(A[...,:3].astype("uint8")).crop(BX).save("조각/eye5.png")
