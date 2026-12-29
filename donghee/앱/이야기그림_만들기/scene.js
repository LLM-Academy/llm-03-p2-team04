import * as T from "three";
import {RoundedBoxGeometry} from "a/geometries/RoundedBoxGeometry.js";
const q=new URLSearchParams(location.search).get("only"),want=n=>!q||q.split(",").includes(n);
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const R=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true,premultipliedAlpha:true});
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.15;R.setClearColor(0,0);
// 펠트 결
function felt(){const c=document.createElement("canvas");c.width=c.height=512;const g=c.getContext("2d");g.fillStyle="#999";g.fillRect(0,0,512,512);
 for(let i=0;i<15000;i++){const x=rnd()*512,y=rnd()*512,a=rnd()*6.3,l=4+rnd()*12,v=rnd()*255|0;g.strokeStyle=`rgba(${v},${v},${v},.3)`;g.lineWidth=.6+rnd();g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l,y+Math.sin(a)*l,x+Math.cos(a+.8)*l*1.5,y+Math.sin(a+.8)*l*1.5);g.stroke()}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t}
const base=felt();const texs={};const tex=n=>texs[n]??=(()=>{const t=base.clone();t.repeat.set(n,n);t.needsUpdate=true;return t})();
const cmap=(()=>{const c=document.createElement("canvas");c.width=c.height=512;const g=c.getContext("2d");g.filter="contrast(.35) brightness(1.45)";g.drawImage(base.image,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;return t})();
const cm={};const ctex=n=>cm[n]??=(()=>{const t=cmap.clone();t.repeat.set(n,n);t.needsUpdate=true;return t})();
const mat=(c,o={})=>clay(c,{n:Math.max(1,(o.n??3)*.5),bump:5,rough:.8,...(o.vc?{vc:true}:{}),...(o.em?{em:o.em,ei:o.ei??1}:{})});
const lump=(g,a=.03,f=2)=>{const p=g.attributes.position,s=rnd()*9;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),d=1+a*(Math.sin(x*f*2+s)+Math.sin(y*f*2.3+s*2)+Math.sin(z*f*1.9+s*3));p.setXYZ(i,x*d,y*d,z*d)}g.computeVertexNormals();return g};
const mk=(g,m)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o};
const ball=(p,x,y,z,r,c,s=[1,1,1],o)=>{const m=mk(new T.SphereGeometry(r,48,32),c.isMaterial?c:mat(c,o));m.position.set(x,y,z);m.scale.set(...s);p.add(m);return m};
const cap=(p,a,b,r,c,o)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),m=mk(new T.CapsuleGeometry(r,d.length(),12,24),c.isMaterial?c:mat(c,o));m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());p.add(m);return m};
const box=(p,x,y,z,w,h,d,c,r=.08,o)=>{const m=mk(new RoundedBoxGeometry(w,h,d,5,r),c.isMaterial?c:mat(c,o));m.position.set(x,y,z);p.add(m);return m};
const lathe=(p,x,y,z,pts,c,o)=>{const m=mk(new T.LatheGeometry(new T.SplineCurve(pts.map(a=>new T.Vector2(...a))).getPoints(40),56),c.isMaterial?c:mat(c,o));m.material.side=T.DoubleSide;m.position.set(x,y,z);p.add(m);return m};
const tube=(p,pts,r,c,o)=>{const m=mk(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),40,r,10),c.isMaterial?c:mat(c,o));p.add(m);return m};
const dir=()=>{const a=rnd()*6.283,y=.15+.85*rnd(),k=Math.sqrt(1-y*y);return new T.Vector3(Math.cos(a)*k,y,Math.sin(a)*k)};
// 빛과 카메라를 조금씩 흔들며 여러 번 그려 평균 낸다: 부드러운 그림자가 나온다
window.L=m=>fetch("/log",{method:"POST",body:String(m)});
const camera=(p,t,f=30)=>{const c=new T.PerspectiveCamera(f,.9,.1,100);c.position.set(...p);c.lookAt(...t);return c};
const emberTex=await new T.TextureLoader().loadAsync("/ember.png");emberTex.colorSpace=T.SRGBColorSpace;


const W=720,H0=800,FPS=24,N=+(new URLSearchParams(location.search).get("n")||28),still=new URLSearchParams(location.search).get("t");
R.setSize(W,H0,false);R.toneMappingExposure=1.1;
const ss=(a,b,x)=>T.MathUtils.smoothstep(x,a,b),mix=(a,b,k)=>a+(b-a)*k,cmix=(a,b,k)=>new T.Color(a).lerp(new T.Color(b),k),TAU=Math.PI*2;
const jit=(()=>{seed=99;return Array.from({length:N},(_,i)=>({k:[rnd()-.5,rnd()-.5,rnd()-.5],s:dir(),v:[(i+.5)/N-.5,((i*.618)%1)-.5],a:[Math.sqrt((i+.5)/N)*Math.cos(i*2.4),Math.sqrt((i+.5)/N)*Math.sin(i*2.4)],p:[rnd()-.5,rnd()-.5,rnd()-.5]}))})();
function rig(scene,{size=6,pts=1}){const mk=()=>{const l=new T.DirectionalLight();l.castShadow=true;l.shadow.mapSize.set(1024,1024);Object.assign(l.shadow.camera,{left:-size,right:size,top:size,bottom:-size,near:.1,far:60});l.shadow.normalBias=.03;l.shadow.bias=-.0006;scene.add(l,l.target);return l};
 const key=mk(),sky=mk(),amb=new T.AmbientLight();scene.add(amb);const p=Array.from({length:pts},()=>{const l=new T.PointLight("#fff",1,0,1.7);l.castShadow=true;l.shadow.mapSize.set(256,256);l.shadow.normalBias=.04;l.shadow.bias=-.003;l.shadow.radius=3;l.shadow.camera.near=.05;scene.add(l);return l});return{key,sky,amb,p}}
const acc=new Float32Array(W*H0*4),buf=new Uint8Array(W*H0*4),gl=R.getContext(),cA=new OffscreenCanvas(W,H0),gA=cA.getContext("2d",{willReadFrequently:true}),cB=new OffscreenCanvas(W,H0),gB=cB.getContext("2d");
let MOOD=false;
function draw(scene,r,o){acc.fill(0);const c=o.cam,base=c.position.clone(),right=new T.Vector3(1,0,0).applyQuaternion(c.quaternion),up=new T.Vector3(0,1,0).applyQuaternion(c.quaternion),at=new T.Vector3(...o.at);
 r.key.color.set(o.keyC);r.key.intensity=o.keyI;r.sky.color.set(o.skyC);r.sky.intensity=o.skyI;r.amb.color.set(o.ambC);r.amb.intensity=o.amb;r.p.forEach((l,i)=>{l.color.set(o.pts[i].c);l.intensity=o.pts[i].i*(MOOD?1.4:1)});
 for(const j of jit){r.key.position.set(...o.key.map((v,e)=>v+j.k[e]*2.4)).add(at);r.key.target.position.copy(at);r.sky.position.copy(j.s).multiplyScalar(14).add(at);r.sky.target.position.copy(at);
  r.p.forEach((l,i)=>l.position.set(...o.pts[i].p.map((v,e)=>v+j.p[e]*(o.pts[i].r??.3))));
  // 초점 밖은 흐리게
  const ap=o.ap??0;c.position.copy(base).addScaledVector(right,j.a[0]*ap).addScaledVector(up,j.a[1]*ap);c.lookAt(...o.look);c.setViewOffset(W,H0,j.v[0],j.v[1],W,H0);R.render(scene,c);gl.readPixels(0,0,W,H0,gl.RGBA,gl.UNSIGNED_BYTE,buf);for(let q=0;q<acc.length;q++)acc[q]+=buf[q]}
 c.position.copy(base);c.lookAt(...o.look);c.clearViewOffset();
 const d=gA.createImageData(W,H0);for(let y=0;y<H0;y++)for(let x=0;x<W;x++){const a=((H0-1-y)*W+x)*4,b=(y*W+x)*4,al=acc[a+3]/N;if(al)for(let e=0;e<3;e++)d.data[b+e]=Math.min(255,acc[a+e]/N*255/al);d.data[b+3]=al}gA.putImageData(d,0,0)}
async function out(name,o,sky,over){
 gB.globalCompositeOperation="source-over";gB.globalAlpha=1;gB.filter="none";sky?.(gB);gB.filter=MOOD?"saturate(1.08) contrast(1.07)":`saturate(${o.sat??1}) contrast(1.02)`;gB.drawImage(cA,0,0);gB.filter="none";over?.(gB);
 // 밝은 곳이 번지는 빛
 const c=new OffscreenCanvas(W,H0),g=c.getContext("2d");g.drawImage(cB,0,0);g.globalCompositeOperation="screen";g.globalAlpha=o.bloom??.16;g.filter="brightness(.62) contrast(2.6) blur(16px)";g.drawImage(cB,0,0);
 g.filter="none";g.globalAlpha=1;g.globalCompositeOperation="multiply";const v=g.createRadialGradient(W/2,H0*.5,H0*.38,W/2,H0*.5,H0*.78);v.addColorStop(0,"#fff");v.addColorStop(1,MOOD?"#b9c0d6":"#d9dbe2");g.fillStyle=v;g.fillRect(0,0,W,H0);
 await fetch("/save?n="+name,{method:"POST",body:await c.convertToBlob({type:"image/jpeg",quality:.96})})}
const proj=(v,c)=>{const p=new T.Vector3(...v).project(c);return[(p.x+1)*W/2,(1-p.y)*H0/2]};
const night=(g,moon,shift=0)=>{const l=g.createLinearGradient(0,0,0,H0*.75);l.addColorStop(0,"#26375c");l.addColorStop(.55,"#4a6690");l.addColorStop(1,"#8fa9bd");g.fillStyle=l;g.fillRect(0,0,W,H0);if(moon){const[x,y,r]=moon;const m=g.createRadialGradient(x,y,r*.9,x,y,r*2.6);m.addColorStop(0,"rgba(170,200,255,.5)");m.addColorStop(1,"rgba(170,200,255,0)");g.fillStyle=m;g.fillRect(0,0,W,H0);g.fillStyle="#fff1c9";g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
 for(let i=0;i<46;i++){const x=(i*197.3)%W,y=(i*91.7)%(H0*.52);g.globalAlpha=.45+.5*Math.sin(shift*3+i*1.9)**2;g.fillStyle="#fff";g.beginPath();g.arc(x,y,1.1+(i%4)*.55,0,TAU);g.fill()}g.globalAlpha=1};
const clear=g=>{g.traverse(o=>{if(!o.geometry?.userData.keep)o.geometry?.dispose()});g.removeFromParent()};
const basic={};const glow=c=>basic[c]??=new T.MeshBasicMaterial({color:c,toneMapped:false});
const emberM=new T.MeshBasicMaterial({map:emberTex,transparent:true,alphaTest:.04,toneMapped:false});
function ember(p,pos,h,cam,t){const e=new T.Mesh(new T.PlaneGeometry(h*.8,h,8,16),emberM),v=e.geometry.attributes.position;for(let i=0;i<v.count;i++){const y=v.getY(i)/h+.5;v.setX(i,v.getX(i)*(1-.03*Math.sin(t*TAU*4/3))+Math.sin(t*TAU*5/3-y*2.6)*.07*h*y*y*y);v.setY(i,v.getY(i)*(1+.03*Math.sin(t*TAU*4/3)))}e.position.copy(pos);e.quaternion.copy(cam.quaternion);p.add(e);return e}
const flameM=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide}),flameMat=()=>flameM;
const teardrop=[[0,0],[.26,.06],[.36,.26],[.27,.52],[.1,.78],[0,1]];
function flame(p,x,y,z,s,c,e,t,ph){const m=lathe(p,x,y,z,teardrop.map(a=>a.map(v=>v*s)),c,{em:e,ei:.85,bump:.6,sheen:0}),v=m.geometry.attributes.position,q=1+.13*Math.sin(TAU*(t*5/3)+ph)+.07*Math.sin(TAU*t*7/3+ph*2);for(let i=0;i<v.count;i++){const k=v.getY(i)/s;v.setX(i,v.getX(i)*(1+.06*Math.sin(TAU*t*2+ph))+Math.sin(TAU*t*4/3+ph-k*3.4)*.17*s*k**1.5);v.setY(i,k*s*(1+(q-1)*k))}const co=new Float32Array(v.count*3),A=new T.Color("#ffe08a"),B=new T.Color(c).lerp(new T.Color("#ffb45a"),.22),C=new T.Color(e).lerp(new T.Color("#e8803a"),.35),D=new T.Color();m.geometry.computeVertexNormals();const nv=m.geometry.attributes.normal;for(let i=0;i<v.count;i++){const k=v.getY(i)/s;D.copy(A).lerp(B,ss(0,.42,k)).lerp(C,ss(.35,1.05,k)).multiplyScalar(.8+.2*Math.abs(nv.getZ(i))+.025*Math.sin(v.getX(i)/s*34+k*21)*Math.sin(k*39));co.set([D.r,D.g,D.b],i*3)}m.geometry.setAttribute("color",new T.BufferAttribute(co,3));m.material=flameMat();m.castShadow=m.receiveShadow=false;return m}
const skin="#f3c6a0";
const spark=(p,x,y,z,r,c)=>{const m=ball(p,x,y,z,r,glow(c));m.castShadow=m.receiveShadow=false};
// ---------- 산들 스타일의 인물: 점토를 이어 붙이듯 부드럽게 합친 모양 ----------
const len3=(x,y,z)=>Math.sqrt(x*x+y*y+z*z),smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25},smax=(a,b,k)=>-smin(-a,-b,k);
const ell=(x,y,z,a,b,c)=>{const k0=len3(x/a,y/b,z/c),k1=len3(x/a/a,y/b/b,z/c/c);return k1<1e-6?-Math.min(a,b,c):k0*(k0-1)/k1};
const seg=(x,y,z,A,B,ra,rb=ra)=>{const bx=B[0]-A[0],by=B[1]-A[1],bz=B[2]-A[2],px=x-A[0],py=y-A[1],pz=z-A[2],h=Math.max(0,Math.min(1,(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz)));return len3(px-bx*h,py-by*h,pz-bz*h)-(ra+(rb-ra)*h)};
function sculpt(f,lo,hi,n,color){const sx=(hi[0]-lo[0]),sy=hi[1]-lo[1],sz=hi[2]-lo[2],h=Math.max(sx,sy,sz)/n,X=Math.ceil(sx/h)+1,Y=Math.ceil(sy/h)+1,Z=Math.ceil(sz/h)+1,D=new Float32Array(X*Y*Z),id=(i,j,k)=>i+X*(j+Y*k);
 for(let k=0;k<Z;k++)for(let j=0;j<Y;j++)for(let i=0;i<X;i++)D[id(i,j,k)]=f(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h);
 const V=[],I=[],M=new Int32Array(X*Y*Z).fill(-1),E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
 for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){const c=[];for(let q=0;q<8;q++)c.push(D[id(i+(q&1),j+(q>>1&1),k+(q>>2))]);const s=c.filter(v=>v<0).length;if(!s||s===8)continue;let a=[0,0,0],m=0;for(const[p,q]of E)if(c[p]<0!==c[q]<0){const t=c[p]/(c[p]-c[q]);a[0]+=(p&1)+t*((q&1)-(p&1));a[1]+=(p>>1&1)+t*((q>>1&1)-(p>>1&1));a[2]+=(p>>2)+t*((q>>2)-(p>>2));m++}M[id(i,j,k)]=V.length/3;V.push(lo[0]+(i+a[0]/m)*h,lo[1]+(j+a[1]/m)*h,lo[2]+(k+a[2]/m)*h)}
 const Q=(a,b,c,d,r)=>{if(a<0||b<0||c<0||d<0)return;r?I.push(a,c,b,a,d,c):I.push(a,b,c,a,c,d)};
 for(let k=1;k<Z-1;k++)for(let j=1;j<Y-1;j++)for(let i=1;i<X-1;i++){const s=D[id(i,j,k)]<0;if(s!==D[id(i+1,j,k)]<0)Q(M[id(i,j-1,k-1)],M[id(i,j,k-1)],M[id(i,j,k)],M[id(i,j-1,k)],!s);if(s!==D[id(i,j+1,k)]<0)Q(M[id(i-1,j,k-1)],M[id(i-1,j,k)],M[id(i,j,k)],M[id(i,j,k-1)],!s);if(s!==D[id(i,j,k+1)]<0)Q(M[id(i-1,j-1,k)],M[id(i,j-1,k)],M[id(i,j,k)],M[id(i-1,j,k)],!s)}
 const N=[],e=h*.6,col=[],uv=[];for(let q=0;q<V.length;q+=3){let[x,y,z]=[V[q],V[q+1],V[q+2]],g;for(let r=0;r<3;r++){g=[f(x+e,y,z)-f(x-e,y,z),f(x,y+e,z)-f(x,y-e,z),f(x,y,z+e)-f(x,y,z-e)];const l=len3(...g)||1;g=g.map(v=>v/l);const d=f(x,y,z)*.8;if(r<2){x-=g[0]*d;y-=g[1]*d;z-=g[2]*d}}V[q]=x;V[q+1]=y;V[q+2]=z;N.push(...g);uv.push(Math.atan2(x,z)/6.283*1.6+.5,y*.55);if(color){const c=color(x,y,z);col.push(c.r,c.g,c.b)}}
 const G=new T.BufferGeometry();G.setAttribute("position",new T.Float32BufferAttribute(V,3));G.setAttribute("normal",new T.Float32BufferAttribute(N,3));G.setAttribute("uv",new T.Float32BufferAttribute(uv,2));if(color)G.setAttribute("color",new T.Float32BufferAttribute(col,3));G.setIndex(I);G.userData.keep=true;return G}
// 손으로 문지른 점토 결
const clayT=(()=>{const c=document.createElement("canvas");c.width=c.height=1024;const g=c.getContext("2d");g.fillStyle="#808080";g.fillRect(0,0,1024,1024);for(let i=0;i<5200;i++){const x=rnd()*1024,y=rnd()*1024,a=.5+1.1*Math.sin(x*.0123)+.9*Math.cos(y*.0123),l=16+rnd()*46,v=rnd()<.5?40+rnd()*60:160+rnd()*70|0;g.strokeStyle=`rgba(${v|0},${v|0},${v|0},.17)`;g.lineWidth=1.2+rnd()*3.4;for(const ox of[-1024,0,1024])for(const oy of[-1024,0,1024]){if(x+ox<-80||x+ox>1104||y+oy<-80||y+oy>1104)continue;g.beginPath();g.moveTo(x+ox,y+oy);g.quadraticCurveTo(x+ox+Math.cos(a)*l*.5,y+oy+Math.sin(a)*l*.5,x+ox+Math.cos(a+.35)*l,y+oy+Math.sin(a+.35)*l);g.stroke()}}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t})();
const clt={},clays={};const clay=(c,o={})=>clays[JSON.stringify([c,o])]??=(()=>{const n=o.n??1.5;const t=clt[n]??=(()=>{const t=clayT.clone();t.repeat.set(n,n);t.needsUpdate=true;return t})();return new T.MeshPhysicalMaterial({color:c,roughness:o.rough??.68,bumpMap:t,bumpScale:o.bump??5,vertexColors:!!o.vc,sheen:.25,sheenRoughness:.5,sheenColor:new T.Color(c).lerp(new T.Color("#fff"),.4),emissive:o.em??0,emissiveIntensity:o.ei??1,side:o.two?T.DoubleSide:T.FrontSide})})();
const SKIN="#ffbd92",skinM=()=>clay("#ffffff",{vc:true,bump:.9,n:1,rough:.6,em:"#4a1808",ei:.16}),skinP=()=>clay(SKIN,{bump:.9,n:1,rough:.6,em:"#4a1808",ei:.16});
const add=(p,g,m)=>{const o=mk(g,m);p.add(o);return o};
// 굵기가 변하는 줄: 눈썹, 눈, 소매, 바지
function taper(p,pts,rf,m,{n=36,rad=20,flat,shape,col}={}){const c=new T.CatmullRomCurve3(pts.map(a=>a.isVector3?a:new T.Vector3(...a))),g=new T.TubeGeometry(c,n,1,rad),v=g.attributes.position,q=new T.Vector3(),co=col&&[],off=new T.Vector3();
 for(let i=0;i<v.count;i++){const r=Math.floor(i/(rad+1)),t=r/n,a=(i%(rad+1))/rad*TAU;c.getPointAt(t,q);off.set(v.getX(i),v.getY(i),v.getZ(i)).sub(q);const R=rf(t)*(shape?1+shape(t,a):1);if(flat)off.multiply(flat);off.multiplyScalar(R);v.setXYZ(i,q.x+off.x,q.y+off.y,q.z+off.z);if(col){const k=new T.Color(col(t));co.push(k.r,k.g,k.b)}}
 if(col)g.setAttribute("color",new T.Float32BufferAttribute(co,3));g.computeVertexNormals();return add(p,g,m)}
const brush=t=>Math.pow(Math.sin(Math.PI*Math.min(1,.08+t*.92)),.6);
// 얼굴
// 아이 얼굴: 동그란 머리, 작은 턱, 가운데로 모인 눈코입 (산들의 비율)
const kidF=(o={})=>(x,y,z)=>{const s=Math.sqrt(x*x+.006);let d=ell(x,y-.09,z+.04,.635,.6,.61);d=smin(d,ell(s-.25,y+.2,z-.15,.345,.27,.36),.24);d=smin(d,ell(x,y+.36,z-.27,.13,.09,.16),.2);d=smin(d,ell(s-.3,y+.17,z-.42,.145,.115,.12),.15);
 d=smax(d,-ell(s-.235,y-.02,z-.73,.16,.075,.11),.12);d=smin(d,ell(x,y+.1,z-.625,.055,.044,.05),.06);
 const L=o.lobe??0;let e=ell(s-.655,y+.05+L*.5,z+.05+(s-.655)*.45,.085,.165+L,.135);e=smax(e,-ell(s-.735,y+.03,z+.0,.07,.1,.08),.04);d=smin(d,e,.05);
 return smin(d,seg(x,y,z,[0,-.36,-.06],[0,-.95,-.08],.165,.18),.08)};
const headF=(o={})=>(x,y,z)=>{const s=Math.abs(x);let d=ell(x,y-.13,z+.05,.6,.585,.6);d=smin(d,ell(s-.25,y+.21,z-.17,.4,.335,.37),.22);d=smin(d,ell(x,y+.4,z-.24,.17,.13,.2),.22);d=smin(d,ell(s-.33,y+.13,z-.4,.17,.14,.15),.16);
 d=smax(d,-ell(s-.24,y-.075,z-.72,.17,.07,.12),.12);d=smin(d,ell(x,y+.075,z-.62,.066,.056,.062),.075);d=smin(d,ell(s-.045,y+.088,z-.59,.034,.03,.04),.03);d=smin(d,ell(x,y+.335,z-.53,.12,.035,.05),.07);
 const L=o.lobe??0;let e=ell(s-.655,y+.02+L*.5,z+.07+(s-.655)*.45,.085,.2+L,.145);e=smax(e,-ell(s-.735,y-.005,z+.02,.075,.125,.085),.04);e=smin(e,ell(s-.66,y+.05,z-.03,.04,.055,.035),.04);d=smin(d,e,.05);
 return o.neck===false?d:smin(d,seg(x,y,z,[0,-.4,-.06],[0,-.95,-.08],.2,.21),.1)};
const HF=headF(),frontZ=(x,y,F=HF)=>{let z=1.1;for(let i=0;i<60;i++){const d=F(x,y,z);if(d<.0008)break;z-=d*.8}return z},onF=(x,y,o=0,F=HF)=>new T.Vector3(x,y,frontZ(x,y,F)+o);
const cS=new T.Color(SKIN),cBl=new T.Color("#ee6f52"),cH=new T.Color("#4f6268");
// 동자승 생김새. 셋째 나한과 귀와 눈썹이 닮는다
const LOOKS={
 A:{hs:1.04,lobe:0,blush:.8,eye:"smile",smile:1,brow:"#41565a",br:1,JK:"#8fa9ad",NV:"#3a5078",MT:"#a2d0a8"},
 B:{hs:1.08,lobe:.04,blush:.68,eye:"open",smile:.62,brow:"#4a4a46",br:.85,JK:"#b9b4a6",NV:"#7d7a72",MT:"#a2d0a8"},
 C:{hs:1.04,lobe:.02,blush:.72,eye:"half",smile:.6,brow:"#4a4a46",br:.9,JK:"#c4974a",NV:"#5b4a3c",MT:"#8fbf9a"}};
let LOOK=new URLSearchParams(location.search).get("look")||"B";const faces={},faceOf=k=>faces[k]??=kidF({lobe:LOOKS[k].lobe});
const headGs={};const headGeo=()=>headGs[LOOK]??=(()=>{const F=faceOf(LOOK),K=LOOKS[LOOK];return sculpt(F,[-.88,-1,-.8],[.88,.85,.85],122,(x,y,z)=>{const s=Math.abs(x),c=cS.clone(),b=Math.exp(-(((s-.36)/.15)**2+((y+.18)/.105)**2))*(z>.1?1:0);c.lerp(cBl,K.blush*b);c.lerp(cBl,.22*Math.exp(-((x/.075)**2+((y+.075)/.06)**2))*(z>.6?1:0));c.lerp(cBl,.22*ss(.66,.76,s)*(1-ss(.1,.25,y)));
 // 막 깎은 머리: 살빛 위에 옅은 먹빛만 남긴다
 const line=.33+.04*Math.cos(s*7)-ss(.38,.58,s)*.2-(z<0?ss(0,-.3,z)*.5:0),dot=.95;return c.lerp(cH,.6*dot*ss(line-.1,line+.13,y)*(s>.61&&y<.2?0:1))})})();
// 눈빛: 0 예전(흰 점 두 개, 유리 같은 눈) 1 작은 점 하나 2 은은한 점 하나 3 점 없음
const EYE=+(new URLSearchParams(location.search).get("eye")??1),EYES=[{rough:.22,dots:[[.024,.03,.02],[-.022,-.026,.009]],c:"#fffaf0"},{rough:.6,dots:[[.022,.03,.013]],c:"#fff3e0"},{rough:.75,dots:[[.022,.03,.0125]],c:"#b89a84"},{rough:.75,dots:[],c:"#fff"}][EYE];
function face(p,{blink=1,smile=1,stone,look}={}){const K=look&&LOOKS[look],F=stone?.F??(look?faceOf(look):HF),ink=clay(stone?.ink??"#33221c",{bump:.5}),brow=clay(stone?.brow??K?.brow??"#41565a",{bump:3,n:2});
 for(const s of[-1,1]){const P=(x,y,o)=>onF(s*x,y-(K?.05:0),o,F);
  taper(p,[P(.15,.235,.004),P(.22,.275,.008),P(.3,.27,.006),P(.375,.22,0)],t=>.025*(K?.br??1)*brush(1-t*.9),brow,{flat:new T.Vector3(1,1,.7)});
  // 감은 눈웃음
  if(stone)taper(p,[P(.115,.085,.002),P(.17,.06,.005),P(.25,.05,.005),P(.33,.062,.003),P(.395,.09,0)],t=>.0185*brush(t*.96),ink);
  else if(blink>.5||K?.eye==="smile")taper(p,[P(.125,.045,.002),P(.175,.088,.006),P(.25,.106,.006),P(.325,.084,.004),P(.385,.03,.0)],t=>.019*brush(t*.96),ink);
  else{const half=K?.eye==="half",ex=.25,ey=(half?.045:.058)-.05,e=ball(p,s*ex,ey,frontZ(s*ex,ey,F)-.03,.083,clay("#2b1d17",{bump:EYE?1:0,rough:EYES.rough}),[.9,half?.86:1.14,.62]);e.castShadow=false;for(const[a,b,q]of EYES.dots){const w=ball(p,s*ex+a,ey+b,frontZ(s*ex,ey,F)+.0165,q,glow(EYES.c),[1,1,.4]);w.castShadow=false}
   const up=half?.03:0;taper(p,[P(.15,.09-up,.006),P(.19,.137-up,.014),P(.25,.152-up,.016),P(.315,.134-up,.011),P(.365,.08-up,.004)],t=>.0165*brush(t*.96),ink)}}
 const y0=K?-.245:-.225,w=stone?.125:.115+.07*smile;taper(p,[onF(-w,y0+.035*smile,.0,F),onF(-w*.55,y0-.022,.004,F),onF(0,y0-.045*smile,.004,F),onF(w*.55,y0-.022,.004,F),onF(w,y0+.035*smile,0,F)],t=>.0135*brush(t),ink);
 if(!stone&&!K&&smile>.8)taper(p,[onF(-.07,y0-.055,-.006),onF(0,y0-.068,-.002),onF(.07,y0-.055,-.006)],t=>.02*brush(t),clay("#e2705c",{bump:.3,rough:.45}))}
// 손
const fing=(x,y,z,P,r0,r1)=>{let d=9;for(let i=0;i<P.length-1;i++){const a=i/(P.length-1),b=(i+1)/(P.length-1);d=Math.min(d,seg(x,y,z,P[i],P[i+1],r0+(r1-r0)*a,r0+(r1-r0)*b))}return d};
const handC=(()=>{let g;return()=>g??=sculpt((x,y,z)=>{const palm=ell(x,y,z,.16,.07,.135);let f=9;for(const[a,l]of[[-.108,.12],[-.037,.15],[.036,.145],[.105,.115]])f=Math.min(f,fing(x,y,z,[[a*.9,0,.05],[a,.0,l],[a*1.02,.035,l+.05],[a*1.02,.09,l+.075]],.034,.029));f=Math.min(f,fing(x,y,z,[[.12,.0,-.03],[.18,.04,.02],[.195,.1,.06]],.042,.034));return smin(palm,f,.045)},[-.25,-.12,-.2],[.27,.2,.31],84)})();
// f: 편 손가락 수. 검지, 중지, 약지 순서
const hand3=(()=>{const c={};return f=>c[f]??=(()=>{const X=[.145,.05,-.047,-.138],L=[.265,.295,.27,.2],op=X.map((_,i)=>i<3?Math.max(0,Math.min(1,f-i)):0);
 const bones=X.map((a,i)=>{const o=op[i],k=(1-o),fan=a*.95*o,P=[[a*.92,.1,.0]];let y=.1,z=.0,x=a*.92,ang=0;for(const[l,b]of[[.4,.75],[.32,1.55],[.28,.95]]){ang+=b*k;x+=fan*l*L[i]*1.9;y+=Math.cos(ang)*l*L[i];z+=Math.sin(ang)*l*L[i];P.push([x,y,z])}return[P,i===3?.035:.0385]});
 return sculpt((x,y,z)=>{let d=smin(ell(x,y+.01,z,.178,.165,.074),ell(x-.1,y+.08,z-.03,.08,.095,.07),.06),g=9;for(const[P,q]of bones)g=Math.min(g,fing(x,y,z,P,q,q*.86));d=smin(d,g,.04);const th=fing(x,y,z,[[.15,-.07,.04],[.115,.0,.125],[.03,.035,.158],[-.045,.045,.155]],.049,.038);return smin(d,th,.018)},[-.34,-.25,-.15],[.36,.6,.3],128)})()})();
const Vx=(...a)=>new T.Vector3(...a);
// 상좌 아이. 앞은 +z, 키 약 3
function novice(o){const{p=.25,t=0,walk=false,fingers=null,blink=1,raise=1}=o,g=new T.Group(),B=new T.Group(),a=walk?.4:0,bob=walk?.04-.05*Math.cos(p*TAU*2):.012*Math.sin(t*TAU/3),lag=walk?Math.sin(TAU*p*2-1):.25*Math.sin(t*TAU/3+.6);g.add(B);B.position.y=bob;if(walk)B.rotation.set(.075,.07*Math.sin(p*TAU),.03*Math.cos(p*TAU));
 const{JK,NV,MT}=LOOKS[LOOK],CR="#fbe8cf",ST="#c4974a",TL="#34737c";
 for(const s of[-1,1]){const q=(p+(s>0?.5:0))%1,sw=walk&&q>=.5,u=(q-.5)*2,z=!walk?.02:sw?-a+2*a*ss(0,1,u):a*(1-4*q),y=sw?.3*Math.sin(Math.PI*u):0,pitch=!walk?0:sw?.9*Math.sin(Math.PI*u)*(1-u*1.55):q>.4?(q-.4)*4:0,X=s*.2;
  const hip=[s*.17,1.06+bob,0],an=[X,.23+y,z-.05],bend=walk?.1+.24*(sw?Math.sin(Math.PI*u):.15):.04,kn=[X*1.05,(hip[1]+an[1])/2+.02,z*.5+bend],mid=(A,C,k)=>A.map((v,i)=>v+(C[i]-v)*k);
  taper(g,[hip,mid(hip,kn,.55),kn,mid(kn,an,.38)],t=>t>.97?.13:.235+.095*Math.sin(Math.PI*Math.min(1,t*1.04))**.8-.05*ss(.8,1,t),clay(NV,{n:2.4,bump:7}),{rad:40,n:44,shape:(t,b)=>.05*Math.sin(b*3+t*5+s)*ss(.1,.5,t)+.05*Math.sin(b*11)*ss(.72,.95,t)+.025*Math.sin(t*16+b*2)});
  taper(g,[mid(kn,an,.25),mid(kn,an,.65),an,[an[0],an[1]-.1,an[2]+.02]],t=>.128-.03*t,clay("#ffffff",{vc:true,bump:3}),{n:60,col:t=>t>.36&&t<.43?TL:t>.49&&t<.56?"#e06604":CR});
  const f=new T.Group();f.position.set(X,an[1]-.08,an[2]+.02);f.rotation.x=pitch;g.add(f);const S=ball(f,0,-.075,.09,.2,clay(ST,{n:3,bump:8}),[.72,.28,1.42]);ball(f,0,0,.085,.17,clay(CR,{bump:3}),[.72,.62,1.4]);for(const k of[0,1,2])taper(f,[[-.13,-.05,.1+k*.075],[-.08,.075-k*.02,.1+k*.08],[.08,.075-k*.02,.1+k*.08],[.13,-.05,.1+k*.075]],()=>.024,clay(ST,{n:3,bump:8}));taper(f,[[-.125,-.04,.02],[-.09,.04,-.1],[0,.06,-.17],[.09,.04,-.1],[.125,-.04,.02]],()=>.024,clay(ST,{n:3,bump:8}))}
 // 저고리
 const prof=[[.0,0],[.43,.0],[.475,.035],[.45,.14],[.385,.38],[.36,.6],[.35,.8],[.27,.97],[.15,1.05],[0,1.07]];const J=new T.LatheGeometry(new T.SplineCurve(prof.map(a=>new T.Vector2(...a))).getPoints(70),90),v=J.attributes.position;
 for(let i=0;i<v.count;i++){const x=v.getX(i),y=v.getY(i),z=v.getZ(i),b=Math.atan2(x,z),k=Math.max(0,1-y/.5)**1.6,w=1+.045*Math.sin(b*6+1+lag*.6)*k+.018*Math.sin(b*3+y*9)*ss(1,.7,y)+.12*k*(.5-.5*Math.cos(b));v.setXYZ(i,x*1.06*w,y+k*(.05*lag*-Math.cos(b)+.02*Math.sin(b*3)),z*.86*w-k*(walk?.09+.05*lag:0))}J.computeVertexNormals();const jm=add(B,J,clay(JK,{n:2.2,bump:6,two:true}));jm.position.y=.93;
 {const e=[],n=48;for(let i=0;i<=n;i++){const b=i/n*TAU,k=.9,w=1+.045*Math.sin(b*6+1+lag*.6)*k+.12*k*(.5-.5*Math.cos(b));e.push([Math.sin(b)*.476*1.06*w,.965+k*(.05*lag*-Math.cos(b)+.02*Math.sin(b*3)),Math.cos(b)*.476*.86*w-k*(walk?.09+.05*lag:0)])}taper(B,e,()=>.034,clay(CR,{n:2,bump:4}),{n:120,rad:14})}
 // 깃
 const col=clay(CR,{n:2,bump:4}),fl=Vx(1,1,.55);taper(B,[[.2,2.04,-.12],[.225,1.96,.06],[.13,1.78,.265],[-.02,1.58,.322],[-.16,1.42,.315]],t=>.062,col,{flat:fl});taper(B,[[-.2,2.04,-.12],[-.225,1.96,.06],[-.13,1.78,.272],[.02,1.6,.34],[.12,1.47,.345]],t=>.066,col,{flat:fl});taper(B,[[-.2,2.04,-.12],[0,2.05,-.23],[.2,2.04,-.12]],()=>.06,col);
 // 민트 띠와 고름
 const mt=clay(MT,{n:2.4,bump:6}),wst=[];for(let i=0;i<=32;i++){const b=i/32*TAU;wst.push([Math.sin(b)*.4,1.375+.012*Math.sin(b*2),Math.cos(b)*.335])}taper(B,wst,()=>.058,mt,{n:90,flat:Vx(.6,1,.6)});
 const rib=(pts,w)=>taper(B,pts,t=>1*(.75+.25*Math.sin(Math.PI*Math.min(1,t+.15))),mt,{n:46,rad:18,flat:Vx(.028,w,.05),shape:(t,b)=>.16*Math.cos(b*6)*.4});
 for(const s of[-1,1])taper(B,[[s*.02,1.38,.36],[s*.1,1.45,.4],[s*.185,1.42,.375],[s*.17,1.34,.375],[s*.03,1.37,.36]],()=>.034,mt,{flat:Vx(1,1.25,.8)});ball(B,0,1.38,.385,.05,mt,[1,1.1,.8]);
 for(const s of[-1,1])taper(B,[[s*.015,1.36,.38],[s*.05,1.2,.42+.02*lag],[s*.085,1.03,.43+.05*lag],[s*.1,.9,.42+.08*lag]],t=>.045+.018*t,mt,{flat:Vx(1,1,.42)});
 const wind=walk?1:.42;for(const[k0,l]of[[0,1],[1,.78]]){const w=k=>[.14-.22*k0+.12*Math.sin(t*TAU-k*4.6+k0*2)*k,1.36-(.75-.62*wind)*k*l*1.1+wind*.17*Math.sin(t*TAU*4/3-k*5.4+k0*1.7)*k,-.33-1.35*k*l*wind];rib([0,.17,.34,.5,.67,.84,1].map(w),.088)}
 // 머리
 const h=new T.Group();const HS=LOOKS[LOOK].hs;h.scale.setScalar(HS);h.position.set(0,1.95+HS*.58,.05);h.rotation.set(...(o.head??[-.04+(walk?.03*Math.sin(p*TAU*2-.6):.015*Math.sin(t*TAU/3)),0,(walk?-.03*Math.cos(p*TAU):0)]));B.add(h);add(h,headGeo(),skinM());face(h,{blink,look:LOOK,smile:LOOKS[LOOK].smile});
 // 팔
 const arm=(s,el,wr,turn)=>{const sh=[s*.27,1.83,-.02],cl=clay(JK,{n:2.2,bump:6,two:true});ball(B,...sh,.165,cl,[1,1,1]);const pts=[sh,[(sh[0]*.45+el[0]*.55)+s*.02,(sh[1]*.45+el[1]*.55),(sh[2]*.45+el[2]*.55)-.01],el,wr];taper(B,pts,t=>.158+.055*t*t,cl,{rad:32,n:44,shape:(t,b)=>.035*Math.sin(t*24+Math.sin(b)*2)*ss(.3,.6,t)*(1-ss(.8,1,t))+.02*Math.sin(b*4)});
  const d=Vx(...wr).sub(Vx(...el)).normalize(),c=mk(new T.TorusGeometry(.205,.036,14,44),clay(CR,{n:2,bump:4}));c.position.set(...wr);c.quaternion.setFromUnitVectors(Vx(0,0,1),d);B.add(c);const D=mk(new T.CircleGeometry(.2,36),clay("#5c7076",{two:true}));D.position.copy(c.position).addScaledVector(d,-.03);D.quaternion.copy(c.quaternion);B.add(D);
  const w2=c.position.clone().addScaledVector(d,.12);taper(B,[c.position.clone().addScaledVector(d,-.1),c.position.clone().addScaledVector(d,.02),w2],()=>.09,skinP());return{d,w2}};
 const ey=1.36+(walk?.025*Math.sin(p*TAU*2-1.2):.008*Math.sin(t*TAU/3)),ex=fingers!=null?.3:0;
 const hold=(s)=>{const wr=[ex+s*.27,ey-.03,.55],r=arm(s,[s*.52,1.38,.2],wr),H=add(B,handC(),skinP());H.position.set(ex+s*.13,ey-.01,.7);H.rotation.set(-.1,s*-.75,0);H.scale.set(s*-1.05,1.05,1.05);return H};
 hold(1);if(fingers==null)hold(-1);else{const k=raise,el=[mix(-.62,-.77,k),mix(1.3,1.42,k),mix(.05,.26,k)],wr=[mix(-.66,-1.07,k),mix(1.0,1.73,k),mix(.3,.46,k)],r=arm(-1,el,wr),H=add(B,hand3(fingers),skinP());H.position.copy(r.w2).addScaledVector(r.d,.15);H.scale.setScalar(1.12);H.rotation.set(mix(2.4,.04,k),.12,mix(0,.06,k))}
 const e=new T.Object3D();e.position.set(ex,ey+.41,.76);B.add(e);return{g,e}}
// 나한상: 같은 손길로 빚은 돌빛 점토. 한 덩어리로 만들고 표정은 고요하게
const arhat=(()=>{const c={};return k=>c[k]??=(()=>{const F=headF({lobe:.055,neck:false}),hs=.56,hy=1.55,w=1+[.02,-.03,.03,-.02,.0][k],up=k===1||k===4;
  const f=(x,y,z)=>{const s=Math.abs(x);let d=ell(x,y-.2,z-.08,.66*w,.2,.47);d=smin(d,ell(s-.43,y-.19,z-.2,.27,.17,.26),.12);d=smin(d,seg(x,y,z,[0,.3,-.06],[0,.92,-.07],.36*w,.27*w),.18);d=smin(d,seg(s,y,z,[.24*w,1.02,-.07],[.45*w,.66,.02],.145,.15),.1);d=smin(d,seg(s,y,z,[.45*w,.66,.02],[.14,.47,.38],.15,.12),.07);d=smin(d,ell(x,y-.45,z-.42,.17,.075,.1),.05);d=smin(d,seg(x,y,z,[0,1.0,-.06],[0,1.25,-.05],.125),.07);
   // 옷 주름
   const b=Math.atan2(x,z+.1);d-=.011*Math.sin((Math.abs(x)*.7-y*1.3)*15)*ss(1.05,.85,y)*ss(.36,.5,y)+.012*Math.sin(b*15)*ss(.32,.2,y);
   return Math.min(d,F(x/hs,(y-hy)/hs,z/hs)*hs)};return{F,hs,hy,G:sculpt(f,[-.85,-.02,-.62],[.85,1.98,.75],120)}})()})();
function statue(k,tone){const g=new T.Group(),A=arhat(k),q=(s)=>"#"+new T.Color(tone).multiplyScalar(s).getHexString();add(g,A.G,clay(tone,{n:1.6,bump:2.6,rough:.8}));const h=new T.Group();h.position.y=A.hy;h.scale.setScalar(A.hs);g.add(h);face(h,{smile:.22,stone:{F:A.F,ink:q(.34),brow:q(.5)}});
 const m=clay(q(.8),{n:2.2,bump:5});taper(g,[[-.19,1.2,-.02],[-.16,1.08,.17],[-.02,.86,.3],[.13,.66,.36]],()=>.034,m,{flat:Vx(1,1,.6)});taper(g,[[.19,1.2,-.02],[.15,1.08,.17],[.06,.96,.265]],()=>.034,m,{flat:Vx(1,1,.6)});return g}
// 절 부엌채: 돌 기단, 툇마루, 띠살문, 서까래, 기와를 하나씩 쌓는다. 앞은 +z, 처마 폭 약 4.4
const paper=(()=>{let t;return()=>t??=(()=>{const c=document.createElement("canvas");c.width=128;c.height=256;const g=c.getContext("2d"),l=g.createRadialGradient(64,190,10,64,150,170);l.addColorStop(0,"#fff3cf");l.addColorStop(.5,"#ffdc9c");l.addColorStop(1,"#e8a860");g.fillStyle=l;g.fillRect(0,0,128,256);seed=5;for(let i=0;i<260;i++){g.strokeStyle=`rgba(150,95,40,${.05+rnd()*.08})`;g.beginPath();const x=rnd()*128,y=rnd()*256;g.moveTo(x,y);g.lineTo(x+rnd()*26-13,y+rnd()*26-13);g.stroke()}const x=new T.CanvasTexture(c);x.colorSpace=T.SRGBColorSpace;return x})()})();
function hanok(p,{lit=false}={}){seed=61;const WD="#8a5638",WD2="#74452c",WL="#eadcc0",ST=["#a49c90","#8f8a84","#b3a78f","#7f8180"],TI=["#56646b","#4d5a62","#5f6d72","#525f63"],w=q=>q+(rnd()-.5)*.025,G=new T.Group();p.add(G);
 const wood=(A,B,r0,r1=r0,c=WD)=>taper(G,[A,[(A[0]+B[0])/2+(rnd()-.5)*.025,(A[1]+B[1])/2,(A[2]+B[2])/2+(rnd()-.5)*.02],B],t=>mix(r0,r1,t),clay(c,{n:2.6,bump:9}),{rad:14,n:14,shape:(t,b)=>.05*Math.sin(b*4+t*3)});
 // 기단: 모양이 다른 돌을 두 줄로
 for(const[sx,sz,ex,ez]of[[-1.85,1.12,1.85,1.12],[1.85,1.12,1.85,-1],[-1.85,1.12,-1.85,-1]])for(let row=0;row<2;row++){const L=Math.hypot(ex-sx,ez-sz);let a=0;while(a<L-.08){const q=.26+rnd()*.24,m=Math.min(q,L-a),k=(a+m/2)/L,b=mk(lump(new RoundedBoxGeometry(m*.99,.17,.24,5,.065),.022,5),clay(ST[Math.floor(rnd()*4)],{n:1.3,bump:7}));b.position.set(sx+(ex-sx)*k,.09+row*.155,sz+(ez-sz)*k);b.rotation.set((rnd()-.5)*.05,Math.atan2(-(ez-sz),ex-sx)+(rnd()-.5)*.07,(rnd()-.5)*.05);G.add(b);a+=m}}
 const yard=mk(lump(new RoundedBoxGeometry(3.6,.3,2.05,8,.06),.006,3),clay("#c9b592",{n:3,bump:6}));yard.position.set(0,.17,.05);G.add(yard);
 // 벽과 기둥, 인방
 const wall=mk(new RoundedBoxGeometry(2.72,1.3,1.35,6,.05),clay(WL,{n:2.4,bump:6}));wall.position.set(0,1.02,-.18);G.add(wall);const PX=[-1.4,-.47,.47,1.4];
 for(const z of[.55,-.88])for(const x of PX){const b=mk(lump(new T.SphereGeometry(.15,20,14),.04,7),clay(ST[1],{n:1.2,bump:6}));b.scale.y=.45;b.position.set(x,.36,z);G.add(b);wood([x,.38,z],[x,1.76,z],.092,.08)}
 for(const y of[.55,1.42,1.72]){wood([-1.45,y,.56],[1.45,y,.56],.055);for(const x of[-1.4,1.4])wood([x,y,.55],[x,y,-.88],.05)}
 // 띠살문: 창호지 위에 가는 살
 const lights=[];const door=(x,wd,y0,y1)=>{const h=y1-y0,m=new T.MeshBasicMaterial({map:paper(),color:lit?"#ffffff":"#8d8a86",toneMapped:false}),q=new T.Mesh(new T.PlaneGeometry(wd-.03,h-.03),m);q.position.set(x,(y0+y1)/2,.512);G.add(q);lights.push(q);
  for(const s of[-1,1])wood([x+s*wd/2,y0,.535],[x+s*wd/2,y1,.535],.024,.024,WD2);for(const y of[y0,y1])wood([x-wd/2,y,.535],[x+wd/2,y,.535],.024,.024,WD2);const n=Math.round(wd/.07);for(let i=1;i<n;i++)wood([x-wd/2+wd*i/n,y0,.527],[x-wd/2+wd*i/n,y1,.527],.0075,.0075,WD2);for(const k of h>.7?[.1,.15,.2,.47,.52,.57,.82,.87]:[.2,.3,.7,.8])wood([x-wd/2,y0+h*k,.532],[x+wd/2,y0+h*k,.532],.0075,.0075,WD2)};
 door(-.2,.38,.6,1.38);door(.2,.38,.6,1.38);door(-.93,.56,.86,1.36);door(.93,.56,.86,1.36);for(const s of[-1,1]){const h=mk(new T.TorusGeometry(.03,.007,8,20),clay("#3f3a36",{bump:1}));h.position.set(s*.045,.96,.565);G.add(h)}
 // 툇마루와 댓돌, 짚신
 for(let i=0;i<5;i++){const b=mk(lump(new RoundedBoxGeometry(2.86,.05,.1,4,.018),.006,4),clay(i%2?"#a87650":"#b5835a",{n:2.8,bump:8}));b.position.set(w(0),.52+(rnd()-.5)*.008,.66+i*.102);G.add(b)}for(const x of[-1.32,-.45,.45,1.32])wood([x,.32,1.05],[x,.5,1.05],.05);wood([-1.45,.5,1.1],[1.45,.5,1.1],.036);
 {const b=mk(lump(new RoundedBoxGeometry(.72,.16,.3,6,.07),.03,4),clay(ST[2],{n:1.2,bump:7}));b.position.set(0,.4,1.33);G.add(b);const b2=mk(lump(new RoundedBoxGeometry(.9,.18,.34,6,.08),.03,4),clay(ST[0],{n:1.2,bump:7}));b2.position.set(.02,.09,1.5);G.add(b2);for(const s of[-1,1]){const f=mk(new T.SphereGeometry(.07,20,14),clay("#c4974a",{n:3,bump:9}));f.scale.set(.62,.35,1.35);f.position.set(s*.065,.5,1.34);f.rotation.y=s*.12;G.add(f);const o=mk(new T.TorusGeometry(.036,.013,8,18),clay("#d9b36a",{n:3,bump:9}));o.rotation.x=1.35;o.scale.y=1.5;o.position.set(s*.063,.522,1.32);G.add(o)}}
 // 지붕: 가운데가 처지고 추녀 끝이 들린다
 const RW=2.12,RD=1.62,RP=(u,t,side)=>{const W=RW*(1-.05*t),lift=.3*Math.abs(u)**2.6*(1-t)**1.2+.13*u*u*t;return Vx(u*W,1.72+.98*(.62*t+.38*t*t)+lift,-.16+side*(RD*(1-t)+.05*Math.abs(u)**3*(1-t)))};
 for(const side of[1,-1]){const g=new T.PlaneGeometry(1,1,110,44),v=g.attributes.position;for(let i=0;i<v.count;i++){const u=v.getX(i)*2,t=v.getY(i)+.5,q=RP(u,t,side),k=(t*13)%1;v.setXYZ(i,q.x,q.y-.05+.022*(1-k)-.02*Math.cos(u*TAU*11.5),q.z)}g.computeVertexNormals();const m=mk(g,clay(TI[1],{n:4,bump:5,two:true}));G.add(m);
  // 처마 밑면
  const e=new T.PlaneGeometry(1,1,60,10),ev=e.attributes.position;for(let i=0;i<ev.count;i++){const u=ev.getX(i)*2,t=(ev.getY(i)+.5)*.62,q=RP(u,t,side);ev.setXYZ(i,q.x*.985,q.y-.15,q.z-side*.03)}e.computeVertexNormals();G.add(mk(e,clay("#a5714c",{n:3,bump:7,two:true})));
  const n=23;for(let i=0;i<=n;i++){const u=-1+2*i/n,c=TI[Math.floor(rnd()*4)],ju=(rnd()-.5)*.006;taper(G,[0,.2,.4,.6,.8,1].map(t=>RP(u+ju,t,side).add(Vx(0,.012,0))),t=>.056*(1-.12*((t*13)%1)),clay(c,{n:3,bump:7}),{rad:12,n:78});const q=RP(u+ju,0,side),d=mk(new T.CylinderGeometry(.064,.06,.045,22),clay(c,{n:1.4,bump:5}));d.rotation.x=Math.PI/2+side*.2;d.position.set(q.x,q.y+.004,q.z+side*.012);G.add(d);const k=mk(new T.TorusGeometry(.034,.008,8,18),clay("#7d898c",{bump:2}));k.position.set(q.x,q.y+.006,q.z+side*.038);k.rotation.x=side*.2;G.add(k)}
  // 서까래
  for(let i=0;i<=20;i++){const u=-.93+1.86*i/20,a=RP(u,.02,side),b=RP(u*.96,.52,side);wood([a.x,a.y-.175,a.z-side*.04],[b.x,b.y-.21,b.z],.041,.041,"#b07a50");const c=mk(new T.CylinderGeometry(.037,.037,.012,18),clay("#ecd3a4",{bump:2}));c.rotation.x=Math.PI/2;c.position.set(a.x,a.y-.176,a.z-side*.034);G.add(c)}
  taper(G,[-1,-.75,-.5,-.25,0,.25,.5,.75,1].map(u=>RP(u,.0,side).add(Vx(0,-.085,-side*.02))),()=>.045,clay(WD,{n:3,bump:8}),{n:80,rad:12})}
 // 용마루와 내림마루
 const ridge=[-1,-.75,-.5,-.25,0,.25,.5,.75,1].map(u=>RP(u,1,1));for(const[y,q,c]of[[.05,.1,TI[1]],[.14,.085,TI[2]],[.215,.075,TI[0]]])taper(G,ridge.map(v=>v.clone().add(Vx(0,y,0))),()=>q,clay(c,{n:3,bump:7}),{n:90,rad:16,flat:Vx(1,.75,1)});
 for(const s of[-1,1]){const e=RP(s,1,1);const o=mk(lump(new T.SphereGeometry(.13,24,18),.05,7),clay(TI[2],{n:1.4,bump:7}));o.scale.set(.6,1.35,.9);o.position.set(e.x,e.y+.17,e.z);G.add(o);for(const side of[1,-1])taper(G,[1,.8,.6,.4,.2,.03].map(t=>RP(s*.985,t,side).add(Vx(0,.05,0))),()=>.082,clay(TI[0],{n:3,bump:7}),{n:44,rad:14});
  // 박공벽
  const g=new T.Shape();g.moveTo(-1.02,0);g.lineTo(.7,0);g.lineTo(-.16,.95);const m=mk(new T.ShapeGeometry(g),clay(WL,{n:2,bump:6,two:true}));m.rotation.y=-Math.PI/2;m.position.set(s*1.37,1.66,0);m.scale.z=1;G.add(m)}
 return lights}
// 풀포기
function tuft(p,x,y,z,s=1,c="#7d8c52"){for(let i=0;i<5;i++){const a=(i-2)*.32+(rnd()-.5)*.2,h=(.16+rnd()*.12)*s;taper(p,[[x+a*.06*s,y-.03,z],[x+a*.12*s,y+h*.55,z+.01],[x+a*.32*s,y+h,z+.03*s]],t=>.02*s*(1-t*.8),clay(c,{n:2,bump:4}),{n:7,rad:7})}}
// 봉수대: 크기가 다른 돌을 어긋나게 쌓는다
function beacon(p,x,y,z,R,H,rows){seed=83;const ST=["#a49c90","#8f8a84","#b3a78f","#7f8180","#9c9079"],core=mk(new T.CylinderGeometry(R*.78,R*.95,H,40),clay("#5f574d",{n:4,bump:8}));core.position.set(x,y+H/2,z);p.add(core);const h=H/rows;
 for(let k=0;k<rows;k++){const q=R*(1-.2*k/rows);let a=rnd()*.6;const end=a+TAU;while(a<end-.05){const w=Math.min(end-a,(h*(.95+rnd()*1.0))/q),L=w*q*1.0,b=mk(lump(new RoundedBoxGeometry(L,h*(1.0+rnd()*.06),h*.9,7,h*.3),.035,2.2/h),clay(ST[Math.floor(rnd()*5)],{n:1.3,bump:8})),m=a+w/2;b.position.set(x+Math.sin(m)*q*(1+(rnd()-.5)*.04),y+h*(k+.5),z+Math.cos(m)*q*(1+(rnd()-.5)*.04));b.rotation.set((rnd()-.5)*.1,m,(rnd()-.5)*.1);p.add(b);a+=w}
  if(k%2===0)for(let i=0;i<3;i++){const m=rnd()*TAU,b=mk(lump(new T.SphereGeometry(h*.26,18,12),.12,16),clay("#7d8c52",{n:3,bump:10}));b.scale.set(1.5,.4,.8);b.position.set(x+Math.sin(m)*q*1.09,y+h*(k+1),z+Math.cos(m)*q*1.09);b.rotation.y=m;p.add(b)}}
 for(let i=0;i<6;i++)cap(p,[x+Math.cos(i)*R*.5,y+H-.1*R,z+Math.sin(i)*R*.5],[x-Math.cos(i+.4)*R*.45,y+H-.06*R,z-Math.sin(i+.4)*R*.45],R*.07,clay("#4a3328",{n:2,bump:9}))}
// 부엌: 흙벽, 통나무 기둥, 돌과 흙으로 쌓은 부뚜막
function kitchen(S){seed=29;const WD="#7a5038",WD2="#64402d",EA="#c2a37c",ST=["#a49c90","#8f8a84","#b3a78f","#7f8180"],L=(A,B,r0,r1=r0,c=WD)=>taper(S,[A,[(A[0]+B[0])/2+(rnd()-.5)*r0*.5,(A[1]+B[1])/2,(A[2]+B[2])/2],B],t=>mix(r0,r1,t),clay(c,{n:2.4,bump:10}),{rad:20,n:26,shape:(t,b)=>.05*Math.sin(b*4+t*4)+.025*Math.sin(b*9)});
 const pl=(w,h,sx,sy,f,c,o)=>{const g=new T.PlaneGeometry(w,h,sx,sy),v=g.attributes.position;for(let i=0;i<v.count;i++)v.setZ(i,f(v.getX(i),v.getY(i)));g.computeVertexNormals();return mk(g,clay(c,o))};
 const fl=pl(13,9,150,100,(x,y)=>.025*Math.sin(x*2.3+y)+.018*Math.sin(y*3.1-x*1.4),"#a68763",{n:7,bump:8});fl.rotation.x=-Math.PI/2;S.add(fl);
 const wl=pl(13,9,150,100,(x,y)=>.035*Math.sin(x*1.7+y*1.1)+.02*Math.sin(y*3.3-x*2.1),"#cdb18a",{n:6,bump:8});wl.position.set(0,3.4,-1.72);S.add(wl);
 // 흙벽에 섞인 지푸라기
 for(let i=0;i<90;i++){const x=(rnd()-.5)*8,y=.4+rnd()*4.6,a=rnd()*3;taper(S,[[x,y,-1.69],[x+Math.cos(a)*.07,y+Math.sin(a)*.05,-1.675],[x+Math.cos(a)*.15,y+Math.sin(a)*.09,-1.69]],()=>.008,clay("#dcc391",{bump:2}),{n:5,rad:5})}
 L([-2.72,-.1,-1.45],[-2.68,5,-1.5],.22,.19);L([2.75,-.1,-1.45],[2.7,5,-1.5],.22,.19);L([-5,4.3,-1.42],[5,4.24,-1.42],.21);L([-2.7,2.0,-1.62],[-.35,2.02,-1.62],.09,.09,WD2);
 // 창
 const win=box(S,-1.45,3.02,-1.66,1.32,1.16,.08,new T.MeshBasicMaterial({color:"#33496f",toneMapped:false}),.03);for(let i=1;i<7;i++)L([-2.1+i*.187,2.42,-1.6],[-2.1+i*.187,3.62,-1.6],.021,.021,WD2);for(const y of[2.62,2.72,2.97,3.07,3.32,3.42])L([-2.1,y,-1.585],[-.8,y,-1.585],.02,.02,WD2);
 L([-2.28,2.38,-1.55],[-.62,2.38,-1.55],.085);L([-2.28,3.66,-1.55],[-.62,3.66,-1.55],.085);L([-2.13,2.36,-1.53],[-2.13,3.68,-1.53],.078);L([-.77,2.36,-1.53],[-.77,3.68,-1.53],.078);
 // 부뚜막
 const bd=mk(lump(new RoundedBoxGeometry(3.86,1.5,2.08,24,.2),.012,3),clay(EA,{n:3.2,bump:9}));bd.position.set(.1,.72,0);S.add(bd);const tp=mk(lump(new RoundedBoxGeometry(4.08,.24,2.24,24,.1),.01,3),clay("#b59268",{n:3.2,bump:9}));tp.position.set(.1,1.44,0);S.add(tp);
 for(const s of[-1,1]){let x=.98;while(x<1.95){const w=.24+rnd()*.2;for(const[y,h]of[[.13,.25],[.37,.21]]){const b=mk(lump(new RoundedBoxGeometry(w*(.94+rnd()*.05),h,.22,8,.085),.04,5),clay(ST[Math.floor(rnd()*4)],{n:1.4,bump:8}));b.position.set(.1+s*(x+w/2),y+(rnd()-.5)*.03,1.03);b.rotation.z=(rnd()-.5)*.1;S.add(b)}x+=w}}
 const hole=new T.Shape();hole.moveTo(-.64,0);hole.lineTo(-.64,.5);hole.absarc(0,.5,.64,Math.PI,0,true);hole.lineTo(.64,0);const hm=new T.Mesh(new T.ShapeGeometry(hole,40),new T.MeshStandardMaterial({color:"#241611",roughness:1}));hm.position.set(.1,.02,1.075);hm.receiveShadow=true;S.add(hm);
 // 아궁이 테두리: 쐐기 모양 돌
 {const put=(x,y,rz,w,h)=>{const b=mk(lump(new RoundedBoxGeometry(w,h,.34,9,.09),.045,5),clay(ST[Math.floor(rnd()*4)],{n:1.4,bump:8}));b.position.set(x,y,1.1+(rnd()-.5)*.03);b.rotation.z=rz+(rnd()-.5)*.09;S.add(b)};for(const s of[-1,1]){put(.1+s*.79,.15,0,.33,.31);put(.1+s*.78,.42,0,.3,.24)}let a=.02;while(a<Math.PI-.1){const w=Math.min(.36+rnd()*.14,Math.PI-a),m=a+w/2;put(.1-Math.cos(m)*.78,.52+Math.sin(m)*.78,Math.PI/2-m,w*.76,.27+rnd()*.05);a+=w}}
 // 가마솥과 뚜껑
 lathe(S,.1,1.5,0,[[0,0],[.88,.02],[1.1,.2],[1.17,.4],[1.31,.44],[1.34,.49],[1.31,.54],[1.16,.55]],clay("#484a4c",{n:3,bump:8,rough:.6}));lathe(S,.1,2.03,0,[[1.18,0],[1.16,.05],[1.0,.14],[.8,.2],[.79,.225],[.55,.28],[.54,.3],[.2,.34],[.12,.36],[.1,.42],[.16,.47],[.15,.53],[0,.56]],clay("#565859",{n:3,bump:8,rough:.6}));for(const s of[-1,1])taper(S,[[.1+s*1.28,1.98,.3],[.1+s*1.5,1.99,.18],[.1+s*1.5,1.99,-.02],[.1+s*1.28,1.98,-.12]],()=>.055,clay("#484a4c",{bump:6}));
 // 장작: 굵기와 길이가 다르다
 for(const[x,y,q]of[[-3.0,.17,.17],[-2.64,.15,.15],[-2.3,.14,.14],[-2.82,.45,.15],[-2.49,.42,.14],[-2.66,.69,.14]]){const z=1.85+rnd()*.25;L([x,y,.7],[x+(rnd()-.5)*.06,y,z],q,q*.95,["#7d5439","#8a6042","#6f4a33"][Math.floor(rnd()*3)]);const e=mk(lump(new T.CylinderGeometry(q*.92,q*.92,.035,26),.03,8),clay("#dcb98a",{n:1.6,bump:5}));e.rotation.x=Math.PI/2;e.position.set(x,y,z+.02);S.add(e);for(const k of[.6,.3]){const t=mk(new T.TorusGeometry(q*k,.006,6,24),clay("#b98f60",{bump:1}));t.position.set(x,y,z+.04);S.add(t)}}
 // 팥 바구니: 엮은 테
 for(let i=0;i<7;i++){const q=.4+.24*Math.sin(i/6*1.3);taper(S,Array.from({length:25},(_,k)=>{const a=k/24*TAU;return[2.05+Math.cos(a)*q,.06+i*.052,1.85+Math.sin(a)*q]}),()=>.034,clay(i%2?"#c49a5e":"#b0854b",{n:5,bump:9}),{n:90,rad:10,shape:(t,b)=>.22*Math.sin(t*TAU*13+i*Math.PI)})}
 const bk=mk(new T.CylinderGeometry(.56,.42,.3,36),clay("#a77c45",{n:3,bump:8}));bk.position.set(2.05,.19,1.85);S.add(bk);for(let i=0;i<90;i++){const a=rnd()*6.28,q=Math.sqrt(rnd())*.52;ball(S,2.05+Math.cos(a)*q,.35+(.52-q)*.28+rnd()*.03,1.85+Math.sin(a)*q,.055,clay("#8a3a38",{bump:2,rough:.6}),[1.25,1,1])}
 // 선반과 그릇, 걸어 둔 것
 L([.75,3.05,-1.42],[2.62,3.05,-1.42],.055);L([.75,3.05,-1.2],[2.62,3.05,-1.2],.05);for(const[x,q,c]of[[1.1,.2,"#e8dcc4"],[1.58,.24,"#b9a68c"],[2.12,.2,"#8fa39a"]]){lathe(S,x,3.1,-1.3,[[0,0],[q*.5,0],[q*.55,.04],[q*.95,q*.65],[q,q*.85],[q*.9,q*.85],[q*.5,.1]],clay(c,{n:2,bump:5}));lathe(S,x,3.16,-1.3,[[0,0],[q*.5,0],[q*.55,.04],[q*.95,q*.65],[q,q*.85],[q*.9,q*.85],[q*.5,.1]],clay(c,{n:2,bump:5}))}
 for(const[x,y]of[[1.15,2.55],[1.45,2.5]]){L([x,3.0,-1.38],[x,y,-1.45],.012,.012,"#c9a96a");for(let k=0;k<5;k++)ball(S,x+(k%2?.055:-.055),y+.13*k-.2,-1.46,.075,clay("#ecdfc8",{n:1.5,bump:5}),[1,1.05,.9])}
 {const g=ball(S,2.1,2.5,-1.5,.2,clay("#d3a45c",{n:1.6,bump:6}),[1,1.15,.5]);L([2.1,2.7,-1.48],[2.12,3.0,-1.4],.035,.03,"#d3a45c")}
 return win}
// 나한전: 널마루, 단, 기둥과 공포
function hall(S,front){seed=37;const pal=["#8a6047","#7f573f","#946a4f"],RD="#8f4a3a",TE="#4d7a70",OC="#c79a58";for(let i=-9;i<10;i++){const b=mk(lump(new RoundedBoxGeometry(.965,.12,9,6,.022),.006,3),clay(pal[(i+9)%3],{n:3.4,bump:9}));b.position.set(i*.95,-.06+(rnd()-.5)*.012,3);S.add(b)}
 for(let i=-10;i<11;i++){const b=mk(new RoundedBoxGeometry(.815,8,.12,3,.02),clay(i%2?"#52736c":"#4a6963",{n:3,bump:7}));b.position.set(i*.8,3,-1.95+(rnd()-.5)*.02);S.add(b)}
 // 단: 액자 같은 칸에 연꽃
 box(S,0,.42,-.3,9.6,.86,2.2,clay(RD,{n:4,bump:7}),.08);box(S,0,.9,-.3,9.9,.13,2.46,clay(OC,{n:4,bump:7}),.055);box(S,0,.04,-.25,9.9,.16,2.4,clay("#74452c",{n:4,bump:7}),.05);
 for(let i=-3;i<=3;i++){const x=i*1.34;for(const[a,b,w,h]of[[0,.74,1.16,.05],[0,.17,1.16,.05],[-.56,.455,.05,.6],[.56,.455,.05,.6]])box(S,x+a,b,.83,w,h,.06,clay(OC,{n:2,bump:5}),.02);for(let k=0;k<5;k++){const a=(k-2)*.5,q=ball(S,x+Math.sin(a)*.13,.4+Math.cos(a)*.12,.83,.13,clay(k%2?"#d99a86":"#e6b6a0",{n:1.5,bump:5}),[.42,1,.3]);q.rotation.z=-a}taper(S,[[x-.36,.3,.83],[x-.15,.25,.85],[x+.15,.27,.85],[x+.36,.32,.83]],()=>.022,clay("#7f9a7e",{bump:4}))}
 const post=(x,z,q)=>{taper(S,[[x,-.05,z],[x+.02,3,z],[x,7,z]],t=>q*(1-.08*t),clay(RD,{n:3.4,bump:9}),{rad:34,n:40,shape:(t,b)=>.02*Math.sin(b*5+t*4)});const b=mk(lump(new T.SphereGeometry(q*1.6,30,20),.04,4),clay("#a49c90",{n:1.6,bump:7}));b.scale.y=.32;b.position.set(x,.03,z);S.add(b)};
 for(const x of[-4.4,4.4])post(x,-1.1,.27);if(front)for(const x of[-2.25,2.35])post(x,6.2,.33);
 box(S,0,4.55,-1.2,11,.44,.46,clay(TE,{n:4,bump:7}),.1);box(S,0,4.28,-1.12,11,.1,.5,clay(OC,{n:4,bump:6}),.04);for(let i=-6;i<=6;i++){const x=i*.78;box(S,x,4.12,-1.05,.34,.2,.46,clay(i%2?"#b98a50":"#5f8a7d",{n:1.6,bump:6}),.07);box(S,x,3.95,-1.02,.2,.16,.36,clay(i%2?"#5f8a7d":"#a85a45",{n:1.6,bump:6}),.06);ball(S,x,4.55,-.95,.1,clay(i%2?"#d9b98a":"#b8705a",{bump:4}),[1,1,.35])}
 // 연등
 for(const[x,y]of[[-3.0,3.52],[3.0,3.52]]){taper(S,[[x,4.2,-.75],[x,3.9,-.75],[x,y+.25,-.75]],()=>.014,clay("#74452c"),{n:6,rad:8});for(const[k,q,h]of[[9,.2,.0],[7,.13,.09]])for(let i=0;i<k;i++){const a=i/k*TAU+h*4,m=ball(S,x+Math.cos(a)*q,y+h,-.75+Math.sin(a)*q,.13,clay("#e3a694",{n:1.5,bump:5}),[.62,1,.34]);m.rotation.set(0,Math.PI/2-a,0);m.rotateX(.35)}}
}
// 소나무: 산들 머리의 나무처럼 굽은 줄기에 뭉게뭉게 얹힌 솔잎
const padG=(()=>{const c={};return k=>c[k]??=(()=>{seed=300+k*17;const b=Array.from({length:13},(_,i)=>{const a=i*2.4,r=Math.sqrt(i/13)*.72;return[Math.cos(a)*r,.13*(1-r)+rnd()*.05,Math.sin(a)*r*.85,.25+rnd()*.09]}),lo=new T.Color("#1d4a2c"),hi=new T.Color("#86a83c");return sculpt((x,y,z)=>{let d=9;for(const[a,e,f,r]of b)d=smin(d,ell(x-a,y-e,z-f,r,r*.74,r),.05);return d-.012*Math.sin(x*31)*Math.sin(y*27)*Math.sin(z*29)},[-1.15,-.35,-1.05],[1.15,.55,1.05],44,(x,y,z)=>lo.clone().lerp(hi,ss(-.12,.36,y)))})()})();
function pine(p,x,y,z,s,k=0,tint="#ffffff"){const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(s);g.rotation.y=k*1.3;p.add(g);const m=k%2?-1:1,bark=clay("#7d4c30",{n:2.4,bump:9}),leaf=clay(tint,{vc:true,n:2.2,bump:7,rough:.8});
 taper(g,[[0,-.12,0],[.05*m,.3,.02],[-.13*m,.68,0],[.06*m,1.05,.03],[-.02*m,1.4,0]],t=>.125*(1-t*.62)+.05*(1-ss(0,.13,t)),bark,{rad:14,n:24});taper(g,[[-.1*m,.66,0],[-.34*m,.86,.05],[-.5*m,1.0,.05]],t=>.055*(1-t*.5),bark,{rad:10,n:12});taper(g,[[.04*m,.98,0],[.28*m,1.12,.03],[.44*m,1.26,0]],t=>.05*(1-t*.5),bark,{rad:10,n:12});
 [[-.5*m,1.04,.05,.42],[.45*m,1.29,.02,.44],[-.13*m,1.5,-.06,.52],[.12*m,1.78,.0,.36]].forEach(([a,b,c,r],i)=>{const o=add(g,padG((k+i)%4),leaf);o.position.set(a,b,c);o.scale.set(r,r*.95,r);o.rotation.y=i*2+k});g.traverse(o=>{if(o.geometry)o.geometry.userData.keep=true});return g}
const LT={key:[-5,9,5],keyC:"#dfe6f5",keyI:2.1,skyC:"#a9bfe0",skyI:1.7,amb:.75,ambC:"#b4c1dc"};

async function film(cut,from,to,f){const L0=still!=null?still.split(",").map(Number):Array.from({length:Math.round((to-from)*FPS)},(_,i)=>from+i/FPS);const rg=(new URLSearchParams(location.search).get("range")||"0,9999").split(",");for(const t of L0.slice(+rg[0],+rg[1])){await f(t,still!=null?`${cut}-t${t}.jpg`:`f/${cut}/${String(Math.round((t-from)*FPS)).padStart(4,"0")}.jpg`)}await window.L(cut+" "+L0.length)}

if(q==="look"){const o={at:[0,1.4,0],key:[-4,7,7],keyC:"#fff6e8",keyI:2.7,skyC:"#ffffff",skyI:1.8,amb:.85,ambC:"#fff4ea",pts:[{p:[0,-50,0],c:"#000",i:0}],bloom:0};const bg=g=>{g.fillStyle="#fffdf8";g.fillRect(0,0,W,H0)};const m=new URLSearchParams(location.search).get("m");
 const jobs=m==="hand"?[0,1,2,3].map(f=>["hand"+f,{fingers:f},0,[-.72,2.1,4],[-.72,2.1,.5],15]):[["body",{fingers:3,t:.5,blink:0},0,[0,1.8,9.4],[0,1.62,0],24],["face",{t:.5,blink:0},.0,[0,2.6,5],[0,2.52,0],20],["walk",{walk:true,p:.02,t:.4,blink:0},.75,[0,1.75,9.4],[0,1.62,0],24]];
 for(const[n,a,ry,cp,l,f]of jobs){const S=new T.Scene(),r=rig(S,{size:4}),cam=camera(cp,l,f),{g,e}=novice(a);g.rotation.y=ry;S.add(g);S.updateMatrixWorld(true);ember(S,e.getWorldPosition(Vx()),.74,cam,.3);draw(S,r,{...o,cam,look:l});await out(`look-${LOOK}-${n}.jpg`,o,bg)}}
// 1장 컷 1. 밤의 절
if(q==="f1"){
 const S=new T.Scene(),g=new T.PlaneGeometry(30,22,260,190);g.rotateX(-Math.PI/2);g.translate(0,0,-5);const p=g.attributes.position,col=new Float32Array(p.count*3),A=new T.Color("#5b7048"),B=new T.Color("#8a9660"),P=new T.Color("#d9bd8e"),C=new T.Color(),gh=(x,z)=>.09*Math.sin(x*.9+z)*ss(2,3.4,Math.hypot(x,z+1))+Math.max(0,-z-4)*.12;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),d=Math.abs(x-.35-.5*Math.sin(z*.5)),e=z<.3?1:ss(.6,.78,d);p.setY(i,gh(x,z));C.copy(A).lerp(B,.5+.5*Math.sin(x*.8+z)).lerp(P,1-e);col.set([C.r,C.g,C.b],i*3)}g.setAttribute("color",new T.BufferAttribute(col,3));g.computeVertexNormals();S.add(mk(g,mat("#fff",{vc:true,n:14,bump:3})));
 const hs=new T.Group();hs.position.set(.15,-.02,-1.1);hs.rotation.y=.36;hs.scale.setScalar(1.24);S.add(hs);const lights=hanok(hs,{lit:true});
 // 굴뚝
 {const c=Vx(2.75,0,-1.9);for(let k=0;k<6;k++)for(let i=0;i<7;i++){const a=i/7*TAU+k*.45,b=mk(lump(new T.SphereGeometry(.15,18,14),.06,6),clay(["#b08a64","#a49c90","#9c7a5a"][(i+k)%3],{bump:6}));b.scale.set(1.1,.62,1);b.position.set(c.x+Math.cos(a)*(.27-k*.012),.1+k*.2,c.z+Math.sin(a)*(.27-k*.012));S.add(b)}}
 for(const[x,z,s,k,c]of[[-3.5,-2.4,2.3,0,"#ffffff"],[3.7,-2.8,2.5,1,"#d6ecff"],[-1.7,-4.6,2.5,2,"#d6ecff"],[1.9,-5.2,2.7,3,"#ffffff"],[-5.4,-4.5,2.6,1,"#ffd9a0"],[5.6,-5,2.7,2,"#ffd9a0"]])pine(S,x,gh(x,z)-.05,z,s,k,c);pine(S,-2.75,-1.9,5.2,1.9,1,"#76868c");
 for(let i=0;i<7;i++)ball(S,-12+i*4,-2.6+(i%3)*.5,-14,5+(i%3)*.8,["#4a6488","#577396","#43597a"][i%3],[1.15,1,.6],{n:9});
 for(let i=0;i<12;i++){const x=(i%2?1.25:-.55)+(i%3)*.12,z=.9+i*.3,b=mk(lump(new T.SphereGeometry(.13+(i%3)*.04,20,14),.05,6),clay(["#8d8a88","#a99d8f"][i%2],{bump:4}));b.scale.y=.7;b.position.set(x+.5*Math.sin(z*.5),gh(x,z)+.05,z);S.add(b)}
 for(let i=0;i<40;i++){const x=(i%2?1:-1)*(1.5+rnd()*3),z=1+rnd()*3.4;tuft(S,x,gh(x,z),z,1,["#7d8c52","#94a063","#6b7a48"][i%3])}
 const r=rig(S,{size:7,pts:1}),cam=camera([0,2.6,11.8],[0,1.9,0],32);
 await film(q,0,2.2,async(t,n)=>{const k=(1+.12*Math.sin(t*17)+.09*Math.sin(t*29))*(1-.45*ss(1.5,1.7,t)+.3*ss(1.8,1.95,t));lights.forEach(l=>l.material.color.set("#ffffff").multiplyScalar(Math.min(1.08,.3+.7*k)));cam.position.set(0,2.6,11.8-.35*t/2.2);
  draw(S,r,{...LT,cam,look:[0,1.9,0],at:[0,1.2,0],ap:.07,keyI:2.5,pts:[{p:[.75,1.1,1.5],c:"#ffb060",i:8*k}]});const c=proj([2.75,1.45,-1.9],cam);await out(n,{sat:1.02},g=>night(g,[150,120,44],t),g=>{g.globalCompositeOperation="screen";for(let i=0;i<6;i++){const u=(t/2.6+i/6)%1;g.globalAlpha=Math.sin(u*Math.PI)*.16;g.filter="blur(9px)";g.fillStyle="#cfdcff";g.beginPath();g.ellipse(c[0]+u*46+Math.sin(u*6+i)*7,c[1]-u*150,9+u*22,12+u*26,.3,0,TAU);g.fill()}g.filter="none";g.globalAlpha=1;g.globalCompositeOperation="source-over"})})}
// 1장 컷 2, 3. 꺼지는 아궁이
if(q==="f2"||q==="f3"){
 const S=new T.Scene();const win=kitchen(S);
 const logs=[];for(const[a,b]of[[[-.32,.12,1.2],[.42,.2,1.42]],[[.5,.12,1.2],[-.2,.22,1.45]],[[.1,.1,1.15],[.12,.3,1.55]]])cap(S,a,b,.085,"#33211b",{bump:7,n:2});
 const coalM=new T.MeshStandardMaterial({color:"#2a1613",roughness:1,emissive:"#f0662a",bumpMap:tex(3),bumpScale:4});seed=77;for(let i=0;i<16;i++){const a=rnd()*TAU,d=Math.sqrt(rnd())*.42,b=mk(lump(new T.SphereGeometry(.055+rnd()*.045,16,12),.09,9),coalM);b.position.set(.1+Math.cos(a)*d,.06+rnd()*.05,1.42+Math.sin(a)*.2);S.add(b)}
 const r=rig(S,{size:6,pts:2}),near=q==="f2",cam=near?camera([.1,1.55,6.4],[.1,1.02,0],31):camera([0,2.7,8.9],[-.12,1.72,0],33),look=near?[.1,1.02,0]:[-.12,1.72,0];
 await film(q,...(near?[2.2,6.4]:[6.4,9.4]),async(t,n)=>{const G=new T.Group();S.add(G);const k=near?mix(1,.3,ss(3.5,4.15,t))+.55*ss(4.2,4.4,t)-.85*ss(4.55,5.35,t):0,co=near?mix(1,.4,ss(5,6.4,t)):.4;coalM.emissiveIntensity=co*(.5+.16*Math.sin(TAU*t*2/3)+.07*Math.sin(TAU*t*4/3+1));
  if(k>.03)for(const[x,z,h,a,b,ph]of[[-.3,1.3,.78,"#ff7a18","#f0400a",0],[.5,1.3,.74,"#ff7a18","#f0400a",2.2],[.1,1.33,1.15,"#ff8a1e","#f5520c",4],[-.1,1.5,.7,"#ffc53a","#ff9420",1.2],[.32,1.5,.64,"#ffc53a","#ff9420",3.2],[.1,1.6,.5,"#ffe07a","#ffb030",5]])flame(G,x,.05,z,h*Math.max(.02,k),a,b,t,ph);
  for(let i=0;i<14;i++){const u=(t/1.5+i*.37)%1,born=t-u*1.5;if(near&&born<4.7)spark(G,.1+Math.sin(i*2.1+u*3)*.45,.4+u*1.6,1.6+u*.5,.026*(1-u)*(born>4.2&&born<4.6?1.7:1),"#ffcf5a")}
  const fl=1+.11*Math.sin(t*17)+.08*Math.sin(t*29);
  draw(S,r,{cam,look,at:[0,1,0],ap:.03,key:[-4,6,6],keyC:cmix("#dbe2f0","#ffdcb4",Math.max(0,k)*.7),keyI:1.55,skyC:cmix("#a9b8d8","#ffdcb8",Math.max(0,k)*.7),skyI:1.3,amb:.48,ambC:"#b0badb",pts:[{p:[.1+.12*Math.sin(t*9),.85+.1*Math.sin(t*13),2.2],c:"#ff9c50",i:12*Math.max(0,k)*fl,r:.4},{p:[.1,.35,1.75],c:"#ff8a48",i:2*Math.max(0,k)*fl+.75*co*(1+.25*Math.sin(TAU*t*2/3)),r:.12}]});
  const h=proj([.1,.75,1.5],cam),z=near?1.5:1,al=near?ss(4.9,5.8,t):1;
  await out(n,{sat:1.02},null,g=>{if(!al)return;g.globalCompositeOperation="screen";for(let i=0;i<10;i++){const u=(t/3+i/10)%1;g.globalAlpha=al*Math.sin(u*Math.PI)**1.2*.2;g.filter=`blur(${(7+u*9)*z}px)`;g.fillStyle="#b9c6f2";g.beginPath();g.ellipse(h[0]+Math.sin(u*TAU*1.1+i*.7)*(10+u*38)*z,h[1]-u*300*z,(9+u*30)*z,(20+u*34)*z,Math.sin(u*5+i)*.5,0,TAU);g.fill()}g.filter="none";g.globalAlpha=1;g.globalCompositeOperation="source-over"});clear(G)})}

if(q==="c1"){
 const S=new T.Scene();const hills=[[2.4,-3.6,4.7,2.3],[-2.9,-4.4,3.9,2.2],[-.4,-1.8,2.1,1.6],[-4.2,-.6,2.2,1.6],[4.3,0,2.1,1.6],[2.3,1.6,1,1.2],[-2.2,2.4,.5,1.4],[.3,-6.5,4.2,2.6],[-6,-8,4.6,2.8],[5.8,-8,4.4,2.8],[-7,-3,3,2.4],[7,-3.5,3.2,2.4]];
 const H=(x,z)=>{let h=0;for(const[a,b,c,r]of hills){const d=Math.hypot(x-a,z-b)/r;h=Math.log(Math.exp(h*2.4)+Math.exp(2.4*c*Math.exp(-d*d*.8)))/2.4}return h-.4};
 const road=new T.CatmullRomCurve3([[2.15,-2.7],[1.2,-2.05],[-.1,-1.2],[-1.55,-.3],[-1.35,.75],[.2,1.05],[1.35,1.85],[.75,2.9],[-.75,3.45],[-1.55,3.9]].map(a=>new T.Vector3(a[0],0,a[1])));const RP=road.getSpacedPoints(200);
 const g=new T.PlaneGeometry(22,17,620,510);g.rotateX(-Math.PI/2);g.translate(0,0,-1.5);const p=g.attributes.position,col=new Float32Array(p.count*3),A=new T.Color("#5a7048"),B=new T.Color("#93a062"),P=new T.Color("#e0c795"),C=new T.Color();
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);let d=9;for(const r of RP){const e=(r.x-x)**2+(r.z-z)**2;if(e<d)d=e}d=Math.sqrt(d);const e=T.MathUtils.smoothstep(d,.2,.27);p.setY(i,H(x,z)-(1-e)*.05);C.copy(A).lerp(B,.5+.5*Math.sin(x*.9+z*.6+1)).lerp(P,1-e);col.set([C.r,C.g,C.b],i*3)}
 g.setAttribute("color",new T.BufferAttribute(col,3));g.computeVertexNormals();S.add(mk(g,mat("#fff",{vc:true,n:16,bump:3})));
 const tree=(x,z,s,c,k)=>pine(S,x,H(x,z)-.03,z,s*.62,k,c);
 let k=0;while(k<34){const x=(rnd()-.5)*10,z=-6+rnd()*10.5;let d=9;for(const r of RP)d=Math.min(d,Math.hypot(r.x-x,r.z-z));if(d<.6||(Math.abs(x-2.5)<1.5&&z>-4.6&&z<-.4)||Math.hypot(x+2.1,z-3.9)<1.5)continue;tree(x,z,.8+rnd()*.55,["#ffffff","#dff0ff","#ffd9a0","#e6ffe0"][k%4],k);k++}
 // 봉수대
 const bx=2.55,bz=-3.5,by=H(bx,bz)-.12;beacon(S,bx,by,bz,.74,.86,4);


 // 절
 const hx=-1.9,hz=3.85,hy=H(hx,hz)-.05,hs=new T.Group();hs.position.set(hx,hy,hz);hs.rotation.y=.42;hs.scale.setScalar(.52);S.add(hs);hanok(hs);

 pine(S,-2.5,1.55,9,1.75,1,"#7f9096");pine(S,2.75,1.2,9.2,1.7,2,"#7f9096");
 const r=rig(S,{size:9,pts:2}),cam=camera([0,8,16],[0,2.5,0],32);
 await film("c1",0,2.8,async(t,n)=>{const G=new T.Group();S.add(G);const u=.03+.235*t/2.8,a=road.getPointAt(u),b=road.getPointAt(u+.01),p=(t/.46)%1,{g,e}=novice({walk:true,p,t});g.scale.setScalar(.36);g.position.set(a.x,H(a.x,a.z)-.02,a.z);g.rotation.y=Math.atan2(b.x-a.x,b.z-a.z)+.35;G.add(g);
  const k=ss(0,2.8,t);cam.position.set(-.1+.25*k,8.4-.25*k,16.2-.7*k);const look=[-.1+.1*k,2.5+.1*k,0];cam.lookAt(...look);G.updateMatrixWorld(true);const w=e.getWorldPosition(new T.Vector3());ember(G,w,.3,cam,t);
  flame(G,bx-.12,by+.7,bz,1.15,"#ff6a1c","#ff4a0c",t,0);flame(G,bx+.2,by+.7,bz+.12,.9,"#ff6a1c","#ff4a0c",t,2);flame(G,bx+.02,by+.7,bz+.34,.68,"#ffd04a","#ff9d1c",t,4);
  for(let i=0;i<16;i++){const q=(t*.45+i/16)%1;spark(G,bx+Math.sin(i*2.4+q*4)*(.25+q*.7),by+1.3+q*2.4,bz+Math.cos(i*1.7)*.4,.042*(1-q),"#ffb23e")}
  const fl=1+.12*Math.sin(t*17)+.08*Math.sin(t*29);draw(S,r,{...LT,cam,look,at:[0,1,-1],ap:.055,pts:[{p:[bx-.1,by+1.75,bz+.8],c:"#ffa458",i:22*fl},{p:[w.x+.05,w.y+.35,w.z+.35],c:"#ffb468",i:1.8*fl,r:.12}]});await out(n,{},g=>night(g,[150,105,38],t));clear(G)})}

if(q==="c2"){
 const S=new T.Scene();const hh=(x,z)=>{const e=Math.max(0,-z-1.5);return .09*Math.sin(x*.9+z)*ss(.8,2,Math.abs(z))+e*e*.035+.25*e*(.5+.5*Math.sin(x*.45+z*.3))*.5};
 const g=new T.PlaneGeometry(34,16,680,320);g.rotateX(-Math.PI/2);g.translate(4,0,-3);const p=g.attributes.position,col=new Float32Array(p.count*3),A=new T.Color("#56684a"),B=new T.Color("#87935f"),P=new T.Color("#d3b686"),C=new T.Color();for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),d=Math.abs(z-.1-.12*Math.sin(x*.8)),e=ss(.62,.78,d);p.setY(i,hh(x,z)-(1-e)*.0+e*.05);C.copy(A).lerp(B,.5+.5*Math.sin(x*.8+z)).lerp(P,1-e);col.set([C.r,C.g,C.b],i*3)}g.setAttribute("color",new T.BufferAttribute(col,3));g.computeVertexNormals();S.add(mk(g,mat("#fff",{vc:true,n:18,bump:3})));
 seed=41;const tree=(x,z,s,c,k,y=hh(x,z)-.05)=>pine(S,x,y,z,s*.95,k,c);
 const cs=["#ffffff","#d6ecff","#ffd9a0","#e0ffe4"];for(let i=0;i<16;i++)tree(-7+i*2.05+rnd()*.7,-2-rnd()*1.3,1.75+rnd()*.7,cs[i%4],i);for(let i=0;i<16;i++)tree(-9+i*2.1+rnd(),-5-rnd()*2,2.2+rnd()*.9,cs[(i*3+1)%4],i+2);
 for(let i=0;i<9;i++)ball(S,-12+i*4,-1.2+(i%3)*.5,-13-(i%2)*3,4.3+(i%3)*.8,["#4a6488","#577396","#43597a"][i%3],[1.15,1,.6],{n:9});
 for(let i=0;i<30;i++){const x=-6+i*.72+rnd()*.4,z=1.15+rnd()*.5;const b=mk(lump(new T.SphereGeometry(.15+rnd()*.13,20,14),.05,6),mat(["#8f8a84","#a49c90","#7d8568"][i%3]));b.scale.y=.7;b.position.set(x,hh(x,z)+.08,z);S.add(b)}
 for(const[x,z,s]of[[-2.6,4.4,1.75],[7.2,4.4,1.75]])tree(x,z,s,"#76868c",1,-1.75);
 for(let i=0;i<60;i++){const x=-6+i*.36+rnd()*.3,z=i%3?-.85-rnd()*.9:.95+rnd()*.9;tuft(S,x,hh(x,z)+.04,z,1,["#7d8c52","#94a063","#6b7a48"][i%3])}
 const r=rig(S,{size:7,pts:1}),cam=camera([0,2,9.6],[0,1.7,0],31);
 await film("c2",0,4,async(t,n)=>{const G=new T.Group();S.add(G);const T0=.72,x=-1.6+4*.4/T0*t,{g,e}=novice({walk:true,p:(t/T0)%1,t,head:[-.03+.03*Math.sin(t/T0*TAU*2-.6),-.3,-.03*Math.cos(t/T0*TAU)]});g.position.set(x,.0,.1);g.rotation.y=1.02;G.add(g);const cx=x+.3;cam.position.set(cx,2.05,9.6);const look=[cx,1.78,0];cam.lookAt(...look);G.updateMatrixWorld(true);const w=e.getWorldPosition(new T.Vector3());ember(G,w,.76,cam,t);
  for(let i=0;i<22;i++){const life=1.5,q=((t/life+i*.618)%1),t0=t-q*life,x0=-1.6+4*.4/T0*t0+.1;spark(G,x0+q*.25*Math.sin(i*3)-.1,1.75+q*(1.1+.5*Math.sin(i*7))+.1*Math.sin(q*9+i),-.75+Math.sin(i*5)*.3,.042*(1-q)*(1+.5*Math.sin(i*11)),i%3?"#ffb23e":"#ffe08a")}
  const fl=1+.1*Math.sin(t*17)+.07*Math.sin(t*29);draw(S,r,{...LT,cam,look,at:[x,1.2,-1],ap:.075,keyI:2.3,pts:[{p:[w.x+.25,w.y+.15,w.z+.6],c:"#ffae62",i:4.6*fl,r:.2}]});await out(n,{sat:1.02},g=>night(g,[560,120,46],t));clear(G)})}


// 3장. 봉수대 앞의 아이
if(q[0]==="d"){
 const S=new T.Scene();const g=new T.PlaneGeometry(30,22,300,220);g.rotateX(-Math.PI/2);g.translate(0,0,-6);const p=g.attributes.position,col=new Float32Array(p.count*3),A=new T.Color("#56684a"),B=new T.Color("#87935f"),P=new T.Color("#d3b686"),C=new T.Color(),gh=(x,z)=>.08*Math.sin(x*1.1+z)*ss(.9,2.2,Math.hypot(x,z))-Math.max(0,-z-4)**1.6*.16;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),d=Math.abs(x-.25*Math.sin(z*.6)*z*.5),e=ss(1.1,1.35,d);p.setY(i,gh(x,z));C.copy(A).lerp(B,.5+.5*Math.sin(x*.8+z)).lerp(P,1-e);col.set([C.r,C.g,C.b],i*3)}g.setAttribute("color",new T.BufferAttribute(col,3));g.computeVertexNormals();S.add(mk(g,mat("#fff",{vc:true,n:14,bump:3})));
 const bx=2.15,bz=-2.6;beacon(S,bx,-.05,bz,1.22,2.85,8);for(let i=0;i<34;i++){const x=(i%2?1:-1)*(1.35+rnd()*3.2),z=-2.6+rnd()*4.6;tuft(S,x,gh(x,z),z,1.1,["#7d8c52","#94a063","#6b7a48"][i%3])}
 let tk=0;const tree=(x,z,s,c)=>pine(S,x,gh(x,z)-.05,z,s*.86,tk++,c);
 for(const[x,z,s,c]of[[-3.1,-3.2,2.7,"#ffffff"],[-4.6,-4.4,3,"#ffd9a0"],[-1.9,-5.2,2.6,"#d6ecff"],[4.7,-3.8,2.9,"#ffffff"],[.4,-6,2.3,"#d6ecff"],[-6,-3,3,"#ffffff"],[6.3,-5,3,"#ffd9a0"]])tree(x,z,s,c);
 for(let i=0;i<7;i++)ball(S,-12+i*4,-3.4+(i%3)*.4,-15,4.4+(i%3)*.7,["#4a6488","#577396","#43597a"][i%3],[1.15,1,.6],{n:9});
 const r=rig(S,{size:5,pts:2}),K={d1:{n:[0,2.2],c:[[-.05,1.95,9.4],[-.05,1.75,0]],f:27},d2:{n:[2.2,5.4],c:[[-.78,2.32,6],[-.66,2.24,.2]],f:19.5},d3:{n:[5.4,8.4],c:[[-.36,2.35,6.3],[-.31,2.13,0]],f:27}}[q],cam=camera(...K.c,K.f);
 await film(q,...K.n,async(t,n)=>{const G=new T.Group();S.add(G);const f=q==="d1"?0:q==="d3"?3:[2.75,3.6,4.45].reduce((a,b)=>a+ss(b,b+.34,t),0),raise=q==="d1"?ss(1.35,2.15,t):1,u=t%3,bl=(q==="d1"&&t>.35&&t<1.0)||(q==="d3"&&u>.5&&u<1.5)?.0:1;
  const tilt=q==="d1"?.13*ss(.9,1.4,t):.13-.05*Math.sin(t*TAU/3),{g,e}=novice({t,fingers:Math.round(f*8)/8,raise,blink:q==="d2"?(t<2.6?0:1):bl,head:[-.03+.015*Math.sin(t*TAU/3),q==="d2"?-.16:-.04,tilt]});G.add(g);G.updateMatrixWorld(true);const w=e.getWorldPosition(Vx());ember(G,w,.76,cam,t);
  flame(G,bx-.2,2.85,bz,1.7,"#ff7a18","#f0400a",t,0);flame(G,bx+.35,2.85,bz+.1,1.35,"#ff7a18","#f0400a",t,2);flame(G,bx+.05,2.85,bz+.5,1.1,"#ffc53a","#ff9420",t,4);
  for(let i=0;i<14;i++){const k=(t/3+i*.31)%1;spark(G,bx+Math.sin(i*2.4+k*5)*(.3+k),3.6+k*3,bz+Math.cos(i)*.5,.045*(1-k),"#ffb23e")}
  for(let i=0;i<9;i++){const k=(t/3+i*.37)%1;spark(G,w.x+Math.sin(i*2.2+k*4)*.35,w.y+.3+k*1.3,w.z-.45,.026*(1-k),i%2?"#ffb23e":"#ffe08a")}
  const fl=1+.08*Math.sin(TAU*t*7/3)+.06*Math.sin(TAU*t*11/3+1);draw(S,r,{...LT,cam,look:K.c[1],at:[0,1.4,0],ap:q==="d1"?.07:.05,keyI:2.5,key:[-5,7,7],pts:[{p:[w.x+.05,w.y-.02,w.z+.75],c:"#ffb268",i:2.3*fl,r:.25},{p:[bx-.3,4.1,bz+1],c:"#ffa458",i:18*fl}]});await out(n,{sat:1.02},g=>night(g,q==="d1"?[130,120,44]:q==="d3"?[96,110,46]:null,Math.sin(t*TAU/3)*.5));clear(G)})}

// 4장. 나한전
if(q[0]==="e"){
 const S=new T.Scene();hall(S,q==="e1");
 const tones=["#c8b48f","#b9ad97","#cbb48a","#b7ab96","#c5ae86"],st=[];for(let i=0;i<5;i++){const g=statue(i,tones[i]);g.position.set((i-2)*1.52,1.02,-.25+(i===2?.1:0));g.scale.setScalar(.98);S.add(g);st.push(g);lathe(S,(i-2)*1.52,.95,-.25+(i===2?.1:0),[[0,0],[.66,0],[.72,.05],[.66,.11],[0,.12]],clay("#9fb89a",{n:3,bump:7}))}
 {const h=st[2].children.find(c=>c.isGroup),F=arhat(2).F,m=clay("#4e241d",{bump:1.5,rough:.42});for(const[x,y,a,b]of[[.095,-.25,.085,.034],[.16,-.225,.045,.034]]){const d=ball(h,...onF(x,y,-.006,F).toArray(),1,m,[a,b,.022]);d.castShadow=false}}
 box(S,0,.62,1.75,2.3,.14,.9,"#7a4a33",.05);for(const x of[-.95,.95])box(S,x,.3,1.75,.14,.6,.7,"#5b3a29",.04);lathe(S,0,.69,1.75,[[0,.02],[.2,.02],[.2,.08],[.38,.26],[.42,.36],[.37,.36],[.34,.3]],"#fbe8cf",{bump:.8});ball(S,0,1.03,1.75,.38,"#7c2a2a",[1,.1,1],{rough:.45,bump:.8});for(const[a,b]of[[-.12,.05],[.1,.1],[.03,-.12]])ball(S,a,1.07,1.75+b,.07,"#fff6e4",[1,.8,1],{bump:.3});
 for(const x of[-.85,.85])cap(S,[x,.7,1.75],[x,1.02,1.75],.075,"#fbe8cf");
 const r=rig(S,{size:6.5,pts:2}),K={e1:{n:[0,2],c:[[0,2.6,13.6],[0,2.0,0]],f:35},e2:{n:[2,5.6],c:[[-1.5,2.25,9.4],[-1.5,1.95,0]],f:31},e3:{n:[5.6,9.6],c:[[.12,2.5,5.6],[0,2.27,0]],f:22}}[q],cam=camera(...K.c,K.f);
 await film(q,...K.n,async(t,n)=>{const G=new T.Group();S.add(G);for(const[x,ph]of[[-.85,0],[.85,2]])flame(G,x,1.05,1.75,.3,"#ff9a2e","#f0600a",t,ph);
  // 빛이 첫째, 둘째를 지나 셋째에서 멈춘다
  const x=q==="e1"?-4.2:q==="e2"?-4.6+1.56*ss(2.05,2.75,t)+1.52*ss(3.1,3.7,t)+1.52*ss(4.05,4.7,t):0,on=q==="e1"?.35:q==="e2"?1:mix(.55,1,ss(5.6,6.5,t)),fl=1+.05*Math.sin(TAU*t*7/3)+.04*Math.sin(TAU*t*11/3+1);
  draw(S,r,{cam,look:K.c[1],at:[0,1.5,0],ap:q==="e1"?.07:.04,key:[-3,7,7],keyC:"#dfe6f5",keyI:q==="e2"?.75:1.5,skyC:"#b4c6e0",skyI:q==="e2"?.85:1.5,amb:q==="e2"?.32:.55,ambC:"#b9c8de",pts:[{p:[x+.35,2.95,q==="e3"?2.3:1.75],c:"#ffc47e",i:(q==="e3"?11:12)*on*fl,r:.28},{p:[0,1.75,2.4],c:"#ffaa60",i:2.4*fl,r:.4}]});
  const b=proj([0,1.15,1.75],cam);await out(n,{sat:1.02},null,g=>{g.globalCompositeOperation="screen";const z=q==="e1"?.6:q==="e2"?.85:1.9;for(let i=0;i<7;i++){const k=(t/3+i/7)%1;g.globalAlpha=Math.sin(k*Math.PI)*.2;g.filter=`blur(${9*z}px)`;g.fillStyle="#ffeede";g.beginPath();g.ellipse(b[0]+Math.sin(k*5+i*2)*16*z+(i%3-1)*18*z,b[1]-k*150*z,(12+k*20)*z,(18+k*26)*z,0,0,TAU);g.fill()}g.filter="none";g.globalAlpha=1;g.globalCompositeOperation="source-over"});clear(G)})}

if(q==="c3"){
 const S=new T.Scene(),cam=camera([0,2.7,8.9],[-.12,1.72,0],33);const win=kitchen(S);
 const r=rig(S,{size:6,pts:2});
 await film("c3",0,5.4,async(t,n)=>{const G=new T.Group();S.add(G);const grow=ss(.35,1.5,t),day=ss(.9,2.3,t),e=ss(.1,.6,t),pop=e+Math.sin(e*Math.PI)*.16;
  win.material.color.copy(cmix("#33496f","#ffd9a0",day));
  if(e>.01)ember(G,new T.Vector3(.1,.16+.41*pop+.015*Math.sin(t*TAU*2/3),1.74),.82*pop,cam,t);
  if(grow>.02){const k=grow;flame(G,-.3,.04,1.24,.78*k,"#ff7a18","#f0400a",t,0);flame(G,.5,.04,1.24,.72*k,"#ff7a18","#f0400a",t,2.2);flame(G,.1,.04,1.27,1.12*k,"#ff8a1e","#f5520c",t,4);flame(G,-.12,.04,1.36,.72*k,"#ffc53a","#ff9420",t,1.2);flame(G,.34,.04,1.36,.68*k,"#ffc53a","#ff9420",t,3.2)}
  for(let i=0;i<9;i++){const q=(t/1.5+i*.37)%1;if(grow>.3)spark(G,.1+Math.sin(i*2.1+q*3)*.4,.7+q*1.25,1.6+q*.3,.028*(1-q),"#ffcf5a")}
  for(let i=0;i<14;i++){const q=(t/3+i*.31)%1;if(day>.3)spark(G,-1.1+(i*.53)%2.6,1.7+(i*.37)%1.5-q*.35,.4+(i%3)*.35,.016*Math.sin(q*Math.PI)*day,"#fff0c4")}
  const fl=1+.09*Math.sin(TAU*t*7/3)+.06*Math.sin(TAU*t*11/3+1),look=[-.12,1.72,0];
  draw(S,r,{cam,look,at:[0,1,0],ap:.02,key:[-4,6,6],keyC:cmix("#dbe2f0","#ffe0b0",day),keyI:mix(1.5,2.9,day),skyC:cmix("#a9b8d8","#ffe6c8",day),skyI:mix(1.2,1.9,day),amb:mix(.45,.75,day),ambC:cmix("#b0badb","#ffd9b8",day),pts:[{p:[.1,.8,2.1],c:"#ff9c50",i:12*(grow+.12*e)*fl,r:.4},{p:[.1,.5,1.35],c:"#ff8a48",i:2.4*(grow+.2*e)*fl,r:.12}]});
  const top=proj([.1,2.15,.2],cam),wa=proj([-2.1,3.6,-1.5],cam),wb=proj([-.8,2.45,-1.5],cam);
  await out(n,{sat:1.02},null,g=>{
   g.globalCompositeOperation="screen";g.filter="blur(14px)";g.globalAlpha=.3*day;const l=g.createLinearGradient(wa[0],wa[1],wa[0]+330,wa[1]+430);l.addColorStop(0,"#ffe2a0");l.addColorStop(1,"rgba(255,200,120,0)");g.fillStyle=l;g.beginPath();g.moveTo(wa[0],wb[1]);g.lineTo(wb[0],wa[1]);g.lineTo(wb[0]+420,wa[1]+400);g.lineTo(wa[0]+260,wb[1]+430);g.fill();
   for(let i=0;i<7;i++){const q=(t/3+i/7)%1,a=Math.sin(q*Math.PI)*.2*ss(1.6,2.4,t);g.globalAlpha=a;g.filter="blur(12px)";g.fillStyle="#fff";g.beginPath();g.ellipse(top[0]+(i%2?70:-60)+Math.sin(q*5+i)*20,top[1]-10-q*170,22+q*34,26+q*36,0,0,TAU);g.fill()}
   g.filter="none";g.globalAlpha=1;g.globalCompositeOperation="source-over"});clear(G)})}
// ================= 구봉산: g 1장, h 2장, i 3장, j 4장 =================
if("ghijk".includes(q[0])&&q.length===2){MOOD=true;R.localClippingEnabled=true;const LT={key:[-6,9,3],keyC:"#d3e1ff",keyI:2.35,skyC:"#9dbbe8",skyI:1.35,amb:.55,ambC:"#a9bde4"};
 const load=async n=>{const t=await new T.TextureLoader().loadAsync("/"+encodeURI("그림/구봉산이야기/원본/"+n+".png"));t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t},TX={up:await load("거북1_엎드림"),bare:await load("거북2_봉수대없음"),in:await load("거북3_목반쯤"),back:await load("거북5_뒷모습")};
 // 2, 3, 5번 그림의 색조를 밤빛인 1번에 맞추는 곱하기 값(전체 색만 바뀐다). 황령산 장면의 초록과 어울리게 눈으로 맞춤
 const TONE={up:[1.0,.94,.84],bare:[.55,.64,.76],in:[.53,.67,.89],back:[.76,.9,1.1]};
 // 그림 안에서 몸이 놓인 자리(왼쪽, 위, 오른쪽, 아래 픽셀)
 const BODY={up:[146,72,1422,920],bare:[240,155,1273,855],in:[127,29,1410,963],back:[205,96,1328,910]};
 // 거북 그림은 자르거나 지우지 않는다. s는 몸의 폭, 발끝이 y에 놓인다
 const turtle=(p,x,y,z,s,k="up",tint="#ffffff",br=0,op=1)=>{const t=TX[k],[l,u,r,d]=BODY[k],iw=t.image.width,ih=t.image.height,q=s/(r-l),w=iw*q,h=ih*q,g=new T.PlaneGeometry(w,h,20,20),v=g.attributes.position;const foot=(ih-d)*q;for(let i=0;i<v.count;i++){const e=Math.max(0,v.getY(i)+h/2-foot);v.setY(i,v.getY(i)+br*.012*e)}
  const c=new T.Color(tint),n=TONE[k];c.setRGB(c.r*n[0],c.g*n[1],c.b*n[2],T.LinearSRGBColorSpace);const m=new T.Mesh(g,new T.MeshBasicMaterial({map:t,transparent:true,alphaTest:.05,toneMapped:false,color:c,opacity:op}));m.castShadow=op>.5;m.renderOrder=op<1?4:3;m.position.set(x+(iw/2-(l+r)/2)*q,y+h/2-foot-.012*s,z+.25);p.add(m);
  const e=document.createElement("canvas");e.width=e.height=128;const G=e.getContext("2d"),L=G.createRadialGradient(64,64,8,64,64,63);L.addColorStop(0,"rgba(14,18,28,.7)");L.addColorStop(.65,"rgba(14,18,28,.45)");L.addColorStop(1,"rgba(14,18,28,0)");G.fillStyle=L;G.fillRect(0,0,128,128);const b=new T.Mesh(new T.PlaneGeometry(s*1.14,s*.36),new T.MeshBasicMaterial({map:new T.CanvasTexture(e),transparent:true,depthWrite:false}));b.rotation.x=-Math.PI/2;b.position.set(x,y+.07,z+.02);b.renderOrder=1;p.add(b);const H=(d-u)*q;return{at:(X,Y)=>[x+(X-(l+r)/2)*q,y+(d-Y)*q,z+.3],q,top:[x+(k==="back"?.04:.065)*s,y+H*.95,z+.3],h:H}};
 const cloudG=[0,1,2].map(k=>{seed=500+k*9;const b=Array.from({length:9},(_,i)=>[(i/8-.5)*1.7,(rnd()-.3)*.22*(1-Math.abs(i/8-.5)),(rnd()-.5)*.35,.27+.2*(1-Math.abs(i/8-.5)*1.7)+rnd()*.06]);return sculpt((x,y,z)=>{let d=9;for(const[a,e,f,r]of b)d=smin(d,ell(x-a,y-e,z-f,r,r*.8,r),.07);return d},[-1.35,-.6,-.7],[1.35,.75,.7],62)});
 const cloud=(p,x,y,z,s,k=0,c="#f3ead8")=>{const m=add(p,cloudG[k%3],clay(c,{n:2,bump:4,rough:.9}));m.geometry.userData.keep=true;m.position.set(x,y,z);m.scale.setScalar(s);return m};
 const sky=(a,b,c,sun)=>g=>{const l=g.createLinearGradient(0,0,0,H0*.72);l.addColorStop(0,a);l.addColorStop(.55,b);l.addColorStop(1,c);g.fillStyle=l;g.fillRect(0,0,W,H0);if(sun){const[x,y,r,k]=sun,m=g.createRadialGradient(x,y,r*.8,x,y,r*3.4);m.addColorStop(0,"rgba(255,236,196,.7)");m.addColorStop(1,"rgba(255,236,196,0)");g.fillStyle=m;g.fillRect(0,0,W,H0);g.fillStyle=k;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}};
 // 바다: 점토를 손으로 밀어 만든 듯한 물결
 const sea=(p,y,z0,c1,c2,t=0)=>{const g=new T.PlaneGeometry(60,26,300,150);g.rotateX(-Math.PI/2);g.translate(0,y,z0-13);const v=g.attributes.position,co=new Float32Array(v.count*3),A=new T.Color(c1),B=new T.Color(c2),C=new T.Color();for(let i=0;i<v.count;i++){const x=v.getX(i),z=v.getZ(i),w=Math.sin(z*2.1+.7*Math.sin(x*.55+z*.2)+t*TAU/3);v.setY(i,y+.07*w+.03*Math.sin(x*1.3-z+t*TAU/3));C.copy(A).lerp(B,ss(.1,1,w));if(seaCam&&z<4){const c=seaCam.position,cx=c.x+(MOON[0]-c.x)*(c.z-z)/(c.z-MOON[2]),d=Math.abs(x-cx)/(1.1+.09*Math.abs(z)),e=Math.exp(-d*d)*ss(-.35,.75,w+.35*Math.sin(x*3.1+z*1.7+t*TAU/3));C.lerp(MO,.8*e)}co.set([C.r,C.g,C.b],i*3)}g.setAttribute("color",new T.BufferAttribute(co,3));g.computeVertexNormals();return add(p,g,clay("#ffffff",{vc:true,n:12,bump:4,rough:.75}))};
 const ground=(p,f,A0="#6b7f50",B0="#98a264",w=26,d=9,z=.5)=>{const g=new T.PlaneGeometry(w,d,260,110);g.rotateX(-Math.PI/2);g.translate(0,0,z);const v=g.attributes.position,co=new Float32Array(v.count*3),A=new T.Color(A0),B=new T.Color(B0),C=new T.Color();for(let i=0;i<v.count;i++){const x=v.getX(i),z=v.getZ(i);v.setY(i,f(x,z));C.copy(A).lerp(B,.5+.5*Math.sin(x*.8+z*1.3));co.set([C.r,C.g,C.b],i*3)}g.setAttribute("color",new T.BufferAttribute(co,3));g.computeVertexNormals();add(p,g,clay("#ffffff",{vc:true,n:10,bump:6}))};
 const far=(p,cs,y=-3.2)=>{for(let i=0;i<9;i++)ball(p,-18+i*4.6,y+(i%3)*.5,-24-(i%2)*3,5+(i%3)*.8,cs[i%3],[1.3,.95,.6],{n:9})};
 const shore=(x,z)=>.05*Math.sin(x*1.1+z)*ss(1.6,3,Math.abs(x))-ss(1.5,3.4,-z)*1.4;
 const smoke=(b,z,t,col="#f6efe4")=>g=>{for(let i=0;i<9;i++){const k=(t/3+i/9)%1;g.globalAlpha=Math.sin(k*Math.PI)*.42;g.filter=`blur(${(5+k*7)*z}px)`;g.fillStyle=col;g.beginPath();g.ellipse(b[0]+(k*38+Math.sin(k*6+i)*9)*z,b[1]-k*165*z,(8+k*24)*z,(11+k*24)*z,.2,0,TAU);g.fill()}g.filter="none";g.globalAlpha=1};
 const MO=new T.Color("#dbe9ff");let seaCam=null;const S=new T.Scene();seed=71;const TU=["#7d8c52","#94a063","#6b7a48"];
 // 구봉산의 밤: 산만 한 거북, 발치의 바닷가 마을, 길, 솔숲
 const path=(x,z,f)=>ss(.16,.3,Math.abs(x-f(z)));
 const land=(p,f,road,len=11)=>{const g=new T.PlaneGeometry(26,len,420,Math.round(len*17));g.rotateX(-Math.PI/2);g.translate(0,0,len/2-4.3);const v=g.attributes.position,co=new Float32Array(v.count*3),A=new T.Color("#5a7048"),B=new T.Color("#93a062"),P=new T.Color("#e0c795"),C=new T.Color();for(let i=0;i<v.count;i++){const x=v.getX(i),z=v.getZ(i),e=path(x,z,road);v.setY(i,f(x,z)-(1-e)*.03);C.copy(A).lerp(B,.5+.5*Math.sin(x*.9+z*.7)).lerp(P,1-e);co.set([C.r,C.g,C.b],i*3)}g.setAttribute("color",new T.BufferAttribute(co,3));g.computeVertexNormals();add(p,g,clay("#ffffff",{vc:true,n:10,bump:6}))};
 const lantern=(p,x,y,z,s)=>{const w=clay("#5b3a29",{bump:5});cap(p,[x-.02*s,y-.05,z],[x+.02*s,y+1.0*s,z],.028*s,w);cap(p,[x,y+.98*s,z],[x+.3*s,y+1.0*s,z],.022*s,w);const m=new T.Mesh(new T.SphereGeometry(.15*s,28,20),new T.MeshBasicMaterial({color:"#ffc271",toneMapped:false}));m.scale.y=1.2;m.position.set(x+.28*s,y+.74*s,z);p.add(m);for(const e of[-.17,.17])cap(p,[x+.21*s,y+(.74+e)*s,z],[x+.35*s,y+(.74+e)*s,z],.024*s,w);return[x+.28*s,y+.74*s,z]};
 // 구봉산 마을. 1, 2, 4장이 함께 쓴다
 const vf=(x,z)=>.07*Math.sin(x*1.1+z)-ss(1.7,3.4,-z)*1.5,vroad=z=>.55+.75*Math.sin(z*.75-.4);
 const village=(skip=9,lf=vf,len=11)=>{land(S,lf,vroad,len);far(S,["#4b5f78","#586d87","#43566e"],-5.4);
  for(const[x,z,s,k]of[[-1.95,2.5,.25,.5],[1.75,2.2,.25,-.4],[-1.1,3.3,.25,.25],[2.15,3.3,.25,-.5]].filter(a=>a[1]<skip)){const g=new T.Group();g.position.set(x,vf(x,z)-.03,z);g.rotation.y=k;g.scale.setScalar(s);S.add(g);hanok(g,{lit:true})}
  for(const[x,z,s,k]of[[-2.95,.5,.85,0],[-2.7,1.5,.62,1],[2.95,.35,.9,2],[2.75,1.35,.6,3],[-3.3,-.9,1.1,2],[3.45,-.9,1.15,1],[-.25,3.0,.36,0],[-2.05,3.55,.42,3],[1.25,3.6,.4,1],[-1.45,2.0,.34,2]])pine(S,x,vf(x,z)-.04,z,s,k);
  for(let i=0;i<40;i++){const x=(rnd()-.5)*6.5,z=1.1+rnd()*3.4;if(Math.abs(x-vroad(z))<.38||lf(x,z)<vf(x,z)-.05)continue;if(i%3)tuft(S,x,vf(x,z),z,.6,TU[i%3]);else{const b=mk(lump(new T.SphereGeometry(.05+rnd()*.06,16,12),.05,9),clay(["#8f8a84","#a49c90"][i%2],{bump:6}));b.scale.y=.7;b.position.set(x,vf(x,z)+.02,z);S.add(b)}}};
 const VP=fl=>[{p:[1.9,.75,3.1],c:"#ffb060",i:3.2*fl},{p:[-1.4,.75,3.5],c:"#ffb060",i:3.2*fl}];
 // 안개. L은 [x,y,폭,진하기] 목록
 const mist=(L,t)=>g=>{g.filter="blur(26px)";for(const[i,[x,y,w,a]]of L.entries()){if(a<=.01)continue;g.globalAlpha=a;g.fillStyle="#8ba3c8";g.beginPath();g.ellipse(x+14*Math.sin(t*TAU/3+i*2),y,w,46,0,0,TAU);g.fill()}g.filter="none";g.globalAlpha=1};
 // 달밤 하늘. 넓은 달무리를 더해 달이 빛의 주인이 되게 한다
 const moonsky=(g,m,t)=>{night(g,null,t);const[x,y,r]=m;g.globalCompositeOperation="screen";for(const[R,a]of[[r*9,.42],[r*3.2,.6]]){const l=g.createRadialGradient(x,y,r*.7,x,y,R);l.addColorStop(0,`rgba(176,208,255,${a})`);l.addColorStop(.4,`rgba(140,182,250,${a*.38})`);l.addColorStop(1,"rgba(130,175,250,0)");g.fillStyle=l;g.fillRect(0,0,W,H0)}g.globalCompositeOperation="source-over";const d=g.createRadialGradient(x-r*.25,y-r*.25,r*.1,x,y,r);d.addColorStop(0,"#fffdf2");d.addColorStop(.75,"#fff6d8");d.addColorStop(1,"#ffedc0");g.fillStyle=d;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
 const swell=(p,s,a="rgba(255,195,110,",f=1)=>g=>{if(!(s>1))return;g.globalAlpha=f;const w=Math.min(330,s*2.4),h=g.createRadialGradient(p[0],p[1],2,p[0],p[1],w);h.addColorStop(0,a+".5)");h.addColorStop(.45,a+".2)");h.addColorStop(1,a+"0)");g.globalCompositeOperation="soft-light";g.fillStyle=h;g.fillRect(p[0]-w,p[1]-w,2*w,2*w);g.globalCompositeOperation="screen";const l=g.createRadialGradient(p[0],p[1],2,p[0],p[1],s);l.addColorStop(0,a+".55)");l.addColorStop(.4,a+".18)");l.addColorStop(1,a+"0)");g.fillStyle=l;g.fillRect(p[0]-s,p[1]-s,2*s,2*s);g.globalAlpha=1;g.globalCompositeOperation="source-over"};
 // 카메라 한 자리는 [위치, 보는 곳, 화각]. 장 안에서는 자르지 않고 두 자리 사이를 천천히 움직인다
 const mv=(a,b,k)=>{const m=(u,v)=>u.map((e,i)=>mix(e,v[i],k)),c=[m(a[0],b[0]),m(a[1],b[1]),mix(a[2],b[2],k)];const cam=camera(...c);cam.updateMatrixWorld();seaCam=cam;return[cam,c[1],c[2]]},ease=(a,b,t)=>{const x=Math.min(1,Math.max(0,(t-a)/(b-a)));return x*x*x*(x*(x*6-15)+10)};
 const WIDE=[[0,3.9,11.6],[0,1.5,0],27];
 // 달은 먼 하늘의 한 점에 걸어 두어 카메라가 움직여도 네 장이 이어진다
 const MOON=(()=>{const[c]=mv(WIDE,WIDE,0);return new T.Vector3(132/W*2-1,1-112/H0*2,.5).unproject(c).sub(c.position).normalize().multiplyScalar(70).add(c.position).toArray()})();
 const moon=(cam,f)=>{const p=proj(MOON,cam);return[p[0],p[1],46*Math.tan(27*Math.PI/360)/Math.tan(f*Math.PI/360)]};
 const VL=(fl,o)=>[{p:[.2,.8,3.3],c:"#ffb060",i:4*fl},o||{p:[0,-50,0],c:"#000",i:0}];
 // 장면 속 자리에 놓는 안개. [x,y,z,폭,진하기]
 const fog=(L,cam,t)=>g=>{const d=cam.position.z,z=11.6/d*Math.tan(27*Math.PI/360)/Math.tan(cam.fov*Math.PI/360);g.fillStyle="#8ba3c8";for(const[i,[x,y,e,w,a]]of L.entries()){if(a<=.01)continue;const p=proj([x,y,e],cam);g.filter=`blur(${26*z}px)`;g.globalAlpha=a;g.beginPath();g.ellipse(p[0]+12*Math.sin(t*TAU/3+i*2),p[1],w*z,w*.3*z,0,0,TAU);g.fill()}g.filter="none";g.globalAlpha=1};
 // 뭉게뭉게한 안개 덩어리. 위쪽은 달빛을 받아 밝고 아래는 푸르다. L은 [x,y,z,반지름,진하기]
 const puffs=(L,cam,t)=>g=>{const Z=11.6/cam.position.z*Math.tan(27*Math.PI/360)/Math.tan(cam.fov*Math.PI/360);for(const[i,[x,y,e,w,a]]of L.entries()){if(a<=.01)continue;const p=proj([x,y,e],cam),R0=w*Z*(1+.04*Math.sin(t*TAU/3+i*1.3)),X=p[0]+12*Math.sin(t*TAU/3+i*2.1),Y=p[1],up=i%3;g.save();g.translate(X,Y);g.scale(1.75,.8);const l=g.createRadialGradient(0,0,0,0,0,R0),c=up===0?"188,207,235":up===1?"150,174,211":"170,191,224";l.addColorStop(0,`rgba(${c},${a*.62})`);l.addColorStop(.4,`rgba(${c},${a*.46})`);l.addColorStop(.72,`rgba(${c},${a*.16})`);l.addColorStop(1,`rgba(${c},0)`);g.fillStyle=l;g.fillRect(-R0,-R0,2*R0,2*R0);g.restore()}};
 // 여러 자리를 차례로 지나는 카메라. T0는 자리 사이를 옮겨 가는 [시작, 끝] 시각
 const trip=(K,T0,t)=>{let c=K[0];T0.forEach(([a,b],i)=>{const k=ease(a,b,t),n=K[i+1],m=(u,v)=>u.map((e,j)=>mix(e,v[j],k));c=[m(c[0],n[0]),m(c[1],n[1]),mix(c[2],n[2],k)]});return mv(c,c,0)};
 // 이야기를 이끄는 작은 불빛. 얼굴이 없다. 지나온 자리에 점점이 빛이 남아 이야기를 잇는다
 const light=(G,p,k=1,t=0)=>{if(k<.02)return;const m=new T.Mesh(new T.SphereGeometry(.105,24,18),new T.MeshBasicMaterial({color:"#ffd27a",toneMapped:false}));m.scale.setScalar(k*(1+.07*Math.sin(TAU*t*4/3)));m.position.copy(p);G.add(m)};
 // 위가 뚫린 봉수대. 돌을 둥글게 쌓고 속은 비워 두어 불이 안으로 들어갈 수 있다. at으로 자리, cut으로 아래부터 차오르는 높이를 정한다
 const openBeacon=(p,R,H,rows)=>{seed=83;const B=new T.Group();p.add(B);const ST=["#a49c90","#8f8a84","#b3a78f","#7f8180","#9c9079"],h=H/rows,pl=new T.Plane(new T.Vector3(0,-1,0),99);
  for(let k=0;k<rows;k++){const q=R*(1.04-.1*k/(rows-1||1)),n=Math.round(TAU*q/(h*1.45)),o=k%2*.5+rnd()*.2;for(let i=0;i<n;i++){const m=(i+o)/n*TAU,L=TAU*q/n*(1.04+(rnd()-.5)*.08),b=mk(lump(new RoundedBoxGeometry(L,h*(1.04+rnd()*.05),R*.3,6,h*.3),.035,2.2/h),clay(ST[Math.floor(rnd()*5)],{n:1.3,bump:8}));b.position.set(Math.sin(m)*q,h*(k+.5),Math.cos(m)*q);b.rotation.set((rnd()-.5)*.07,m,(rnd()-.5)*.07);B.add(b)}
   if(k%2===0)for(let i=0;i<4;i++){const m=rnd()*TAU,b=mk(lump(new T.SphereGeometry(h*.24,18,12),.12,16),clay("#7d8c52",{n:3,bump:10}));b.scale.set(1.5,.4,.8);b.position.set(Math.sin(m)*q*1.13,h*(k+1),Math.cos(m)*q*1.13);b.rotation.y=m;B.add(b)}}
  const wall=new T.Mesh(new T.CylinderGeometry(R*.84,R*.84,H*.96,48,1,true),clay("#4a3d35",{n:3,bump:8}));wall.position.y=H*.48;B.add(wall);const bed=new T.Mesh(new T.CircleGeometry(R*.84,40),clay("#3a2c26",{n:3,bump:8}));bed.rotation.x=-Math.PI/2;bed.position.y=H*.45;B.add(bed);
  // 산에 닿은 자리의 그늘
  {const e=document.createElement("canvas");e.width=e.height=64;const g=e.getContext("2d"),l=g.createRadialGradient(32,32,6,32,32,32);l.addColorStop(0,"rgba(12,20,24,.8)");l.addColorStop(.6,"rgba(12,20,24,.45)");l.addColorStop(1,"rgba(12,20,24,0)");g.fillStyle=l;g.fillRect(0,0,64,64);const b=new T.Mesh(new T.PlaneGeometry(R*3.1,R*1.0),new T.MeshBasicMaterial({map:new T.CanvasTexture(e),transparent:true,depthWrite:false}));b.name="그늘";b.renderOrder=5;b.position.set(0,.03,0);b.visible=false;B.add(b)}
  B.traverse(o=>{if(o.material&&o.name!=="그늘"){o.material=Object.assign(Object.create(Object.getPrototypeOf(o.material)),o.material);o.material.clippingPlanes=[pl];o.material.clipShadows=true;o.material.side=T.DoubleSide;o.receiveShadow=true}});
  return{g:B,at:(x,y,z,s=1)=>{B.position.set(x,y,z);B.scale.setScalar(s);if(s<1){const b=B.getObjectByName("그늘");b.visible=true;b.position.z=(.165-z)/s}},cut:y=>{pl.constant=y}}};
 // 봉수대 불. 브랜드의 꼬마 불씨 모양을 얼굴 없이 쓴다: 통통한 몸, 도르르 말린 둥근 끝, 속은 노랑 겉은 귤색, 점토 결. 뾰족한 끝, 불똥, 연기는 없다
 // s는 몸의 폭, h는 다 컸을 때 높이, k는 0(동그란 불씨)에서 1(다 큰 불). 모든 흔들림은 3초에 맞아떨어진다
 const lock=(G,x,y,z,w,h,k,t,ph,{dir=1,flat=1,back=0,lean=0}={})=>{const cu=ss(.3,1,k),st=1+.035*Math.sin(TAU*t*2/3+ph),P=[[0,0],[0,.2],[-.01,.42],[0,.6],[.07,.73],[.17,.83],[.2,.93],[.12,1.0],[.03,mix(1.05,.985,cu)]].map(([a,b0],n)=>{const b=mix(n/8,b0,ss(.08,.7,k)),e=Math.max(0,b-.3)/.7,sway=.085*Math.sin(TAU*t*2/3+ph-e*2.1)*e*e+.03*Math.sin(TAU*t+ph*1.7-e*3)*e*e*e;return Vx((dir*a*cu+sway*cu+lean*e*e)*h,b*h*st,0)}),cv=new T.CatmullRomCurve3(P,false,"centripetal"),RP=[[0,0],[.03,.4],[.08,.68],[.15,.9],[.23,1],[.31,.96],[.4,.8],[.49,.6],[.58,.43],[.67,.325],[.76,.26],[.85,.21],[.92,.165],[.97,.105],[1,0]],rad=v=>{let q=1;while(q<RP.length-1&&RP[q][0]<v)q++;const[a,b]=RP[q-1],[c,d]=RP[q],u=(v-a)/(c-a),body=mix(b,d,u*u*(3-2*u)),ballR=Math.sqrt(Math.max(0,1-(2*v-1)**2));return .5*w*mix(ballR,body,ss(.1,.75,k))/Math.sqrt(st)};
  const U=72,V=110,pos=[],col=[],idx=[],c0=new T.Color("#ffd873"),c1=new T.Color("#fdb13a"),c2=new T.Color("#ef7c1c"),c3=new T.Color("#d44f10"),D=new T.Color();
  for(let a=0;a<=V;a++){const v=a/V,p=cv.getPoint(v),q=cv.getTangent(v),R0=rad(v);for(let b=0;b<=U;b++){const th=b/U*TAU,cx=Math.cos(th),cz=Math.sin(th),line=Math.sin(th*8+v*6+1.2*Math.sin(v*5+ph))*.55+Math.sin(th*15-v*9+ph)*.3,R=R0*(1+.016*line);pos.push(p.x+q.y*cx*R,p.y-q.x*cx*R,cz*R*flat);
    // 앞쪽 배는 밝은 노랑, 둘레와 끝으로 갈수록 귤색
    const f=Math.max(0,cz),e=Math.min(1,Math.max(0,(1-f)*1.3+.7*ss(.36,.85,v)+.34*(1-ss(0,.3,v))+back+.1*line));D.copy(c0).lerp(c1,ss(0,.36,e)).lerp(c2,ss(.3,.7,e)).lerp(c3,ss(.66,1.08,e)).multiplyScalar(.94+.085*line);col.push(D.r,D.g,D.b);if(a<V&&b<U){const n=a*(U+1)+b;idx.push(n,n+1,n+U+1,n+1,n+U+2,n+U+1)}}}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("color",new T.Float32BufferAttribute(col,3));g.setIndex(idx);const m=new T.Mesh(g,flameM);m.position.set(x,y,z);G.add(m);return m};
 const fireUp=(G,x,y,z,s,h,k,t,ph=0,flat=1)=>{if(k<.02)return;const w=s*mix(.2,1,ss(0,.8,k)),H=mix(.2*s,h,k),e=ss(.45,1,k);
  if(e>.02){lock(G,x-.27*s,y+.03*h,z-.12*s*flat,w*.6,H*.66*e,e,t,ph+2.1,{dir:-.75,flat,back:.42,lean:-.05});lock(G,x+.29*s,y+.03*h,z-.14*s*flat,w*.54,H*.54*e,e,t,ph+4.2,{dir:.8,flat,back:.46,lean:.05})}
  lock(G,x,y,z,w,H,k,t,ph,{flat})};
 // 점선은 장이 끝날 때 지나온 순서대로 서서히 사라진다. FADE가 0이면 그대로, 1이면 모두 사라진 상태
 let FADE=0;const trail=(G,cv,k,t,n=46,z0=1)=>{for(let i=1;i<n;i++){const e=i/n;if(e>k-.012)break;const z=z0*(1-ss(e*.55,e*.55+.45,FADE));if(z<.04)continue;const p=cv.getPoint(e),a=ss(0,.12,k-e);spark(G,p.x,p.y,p.z,z*mix(.03,.014,a)*(1+.25*Math.sin(TAU*t*2/3+i*1.9)),"#ffd890")}};
 // 산들의 바지와 거북 등껍질에 있는 크림색 파도 말림
 const curls=(L)=>{const A=L.map(([x,y,z,s],i)=>{const P=[[-1.5,-.1,0],[-.95,.05,0],[-.5,.38,0],[0,.62,0]];for(let a=0;a<=16;a++){const b=1.45-a*.42,e=.42*(1-a/19);P.push([.2+Math.cos(b)*e,.22+Math.sin(b)*e,0])}const m=tube(S,P,.105,clay("#e8dcc3",{n:2,bump:6}));m.scale.set(s*(i%2?-1:1),s,s);m.material.side=T.DoubleSide;m.position.set(x,y,z);return[m,x,y,i]});return t=>{for(const[m,x,y,i]of A)m.position.set(x+.07*Math.sin(t*TAU/3+i*1.7),y+.05*Math.sin(t*TAU*2/3+i*2.1),m.position.z)}};
 // 바닷가의 작은 돛배
 const ship=(x,z,s,k)=>{const g=new T.Group();g.position.set(x,-.7,z);g.scale.setScalar(s);g.rotation.y=k;S.add(g);const w=clay("#7a5038",{n:2,bump:8});const hl=add(g,lump(new T.SphereGeometry(.5,40,24,0,TAU,Math.PI/2,Math.PI/2),.02,3),w);hl.material.side=T.DoubleSide;hl.scale.set(1.5,.62,.62);hl.position.y=.24;box(g,0,.24,0,1.36,.06,.5,w,.03);cap(g,[0,.2,0],[0,1.5,0],.035,w);const sl=box(g,.02,.92,.05,.78,.86,.05,clay("#e8dcc3",{n:2,bump:6}),.02);for(const y of[.62,.92,1.22])cap(g,[-.38,y,.1],[.42,y,.1],.018,w);return[g,x,z,s]};
 // 1장. 불빛이 바닷가 마을 골목을 지나 산길을 오른다. 물러나 보면 산이 거북이다. 봉수대는 2장에서 이사 오므로 아직 없다
 if(q[0]==="g"){const edge=z=>mix(-3.6,-1.2,ss(1.4,5,z)),lf=(x,z)=>vf(x,z)-1.5*ss(0,.75,edge(z)-x);village(3,lf,19);
  for(const[x,z,s,k]of[[1.95,3.5,.25,-.45],[1.85,4.8,.25,-.5],[1.35,6.1,.25,-.6],[1.2,7.5,.25,-.6],[2.95,4.2,.26,-.3],[2.75,5.6,.26,-.4],[2.5,7.0,.26,-.4],[-.95,3.7,.23,.45]]){const g=new T.Group();g.position.set(x,vf(x,z)-.03,z);g.rotation.y=k;g.scale.setScalar(s);S.add(g);hanok(g,{lit:true})}
  seed=93;for(const[x,z,s,k]of[[2.55,4.95,.42,1],[2.1,6.75,.4,3],[-.98,4.75,.34,0],[-.95,6.4,.42,2]])pine(S,x,lf(x,z)-.04,z,s,k);
  // 골목의 낮은 돌담과 장독
  const SC=["#a49c90","#8f8a84","#b3a78f"];for(let z=3.0;z<8.6;z+=.12)for(let e=0;e<2;e++){const x=vroad(z)+.46+(rnd()-.5)*.03;if(Math.abs((z%1.35)-.6)<.2)continue;const b=mk(lump(new T.SphereGeometry(.075,16,12),.05,9),clay(SC[(rnd()*3)|0],{bump:6}));b.scale.set(1,.72,1.05);b.position.set(x,vf(x,z)+.035+e*.085,z+e*.05);S.add(b)}
  for(const[x,z,s]of[[1.12,5.35,1],[1.26,5.45,.75],[1.1,5.52,.6],[-.62,4.3,.9],[-.5,4.42,.65]]){const b=mk(new T.SphereGeometry(.085*s,24,18),clay("#6b4636",{n:2,bump:4,rough:.55}));b.scale.y=1.15;b.position.set(x,vf(x,z)+.08*s,z);S.add(b);const c=mk(new T.CylinderGeometry(.055*s,.06*s,.025*s,20),clay("#543528",{n:2,bump:4}));c.position.set(x,vf(x,z)+.185*s,z);S.add(c)}
  for(let i=0;i<46;i++){const z=1.6+rnd()*7,x=edge(z)+.05+rnd()*.35;if(Math.abs(x-vroad(z))<.34)continue;if(i%2)tuft(S,x,lf(x,z),z,.5,TU[i%3]);else{const b=mk(lump(new T.SphereGeometry(.05+rnd()*.07,16,12),.05,9),clay(SC[i%3],{bump:6}));b.scale.y=.7;b.position.set(x-.2,lf(x-.2,z)+.02,z);S.add(b)}}
  const LN=[lantern(S,-.62,vf(-.62,5.5),5.5,.5),lantern(S,-.72,vf(-.72,7.3),7.3,.5)],SH=[ship(-2.12,4.7,.6,.35),ship(-1.95,6.5,.5,-.3),ship(-3.5,2.3,.6,.2)];
  const wave=curls([[-3.7,-.62,-3.2,.34],[3.5,-.62,-3.4,.32],[-2.6,-.62,-4.6,.3],[2.7,-.62,-5,.3],[-3.3,-.6,3.6,.2],[-2.75,-.6,5.6,.18]]),r=rig(S,{size:7,pts:4}),E=9.8;
  // 처음에는 앞 능선이 거북의 얼굴과 발을 가려 산으로만 보인다. 산안개가 발치를 지나가는 동안 능선이 사라지고, 안개가 걷히면 거북이 있다
  seed=61;const HL=new T.Group();S.add(HL);for(const[x,z,a,h,c]of[[-2.2,.55,.85,1.02,0],[-1.4,.7,.95,1.3,1],[-.4,.62,1.0,1.2,0],[.55,.7,.95,.86,2],[1.45,.62,.95,.92,1],[2.25,.5,.8,.74,0],[-2.95,.25,.7,.62,1],[2.95,.25,.7,.5,1],[-1.9,1.05,.8,.62,2],[-.75,1.15,.85,.6,0],[1.05,1.1,.8,.48,0],[2.0,1.0,.75,.5,2]]){const q=lump(new T.SphereGeometry(1,120,90),.03,2),v=q.attributes.position,co=new Float32Array(v.count*3),[A,B]=[["#3c5f38","#7f9a4e"],["#1f4f50","#4d8274"],["#35613f","#6f9450"]][c].map(e=>new T.Color(e)),C=new T.Color();for(let i=0;i<v.count;i++){const X=v.getX(i),Y=v.getY(i),d=Math.hypot(X,Y),w=Math.abs(Math.sin(d*17+.5*Math.sin(X*4+c)));v.setXYZ(i,X*(1+.022*w),Y*(1+.022*w),v.getZ(i)*(1+.05*w));C.copy(A).lerp(B,(.25+.75*w)*ss(.25,1,d)*(.55+.45*Math.max(0,Y)));co.set([C.r,C.g,C.b],i*3)}q.setAttribute("color",new T.BufferAttribute(co,3));q.computeVertexNormals();const b=add(HL,q,clay("#ffffff",{vc:true,n:3,bump:7,rough:.85}));b.scale.set(a*1.22,h,.42);b.position.set(x,0,z)}for(const[x,z,s,y,k]of[[-2.0,.95,.5,1.0,1],[-.15,.95,.46,1.05,0],[1.6,.9,.46,.78,2],[-1.05,1.45,.34,.42,3],[2.3,1.2,.36,.4,1]])pine(HL,x,y,z,s,k);
  const K=[[[-.6,1.2,11.0],[.5,.42,5.6],35],[[-.5,1.45,9.0],[.55,.5,3.8],35],[[-.05,1.75,9.6],[.12,1.35,.6],29],[[-.25,5.0,15.6],[-.2,1.5,2],29.5]];
  await film(q,...(q==="g1"?[0,E]:[E,E+3]),async(t,n)=>{FADE=ss(7.6,9.7,t);const G=new T.Group();S.add(G);const[cam,look,f]=trip(K,[[.1,3.2],[2.9,5.3],[6.2,9.4]],t);
   for(const z of[-2.2,12])sea(G,z>0?-.76:-.75,z,"#2e4868","#6686ac",t);wave(t);SH.forEach(([g],i)=>{g.position.y=-.66+.03*Math.sin(TAU*t/3+i*2);g.rotation.z=.035*Math.sin(TAU*t/3+i)});
   const up=ease(5.6,9.0,t),SK=.55*(1-up),gn=ss(6.8,7.7,t);HL.position.y=-1.5*gn;HL.visible=gn<1;const u=turtle(G,.05,.02-SK,-.1,4.5,"bare","#ffffff",Math.sin(t*TAU/3)*ss(6.6,8.8,t));
   const road=[8.2,7.4,6.6,5.8,5.0,4.2,3.4,2.6,1.9,1.4].map(z=>Vx(vroad(z),vf(vroad(z),z)+.3,z)),climb=[[950,480],[980,455],[940,415],[880,390],[825,370],[870,350],[915,330],[885,308],[852,285],[852,250]].map(p=>{const o=u.at(...p);return Vx(o[0],o[1]+.03,o[2]+.12)}),cv=new T.CatmullRomCurve3([...road,Vx(.85,1.2,1.3),...climb]);
   const kr=9/20,k=kr*(.55*ease(-.6,2.6,t)+.45*ease(2.3,4.6,t))+(1-kr)*ease(4.1,6.6,t),o=cv.getPoint(k);light(G,o,.8,t);trail(G,cv,k,t,84,.8);
   draw(S,r,{...LT,cam,look,at:[0,1,mix(5,2,ss(3,7,t))],ap:.045,pts:[{p:[o.x,o.y+.1,o.z+.45],c:"#ffb468",i:1.7},{p:[LN[0][0]+.1,LN[0][1],LN[0][2]+.3],c:"#ffb060",i:.7*(1+.06*Math.sin(TAU*t*5/3))},{p:[LN[1][0]+.1,LN[1][1],LN[1][2]+.3],c:"#ffb060",i:.7},{p:[1.0,.7,4.2],c:"#ffb060",i:1.4}]});
   const zz=p=>11.6/(cam.position.z-p[2])*27/f,c=1-ss(3.4,5.3,t),e=1-c,c1=1-ss(2.7,4.4,t),du=ss(5.6,6.8,t)*(1-ss(7.7,9.4,t));
   await out(n,{},g=>moonsky(g,moon(cam,f),t),g=>{for(const p of[[2.1,.95,4.8],[-1.95,.95,2.5]])smoke(proj(p,cam),.3*zz(p),t+3+p[0],"#c3cde2")(g);fog([[-.1,2.75,.5,250,.9*c1],[-1.0-.8*e,2.2,.55,300,.97*c1],[1.0+.9*e,2.1,.55,290,.97*c1],[0,3.3,.5,170,.6*c1],[-1.9-3.0*e,1.5,.6,300,.98*c],[1.8+3.0*e,1.4,.6,300,.98*c],[-.2-1.6*e,1.5,.65,330,.98*c],[-1.2-2.8*e,.8,.7,330,.98*c],[.9+2.6*e,.75,.7,330,.98*c],[-2.4-3*e,.35,.8,280,.96*c],[2.3+3*e,.4,.7,270,.92*c],[-.6-2.2*e,.3,.8,300,.96*c]],cam,t)(g);puffs([[0,3.35,.6,120,.8*c1],[-1.1-.9*e,2.75,.6,140,.9*c1],[1.15+.9*e,2.7,.6,135,.9*c1],[-2.2-2*e,2.0,.65,150,.92*c],[2.2+2*e,1.9,.65,150,.92*c],[-.2-.6*e,2.2,.65,150,.9*c1],[-3.0-3*e,1.1,.7,140,.9*c],[3.0+3*e,1.0,.7,140,.9*c],[-1.3-2.4*e,1.35,.75,155,.92*c],[1.1+2.2*e,1.3,.75,155,.92*c],[-2.3-3*e,.45,.85,125,.9*c],[-.7-2.4*e,.5,.9,130,.9*c],[.75+2.6*e,.45,.9,130,.9*c],[2.2+3*e,.4,.85,120,.88*c]],cam,t)(g);if(du>.01){const m=mix(-1.1,1.1,ss(5.4,9.4,t)),o1=1.5*ss(7.6,9.4,t);fog([[-2.5+m-o1,.75,1,250,.95*du],[-1.35+m-o1,.95,1,270,.97*du],[-.2+m,.85,1,280,.97*du],[1.0+m+o1,.8,1,270,.97*du],[2.2+m+o1,.65,1,250,.95*du],[-1.9+m-o1,1.35,1,190,.85*du],[-.6+m,1.4,1,200,.85*du],[1.5+m+o1,1.15,1,190,.8*du],[-3.4+m-o1,.6,1,230,.9*du],[3.2+m+o1,.55,1,220,.85*du]],cam,t)(g);puffs([[-2.2+m-o1,1.2,1.1,115,.7*du],[-1.0+m-o1*.6,1.45,1.1,120,.7*du],[.3+m+o1*.5,1.25,1.1,115,.7*du],[1.6+m+o1,1.0,1.1,110,.7*du],[-3+m-o1,.8,1.1,110,.7*du]],cam,t)(g)}for(const p of LN)swell(proj(p,cam),17*zz(p))(g);swell(proj(o.toArray(),cam),36*zz([0,0,o.z]))(g)});clear(G)})}
 // 2장. 천마산 꼭대기의 봉수대가 빛으로 풀려 바다를 건너고, 구봉산 꼭대기에서 다시 봉수대가 된다
 if(q[0]==="h"){R.localClippingEnabled=true;const X=-16,Y=2.6;village(9,(x,z)=>vf(x,z)-1.9*ss(4.1,6.2,Math.hypot(x,z*.9)));const fg=new T.Group();fg.position.x=-37;S.add(fg);far(fg,["#4b5f78","#586d87","#43566e"],-5.4);
  // 천마산
  const M=new T.Group();M.position.set(X,Y,0);S.add(M);const hf=(x,z)=>-.1-.105*(x*x+z*z)+.05*Math.sin(x*2+z);{const g=new T.PlaneGeometry(16,16,260,240);g.rotateX(-Math.PI/2);const v=g.attributes.position,co=new Float32Array(v.count*3),A=new T.Color("#5a7048"),B=new T.Color("#93a062"),C=new T.Color();for(let i=0;i<v.count;i++){const x=v.getX(i),z=v.getZ(i);v.setY(i,Math.max(-5,hf(x,z)));C.copy(A).lerp(B,.5+.5*Math.sin(x*1.1+z));co.set([C.r,C.g,C.b],i*3)}g.setAttribute("color",new T.BufferAttribute(co,3));g.computeVertexNormals();add(M,g,clay("#ffffff",{vc:true,n:8,bump:6}))}
  for(const[x,z,s,k]of[[-2.1,-.2,1.15,0],[2.3,-1.0,1.3,2],[-3.0,1.2,.95,1],[3.0,.9,.85,3],[-1.7,-2.2,1.1,3],[3.9,-.4,1.0,0]])pine(M,x,hf(x,z)-.05,z,s,k);for(let i=0;i<34;i++){const a=rnd()*TAU,d=1.25+rnd()*1.9,x=Math.cos(a)*d,z=Math.abs(Math.sin(a)*d);tuft(M,x,hf(x,z),z,.9,TU[i%3])}
  const old=new T.Group();M.add(old);const obk=openBeacon(old,.95,1.2,3);obk.at(0,-.14,0);const nb=openBeacon(S,.95,1.2,3);nb.g.visible=false;  // 바다 위에 듬성듬성 놓인 작은 섬과 파도
  for(const[x,z,s,k]of[[-9.0,-3.4,.85,1],[-6.6,-8.2,1.3,2],[-11.4,-8.6,1.4,0]]){const b=add(S,lump(new T.SphereGeometry(1,60,40),.04,2),clay("#6d8156",{n:4,bump:7}));b.scale.set(1.3*s,.75*s,s);b.position.set(x,-.75,z);pine(S,x+.1,-.75+.7*s,z+.1,.62*s,k);pine(S,x-.6*s,-.75+.55*s,z+.2,.42*s,k+1)}
  const wave=curls([[-9.9,-.6,2.2,.42],[-8.9,-.6,.2,.36],[-7.9,-.6,2.6,.45],[-7.2,-.6,-1.2,.38],[-9.2,-.6,-6,.45],[-6.6,-.6,.6,.4],[-10.6,-.6,-3.2,.4],[-5.6,-.6,-3.6,.38],[-8.4,-.6,4,.4],[4.2,-.6,-4,.4],[-4.2,-.6,-5,.4]]);
  const r=rig(S,{size:8,pts:2}),E=9.0,KA=[[[X+.9,Y+3.3,6.2],[X+.06,Y+.95,0],30],[[X+.6,Y+2.6,7.2],[X+.5,Y+1.4,0],30]];
  await film(q,...(q==="h1"?[0,E]:[E,E+3]),async(t,n)=>{FADE=ss(7.1,8.9,t);const G=new T.Group();S.add(G);
   // 불빛의 길. 카메라가 나란히 따라간다
   const path0=[Vx(X,Y+1.45,.2),Vx(X+.9,Y+2.0,.7),Vx(-12.2,4.9,1.5),Vx(-8.4,3.6,2.2),Vx(-5.0,3.8,1.9),Vx(-2.1,4.8,1.0),Vx(.4,4.12,.3)],k=mix(ss(2.6,7.6,t),ease(2.6,7.6,t),.35),o=new T.CatmullRomCurve3(path0).getPoint(k),[cam,look,f]=trip([KA[0],KA[1],[[o.x+.5,4.7+.5*ss(4.5,5.9,t),10.6],[o.x+.45,2.75+1.95*ss(4.4,5.9,t),0],31],[[.3,4.35,9.4],[.04,3.55,0],21.5]],[[.2,2.4],[2.5,4.2],[6.0,8.2]],t);for(const z of[13,-12.9]){const w=sea(G,-.75,z,"#2e4868","#6686ac",t);w.scale.x=1.6}wave(t);
   const br=Math.sin(t*TAU/3),u=turtle(G,.05,.02,-.1,5.85,"bare","#ffffff",br),up0=u.at(855,292),grow=ss(7.5,8.6,t);const NS=.39,by=up0[1]-.09+br*.012*up0[1],top=[up0[0],by+1.2*NS,.24];nb.g.visible=grow>.01;nb.at(up0[0],by,.24,NS);nb.cut(grow>=1?99:mix(by-.02,by+1.3*NS,grow));
   const gone=ss(1.35,2.75,t);obk.cut(gone<=0?99:Y+mix(1.35,-.35,gone));old.visible=gone<.995;
   const cv=new T.CatmullRomCurve3(path0),fire=1-ease(.75,1.85,t),on=ss(1.55,1.85,t)*(.7+.3*gone)*(1-.35*ss(8.0,8.9,t));fireUp(G,X,Y+.5+.84*ease(1.0,1.85,t),0,1.22,1.62,Math.max(fire,.06)*(1-ss(1.7,1.86,t)),t);
   // 봉수대가 풀리며 나온 빛가루가 불빛으로 모인다
   for(let i=0;i<46;i++){const b=1.35+i/46*1.35,e=(t-b)/1.05;if(e<0||e>1)continue;const a=i*2.4,y=Y+mix(1.35,-.3,ss(1.35,2.75,b)),w=e*e*(3-2*e);spark(G,mix(X+Math.cos(a)*.88,o.x,w)+.18*Math.sin(e*5+i)*(1-w),mix(y,o.y,w)+.35*Math.sin(e*Math.PI),mix(Math.abs(Math.sin(a))*.88+.1,o.z,w),.032*(1-.45*e),"#ffd890")}
   // 새 자리에 봉수대가 아래부터 차오른다
   if(grow>0)for(let i=0;i<12;i++){const w=(t/3+i/12)%1;spark(G,top[0]+Math.sin(i*2.3+w*3)*.62,top[1]-.35+w*1.2,.4,.021*Math.sin(w*Math.PI)*ss(7.5,8.0,t)*(1-ss(8.2,8.95,t)),"#ffd890")}
   light(G,o,on,t);trail(G,cv,k,t,90,1.15);const near=ss(5.8,7.6,t);
   draw(S,r,{...LT,cam,look,at:[mix(X,0,k),1.5,0],ap:.05,pts:[{p:[o.x,o.y+.05,o.z+.75],c:"#ffb468",i:mix(5,3,near)*on+6*fire*(1+.05*Math.sin(TAU*t*2/3))},{p:[X-1.2,Y+.2,2.6],c:"#ffb060",i:1.2*(1-gone)}]});
   const p=proj(o.toArray(),cam),burst=ss(1.3,2.0,t)*(1-ss(2.5,3.2,t))+1.0*ss(7.2,7.7,t)*(1-ss(8.0,8.9,t));
   await out(n,{},g=>moonsky(g,moon(cam,f),t),g=>{if(t>4.4)fog([[-1.1,1.15,.8,250,.97],[-2.4,.7,.9,230,.95],[.3,.75,.9,240,.95],[-1.2,.35,1,300,.95],[-1.9,1.75,.8,170,.7],[1.9,.9,.9,240,.85],[3.2,.5,.9,200,.7]],cam,t)(g);if(on>.02)swell(p,105*on)(g);if(fire>.03)swell(p,250*fire,"rgba(255,150,70,",.42)(g);if(burst>.01){swell(p,270*burst+1,"rgba(255,206,140,")(g)}});clear(G)})}
 // 3장. 등불 앞에서 눈을 감고 목을 움츠린 거북
 if(q[0]==="i"){MOON[0]+=6.3;MOON[1]+=7.2;/* 소나무에 가리지 않는 트인 하늘로 */const f=(x,z)=>.05*Math.sin(x*1.2+z)-ss(1.6,3.2,-z)*1.4,road=z=>-.2+.5*Math.sin(z*.8);land(S,f,road,24);far(S,["#4b5f78","#586d87","#43566e"],-5.4);
  for(const[x,z,s,k]of[[-3.2,-1.3,2.1,0],[-2.2,-2.2,1.9,3],[3.4,-1.5,2.2,2],[-4.3,-2.4,2.4,1]])pine(S,x,f(x,z)-.05,z,s,k);pine(S,2.15,-1.35,5.6,1.7,1,"#76868c");
  for(let i=0;i<44;i++){const x=(rnd()-.5)*6.5,z=.95+rnd()*2.4;if(Math.abs(x-road(z))<.34)continue;tuft(S,x,f(x,z),z,1,TU[i%3])}for(let i=0;i<13;i++){const x=-3+i*.5+rnd()*.2,z=1.7+rnd()*.5,b=mk(lump(new T.SphereGeometry(.1+rnd()*.1,20,14),.05,6),clay(["#8f8a84","#a49c90","#7d8568"][i%3],{bump:6}));b.scale.y=.7;b.position.set(x,f(x,z)+.05,z);S.add(b)}
  for(const[x,z,s,k]of[[-2.75,9.3,1.25,0],[.55,9.9,1.2,3],[-3.0,6.6,1.5,1],[2.3,6.4,1.5,2],[-4.0,4.2,1.7,3],[3.2,3.6,1.7,0]]){pine(S,x,f(x,z)-.05,z,s,k);if(z>6)S.children.at(-1).traverse(e=>e.castShadow=false)}const r=rig(S,{size:6,pts:2}),E=6.4,WAY=new T.CatmullRomCurve3([Vx(-1.35,1.75,8.6),Vx(-1.1,1.45,6),Vx(-1.9,1.5,3),Vx(-1.95,1.35,1.5),Vx(-1.2,1.95,1.45),Vx(-.1,1.85,1.5),Vx(-1.2,2.0,1.5),Vx(-1.75,1.25,1.4),Vx(-1.66,.66,1.4)]);{const b=mk(lump(new T.SphereGeometry(.3,36,24),.05,5),clay("#a49c90",{bump:6}));b.scale.set(1,.8,.9);b.position.set(-1.66,.2,1.35);S.add(b)}const IB=openBeacon(S,.95,1.2,3);
  await film(q,...(q==="i1"?[0,5]:q==="i2"?[4,E]:[E,E+3]),async(t,n)=>{if(q==="i1")t*=1.28;const T0=q==="i2"?9:t,bk=q==="i2"?1-ease(4.5,6.3,t):0;const G=new T.Group();S.add(G);const[cam,look,f1]=trip([[[-1.0,1.55,13.2],[-1.15,1.35,4],27],[[-.9,1.75,8.2+.9*bk],[-.75,1.15,0],24]],[[.1,3.1]],t),lk=.62*ease(.1,2.7,T0)+.0+.38*ease(3.0,5.2,T0),lo=WAY.getPoint(lk),lp=[lo.x,lo.y+.05*Math.sin(TAU*t*2/3),lo.z],lq=1-.32*ss(4.3,5.6,T0);sea(G,-.7,-2.2,"#2e4868","#6686ac",t);const br=Math.sin(t*TAU/3)*.7,h=ss(4.45,4.7,T0),dip=0,dk=.15*ss(4.0,4.5,T0)*(1-ss(4.7,5.4,T0)),mx=mix(-6.0,6.2,ss(3.5,5.7,T0)),ma=ss(3.7,4.3,T0)*(1-ss(4.9,5.7,T0));light(G,Vx(...lp),lq,t);if(h<1){const u=turtle(G,.55,-dip,-.1,5.0,"bare","#fbf3ea",br),q=u.at(855,292);IB.at(q[0],q[1]-.08+br*.012*q[1],.24,.34)}IB.g.visible=h<1;if(h>0)turtle(G,.55,-dip,-.08,5.0,"in","#fbf3ea",br,h);
   // 등껍질이 드리운 그늘
   if(h>0){const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d"),l=g.createRadialGradient(32,20,4,32,26,32);l.addColorStop(0,"rgba(16,24,34,.62)");l.addColorStop(.6,"rgba(16,24,34,.34)");l.addColorStop(1,"rgba(16,24,34,0)");g.fillStyle=l;g.fillRect(0,0,64,64);const q1=5/(1410-127),b=new T.Mesh(new T.PlaneGeometry(430*q1,250*q1),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,opacity:h}));b.renderOrder=6;b.position.set(.55+(552-768.5)*q1,-dip+(963-655)*q1,.3);G.add(b)}
   for(let i=0;i<4;i++){const k=(t/3+i/4)%1,m=ball(G,-2.2+i*.95+.3*Math.sin(k*TAU+i),3.1-k*3.1,1.1+(i%2)*.4,.07,clay(["#b98a50","#94a063"][i%2],{bump:4}),[1.2,.18,.62]);m.rotation.set(Math.sin(k*9+i),k*5,Math.cos(k*8+i)*.8);m.visible=k>.02&&k<.95}
   const fl=(1+.07*Math.sin(TAU*t*5/3)+.04*Math.sin(TAU*t*7/3+1))*(1-1.3*dk);draw(S,r,{...LT,cam,look,at:[0,1,0],ap:.05,pts:[{p:[lp[0],lp[1]+.1,lp[2]+.45],c:"#ffb060",i:4.4*fl*lq},{p:[0,-50,0],c:"#000",i:0}]});const b=proj(lp,cam);
   await out(n,{},g=>moonsky(g,moon(cam,f1),t),g=>{swell(b,190*fl*lq)(g);fog([[mx,1.3,1,300,.97*ma],[mx-.9,.75,1.1,320,.97*ma],[mx+.7,1.9,1,280,.95*ma],[mx-.2,.3,1.1,330,.9*ma],[mx-.4,2.5,1,240,.8*ma]],cam,t)(g);if(q==="i2"){const a=1-ss(4.8,6.35,t),d=2.2*ss(4.6,6.3,t);fog([[-2.4-d,.4,1,300,.95*a],[1.0+d,.5,1,300,.95*a],[-.7-d*.6,1.4,1,320,.95*a],[-2.2-d,2.3,1,280,.9*a],[1.2+d,2.2,1,280,.9*a],[-.4+d*.5,2.9,1,280,.85*a]],cam,t)(g);puffs([[-1.9-d,1.2,1,170,.8*a],[.6+d,1.3,1,170,.8*a],[-.6-d*.5,2.2,1,160,.75*a],[-.5+d*.6,.3,1,160,.75*a]],cam,t)(g);const F=1-ss(4.55,5.5,t);if(F>.01){g.globalAlpha=F;g.fillStyle="#93aace";g.fillRect(0,0,W,H0);g.globalAlpha=1}}if(dk>.005){g.globalAlpha=dk*.8;g.fillStyle="#0d1628";g.fillRect(0,0,W,H0);g.globalAlpha=1}});clear(G)})}
 // 4장 컷 1. 봉수대 돌벽에 비친 그림자. 사람은 화면에 나오지 않는다
 const house=(p,x,y,z,s,k)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.y=k;g.scale.setScalar(s);p.add(g);box(g,0,.42,0,1.7,.85,1.1,clay("#bfae94",{n:2,bump:6}),.05);for(const e of[-1,1]){const m=box(g,0,1.06,e*.36,2.15,.12,.98,clay("#56646b",{n:3,bump:8}),.05);m.rotation.x=e*.62}cap(g,[-1.0,1.32,0],[1.0,1.32,0],.075,clay("#4d5a62",{bump:7}));for(const a of[-.42,.42]){const w=new T.Mesh(new T.PlaneGeometry(.46,.42),new T.MeshBasicMaterial({map:paper(),toneMapped:false}));w.position.set(a,.45,.562);g.add(w);for(const e of[-.23,0,.23])box(g,a+e,.45,.575,.025,.46,.03,"#5b3a29",.008);for(const e of[.24,.45,.66])box(g,a,e,.575,.48,.025,.03,"#5b3a29",.008)}};
 // 왜관의 집. 기록(한국민족문화대백과사전 '왜관')의 "일본식 미닫이문과 툇마루가 갖추어진 건물"을 따랐다. 세부 생김새는 상상이다
 // big이면 지붕이 두 층인 큰 집
 const waeRoof=(g,w,d,y,h,rw,sag=.32)=>{const TL=clay("#4b5963",{n:2.2,bump:7,rough:.6}),TD=clay("#3b4750",{n:2,bump:6});TL.side=T.DoubleSide;const side=(L,D,LR,DR,ry)=>{const n=Math.round(L/.115),U=n*6,V=14,p=[],ix=[];for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){const u=i/U*2-1,v=j/V,hw=mix(LR,L,v)/2,x=u*hw,rib=.026*Math.pow(Math.abs(Math.cos(x/.115*Math.PI)),.7)*(.6+.4*v),yy=y+h*(1-v)-h*sag*Math.sin(v*Math.PI)*.62+.07*h*0+.085*Math.pow(Math.abs(u),5)*v*v+rib-.012*((v*7)%1);p.push(x,yy,mix(DR,D,v)/2);if(j<V&&i<U){const a=j*(U+1)+i;ix.push(a,a+U+1,a+1,a+1,a+U+1,a+U+2)}}const q=new T.BufferGeometry();q.setAttribute("position",new T.Float32BufferAttribute(p,3));q.setAttribute("uv",new T.Float32BufferAttribute(p.filter((_,i)=>i%3!==1),2));q.setIndex(ix);q.computeVertexNormals();const m=add(g,q,TL);m.rotation.y=ry;
   // 처마 끝의 둥근 기와
   for(let i=0;i<=n;i++){const x=-L/2+L*i/n,u=x/(L/2),c=mk(new T.CylinderGeometry(.034,.034,.05,12),TD);c.rotation.x=Math.PI/2;const hd=new T.Group();hd.rotation.y=ry;c.position.set(x,y+.085*Math.abs(u)**5+.004,D/2+.005);hd.add(c);g.add(hd)}};
  side(w,d,rw,.06,0);side(w,d,rw,.06,Math.PI);side(d,w,.06,rw,Math.PI/2);side(d,w,.06,rw,-Math.PI/2);
  box(g,0,y+h+.03,0,rw+.12,.1,.15,TD,.03);box(g,0,y+h+.1,0,rw+.2,.05,.1,TD,.02);for(const e of[-1,1])ball(g,e*(rw/2+.1),y+h+.08,0,.085,TD,[.6,1.15,1]);
  // 추녀마루
  for(const a of[-1,1])for(const b of[-1,1]){const P=[];for(let i=0;i<=8;i++){const v=i/8;P.push([a*mix(rw,w,v)/2,y+h*(1-v)-h*sag*Math.sin(v*Math.PI)*.62+.085*v*v+.045,b*mix(.06,d,v)/2])}tube(g,P,.042,TD)}};
 const wae=(p,x,y,z,s,k,big=false)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.y=k;g.scale.setScalar(s);p.add(g);const W0=big?3.0:2.4,D0=1.15,H=.98,WD=clay("#6b4330",{n:2.6,bump:9}),WD2=clay("#4f3125",{n:2,bump:6}),PL=clay("#eee3cb",{n:2.4,bump:6}),thin=(a,b,c,w,h,d,m=WD2)=>{const o=mk(new T.BoxGeometry(w,h,d),m);o.position.set(a,b,c);g.add(o);return o};
  // 돌 받침과 벽
  for(let i=0,n=Math.round((W0+.3)/.3);i<n;i++){const b=mk(lump(new RoundedBoxGeometry(.31,.17,.3,5,.06),.03,5),clay(["#a49c90","#8f8a84","#b3a78f"][i%3],{n:1.3,bump:7}));b.position.set(-(W0+.3)/2+.15+i*.3,.06,.86);g.add(b)}box(g,0,.1,-.05,W0+.1,.2,D0+.5,clay("#b7a88c",{n:3,bump:6}),.04);
  box(g,0,.2+H/2,-.1,W0-.06,H,D0-.08,PL,.03);const F0=.2,fz=D0/2-.12;
  // 기둥과 도리, 문 위의 흰 회벽
  const n=big?5:4,pw=W0/n;for(let i=0;i<=n;i++)cap(g,[-W0/2+i*pw,F0,fz+.03],[-W0/2+i*pw,F0+H,fz+.03],.042,WD);for(const yy of[F0+.05,F0+.74,F0+H-.03])box(g,0,yy,fz+.035,W0+.06,.055,.07,WD,.015);for(const e of[-1,1]){cap(g,[e*W0/2,F0,-D0/2],[e*W0/2,F0+H,-D0/2],.042,WD);box(g,e*(W0/2),F0+.74,-.08,.05,.05,D0,WD,.012)}
  // 미닫이문: 한 칸에 두 짝씩, 창호지 위에 가는 살, 아래는 나무판
  for(let i=0;i<n;i++)for(const e of[0,1]){const w=pw/2-.035,cx=-W0/2+pw*(i+.27+e*.46),z1=fz+.005+e*.018,q=new T.Mesh(new T.PlaneGeometry(w,.5),new T.MeshBasicMaterial({map:paper(),toneMapped:false}));q.position.set(cx,F0+.45,z1+.01);g.add(q);thin(cx,F0+.13,z1,w,.14,.02,WD);for(const a of[-.5,-.17,.17,.5])thin(cx+a*w,F0+.45,z1+.016,Math.abs(a)>.4?.02:.009,.52,.012);for(let r=0;r<=5;r++)thin(cx,F0+.2+r*.1,z1+.016,w,r%5?.009:.02,.012)}
  // 툇마루
  for(let i=0;i<4;i++)box(g,0,F0+.02,fz+.12+i*.088,W0+.1,.04,.084,clay(i%2?"#9a6a47":"#a87650",{n:2.8,bump:8}),.012);for(let i=0;i<=n;i++)cap(g,[-W0/2+i*pw,.02,fz+.42],[-W0/2+i*pw,F0,fz+.42],.035,WD);
  // 툇마루를 덮는 낮은 차양과 그것을 받치는 기둥
  for(const i of[0,n])cap(g,[-W0/2+i*pw,F0,fz+.43],[-W0/2+i*pw,F0+.86,fz+.43],.034,WD);
  if(big){waeRoof(g,W0+.75,D0+1.15,F0+H-.06,.34,W0-.2,.2);box(g,0,F0+H+.42,-.05,W0-.85,.5,D0-.42,PL,.03);for(let i=0;i<=4;i++)cap(g,[-(W0-.85)/2+i*(W0-.85)/4,F0+H+.18,.33],[-(W0-.85)/2+i*(W0-.85)/4,F0+H+.68,.33],.034,WD);for(let i=0;i<4;i++){const cx=-(W0-.85)/2+(i+.5)*(W0-.85)/4,q=new T.Mesh(new T.PlaneGeometry(.38,.26),new T.MeshBasicMaterial({map:paper(),toneMapped:false}));q.position.set(cx,F0+H+.47,.325);g.add(q);for(let a=0;a<=5;a++)thin(cx-.19+a*.076,F0+H+.47,.335,.012,.28,.012)}waeRoof(g,W0-.05,D0+.45,F0+H+.66,.55,1.15)}
  else waeRoof(g,W0+.62,D0+.98,F0+H-.05,.72,1.3);
  // 처마에 매단 등
  const L0=new T.Mesh(new T.SphereGeometry(.085,20,16),new T.MeshBasicMaterial({color:"#ffd08a",toneMapped:false}));L0.scale.y=1.25;L0.position.set(W0/2-.1,F0+.68,fz+.42);g.add(L0);for(const e of[-.1,.1])thin(W0/2-.1,F0+.68+e,fz+.42,.075,.022,.075);
  return g};
 if(q==="j1"){const gh=(x,z)=>.05*Math.sin(x*1.2+z)-ss(1.9,3.6,-z)*1.3;ground(S,gh,"#5a7048","#93a062",26,16,-3);far(S,["#4b5f78","#586d87","#43566e"],-5.4);beacon(S,1.35,-.05,-1.9,2.15,3.1,8);for(let i=0;i<40;i++){const x=(rnd()-.5)*7,z=.2+rnd()*2.8;tuft(S,x,gh(x,z),z,1.1,TU[i%3])}
  for(const[x,z,k]of[[-3.75,-5.6,.45],[-2.75,-6.3,.15],[-1.75,-5.7,-.2],[-3.4,-7.6,.3],[-2.3,-7.9,.05],[-1.2,-7.4,-.15],[-4.5,-7.2,.5]]){const g=new T.Group();g.position.set(x,-1.02+(z<-7?.12:0),z);g.rotation.y=k;S.add(g);wae(g,0,0,0,.42,0)}for(const[x,z,s,k]of[[-3.72,-4.75,.4,0],[-1.72,-4.7,.42,3],[-2.55,-4.95,.24,2],[-4.6,-6.2,.7,1],[-.75,-6.4,.65,2]])pine(S,x,gh(x,z)-.05,z,s,k);for(let i=0;i<30;i++){const x=-4.3+rnd()*3.2,z=-4.05-rnd()*1.1;tuft(S,x,gh(x,z),z,.6,TU[i%3])}
  const r=rig(S,{size:8,pts:2}),E=4.7;
  await film(q,1.5,E,async(t,n)=>{const G=new T.Group();S.add(G);const[cam,look,f1]=trip([[[.15,2.6,8.3],[.15,1.6,-1],29],[[0,2.5,9.2],[0,1.35,-1],29]],[[1.2,4.2]],t),hide=ss(3.1,4.2,t),o=Vx(.75-.35*hide,3.42-.42*hide+.04*Math.sin(TAU*t*2/3),-.35-1.0*hide),lk=1.25*(1-.78*hide);light(G,o,lk,t);sea(G,-1.55,-9.6,"#2e4868","#6686ac",t);
   // 그림자를 만드는 사람 모양. 화면 왼쪽 밖에 서 있다
   const a=new T.Group(),K=clay("#333333");a.position.set(-5.6+2.2*ss(1.9,4.3,t),.3,3.1);a.rotation.set(0,.95,-.1);a.scale.setScalar(1.08);G.add(a);ball(a,0,2.05,.06,.25,K,[.92,1.1,1]);cap(a,[0,1.7,0],[0,1.9,.03],.09,K);taper(a,[[0,1.72,0],[0,1.45,-.02],[0,1.0,-.03],[0,.5,0],[0,-.05,0]],e=>.15+.2*ss(0,.16,e)+.07*e,K);taper(a,[[.26,1.55,0],[.52,1.42,.05],[.5,1.72,.08],[.3,1.98,.1]],()=>.085,K);
   draw(S,r,{cam,look,at:[0,1,0],ap:.05,key:[-43,2.8,31],keyC:"#ffe9cd",keyI:.9+1.8*ss(1.0,2.6,t),skyC:"#a9bfe0",skyI:.8,amb:.55,ambC:"#aebfe0",pts:[{p:[-2.4,-.25,-4.6],c:"#ffbe78",i:4.2},{p:[o.x,o.y+.1,o.z+.6],c:"#ffb468",i:2.6*lk}]});await out(n,{},g=>moonsky(g,moon(cam,f1),t),g=>swell(proj(o.toArray(),cam),105*lk)(g));clear(G)})}
 // 3장 컷 2, 3. 안개 낀 바다를 건너온 왜군의 배, 같은 바닷가에 들어선 왜관, 그 바로 위 천마산의 봉수대. 싸움과 가문 무늬는 그리지 않는다
 if(q[0]==="k"){  MOON[1]+=7;const L=new T.Group(),F=new T.Group();S.add(L,F);far(S,["#4b5f78","#586d87","#43566e"],-5.4);
  // 바닷가와 천마산
  const lh=(x,z)=>mix(-1.7,-.42,ss(1.0,2.0,-z+.25*Math.sin(x*1.3)))+.04*Math.sin(x*2+z);ground(L,lh,"#5a7048","#93a062",26,12,-6.6);
  const HM=[1.0,-1.3,-8.2],hill=add(L,lump(new T.SphereGeometry(1,90,60),.02,3),clay("#6b8772",{n:4,bump:6}));hill.scale.set(3.5,4.1,2.4);hill.position.set(...HM);{const b=add(L,lump(new T.SphereGeometry(1,70,50),.02,3),clay("#5f7a68",{n:4,bump:6}));b.scale.set(3.2,2.9,2);b.position.set(-3.6,-1.4,-9.6)}
  for(const[a,e,u,k]of[[-.62,.5,.95,0],[.62,.5,.9,3],[-.3,.62,.8,2],[.36,.66,.75,1],[-.78,.4,.8,1],[.8,.35,.85,2],[.02,.85,.6,3]])pine(L,HM[0]+a*3.5,HM[1]+4.1*Math.sqrt(Math.max(.04,1-a*a-e*e))-.06,HM[2]+e*2.4,u,k,"#c9d6dd");
  const TB=openBeacon(L,.95,1.2,3),TS=.62,ty=HM[1]+4.1-.1;TB.at(HM[0],ty,HM[2],TS);TB.g.getObjectByName("그늘").visible=false;
  const HS=[[-2.3,-3.0,.45,.26],[-.86,-2.8,.47,.09],[.66,-2.8,.47,-.09],[2.08,-3.05,.45,-.27],[-.12,-4.35,.6,0,true],[-1.95,-4.45,.45,.16],[1.72,-4.45,.45,-.18]],WN=HS.map(([x,z,s,k,big],i)=>{wae(L,x,lh(x,z)-.03,z,s,k,big);const g=L.children.at(-1),W0=[];g.traverse(o=>{if(o.isMesh&&o.material.isMeshBasicMaterial){o.material=o.material.clone();W0.push([o.material,o.material.map?"#ffffff":"#ffca7a"])}});return{g,m:W0,p:[x,lh(x,z)+.25,z+.4],i}});
  // 바닷가의 돌
  for(let i=0;i<46;i++){const x=-4.2+i*.19+rnd()*.05,z=-1.72+.12*Math.sin(x*1.3)+rnd()*.08,b=mk(lump(new T.SphereGeometry(.12+rnd()*.05,16,12),.05,8),clay(["#a49c90","#8f8a84","#b3a78f"][i%3],{bump:6}));b.scale.y=.75;b.position.set(x,-.55+rnd()*.03,z);L.add(b)}
  for(const[x,z,s,k]of[[-3.15,-2.7,.75,1],[3.05,-2.8,.8,2],[-2.95,-4.4,.8,0]])pine(L,x,lh(x,z)-.04,z,s,k);for(let i=0;i<26;i++){const x=-3.2+rnd()*6.4,z=-1.98-rnd()*.35;tuft(L,x,lh(x,z),z,.55,TU[i%3])}
  // 왜군의 배. 상자처럼 높은 뱃집, 네모난 큰 돛, 무늬 없는 깃발. 생김새는 상상이다
  const war=(x,z,s,k)=>{const g=new T.Group();g.position.set(x,-.7,z);g.scale.setScalar(s);g.rotation.y=k;F.add(g);const w=clay("#5a3d33",{n:2,bump:8}),d=clay("#3d2c2b",{n:2,bump:8}),c=clay("#d9cdb8",{n:2,bump:6}),r0=clay("#a83a2c",{n:2,bump:5});const hl=add(g,lump(new T.SphereGeometry(.5,40,24,0,TAU,Math.PI/2,Math.PI/2),.015,3),w);hl.material.side=T.DoubleSide;hl.scale.set(2.5,.75,.85);hl.position.y=.26;
   box(g,0,.46,0,1.95,.46,.84,w,.05);box(g,0,.71,0,2.08,.07,.95,d,.03);for(const e of[-1,1])for(let i=0;i<7;i++)box(g,-.78+i*.26,.48,e*.425,.13,.17,.03,d,.012);for(const e of[-.09,.09])box(g,.985,.48,e*2.2,.03,.17,.13,d,.012);
   box(g,-.45,.9,0,.72,.34,.6,w,.04);for(const e of[-1,1]){const m=box(g,-.45,1.15,e*.17,.92,.07,.46,d,.03);m.rotation.x=e*.5}
   cap(g,[.25,.7,0],[.25,2.25,0],.04,d);const sg=new T.PlaneGeometry(1.15,1.12,20,20),v=sg.attributes.position;for(let i=0;i<v.count;i++)v.setZ(i,.16*Math.cos(v.getX(i)/1.15*Math.PI)*Math.cos(v.getY(i)/1.12*2.4));sg.computeVertexNormals();const sl=add(g,sg,c);sl.material.side=T.DoubleSide;sl.rotation.y=Math.PI/2;sl.position.set(.29,1.58,0);for(const e of[-.38,-.19,0,.19,.38])cap(g,[.47-.42*Math.abs(e)**1.6,1.1,e],[.47-.42*Math.abs(e)**1.6,2.08,e],.011,d);for(const y of[1.02,2.15])cap(g,[.29,y,-.62],[.29,y,.62],.03,d);
   for(const[a,e]of[[-.98,-.36],[-.98,.36],[-.72,.44],[.85,.42],[.85,-.42]]){cap(g,[a,.7,e],[a,1.95,e],.02,d);box(g,a-.13,1.6,e,.24,.64,.02,r0,.008)}
   for(const e of[-1,1])for(let i=0;i<8;i++)cap(g,[-.8+i*.23,.34,e*.42],[-.9+i*.23,-.06,e*.85],.016,w);return[g,x,z]};
  const FL=[[-1.15,2.6,1.0,-.95],[1.35,1.1,.95,-.8],[-.35,-1.6,.95,-.9],[2.6,-3.2,.95,-.75],[-2.75,-2.6,.95,-1.0],[.95,-6.2,.95,-.85],[-1.7,-7.4,.95,-.95],[3.6,-8.6,.95,-.8],[-4.4,-8.2,.95,-1.0],[-.2,-11.5,.95,-.9],[2.3,-12.5,.95,-.85]].map(a=>war(...a));
  const r=rig(S,{size:9,pts:2}),E=9.4,KM=[[[.1,1.15,12.4],[0,.75,-1],30],[[0,1.7,10.4],[0,.55,-3],27],[[.05,2.5,11.6],[.12,1.15,-5],29.5]];
  const way=new T.CatmullRomCurve3([Vx(-3.0,.7,-1.6),Vx(-1.4,.75,-1.8),Vx(-.2,.95,-2.4),Vx(-.9,1.9,-4.6),Vx(-.5,3.4,-6.6),Vx(HM[0],ty+1.1,HM[2]+.2)]);
  await film(q,...(q==="k1"?[0,E]:[E,E+3]),async(t,n)=>{FADE=ss(7.6,9.3,t);const G=new T.Group();S.add(G);const past=t<3.75;F.visible=past;L.visible=!past;const[cam,look,f1]=trip(KM,[[3.7,3.8],[5.3,7.8]],t);if(past){const e=ss(0,3.7,t);cam.position.z-=.9*e;cam.updateMatrixWorld()}
   for(const z of[13,-12.9]){const w=sea(G,-.75,z,"#2e4868","#6686ac",t);w.scale.x=1.4}
   FL.forEach(([g,x,z],i)=>{g.position.set(x-.12*t,-.72+.05*Math.sin(TAU*t/3+i*1.9),z+.34*t);g.rotation.z=.03*Math.sin(TAU*t/3+i*1.3)});
   const on=WN.map((w,i)=>ss(4.7+i*.2,5.2+i*.2,t));WN.forEach((w,i)=>w.m.forEach(([m,c])=>m.color.set("#26344f").lerp(new T.Color(c),on[i])));
   const lk=ease(4.6,7.9,t),o=way.getPoint(lk);if(!past){light(G,o,.95*ss(4.3,4.8,t),t);trail(G,way,lk,t,54,1.3)}
   draw(S,r,{...LT,...(past?{keyI:1.75,skyI:1.05}:{}),cam,look,at:[0,1,past?0:-4],ap:.045,pts:past?[{p:[0,-50,0],c:"#000",i:0},{p:[0,-50,0],c:"#000",i:0}]:[{p:[-.4,.7,-1.6],c:"#ffb060",i:5*on[4]},{p:[o.x,o.y+.1,o.z+.7],c:"#ffb468",i:2.6}]});
   // 안개: 걷히며 배가 드러나고, 다시 덮였다가 왜관이 드러난다
   const a0=1-ss(.15,1.7,t),a1=ss(2.75,3.6,t)*(1-ss(3.95,5.2,t)),a=Math.max(a0,a1),dr=past?1.6*ss(0,3.6,t):2.4*ss(3.9,5.4,t);
   await out(n,{},g=>moonsky(g,moon(cam,f1),t),g=>{
    if(past)fog([[-2.6+dr,-.35,-9,330,.34],[2.4+dr,-.3,-10,330,.3]],cam,t)(g);
    fog([[-1.9-dr,.1,2,330,.97*a],[1.8+dr,.2,2,330,.97*a],[0,1.2,1,360,.97*a],[-1.6-dr,2.3,0,320,.95*a],[1.7+dr,2.4,0,320,.95*a],[0,3.4,0,340,.9*a],[0,-.7,3,360,.95*a]],cam,t)(g);puffs([[-2-dr,1.0,2,170,.9*a],[2+dr,1.2,2,170,.9*a],[-.6-dr,2.2,1,170,.85*a],[.9+dr,.2,3,160,.9*a],[-1.2-dr,-.3,3,150,.85*a],[.3+dr,3.0,1,170,.8*a]],cam,t)(g);
    const full=Math.max(1-ss(0,.7,t),ss(3.3,3.7,t)*(1-ss(3.8,4.4,t)));if(full>.01){g.globalAlpha=full;g.fillStyle="#93aace";g.fillRect(0,0,W,H0);g.globalAlpha=1}
    if(!past){WN.forEach((w,i)=>swell(proj(w.p,cam),44*on[i])(g));swell(proj(o.toArray(),cam),62*ss(4.3,4.8,t))(g)}});clear(G)})}
 // 4장 컷 2, 3. 켜지는 봉수대, 이어지는 봉화
 if(q==="j2"||q==="j3"){village();S.children.filter(e=>e.isGroup&&Math.abs(e.position.x)>2.9&&e.position.z<1).forEach(e=>e.removeFromParent());const JB=openBeacon(S,.95,1.2,3),M=[[-3.5,-8.5,1.75,1.5],[-1.35,-12,2.15,1.9],[3.4,-10.5,2.0,1.6],[5.0,-16,2.75,2.3]],FL=[0,1,2,3];for(const[x,z,h,w]of M){const b=add(S,lump(new T.SphereGeometry(1,70,50),.02,3),clay("#6b8772",{n:4,bump:6}));b.scale.set(w,h,w*.8);b.position.set(x,0,z);openBeacon(S,.32,.36,2).at(x,h-.1,z);for(const[a,e,u]of[[-.62,.62,.62],[.55,.7,.55],[-.12,.85,.5],[.8,.3,.6]])pine(S,x+a*w,h*Math.sqrt(Math.max(.05,1-a*a-e*e*.35))-.08,z+e*w*.55,u,Math.round(a*9+20)%4,"#c9d6dd")}
  const r=rig(S,{size:7,pts:2}),E=10;
  // 신호를 받는 수군의 배. 멀리 작게만 보인다
  const ships=[ship(3.35,-6.3,.95,-.25),ship(-3.35,-6.7,.9,.3)],wave=curls([[-3.5,-.62,-3.4,.32],[3.7,-.62,-3.3,.32],[1.9,-.62,-6,.3]]);
  await film(q,...(q==="j2"?[2.4,E]:[E,E+3]),async(t,n)=>{FADE=ss(7.9,9.9,t);const G=new T.Group();S.add(G);const[cam,look,f1]=mv([[.3,4.75,10.1],[-.2,3.5,0],18],[[0,4.0,12.4],[0,1.95,0],28.5],ease(5.4,8.7,t));sea(G,-.75,-2.2,"#2e4868","#6686ac",t);wave(t);ships.forEach(([g,x,z,s],i)=>{g.position.y=-.7+.04*Math.sin(TAU*t/3+i*2);g.rotation.z=.04*Math.sin(TAU*t/3+i)});const br=Math.sin(t*TAU/3),u=turtle(G,.05,.02,-.1,4.5,"bare","#ffffff",br),JS=.33,sm=u.at(855,292),a=sm[0],y0=sm[1]-.075+br*.012*sm[1],b=y0+1.2*JS,c=.22,k=.32*ease(3.65,4.6,t)+.68*ease(4.5,6.0,t)+.07*ss(5.4,5.9,t)*(1-ease(5.9,6.7,t)),pre=ss(3.4,4.1,t),fl=1+.05*Math.sin(TAU*t*2/3)+.025*Math.sin(TAU*t*5/3+1);JB.at(a,y0,c,JS);
   // 불은 봉수대 그림 뒤에서 올라와 돌 테두리에 밑동이 가려진다
   fireUp(G,a,b-.2,c,.43,.72,k,t);
   const on=i=>ss(6.4+i*.45,7.3+i*.45,t);{const o0=Vx(mix(a-1.35,a,ease(2.0,3.4,t)),mix(b+.95,b+.4,ease(2.0,3.2,t))-.58*ease(3.1,3.85,t),c);light(G,o0,.95*(1-.3*ss(3.3,3.8,t))*(1-ss(3.85,4.0,t)),t);var o1=o0;const Q=[[a,b+.35,c-.1],...M.map(([x,z,h])=>[x,h+.55,z])],LK=[[0,1],[1,2],[0,3],[3,4]];LK.forEach(([i,j],e)=>{const A=Vx(...Q[i]),B=Vx(...Q[j]),C=A.clone().lerp(B,.5);C.y+=.75;const cv=new T.QuadraticBezierCurve3(A,C,B),k=ss(5.75+[0,.45,.9,1.35][e],6.55+[0,.45,.9,1.35][e],t);trail(G,cv,k*1.02,t,18,1.9)})}const sh=ss(7.95,8.6,t);ships.forEach(([g,x,z,s])=>light(G,Vx(x-.35*s,g.position.y+.62*s,z+.25),.62*sh,t));for(const[i,[x,z,h]]of M.entries())fireUp(G,x,h+.08,z,.44,.7,on(i),t,i*1.7);
   draw(S,r,{...LT,cam,look,at:[0,1.2,0],ap:.05,pts:[{p:[a,b+.4,c+1.0],c:"#ffa458",i:(1.0*pre+2.4*k)*fl},{p:[.2,.8,3.3],c:"#ffb060",i:4*fl}]});
   const ls=[[a,b,c],...M.map(([x,z,h])=>[x,h+.5,z])].map(p=>proj(p,cam));await out(n,{},g=>moonsky(g,moon(cam,f1),t),g=>{const zz=28.5/f1;if(t<4)swell(proj(o1.toArray(),cam),62*zz*(1-ss(3.6,4.0,t)))(g);if(pre>.02)swell(proj([a,b-.08,c],cam),30*zz*pre*(1-.5*k))(g);for(const[g0,x,z,s]of ships)if(sh>.02)swell(proj([x-.35*s,g0.position.y+.62*s,z+.25],cam),44*sh)(g);for(const[i,p]of ls.entries())swell(p,(i?54*on(i-1):95*28.5/f1*k)*fl+1,"rgba(255,150,70,",i?.7:.42)(g)});clear(G)})}
}
await fetch("/done",{method:"POST"});
