// 일광산 꼬마 번개 3D 점토. leesu/산신/일광산-꼬마번개_261228_V0.1.png 를 보고 같은 생김새로 빚었다(그림은 재기만 하고 오리거나 고치지 않음).
// 쓰는 법: donghee/앱/이야기그림_만들기/scene.js 의 마지막 줄 await fetch("/done"...) 앞에 일광산-인물후보, 이 파일, 일광산-장면 순서로 붙인다. BOLT({sh:0~1}) 가 {g, tip} 을 돌려준다. 설명: leesu/일광산이야기/일광산-꼬마번개컷_261229_V0.1.png
// ================= 일광산 꼬마 번개 (3D 점토) =================
// leesu/산신/일광산-꼬마번개_261228_V0.1.png 를 보고 같은 생김새로 빚는다. 그림을 오리거나 고치지 않고, 윤곽과 색과 얼굴 자리를 눈금으로 재어 옮긴다
// 그림 좌표(1199x1312 픽셀)를 1000픽셀 = 1로 옮긴다. 발끝(아래 꼭짓점)이 y=0, 그림의 x=560이 x=0, 얼굴은 +z
const BOLT=(()=>{
 const PX=(x,y)=>[(x-560)/1000,(1250-y)/1000];
 const OUT=[[155,480],[170,420],[205,360],[260,300],[330,250],[400,215],[470,190],[530,170],[590,152],[650,134],[705,114],[750,82],[790,56],[830,46],[865,56],[885,86],[888,130],[878,180],[855,225],[815,265],[782,300],[768,330],[790,346],[840,352],[895,376],[940,410],[962,450],[964,490],[944,522],[900,550],[856,576],[826,606],[812,650],[804,710],[794,770],[770,830],[730,880],[680,925],[625,960],[575,988],[562,1002],[600,1008],[650,1000],[700,982],[760,960],[820,946],[870,951],[900,975],[912,1020],[905,1065],[885,1090],[855,1096],[834,1080],[836,1056],[852,1046],[862,1028],[852,1008],[828,998],[790,1002],[748,1018],[700,1048],[650,1086],[592,1128],[532,1168],[462,1212],[398,1244],[352,1258],[318,1252],[302,1236],[305,1190],[325,1130],[355,1060],[385,990],[402,935],[406,908],[370,912],[300,908],[252,890],[236,850],[250,806],[284,772],[291,720],[292,660],[290,612],[270,582],[230,556],[190,530],[160,505]].map(p=>PX(...p));
 const sdPoly=(x,y,V)=>{let d=1e9,s=1;for(let i=0,j=V.length-1;i<V.length;j=i,i++){const[ax,ay]=V[i],ex=V[j][0]-ax,ey=V[j][1]-ay,wx=x-ax,wy=y-ay,t=Math.max(0,Math.min(1,(wx*ex+wy*ey)/(ex*ex+ey*ey))),qx=wx-ex*t,qy=wy-ey*t;d=Math.min(d,qx*qx+qy*qy);const c1=y>=ay,c2=y<V[j][1],c3=ex*wy>ey*wx;if((c1&&c2&&c3)||(!c1&&!c2&&!c3))s=-s}return s*Math.sqrt(d)};
 const X0=-.5,Y0=-.08,DX=.0025,NX=401,NY=553,G=new Float32Array(NX*NY);for(let j=0;j<NY;j++)for(let i=0;i<NX;i++)G[i+j*NX]=sdPoly(X0+i*DX,Y0+j*DX,OUT);
 const GB=(()=>{let A=Float32Array.from(G,v=>Math.min(v,.05));const B=new Float32Array(A.length),R=8;for(let it=0;it<3;it++){for(let j=0;j<NY;j++){let s=0;for(let i=-R;i<=R;i++)s+=A[Math.max(0,Math.min(NX-1,i))+j*NX];for(let i=0;i<NX;i++){B[i+j*NX]=s/(2*R+1);s+=A[Math.min(NX-1,i+R+1)+j*NX]-A[Math.max(0,i-R)+j*NX]}}for(let i=0;i<NX;i++){let s=0;for(let j=-R;j<=R;j++)s+=B[i+Math.max(0,Math.min(NY-1,j))*NX];for(let j=0;j<NY;j++){A[i+j*NX]=s/(2*R+1);s+=B[i+Math.min(NY-1,j+R+1)*NX]-B[i+Math.max(0,j-R)*NX]}}}return A})();
 const samp=(A,x,y)=>{const u=(x-X0)/DX,v=(y-Y0)/DX;if(u<0||v<0||u>=NX-1||v>=NY-1)return .12;const i=u|0,j=v|0,a=u-i,b=v-j,k=i+j*NX;return(A[k]*(1-a)+A[k+1]*a)*(1-b)+(A[k+NX]*(1-a)+A[k+NX+1]*a)*b},S2=(x,y)=>samp(G,x,y),SB=(x,y)=>samp(GB,x,y);
 // 가운데가 도톰하고 가장자리가 둥근 점토 판
 const TK=d=>.048+.068*ss(-.01,.12,-d),smax=(a,b,k)=>-smin(-a,-b,k),F=(x,y,z)=>{const d=S2(x,y);return smax(d,Math.abs(z)-TK(Math.min(d,SB(x,y))),.022)};
 const zf=(px,py)=>{const[x,y]=PX(px,py);return TK(Math.min(S2(x,y),SB(x,y)))};
 const cY=new T.Color("#fdd462"),cR=new T.Color("#8fc07c"),cM=[new T.Color("#93b452"),new T.Color("#5f9446"),new T.Color("#7aa64a")],cBl=new T.Color("#f7a47c"),C=new T.Color(),Cm=new T.Color();
 const moss=(px,py)=>{const my=175+.1*(px-430),a=px<=775?1-ss(my-10,my+45,py):0,b=px>735&&py<320?ss(720,765,px)*(1-ss(290,330,py)):0,c=px>770&&py>320?ss(770,815,px)*(1-ss(470,530,py)):0;return Math.max(a,b,c)};
 const col=(x,y,z)=>{const px=x*1000+560,py=1250-y*1000,d=S2(x,y);C.copy(cY);
  C.lerp(cR,ss(610,720,px)*ss(905,965,py));
  const m=moss(px,py),n=.5+.5*Math.sin(px*.045)*Math.sin(py*.052);Cm.copy(cM[0]).lerp(cM[1],ss(.3,.8,n)*.7);C.lerp(Cm,m);
  C.lerp(cR,ss(-.046,-.034,d)*(1-.45*m));
  if(z>0){const b=Math.exp(-(((px-385)/40)**2+((py-432)/30)**2))+Math.exp(-(((px-712)/40)**2+((py-457)/30)**2));C.lerp(cBl,.55*b)}
  return C};
 let geo;const body=()=>geo??=(()=>{const b=sculpt(F,[-.47,-.06,-.2],[.47,1.26,.2],190,col);b.userData.keep=true;return b})();
 const ink=()=>clay("#3b2e24",{bump:.5,rough:.55});
 // 몸 위의 높이: 그림의 x에서 위 가장자리 y(픽셀)
 const topY=(px,y0=0,y1=600)=>{for(let py=y0;py<y1;py+=2){const[x,y]=PX(px,py);if(S2(x,y)<0)return py}return y1};
 return(o={})=>{const{sh=0,look=0}=o,g=new T.Group(),B=new T.Group();g.add(B);B.scale.set(1+.05*sh,1-.1*sh,1+.05*sh);
  add(B,body(),clay("#ffffff",{vc:true,n:3,bump:3.5,rough:.72}));
  const P=(px,py,o2=.002)=>{const[x,y]=PX(px,py);return Vx(x,y,zf(px,py)+o2)};
  // 얼굴: 안쪽이 올라간 미안한 눈썹, 까만 눈, 작은 웃음, 빗금 볼터치
  const ey=6*sh+8*look;for(const[px,py]of[[461,400+ey],[653,411+ey]]){const p=P(px,py,-.004),e=mk(new T.SphereGeometry(.021,32,20),clay("#352a22",{bump:.4,rough:.45}));e.scale.set(1,1.05,.5);e.position.copy(p);e.castShadow=false;B.add(e);const w=mk(new T.SphereGeometry(.0052,12,8),glow("#fff3e0"));w.position.set(p.x+.006,p.y+.008,p.z+.009);w.castShadow=false;B.add(w)}
  const bw=t=>.0105*brush(1-t*.85),br=sh*6;taper(B,[P(418,352+br),P(442,345),P(470,332),P(495,320-br)],bw,ink());taper(B,[P(630,333-br),P(655,342),P(680,356),P(700,372+br)],bw,ink());
  taper(B,[P(518,436),P(536,450),P(556,455-2*sh),P(578,450),P(597,437)],t=>.0072*brush(t),ink());
  for(let i=0;i<3;i++){taper(B,[P(356+18*i,445),P(370+18*i,423)],t=>.0052*brush(t),clay("#ee7d50",{bump:.3}));taper(B,[P(683+18*i,469),P(697+18*i,447)],t=>.0052*brush(t),clay("#ee7d50",{bump:.3}))}
  // 몸 옆에 붙은 짧은 두 손
  const HM=clay("#fddc78",{n:3,bump:3});for(const[px,py,tx,ty,s]of[[316,690,345,744,1],[774,700,737,746,-1]]){const[x,y]=PX(px,py),z=zf(px,py)*.75,h=mk(lump(new T.SphereGeometry(1,40,28),.03,3),HM);h.scale.set(.042,.078,.06);h.position.set(x,y,z);h.rotation.z=.12*s;B.add(h);const[a,b]=PX(tx,ty),th=mk(new T.SphereGeometry(.019,24,16),HM);th.position.set(a,b,z+.03);B.add(th)}
  // 머리 위: 이끼 언덕, 바위, 소나무, 황토 길
  seed=707;const MC=["#7fa64a","#5a9343","#3f7f62","#94b55a"];
  const bump=(px,py,r,c,zr=[-.06,.08])=>{const[x,y]=PX(px,py),m=mk(lump(new T.SphereGeometry(r,20,14),.08,9),clay(c,{n:3,bump:7,rough:.85}));m.scale.y=.75;m.position.set(x,y,zr[0]+rnd()*(zr[1]-zr[0]));B.add(m)};
  for(let px=468;px<=884;px+=15){const py=topY(px)+12;bump(px,py,.024+rnd()*.022,MC[(px/15|0)%4]);if(px>560)bump(px+7,py+26+rnd()*30,.02+rnd()*.018,MC[(px/15+1|0)%4],[.04,.1])}
  for(let px=790;px<=954;px+=14){const py=topY(px,320,520)+12;bump(px,py,.02+rnd()*.018,MC[(px/14|0)%4]);bump(px+5,py+30+rnd()*35,.018+rnd()*.014,MC[(px/14+2|0)%4],[.04,.1])}
  for(const[px,py,r,h,c,z]of[[548,178,.036,.8,"#d9c6a6",.06],[776,118,.03,1,"#d3c09f",.05],[828,86,.046,1.3,"#ddd0b6",.03],[876,452,.034,.85,"#d9c6a6",.06]]){const[x,y]=PX(px,py),m=mk(lump(new T.SphereGeometry(r,24,16),.07,7),clay(c,{n:3,bump:6}));m.scale.set(1.15,h,1);m.position.set(x,y,z);B.add(m)}
  for(const[px,s,k]of[[683,.1,1],[868,.066,2]]){const py=topY(px,px>800?320:0,px>800?520:600),[x,y]=PX(px,py+4);pine(B,x,y,0,s,k);B.children.at(-1).scale.set(s*1.5,s*.82,s*1.5)}
  const TR=clay("#d8ad5c",{n:3,bump:3});taper(B,[P(640,226,-.02),P(668,198,-.03),P(698,172,-.04),P(720,146,-.05),P(712,122,-.06)],t=>.009,TR);taper(B,[P(776,378,-.02),P(815,385,-.03),P(850,400,-.03),P(882,422,-.03),P(906,444,-.03)],t=>.008,TR);
  // 꺾인 꼬리의 윗면 (물방울이 맺히는 자리)
  const tip=Vx(...PX(805,950),0);return{g,tip}}})();
if(q==="bolt"){const P0=new URLSearchParams(location.search),sh=+(P0.get("sh")||0);
 const o={at:[0,.6,0],key:[-4,7,7],keyC:"#fff6e8",keyI:2.7,skyC:"#ffffff",skyI:1.8,amb:.85,ambC:"#fff4ea",pts:[{p:[0,-50,0],c:"#000",i:0}],bloom:0};const bg=g=>{g.fillStyle="#fffdf8";g.fillRect(0,0,W,H0)};
 for(const[n,ry,cp,l,f]of[["front",0,[0,.62,6.2],[0,.62,0],13],["q",.7,[0,.62,6.2],[0,.62,0],13],["side",1.45,[0,.62,6.2],[0,.62,0],13],["back",3.0,[0,.62,6.2],[0,.62,0],13]]){const S=new T.Scene(),r=rig(S,{size:3}),cam=camera(cp,l,f),{g}=BOLT({sh});g.rotation.y=ry;S.add(g);S.updateMatrixWorld(true);draw(S,r,{...o,cam,look:l});await out(`bolt-${n}${sh?"-sh":""}.jpg`,o,bg);clear(g)}}
