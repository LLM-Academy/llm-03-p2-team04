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
 // woods 0~1: 산을 덮는 숲의 굵기와 촘촘함. 0이면 매끈한 능선. face: 앞에 선 사람들의 x. 그 뒤의 숲은 낮고 잔잔하게 둔다
 const hills=(cs=["#6f7690","#646d88","#7f8096"],y=-2,{woods=0,face=[],leaf="#5f7d52"}={})=>{const hash=i=>{const v=Math.sin(i*127.1)*43758.5453;return v-Math.floor(v)};for(let i=0;i<9;i++){const b=add(S,lump(new T.SphereGeometry(1,60,40),.02,3),clay(cs[i%cs.length],{n:2,bump:2}));b.scale.set(6.5+(i%3)*1.4,5+(i*7%4)*.8,3);b.position.set(-20+i*5,y,-24-(i%2)*3);b.userData.hill=true;
  if(woods>0){const N=420,m=new T.InstancedMesh(lump(new T.SphereGeometry(1,20,14),.05,1.6),clay("#ffffff",{n:1.2,bump:2}),N),o=new T.Object3D(),base=new T.Color(cmix(cs[i%cs.length],leaf,.3+.4*woods));
   // 산 앞면을 고르게 덮고, woods가 클수록 나무 덩어리가 더 도드라진다
   for(let j=0;j<N;j++){const k=i*500+j,Y=Math.min(.99,-.15+1.13*(j+.5)/N+.07*(hash(k+.5)-.5)),w=Math.PI*((j*.618034+.3*hash(k))%1),R=Math.sqrt(1-Y*Y),X=R*Math.cos(w),Z=R*Math.sin(w),wx=b.position.x+X*b.scale.x,calm=face.some(f=>Math.abs(wx-f*3.3)<2.6),r=(.5+.75*hash(k+.7)**2)*(calm?.8:1),sink=r*(calm?.8:.72-.45*woods);
    o.position.set(wx-X*sink,y+Y*b.scale.y-Y*sink,b.position.z+Z*b.scale.z-Z*sink);o.scale.set(r*1.08,r*.95,r);o.updateMatrix();m.setMatrixAt(j,o.matrix);m.setColorAt(j,base.clone().multiplyScalar(calm?1:.92+.16*hash(k+.9)))}
   m.receiveShadow=true;m.castShadow=false;m.frustumCulled=false;m.userData.hill=true;S.add(m)}}};
 const rock=(x,z,s=.3)=>{const y=GY(x,z),b=add(S,lump(new T.SphereGeometry(s,30,22),.07,2.6/s),clay(STONE[Math.floor(rnd()*4)],{n:1.4,bump:5}));b.scale.set(1.25,.68,.95);b.position.set(x,y+s*.25,z);b.rotation.y=rnd()*6};
 const pines=[],tree=(x,z,s=2.5,k=0)=>{const g=pine(S,x,GY(x,z)-.05,z,s,k);pines.push([x,GY(x,z)+s,z,z<-3]);return g};
 // 큰 산: 땅과 산을 한 장의 지형으로 잇고 비탈에 소나무를 한 그루씩 심는다. 황령산 2장의 방식. ground 대신 부른다
 // peaks: [[x, z, 높이, 반지름, 뾰족함 1.1~2.2(작을수록 뾰족)],...], road: [[x,z],...], face: 앞에 선 사람들의 x(그 뒤에는 나무를 심지 않음), keep: [[x,z,반지름],...] 비워 둘 곳
 const mountain=({peaks,road=null,grass:g0="#456b3c",light="#8fb05a",haze="#94b0c8",ridge=.26,trees=78,size=.72,rocks=10,face=[],keep=[],leaf=["#ffffff","#f3ffe6","#ffe9bf","#e6ffe0"]})=>{
  const low=(x,z)=>.05*Math.sin(x*1.2+z)+.03*Math.sin(z*1.7-x*.6);
  // 봉우리에서 능선 몇 줄이 흘러내리게 방향마다 반지름을 다르게 한다
  const H=(x,z)=>{let h=0;peaks.forEach(([a,b,c,r,p=1.7],i)=>{const dx=x-a,dz=z-b,th=Math.atan2(dz,dx),q=Math.hypot(dx,dz),w=r*(1+ridge*ss(.1*r,.9*r,q)*(Math.sin(3*th+i*2.1)+.6*Math.sin(5*th+i*1.3+.5))),d=q/w;h=Math.log(Math.exp(h*2.4)+Math.exp(2.4*c*Math.exp(-(Math.sqrt(d*d+.012)**p)*.95)))/2.4});return h-Math.log(1+peaks.length)/2.4+low(x,z)};GY=H;
  const RP=road?new T.CatmullRomCurve3(road.map(a=>Vx(a[0],0,a[1]))).getSpacedPoints(160):[],near=(x,z)=>{let d=99;for(const r of RP){const e=(r.x-x)**2+(r.z-z)**2;if(e<d)d=e}return Math.sqrt(d)};
  // 길은 멀어질수록 좁아진다. 0이면 길, 1이면 풀밭
  const way=(x,z)=>{let d=99,j=0;for(let i=0;i<RP.length;i++){const e=(RP[i].x-x)**2+(RP[i].z-z)**2;if(e<d){d=e;j=i}}const w=.27-.14*j/RP.length;return ss(w-.035,w+.035,Math.sqrt(d))};
  const geo=new T.PlaneGeometry(28,27,700,680);geo.rotateX(-Math.PI/2);geo.translate(0,0,-5.5);const p=geo.attributes.position,n=p.count,col=new Float32Array(n*3),msk=new Float32Array(n*3),A=new T.Color(g0),B=new T.Color(light),P=new T.Color("#e0c795"),Z=new T.Color(haze),c=new T.Color();
  for(let i=0;i<n;i++){const x=p.getX(i),z=p.getZ(i),h=H(x,z),e=road?way(x,z):1,up=H(x+.35,z)+H(x-.35,z)+H(x,z+.35)+H(x,z-.35)-4*h;p.setY(i,h-(1-e)*.05);
   // 능선은 밝게, 골짜기는 짙게, 멀수록 옅고 푸르게
   c.copy(A).lerp(B,Math.min(1,Math.max(0,.4+.2*Math.sin(x*.9+z*.6+1)-up*3.4+.05*h))).lerp(P,1-e).lerp(Z,.62*(1-ss(-19,-7,z)));col.set([c.r,c.g,c.b],i*3);msk.fill(h>.7&&z<-2?1:0,i*3,i*3+3)}
  geo.setAttribute("color",new T.BufferAttribute(col,3));geo.computeVertexNormals();const m=add(S,geo,clay("#ffffff",{vc:true,n:9,bump:2.2}));m.userData.mask=new T.BufferAttribute(msk,3);
  const at=[],hash=i=>{const v=Math.sin(i*91.7+4.1)*43758.5453;return v-Math.floor(v)};
  for(let i=0,k=0;i<4000&&k<trees;i++){const z=-1.5-15*hash(i*3),x=(hash(i*3+1)-.5)*(3+(10-z)*.72),wide=(10.4-z)/10.4,h=H(x,z),s=size*(.75+.55*hash(i*3+2));
   if(near(x,z)<.6||near(x,z-.9)<.45||near(x,z-1.7)<.35||peaks.some(q=>Math.hypot(q[0]-x,q[1]-z)<.2*q[3]&&q[2]>2.4)||face.some(f=>Math.abs(x-f*wide)<1.15*wide)||keep.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2])||at.some(q=>Math.hypot(q[0]-x,q[1]-z)<.62*(q[2]+s)))continue;
   at.push([x,z,s]);pine(S,x,h-.04,z,s,k,cmix(leaf[k%leaf.length],haze,.45*(1-ss(-18,-8,z))).getStyle());pines.push([x,h+s,z,h>.7]);k++}
  for(let i=0,k=0;i<600&&k<rocks;i++){const q=peaks[i%peaks.length],a=TAU*hash(i+900),r=q[3]*(.25+.8*hash(i+1300)),x=q[0]+Math.cos(a)*r,z=q[1]+Math.abs(Math.sin(a))*r;if(near(x,z)<.5||z>1||keep.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+1)||H(x,z)>.32*q[2]||at.some(t=>Math.hypot(t[0]-x,t[1]-z)<.5))continue;rock(x,z,.13+.16*hash(i+1700));k++}
  return H};
 const grass=(n=40,keep=1.6)=>{for(let i=0;i<n;i++){const x=(rnd()-.5)*9,z=3.8-rnd()*5;if(Math.abs(x)>keep)tuft(S,x,GY(x,z),z,1.05,["#7d8c52","#94a063","#6b7a48"][i%3])}};
 const house=(x,z,{ry=0,s=1.6,lit=false}={})=>{const h=new T.Group();h.position.set(x,GY(x,z),z);h.rotation.y=ry;h.scale.setScalar(s);S.add(h);hanok(h,{lit});return h};
 const perch=(x,y,z,dir=1)=>{const m=clay("#7a4a32",{n:3,bump:5}),L=(a,w)=>taper(S,a,w,m,{rad:16,n:40,shape:(t,b)=>.06*Math.sin(b*4+t*9)}),pt=u=>[x+dir*(2.6-3.6*u),y+.6*(1-u)**2+.1*u*u,z-.3*(1-u)];L([0,.25,.5,.75,1].map(pt),t=>.1*(1-.72*t));for(const[u,ex,ey,ez,w]of[[.2,.1,.5,-.2,.46],[.48,-.05,.42,-.25,.36],[.99,-.12,.03,.0,.3]]){const a=pt(u),e=add(S,padG(Math.floor(rnd()*4)),clay("#5f8a3c",{n:3,bump:5}));e.position.set(a[0]+dir*ex,a[1]+ey,a[2]+ez);e.scale.set(w*1.3,w*.75,w)}};
 // 절, 석탑, 석등, 연등 줄: 장산 1~4장과 같은 것
 const temple=(x,z,{ry=0,s=1.6,lit=true}={})=>{const h=new T.Group();h.position.set(x,GY(x,z)-.02,z);h.rotation.y=ry;h.scale.setScalar(s);S.add(h);hanok(h,{lit,temple:true});return h},tower=(x,z,s=.85)=>pagoda(S,x,GY(x,z)-.02,z,s),stoneLantern=(x,z,s=.98)=>stoneLamp(S,x,GY(x,z)-.02,z,s,2),lanterns=(A,B,n=5)=>lotusRow(S,A,B,n,1);
 // 통과한 소품. 크기는 실제 높이로 맞춰서 사람과의 비율이 어긋나지 않게 한다
 const prop=(name,[x,up,z],ry=0)=>{const P=PROPS[name];if(!P)throw new Error("없는 소품: "+name);const g=P.make(),b=new T.Box3().setFromObject(g),k=P.h/Math.max(.01,b.max.y-Math.min(0,b.min.y)),h=new T.Group();h.add(g);h.scale.setScalar(k);h.position.set(x,(up===null?0:GY(x,z)+up),z);h.rotation.y=ry;S.add(h);return h};
 C.setup({S,ground,mountain,hills,rock,tree,grass,house,temple,tower,stoneLantern,lanterns,prop,perch});
 const end=C.sec+(C.loop?3:0),E=x=>x*x*x*(x*(6*x-15)+10);
 await film(q,0,end,async(t,n)=>{const G=new T.Group();S.add(G);const lights=[],faces=[],shine=[];
  // move: a초부터 b초까지 0에서 1로 부드럽게. wave: 3초마다 처음과 이어지는 흔들림(n은 정수)
  const move=(a,b)=>E(Math.min(1,Math.max(0,(t-a)/(b-a)))),wave=(n=1,ph=0)=>Math.sin(TAU*Math.round(n)*t/3+ph),blink=(...at)=>Math.max(0,...at.map(a=>1-Math.abs(t-a)/.1));
  // burst: a초에 맞고(-.06으로 꽉 눌림) .15초 멈췄다가 d초에 한 번에 1까지 터지고, 조금 넘친 뒤 튕기며 멈춘다. a+.22+d+.5초부터는 꼭 1
  const burst=(a,d=.2)=>{const s=t-a-.22;if(s<0)return-.06*E(Math.min(1,Math.max(0,(t-a)/.07)));if(s<d)return-.06+1.06*(1-(1-s/d)**3);const v=Math.min(1,(s-d)/.5);return 1+.09*Math.sin(v*TAU*1.5)*(1-v)**2};
  const who=(name,[x,up,z],ry,o={},sc=1)=>{const kid=name==="novice"||name==="haengja",m=kid?(name==="haengja"?haengja:novice)({t,...o}):null,g=kid?m.g:robed(name,{t,...o,bow:0}),h=new T.Group();if(!kid&&o.bow)bend(g.children[0],o.bow);h.add(g);h.position.set(x,GY(x,z)+up,z);h.rotation.y=ry;h.scale.setScalar(sc*(LOOKS[name]?.size??1));G.add(h);h.updateMatrixWorld(true);
   const H=g.children[0].children.find(c=>c.isGroup);if(H)faces.push({name,H});if(kid)h.hand=m.e;return h};
  const light=(p,c="#ffc870",i=10,rr=.3)=>{if(lights.length<2)lights.push({p,c,i,r:rr})},glowAt=(p,c="#ffd98c",size=1,a=.5)=>shine.push([p,c,size,a]);
  // 둥근 빛의 막과 바닥의 빛 둘레
  const veil=([x,z],R=3,H=3,c="#ffd98c",a=.4)=>{const m=new T.Mesh(new T.SphereGeometry(1,64,32,0,TAU,0,Math.PI/2),veilM(c,a));m.position.set(x,GY(x,z),z);m.scale.set(R,H,R);m.renderOrder=3;G.add(m);const p=new T.Mesh(new T.PlaneGeometry(2.3*R,2.3*R),new T.MeshBasicMaterial({map:ringT,color:c,transparent:true,opacity:a,depthWrite:false,toneMapped:false,fog:false}));p.rotation.x=-Math.PI/2;p.position.set(x,GY(x,z+R)+.07,z);p.renderOrder=2;G.add(p)};
  const k=C.cam,m=E(Math.min(1,Math.max(0,(t-k.start)/Math.max(.01,Math.min(k.end,C.sec)-k.start)))),mv3=(a,b)=>a.map((v,i)=>mix(v,b[i],m)),look=mv3(k.from.look,k.to.look),cam=camera(mv3(k.from.pos,k.to.pos),look,mix(k.from.fov,k.to.fov,m));cam.updateMatrixWorld(true);
  C.act({S,G,t,move,burst,wave,blink,who,light,glowAt,veil,ember:(p,h=.7)=>ember(G,Vx(...p),h,cam,t),fire:(p,s=.5,ph=0)=>flame(G,...p,s,"#ff8a1e","#f5520c",t,ph),puppet:(name,[x,up,z],ry,o={},sc=1)=>{const h=new T.Group();h.add(CAST[name]({t,wave,move,...o}));// 발이 땅에 묻혀 테두리가 잘리지 않게 둘레에서 가장 높은 땅 위에 세운다. 일부러 묻을 때는 up을 0보다 작게 적는다
   const q=.3*sc,top=up===null||up<0?GY(x,z):Math.max(...[[0,0],[q,0],[-q,0],[0,q],[0,-q]].map(([a,b])=>GY(x+a,z+b)))+.02;h.position.set(x,up===null?0:top+up,z);h.rotation.y=ry;h.scale.setScalar(sc);G.add(h);return h}});
  // 얼굴 보조광: 카메라 쪽을 보는 얼굴들의 앞에 둔다
  const seen=faces.map(f=>{const c=f.H.localToWorld(Vx(0,-.02,.72)),d=f.H.localToWorld(Vx(0,-.02,1.72)).sub(c).normalize(),v=cam.position.clone().sub(c).normalize();return{...f,c,d,dot:d.dot(v)}}).filter(f=>f.dot>.25);
  const lead=seen.filter(f=>f.name===C.lead),fs=lead.length?lead:seen,mid=fs.reduce((a,f)=>a.add(f.c),Vx()).divideScalar(fs.length||1),to=cam.position.clone().sub(mid).normalize(),fp=mid.clone().addScaledVector(to,2.4).add(Vx(0,.5,0));
  const pts=[...lights,OFF,OFF].slice(0,2);pts.push(fs.length&&C.face>0?{p:fp.toArray(),c:"#ffe6d2",i:C.face,r:.8}:OFF);
  draw(S,r,{...D,cam,look,at:[0,1.2,-1],ap:C.blur,pts});
  await out(n,{bloom:D.bloom},g=>{D.night?night(g,C.moon?[W*C.moon[0],H0*C.moon[1],W*.05]:null,t*Math.PI/3):daysky(g,D,cam)},g=>{g.globalCompositeOperation="screen";for(const[p,c,s,a]of shine){const[x,y]=proj(p,cam),R=W*.3*s,l=g.createRadialGradient(x,y,0,x,y,R),co="#"+new T.Color(c).getHexString();l.addColorStop(0,co);l.addColorStop(.45,co+"66");l.addColorStop(1,co+"00");g.globalAlpha=Math.min(1,Math.max(0,a));g.fillStyle=l;g.fillRect(0,0,W,H0)}g.globalAlpha=1;g.globalCompositeOperation="source-over"});
  // 산이 화면에서 차지하는 넓이(%). 산만 희게, 나머지는 검게 그려 앞에 가린 곳을 뺀다
  if(ask){const old=[],back=[],flat=new Map();S.traverse(o=>{if(!o.isMesh)return;old.push([o,o.material,o.visible]);const a=o.material;if(o.userData.mask){const g=o.geometry,c=g.attributes.color;g.setAttribute("color",o.userData.mask);back.push(()=>g.setAttribute("color",c));o.material=new T.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false});flat.set(o.uuid,o.material);return}if(a.transparent&&!a.alphaTest){o.visible=false;return}const key=(o.userData.hill?"w":"b")+(a.alphaTest?a.uuid:"")+a.side;if(!flat.has(key))flat.set(key,new T.MeshBasicMaterial({color:o.userData.hill?"#fff":"#000",map:a.alphaTest?a.map:null,alphaTest:a.alphaTest,side:a.side,fog:false,toneMapped:false}));o.material=flat.get(key)});
   R.render(S,cam);gl.readPixels(0,0,W,H0,gl.RGBA,gl.UNSIGNED_BYTE,buf);let c=0;for(let i=0;i<W*H0;i++)if(buf[i*4]>40)c++;for(const[o,a,v]of old){o.material=a;o.visible=v}for(const f of back)f();for(const a of flat.values())a.dispose();
   await fetch("/save?n="+n.replace(".jpg","-산.json"),{method:"POST",body:JSON.stringify({"넓이":+(c/W/H0*100).toFixed(1),"나무":pines.filter(p=>{const[x,y]=proj(p,cam);return p[3]&&x>0&&x<W&&y>0&&y<H0}).length})})}
  // 정지 그림에는 얼굴 자리를 함께 적어 밝기와 잘림을 잰다
  if(ask){const P=v=>{const[x,y]=proj(v.toArray(),cam);return[x/W,y/H0]};await fetch("/save?n="+n.replace(".jpg",".json"),{method:"POST",body:JSON.stringify(seen.map(f=>({name:f.name,pts:[[0,.0],[-.13,-.1],[.13,-.1],[-.2,-.02],[.2,-.02]].map(([x,y])=>P(f.H.localToWorld(Vx(x,y,.72)))),box:[[-.85,0],[.85,0],[0,.85],[0,-.8]].map(([x,y])=>P(f.H.localToWorld(Vx(x,y,0))))})))})}
  clear(G)})}
// 인형 시험대: 원본 그림과 비교할 앞, 옆, 뒤 모습과 동작들을 그린다
if(q==="y1"){const L=PUPPET.shots,keep=still.split(",").map(Number);for(const i of keep){const[ry,o]=L[i],S=new T.Scene(),r=rig(S,{size:4,pts:3}),cam=camera([0,1.75,8.2],[0,1.05,0],20),h=new T.Group(),t=o.t??.5;h.add(CAST[PUPPET.name]({t,wave:(n=1,ph=0)=>Math.sin(TAU*n*t/3+ph),move:()=>1,...o}));h.rotation.y=ry;S.add(h);if(o.shadow)h.traverse(m=>{if(m.isMesh)m.material=new T.MeshBasicMaterial({color:"#111",toneMapped:false,side:T.DoubleSide})});
 const f=new T.Mesh(new T.PlaneGeometry(40,40),new T.ShadowMaterial({opacity:.22}));f.rotation.x=-Math.PI/2;f.receiveShadow=true;S.add(f);
 draw(S,r,{at:[0,1,0],key:[-4,8,7],keyC:"#fff3e0",keyI:2.1,skyC:"#f4f8ff",skyI:1.7,amb:.75,ambC:"#fff0e4",pts:[OFF,OFF,OFF],cam,look:[0,1.05,0]});await out(`y1-${i}.jpg`,{bloom:0},g=>{g.fillStyle="#fffdf8";g.fillRect(0,0,W,H0)})}}
