// scene.js 복사본의 끝에 붙는다. AI가 쓴 장면(CUTS)을 품질 기준에 맞는 빛, 질감, 카메라로 그린다
// 시간대 값은 scene.js의 DAY와 SOFT를 따른다(품질기준 3장)
const KEEP={};
// 허리 숙이기: 치마와 발은 세워 두고 허리 위만 굽힌다
function bend(B,a){const at=(y,z)=>{const k=a*ss(1.0,1.7,y),c=Math.cos(k),s=Math.sin(k),h=y-1.15;return y>1?[1.15+h*c-z*s,h*s+z*c,k]:[y,z,0]};
 for(const m of B.children){if(m.isMesh&&!m.position.lengthSq()&&Math.abs(m.quaternion.w)>.9999){const v=m.geometry.attributes.position;for(let i=0;i<v.count;i++){const[y,z]=at(v.getY(i),v.getZ(i));v.setY(i,y);v.setZ(i,z)}v.needsUpdate=true;m.geometry.computeVertexNormals()}else{const[y,z,k]=at(m.position.y,m.position.z);m.position.y=y;m.position.z=z;m.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(Vx(1,0,0),k))}}}
const veilM=(c,a)=>new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:{c:{value:new T.Color(c)},a:{value:a}},vertexShader:"varying vec3 n;varying vec3 v;varying float h;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);h=position.y;gl_Position=projectionMatrix*p;}",fragmentShader:"uniform vec3 c;uniform float a;varying vec3 n;varying vec3 v;varying float h;void main(){float e=pow(1.-abs(dot(normalize(n),normalize(v))),1.6);gl_FragColor=vec4(c,a*(.4+1.1*pow(e,.8))*smoothstep(0.,.42,abs(dot(normalize(n),normalize(v))))*(1.-.35*h));\n#include <colorspace_fragment>\n}"});
const ringT=(()=>{const c=document.createElement("canvas");c.width=c.height=512;const g=c.getContext("2d"),l=g.createRadialGradient(256,256,0,256,256,256);l.addColorStop(0,"rgba(255,255,255,.35)");l.addColorStop(.7,"rgba(255,255,255,.45)");l.addColorStop(.86,"rgba(255,255,255,1)");l.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=l;g.fillRect(0,0,512,512);return new T.CanvasTexture(c)})();
const soften=D=>({...D,key:[D.key[0]*.8,D.key[1]+2.2,D.key[2]+1],keyC:cmix(D.keyC,"#fff0e2",.45),keyI:D.keyI*.6,skyC:cmix(D.skyC,"#f3e9ee",.35),skyI:D.skyI*1.55,amb:D.amb*1.3,ambC:cmix(D.ambC,"#ffe2d6",.35)});
const TIMES={"오후":soften(DAY[1]),"늦은 오후":soften(DAY[2]),"노을":soften(DAY[3]),"어스름":{...soften(DAY[4]),top:"#34467c",mid:"#8a86b8",low:"#f3b9a0",halo:0},"밤":{...LT,bloom:.16,night:1}};
if(q?.[0]==="z"){
 const C=CUTS[q],S=new T.Scene(),r=rig(S,{size:9,pts:3}),D=TIMES[C.time],ask=new URLSearchParams(location.search).get("meta");seed=71;
 if(!D.night&&C.fog)S.fog=new T.Fog(cmix(D.low,D.mid,.5),10,C.time==="노을"?52:42);
 let GY=()=>0;const STONE=["#a49c90","#8f8a84","#b3a78f","#7f8180"];
 // 땅. road(z)는 길 가운데의 x
 const ground=({road=null,grass="#647650",light="#a19f62",f=(x,z)=>.05*Math.sin(x*1.2+z)+.03*Math.max(0,-z-4)}={})=>{GY=f;const A=new T.Color(grass),B=new T.Color(light),P=new T.Color("#dcc79b"),e=(x,z)=>road?1-ss(.55,.85,Math.abs(x-road(z))):0;add(S,grid(200,240,(u,v)=>{const x=(u-.5)*36,z=9-v*30;return[[x,f(x,z)-.05*e(x,z),z],u*9,v*8]},(u,v,p)=>A.clone().lerp(B,.5+.5*Math.sin(p[0]*.8+p[2]*.6)).lerp(P,.92*e(p[0],p[2]))),clay("#ffffff",{vc:true,n:2,bump:3,two:true}))};
 const hills=(cs=["#6f7690","#646d88","#7f8096"],y=-2)=>{for(let i=0;i<9;i++){const b=add(S,lump(new T.SphereGeometry(1,60,40),.02,3),clay(cs[i%cs.length],{n:2,bump:2}));b.scale.set(6.5+(i%3)*1.4,5+(i*7%4)*.8,3);b.position.set(-20+i*5,y,-24-(i%2)*3)}};
 const rock=(x,z,s=.3)=>{const y=GY(x,z),b=add(S,lump(new T.SphereGeometry(s,30,22),.07,2.6/s),clay(STONE[Math.floor(rnd()*4)],{n:1.4,bump:5}));b.scale.set(1.25,.68,.95);b.position.set(x,y+s*.25,z);b.rotation.y=rnd()*6};
 const tree=(x,z,s=2.5,k=0)=>pine(S,x,GY(x,z)-.05,z,s,k);
 const grass=(n=40,keep=1.6)=>{for(let i=0;i<n;i++){const x=(rnd()-.5)*9,z=3.8-rnd()*5;if(Math.abs(x)>keep)tuft(S,x,GY(x,z),z,1.05,["#7d8c52","#94a063","#6b7a48"][i%3])}};
 const house=(x,z,{ry=0,s=1.6,lit=false}={})=>{const h=new T.Group();h.position.set(x,GY(x,z),z);h.rotation.y=ry;h.scale.setScalar(s);S.add(h);hanok(h,{lit});return h};
 const perch=(x,y,z,dir=1)=>{const m=clay("#7a4a32",{n:3,bump:5}),L=(a,w)=>taper(S,a,w,m,{rad:16,n:40,shape:(t,b)=>.06*Math.sin(b*4+t*9)}),pt=u=>[x+dir*(2.6-3.6*u),y+.6*(1-u)**2+.1*u*u,z-.3*(1-u)];L([0,.25,.5,.75,1].map(pt),t=>.1*(1-.72*t));for(const[u,ex,ey,ez,w]of[[.2,.1,.5,-.2,.46],[.48,-.05,.42,-.25,.36],[.99,-.12,.03,.0,.3]]){const a=pt(u),e=add(S,padG(Math.floor(rnd()*4)),clay("#5f8a3c",{n:3,bump:5}));e.position.set(a[0]+dir*ex,a[1]+ey,a[2]+ez);e.scale.set(w*1.3,w*.75,w)}};
 // 절, 석탑, 석등, 연등 줄: 장산 1~4장과 같은 것
 const temple=(x,z,{ry=0,s=1.6,lit=true}={})=>{const h=new T.Group();h.position.set(x,GY(x,z)-.02,z);h.rotation.y=ry;h.scale.setScalar(s);S.add(h);hanok(h,{lit,temple:true});return h},tower=(x,z,s=.85)=>pagoda(S,x,GY(x,z)-.02,z,s),stoneLantern=(x,z,s=.98)=>stoneLamp(S,x,GY(x,z)-.02,z,s,2),lanterns=(A,B,n=5)=>lotusRow(S,A,B,n,1);
 // 통과한 소품. 크기는 실제 높이로 맞춰서 사람과의 비율이 어긋나지 않게 한다
 const prop=(name,[x,up,z],ry=0)=>{const P=PROPS[name];if(!P)throw new Error("없는 소품: "+name);const g=P.make(),b=new T.Box3().setFromObject(g),k=P.h/Math.max(.01,b.max.y-Math.min(0,b.min.y)),h=new T.Group();h.add(g);h.scale.setScalar(k);h.position.set(x,(up===null?0:GY(x,z)+up),z);h.rotation.y=ry;S.add(h);return h};
 C.setup({S,ground,hills,rock,tree,grass,house,temple,tower,stoneLantern,lanterns,prop,perch});
 const end=C.sec+(C.loop?3:0),E=x=>x*x*x*(x*(6*x-15)+10);
 await film(q,0,end,async(t,n)=>{const G=new T.Group();S.add(G);const lights=[],faces=[],shine=[];
  // move: a초부터 b초까지 0에서 1로 부드럽게. wave: 3초마다 처음과 이어지는 흔들림(n은 정수)
  const move=(a,b)=>E(Math.min(1,Math.max(0,(t-a)/(b-a)))),wave=(n=1,ph=0)=>Math.sin(TAU*Math.round(n)*t/3+ph),blink=(...at)=>Math.max(0,...at.map(a=>1-Math.abs(t-a)/.1));
  const who=(name,[x,up,z],ry,o={},sc=1)=>{const kid=name==="novice",m=kid?novice({t,...o}):null,g=kid?m.g:robed(name,{t,...o,bow:0}),h=new T.Group();if(!kid&&o.bow)bend(g.children[0],o.bow);h.add(g);h.position.set(x,GY(x,z)+up,z);h.rotation.y=ry;h.scale.setScalar(sc);G.add(h);h.updateMatrixWorld(true);
   const H=g.children[0].children.find(c=>c.isGroup);if(H)faces.push({name,H});if(kid)h.hand=m.e;return h};
  const light=(p,c="#ffc870",i=10,rr=.3)=>{if(lights.length<2)lights.push({p,c,i,r:rr})},glowAt=(p,c="#ffd98c",size=1,a=.5)=>shine.push([p,c,size,a]);
  // 둥근 빛의 막과 바닥의 빛 둘레
  const veil=([x,z],R=3,H=3,c="#ffd98c",a=.4)=>{const m=new T.Mesh(new T.SphereGeometry(1,64,32,0,TAU,0,Math.PI/2),veilM(c,a));m.position.set(x,GY(x,z),z);m.scale.set(R,H,R);m.renderOrder=3;G.add(m);const p=new T.Mesh(new T.PlaneGeometry(2.3*R,2.3*R),new T.MeshBasicMaterial({map:ringT,color:c,transparent:true,opacity:a,depthWrite:false,toneMapped:false,fog:false}));p.rotation.x=-Math.PI/2;p.position.set(x,GY(x,z+R)+.07,z);p.renderOrder=2;G.add(p)};
  const k=C.cam,m=E(Math.min(1,Math.max(0,(t-k.start)/Math.max(.01,Math.min(k.end,C.sec)-k.start)))),mv3=(a,b)=>a.map((v,i)=>mix(v,b[i],m)),look=mv3(k.from.look,k.to.look),cam=camera(mv3(k.from.pos,k.to.pos),look,mix(k.from.fov,k.to.fov,m));cam.updateMatrixWorld(true);
  C.act({S,G,t,move,wave,blink,who,light,glowAt,veil,ember:(p,h=.7)=>ember(G,Vx(...p),h,cam,t),fire:(p,s=.5,ph=0)=>flame(G,...p,s,"#ff8a1e","#f5520c",t,ph),puppet:(name,[x,up,z],ry,o={},sc=1)=>{const h=new T.Group();h.add(CAST[name]({t,wave,move,...o}));h.position.set(x,up===null?0:GY(x,z)+up,z);h.rotation.y=ry;h.scale.setScalar(sc);G.add(h);return h}});
  // 얼굴 보조광: 카메라 쪽을 보는 얼굴들의 앞에 둔다
  const seen=faces.map(f=>{const c=f.H.localToWorld(Vx(0,-.02,.72)),d=f.H.localToWorld(Vx(0,-.02,1.72)).sub(c).normalize(),v=cam.position.clone().sub(c).normalize();return{...f,c,d,dot:d.dot(v)}}).filter(f=>f.dot>.25);
  const lead=seen.filter(f=>f.name===C.lead),fs=lead.length?lead:seen,mid=fs.reduce((a,f)=>a.add(f.c),Vx()).divideScalar(fs.length||1),to=cam.position.clone().sub(mid).normalize(),fp=mid.clone().addScaledVector(to,2.4).add(Vx(0,.5,0));
  const pts=[...lights,OFF,OFF].slice(0,2);pts.push(fs.length&&C.face>0?{p:fp.toArray(),c:"#ffe6d2",i:C.face,r:.8}:OFF);
  draw(S,r,{...D,cam,look,at:[0,1.2,-1],ap:C.blur,pts});
  await out(n,{bloom:D.bloom},g=>{D.night?night(g,C.moon?[W*C.moon[0],H0*C.moon[1],W*.05]:null,t*Math.PI/3):daysky(g,D,cam)},g=>{g.globalCompositeOperation="screen";for(const[p,c,s,a]of shine){const[x,y]=proj(p,cam),R=W*.3*s,l=g.createRadialGradient(x,y,0,x,y,R),co="#"+new T.Color(c).getHexString();l.addColorStop(0,co);l.addColorStop(.45,co+"66");l.addColorStop(1,co+"00");g.globalAlpha=Math.min(1,Math.max(0,a));g.fillStyle=l;g.fillRect(0,0,W,H0)}g.globalAlpha=1;g.globalCompositeOperation="source-over"});
  // 정지 그림에는 얼굴 자리를 함께 적어 밝기와 잘림을 잰다
  if(ask){const P=v=>{const[x,y]=proj(v.toArray(),cam);return[x/W,y/H0]};await fetch("/save?n="+n.replace(".jpg",".json"),{method:"POST",body:JSON.stringify(seen.map(f=>({name:f.name,pts:[[0,.0],[-.13,-.1],[.13,-.1],[-.2,-.02],[.2,-.02]].map(([x,y])=>P(f.H.localToWorld(Vx(x,y,.72)))),box:[[-.85,0],[.85,0],[0,.85],[0,-.8]].map(([x,y])=>P(f.H.localToWorld(Vx(x,y,0))))})))})}
  clear(G)})}
// 인형 시험대: 원본 그림과 비교할 앞, 옆, 뒤 모습과 동작들을 그린다
if(q==="y1"){const L=PUPPET.shots,keep=still.split(",").map(Number);for(const i of keep){const[ry,o]=L[i],S=new T.Scene(),r=rig(S,{size:4,pts:3}),cam=camera([0,1.75,8.2],[0,1.05,0],20),h=new T.Group(),t=o.t??.5;h.add(CAST[PUPPET.name]({t,wave:(n=1,ph=0)=>Math.sin(TAU*n*t/3+ph),move:()=>1,...o}));h.rotation.y=ry;S.add(h);
 const f=new T.Mesh(new T.PlaneGeometry(40,40),new T.ShadowMaterial({opacity:.22}));f.rotation.x=-Math.PI/2;f.receiveShadow=true;S.add(f);
 draw(S,r,{at:[0,1,0],key:[-4,8,7],keyC:"#fff3e0",keyI:2.1,skyC:"#f4f8ff",skyI:1.7,amb:.75,ambC:"#fff0e4",pts:[OFF,OFF,OFF],cam,look:[0,1.05,0]});await out(`y1-${i}.jpg`,{bloom:0},g=>{g.fillStyle="#fffdf8";g.fillRect(0,0,W,H0)})}}
