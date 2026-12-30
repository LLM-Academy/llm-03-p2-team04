# 눈 뜬 거북 원본에서 얼굴, 몸(얼굴 자리를 비움), 얼굴 뒤(그늘과 배딱지), 등딱지 그늘을 나눈 그림을 새로 만든다. 원본은 그대로 둔다
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
P="../그림/구봉산이야기/원본/"
A=Image.open(P+"거북2_봉수대없음.png").convert("RGBA"); I=Image.open(P+"거북3_목반쯤.png").convert("RGBA"); S=4
C=[(340,120),(378,126),(405,142),(432,163),(458,189),(482,219),(505,244),(511,280),(507,312),(497,338),(482,361),(456,376),(425,391),(390,400),(345,404),(300,400),(250,396),(212,375),(184,344),(165,309),(161,280),(167,256),(180,238),(196,213),(212,190),(230,168),(252,146),(280,129),(310,121)]
def round_(c):
    n=len(c); out=[]
    for i in range(n):
        a,b,d,e=(np.array(c[(i+k)%n],float) for k in(-1,0,1,2))
        for t in np.linspace(0,1,8,endpoint=False): out.append(tuple(.5*(2*b+(d-a)*t+(2*a-5*b+4*d-e)*t*t+(3*b-a-3*d+e)*t**3)))
    return out
def mask(c,grow=0):
    c=round_(c)
    q=Image.new("L",(3072,2048)); ImageDraw.Draw(q).polygon([((x+230)*2,(y+430)*2) for x,y in c],fill=255)
    if grow: q=q.filter(ImageFilter.MaxFilter(4*grow+1))
    q=q.filter(ImageFilter.GaussianBlur(11)); q=q.point(lambda v:max(0,min(255,round((v-128)*4+128)))); return q.resize((1536,1024),Image.LANCZOS)
face_m=mask(C); m=mask(C,4)
_h=Image.new("L",A.size); ImageDraw.Draw(_h).polygon([(x+230,y+430) for x,y in [(163,270),(158,300),(175,335),(205,372),(245,396),(300,412),(400,412),(474,392),(484,350),(400,340),(250,330)]],fill=255); m=ImageChops.lighter(m,_h.filter(ImageFilter.GaussianBlur(1.2)))
M=np.asarray(m,float)/255; a=np.asarray(A,float)
face=a.copy(); face[...,3]*=np.asarray(face_m,float)/255; body=a.copy(); body[...,3]*=1-M
Image.fromarray(face.round().astype("uint8")).save("거북_얼굴.png"); Image.fromarray(body.round().astype("uint8")).save("거북_몸.png")
# 얼굴 뒤: 등딱지 속 짙은 그늘 위에 배딱지를 놓는다
Y,X=np.mgrid[0:1024,0:1536]; g=np.clip((Y-545)/290,0,1)[...,None]; dark=np.array([26,40,40])*(1-g)+np.array([58,50,38])*g
pl=I.crop((385,700,665,920)).resize((round(280*1.2),round(220*.64)),Image.LANCZOS); L=Image.new("RGBA",A.size); L.paste(pl,(388,697)); l=np.asarray(L,float); la=(l[...,3:]/255)*np.clip((Y-742)/26,0,1)[...,None]
sh=(.62+.38*np.clip((Y-760)/60,0,1))[...,None]; back=dark*(1-la)+l[...,:3]*np.array([.98,1.02,1.07])*sh*la
D=np.asarray(m.filter(ImageFilter.MaxFilter(7)),float)/255
# 배딱지 아래는 둥글게 끝난다
bot=833-26*((X-556)/165.)**2; edge=np.clip((bot-Y)/2.5,0,1)
Image.fromarray(np.dstack([back.clip(0,255),255*D*edge]).round().astype("uint8")).save("거북_뒤.png")
# 등딱지 테두리가 얼굴 위쪽에 드리우는 그늘
B=np.asarray(m.filter(ImageFilter.GaussianBlur(26)),float)/255; up=np.clip(1-(Y-560)/190,0,1); s=np.clip((1-B)*1.5+.45*up,0,1)*M*np.clip((790-Y)/120,0,1)
Image.fromarray(np.dstack([np.full_like(s,12),np.full_like(s,22),np.full_like(s,30),255*s]).round().astype("uint8")).save("거북_그늘.png")
o=Image.new("RGB",(1500,950),"#7a93b8")
for i,n in enumerate(["얼굴","몸","뒤"]): q=Image.open(f"거북_{n}.png").crop((230,430,980,880)); o.paste(q,((i%2)*750,(i//2)*470),q)
def comp(k):
    r=Image.new("RGBA",A.size,"#7a93b8"); r.alpha_composite(Image.open("거북_뒤.png")); z=1-.14*k; f=Image.open("거북_얼굴.png").transform(A.size,Image.AFFINE,(1/z,0,555-555/z,0,1/z,560-(560-14*k)/z),Image.BICUBIC); r.alpha_composite(f); r.alpha_composite(Image.open("거북_몸.png")); return r.crop((230,430,980,880))
o.paste(comp(1),(750,470)); o.convert("RGB").save("결과/떼기.jpg",quality=90)
