// 일광산 인물(금옥 GA, 총각 CB)과 후보. donghee/앱/이야기그림_만들기/scene.js 의 마지막 줄 await fetch("/done"...) 바로 앞에 붙여 쓴다.
// 설명: leesu/일광산이야기/일광산-캐릭터시트_261229_V0.1.md
// ================= 일광산 인물 후보: 금옥(옥황상제의 딸), 총각 =================
// 기준은 산들과 동자승. 키는 머리의 약 3배, 크림 깃과 끝단, 민트 띠, 손으로 문지른 점토 결.
// 숲머리, 주근깨, 주황 저고리, 파도 무늬, 러닝화는 산들만 쓴다.
const IL={
 GA:{who:"금옥",F:"kid",hs:1.06,blush:.78,eye:"smile",smile:1,brow:"#4a3b3b",br:.85,lash:1,hair:"buns",HC:"#3a2f33",JK:"#f6e4a6",SK:"#8fc7b2",CF:"#8fc7b2",GR:"#e8a0a6",prop:["star","scarf"],pose:"clasp"},
 GB:{who:"금옥",F:"kid",hs:1.06,blush:.7,eye:"open",smile:.7,brow:"#4a3b3b",br:.8,lash:1,hair:"braid",ribbon:"#cf5a52",HC:"#3a2f33",JK:"#d3e5f0",SK:"#46557f",CF:"#46557f",GR:"#cf5a52",prop:["norigae"],pose:"clasp"},
 GC:{who:"금옥",F:"kid",hs:1.06,blush:.72,eye:"half",smile:.62,brow:"#4a3b3b",br:.8,lash:1,hair:"cloud",HC:"#3a2f33",JK:"#e6dbf3",SK:"#f2d4c6",CF:"#b8a2dc",GR:"#a2d0a8",prop:["crown"],pose:"clasp"},
 CA:{who:"총각",F:"kid",hs:1.04,blush:.75,eye:"smile",smile:1,brow:"#33393b",br:1.05,hair:"braid",ribbon:"#2f3440",HC:"#2b2c30",JK:"#f1e9d6",NV:"#c4974a",CF:"#fbe8cf",prop:["chorong"],pose:"pole"},
 CB:{who:"총각",F:"adult",hs:1.0,blush:.55,eye:"open",smile:.6,brow:"#33393b",br:1.15,hair:"braid",band:"#f4efe4",ribbon:"#2f3440",HC:"#2b2c30",JK:"#86966a",NV:"#efe3cc",CF:"#fbe8cf",prop:["lamp"],pose:"lamp"},
 CC:{who:"총각",F:"adult",hs:1.0,blush:.65,eye:"half",smile:.75,brow:"#33393b",br:1.1,hair:"braid",ribbon:"#2f3440",HC:"#2b2c30",JK:"#56708f",NV:"#a29d92",CF:"#fbe8cf",prop:["flower"],pose:"flower"},
};
for(const[k,P]of Object.entries(IL)){LOOKS[k]={hs:P.hs,lobe:0,blush:P.blush,eye:P.eye,smile:P.smile,brow:P.brow,br:P.br};faces[k]=P.F==="adult"?headF({lobe:0}):kidF({lobe:0})}
// 얼굴 살: 동자승의 머리 모양에서 깎은 머리 빛만 뺐다
const ilHeads={};const ilHeadGeo=k=>ilHeads[k]??=(()=>{const F=faces[k],P=IL[k];return sculpt(F,[-.88,-1,-.8],[.88,.85,.85],122,(x,y,z)=>{const s=Math.abs(x),c=cS.clone(),b=Math.exp(-(((s-.36)/.15)**2+((y+.18)/.105)**2))*(z>.1?1:0);c.lerp(cBl,P.blush*b);c.lerp(cBl,.22*Math.exp(-((x/.075)**2+((y+.075)/.06)**2))*(z>.6?1:0));c.lerp(cBl,.22*ss(.66,.76,s)*(1-ss(.1,.25,y)));return c})})();
// 머리카락: 머리를 조금 부풀린 껍질을 이마선 위만 남긴다. 가운데 가르마, 뒤로 빗어 넘긴 결
const ilHairF=(k)=>{const F=faces[k],P=IL[k];return(x,y,z)=>{const b=Math.atan2(x,z),back=(1-Math.cos(b))/2;
 const hl=mix(.5,-.44,back**1.1)+.1*Math.exp(-(((back-.5)/.18)**2))-.05*Math.exp(-((x/.12)**2))*ss(-.1,.3,z)+.03*Math.exp(-(((Math.abs(x)-.3)/.15)**2))*ss(0,.3,z);
 let d=smax(F(x,y,z)-.045,hl-y,.05);
 d=smin(d,smax(ell(x,y-.06,z+.24,.6,.62,.55),hl-y-.02,.05),.08); // 뒤통수 부피
 if(P.hair==="buns")for(const t of[-1,1])d=smin(d,ell(x-t*.31,y-.76,z+.02,.19,.19,.19),.05);
 if(P.hair==="cloud"){d=smin(d,ell(x,y-.78,z+.22,.27,.22,.25),.06);for(const t of[-1,1])d=smin(d,ell(x-t*.24,y-.7,z+.3,.18,.16,.18),.05);d=smin(d,ell(x,y-.62,z+.5,.2,.18,.18),.05)}
 d+=.018*Math.exp(-((x/.028)**2))*ss(.3,.55,y)*ss(-.15,.25,z); // 가르마는 얕게 눌러 둔다
 const comb=z>0?mix(.006*Math.sin(Math.atan2(y+.1,x)*30),.006*Math.sin(z*34+Math.abs(x)*26),ss(.25,.45,y)):.006*Math.sin(Math.atan2(y+.1,x)*30);
 return d+comb*ss(-.2,.25,y+z*.2)*(1-.7*ss(.05,0,y-hl))}};
const ilHair={};const ilHairGeo=k=>ilHair[k]??=sculpt(ilHairF(k),[-.95,-.75,-.95],[.95,1.05,.95],120);
// 땋은 머리: 좌우로 엇갈린 매듭을 줄줄이 붙인다
const braidGeo=(()=>{const c={};return(pts,n=13,r0=.085)=>c[n+":"+r0]??=(()=>{const C=new T.CatmullRomCurve3(pts.map(a=>Vx(...a))),L=[];for(let i=0;i<n;i++){const t=(i+.5)/n,p=C.getPointAt(t);L.push([p.x+(i%2?.028:-.028),p.y,p.z,r0*(1-.32*t)])}
 return sculpt((x,y,z)=>{let d=9;for(const[cx,cy,cz,r]of L)d=smin(d,ell(x-cx,y-cy,z-cz,r*1.05,r*.95,r*.85),.035);return d+.004*Math.sin(y*80)},[-.25,pts.at(-1)[1]-.2,-1.0],[.25,pts[0][1]+.15,0],90)})()})();
// 별 모양 떨잠
const starGeo=(()=>{let g;return()=>g??=(()=>{const s=new T.Shape();for(let i=0;i<10;i++){const a=i/10*TAU+Math.PI/2,r=i%2?.042:.1;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r)}const G=new T.ExtrudeGeometry(s,{depth:.03,bevelEnabled:true,bevelThickness:.018,bevelSize:.016,bevelSegments:4});G.center();G.userData.keep=true;return G})()})();
const ilHand=(B,s,pos,rot,sc=1.05)=>{const H=add(B,handC(),skinP());H.position.set(...pos);H.rotation.set(...rot,"YXZ");H.scale.set(s*-sc,sc,sc);return H};
// k: 후보 이름. o: t(3초 반복), blink, walk, p
// 내리뜬 눈 (금옥 1장). scene.js 의 face() 를 본떠, 눈썹 안쪽을 조금 올리고 눈은 아래 반달 눈동자 + 얇은 눈꺼풀 + 아래로 향한 속눈썹 하나, 입은 작은 일자
const ilFace=(p,k,smile)=>{const K=LOOKS[k],F=faceOf(k),ink=clay("#33221c",{bump:.5}),brow=clay(K.brow,{bump:3,n:2});
 for(const s of[-1,1]){const P=(x,y,o)=>onF(s*x,y-.05,o,F);
  taper(p,[P(.13,.315,.004),P(.195,.31,.008),P(.275,.285,.006),P(.36,.24,0)],t=>.025*K.br*brush(1-t*.9),brow,{flat:new T.Vector3(1,1,.7)});
  const ex=.25,ey=.04,e=mk(new T.SphereGeometry(.083,40,20,0,TAU,Math.PI/2,Math.PI/2),clay("#2b1d17",{bump:1,rough:.75}));e.scale.set(1,1.3,.62);e.position.set(s*ex,ey,frontZ(s*ex,ey,F)-.03);e.castShadow=false;p.add(e);
  taper(p,[P(.152,.072,.004),P(.19,.093,.008),P(.245,.103,.009),P(.3,.096,.008),P(.343,.075,.005),P(.37,.05,.002)],t=>.015*brush(t*.96),ink);
  taper(p,[P(.358,.058,.0),P(.38,.038,-.003),P(.392,.024,-.008)],t=>.0085*(1-.45*t),ink)}
 const y0=-.245;taper(p,[onF(-.055,y0-.009,0,F),onF(-.027,y0+.001,.004,F),onF(0,y0+.004,.004,F),onF(.027,y0+.001,.004,F),onF(.055,y0-.009,0,F)],t=>.0125*brush(t),ink)};
function villager(k,o={}){const P=IL[k],{t=0,blink=0,walk=false,p=.25,sit=false}=o,drop=sit?.78:0,pose=sit?"clasp":P.pose,g=new T.Group(),B=new T.Group();g.add(B);const girl=P.who==="금옥",CR="#fbe8cf",ST="#c4974a",TL="#34737c";
 const a=walk?.4:0,bob=walk?.04-.05*Math.cos(p*TAU*2):.012*Math.sin(t*TAU/3),lag=walk?Math.sin(TAU*p*2-1):.25*Math.sin(t*TAU/3+.6);B.position.y=bob-drop;if(walk)B.rotation.set(.075,.07*Math.sin(p*TAU),.03*Math.cos(p*TAU));
 const jy=girl?1.44:.93,jsy=girl?.54:1;
 if(!girl&&!sit){ // 바지와 버선, 짚신 (동자승과 같은 손길)
  for(const s of[-1,1]){const q=(p+(s>0?.5:0))%1,sw=walk&&q>=.5,u=(q-.5)*2,z=!walk?.02:sw?-a+2*a*ss(0,1,u):a*(1-4*q),y=sw?.3*Math.sin(Math.PI*u):0,pitch=!walk?0:sw?.9*Math.sin(Math.PI*u)*(1-u*1.55):q>.4?(q-.4)*4:0,X=s*.2;
   const hip=[s*.17,1.06+bob,0],an=[X,.23+y,z-.05],bend=walk?.1+.24*(sw?Math.sin(Math.PI*u):.15):.04,kn=[X*1.05,(hip[1]+an[1])/2+.02,z*.5+bend],mid=(A,C,k)=>A.map((v,i)=>v+(C[i]-v)*k);
   taper(g,[hip,mid(hip,kn,.55),kn,mid(kn,an,.38)],t=>t>.97?.13:.235+.095*Math.sin(Math.PI*Math.min(1,t*1.04))**.8-.05*ss(.8,1,t),clay(P.NV,{n:2.4,bump:7}),{rad:40,n:44,shape:(t,b)=>.05*Math.sin(b*3+t*5+s)*ss(.1,.5,t)+.05*Math.sin(b*11)*ss(.72,.95,t)+.025*Math.sin(t*16+b*2)});
   taper(g,[mid(kn,an,.25),mid(kn,an,.65),an,[an[0],an[1]-.1,an[2]+.02]],t=>.128-.03*t,clay(CR,{bump:3}),{n:60});
   // 대님
   taper(g,[[X-.13,an[1]+.36,an[2]-.02],[X,an[1]+.38,an[2]+.13],[X+.13,an[1]+.36,an[2]-.02],[X,an[1]+.34,an[2]-.14],[X-.13,an[1]+.36,an[2]-.02]],()=>.026,clay(P.NV==="#efe3cc"?"#8a9b6e":"#5b6470",{bump:3}),{n:40});
   const f=new T.Group();f.position.set(X,an[1]-.08,an[2]+.02);f.rotation.x=pitch;g.add(f);ball(f,0,-.075,.09,.2,clay(ST,{n:3,bump:8}),[.72,.28,1.42]);ball(f,0,0,.085,.17,clay(CR,{bump:3}),[.72,.62,1.4]);for(const kk of[0,1,2])taper(f,[[-.13,-.05,.1+kk*.075],[-.08,.075-kk*.02,.1+kk*.08],[.08,.075-kk*.02,.1+kk*.08],[.13,-.05,.1+kk*.075]],()=>.024,clay(ST,{n:3,bump:8}));taper(f,[[-.125,-.04,.02],[-.09,.04,-.1],[0,.06,-.17],[.09,.04,-.1],[.125,-.04,.02]],()=>.024,clay(ST,{n:3,bump:8}))}
 }else if(girl){ // 치마. 앉으면 위는 그대로 두고 아래로 낮게 퍼진다: 가슴에서 발등까지 넉넉하게 퍼지고 주름이 진다. 꽃신 코만 보인다
  const prof=[[.0,0],[.6,.0],[.64,.05],[.62,.2],[.56,.5],[.48,.85],[.42,1.15],[.38,1.38],[.33,1.5],[0,1.52]];const S=new T.LatheGeometry(new T.SplineCurve(prof.map(a=>new T.Vector2(...a))).getPoints(70),120),v=S.attributes.position;
  for(let i=0;i<v.count;i++){const x=v.getX(i),y=v.getY(i),z=v.getZ(i),b=Math.atan2(x,z),k=1-ss(0,1.3,y),w=1+(.035*Math.sin(b*16)+.012*Math.sin(b*7+1))*(.3+k)+.05*k*lag*Math.cos(b)*.4;v.setXYZ(i,x*w,y,z*w*.92+(walk?-.05*k*lag:0))}S.computeVertexNormals();const sm=add(B,S,clay(P.SK,{n:2.4,bump:6,two:true}));sm.position.y=.14;if(sit){sm.scale.set(1.12,.55,1.12);sm.position.y=1.66-1.52*.55}
  {const e=[],n=96;for(let i=0;i<=n;i++){const b=i/n*TAU,w=1+(.035*Math.sin(b*16)+.012*Math.sin(b*7+1))*1.3;e.push([Math.sin(b)*.6*w*(sit?1.12:1),sit?.85:.17,Math.cos(b)*.6*w*.92*(sit?1.12:1)])}taper(B,e,()=>.03,clay(CR,{n:2,bump:4}),{n:200,rad:12})}
  if(!sit)for(const s of[-1,1]){const f=new T.Group();f.position.set(s*.17,.12,.5);g.add(f);ball(f,0,0,0,.13,clay(P.GR??"#e8a0a6",{n:3,bump:3}),[.85,.5,1.25]);ball(f,0,.03,.12,.05,clay(CR,{bump:2}),[1.2,.7,.8])}
 }
 // 저고리 (금옥은 짧고 치마 위에 얹힌다)
 const prof=[[.0,0],[.43,.0],[.475,.035],[.45,.14],[.385,.38],[.36,.6],[.35,.8],[.27,.97],[.15,1.05],[0,1.07]];const J=new T.LatheGeometry(new T.SplineCurve(prof.map(a=>new T.Vector2(...a))).getPoints(70),90),v=J.attributes.position;
 for(let i=0;i<v.count;i++){const x=v.getX(i),y=v.getY(i),z=v.getZ(i),b=Math.atan2(x,z),k=Math.max(0,1-y/.5)**1.6,w=1+.045*Math.sin(b*6+1+lag*.6)*k+.018*Math.sin(b*3+y*9)*ss(1,.7,y)+.12*k*(.5-.5*Math.cos(b))*(girl?.4:1);v.setXYZ(i,x*1.06*w*(girl?.97:1),(girl?y<.5?y*.62:.31+(y-.5)*1.015:y),z*.86*w-k*(walk?.09+.05*lag:0))}J.computeVertexNormals();const jm=add(B,J,clay(P.JK,{n:2.2,bump:6,two:true}));jm.position.y=girl?1.38:.93;
 const hemY=girl?1.395:.965;{const e=[],n=48;for(let i=0;i<=n;i++){const b=i/n*TAU,k=.9,w=1+.045*Math.sin(b*6+1+lag*.6)*k+.12*k*(.5-.5*Math.cos(b))*(girl?.4:1);e.push([Math.sin(b)*.476*1.06*w*(girl?.97:1),hemY+(girl?0:k*(.05*lag*-Math.cos(b)+.02*Math.sin(b*3))),Math.cos(b)*.476*.86*w-k*(walk?.09+.05*lag:0)])}taper(B,e,()=>.034,clay(girl?P.CF:CR,{n:2,bump:4}),{n:120,rad:14})}
 // 깃과 동정
 const col=clay(CR,{n:2,bump:4}),fl=Vx(1,1,.55),ye=girl?1.62:1.42,yl=y=>girl?2.04-(2.04-y)*.68:y;taper(B,[[.2,2.04,-.12],[.225,1.96,.06],[.13,yl(1.78),.265],[-.02,yl(1.58),.322],[-.16,yl(1.42),.315]],t=>.062,col,{flat:fl});taper(B,[[-.2,2.04,-.12],[-.225,1.96,.06],[-.13,yl(1.78),.272],[.02,yl(1.6),.34],[.12,yl(1.47),.345]],t=>.066,col,{flat:fl});taper(B,[[-.2,2.04,-.12],[0,2.05,-.23],[.2,2.04,-.12]],()=>.06,col);
 // 띠와 고름. 총각은 허리띠, 금옥은 가슴의 긴 고름
 const MTC=P.MT??"#a2d0a8",mt=clay(girl?P.GR:MTC,{n:2.4,bump:6});
 if(!girl){const wst=[];for(let i=0;i<=32;i++){const b=i/32*TAU;wst.push([Math.sin(b)*.4,1.375+.012*Math.sin(b*2),Math.cos(b)*.335])}taper(B,wst,()=>.058,mt,{n:90,flat:Vx(.6,1,.6)})}
 const ky=girl?1.66:1.38,kz=girl?.36:.385;
 for(const s of[-1,1])taper(B,[[s*.02,ky,kz-.025],[s*.1,ky+.07,kz+.015],[s*.185,ky+.04,kz-.01],[s*.17,ky-.04,kz-.01],[s*.03,ky-.01,kz-.025]],()=>.034,mt,{flat:Vx(1,1.25,.8)});ball(B,0,ky,kz,.05,mt,[1,1.1,.8]);
 const gl=girl?1.45:1;for(const s of[-1,1])taper(B,[[s*.015,ky-.02,kz-.005],[s*.05,ky-.18*gl,kz+.035+.02*lag],[s*.085,ky-.35*gl,kz+.045+.05*lag],[s*(.1+.03*gl),ky-.48*gl,kz+.035+.08*lag]],t=>.045+.018*t,mt,{flat:Vx(1,1,.42)});
 // 머리
 const h=new T.Group(),HS=P.hs;h.scale.setScalar(HS);h.position.set(0,1.95+HS*.58,.05);h.rotation.set(...(o.head??[-.04+(walk?.03*Math.sin(p*TAU*2-.6):.015*Math.sin(t*TAU/3)),0,(walk?-.03*Math.cos(p*TAU):0)]));B.add(h);add(h,ilHeadGeo(k),skinM());const eye=o.eye??P.eye;if(eye==="down")ilFace(h,k,o.smile??P.smile);else face(h,{blink,look:k,smile:o.smile??P.smile});
 add(h,ilHairGeo(k),clay(P.HC,{n:2.2,bump:7,rough:.55}));
 if(P.lash&&eye!=="smile"&&eye!=="down")for(const s of[-1,1]){const F=faces[k],Q=(x,y,o2)=>onF(s*x,y-.05,o2,F);if(P.eye==="smile")taper(h,[Q(.375,.045,.0),Q(.41,.075,-.004),Q(.43,.095,-.01)],t=>.012*(1-.6*t),clay("#33221c",{bump:.5}));else taper(h,[Q(.355,.1,.0),Q(.395,.125,-.004),Q(.42,.13,-.012)],t=>.013*(1-.6*t),clay("#33221c",{bump:.5}))}
 if(P.band){const r=[];for(let i=0;i<=40;i++){const b=i/40*TAU,y=.34-.28*(1-Math.cos(b))/2;r.push([Math.sin(b)*.7,y,Math.cos(b)*.62+.0])}taper(h,r,()=>.05,clay(P.band,{n:2,bump:4}),{n:120,flat:Vx(.55,1,.55)});for(const s of[-1,1])taper(h,[[0,-.06,-.66],[s*.1,-.18,-.72],[s*.16,-.36,-.72+.05*lag]],t=>.045-.015*t,clay(P.band,{n:2,bump:4}),{flat:Vx(1,1,.4)})}
 if(P.hair==="braid"){const W=HS,top=[0,h.position.y-.36*W,h.position.z-.5*W],pts=[top,[0,top[1]-.25,top[2]-.06],[0,1.75,-.5],[0,1.35,-.47],[0,1.0+(girl?.05:0),-.46-(walk?.08*lag:0)]];add(B,braidGeo(pts,14,girl?.08:.085),clay(P.HC,{n:2.2,bump:7,rough:.55}));
  const rb=clay(P.ribbon,{n:2.4,bump:4}),e=pts.at(-1);ball(B,e[0],e[1]-.02,e[2],.075,rb,[1.3,.7,1]);for(const s of[-1,1])taper(B,[[e[0]+s*.03,e[1]-.04,e[2]],[e[0]+s*.08,e[1]-.22,e[2]-.03-.04*lag],[e[0]+s*.1,e[1]-.42,e[2]-.06-.08*lag]],t=>.07+.02*t,rb,{flat:Vx(1,1,.3)})}
 if(P.hair==="buns")for(const s of[-1,1]){const r=[];for(let i=0;i<=24;i++){const b=i/24*TAU;r.push([s*.31+Math.sin(b)*.2,.68,Math.cos(b)*.2-.02])}taper(h,r,()=>.03,clay(P.GR,{n:2,bump:4}),{n:60})}
 if(P.prop.includes("star")){const S=add(h,starGeo(),clay("#f6c64e",{em:"#f2b134",ei:.55,bump:1,rough:.35}));S.position.set(.0,.78,.2);S.rotation.set(-.35,0,0);S.scale.setScalar(1.15);for(const[x,y]of[[-.13,.71],[.13,.71]])ball(h,x,y,.22,.035,clay("#7ec9b0",{em:"#6cc4a6",ei:.3,bump:1,rough:.3}))}
 if(P.prop.includes("crown")){const r=[];for(let i=0;i<=30;i++){const b=i/30*TAU;r.push([Math.sin(b)*.2,.92+.02*Math.sin(b*5),Math.cos(b)*.17-.18])}taper(h,r,()=>.028,clay("#e7bd55",{em:"#c99a2e",ei:.25,bump:1,rough:.35}),{n:80});for(let i=0;i<5;i++){const b=(i/5)*TAU+.3;ball(h,Math.sin(b)*.2,.97,Math.cos(b)*.17-.18,.04,clay(i%2?"#f3d36b":"#86cdb5",{em:i%2?"#e3b544":"#6cc4a6",ei:.3,bump:1,rough:.3}))}}
 // 팔과 손
 const arm=(s,el,wr)=>{const sh=[s*.27,1.83,-.02],cl=clay(P.JK,{n:2.2,bump:6,two:true});ball(B,...sh,.165,cl,[1,1,1]);const pts=[sh,[(sh[0]*.45+el[0]*.55)+s*.02,(sh[1]*.45+el[1]*.55),(sh[2]*.45+el[2]*.55)-.01],el,wr];taper(B,pts,t=>.158+.055*t*t,cl,{rad:32,n:44,shape:(t,b)=>.035*Math.sin(t*24+Math.sin(b)*2)*ss(.3,.6,t)*(1-ss(.8,1,t))+.02*Math.sin(b*4)});
  const d=Vx(...wr).sub(Vx(...el)).normalize(),c=mk(new T.TorusGeometry(.205,.036,14,44),clay(girl?P.CF:CR,{n:2,bump:4}));c.position.set(...wr);c.quaternion.setFromUnitVectors(Vx(0,0,1),d);B.add(c);const D=mk(new T.CircleGeometry(.2,36),clay("#5c7076",{two:true}));D.position.copy(c.position).addScaledVector(d,-.03);D.quaternion.copy(c.quaternion);B.add(D);
  const w2=c.position.clone().addScaledVector(d,.12);taper(B,[c.position.clone().addScaledVector(d,-.1),c.position.clone().addScaledVector(d,.02),w2],()=>.09,skinP());return{d,w2}};
 const ey=1.36+(walk?.025*Math.sin(p*TAU*2-1.2):.008*Math.sin(t*TAU/3)),props=new T.Object3D();B.add(props);
 const down=s=>{const r=arm(s,[s*.55,1.45,.02],[s*.58,1.12,.1]);ilHand(B,s,[s*.6,.98,.14],[Math.PI/2,s*Math.PI/2,0])};
 const hold=(s,x0=0)=>{const wr=[x0+s*.27,ey-.03,.55];arm(s,[s*.52,1.38,.2],wr);const H=add(B,handC(),skinP());H.position.set(x0+s*.13,ey-.01,.7);H.rotation.set(-.1,s*-.75,0);H.scale.set(s*-1.05,1.05,1.05);return H};
 if(pose==="clasp"){{const yy=-.06;const r1=arm(1,[.52,1.42+yy,.2],[.24,1.3+yy,.52]),r2=arm(-1,[-.52,1.42+yy,.2],[-.24,1.3+yy,.52]);for(const s of[-1,1]){const H=add(B,handC(),skinP());H.position.set(s*.1,1.27+yy,.66);H.rotation.set(-.25,s*-1.05,0);H.scale.set(s*-1.02,1.02,1.02)}}}
 if(pose==="pole"){down(-1);arm(1,[.55,1.42,.22],[.48,1.42,.55]);const H=ilHand(B,1,[.47,1.43,.7],[0,-.2,Math.PI/2]);
  const A=[.47,1.25,.72],Bp=[.98,2.95,.95];cap(B,A,Bp,.03,clay("#8a5638",{n:3,bump:4}));cap(B,Bp,[1.06,2.97,.95],.025,clay("#8a5638",{n:3,bump:4}));
  const L=new T.Group();L.position.set(1.07,2.5,.95);B.add(L);cap(B,[1.07,2.96,.95],[1.07,2.7,.95],.01,clay("#6b4a33",{bump:2}));chorong(L,t)}
 if(pose==="lamp"){down(1);const wr=[-.42,1.22,.5];arm(-1,[-.56,1.4,.15],wr);ilHand(B,-1,[-.36,1.1,.6],[.4,.6,-1.4]);const L=new T.Group();L.position.set(-.36,.72,.66);B.add(L);cap(B,[-.36,1.05,.64],[-.36,.92,.66],.014,clay("#6b4a33",{bump:2}));paperLamp(L,t)}
 if(pose==="flower"){down(-1);arm(1,[.5,1.42,.25],[.25,1.55,.55]);const H=ilHand(B,1,[.14,1.6,.66],[-.3,-.6,1.3]);const F=new T.Group();F.position.set(.1,1.74,.74);F.scale.setScalar(1.5);B.add(F);azalea(F,t)}
 if(P.prop.includes("norigae")){const N=new T.Group();N.position.set(.24,1.6,.47);B.add(N);ball(N,0,0,0,.05,clay(P.GR,{bump:2}));const jd=ball(N,0,-.13,.01,.075,clay("#7fcfb0",{em:"#5fc29e",ei:.35,bump:1,rough:.3}),[1,1.2,.6]);for(const x of[-.03,0,.03])taper(N,[[x*.5,-.2,.01],[x,-.3,.015],[x*1.4,-.42,.02]],()=>.016,clay(P.GR,{n:3,bump:6}))}
 if(P.prop.includes("scarf")){const sc=clay("#bfe3d2",{n:2,bump:4,two:true}),wv=(i,s)=>.035*i*Math.sin(t*TAU/3+i*.9+s);taper(B,[[-.6,1.8,-.02],[-.42,1.99,-.3],[0,2.03,-.42],[.42,1.99,-.3],[.6,1.8,-.02]],()=>.07,sc,{flat:Vx(1,.35,1),n:60});
  for(const s of[-1,1])taper(B,[[s*.6,1.82,-.04],[s*.66,1.6,.18],[s*.6,1.4,.36],[s*.68,1.12,.36],[s*.78,.82,.26],[s*.86,.52,.18]].map(([x,y,z],i)=>[x+wv(i,s),y,z+.5*wv(i,s*2)]),u=>.068+.012*u,sc,{flat:Vx(1,1,.32),n:80})}
 return{g}}
// 청사초롱: 위아래는 푸른 비단, 가운데는 붉은 비단. 속에서 불빛이 은은하게 비친다
function chorong(L,t){const sw=.06*Math.sin(t*TAU/3);L.rotation.z=sw;const red=clay("#d0504a",{em:"#ff7a45",ei:.55,bump:2,rough:.5}),blue=clay("#3f5f9a",{em:"#22345a",ei:.15,bump:2});
 lathe(L,0,-.18,0,[[0,0],[.15,.0],[.2,.06],[.21,.18],[.2,.3],[.15,.36],[0,.36]],red);lathe(L,0,.16,0,[[0,0],[.17,0],[.16,.06],[.1,.08],[0,.08]],blue);lathe(L,0,-.24,0,[[0,0],[.13,0],[.15,.06],[.12,.07],[0,.07]],blue);
 for(const x of[-.05,0,.05])taper(L,[[x*.6,-.25,0],[x,-.36,0],[x*1.3,-.46,.0]],()=>.012,clay("#c8443f",{n:3,bump:6}))}
// 손에 드는 둥근 종이 초롱
function paperLamp(L,t){L.rotation.z=.05*Math.sin(t*TAU/3);const p=clay("#fff1d2",{em:"#ffb562",ei:.7,bump:1.2,rough:.5});lathe(L,0,-.17,0,[[0,0],[.12,.01],[.19,.09],[.2,.17],[.18,.26],[.11,.33],[0,.34]],p);for(let i=0;i<4;i++)taper(L,[0,1,2,3,4,5,6].map(j=>{const a=j/6*Math.PI;return[Math.cos(i*Math.PI/4)*Math.sin(a)*.205,-.17+.34*(1-Math.cos(a))/2,Math.sin(i*Math.PI/4)*Math.sin(a)*.205]}),()=>.008,clay("#8a5638",{bump:1}));
 lathe(L,0,.17,0,[[0,0],[.06,0],[.06,.04],[0,.04]],clay("#6b4a33",{bump:2}));lathe(L,0,-.2,0,[[0,0],[.06,0],[.06,.035],[0,.035]],clay("#6b4a33",{bump:2}))}
// 진달래 한 송이
function azalea(F,t){F.rotation.z=.08*Math.sin(t*TAU/3);taper(F,[[0,-.3,-.02],[.0,-.15,0],[.01,0,0]],()=>.014,clay("#6f8a3e",{bump:2}));const pk=clay("#f09ab8",{bump:2,rough:.55});for(let i=0;i<5;i++){const a=i/5*TAU;const m=ball(F,Math.cos(a)*.06,.04+Math.sin(a)*.06,.03,.055,pk,[1,1,.35]);m.rotation.z=a}ball(F,0,.04,.06,.025,clay("#c9506f",{bump:1}));
 for(const s of[-1,1]){const m=ball(F,s*.06,-.16,0,.05,clay("#7f9a48",{bump:2}),[1,.4,.3]);m.rotation.z=s*.6}}
if(q==="people"){const P0=new URLSearchParams(location.search),who=(P0.get("who")||"GA").split(","),m=P0.get("m")||"all",ey=P0.get("eye"),sm=P0.get("sm");
 const o={at:[0,1.4,0],key:[-4,7,7],keyC:"#fff6e8",keyI:2.7,skyC:"#ffffff",skyI:1.8,amb:.85,ambC:"#fff4ea",pts:[{p:[0,-50,0],c:"#000",i:0}],bloom:0};const bg=g=>{g.fillStyle="#fffdf8";g.fillRect(0,0,W,H0)};
 for(const k of who){LOOK=k;const jobs=[["body",{t:.5,blink:0},0,[0,1.85,9.6],[0,1.72,0],24],["face",{t:.5,blink:0},0,[0,2.7,5],[0,2.62,0],20],["side",{t:.5,blink:0},.9,[0,1.85,9.6],[0,1.72,0],24],["back",{t:.5,blink:0},2.6,[0,1.85,9.6],[0,1.72,0],24]].filter(j=>m==="all"||m.split(",").includes(j[0]));
  for(const[n,a,ry,cp,l,f]of jobs){const S=new T.Scene(),r=rig(S,{size:4}),cam=camera(cp,l,f),{g}=villager(k,{...a,...(ey?{eye:ey}:{}),...(sm?{smile:+sm}:{})});g.rotation.y=ry;S.add(g);S.updateMatrixWorld(true);draw(S,r,{...o,cam,look:l});await out(`il-${k}-${n}.jpg`,o,bg);clear(g)}}}
if(q==="pair"){const P0=new URLSearchParams(location.search),list=(P0.get("who")||"GA,CB").split(","),tag=P0.get("tag")||list.join("-");
 const o={at:[0,1.4,0],key:[-4,7,7],keyC:"#fff6e8",keyI:2.7,skyC:"#ffffff",skyI:1.8,amb:.85,ambC:"#fff4ea",pts:[{p:[0,-50,0],c:"#000",i:0}],bloom:0};const bg=g=>{g.fillStyle="#fffdf8";g.fillRect(0,0,W,H0)};
 const S=new T.Scene(),r=rig(S,{size:7}),n=list.length,gap=2.05,cam=camera([0,1.9,7+n*3.1],[0,1.6,0],24);S.add(new T.Object3D());
 list.forEach((k,i)=>{const x=(i-(n-1)/2)*gap;if(k==="novice"){LOOK="B";const{g,e}=novice({fingers:null,t:.5,blink:0});g.position.x=x;g.rotation.y=-.12*Math.sign(x);S.add(g);S.updateMatrixWorld(true);ember(S,e.getWorldPosition(Vx()),.74,cam,.3)}else{LOOK=k;const{g}=villager(k,{t:.5,blink:0});g.position.x=x;g.rotation.y=-.15*Math.sign(x);S.add(g)}});
 S.updateMatrixWorld(true);draw(S,r,{...o,cam,look:[0,1.6,0]});await out(`pair-${tag}.jpg`,o,bg)}
