// 1버전의 꼬마 번개. 이수 원본 그림의 표면을 앞뒤가 있는 둥근 입체에 그대로 입힌다. 자리와 크기, 쓰는 법은 이수의 BOLT와 같다
const BOLT=await(async()=>{
 const im=async f=>{const i=new Image();i.src="/"+encodeURI(f);await i.decode();return i},b=await im("일광산번개_몸.png"),h=await im("일광산번개_높이.png"),PW=b.width,PH=b.height;
 const cv=(w,h2,f)=>{const c=document.createElement("canvas");c.width=w;c.height=h2;const g=c.getContext("2d",{willReadFrequently:true});f(g);return c},tex=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
 const hw=h.width,hh=h.height,data=i=>cv(hw,hh,g=>g.drawImage(i,0,0)).getContext("2d").getImageData(0,0,hw,hh).data,Z=data(h);
 const zAt=(x,y,Z)=>{const a=Math.min(hw-1.001,Math.max(0,x/PW*hw-.5)),c=Math.min(hh-1.001,Math.max(0,y/PH*hh-.5)),i=a|0,j=c|0,p=a-i,s=c-j,v=(u,w)=>Z[(w*hw+u)*4]/255;return(v(i,j)*(1-p)+v(i+1,j)*p)*(1-s)+(v(i,j+1)*(1-p)+v(i+1,j+1)*p)*s};
 const front=tex(cv(PW,PH,g=>{g.filter="saturate(1.3)";g.drawImage(b,0,0)})),back=tex(cv(PW,PH,g=>{g.drawImage(b,0,0);g.globalCompositeOperation="source-atop";g.fillStyle="#8fcf9d";g.fillRect(0,0,PW,PH)}));
 const mat=(t,side)=>new T.MeshStandardMaterial({map:t,alphaTest:.3,roughness:1,color:"#f3ece2",emissive:"#ffffff",emissiveMap:t,emissiveIntensity:.1,side});
 const MF=mat(front,T.FrontSide),MB=mat(back,T.FrontSide),NX=330,NY=360,TH=.23,base=[];
 for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){const x=i/NX*PW,y=j/NY*PH;base.push([(x-560)/1000,(1250-y)/1000,zAt(x,y,Z)*TH])}
 const bell=(x,y,cx,cy,a,b)=>Math.exp(-(((x-cx)/a)**2+((y-cy)/b)**2)),flip=g=>{const I=g.index;for(let k=0;k<I.count;k+=3){const t=I.getX(k);I.setX(k,I.getX(k+1));I.setX(k+1,t)}};
 // 옆면이 검게 죽지 않게 빛 받는 방향을 조금 앞으로 돌린다
 const lean=(g,s,k0)=>{g.computeVertexNormals();const N=g.attributes.normal,q=Vx();for(let k=0;k<N.count;k++){q.set(N.getX(k),N.getY(k),N.getZ(k)+s*k0).normalize();N.setXYZ(k,q.x,q.y,q.z)}return g};
 // 고개를 앞으로 숙인다. 발끝은 그대로 둔다
 const bow=(x,y,z,sh)=>{const up=ss(.45,1.2,y),a=.06*sh*up,b=.2*sh*up,Y0=y-.065*sh*ss(.1,.62,y),X0=x*(1+.03*sh*bell(0,y,0,.45,1,.2)),yy=Y0-.5,Y1=.5+yy*Math.cos(b)-z*Math.sin(b),Z1=z*Math.cos(b)+Math.max(0,yy)*Math.sin(b);return[X0*Math.cos(a)-Y1*Math.sin(a),Y1*Math.cos(a)+X0*Math.sin(a),Z1]};
 const make=(s,sh,tl)=>{const g=new T.PlaneGeometry(1,1,NX,NY),v=g.attributes.position;
  for(let k=0;k<v.count;k++){let[x,y,z]=base[k];if(sh||tl){const px=x*1000+560,py=1250-y*1000;y+=sh*.016*(bell(px,py,488,326,26,22)+bell(px,py,640,336,26,22)); // 눈썹 안쪽이 조금 올라간다
    const w=ss(610,740,px)*ss(890,935,py),a=.5*tl*w,cx=.05,cy=.24,X=x-cx,Y=y-cy;x=cx+X*Math.cos(a)-Y*Math.sin(a);y=cy+X*Math.sin(a)+Y*Math.cos(a);const la=bell(px,py,322,680,85,120),ra=bell(px,py,770,680,85,120);x+=.034*sh*(la-ra);y+=.02*sh*(la+ra)} // 두 팔은 몸 쪽으로 조금 모으고, 꼬리를 몸 쪽으로 당긴다
   v.setXYZ(k,...bow(x,y,s*z,sh))}if(s<0)flip(g);return lean(g,s,.8)};
 return(o={})=>{const sh=o.sh??0,tl=o.tl??sh,g=new T.Group();for(const[s,m]of[[1,MF],[-1,MB]]){const e=new T.Mesh(make(s,sh,tl),m);e.castShadow=true;e.receiveShadow=false;g.add(e)}return{g,tip:Vx((805-560)/1000,(1250-950)/1000,0)}}})();
// 발밑의 닿는 그림자. 땅의 기울기를 따라 눕는다
const footShade=(()=>{let m;return(g,fx,bz,sc,MTN)=>{m??=(()=>{const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d"),l=x.createRadialGradient(64,64,4,64,64,63);l.addColorStop(0,"rgba(20,48,16,.8)");l.addColorStop(.5,"rgba(20,48,16,.45)");l.addColorStop(1,"rgba(20,48,16,0)");x.fillStyle=l;x.fillRect(0,0,128,128);return new T.MeshBasicMaterial({toneMapped:false,map:new T.CanvasTexture(c),transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})})();
 const G=new T.PlaneGeometry(.62*sc,.42*sc,18,14),v=G.attributes.position;for(let i=0;i<v.count;i++){const x=fx+.05*sc+v.getX(i),z=bz+.03-v.getY(i);v.setXYZ(i,(x-g.position.x)/sc,(MTN(x,z)+.006-g.position.y)/sc,(z-bz)/sc)}const e=new T.Mesh(G,m);e.renderOrder=2;e.castShadow=e.receiveShadow=false;g.add(e)}})();
if(q==="z1"){const o={at:[0,.6,0],key:[-4,7,7],keyC:"#fff6e8",keyI:2.7,skyC:"#ffffff",skyI:1.8,amb:.85,ambC:"#fff4ea",pts:[{p:[0,-50,0],c:"#000",i:0}],bloom:0},bg=g=>{g.fillStyle="#fffdf8";g.fillRect(0,0,W,H0)};let i=0;
 for(const[ry,sh]of[[0,0],[-.35,0],[.35,0],[.8,0],[2.6,0],[0,1.25]]){const S=new T.Scene(),r=rig(S,{size:3}),cam=camera([0,.62,6.2],[0,.62,0],13),{g}=BOLT({sh});g.rotation.y=ry;S.add(g);S.updateMatrixWorld(true);draw(S,r,{...o,cam,look:[0,.62,0]});await out(`z1-${i++}.jpg`,o,bg);clear(g)}}
