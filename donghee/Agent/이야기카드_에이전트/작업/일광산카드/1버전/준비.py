"""python 준비.py <그리기 작업판>  이수의 장면 코드(작업판에 복사된 것)에서 꼬마 번개만 원본 표면으로 바꾼다"""
import shutil, sys
from pathlib import Path
H = Path(__file__).resolve().parent; J = Path(sys.argv[1]); f = J / "scene.js"; keep = J / "scene_이수.js"
if not keep.exists(): shutil.copy(f, keep)
s = keep.read_text(encoding="utf8")
old = 'by=MTN(bx,bz),{g,tip}=BOLT(o);g.position.set(bx,by-.02,bz);'
if s.count(old) != 1: sys.exit("꼬마 번개를 세우는 곳을 못 찾음")
# 발끝(몸 가운데에서 왼쪽 .21)이 닿는 땅의 높이에 세우고, 바로 밑에 닿는 그림자를 둔다
s = s.replace(old, 'fx=bx-.21*sc,by=MTN(fx,bz+.03),{g,tip}=BOLT(o);g.position.set(bx,by+.02,bz);footShade(g,fx,bz,sc,MTN);')
a = s.index("const BOLT=(()=>{"); b = s.index('if(q==="bolt")')
n = s.count("boltAt(.55,.08,")
if n != 6: sys.exit(f"3장의 꼬마 번개 자리가 {n}곳")
s = s.replace("boltAt(.55,.08,", "boltAt(1.45,-.2,")  # 꺾인 꼬리가 산에 묻히지 않게 조금 앞, 왼쪽으로
for old, new in ((" const r=rig(S,{size:9,pts:2}),t=.5;", """ // 산에 있는 금옥: 빛나는 동그라미 대신 이수가 만든 금옥을 작게 세운다. 앞을 가리는 나무는 비운다
 const GEUM=(x,z,s=.27,ry=-.25,o={},G=S)=>{const L0=LOOK,E0=IL.GA.eye,E1=LOOKS.GA?.eye;LOOK="GA";if(o.open){IL.GA.eye="open";if(LOOKS.GA)LOOKS.GA.eye="open"}const{g}=villager("GA",{t:0,blink:0,eye:"down",smile:0,head:[.16,-.12,.04],...(o.open?{eye:"open"}:{}),...o});LOOK=L0;IL.GA.eye=E0;if(LOOKS.GA)LOOKS.GA.eye=E1;g.position.set(x,MTN(x,z)-.02,z);g.scale.setScalar(s);g.rotation.y=ry;G.add(g);return g};
 const GX0=1.45,GZ0=.35,clearG=(x,z)=>!(Math.abs(x-GX0)<.42&&z>GZ0-.25&&z<GZ0+2.3);
 const r=rig(S,{size:9,pts:2}),t=.5;"""),
    ("light(G,Vx(B0.x,B0.y,B0.z+.12));draw", "draw"), ("MOONSIDE[1]);light(S,st);", "MOONSIDE[1]);GEUM(...MOONSIDE,.3);"),
    ("cam=camera([.25*e,3.9+.1*e,18.5-1.4*e],tg,26)", "gm=GEUM(...MOONSIDE,.3),cam=camera([.25*e,3.9+.1*e,18.5-1.4*e],tg,26)"),
    ("B0.y+.75,-.55,.62", "B0.y+1.25,-.55,.62"), ("B0.y+.62,-.9,.55", "B0.y+1.14,-.9,.55"), ("B0.y+.6,-.85,.5", "B0.y+1.1,-.85,.5"),
    ("L.length<170;j++){const x=(rnd()-.5)*12,z=-5+rnd()*8.4,s=.5+rnd()*.35;if(ok(x,z))", "L.length<170;j++){const x=(rnd()-.5)*12,z=-5+rnd()*8.4,s=.5+rnd()*.35;if(ok(x,z)&&(!q.startsWith(\"m\")||clearG(x,z)))"),
    ("{p:[B0.x,B0.y+.15,B0.z+.75],c:\"#ffd27a\",i:1.8}", "{p:[B0.x-.25,B0.y+.6,B0.z+.85],c:\"#ffdc9a\",i:.9}"),
    ("soft(s2,110*(1+.1*wv(t,1)),WARM,.8)", "soft([s2[0],s2[1]-10],95*(1+.1*wv(t,1)),WARM,.35)"), ("soft(s2,80*(1+.1*wv(t)),WARM,.8)", "soft([s2[0],s2[1]-10],80*(1+.1*wv(t)),WARM,.4)"),
    ("MOONSIDE=[1.9,-.6];", "MOONSIDE=[GX0,GZ0];"),
    ("};const MTN0=(x,z)=>{", """};
 // 금옥이 서는 작은 평평한 턱 (2장과 3장)
 const LEDGE=q[0]==="m"||q==="n7",BASE=(x,z)=>{const h=BASE0(x,z);if(!LEDGE)return h;const k=1-ss(.7,1.75,Math.hypot((x-1.47)/.33,(z-.4)/.3));return k>0?mix(h,BASE0(1.47,.4)-.03,k):h};const MTN0=(x,z)=>{"""),
    ("return LAYER?h+roll", 'return LAYER&&MT!=="d"?h+roll'),
    ("   if(LAYER){const b=band", '   if(MT==="d"&&(LAYER||SPLIT))C.lerp(Ct.set("#6fa24e"),.8*ss(-.4,.1,h0)).lerp(Ct.set("#5f9a4c"),.45*ss(-.2,.9,Math.sin(x*.75+1)*Math.cos(z*.6+x*.2)));else if(LAYER){const b=band'),
    (" const BASE=(x,z)=>{const P0=", ' const MT=new URLSearchParams(location.search).get("mt")||"d";const BASE0=(x,z)=>{const P0=MT!=="a"?[[0,-1.5,4.35,2.55],[-2.5,-1.3,2.5,1.9],[2.6,-1.4,2.35,1.9],[-5.2,-.4,1.2,2.2],[5.3,-.6,1.15,2.2],[0,-7,1.6,3],[-7.4,-4,1.7,2.6],[7.4,-4.5,1.8,2.6],[-3.4,2.5,.42,1.5],[3.5,2.5,.4,1.5]]:'),
    ('"n2","n3","n4","n5"', '"n7","n2","n3","n4","n5"'), (" // 4장 (10초): o1(", (H / "3장_갈라지는산.js").read_text(encoding="utf8") + " // 4장 (10초): o1(")):
    if s.count(old) != 1: sys.exit("넣을 곳을 못 찾음: " + old)
    s = s.replace(old, new)
sys.path.insert(0, str(H)); sys.dont_write_bytecode = True
from 다른장 import R
bad = []
for old, new, *after in R:
    if after:  # 두 번 나오는 글은 이 표시 뒤에 처음 나오는 것만 바꾼다
        i = s.index(old, s.index(after[0])); s = s[:i] + new + s[i + len(old):]; continue
    if s.count(old) != 1: bad.append(f"다른 장에 넣을 곳이 {s.count(old)}곳: " + old)
    else: s = s.replace(old, new)
if bad: sys.exit("\n".join(bad))
a = s.index("const BOLT=(()=>{"); b = s.index('if(q==="bolt")')
f.write_text(s[:a] + (H / "꼬마번개.js").read_text(encoding="utf8") + s[b:], encoding="utf8")
for n in ("몸", "높이"): shutil.copy(H / f"일광산번개_{n}.png", J)
print("준비 끝")
