// 일광산 장면 시험 코드 (대표 장면 l3, m2, n2, o1 과 꼬마 번개 컷 n3, o2, o3). donghee/앱/이야기그림_만들기/scene.js 의 마지막 줄 await fetch("/done"...) 앞에 일광산-인물후보, 일광산-꼬마번개, 이 파일 순서로 붙인다.
// mv=1 을 주면 장 안의 컷을 카메라 하나로 이어 찍는다: 1장은 l1(0~5.8초)과 l3(5~10초), 2장은 m1(0~3.4초)과 m2(2.6~10초), 3장은 n2(0~3.4초)와 n3(2.6~8초), 4장은 o3(0~10초). 그릴 준비는 일광산-그리기준비_261231_V0.1.py(장산 부분을 끄고 합친다), 묶기는 일광산-묶기_261231_V0.1.py
// 설명: leesu/일광산이야기/일광산-3컷표_261229_V0.1.md
// ================= 일광산 대표 장면: l 1장, m 2장, n 3장, o 4장 =================
// 황령산의 산과 밤하늘(LT, night)을 따르고, 구봉산의 바다를 빌려 쓴다. 왼쪽이 일광산 쪽, 오른쪽이 월음산 쪽
if(q.length===2&&"lmno".includes(q[0])){
 const S=new T.Scene();seed=131;const TU=["#7d8c52","#94a063","#6b7a48"],CS=["#ffffff","#d6ecff","#ffd9a0","#e0ffe4"];
 const glowAt=(p,s,a="rgba(255,206,140,",f=1)=>g=>{if(!(s>1))return;g.globalAlpha=f;g.globalCompositeOperation="screen";const l=g.createRadialGradient(p[0],p[1],1,p[0],p[1],s);l.addColorStop(0,a+".75)");l.addColorStop(.25,a+".3)");l.addColorStop(1,a+"0)");g.fillStyle=l;g.fillRect(p[0]-s,p[1]-s,2*s,2*s);g.globalAlpha=1;g.globalCompositeOperation="source-over"};
 const moonsky=(g,m,t,a=1)=>{night(g,null,t);const[x,y,r]=m;g.globalCompositeOperation="screen";for(const[R,k]of[[r*8,.36],[r*3,.55]]){const l=g.createRadialGradient(x,y,r*.7,x,y,R);l.addColorStop(0,`rgba(176,208,255,${k*a})`);l.addColorStop(.4,`rgba(140,182,250,${k*.38*a})`);l.addColorStop(1,"rgba(130,175,250,0)");g.fillStyle=l;g.fillRect(0,0,W,H0)}g.globalCompositeOperation="source-over";g.globalAlpha=a;const d=g.createRadialGradient(x-r*.25,y-r*.25,r*.1,x,y,r);d.addColorStop(0,"#fffdf2");d.addColorStop(.75,"#fff6d8");d.addColorStop(1,"#ffedc0");g.fillStyle=d;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.globalAlpha=1};
 const far=(cs,y=-3.2,z=-24)=>{for(let i=0;i<9;i++)ball(S,-18+i*4.6,y+(i%3)*.5,z-(i%2)*3,5+(i%3)*.8,cs[i%3],[1.3,.95,.6],{n:9})};
 // mv=1 이면 장 안의 컷을 카메라 하나로 이어 찍는다 (맨 아래)
 const MV=new URLSearchParams(location.search).get("mv")==="1";
 // 산 하나. SPLIT이면 가운데가 갈라져 두 봉우리 사이에 골짜기가 난다
 const SPLIT=q[0]==="o"||["n3","n5","n6"].includes(q),SEA=q[0]==="o";
 const vx=(x,z)=>x+.3*Math.sin(z*.8+.4),floor=z=>mix(1.5,-.42,ss(-2.2,3.6,z));
 const LAYER=["l1","m1","m5","m6","n2","n3","n4","n5","n6","o1","o2","o3","o5","o6","o7"].includes(q),band=(x,z,h)=>h*4.4+.34*Math.sin(x*1.5+z*1.05)+.18*Math.sin(x*3.3-z*2.2)+.08*Math.sin(x*6.1+z*4.3),
  roll=(x,z,h)=>{const b=band(x,z,h),f=b-Math.floor(b);return .045*Math.pow(Math.sin(Math.PI*f),.5)*ss(-.35,.15,h)};
 const BASE=(x,z)=>{const P0=[[-1.7,-1.3,3.05,2.5],[1.8,-1.5,2.95,2.5],[0,-1.7,3.2,2.1],[-4.8,.1,1.3,2.2],[5,-.1,1.25,2.2],[0,-6.5,2.4,3],[-7.2,-4,2.1,2.6],[7.2,-4.5,2.2,2.6],[-2.9,2.7,.32,1.5],[3,2.5,.28,1.5]];let h=0;for(const[a,b,c,r]of P0){const d=Math.hypot(x-a,z-b)/r;h=Math.log(Math.exp(h*2.4)+Math.exp(2.4*c*Math.exp(-d*d*.8)))/2.4}return h-.4+.05*Math.sin(x*1.7+z*1.1)};const MTN0=(x,z)=>{let h=BASE(x,z);
  if(SPLIT&&(SEA||z<4.2)){const v=Math.abs(vx(x,z)),c=floor(z)+1.45*v**1.15;const hs=-Math.log(Math.exp(-h*7)+Math.exp(-c*7))/7;h=SEA?hs:mix(h,hs,1-ss(.2,1.8,z))}
  if(SEA)h-=2.2*ss(3.2,5.6,z);return h};
 const water=(x,z)=>q[0]==="o"&&z>-2.4&&z<4.4?Math.exp(-((vx(x,z)/.13)**2)):0;
 // 3장은 앞쪽이 평지라, 비탈에만 띠를 두른다
 const lw=(x,z)=>{if(q[0]==="o")return 1;const e=.06;return ss(.1,.3,Math.hypot(MTN0(x+e,z)-MTN0(x-e,z),MTN0(x,z+e)-MTN0(x,z-e))/(2*e))};
 const MTN=(x,z)=>{const h=MTN0(x,z);return LAYER?h+roll(x,z,h)*(1-ss(.05,.5,water(x,z)))*lw(x,z):h};
 const mountain=(w=30,d=34,z0=-.5,nx=560,nz=620)=>{const g=new T.PlaneGeometry(w,d,nx,nz);g.rotateX(-Math.PI/2);g.translate(0,0,z0);const v=g.attributes.position,co=new Float32Array(v.count*3),A=new T.Color("#5a7048"),B=new T.Color("#93a062"),Wc=new T.Color("#7fa9c6"),Sd=new T.Color("#cdb48a"),C=new T.Color();
  const LC=["#7fae52","#33706c","#5b9447","#2c5f5a"].map(c=>new T.Color(c)),Ct=new T.Color();for(let i=0;i<v.count;i++){const x=v.getX(i),z=v.getZ(i),w0=water(x,z),h0=MTN0(x,z),y=MTN(x,z)-.035*w0;v.setY(i,y);C.copy(A).lerp(B,.5+.5*Math.sin(x*.9+z*.7+1));
   if(LAYER){const b=band(x,z,h0),k=Math.floor(b),f=b-k,L=Ct.copy(LC[((k%4)+4)%4]).lerp(LC[(((k+1)%4)+4)%4],ss(.66,1,f));C.lerp(L,.82*ss(-.4,.1,h0)*lw(x,z)).multiplyScalar(1-.1*(.5+.5*Math.cos(f*TAU*3))-.15*Math.pow(1-Math.sin(Math.PI*f),3))}if(SEA)C.lerp(Sd,1-ss(-.75,-.35,y));C.lerp(Wc,ss(.25,.6,w0));co.set([C.r,C.g,C.b],i*3);if(SEA&&w0>.03)FL.push(i,w0,C.r,C.g,C.b,x,z)}
  g.setAttribute("color",new T.BufferAttribute(co,3));g.computeVertexNormals();if(FL.length)FLg=g;return add(S,g,clay("#ffffff",{vc:true,n:12,bump:5}))};
 // 시내가 바다 쪽(+z)으로 흐른다. 3초에 딱 떨어지게 n/3 주기만 쓴다
 const FL=[];let FLg=null;const HL=new T.Color("#e4f2ff"),Cf=new T.Color();
 const flowAt=t=>{if(!FLg)return;const a=FLg.attributes.color;for(let j=0;j<FL.length;j+=7){const[i,w,r0,g0,b0,x,z]=FL.slice(j,j+7);const h=.6*ss(.55,.95,.5+.5*Math.sin(z*14+1.3*Math.sin(x*6)-TAU*t*2/3))+.4*ss(.7,1,.5+.5*Math.sin(z*27-x*4-TAU*t));Cf.setRGB(r0,g0,b0).lerp(HL,.75*ss(.1,.6,w)*h);a.setXYZ(i,Cf.r,Cf.g,Cf.b)}a.needsUpdate=true};
 const forest=(n,ok=()=>true,sc=1)=>{let k=0,tries=0;while(k<n&&tries++<4000){const x=(rnd()-.5)*12,z=-5+rnd()*8.4;if(!ok(x,z))continue;if(SPLIT&&Math.abs(vx(x,z))<.55&&z>-3)continue;const y=MTN(x,z);if(SEA&&y<-.3)continue;pine(S,x,y-.03,z,(.5+rnd()*.35)*sc,k,CS[k%4]);k++}};const forest2=n=>forest(n,()=>true,.55);
 // 초가: 흙벽, 나무 기둥, 둥근 볏짚 지붕을 새끼줄로 눌렀다
 const choga=(p,lit=true)=>{const G=new T.Group();p.add(G);const WL="#e6d6b4",WD="#7a5038",ST="#c9a96a";box(G,0,.42,0,1.6,.84,1.05,clay(WL,{n:3,bump:7}),.05);for(const x of[-.78,0,.78])cap(G,[x,0,.54],[x,.86,.54],.05,clay(WD,{bump:5}));cap(G,[-.82,.86,.54],[.82,.86,.54],.05,clay(WD,{bump:5}));
  const win=box(G,.38,.48,.53,.36,.3,.04,lit?new T.MeshBasicMaterial({color:"#ffcf8a",toneMapped:false}):clay("#d8c7a3"),.02);for(const y of[.4,.48,.56])box(G,.38,y,.56,.38,.018,.02,clay(WD,{bump:2}),.005);box(G,-.38,.36,.53,.34,.58,.04,clay("#8a6a4c",{bump:4}),.02);
  const R0=add(G,lump(new T.SphereGeometry(1,48,28,0,TAU,0,Math.PI/2),.03,3),clay(ST,{n:4,bump:9}));R0.scale.set(1.12,.62,.82);R0.position.y=.8;for(let i=-3;i<=3;i++){const pts=[];for(let a=0;a<=12;a++){const b=a/12*Math.PI;pts.push([i*.27,.8+Math.sin(b)*.62*Math.sqrt(Math.max(0,1-(i*.27/1.12)**2))+.01,Math.cos(b)*.82*Math.sqrt(Math.max(0,1-(i*.27/1.12)**2))+.0])}taper(G,pts,()=>.016,clay("#9c7d4a",{bump:3}),{n:40})}
  for(let i=0;i<10;i++){const b=mk(lump(new T.SphereGeometry(.09+rnd()*.05,14,10),.08,8),clay(["#a49c90","#8f8a84"][i%2],{bump:6}));b.scale.y=.6;b.position.set(-.9+i*.2,.04,.75+.05*Math.sin(i*2));G.add(b)}return{G,win}};
 // 빛줄기: 먹구름에서 내려오는 번개. 얼굴이 없다
 const bolt=(G,P,w=.06)=>{const C=new T.CatmullRomCurve3(P.map(a=>Vx(...a)),false,"catmullrom",.05);const m=new T.Mesh(new T.TubeGeometry(C,160,w,10),new T.MeshBasicMaterial({color:"#fff7cf",toneMapped:false}));m.castShadow=false;G.add(m);const h=new T.Mesh(new T.TubeGeometry(C,160,w*2.6,10),new T.MeshBasicMaterial({color:"#ffe27a",toneMapped:false,transparent:true,opacity:.35}));h.castShadow=false;G.add(h);return C};
 // 먹구름 (옥황상제). 얼굴 없이 크고 무겁게
 const cloudG=[0,1,2].map(k=>{seed=500+k*9;const b=Array.from({length:11},(_,i)=>[(i/10-.5)*2.2,(rnd()-.3)*.3*(1-Math.abs(i/10-.5)),(rnd()-.5)*.45,.3+.24*(1-Math.abs(i/10-.5)*1.7)+rnd()*.08]);return sculpt((x,y,z)=>{let d=9;for(const[a,e,f,r]of b)d=smin(d,ell(x-a,y-e,z-f,r,r*.78,r),.09);return d},[-1.7,-.6,-.8],[1.7,.85,.8],70)});
 const cloud=(x,y,z,s,k=0,c="#4d586c")=>{const m=add(S,cloudG[k%3],clay(c,{n:2,bump:4,rough:.9}));m.position.set(x,y,z);m.scale.setScalar(s);return m};
 const light=(G,p,k=1)=>{const m=new T.Mesh(new T.SphereGeometry(.105,24,18),new T.MeshBasicMaterial({color:"#ffd27a",toneMapped:false}));m.scale.setScalar(k);m.position.copy(p);m.castShadow=false;G.add(m)};
 const r=rig(S,{size:9,pts:2}),t=.5;

 // 1장 l3. 일광산 쪽 솔숲에 내려앉은 금옥. 고개를 숙이고, 멀리 총각의 초롱 불빛
 if(q==="l3"&&!MV){const hh=(x,z)=>{const e=Math.max(0,-z-1.2);return .08*Math.sin(x*.9+z)+e*e*.012+.16*e*(.5+.5*Math.sin(x*.4+z*.3))};
  {const g=new T.PlaneGeometry(40,30,700,520);g.rotateX(-Math.PI/2);g.translate(0,0,0);const v=g.attributes.position,co=new Float32Array(v.count*3),A=new T.Color("#56684a"),B=new T.Color("#87935f"),C=new T.Color();for(let i=0;i<v.count;i++){const x=v.getX(i),z=v.getZ(i);v.setY(i,hh(x,z));C.copy(A).lerp(B,.5+.5*Math.sin(x*.8+z));co.set([C.r,C.g,C.b],i*3)}g.setAttribute("color",new T.BufferAttribute(co,3));g.computeVertexNormals();add(S,g,clay("#ffffff",{vc:true,n:16,bump:4}))}
  for(const[x,z,s,k,c]of[[-3.6,-2.2,1.8,0,"#ffffff"],[-1.8,-4.4,1.6,2,"#d6ecff"],[3.3,-3.2,1.7,1,"#ffd9a0"],[5.4,-1.6,1.6,3,"#e0ffe4"],[-5.6,-5.2,1.7,1,"#d6ecff"],[5.9,-6.4,1.6,2,"#ffffff"],[-.4,-8.5,1.5,0,"#e0ffe4"],[3.6,-9.5,1.4,1,"#d6ecff"]])pine(S,x,hh(x,z)-.05,z,s,k,c);
  far(["#4a6488","#577396","#43597a"],-1.6,-15);
  const ch=choga(S);ch.G.position.set(1.95,hh(1.95,-5.0)-.02,-5.0);ch.G.rotation.y=-.22;ch.G.scale.setScalar(.7);
  const lamp=new T.Group();lamp.position.set(1.3,hh(1.3,-4.3)+.5,-4.3);lamp.scale.setScalar(.45);S.add(lamp);paperLamp(lamp,t);
  pine(S,-2.9,-.15,4.0,1.8,1,"#76868c");for(let i=0;i<22;i++){const x=-4+i*.38+rnd()*.3,z=i%2?-.9-rnd()*.8:.9+rnd()*1.2;tuft(S,x,hh(x,z)+.03,z,1,TU[i%3])}
  for(let i=0;i<9;i++){const x=-2.6+i*.7+rnd()*.3,z=1.4+rnd()*.6;const b=mk(lump(new T.SphereGeometry(.13+rnd()*.12,20,14),.05,6),clay(["#8f8a84","#a49c90","#7d8568"][i%3],{bump:6}));b.scale.y=.7;b.position.set(x,hh(x,z)+.06,z);S.add(b)}
  LOOK="GA";const{g}=villager("GA",{t,blink:0,eye:"down",smile:.2,head:[.4,.08,.03]});g.position.set(-.95,0,1.3);g.rotation.y=.42;S.add(g);S.updateMatrixWorld(true);
  const pin=Vx(-.35,0,.35);{let o=null;g.traverse(m=>{if(m.geometry?.type==="ExtrudeGeometry")o=m});if(o)o.getWorldPosition(pin)}
  const cam=camera([.9,2.25,12.4],[.45,2.15,-1.2],31),look=[-.6,1.4,.6];
  draw(S,r,{...LT,cam,look,at:[0,1,-1],ap:.07,keyI:2.0,amb:.7,pts:[{p:[pin.x+.25,pin.y+.2,pin.z+.6],c:"#ffd27a",i:2.2,r:.1},{p:[lamp.position.x,lamp.position.y,lamp.position.z+.4],c:"#ffb060",i:2.4,r:.1}]});
  const pp=proj(pin.toArray(),cam),lp=proj(lamp.position.toArray(),cam);await out("il-l3.jpg",{},g=>night(g,[560,96,38],t),g=>{glowAt(pp,70,"rgba(255,214,140,")(g);glowAt(lp,46,"rgba(255,170,90,")(g)})}

 // 2장 m2. 능선 바위에 나란히 앉은 금옥과 총각의 뒷모습. 앞에는 보름달
 if(q==="m2"&&!MV){const hh=(x,z)=>-.02*z*z*.12+.06*Math.sin(x*1.1+z)-ss(-.5,-4,z)*2.4;
  {const g=new T.PlaneGeometry(30,22,520,380);g.rotateX(-Math.PI/2);g.translate(0,0,-4);const v=g.attributes.position,co=new Float32Array(v.count*3),A=new T.Color("#56684a"),B=new T.Color("#87935f"),C=new T.Color();for(let i=0;i<v.count;i++){const x=v.getX(i),z=v.getZ(i);v.setY(i,hh(x,z));C.copy(A).lerp(B,.5+.5*Math.sin(x*.8+z));co.set([C.r,C.g,C.b],i*3)}g.setAttribute("color",new T.BufferAttribute(co,3));g.computeVertexNormals();add(S,g,clay("#ffffff",{vc:true,n:16,bump:4}))}
  // 아래로 펼쳐진 먼 능선
  for(const[x,z,s,c]of[[-6,-11,3.2,"#4f6a8e"],[-1,-13,3.6,"#5a7598"],[5,-11.5,3.3,"#4a6488"],[9,-14,3.8,"#577396"],[-10,-14,3.6,"#4a6488"]])ball(S,x,-4.6,z,s,c,[1.6,.9,.8],{n:9});far(["#3f577a","#4a6286","#3b5274"],-5.2,-22);
  // 바위
  {const b=add(S,lump(new T.SphereGeometry(1,48,32),.05,2.4),clay("#86837c",{n:2,bump:8}));b.scale.set(1.9,.4,.8);for(let i=0;i<7;i++){const m=mk(lump(new T.SphereGeometry(.16,14,10),.12,12),clay("#6f7d4c",{n:3,bump:10}));m.scale.set(1.6,.35,.9);m.position.set(-1.6+i*.52,-.03+.06*Math.sin(i*2),.45+.12*Math.sin(i*1.7));S.add(m)}b.position.set(0,-.18,-.2);for(const[x,z,s]of[[-1.9,.3,.35],[1.8,.4,.28],[2.3,-.4,.22]]){const c=mk(lump(new T.SphereGeometry(s,20,14),.06,6),clay("#8f8a84",{bump:6}));c.scale.y=.7;c.position.set(x,hh(x,z)+.05,z);S.add(c)}}
  pine(S,-3.3,hh(-3.3,.6)-.05,.6,1.5,2,"#76868c");pine(S,3.6,hh(3.6,1.2)-.05,1.2,1.35,1,"#7f9096");for(let i=0;i<26;i++){const x=-4+i*.32+rnd()*.3,z=.6+rnd()*1.6;tuft(S,x,hh(x,z)+.03,z,1,TU[i%3])}
  const both=[["GA",-.74,-.05],["CB",.74,.05]];for(const[k,x,a]of both){LOOK=k;const{g}=villager(k,{t,blink:0,sit:true,head:[-.1,0,0]});g.position.set(x,.2,-.25);g.rotation.y=Math.PI+a;g.scale.setScalar(.92);S.add(g)}
  const lamp=new T.Group();lamp.position.set(1.62,.42,-.05);lamp.scale.setScalar(.8);S.add(lamp);paperLamp(lamp,t);
  const cam=camera([.35,2.7,8.2],[0,1.6,-3],32),look=[0,1.3,-.2];
  draw(S,r,{...LT,cam,look,at:[0,1,-1],key:[2,8,-9],keyC:"#cfdcf5",keyI:1.9,skyI:1.4,amb:.62,ap:.05,pts:[{p:[1.62,.55,.25],c:"#ffb060",i:2.6,r:.1},{p:[0,3,-6],c:"#b8cdf0",i:0}]});
  const lp=proj(lamp.position.toArray(),cam);await out("il-m2.jpg",{},g=>moonsky(g,[360,168,58],t),g=>glowAt(lp,70,"rgba(255,170,90,")(g))}

 // 3장 n2. 곧게 내려오던 번개가 옆(일광산 쪽)으로 꺾인다. 산은 아직 하나
 if(q==="n2"&&!MV){mountain(30,34,-.5,1300,1480);forest2(150);far(["#46597a","#506486","#41536f"],-3.6,-22);
  for(const[x,y,z,s,k,c]of[[-3.4,6.6,-4,1.9,0,"#5d6a84"],[.2,6.9,-5,2.2,1,"#56627c"],[3.8,6.5,-4.2,1.9,2,"#606d87"],[-6.6,6.0,-6,1.8,1,"#525e77"],[6.8,6.1,-6.2,1.8,0,"#525e77"],[1.6,5.9,-2.6,1.4,2,"#68748d"],[-1.6,6.1,-2.8,1.3,0,"#65718a"]])cloud(x,y,z,s,k,c);
  const star=Vx(1.9,MTN(1.9,-.6)+.25,-.6);light(S,star);
  const G=new T.Group();S.add(G);const HY=MTN(.08,-1.0),BP=[[1.25,5.35,-2.2],[1.45,4.9,-2.0],[1.3,4.45,-1.8],[1.55,4.0,-1.6],[1.35,3.65,-1.4],[.85,3.5,-1.3],[.38,3.4,-1.2],[.16,HY+.32,-1.1],[.08,HY+.02,-1.0]];bolt(G,BP,.045);bolt(G,[[1.42,4.92,-2],[1.9,4.6,-1.9],[2.15,4.35,-1.85]],.02);bolt(G,[[.38,3.4,-1.2],[.2,3.62,-1.25],[-.1,3.72,-1.25]],.018);
  const hit=Vx(.08,HY,-1.0),cam=camera([0,3.3,19.5],[0,2.85,-1],25),look=[0,2.4,-1];
  draw(S,r,{...LT,cam,look,at:[0,1,-1],key:[-4,9,4],keyC:"#ccd6ec",keyI:1.8,skyC:"#9aaccc",skyI:1.4,amb:.62,ambC:"#a2b0cc",ap:.03,pts:[{p:[0,3.6,-.4],c:"#ffe9a8",i:11,r:.2},{p:[star.x,star.y+.2,star.z+.6],c:"#ffd27a",i:1.4}]});
  const bp=proj([0,3.4,-1.2],cam),hp=proj(hit.toArray(),cam),sp=proj(star.toArray(),cam);
  await out("il-n2.jpg",{sat:.95},g=>{const l=g.createLinearGradient(0,0,0,H0*.8);l.addColorStop(0,"#2a3a5c");l.addColorStop(.55,"#4d6488");l.addColorStop(1,"#8c9fb8");g.fillStyle=l;g.fillRect(0,0,W,H0)},g=>{glowAt(bp,230,"rgba(255,236,170,",.55)(g);glowAt(hp,120,"rgba(255,228,150,",.8)(g);glowAt(sp,70,"rgba(255,214,140,")(g);
   g.strokeStyle="rgba(215,228,248,.22)";g.lineWidth=1.3;for(let i=0;i<150;i++){const x=(i*137.1)%W,y=(i*251.7)%H0,l=22+(i%5)*6;g.beginPath();g.moveTo(x,y);g.lineTo(x-l*.28,y+l);g.stroke()}})}

 // 4장 o1. 갈라진 두 산 사이 골짜기로 시내가 흘러 바다로 간다. 골짜기 어귀의 작은 절에 등불
 if(q==="o1"){mountain(30,22,-1.5,1300,960);forest2(150);far(["#4a6488","#577396","#43597a"],-3.4,-22);
  {const g=new T.PlaneGeometry(60,26,300,150);g.rotateX(-Math.PI/2);g.translate(0,-.62,17);const v=g.attributes.position,co=new Float32Array(v.count*3),A=new T.Color("#2e4868"),B=new T.Color("#6686ac"),MO=new T.Color("#dbe9ff"),C=new T.Color();for(let i=0;i<v.count;i++){const x=v.getX(i),z=v.getZ(i),w=Math.sin(z*2.1+.7*Math.sin(x*.55+z*.2)+t*TAU/3);v.setY(i,-.62+.07*w+.03*Math.sin(x*1.3-z+t*TAU/3));C.copy(A).lerp(B,ss(.1,1,w));const d=Math.abs(x+1.5+(z-4)*.12)/(1.1+.09*Math.abs(z)),e=Math.exp(-d*d)*ss(-.35,.75,w+.35*Math.sin(x*3.1+z*1.7));C.lerp(MO,.55*e);co.set([C.r,C.g,C.b],i*3)}g.setAttribute("color",new T.BufferAttribute(co,3));g.computeVertexNormals();add(S,g,clay("#ffffff",{vc:true,n:12,bump:4,rough:.75}))}
  for(const[x,y,z,s,k]of[[-5.6,6.5,-6,1.5,0],[5.4,6.7,-6.5,1.6,1],[2.2,7.2,-8,1.2,2]])cloud(x,y,z,s,k,"#8592aa");
  const tx=.25*Math.sin(3.2*.8+.4)+.95,tz=3.2,hs=new T.Group();hs.position.set(tx,MTN(tx,tz)-.02,tz);hs.rotation.y=-.5;hs.scale.setScalar(.2);S.add(hs);hanok(hs,{lit:true});
  const cam=camera([.4,3.6,19.5],[0,2.0,-1],30),look=[0,1.6,0];
  draw(S,r,{...LT,cam,look,at:[0,1,-1],key:[-6,9,3],keyC:"#d3e1ff",keyI:2.2,skyC:"#9dbbe8",skyI:1.35,amb:.6,ambC:"#a9bde4",ap:.03,pts:[{p:[tx,hs.position.y+.4,tz+.5],c:"#ffb060",i:2.2},{p:[0,-9,0],c:"#000",i:0}]});
  const hp=proj([tx,hs.position.y+.15,tz],cam);await out("il-o1.jpg",{},g=>moonsky(g,[150,118,40],t),g=>glowAt(hp,34,"rgba(255,170,90,")(g))}

 // 바다와 월명사 (4장 o1과 같다)
 const seaPlane=(tt=t,P=S)=>{const g=new T.PlaneGeometry(60,27.04,300,156);g.rotateX(-Math.PI/2);g.translate(0,-.62,16.48);const v=g.attributes.position,co=new Float32Array(v.count*3),A=new T.Color("#2e4868"),B=new T.Color("#6686ac"),MO=new T.Color("#dbe9ff"),C=new T.Color();for(let i=0;i<v.count;i++){const x=v.getX(i),z=v.getZ(i),w=Math.sin(z*2.1+.7*Math.sin(x*.55+z*.2)+tt*TAU/3);v.setY(i,-.62+.07*w+.03*Math.sin(x*1.3-z+tt*TAU/3));C.copy(A).lerp(B,ss(.1,1,w));const d=Math.abs(x+1.5+(z-4)*.12)/(1.1+.09*Math.abs(z)),e=Math.exp(-d*d)*ss(-.35,.75,w+.35*Math.sin(x*3.1+z*1.7));C.lerp(MO,.55*e);co.set([C.r,C.g,C.b],i*3)}g.setAttribute("color",new T.BufferAttribute(co,3));g.computeVertexNormals();return add(P,g,clay("#ffffff",{vc:true,n:12,bump:4,rough:.75}))};
 const temple=()=>{const tx=.25*Math.sin(3.2*.8+.4)+.95,tz=3.2,hs=new T.Group();hs.position.set(tx,MTN(tx,tz)-.02,tz);hs.rotation.y=-.5;hs.scale.setScalar(.2);S.add(hs);hanok(hs,{lit:true});return hs.position};
 // 꼬마 번개가 서는 자리: 갈라진 골짜기, 시내 오른쪽 기슭
 const boltAt=(bz,side,o={},sc=.75)=>{const bx=-.3*Math.sin(bz*.8+.4)+side,by=MTN(bx,bz),{g,tip}=BOLT(o);g.position.set(bx,by-.02,bz);g.scale.setScalar(sc);S.add(g);return{g,tip,p:Vx(bx,by,bz)}};
 // 물방울 (용왕). 맑고 둥글며 스스로 빛나지 않는다
 const drop=(p,r=.02,P=S,k=1)=>{const m=new T.Mesh(new T.SphereGeometry(r,64,40),new T.MeshPhysicalMaterial({color:"#d6ecff",roughness:.03,metalness:0,transparent:true,opacity:.5,clearcoat:1,clearcoatRoughness:.02,ior:1.33,specularIntensity:1}));m.scale.y=.9;m.position.copy(p);m.castShadow=false;P.add(m);const h=new T.Mesh(new T.SphereGeometry(r*.16,16,12),glow("#ffffff"));h.scale.setScalar(k);h.position.set(p.x-r*.35,p.y+r*.42,p.z+r*.62);h.castShadow=false;P.add(h);return m};
 const rainSky=g=>{const l=g.createLinearGradient(0,0,0,H0*.8);l.addColorStop(0,"#2a3a5c");l.addColorStop(.55,"#4d6488");l.addColorStop(1,"#8c9fb8");g.fillStyle=l;g.fillRect(0,0,W,H0)};

 // 3장 n3. 빛이 걷히면 하나였던 산이 갈라져 두 봉우리가 되어 있다. 갈라진 자리에 꼬리가 꺾인 꼬마 번개. 월음산 쪽 별빛은 그대로
 // 움직임: 0~2초 번개 빛이 걷히고 먹구름이 양옆으로 물러난다. 2~5초(되풀이) 꼬마 번개가 미안한 듯 움츠렸다 편다, 남은 빗방울
 if(q==="n3"&&!MV){mountain(30,34,-.5,1300,1480);forest(150,(x,z)=>Math.hypot(x,z-1.2)>.9,.55);far(["#46597a","#506486","#41536f"],-3.6,-22);
  const CL=[[-4.6,5.5,-4,1.8,0,"#66738c"],[-7.4,5.1,-6,1.8,1,"#5a6680"],[4.9,5.6,-4.2,1.8,2,"#68758e"],[7.6,5.2,-6.2,1.8,0,"#5a6680"]].map(([x,y,z,s,k,c])=>({m:cloud(x,y,z,s,k,c),x,y}));
  const star=Vx(1.9,MTN(1.9,-.6)+.25,-.6);light(S,star);const s0=seed;let B=boltAt(.55,.08,{},1.05);const bp=B.p;clear(B.g);
  const cp=Vx(0,3.1,17.5),cam=camera(cp.toArray(),[0,2.75,-1],25),lk=Vx(0,2.75,-1).sub(cp).normalize().multiplyScalar(cp.distanceTo(bp)).add(cp);
  const sp=proj(star.toArray(),cam),gp=proj([bp.x,bp.y+.62,bp.z],cam);
  await film(q,0,5,async(t,n)=>{const u=t<2?0:(t-2)/3,sh=1.25*(ss(.12,.42,u)-ss(.62,.92,u)),e=1-(1-Math.min(t/2,1))**3,br=(1-Math.cos(TAU*Math.max(0,t-2)/3))/2;
   seed=s0;B=boltAt(.55,.08,{sh},1.05);B.g.rotation.y=-.12;
   for(const c of CL){const d=Math.sign(c.x);c.m.position.x=c.x-d*1.7*(1-e)+d*.1*br;c.m.position.y=c.y+.3*(1-e)}
   draw(S,r,{...LT,cam,look:lk.toArray(),at:[0,1,-1],key:[-4,9,4],keyC:"#ccd6ec",keyI:1.9,skyC:"#9aaccc",skyI:1.45,amb:.65,ambC:"#a2b0cc",ap:.03,pts:[{p:[bp.x+.2,bp.y+1.1,bp.z+1.3],c:"#ffe6b4",i:1.5},{p:[star.x,star.y+.2,star.z+.6],c:"#ffd27a",i:1.4}]});
   const ra=.15+.15*(1-ss(0,2,t)),li=1-ss(0,1.5,t);
   await out(n,{},rainSky,g=>{glowAt(gp,300,"rgba(255,236,170,",.95*li)(g);glowAt(sp,70*(1+.15*Math.sin(TAU*t*2/3)),"rgba(255,214,140,")(g);g.strokeStyle=`rgba(215,228,248,${ra})`;g.lineWidth=1.2;
    for(let i=0;i<55;i++){const l=18+(i%5)*5,y=((i*251.7)%H0+t*H0*(3+i%2)/3)%H0,x=(((i*137.1)%W+.28*(H0-y))%W+W)%W;g.beginPath();g.moveTo(x,y);g.lineTo(x-l*.28,y+l);g.stroke()}});clear(B.g)})}

 // 4장 o2, o3. 시내를 거슬러 꺾인 꼬리로 다가가면 물방울 하나가 맺혀 있고(o2), 물방울 너머로 골짜기 아래 월명사 등불이 보인다(o3)
 // 움직임: o2 0~3초 카메라가 조금 다가가고 물방울이 맺힌다, 시내가 흐른다. o3 0~2초 조금 다가간 뒤 2~5초(되풀이) 물방울이 한 번 반짝인다, 등불이 일렁이고 시내가 흐른다
 if((q==="o2"||q==="o3")&&!MV){mountain(30,22,-1.5,1300,960);forest(150,(x,z)=>Math.hypot(x-.3,z-1.4)>1.9&&!(z>.5&&Math.abs(x-.6)<1.3),.55);far(["#4a6488","#577396","#43597a"],-3.4,-22);seaPlane();const tp=temple();
  for(const[x,y,z,s,k]of[[-5.6,6.5,-6,1.5,0],[5.4,6.7,-6.5,1.6,1],[2.2,7.2,-8,1.2,2]])cloud(x,y,z,s,k,"#8592aa");
  const{g,tip}=boltAt(.6,-.3);g.rotation.y=.35;S.updateMatrixWorld(true);const dpAt=r=>g.localToWorld(Vx(tip.x,tip.y+.009+r,tip.z)),dp=dpAt(.021),R0=.021;
  const aim=(c,t,f)=>{const d=c.distanceTo(dp),L=Vx(...t).sub(c).normalize().multiplyScalar(d).add(c);return{cam:camera(c.toArray(),t,f),look:L.toArray()}};
  const u3=Vx(tp.x-dp.x,tp.y-dp.y,tp.z-dp.z).normalize(),rt=Vx().crossVectors(u3,Vx(0,1,0)).normalize(),c3=dp.clone().addScaledVector(u3,-.36).add(Vx(0,.065,0)).addScaledVector(rt,-.075),off2=Vx(.42,.2,1.5);
  const ez=x=>1-(1-Math.min(Math.max(x,0),1))**3;
  await film(q,0,q==="o2"?3:5,async(t,n)=>{const G=new T.Group();S.add(G);flowAt(t);
   let O,rd=R0,sp=0,fl=1;
   if(q==="o2"){O=aim(dp.clone().addScaledVector(off2,1.3-.3*ez(t/3)),[dp.x-.12,dp.y+.24,dp.z],30);rd=R0*ss(.5,2.3,t)**.6}
   else{O=aim(c3.clone().addScaledVector(u3,-.1*(1-ez(t/2))),[tp.x,tp.y+.1,tp.z],34);const v=(((t-2)%3)+3)%3/3;sp=Math.exp(-(((v-.5)/.07)**2));fl=1+.12*Math.sin(TAU*t*4/3)+.07*Math.sin(TAU*t*7/3+1)}
   const p=dpAt(rd);if(rd>.001)drop(p,rd,G,1+1.4*sp);
   draw(S,r,{...LT,cam:O.cam,look:O.look,at:[0,1,-1],key:[-6,9,3],keyC:"#d3e1ff",keyI:2.2,skyC:"#9dbbe8",skyI:1.35,amb:.6,ambC:"#a9bde4",ap:q==="o2"?.01:.003,pts:[{p:[tp.x,tp.y+.4,tp.z+.5],c:"#ffb060",i:2.2*fl},{p:[p.x+.1,p.y+.25,p.z+.3],c:"#dfeaff",i:.5}]});
   const dpp=proj(p.toArray(),O.cam),hp=proj([tp.x,tp.y+.15,tp.z],O.cam),k=rd/R0;
   await out(n,{},g=>moonsky(g,[560,104,30],.5+.25*Math.sin(TAU*t/3)),g=>{glowAt(hp,(q==="o3"?60:34)*fl,"rgba(255,170,90,")(g);glowAt([dpp[0]-6,dpp[1]-6],(q==="o3"?40:22)*k*(1+.8*sp),"rgba(225,240,255,",.8)(g);
    if(sp>.02){const x=dpp[0]-9,y=dpp[1]-9,L=34*sp;g.globalCompositeOperation="screen";for(const[a,b]of[[L,0],[0,L]]){const l=g.createLinearGradient(x-a,y-b,x+a,y+b);l.addColorStop(0,"rgba(235,245,255,0)");l.addColorStop(.5,`rgba(235,245,255,${.9*sp})`);l.addColorStop(1,"rgba(235,245,255,0)");g.strokeStyle=l;g.lineWidth=2;g.beginPath();g.moveTo(x-a,y-b);g.lineTo(x+a,y+b);g.stroke()}g.globalCompositeOperation="source-over"}});clear(G)})}

 // ================= 이어 찍기 (mv=1) =================
 // 소나무: 같은 자리 목록을 두 장면이 같이 쓴다. 갈라진 골짜기에 선 나무만 n3에서 빠진다
 const forestMV=ok=>{seed=777;const L=[];for(let j=0;j<4000&&L.length<170;j++){const x=(rnd()-.5)*12,z=-5+rnd()*8.4,s=.5+rnd()*.35;if(ok(x,z))L.push([x,z,s,j])}
  for(const[x,z,s,j]of L){if(SPLIT&&Math.abs(vx(x,z))<.55&&z>-3)continue;const y=MTN(x,z);if(SEA&&y<-.3)continue;pine(S,x,y-.03,z,s*.55,j,CS[j%4])}};
 const vis=(c,v)=>{const p=Vx(...v).project(c);return p.z<1&&Math.abs(p.x)<1.4&&Math.abs(p.y)<1.4};
 const lerpA=(a,b,e)=>a.map((v,i)=>mix(v,b[i],e));

 // 3장: n2(0~3.4초) 번개가 꺾여 떨어지고, 떨어진 자리의 빛과 김 속에서 n3(2.6~8초)으로 바뀐다. 카메라는 0~5초에 천천히 다가간다. 5~8초 되풀이
 // 두 장면을 따로 그려 2.6~3.4초에 겹친다(묶기에서 김을 얹는다)
 const camN=t=>{const e=ss(0,5,t),cp=Vx(0,mix(3.3,3.1,e),mix(19.5,17.5,e)),tg=Vx(0,mix(2.85,2.75,e),-1),F=Vx(...lerpA([0,2.4,-1],[-.14,.62,.55],ss(2.6,5,t)));
  return{cam:camera(cp.toArray(),tg.toArray(),25),look:tg.clone().sub(cp).normalize().multiplyScalar(cp.distanceTo(F)).add(cp).toArray()}};
 const CLN=[[-3.4,6.6,-4,1.9,0,"#5d6a84"],[.2,6.9,-5,2.2,1,"#56627c"],[3.8,6.5,-4.2,1.9,2,"#606d87"],[-6.6,6.0,-6,1.8,1,"#525e77"],[6.8,6.1,-6.2,1.8,0,"#525e77"],[1.6,5.9,-2.6,1.4,2,"#68748d"],[-1.6,6.1,-2.8,1.3,0,"#65718a"]];
 const cloudsN=()=>CLN.map(([x,y,z,s,k,c])=>({m:cloud(x,y,z,s,k,c),x,y}));
 // 먹구름이 걷힌다: 2.6~5초에 양옆 위로 물러나고, 되풀이 동안 조금 숨 쉰다
 const moveN=(C,t)=>{const e=ss(2.6,5,t),br=(1-Math.cos(TAU*Math.max(0,t-5)/3))/2;for(const c of C){const d=Math.sign(c.x)||1;c.m.position.x=c.x*(1+.35*e)+d*(1.0*e+.1*br);c.m.position.y=c.y+.6*e}};
 const rainN=(g,t)=>{g.strokeStyle=`rgba(215,228,248,${.22-.08*ss(1.5,5,t)})`;g.lineWidth=1.3;for(let i=0;i<150;i++){const l=22+(i%5)*6,y=((i*251.7)%H0+t*H0*(3+i%2)/3)%H0,x=(((i*137.1)%W+.28*(H0-y))%W+W)%W;g.beginPath();g.moveTo(x,y);g.lineTo(x-l*.28,y+l);g.stroke()}};
 // 번개 빛: 떨어질 때 한 번 밝아지고(0.5초에 걸쳐) 천천히 사그라든다. 깜빡이지 않는다
 const Ih=t=>11*ss(.6,1.1,t)*(1-.55*ss(1.8,3.0,t))*(1-ss(3.0,4.6,t));
 const hitN=Vx(.08,BASE(.08,-1.0),-1.0),glowN=t=>[120+170*ss(1.05,1.6,t),.85*ss(1.0,1.25,t)];
 const litN=t=>({key:[-4,9,4],keyC:"#ccd6ec",keyI:mix(1.8,1.9,ss(2.6,5,t)),skyC:"#9aaccc",skyI:mix(1.4,1.45,ss(2.6,5,t)),amb:mix(.62,.65,ss(2.6,5,t)),ambC:"#a2b0cc",ap:.03});
 const boltPart=(G,C,f,w,o)=>{if(f<=.01||o<=.01)return;const P=C.getPoints(160).slice(0,Math.max(2,Math.ceil(160*Math.min(f,1))+1)),c2=new T.CatmullRomCurve3(P);
  for(const[ww,col,op]of[[w,"#fff7cf",o],[w*2.6,"#ffe27a",.35*o]]){const m=new T.Mesh(new T.TubeGeometry(c2,Math.max(8,P.length*2),ww,10),new T.MeshBasicMaterial({color:col,toneMapped:false,transparent:true,opacity:op}));m.castShadow=false;G.add(m)}};
 const tl=t=>t.toFixed(4);
 if(MV&&q==="n2"){mountain(30,34,-.5,1300,1480);forestMV((x,z)=>Math.hypot(x,z-1.2)>.9);far(["#46597a","#506486","#41536f"],-3.6,-22);const C=cloudsN();
  const star=Vx(1.9,MTN(1.9,-.6)+.25,-.6);light(S,star);const HY=MTN(.08,-1.0);
  const CV=[[[1.25,5.35,-2.2],[1.45,4.9,-2.0],[1.3,4.45,-1.8],[1.55,4.0,-1.6],[1.35,3.65,-1.4],[.85,3.5,-1.3],[.38,3.4,-1.2],[.16,HY+.32,-1.1],[.08,HY+.02,-1.0]],[[1.42,4.92,-2],[1.9,4.6,-1.9],[2.15,4.35,-1.85]],[[.38,3.4,-1.2],[.2,3.62,-1.25],[-.1,3.72,-1.25]]].map(P=>new T.CatmullRomCurve3(P.map(a=>Vx(...a)),false,"catmullrom",.05));
  await film(q,0,3.4,async(t,n)=>{const G=new T.Group();S.add(G);moveN(C,t);const f=Math.min(Math.max((t-.55)/.55,0),1),o=1-ss(2.0,2.9,t);
   boltPart(G,CV[0],f,.045,o);boltPart(G,CV[1],(f-.13)/.2,.02,o);boltPart(G,CV[2],(f-.74)/.15,.018,o);
   const{cam,look}=camN(t);draw(S,r,{...LT,cam,look,at:[0,1,-1],...litN(t),pts:[{p:[0,3.6,-.4],c:"#ffe9a8",i:Ih(t),r:.2},{p:[star.x,star.y+.2,star.z+.6],c:"#ffd27a",i:1.4}]});
   const bp=proj([0,3.4,-1.2],cam),hp=proj(hitN.toArray(),cam),sp=proj(star.toArray(),cam),[gs,ga]=glowN(t);
   await out(n,{sat:mix(.95,1,ss(2.6,5,t))},rainSky,g=>{glowAt(bp,230,"rgba(255,236,170,",.55*ss(.85,1.0,t)*o)(g);glowAt(hp,gs,"rgba(255,228,150,",ga)(g);glowAt(sp,70*(1+.15*Math.sin(TAU*t*2/3)),"rgba(255,214,140,")(g);rainN(g,t)});clear(G)})}
 if(MV&&q==="n3"){mountain(30,34,-.5,1300,1480);forestMV((x,z)=>Math.hypot(x,z-1.2)>.9);far(["#46597a","#506486","#41536f"],-3.6,-22);const C=cloudsN();
  const star=Vx(1.9,MTN(1.9,-.6)+.25,-.6);light(S,star);const s0=seed;let B=boltAt(.55,.08,{},1.05);const bp=B.p;clear(B.g);
  await film(q,2.6,8,async(t,n)=>{const u=t<5?0:(t-5)/3,sh=1.25*(ss(.12,.42,u)-ss(.62,.92,u));seed=s0;B=boltAt(.55,.08,{sh},1.05);B.g.rotation.y=-.12;moveN(C,t);
   const e=ss(3.0,4.6,t),{cam,look}=camN(t);
   draw(S,r,{...LT,cam,look,at:[0,1,-1],...litN(t),pts:[{p:lerpA([0,3.6,-.4],[bp.x+.2,bp.y+1.1,bp.z+1.3],e),c:"#ffe9a8",i:Ih(t)+1.5*e,r:.2},{p:[star.x,star.y+.2,star.z+.6],c:"#ffd27a",i:1.4}]});
   const hp=proj(hitN.toArray(),cam),gp=proj([bp.x,bp.y+.62,bp.z],cam),sp=proj(star.toArray(),cam),[gs,ga]=glowN(t),m=ss(3.0,4.2,t);
   await out(n,{sat:mix(.95,1,ss(2.6,5,t))},rainSky,g=>{glowAt(lerpA(hp,gp,m),mix(gs,300,m),"rgba(255,228,150,",ga*(1-ss(3.2,4.8,t)))(g);glowAt(sp,70*(1+.15*Math.sin(TAU*t*2/3)),"rgba(255,214,140,")(g);rainN(g,t)});clear(B.g)})}

 // 4장 (10초): o1(0~1.2초 멀리, 구름이 걷혀 달) → 시내를 거슬러 날아(1.2~3.8초) o2(3.8~5초, 물방울이 맺힘) → 물방울을 꼬리 쪽으로 돌아(5~7초) o3. 7~10초 되풀이
 // camAt 등은 11초 길이로 짠 시간을 쓴다. tw가 10초 시간을 그 시간으로 바꾼다. 되풀이하는 움직임은 10초 시간 그대로 쓴다
 // 하늘은 카메라 방향을 따른다: 별과 달이 하늘에 붙어 있어 카메라가 돌아도 제자리에 있다
 if(MV&&q==="o3"){mountain(30,22,-1.5,1300,960);
  const{g,tip}=boltAt(.6,-.3);g.rotation.y=.35;S.updateMatrixWorld(true);const dpAt=r=>g.localToWorld(Vx(tip.x,tip.y+.009+r,tip.z)),dp=dpAt(.021),R0=.021;
  forestMV((x,z)=>Math.hypot(x-dp.x,z-dp.z)>1.0&&!(z>dp.z&&Math.abs(x-.15)<.75));far(["#4a6488","#577396","#43597a"],-3.4,-22);const tp=temple();
  for(const[x,y,z,s,k]of[[-5.6,6.5,-6,1.5,0],[5.4,6.7,-6.5,1.6,1],[2.2,7.2,-8,1.2,2]])cloud(x,y,z,s,k,"#8592aa");
  const K0=Vx(.4,3.6,19.5),T0=Vx(0,2.0,-1),c0=camera(K0.toArray(),T0.toArray(),30);c0.updateMatrixWorld(true);
  const MD=Vx(150/W*2-1,1-118/H0*2,.5).unproject(c0).sub(c0.position).normalize(),fw0=c0.getWorldDirection(Vx()),HY0=proj(c0.position.clone().addScaledVector(Vx(fw0.x,0,fw0.z).normalize(),1000).toArray(),c0)[1];
  const mc=cloud(K0.x+MD.x*30,K0.y+MD.y*30,K0.z+MD.z*30,1.3,1,"#8592aa"),mc0=mc.position.clone();
  const STAR=Array.from({length:1400},(_,i)=>{const a=i*2.39996+.3*Math.sin(i*12.9898),e=Math.asin(Math.min(.97,.06+.9*((i*.6180339+.37*Math.sin(i*78.233))%1+1)%1));return[Vx(Math.cos(e)*Math.sin(a),Math.sin(e),Math.cos(e)*Math.cos(a)),1.1+(i%4)*.55,i]});
  const skyO=(gg,c,fv,sh)=>{const f=c.getWorldDirection(Vx()),dy=proj(c.position.clone().addScaledVector(Vx(f.x,0,f.z).normalize(),1000).toArray(),c)[1]-HY0;
   const l=gg.createLinearGradient(0,dy,0,H0*.75+dy);l.addColorStop(0,"#26375c");l.addColorStop(.55,"#4a6690");l.addColorStop(1,"#8fa9bd");gg.fillStyle=l;gg.fillRect(0,0,W,H0);
   for(const[d,z,i]of STAR){if(d.dot(f)<.6)continue;const[x,y]=proj(c.position.clone().addScaledVector(d,1000).toArray(),c);if(x<-4||x>W+4||y<-4||y>H0)continue;gg.globalAlpha=(.45+.5*Math.sin(sh*3+i*1.9)**2)*ss(.08,.3,d.y);gg.fillStyle="#fff";gg.beginPath();gg.arc(x,y,z,0,TAU);gg.fill()}gg.globalAlpha=1;
   if(MD.dot(f)>.4){const[x,y]=proj(c.position.clone().addScaledVector(MD,1000).toArray(),c),R=40*Math.tan(Math.PI/12)/Math.tan(fv*Math.PI/360);gg.globalCompositeOperation="screen";
    for(const[RR,k]of[[R*8,.36],[R*3,.55]]){const l2=gg.createRadialGradient(x,y,R*.7,x,y,RR);l2.addColorStop(0,`rgba(176,208,255,${k})`);l2.addColorStop(.4,`rgba(140,182,250,${k*.38})`);l2.addColorStop(1,"rgba(130,175,250,0)");gg.fillStyle=l2;gg.fillRect(0,0,W,H0)}
    gg.globalCompositeOperation="source-over";const d2=gg.createRadialGradient(x-R*.25,y-R*.25,R*.1,x,y,R);d2.addColorStop(0,"#fffdf2");d2.addColorStop(.75,"#fff6d8");d2.addColorStop(1,"#ffedc0");gg.fillStyle=d2;gg.beginPath();gg.arc(x,y,R,0,TAU);gg.fill()}};
  // 카메라 길: 멀리서 내려와 바다 어귀에서 시내를 거슬러 오른다
  const sx=z=>-.3*Math.sin(z*.8+.4),off2=Vx(.42,.2,1.5),K0b=Vx(.4,3.5,19.1),T2=Vx(dp.x-.12,dp.y+.24,dp.z),F0=Vx(0,1.6,0),M2=Vx(sx(4.4)+.05,0,4.4);M2.y=Math.max(MTN(M2.x,M2.z),-.62)+.55;
  const PATH=new T.CatmullRomCurve3([K0b,Vx(.3,2.3,11),M2,dp.clone().add(off2)],false,"centripetal");
  const u3=Vx(tp.x-dp.x,tp.y-dp.y,tp.z-dp.z).normalize(),rt=Vx().crossVectors(u3,Vx(0,1,0)).normalize(),c3=dp.clone().addScaledVector(u3,-.36).add(Vx(0,.065,0)).addScaledVector(rt,-.075),T3=Vx(tp.x,tp.y+.1,tp.z);
  const pol=v=>{const d=Vx().subVectors(v,dp);return{a:Math.atan2(d.x,d.z),r:Math.hypot(d.x,d.z),y:d.y}},A=pol(dp.clone().addScaledVector(off2,.92)),B3=pol(c3);let a3=B3.a;while(a3<A.a)a3+=TAU; // 꼬리 쪽으로 돈다
  const camAt=t=>{let c,tg,fv=30,ap,F;
   if(t<4.5){const s=ss(1.5,4.5,t);c=t<1.5?K0.clone().lerp(K0b,t/1.5):PATH.getPoint(s);tg=T0.clone().lerp(T2,s);F=F0.clone().lerp(dp,s);ap=mix(.03,.01,s)}
   else if(t<6){c=dp.clone().addScaledVector(off2,1-.08*ss(4.5,6,t));tg=T2;F=dp;ap=.01}
   else{const s=Math.min((t-6)/2,1),e=ss(0,1,s),a=mix(A.a,a3,e),rr=A.r**(1-e)*B3.r**e;c=Vx(dp.x+rr*Math.sin(a),dp.y+mix(A.y,B3.y,e)+.16*Math.sin(Math.PI*e),dp.z+rr*Math.cos(a));
    const dD=Vx().subVectors(T2.clone().lerp(Vx(dp.x,dp.y+.02,dp.z),ss(0,.35,s)),c).normalize(),dT=Vx().subVectors(T3,c).normalize();tg=c.clone().addScaledVector(dD.lerp(dT,ss(.55,1,s)).normalize(),5);F=dp;ap=mix(.01,.003,e);fv=mix(30,34,e)}
   c.y=Math.max(c.y,MTN(c.x,c.z)+.06);return{cam:camera(c.toArray(),tg.toArray(),fv),look:Vx().subVectors(tg,c).normalize().multiplyScalar(c.distanceTo(F)).add(c).toArray(),ap,fv,c}};
  const tw=t=>{const K=[[0,0],[1.2,1.5],[3.8,4.5],[5,6],[7,8]];if(t>=7)return t+1;for(let i=1;i<K.length;i++)if(t<=K[i][0]){const[a0,b0]=K[i-1],[a1,b1]=K[i];return b0+(t-a0)/(a1-a0)*(b1-b0)}return t+1};
  await film(q,0,10,async(t,n)=>{const E=tw(t),G=new T.Group();S.add(G);flowAt(t);seaPlane(t,G);const mv=ss(0,2.6,E);mc.position.set(mc0.x-3.5*mv,mc0.y+.8*mv,mc0.z);
   const rd=R0*ss(4.3,5.8,E)**.6,v=(((t-7)%3)+3)%3/3,sp=Math.exp(-(((v-.5)/.07)**2)),fl=1+.12*Math.sin(TAU*t*4/3)+.07*Math.sin(TAU*t*7/3+1),p=dpAt(Math.max(rd,.001));if(rd>.001)drop(p,rd,G,1+1.4*sp);
   const O=camAt(E);draw(S,r,{...LT,cam:O.cam,look:O.look,at:[0,1,-1],key:[-6,9,3],keyC:"#d3e1ff",keyI:2.2,skyC:"#9dbbe8",skyI:1.35,amb:.6,ambC:"#a9bde4",ap:O.ap,pts:[{p:[tp.x,tp.y+.4,tp.z+.5],c:"#ffb060",i:2.2*fl},{p:[p.x+.1,p.y+.25,p.z+.3],c:"#dfeaff",i:.5*rd/R0}]});
   const hv=[tp.x,tp.y+.15,tp.z],hp=proj(hv,O.cam),dpp=proj(p.toArray(),O.cam),k=rd/R0,dT=O.c.distanceTo(tp),dD=O.c.distanceTo(p);
   await out(n,{},gg=>skyO(gg,O.cam,O.fv,.5+.25*Math.sin(TAU*t/3)),gg=>{if(vis(O.cam,hv))glowAt(hp,Math.min(90,34*(16.5/dT)**.4)*fl,"rgba(255,170,90,")(gg);
    if(k>.02&&vis(O.cam,p.toArray())){glowAt([dpp[0]-6,dpp[1]-6],22*(1.45/dD)**.43*k*(1+.8*sp),"rgba(225,240,255,",.8)(gg);
     if(sp>.02&&k>.5){const x=dpp[0]-9,y=dpp[1]-9,L=34*sp;gg.globalCompositeOperation="screen";for(const[a,b]of[[L,0],[0,L]]){const l=gg.createLinearGradient(x-a,y-b,x+a,y+b);l.addColorStop(0,"rgba(235,245,255,0)");l.addColorStop(.5,`rgba(235,245,255,${.9*sp})`);l.addColorStop(1,"rgba(235,245,255,0)");gg.strokeStyle=l;gg.lineWidth=2;gg.beginPath();gg.moveTo(x-a,y-b);gg.lineTo(x+a,y+b);gg.stroke()}gg.globalCompositeOperation="source-over"}}});clear(G)})}

 // ================= 1장, 2장 이어 찍기 (mv=1) =================
 // 1장(10초): l1(0~5.8초) 산 하나 → 별로 올라감 → 먹구름이 별을 밀어냄 → 별이 떨어짐. l3(5.0~10초) 별이 솔숲에 내려앉아 금옥이 된다. 7~10초 되풀이
 // 2장(10초): m1(0~3.4초) 먹구름이 별빛을 감싸 능선 너머로. m2(2.6~10초) 두 불빛이 만나 나란히 앉고, 달이 차고, 카메라가 물러나 먹구름. 7~10초 되풀이
 const ez3=x=>1-(1-Math.min(Math.max(x,0),1))**3,LP=t=>TAU*t/3;
 const HZ=c=>{const f=c.getWorldDirection(Vx());return proj(c.position.clone().addScaledVector(Vx(f.x,0,f.z).normalize(),1000).toArray(),c)[1]};
 // 하늘은 카메라 방향을 따른다 (4장과 같은 방법)
 const STARS=Array.from({length:1400},(_,i)=>{const a=i*2.39996+.3*Math.sin(i*12.9898),e=Math.asin(Math.min(.97,.06+.9*((i*.6180339+.37*Math.sin(i*78.233))%1+1)%1));return[Vx(Math.cos(e)*Math.sin(a),Math.sin(e),Math.cos(e)*Math.cos(a)),1.1+(i%4)*.55,i]});
 const skyAt=(g,c,H,sh,a=1,turn=0)=>{const f=c.getWorldDirection(Vx()),dy=HZ(c)-H,ax=Vx(0,1,0);const l=g.createLinearGradient(0,dy,0,H0*.75+dy);l.addColorStop(0,"#26375c");l.addColorStop(.55,"#4a6690");l.addColorStop(1,"#8fa9bd");g.fillStyle=l;g.fillRect(0,0,W,H0);
  for(const[d0,z,i]of STARS){const d=turn?d0.clone().applyAxisAngle(ax,turn):d0;if(d.dot(f)<.6)continue;const[x,y]=proj(c.position.clone().addScaledVector(d,1000).toArray(),c);if(x<-4||x>W+4||y<-4||y>H0)continue;g.globalAlpha=a*(.45+.5*Math.sin(sh*3+i*1.9)**2)*ss(.08,.3,d.y);g.fillStyle="#fff";g.beginPath();g.arc(x,y,z,0,TAU);g.fill()}g.globalAlpha=1};
 const dirAt=(c,x,y)=>Vx(x/W*2-1,1-y/H0*2,.5).unproject(c).sub(c.position).normalize();
 // 달. k: 0 초승달 가까이, .5 반달, 1 보름달. 오른쪽부터 찬다
 const moonAt=(g,x,y,r,k,a=1)=>{if(a<=.01)return;g.save();g.globalCompositeOperation="screen";for(const[R,q0]of[[r*7,.34],[r*2.8,.5]]){const l=g.createRadialGradient(x,y,r*.5,x,y,R),v=q0*a*(.3+.7*k);l.addColorStop(0,`rgba(176,208,255,${v})`);l.addColorStop(.4,`rgba(140,182,250,${v*.38})`);l.addColorStop(1,"rgba(130,175,250,0)");g.fillStyle=l;g.fillRect(0,0,W,H0)}g.globalCompositeOperation="source-over";g.globalAlpha=a;
  g.fillStyle="rgba(92,122,168,.55)";g.beginPath();g.arc(x,y,r,0,TAU);g.fill();const d=g.createRadialGradient(x-r*.25,y-r*.25,r*.1,x,y,r);d.addColorStop(0,"#fffdf2");d.addColorStop(.75,"#fff6d8");d.addColorStop(1,"#ffedc0");g.fillStyle=d;g.beginPath();g.arc(x,y,r,-Math.PI/2,Math.PI/2);const w=2*k-1;g.ellipse(x,y,Math.abs(w)*r,r,0,Math.PI/2,Math.PI*1.5,w<0);g.fill();g.restore()};
 // 안개: 산자락을 옆으로 흐른다
 const hazeAt=(g,y0,t,a)=>{g.globalCompositeOperation="screen";for(let i=0;i<7;i++){const x=((i*173+t*(14+i%3*5))%(W+500))-250,y=y0+34*Math.sin(i*2.1),R=190+(i%3)*50;g.save();g.translate(x,y);g.scale(1,.2);const l=g.createRadialGradient(0,0,1,0,0,R);l.addColorStop(0,`rgba(176,200,232,${a})`);l.addColorStop(1,"rgba(176,200,232,0)");g.fillStyle=l;g.fillRect(-R,-R,2*R,2*R);g.restore()}g.globalCompositeOperation="source-over"};
 // 인물이 있는 그림과 없는 그림을 따로 그려 빛 속에서 겹친다
 const cT=new OffscreenCanvas(W,H0),gT=cT.getContext("2d");
 const blend=(who,k,go)=>{const on=v=>who.forEach(m=>m.visible=v);if(k>=1||k<=0){on(k>=1);go();return null}on(true);go();gT.clearRect(0,0,W,H0);gT.drawImage(cA,0,0);on(false);go();on(true);return g=>{g.globalAlpha=k;g.drawImage(cT,0,0);g.globalAlpha=1}};
 // 가장자리가 보이지 않는 부드러운 빛
 const soft=(p,s,c,f=1)=>g=>{if(!(s>1)||f<=.004)return;g.globalCompositeOperation="screen";const l=g.createRadialGradient(p[0],p[1],0,p[0],p[1],s);for(let i=0;i<=12;i++){const u=i/12;l.addColorStop(u,`rgba(${c},${f*(Math.exp(-5.2*u*u)-Math.exp(-5.2))})`)}g.fillStyle=l;g.fillRect(p[0]-s,p[1]-s,2*s,2*s);g.globalCompositeOperation="source-over"},WARM="255,214,140";
 const tail=(g,pts,w,a)=>{const n=pts.length-1,A=pts[0],B=pts[n];if(n<1||a<=0||!(Math.hypot(B[0]-A[0],B[1]-A[1])>2))return;g.globalCompositeOperation="screen";const nr=pts.map((p,i)=>{const u=pts[Math.max(0,i-1)],v=pts[Math.min(n,i+1)],d=Math.hypot(v[0]-u[0],v[1]-u[1])||1;return[-(v[1]-u[1])/d,(v[0]-u[0])/d]});
  for(const[ww,c,k]of[[w*2.4,"255,196,110",.22],[w,"255,236,184",.7]]){const l=g.createLinearGradient(A[0],A[1],B[0],B[1]);l.addColorStop(0,`rgba(${c},0)`);l.addColorStop(.5,`rgba(${c},${a*k*.3})`);l.addColorStop(1,`rgba(${c},${a*k})`);g.fillStyle=l;g.beginPath();for(const s of[1,-1])for(let q=0;q<=n;q++){const i=s>0?q:n-q,h=s*ww*.5*(.1+.9*i/n);g.lineTo(pts[i][0]+nr[i][0]*h,pts[i][1]+nr[i][1]*h)}g.fill()}g.globalCompositeOperation="source-over"};
 const twinkle=(g,p,L,a)=>{if(a<=.01)return;g.globalCompositeOperation="screen";for(const[x,y]of[[L,0],[0,L]]){const l=g.createLinearGradient(p[0]-x,p[1]-y,p[0]+x,p[1]+y);l.addColorStop(0,"rgba(255,232,180,0)");l.addColorStop(.5,`rgba(255,244,214,${a})`);l.addColorStop(1,"rgba(255,232,180,0)");g.strokeStyle=l;g.lineWidth=2;g.beginPath();g.moveTo(p[0]-x,p[1]-y);g.lineTo(p[0]+x,p[1]+y);g.stroke()}g.globalCompositeOperation="source-over"};
 // 일광산 쪽 자락의 초가와 초롱, 금옥이 내려앉는 자리, 월음산 쪽 자리(3장의 별빛과 같은 곳)
 const HOME=[-2.75,1.75],LAND=[-1.5,1.25],MOONSIDE=[1.9,-.6];
 const homeOn=()=>{const[x,z]=HOME,ch=choga(S),y=MTN(x,z);ch.G.position.set(x,y-.03,z);ch.G.rotation.y=.25;ch.G.scale.setScalar(.27);const l=new T.Group();l.position.set(x+.36,y+.16,z+.3);l.scale.setScalar(.34);S.add(l);return l};
 const mtnMV=()=>{mountain(30,34,-.5,1300,1480);forestMV((x,z)=>Math.hypot(x-HOME[0],z-HOME[1])>.62&&Math.hypot(x-LAND[0],z-LAND[1])>.4&&!(Math.abs(x-HOME[0]-.1)<.45&&z>HOME[1]));far(["#46597a","#506486","#41536f"],-3.6,-22)};
 const litM={key:[-4,9,4],keyC:"#d3e1ff",keyI:2.0,skyC:"#9dbbe8",skyI:1.35,amb:.6,ambC:"#a9bde4",ap:.03};

 if(MV&&q==="l1"){mtnMV();const lp=homeOn(),lampG=()=>{const g=new T.Group();lp.add(g);return g};
  const c0=camera([0,5.6,19.5],[0,3.6,-1],27);c0.updateMatrixWorld(true);const HY=HZ(c0)-30;
  const SP=Vx(-.5,8.05,-4),ld=Vx(LAND[0],MTN(...LAND)+.3,LAND[1]);
  // 별 길: 구름에 밀려 왼쪽으로 조금 비켜났다가, 포물선으로 솔숲에 떨어진다
  const P0=SP.clone().add(Vx(-1.35,-.35,.6)),FALL=new T.CatmullRomCurve3([P0,Vx(-2.75,7.2,-2.4),Vx(-2.75,5.2,-.4),ld],false,"centripetal");
  const starP=t=>t<3.1?SP.clone().lerp(P0,ss(2.1,3.1,t)):FALL.getPoint(Math.min(1,((t-3.1)/2.3)**1.7));
  const CL=[[0,.55,0,1.7,0,"#3d475c"],[1.5,.15,-.6,1.55,1,"#465168"],[-1.2,1.0,-.9,1.45,2,"#434e65"],[.7,-.55,-.4,1.15,1,"#4b566d"],[2.7,.75,-1.2,1.6,0,"#3f4a60"],[-2.3,1.55,-1.6,1.3,1,"#465168"],[.4,1.7,-1.5,1.9,2,"#394358"]].map(([x,y,z,s,k,c],i)=>({m:cloud(0,0,0,s,k,c),x,y,z,s,i}));
  await film(q,0,5.8,async(t,n)=>{const G=lampG();paperLamp(G,t);
   const up=ss(.9,2.9,t),dn=ss(3.5,5.3,t),e=up*(1-dn),cp=Vx(mix(0,-.55,up)-.65*dn,5.6+.5*e-1.9*dn,19.5-2.2*up-3.0*dn),tg=Vx(mix(0,-.5,up)-.85*dn,3.6+3.6*e-1.7*dn,-1),cam=camera(cp.toArray(),tg.toArray(),27);
   const sp=starP(t),co=1-ez3((t-1.3)/1.7),sw=1+.16*ss(1.6,3.2,t);for(const c of CL){c.m.position.set(SP.x+.95+c.x*sw+7.5*co,SP.y+.35+c.y*sw+2.4*co,SP.z-.9+c.z);c.m.scale.setScalar(c.s*sw*(1+.02*Math.sin(t*2+c.i)))}
   const G2=new T.Group();S.add(G2);light(G2,sp,.82);
   draw(S,r,{...LT,cam,look:[tg.x,tg.y,tg.z],at:[0,1,-1],...litM,pts:[{p:[lp.position.x,lp.position.y+.15,lp.position.z+.3],c:"#ffb060",i:1.3,r:.1},{p:[sp.x-.2,sp.y+.1,sp.z+.7],c:"#ffd27a",i:mix(1.2,2.6,ss(4,5.4,t))}]});
   const s2=proj(sp.toArray(),cam),l2=proj(lp.position.toArray(),cam),tw=.5+.5*Math.sin(t*3.2),fall=ss(3.05,3.5,t);
   const tr=[];for(let j=14;j>=0;j--){const b=t-j*.035;if(b>=2.9)tr.push(proj(starP(b).toArray(),cam))}
   await out(n,{},g=>skyAt(g,cam,HY,.5+t*.25),g=>{const hz=proj([0,.5,1],cam);hazeAt(g,hz[1],t,.13);glowAt(l2,34*(1+.08*Math.sin(t*5)),"rgba(255,170,90,",vis(cam,lp.position.toArray())?1:0)(g);tail(g,tr,9,fall);soft(s2,mix(92+22*tw,130,fall)+230*ss(5.0,5.7,t),WARM,.8)(g);twinkle(g,s2,mix(30+16*tw,26,fall),.75*(1-ss(5,5.4,t)))});clear(G);clear(G2)})}

 if(MV&&q==="l3"){const hh=(x,z)=>{const e=Math.max(0,-z-1.2);return .08*Math.sin(x*.9+z)+e*e*.012+.16*e*(.5+.5*Math.sin(x*.4+z*.3))};
  {const g=new T.PlaneGeometry(40,30,700,520);g.rotateX(-Math.PI/2);const v=g.attributes.position,co=new Float32Array(v.count*3),A=new T.Color("#56684a"),B=new T.Color("#87935f"),C=new T.Color();for(let i=0;i<v.count;i++){const x=v.getX(i),z=v.getZ(i);v.setY(i,hh(x,z));C.copy(A).lerp(B,.5+.5*Math.sin(x*.8+z));co.set([C.r,C.g,C.b],i*3)}g.setAttribute("color",new T.BufferAttribute(co,3));g.computeVertexNormals();add(S,g,clay("#ffffff",{vc:true,n:16,bump:4}))}
  for(const[x,z,s,k,c]of[[-3.6,-2.2,1.8,0,"#ffffff"],[-1.8,-4.4,1.6,2,"#d6ecff"],[3.3,-3.2,1.7,1,"#ffd9a0"],[5.4,-1.6,1.6,3,"#e0ffe4"],[-5.6,-5.2,1.7,1,"#d6ecff"],[5.9,-6.4,1.6,2,"#ffffff"],[-.4,-8.5,1.5,0,"#e0ffe4"],[3.6,-9.5,1.4,1,"#d6ecff"]])pine(S,x,hh(x,z)-.05,z,s,k,c);
  far(["#4a6488","#577396","#43597a"],-1.6,-15);
  const ch=choga(S);ch.G.position.set(1.95,hh(1.95,-5.0)-.02,-5.0);ch.G.rotation.y=-.22;ch.G.scale.setScalar(.7);
  const lamp=new T.Group();lamp.position.set(1.3,hh(1.3,-4.3)+.5,-4.3);lamp.scale.setScalar(.45);S.add(lamp);
  pine(S,-2.9,-.15,4.0,1.8,1,"#76868c");for(let i=0;i<22;i++){const x=-4+i*.38+rnd()*.3,z=i%2?-.9-rnd()*.8:.9+rnd()*1.2;tuft(S,x,hh(x,z)+.03,z,1,TU[i%3])}
  for(let i=0;i<9;i++){const x=-2.6+i*.7+rnd()*.3,z=1.4+rnd()*.6;const b=mk(lump(new T.SphereGeometry(.13+rnd()*.12,20,14),.05,6),clay(["#8f8a84","#a49c90","#7d8568"][i%3],{bump:6}));b.scale.y=.7;b.position.set(x,hh(x,z)+.06,z);S.add(b)}
  const cE=camera([.9,2.25,12.4],[.45,2.15,-1.2],31);cE.lookAt(-.6,1.4,.6);cE.updateMatrixWorld(true);const HY=HZ(cE)-30,MD=dirAt(cE,560,96),s0=seed;
  await film(q,5,10,async(t,n)=>{seed=s0;const G=new T.Group();S.add(G);const LG=new T.Group();lamp.add(LG);paperLamp(LG,t);
   LOOK="GA";const bl=t<7?0:0,{g}=villager("GA",{t,blink:bl,eye:"down",smile:.2,head:[.4+.012*Math.sin(LP(t)),.08,.03]});g.position.set(-.95,0,1.3);g.rotation.y=.42;G.add(g);S.updateMatrixWorld(true);
   const pin=Vx(-.35,0,.35);{let o=null;g.traverse(m=>{if(m.geometry?.type==="ExtrudeGeometry")o=m});if(o)o.getWorldPosition(pin)}
   const e=1-ez3((t-5)/2),cam=camera([.9-.3*e,2.25+.9*e,12.4+1.5*e],[.45-.25*e,2.15+.95*e,-1.2],31),f=ss(5.0,5.9,t),st=Vx(-2.0,5.0,.2).lerp(Vx(-.95,1.45,1.6),f**1.5);
   const k=ss(5.95,6.35,t),li=ss(5.45,6.0,t)*(1-ss(6.25,7,t)),tw=.5-.5*Math.cos(LP(t-7)*2);
   const L2=new T.Group();if(t<6.1){S.add(L2);light(L2,st,1.5*(1-ss(5.8,6.1,t)))}
   const pl=Vx(pin.x+.25,pin.y+.2,pin.z+.6),over=blend([g],k,()=>draw(S,r,{...LT,cam,look:[-.6-.1*e,1.4,.6],at:[0,1,-1],ap:.07,keyI:2.0,amb:.7,pts:[{p:lerpA([st.x,st.y+.2,st.z+.7],pl.toArray(),k),c:"#ffd27a",i:mix(2.4,2.2,k)+3.5*li,r:.1},{p:[lamp.position.x,lamp.position.y,lamp.position.z+.4],c:"#ffb060",i:2.4*(1+.06*Math.sin(LP(t)*2)),r:.1}]}));
   const pp=proj(pin.toArray(),cam),lp=proj(lamp.position.toArray(),cam),s2=proj(st.toArray(),cam),mp=proj(cam.position.clone().addScaledVector(MD,1000).toArray(),cam);
   const tr=[];if(t<6.1)for(let j=9;j>=0;j--){const b=Math.max(5,t-j*.035);tr.push(proj(Vx(-2.0,5.0,.2).lerp(Vx(-.95,1.45,1.6),ss(5.0,5.9,b)**1.5).toArray(),cam))}
   await out(n,{},g=>{skyAt(g,cam,HY,.5+.25*Math.sin(LP(t)));moonAt(g,mp[0],mp[1],38,1)},g=>{over?.(g);tail(g,tr,16,1-ss(5.8,6.1,t));soft([mix(s2[0],pp[0],.5*k),mix(s2[1],pp[1]+90,.7*k)],150+330*li,WARM,.8*(1-ss(6.25,7,t))+.18*li)(g);glowAt(pp,70*(1+.14*tw),"rgba(255,214,140,",k)(g);twinkle(g,pp,26,.8*k*tw**3);glowAt(lp,46*(1+.06*Math.sin(LP(t)*2)),"rgba(255,170,90,")(g)});clear(G);clear(LG);if(L2.parent)clear(L2)})}

 if(MV&&q==="m1"){mtnMV();const lp=homeOn();const A0=Vx(LAND[0],MTN(...LAND)+.25,LAND[1]),B0=Vx(MOONSIDE[0],MTN(...MOONSIDE)+.25,MOONSIDE[1]);
  const c0=camera([0,3.9,18.5],[0,3.0,-1],26);c0.updateMatrixWorld(true);const HY=HZ(c0)-30;
  const PATH=new T.CatmullRomCurve3([A0,Vx(-1.1,3.55,1.5),Vx(.2,4.5,.6),Vx(1.5,3.9,.1),B0],false,"centripetal"),starP=t=>PATH.getPoint(ss(.85,2.75,t));
  const CL=[[-.2,.42,.1,.62,0,"#3f495e"],[.55,.3,-.25,.55,1,"#48536a"],[-.75,.25,-.2,.5,2,"#48536a"],[.1,.8,-.4,.66,1,"#3a4459"],[.05,-.22,.12,.4,2,"#525d74"],[-.55,.95,-.6,.5,0,"#434e65"]].map(([x,y,z,s,k,c],i)=>({m:cloud(0,0,0,s,k,c),x,y,z,s,i}));
  const TOP=[[-3.6,7.1,-5,1.9,0,"#4c586f"],[.6,7.5,-6,2.2,1,"#465168"],[4.4,7.0,-5.4,1.9,2,"#4c586f"]].map(([x,y,z,s,k,c])=>({m:cloud(x,y,z,s,k,c),x,y}));
  await film(q,0,3.4,async(t,n)=>{const G=new T.Group();lp.add(G);paperLamp(G,t);const sp=starP(t),e=ss(0,3.4,t),cp=Vx(.25*e,3.9+.1*e,18.5-1.4*e),tg=Vx(.3*e,3.0+.25*e,-1),cam=camera(cp.toArray(),tg.toArray(),26);
   const inn=1-ez3(t/.95),ot=ss(2.55,3.4,t);for(const c of CL){const op=1+.5*ot;c.m.position.set(sp.x+c.x*op+1.4*inn,sp.y+c.y*op+4.2*inn+1.7*ot,sp.z+c.z);c.m.scale.setScalar(c.s*(1+.03*Math.sin(t*2.4+c.i)))}for(const[i,c]of TOP.entries())c.m.position.x=c.x+.35*e*(i%2?1:-1);
   const G2=new T.Group();S.add(G2);light(G2,Vx(sp.x,sp.y,sp.z+.12));
   draw(S,r,{...LT,cam,look:tg.toArray(),at:[0,1,-1],...litM,key:[-2,10,3],pts:[{p:[lp.position.x,lp.position.y+.15,lp.position.z+.3],c:"#ffb060",i:1.3,r:.1},{p:[sp.x,sp.y+.15,sp.z+.75],c:"#ffd27a",i:1.8}]});
   const s2=proj(sp.toArray(),cam),l2=proj(lp.position.toArray(),cam);
   await out(n,{},g=>skyAt(g,cam,HY,1+t*.25),g=>{hazeAt(g,proj([0,.4,1],cam)[1],t+3,.1);glowAt(l2,34*(1+.08*Math.sin(t*5)),"rgba(255,170,90,")(g);soft(s2,110*(1+.1*Math.sin(t*4)),WARM,.8)(g)});clear(G);clear(G2)})}

 // 왼쪽이 일광산 쪽이라 총각(초롱)은 왼쪽에서, 금옥(별빛)은 오른쪽(월음산 쪽)에서 온다
 if(MV&&q==="m2"){const hh=(x,z)=>-.02*z*z*.12+.06*Math.sin(x*1.1+z)-(1-ss(-4.5,-.7,z))*2.6;
  {const g=new T.PlaneGeometry(36,28,620,480);g.rotateX(-Math.PI/2);g.translate(0,0,-2);const v=g.attributes.position,co=new Float32Array(v.count*3),A=new T.Color("#56684a"),B=new T.Color("#87935f"),P=new T.Color("#b09a72"),C=new T.Color();for(let i=0;i<v.count;i++){const x=v.getX(i),z=v.getZ(i);v.setY(i,hh(x,z));C.copy(A).lerp(B,.5+.5*Math.sin(x*.8+z));const d=Math.abs(z-.75-.22*Math.sin(x*.9))/.42;C.lerp(P,.9*(1-ss(.45,1,d)));co.set([C.r,C.g,C.b],i*3)}g.setAttribute("color",new T.BufferAttribute(co,3));g.computeVertexNormals();add(S,g,clay("#ffffff",{vc:true,n:16,bump:4}))}
  for(const[x,z,s,c]of[[-6,-11,3.2,"#4f6a8e"],[-1,-13,3.6,"#5a7598"],[5,-11.5,3.3,"#4a6488"],[9,-14,3.8,"#577396"],[-10,-14,3.6,"#4a6488"]])ball(S,x,-4.6,z,s,c,[1.6,.9,.8],{n:9});far(["#3f577a","#4a6286","#3b5274"],-5.2,-22);
  {const b=add(S,lump(new T.SphereGeometry(1,48,32),.05,2.4),clay("#86837c",{n:2,bump:8}));b.scale.set(1.9,.4,.8);for(let i=0;i<7;i++){const m=mk(lump(new T.SphereGeometry(.16,14,10),.12,12),clay("#6f7d4c",{n:3,bump:10}));m.scale.set(1.6,.35,.9);m.position.set(-1.6+i*.52,-.03+.06*Math.sin(i*2),.45+.12*Math.sin(i*1.7));S.add(m)}b.position.set(0,-.18,-.2);for(const[x,z,s]of[[-1.9,.3,.35],[1.8,.4,.28],[2.3,-.4,.22]]){const c=mk(lump(new T.SphereGeometry(s,20,14),.06,6),clay("#8f8a84",{bump:6}));c.scale.y=.7;c.position.set(x,hh(x,z)+.05,z);S.add(c)}}
  // 바람에 기우는 소나무: 밑동을 축으로 천천히 기운다
  const PN=[[-3.3,.6,1.5,2,"#76868c"],[3.6,1.2,1.35,1,"#7f9096"],[-5.2,-.6,1.5,1,"#76868c"],[5.6,-.4,1.6,2,"#7f9096"],[-4.5,3.2,1.3,3,"#76868c"],[4.7,3.6,1.25,0,"#7f9096"]].map(([x,z,s,k,c],i)=>{const g=new T.Group();g.position.set(x,hh(x,z)-.05,z);S.add(g);pine(g,0,0,0,s,k,c);return{g,i}});
  for(let i=0;i<26;i++){const x=-4+i*.32+rnd()*.3,z=1.25+rnd()*1.3;tuft(S,x,hh(x,z)+.03,z,1,TU[i%3])}
  const lamp=new T.Group();lamp.scale.setScalar(.8);S.add(lamp);
  const c0=camera([.35,2.7,8.2],[0,1.3,-.2],32);c0.updateMatrixWorld(true);const HY=HZ(c0)-30,MD=dirAt(c0,360,168);
  const CL=[[-4.2,5.6,-8,2.5,0,"#3b4559"],[-1.4,6.5,-9,2.8,1,"#343e52"],[1.7,6.1,-8.4,2.7,2,"#394358"],[4.6,5.7,-8.2,2.5,1,"#3f495e"],[.2,4.9,-7.2,1.9,0,"#465168"],[-2.9,4.6,-7,1.6,2,"#4a556c"],[3.1,4.7,-7,1.7,0,"#4a556c"],[-5.8,7.3,-9.5,2.6,2,"#343e52"],[5.9,7.5,-9.6,2.7,0,"#343e52"],[0,8.0,-10,3.0,2,"#303a4d"]].map(([x,y,z,s,k,c],i)=>({m:cloud(0,-40,0,s,k,c),x,y,z,s,i})),s0=seed;
  await film(q,2.6,10,async(t,n)=>{seed=s0;const G=new T.Group();S.add(G);const LG=new T.Group();lamp.add(LG);paperLamp(LG,t);
   const mt=ss(2.5,4.25,t),LP1=Vx(mix(-3.1,-1.62,mt),.42+.55*Math.sin(Math.PI*Math.min(1,mt*1.02))*.6+.03*Math.sin(t*7)*(1-mt),mix(1.2,-.05,mt)),SPt=Vx(mix(3.1,.6,mt),.75+.35*Math.sin(Math.PI*mt)+.04*Math.sin(t*6)*(1-mt),mix(1.1,.05,mt));lamp.position.copy(LP1);
   const who=[];for(const[k,x,a]of[["CB",-.74,-.05],["GA",.74,.05]]){LOOK=k;const{g}=villager(k,{t,blink:0,sit:true,head:[-.1+.012*Math.sin(LP(t)),0,0]});g.position.set(x,.2,-.25);g.rotation.y=Math.PI+a;g.scale.setScalar(.92);G.add(g);who.push(g)}
   const k=ss(4.25,4.65,t),L2=new T.Group();if(t<4.7){S.add(L2);light(L2,SPt,1.15*(1-ss(4.35,4.7,t)))}
   const up=ss(5.7,7,t),cam=camera([.35*(1-up),2.7+.5*up,8.2+6.6*up],[0,1.6+2.55*up,-3],32),wd=ss(5.6,7,t),lp3=LP(t-7),w=wd*(.045+.03*Math.sin(lp3)),br=.5-.5*Math.cos(lp3),co=1-ss(4.9,6.6,t);
   for(const p of PN){p.g.rotation.z=-w*(1+.12*Math.sin(p.i*2));p.g.rotation.x=.008*Math.sin(lp3+p.i)*wd}
   for(const c of CL){const d=Math.sign(c.x)||(c.i%2?1:-1);c.m.position.set(c.x+d*7*co+d*.12*br,c.y+3.5*co+.08*br,c.z);c.m.scale.setScalar(c.s*(1+.055*br+.012*Math.sin(lp3+c.i)))}
   const gx=(1-k)*2.4,over=blend(who,k,()=>draw(S,r,{...LT,cam,look:lerpA([0,1.3,-.2],[0,2.75,-.2],up),at:[0,1,-1],key:[2,8,-9],keyC:"#cfdcf5",keyI:mix(1.9,1.5,up),skyI:1.4,amb:.62,ap:mix(.05,.02,up),pts:[{p:[LP1.x,LP1.y+.13,LP1.z+.3],c:"#ffb060",i:2.6,r:.1},t<5.2?{p:[SPt.x,SPt.y+.1,SPt.z+.4],c:"#ffd27a",i:2.2*(1-ss(4.4,5.2,t))}:{p:[.4,6.2,-4.6],c:"#c9d8ff",i:up*(3+11*br),r:1.2}]}));
   const lp=proj(LP1.toArray(),cam),s2=proj(SPt.toArray(),cam),pin=proj([.74,2.35,-.25],cam),mp=proj(cam.position.clone().addScaledVector(MD,1000).toArray(),cam),cl=proj([.4,5.3,-7],cam),ph=mix(.12,1,ss(3.0,5.6,t)),meet=ss(3.9,4.35,t)*(1-ss(4.5,5.1,t));
   await out(n,{},g=>{skyAt(g,cam,HY,.5+.25*Math.sin(lp3),1,.5*ss(2.8,5.7,t));moonAt(g,mp[0],mp[1]-190*ss(5.7,6.9,t),58,ph,1-ss(6.65,6.95,t))},g=>{over?.(g);soft(cl,330,"168,192,248",up*(.06+.32*br))(g);glowAt(lp,mix(70,46,up)*(1+.05*Math.sin(LP(t)*2)),"rgba(255,170,90,")(g);soft([mix(s2[0],360,.45*meet),s2[1]-60*meet],110+300*meet,WARM,(1-ss(4.5,5.2,t))*.85)(g);glowAt(pin,mix(44,34,up),"rgba(255,214,140,",.75*k)(g)});clear(G);clear(LG);if(L2.parent)clear(L2)})}

 // ================= 앱버전 새 장면 (2026-12-31). 모두 3초(72칸) 되풀이라 끊기지 않는다 =================
 // 1장 l2 구름 위 금옥, l4 초가 앞 총각, l5 금옥 가까이 / 2장 m5 월음산 쪽으로 옮겨진 별빛, m4 마주 보이는 두 사람, m6 산 위로 뭉치는 먹구름 / 3장 n4 먹구름 아래 산, n6 갈라진 산, n5 꼬마 번개 가까이 / 4장 o4 바다 위 물방울, o6 꼬리의 물방울, o7 시내와 골짜기, o5 월명사 가까이
 if(["l2","l4","l5","m4","m5","m6","n4","n5","n6","o4","o5","o6","o7"].includes(q)){
  const NL={...LT,at:[0,1,-1],key:[-6,9,3],keyC:"#d3e1ff",keyI:2.2,skyC:"#9dbbe8",skyI:1.35,amb:.62,ambC:"#a9bde4"},wv=(t,k=1,f=0)=>Math.sin(TAU*k*t/3+f),sh=t=>.5+.25*wv(t),off={p:[0,-9,0],c:"#000",i:0},s0=seed;
  const loop=f=>film(q,0,3,async(t,n)=>{seed=s0;const G=new T.Group();S.add(G);await f(t,n,G);clear(G)});
  const sway=(L,a)=>L.map(([x,y,z,s,k,c],i)=>{const m=cloud(x,y,z,s,k,c);return t=>{m.position.set(x+a*wv(t,1,i*1.7),y+a*.5*wv(t,1,i*2.3+1),z)}});
  const rainL=(g,t,a)=>{g.strokeStyle=`rgba(215,228,248,${a})`;g.lineWidth=1.3;for(let i=0;i<130;i++){const l=22+(i%5)*6,y=((i*251.7)%H0+t*H0*(3+i%2)/3)%H0,x=(((i*137.1)%W+.28*(H0-y))%W+W)%W;g.beginPath();g.moveTo(x,y);g.lineTo(x-l*.28,y+l);g.stroke()}};
  const pinOf=(g,v)=>{S.updateMatrixWorld(true);let o=null;g.traverse(m=>{if(m.geometry?.type==="ExtrudeGeometry")o=m});if(o)o.getWorldPosition(v);return v};
  const ground=hh=>{const g=new T.PlaneGeometry(40,30,700,520);g.rotateX(-Math.PI/2);const v=g.attributes.position,co=new Float32Array(v.count*3),A=new T.Color("#56684a"),B=new T.Color("#87935f"),C=new T.Color();for(let i=0;i<v.count;i++){const x=v.getX(i),z=v.getZ(i);v.setY(i,hh(x,z));C.copy(A).lerp(B,.5+.5*Math.sin(x*.8+z));co.set([C.r,C.g,C.b],i*3)}g.setAttribute("color",new T.BufferAttribute(co,3));g.computeVertexNormals();add(S,g,clay("#ffffff",{vc:true,n:16,bump:4}))};
  const hG=(x,z)=>{const e=Math.max(0,-z-1.2);return .08*Math.sin(x*.9+z)+e*e*.012+.16*e*(.5+.5*Math.sin(x*.4+z*.3))};
  const grass=(hh,z0,z1,n=26)=>{for(let i=0;i<n;i++){const x=-4+i*8/n+rnd()*.3,z=z0+rnd()*(z1-z0);tuft(S,x,hh(x,z)+.03,z,1,TU[i%3])}};
  const stones=(hh,z0,n=9)=>{for(let i=0;i<n;i++){const x=-3+i*6/n+rnd()*.3,z=z0+rnd()*.6,b=mk(lump(new T.SphereGeometry(.13+rnd()*.12,20,14),.05,6),clay(["#8f8a84","#a49c90","#7d8568"][i%3],{bump:6}));b.scale.y=.7;b.position.set(x,hh(x,z)+.06,z);S.add(b)}};

  if(q==="l2"){ // 하늘 위 구름을 딛고 선 금옥
   const C=sway([[0,-.55,.1,1.75,0,"#a9bbdd"],[-2.6,-.9,-.8,1.6,1,"#8ea3cc"],[2.7,-.85,-.7,1.6,2,"#8ea3cc"],[-1.3,-1.4,1.2,1.5,2,"#b9c9e6"],[1.7,-1.45,1.3,1.5,1,"#b9c9e6"],[-4.4,1.6,-7,1.6,0,"#6b81ad"],[4.6,2.6,-8,1.7,1,"#6b81ad"]],.05);
   const cam=camera([.2,1.75,10.4],[0,1.45,0],30),HY=HZ(cam)+240;
   await loop(async(t,n,G)=>{C.forEach(f=>f(t));LOOK="GA";const{g}=villager("GA",{t,blink:0,smile:.7,head:[.07+.012*wv(t),-.1,.04]});g.position.set(0,-.02+.03*wv(t),.2);g.rotation.y=-.18;G.add(g);const pin=pinOf(g,Vx(0,2.9,.4));
    draw(S,r,{...NL,cam,look:[0,1.5,.3],ap:.05,pts:[{p:[pin.x+.3,pin.y+.2,pin.z+.8],c:"#ffd27a",i:2.3,r:.1},off]});const pp=proj(pin.toArray(),cam);
    await out(n,{},g=>{skyAt(g,cam,HY,sh(t));moonAt(g,560,150,46,1)},g=>{soft([pp[0],pp[1]+110],300,WARM,.2)(g);glowAt(pp,78*(1+.12*wv(t,2)),"rgba(255,214,140,")(g);twinkle(g,pp,34,.7*(.5+.5*wv(t))**3)})})}

  if(q==="l4"){ // 초가 앞에서 하늘의 별을 올려다보는 총각
   ground(hG);for(const[x,z,s,k,c]of[[-3.7,-2.6,1.8,0,"#ffffff"],[-2.2,-5.2,1.6,2,"#d6ecff"],[4.9,-3.6,1.7,1,"#ffd9a0"],[-5.6,-5.2,1.7,1,"#d6ecff"],[.2,-8.5,1.5,0,"#e0ffe4"]])pine(S,x,hG(x,z)-.05,z,s,k,c);far(["#4a6488","#577396","#43597a"],-1.6,-15);
   const ch=choga(S);ch.G.position.set(2.0,hG(2.0,-2.4)-.04,-2.4);ch.G.rotation.y=-.3;ch.G.scale.setScalar(1.75);grass(hG,.9,2.4);stones(hG,1.7,7);
      const cam=camera([.3,1.7,11],[.15,2.0,-.6],29),HY=HZ(cam)-30,st=[205,128];
   await loop(async(t,n,G)=>{LOOK="CB";const{g}=villager("CB",{t,blink:0,smile:.6,head:[-.17+.015*wv(t),-.22,.03]});g.position.set(-.55,0,1.1);g.rotation.y=-.12;G.add(g);
    draw(S,r,{...NL,cam,look:[-.5,1.6,.8],ap:.06,pts:[{p:[-.85,.85,2.2],c:"#ffb060",i:2.2*(1+.06*wv(t,2)),r:.1},{p:[1.9,1.2,-.6],c:"#ffb060",i:1.6,r:.2}]});const lp=proj([-.99,.72,1.8],cam);
    await out(n,{},g=>skyAt(g,cam,HY,sh(t)),g=>{soft(st,120+14*wv(t),WARM,.85)(g);twinkle(g,st,46+14*wv(t),.85);glowAt(lp,64*(1+.05*wv(t,2)),"rgba(255,170,90,")(g)})})}

  if(q==="l5"){ // 고개 숙인 금옥 가까이
   ground(hG);for(const[x,z,s,k,c]of[[-3.0,-2.2,1.8,0,"#ffffff"],[-1.6,-5,1.6,2,"#d6ecff"],[2.9,-3.0,1.8,1,"#ffd9a0"],[4.6,-5,1.6,3,"#e0ffe4"],[.8,-7.5,1.6,0,"#e0ffe4"]])pine(S,x,hG(x,z)-.05,z,s,k,c);far(["#4a6488","#577396","#43597a"],-1.6,-15);grass(hG,.2,.9,16);
   const cam=camera([1.0,2.35,9.1],[.05,2.18,.6],27),HY=HZ(cam)-60;
   await loop(async(t,n,G)=>{LOOK="GA";const{g}=villager("GA",{t,blink:0,eye:"down",smile:.3,head:[.27+.014*wv(t),.06,.05]});g.position.set(0,0,1.1);g.rotation.y=.2;G.add(g);const pin=pinOf(g,Vx(0,2.9,1.4));
    draw(S,r,{...NL,cam,look:[0,2.1,1.3],key:[2,7,9],keyI:2.1,amb:.8,ap:.07,pts:[{p:[pin.x+.25,pin.y+.2,pin.z+.6],c:"#ffd27a",i:1.6,r:.1},{p:[.9,1.3,3.2],c:"#ffe2b8",i:1.5,r:.3}]});const pp=proj(pin.toArray(),cam);
    await out(n,{},g=>{skyAt(g,cam,HY,sh(t));moonAt(g,580,120,40,1)},g=>{glowAt(pp,84*(1+.12*wv(t,2)),"rgba(255,214,140,")(g);twinkle(g,pp,34,.7*(.5+.5*wv(t))**3)})})}

  if(q==="m4"){ // 달빛을 받으며 나란히 앉은 두 사람의 앞모습. 앞에서 보면 총각이 오른쪽이다
   const hh=(x,z)=>.06*Math.sin(x*1.1+z)-(1-ss(-5,-1.4,z))*2.2;ground(hh);for(const[x,z,s,c]of[[-6,-11,3.2,"#4f6a8e"],[-1,-13,3.6,"#5a7598"],[5,-11.5,3.3,"#4a6488"],[9,-14,3.8,"#577396"],[-10,-14,3.6,"#4a6488"]])ball(S,x,-3.4,z,s,c,[1.6,.9,.8],{n:9});
   {const b=add(S,lump(new T.SphereGeometry(1,48,32),.05,2.4),clay("#86837c",{n:2,bump:8}));b.scale.set(1.95,.4,.85);b.position.set(0,-.18,.1)}pine(S,-3.0,hh(-3,-1.3)-.05,-1.3,1.7,2,"#d6ecff");pine(S,3.3,hh(3.3,-1.5)-.05,-1.5,1.6,1,"#ffffff");grass(hh,1.1,2.0,20);stones(hh,1.0,6);
   const lamp=new T.Group();lamp.position.set(1.62,.27,.55);lamp.scale.setScalar(.8);S.add(lamp);const cam=camera([.1,1.9,8.0],[.1,1.5,-.2],31),HY=HZ(cam)-20;
   await loop(async(t,n,G)=>{const LG=new T.Group();lamp.add(LG);paperLamp(LG,t);let pin;for(const[k,x,a,hy]of[["GA",-.74,.1,.12],["CB",.74,-.1,-.12]]){LOOK=k;const{g}=villager(k,{t,blink:0,sit:true,smile:.7,head:[-.1+.012*wv(t,1,x),hy,x*.05]});g.position.set(x,.09,.1);g.rotation.y=a;g.scale.setScalar(.92);G.add(g);if(k==="CB"){const nv=clay("#efe3cc",{n:2.4,bump:7}),cr=clay("#fbe8cf",{bump:3});for(const s of[-1,1]){cap(g,[s*.2,.26,.08],[s*.52,.22,.42],.2,nv);cap(g,[s*.5,.19,.46],[s*.1,.14,.66],.165,nv);ball(g,s*-.14,.1,.74,.13,cr,[1.35,.8,.95])}ball(g,0,.3,.06,.38,nv,[1.05,.6,.9])}if(k==="GA")pin=pinOf(g,Vx(-.74,2.5,.4))}
    draw(S,r,{...NL,cam,look:[0,1.4,.3],key:[-3,8,8],keyI:2.1,ap:.05,pts:[{p:[1.6,.6,1.0],c:"#ffb060",i:2.4,r:.1},{p:[pin.x,pin.y+.2,pin.z+.6],c:"#ffd27a",i:1.1,r:.1}]});clear(LG);const lp=proj([1.62,.42,.45],cam),pp=proj(pin.toArray(),cam);
    await out(n,{},g=>skyAt(g,cam,HY,sh(t)),g=>{glowAt(lp,70*(1+.05*wv(t,2)),"rgba(255,170,90,")(g);glowAt(pp,48,"rgba(255,214,140,",.8)(g)})})}

  if(q==="m5"){ // m1이 끝난 자리에서 이어진다. 별빛은 월음산 쪽에, 초롱 불빛은 일광산 쪽에
   mtnMV();const lp=homeOn(),B0=Vx(MOONSIDE[0],MTN(...MOONSIDE)+.25,MOONSIDE[1]),e=ss(0,3.4,2.6),tg=[.3*e,3.0+.25*e,-1],cam=camera([.25*e,3.9+.1*e,18.5-1.4*e],tg,26),c0=camera([0,3.9,18.5],[0,3.0,-1],26);c0.updateMatrixWorld(true);const HY=HZ(c0)-30;
   const C=sway([[-3.6,7.1,-5,1.9,0,"#4c586f"],[.9,7.5,-6,2.2,1,"#465168"],[4.4,7.0,-5.4,1.9,2,"#4c586f"],[1.7,B0.y+.75,-.55,.62,0,"#3f495e"],[2.5,B0.y+.62,-.9,.55,1,"#48536a"],[1.1,B0.y+.6,-.85,.5,2,"#48536a"]],.05);
   await loop(async(t,n,G)=>{C.forEach(f=>f(t));const LG=new T.Group();lp.add(LG);paperLamp(LG,t);light(G,Vx(B0.x,B0.y,B0.z+.12));draw(S,r,{...LT,cam,look:tg,at:[0,1,-1],...litM,key:[-2,10,3],pts:[{p:[lp.position.x,lp.position.y+.15,lp.position.z+.3],c:"#ffb060",i:1.3,r:.1},{p:[B0.x,B0.y+.15,B0.z+.75],c:"#ffd27a",i:1.8}]});clear(LG);
    const s2=proj(B0.toArray(),cam),l2=proj(lp.position.toArray(),cam);await out(n,{},g=>skyAt(g,cam,HY,sh(t)),g=>{glowAt(l2,34*(1+.1*wv(t,2)),"rgba(255,170,90,")(g);soft(s2,110*(1+.1*wv(t,1)),WARM,.8)(g)})})}

  if(q==="m6"){ // 산을 내려다보며 크게 뭉친 먹구름 (옥황상제의 노여움). 달이 가려지고 구름 속이 두 번 은은하게 밝아진다
   mtnMV();const lp=homeOn(),st=Vx(MOONSIDE[0],MTN(...MOONSIDE)+.25,MOONSIDE[1]);light(S,st);
   const C=sway([[0,6.3,-1.6,2.5,1,"#3d475d"],[-2.7,6.0,-2,2.1,0,"#465168"],[2.8,6.1,-2.1,2.1,2,"#465168"],[-1.2,7.5,-2.6,2.7,2,"#384257"],[1.6,7.7,-2.8,2.7,0,"#384257"],[0,8.9,-3.4,2.9,1,"#323c50"],[-4.9,7.2,-3.6,2.2,1,"#3d475d"],[5.0,7.4,-3.8,2.2,0,"#3d475d"],[-.9,5.35,-1,1.3,2,"#505c74"],[1.3,5.3,-1.1,1.3,0,"#505c74"]],.1),cam=camera([.9,3.4,17.5],[.1,5.0,-1],29),HY=HZ(cam)+30;
   await loop(async(t,n,G)=>{C.forEach(f=>f(t));const LG=new T.Group();lp.add(LG);paperLamp(LG,t);const b=(.5-.5*wv(t,1,Math.PI/2))**2,b2=(.5+.5*wv(t,1,Math.PI/2))**2;
    draw(S,r,{...NL,cam,look:[.1,4.6,-1],key:[4,9,-7],keyC:"#cfdcf5",keyI:1.9,amb:.5,ap:.03,pts:[{p:[-1.5,6.4,.9],c:"#b9ccff",i:2+11*b,r:.7},{p:[1.9,6.6,.8],c:"#d6c8ff",i:1+8*b2,r:.7}]});clear(LG);
    const a=proj([-1.4,6.3,-1],cam),c=proj([1.9,6.6,-1],cam),l2=proj(lp.position.toArray(),cam),s2=proj(st.toArray(),cam);await out(n,{},g=>{skyAt(g,cam,HY,sh(t));moonAt(g,600,150,54,1)},g=>{soft(a,260,"176,198,250",.08+.26*b)(g);soft(c,240,"196,186,250",.05+.2*b2)(g);glowAt(l2,34*(1+.1*wv(t,2)),"rgba(255,170,90,")(g);soft(s2,80*(1+.1*wv(t)),WARM,.8)(g)})})}

  if(q==="n4"){ // 하나인 산 위로 낮게 내려앉은 먹구름. 구름 속이 은은하게 밝아진다
   mountain(30,34,-.5,1300,1480);forestMV((x,z)=>Math.hypot(x,z-1.2)>.9);far(["#46597a","#506486","#41536f"],-3.6,-22);const star=Vx(1.9,MTN(1.9,-.6)+.25,-.6);light(S,star);
   const C=sway([[-2.8,5.2,-2.4,1.9,0,"#4a566e"],[.6,5.5,-2.8,2.3,1,"#434e66"],[3.8,5.2,-2.6,1.9,2,"#4c5870"],[-5.6,5.9,-4,2.2,1,"#3f4a61"],[6.4,6.0,-4.4,2.2,0,"#3f4a61"],[-1.0,6.7,-4,2.7,2,"#384359"],[2.6,6.9,-4.4,2.7,0,"#384359"],[-3.6,7.4,-5,2.8,1,"#333d52"]],.09),cam=camera([-1.2,2.3,14.5],[.1,3.5,-1],30);
   await loop(async(t,n,G)=>{C.forEach(f=>f(t));const b=(.5-.5*wv(t,1,Math.PI/2))**2;draw(S,r,{...NL,cam,look:[.1,3,-1],key:[-4,9,4],keyC:"#ccd6ec",keyI:1.6,skyI:1.3,ap:.03,pts:[{p:[.7,4.5,-.6],c:"#cfdcff",i:2+13*b,r:.8},{p:[star.x,star.y+.2,star.z+.6],c:"#ffd27a",i:1.4}]});
    const sp=proj(star.toArray(),cam),cp=proj([.7,5.1,-2],cam);await out(n,{sat:.95},rainSky,g=>{soft(cp,330,"190,208,250",.1+.3*b)(g);glowAt(sp,70*(1+.12*wv(t,2)),"rgba(255,214,140,")(g);rainL(g,t,.24)})})}

  if(q==="n6"||q==="n5"){ // n6 둘로 갈라진 산을 비스듬히 내려다본다. n5 움츠린 꼬마 번개
   mountain(30,34,-.5,1300,1480);forestMV((x,z)=>Math.hypot(x,z-1.2)>(q==="n5"?1.5:.9));far(["#46597a","#506486","#41536f"],-3.6,-22);const near=q==="n5";
   const C=sway([[-5.4,6.2,-5,1.8,0,"#66738c"],[5.6,6.5,-5.4,1.9,2,"#68758e"],[.4,7.4,-8,1.8,1,"#5a6680"]],.08),star=Vx(1.9,MTN(1.9,-.6)+.25,-.6);light(S,star);const B0=boltAt(.55,.08,{},1.05),bp=B0.p;clear(B0.g);
   const cam=near?camera([bp.x+.55,bp.y+1.25,bp.z+4.6],[bp.x+.02,bp.y+.72,bp.z],27):camera([-3.6,5.6,12.6],[.1,1.75,-.6],27),HY=HZ(cam)-30;
   await loop(async(t,n,G)=>{C.forEach(f=>f(t));const u=t/3,s2=1.25*(ss(.12,.42,u)-ss(.62,.92,u));const B=boltAt(.55,.08,{sh:s2},1.05);B.g.rotation.y=near?.05:-.12;
    draw(S,r,{...NL,cam,look:near?[bp.x,bp.y+.7,bp.z]:[0,1.8,-.4],key:[-4,9,4],keyC:"#ccd6ec",keyI:2.0,skyI:1.45,amb:.65,ap:near?.03:.03,pts:[{p:[bp.x+.3,bp.y+1.2,bp.z+1.5],c:"#ffe6b4",i:1.6},{p:[star.x,star.y+.2,star.z+.6],c:"#ffd27a",i:1.4}]});
    const sp=proj(star.toArray(),cam),gp=proj([bp.x,bp.y+.65,bp.z],cam);await out(n,{},g=>skyAt(g,cam,HY,sh(t),.7),g=>{soft(gp,near?330:120,"255,228,150",near?.12:.3)(g);glowAt(sp,60*(1+.12*wv(t,2)),"rgba(255,214,140,")(g);rainL(g,t,near?.12:.1)});clear(B.g)})}

  if(q==="o4"){ // 밤바다 위에 맺힌 물방울 하나 (용왕)
   const C=sway([[-4.6,6.2,2,1.9,0,"#5f6e8c"],[4.4,6.9,1,2.0,1,"#56647f"],[-.4,8.2,0,2.2,2,"#4c5972"]],.08),cam=camera([0,1.7,22],[0,2.2,6],31),HY=HZ(cam)-10;
   await loop(async(t,n,G)=>{C.forEach(f=>f(t));seaPlane(t,G);const p=Vx(0,2.15+.09*wv(t),14);drop(p,.95,G,1);for(const[x,y,z,s,f]of[[-1.5,1.3,14,.13,1],[1.6,1.6,13.6,.17,2.4],[1.15,3.6,13.8,.1,4],[-1.35,3.2,13.6,.12,5]])drop(Vx(x,y+.1*wv(t,1,f),z),s,G,1);
    draw(S,r,{...NL,cam,look:p.toArray(),at:[0,1,12],ap:.06,pts:[{p:[-.7,3.6,16],c:"#dfeaff",i:3},{p:[0,.6,15],c:"#7fd0e0",i:2}]});const pp=proj(p.toArray(),cam);
    await out(n,{},g=>{skyAt(g,cam,HY,sh(t));moonAt(g,150,150,44,1)},g=>{soft(pp,330,"150,215,235",.24+.05*wv(t))(g);twinkle(g,[pp[0]-44,pp[1]-52],40,.8*(.5+.5*wv(t))**3)})})}

  if(q==="o5"||q==="o6"||q==="o7"){mountain(30,22,-1.5,1300,960);const{g,tip}=boltAt(.6,-.3);g.rotation.y=.35;S.updateMatrixWorld(true);const R0=.021,dp=g.localToWorld(Vx(tip.x,tip.y+.03,tip.z));
   forestMV((x,z)=>Math.hypot(x-dp.x,z-dp.z)>1.0&&!(z>dp.z&&Math.abs(x-.15)<.75)&&!(q==="o5"&&Math.hypot(x-.6,z-4.2)<1.1));far(["#4a6488","#577396","#43597a"],-3.4,-22);const tp=temple(),C=sway([[-5.6,6.5,-6,1.5,0,"#8592aa"],[5.4,6.7,-6.5,1.6,1,"#8592aa"]],.08);
   const cam=q==="o5"?camera([tp.x-1.15,tp.y+.62,tp.z+2.5],[tp.x-.02,tp.y+.36,tp.z],30):q==="o6"?camera([dp.x+.5,dp.y+.3,dp.z+2.05],[dp.x-.17,dp.y+.33,dp.z],32):camera([-1.7,3.7,13.2],[.1,1.35,.4],27),HY=HZ(cam)-30,look=q==="o5"?[tp.x,tp.y+.3,tp.z+.2]:q==="o6"?dp.toArray():[0,1.4,1];
   await loop(async(t,n,G)=>{C.forEach(f=>f(t));flowAt(t);seaPlane(t,G);const sp=Math.exp(-(((t/3-.5)/.09)**2)),fl=1+.1*wv(t,4)+.06*wv(t,7,1);drop(dp,R0,G,1+1.4*sp);
    draw(S,r,{...NL,cam,look,ap:q==="o6"?.01:q==="o5"?.015:.03,pts:[{p:[tp.x-.1,tp.y+.4,tp.z+.5],c:"#ffb060",i:2.2*fl},{p:[dp.x+.1,dp.y+.25,dp.z+.3],c:"#dfeaff",i:.5}]});const hp=proj([tp.x,tp.y+.15,tp.z],cam),pp=proj(dp.toArray(),cam);
    await out(n,{},g=>{skyAt(g,cam,HY,sh(t));if(q!=="o6")moonAt(g,q==="o5"?150:560,q==="o5"?120:110,42,1)},g=>{if(q!=="o6")glowAt(hp,(q==="o5"?120:40)*fl,"rgba(255,170,90,",.8)(g);if(q==="o6"){glowAt([pp[0]-6,pp[1]-6],26*(1+.8*sp),"rgba(225,240,255,",.8)(g);twinkle(g,[pp[0]-6,pp[1]-7],36*sp,.9*sp)}})})}
 }
}
