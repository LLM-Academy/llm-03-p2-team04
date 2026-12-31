"""실험용: 가와 나 사이에서 다듬은 네 가지. 눈뜨기실험2.py의 지우기와 붙이기를 함께 쓴다"""
exec(open("눈뜨기실험2.py",encoding="utf8").read().split('\nK=["')[0])
# r 크기, hi 큰 빛점(크기, 진하기), lo 작은 빛점 진하기, glow 아래쪽 갈색빛, lash 속눈썹 굵기(0이면 없음), lid 윗눈꺼풀이 덮는 정도
V={"가. 빛점 하나만":dict(r=(25,31),hi=(.9,245),lo=0,glow=.35,lash=2.8,lid=0),
 "나. 조금 작게":dict(r=(20,25),hi=(.8,240),lo=0,glow=.35,lash=2.6,lid=0),
 "1. 가와 나의 가운데":dict(r=(22.5,28),hi=(.8,235),lo=0,glow=.35,lash=2.5,lid=0),
 "2. 더 동그랗게":dict(r=(23,25.5),hi=(.8,230),lo=0,glow=.35,lash=2.4,lid=0),
 "3. 속눈썹 가늘고 짧게":dict(r=(22,27),hi=(.8,230),lo=0,glow=.35,lash=1.7,lid=0,lw=-1),
 "4. 부드러운 갈색 눈":dict(r=(22,27),hi=(.75,205),lo=0,glow=.35,lash=2.2,lid=0,warm=1)}
def bead(kind,side):
    v=V[kind];rx,ry=v["r"];im=Image.new("RGBA",(200*S,200*S))
    def E(x,y,r,q,f):
        global _;l=Image.new("RGBA",im.size);ImageDraw.Draw(l).ellipse([C+(x-r)*S,C+(y-q)*S,C+(x+r)*S,C+(y+q)*S],fill=f);im.alpha_composite(l)
    E(0,1.5,rx+2,ry+2,(120,78,52,120));im=im.filter(ImageFilter.GaussianBlur(2.4*S))
    for i in range(12):q=1-i*.05;f=i/11;E(0,-1.5*f,rx*q,ry*q,(int(44+24*f)+22*v.get('warm',0),int(29+15*f)+11*v.get('warm',0),int(23+11*f)+5*v.get('warm',0),255))
    g=v["glow"]
    for i in range(8):f=i/7;E(0,ry*.42,rx*.68*(1-.5*f),ry*.39*(1-.5*f),(int(66+58*f*g),int(43+33*f*g),int(32+16*f*g),255 if g==1 else 90))
    im=im.filter(ImageFilter.GaussianBlur((.8 if g==1 else 1.6)*S));k,a=v["hi"];E(rx*.28,-ry*.33,6.2*k,7.2*k,(255,242,222,a))
    if v["lo"]:E(-8,9,4,4.6,(255,238,214,235));E(9,11,2.2,2.4,(255,238,214,200))
    if a<200:im=im.filter(ImageFilter.GaussianBlur(.7*S))
    cut=v["lid"];b=.017 if not cut else .012;y=-ry-3+cut
    if cut:
        z=np.asarray(im).copy();yy,xx=np.mgrid[:200*S,:200*S];z[yy<C+(y+b*((xx-C)/S)**2)*S]=0;im=Image.fromarray(z)
    if v["lash"]:
        d=ImageDraw.Draw(im);w=rx+4+4*v.get('lw',0)
        for j in range(161):x=-w+2*w*j/160;r=v["lash"]*np.sin(np.pi*(.08+.84*j/160))**.6;Y0=y+b*x*x;d.ellipse([C+(x-r)*S,C+(Y0-r)*S,C+(x+r)*S,C+(Y0+r)*S],fill=INK)
    return im
w,h=560,430;o=Image.new("RGB",(3*(w+20)+20,2*(h+70)+250),"#fdf8ef");d=ImageDraw.Draw(o);F=ImageFont.truetype("C:/Windows/Fonts/malgunbd.ttf",28)
for i,n in enumerate(V):
    x,y=20+i%3*(w+20),i//3*(h+70);d.text((x+w/2,y+36),n,font=F,fill="#3b2f28",anchor="mm");q=paint(n).crop((210,300,810,761)).resize((w,h),Image.LANCZOS);o.paste(q,(x,y+66),q)
d.text((o.width/2,2*(h+70)+24),"영상에서 보이는 크기",font=F,fill="#3b2f28",anchor="mm")
for i,n in enumerate(V):
    q=paint(n);q=q.resize((210,round(210*q.height/q.width)),Image.LANCZOS);x=60+i*285;o.paste(q,(x,2*(h+70)+45),q);d.text((x-12,2*(h+70)+150),n[0],font=F,fill="#3b2f28",anchor="mm")
o.save("산신-눈뜨기실험4_261231_V0.1.png")
