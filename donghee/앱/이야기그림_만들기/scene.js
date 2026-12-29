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
function draw(scene,r,o){acc.fill(0);const c=o.cam,base=c.position.clone(),right=new T.Vector3(1,0,0).applyQuaternion(c.quaternion),up=new T.Vector3(0,1,0).applyQuaternion(c.quaternion),at=new T.Vector3(...o.at);
 r.key.color.set(o.keyC);r.key.intensity=o.keyI;r.sky.color.set(o.skyC);r.sky.intensity=o.skyI;r.amb.color.set(o.ambC);r.amb.intensity=o.amb;r.p.forEach((l,i)=>{l.color.set(o.pts[i].c);l.intensity=o.pts[i].i});
 for(const j of jit){r.key.position.set(...o.key.map((v,e)=>v+j.k[e]*2.4)).add(at);r.key.target.position.copy(at);r.sky.position.copy(j.s).multiplyScalar(14).add(at);r.sky.target.position.copy(at);
  r.p.forEach((l,i)=>l.position.set(...o.pts[i].p.map((v,e)=>v+j.p[e]*(o.pts[i].r??.3))));
  // 초점 밖은 흐리게
  const ap=o.ap??0;c.position.copy(base).addScaledVector(right,j.a[0]*ap).addScaledVector(up,j.a[1]*ap);c.lookAt(...o.look);c.setViewOffset(W,H0,j.v[0],j.v[1],W,H0);R.render(scene,c);gl.readPixels(0,0,W,H0,gl.RGBA,gl.UNSIGNED_BYTE,buf);for(let q=0;q<acc.length;q++)acc[q]+=buf[q]}
 c.position.copy(base);c.lookAt(...o.look);c.clearViewOffset();
 const d=gA.createImageData(W,H0);for(let y=0;y<H0;y++)for(let x=0;x<W;x++){const a=((H0-1-y)*W+x)*4,b=(y*W+x)*4,al=acc[a+3]/N;if(al)for(let e=0;e<3;e++)d.data[b+e]=Math.min(255,acc[a+e]/N*255/al);d.data[b+3]=al}gA.putImageData(d,0,0)}
async function out(name,o,sky,over){
 gB.globalCompositeOperation="source-over";gB.globalAlpha=1;gB.filter="none";sky?.(gB);gB.filter=`saturate(${o.sat??1}) contrast(1.02)`;gB.drawImage(cA,0,0);gB.filter="none";over?.(gB);
 // 밝은 곳이 번지는 빛
 const c=new OffscreenCanvas(W,H0),g=c.getContext("2d");g.drawImage(cB,0,0);g.globalCompositeOperation="screen";g.globalAlpha=o.bloom??.16;g.filter="brightness(.62) contrast(2.6) blur(16px)";g.drawImage(cB,0,0);
 g.filter="none";g.globalAlpha=1;g.globalCompositeOperation="multiply";const v=g.createRadialGradient(W/2,H0*.5,H0*.38,W/2,H0*.5,H0*.78);v.addColorStop(0,"#fff");v.addColorStop(1,"#d9dbe2");g.fillStyle=v;g.fillRect(0,0,W,H0);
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
await fetch("/done",{method:"POST"});
