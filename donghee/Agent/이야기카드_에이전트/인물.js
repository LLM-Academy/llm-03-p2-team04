// 백양산 이야기의 새 인물 세 명. scene.js 복사본 뒤, 도구상자.js 앞에 붙는다. 생김새는 모두 창작이다
// juji 주지 스님, jeolmeuni 풀로 엮은 갓을 쓴 젊은이, haengja 행자승(동자승을 바탕으로 옷과 소품을 바꿈)
const lerp3=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));
// 머리 둘레의 한 점: 높이 y, 방향 a
const ringAt=(F,y,a,off=0)=>{let r=1.3;for(let i=0;i<60;i++){const d=F(Math.sin(a)*r,y,Math.cos(a)*r);if(d<.0008)break;r-=d*.8}return[Math.sin(a)*(r+off),y,Math.cos(a)*(r+off)]};
// 왼팔을 들어 검지로 가리키거나 타이른다. k 0 내린 팔, 1 든 팔
const pointArm=({B,arm,SKN,w},k,rest,up,tilt)=>{const r=arm(1,lerp3(rest[0],up[0],k),lerp3(rest[1],up[1],k),{r1:.19,drop:.55}),H=add(B,hand3(k>.4?1:0),SKN),d=r.d.clone().lerp(Vx(0,1,0),tilt*k).normalize();H.quaternion.setFromUnitVectors(Vx(0,1,0),d);H.position.copy(r.w2).addScaledVector(d,.12);H.scale.setScalar(.95)};
// 갓 아래로 빗어 올린 머리: 이마, 귀, 목덜미가 드러난다
const upHair=(()=>{let g;return()=>g??=sculpt((x,y,z)=>{const F=faceOf("jeolmeuni"),s=Math.abs(x);return smax(smax(F(x,y,z)-.05,mix(-.3,.36,ss(-.5,.3,z))-.05*Math.cos(s*5)*ss(.2,.5,z)-y,.05),-ell(s-.68,y+.03,z+.02,.17,.24,.19),.04)},[-.9,-.6,-.9],[.9,.95,.8],110)})();
// 주지 스님의 천 모자: 정수리가 살짝 처진다
const monkCap=(()=>{let g;return()=>g??=sculpt((x,y,z)=>{const F=faceOf("juji");return smax(smin(F(x,y,z)-.065,ell(x-.06,y-.62,z+.12,.4,.24,.4),.12),.5-.22*(1-ss(-.5,.35,z))-y,.04)},[-.95,.1,-.95],[.95,1.1,.85],100)})();
Object.assign(LOOKS,{
 juji:{adult:1,sx:1.0,sy:1.07,jaw:.35,nose:1.5,skin:"#f7bd98",hs:1.0,w:1.36,ht:.9,lobe:.03,blush:.62,eye:"open",ex:.86,ey:.74,tilt:-.2,gap:.92,smile:-.12,brow:"#f1ece0",br:2.5,JK:"#77757c",
  // 조각 가사 대신 굵은 띠와 큰 염주. 배가 불룩하다
  plain({B,at,line}){const m=clay("#a5533f",{n:2,bump:3}),wd=clay("#7a4a32",{bump:2,rough:.55});const b=add(B,new T.SphereGeometry(.5,60,44),clay("#77757c",{n:1.2,bump:3.4}));b.scale.set(1.2,1.25,.8);b.position.set(0,.98,.17);
   const e=[];for(let i=0;i<=64;i++){const a=i/64*TAU+Math.PI,q=at(a,1.36,.05),f=Math.max(0,Math.cos(a));e.push([q[0],q[1]+.03*f,q[2]+.12*f])}taper(B,e,()=>.062,m,{n:200,flat:Vx(.7,1,.7)});ball(B,.2,1.38,.66,.075,m);for(const s of[0,1])taper(B,[[.2,1.36,.68],[.25+.07*s,1.16,.8],[.27+.12*s,.92,.82]],k=>.035+.02*k,m,{flat:Vx(1,1,.5)});
   const L=new T.CatmullRomCurve3([[0,2.16,-.3],[.3,2.1,-.1],[.36,1.94,.2],[.27,1.72,.44],[0,1.56,.56],[-.27,1.72,.44],[-.36,1.94,.2],[-.3,2.1,-.1]].map(p=>Vx(...p)),true);for(let i=0;i<24;i++)ball(B,...L.getPointAt(i/24).toArray(),.062,wd)},
  // 오른손에 지팡이, 왼손은 뒷짐. point: 왼손을 내밀어 시킨다
  arms(c){const{B,arm,SKN,o,w}=c,r=arm(-1,[-.66*w,1.42,.2],[-.6*w,1.42,.52],{r1:.19,drop:.5}),H=add(B,hand3(0),SKN),wd=clay("#7d4c30",{n:2.4,bump:4}),X=-.6*w;H.position.set(X+.02,1.46,.72);H.rotation.set(.1,Math.PI-.4,.25);H.scale.setScalar(.98);
   taper(B,[[X,.1,.84],[X+.02,.8,.82],[X-.015,1.5,.8],[X+.01,2.2,.78]],k=>.045+.012*Math.sin(k*17),wd,{n:60});const kn=add(B,lump(new T.SphereGeometry(.105,30,24),.06,8),wd);kn.scale.set(1.15,.95,1);kn.position.set(X+.02,2.24,.78);
   pointArm(c,o.point??0,[[.66*w,1.42,-.08],[.3,1.2,-.5]],[[.72*w,1.45,.3],[.66,1.62,.74]],.1)},
  top(h){const c=clay("#8d6a4e",{n:1.3,bump:3.4}),wh=clay("#f1ece0",{n:1.6,bump:3});add(h,monkCap(),c);const F=faceOf("juji"),R=[];for(let i=0;i<=40;i++){const a=i/40*TAU+Math.PI;R.push(ringAt(F,.52-.2*(.5-.5*Math.cos(a)),a,.05))}taper(h,R,()=>.055,clay("#77573f",{n:1.4,bump:3}),{n:140});
   for(let i=0;i<7;i++){const u=(i-3)/3,s=onF(u*.24,-.4+.07*u*u,-.01,F),l=.42-.17*u*u;taper(h,[[s.x,s.y,s.z],[s.x*.95,s.y-l*.4,s.z+.07],[s.x*.7,s.y-l,s.z+.05]],k=>(.088-.036*u*u)*Math.sin(Math.PI*Math.min(1,.2+k*.78))**.9,wh,{n:36,flat:Vx(1,1,.8)})}
   for(const s of[-1,1])taper(h,[onF(s*.03,-.165,.012,F),onF(s*.13,-.185,.02,F),onF(s*.22,-.25,.012,F)],k=>.042*(1-.75*k),wh)}},
 jeolmeuni:{adult:1,capped:1,sx:.98,sy:.99,jaw:.32,nose:.62,skin:"#ffc09a",hs:1.0,w:.88,ht:.97,lobe:0,blush:.62,eye:"open",ex:.98,ey:1,tilt:.05,gap:.98,smile:.6,brow:"#2f2b2b",br:1.15,JK:"#b7d2c6",
  plain({B,at,line}){ // 술띠와 어깨에 비스듬히 멘 봇짐
   const m=clay("#3f7f80",{n:2,bump:3}),b=clay("#d08a58",{n:1.2,bump:3.4}),b2=clay("#b87346",{n:1.2,bump:3.4});line(1.3,.03,.034,m);const z=at(0,1.3,.07);for(const s of[-1,1])taper(B,[[s*.02,1.3,z[2]],[s*.05,1.1,z[2]+.04],[s*.07,.86,z[2]+.09]],k=>.024+.012*k,m);ball(B,0,1.3,z[2]+.01,.05,m);
   taper(B,[[.2,2.06,-.24],[.26,2.1,-.02],at(.42,1.9,.08),at(.0,1.68,.09),at(-.6,1.48,.08),at(-1.35,1.36,.07),at(-2.3,1.36,.06)],()=>.062,b2,{flat:Vx(1,1,.5),n:90});
   const p=add(B,lump(new T.SphereGeometry(.4,40,30),.02,3),b);p.scale.set(1.15,.82,.72);p.position.set(0,1.62,-.58);for(const s of[-1,1])taper(B,[[0,1.92,-.66],[s*.12,2.02,-.68],[s*.22,1.95,-.72]],k=>.06*(1-.5*k),b2);ball(B,0,1.92,-.66,.075,b2)},
  // 한 손은 봇짐 끈을 잡고, point: 다른 손의 검지를 세워 나무란다
  arms(c){const{B,arm,SKN,o,w}=c,r=arm(-1,[-.62*w,1.42,.16],[-.24,1.5,.5],{r1:.18,drop:.45}),H=add(B,hand3(0),SKN);H.position.set(-.1,1.6,.6);H.rotation.set(.1,Math.PI-.3,.5);H.scale.setScalar(.92);pointArm(c,o.point??0,[[.66*w,1.46,.02],[.6*w,1.14,.22]],[[.76*w,1.46,.28],[.62,1.74,.56]],.85)},
  top(h){const hair=clay("#33302f",{n:1.4,bump:3,rough:.7}),st=clay("#d9b45e",{n:1.4,bump:3.4}),st2=clay("#b98f43",{n:1.4,bump:3});add(h,upHair(),hair).castShadow=false;
   const c=new T.Group();c.position.set(0,.5,-.05);c.rotation.x=-.12;h.add(c);
   lathe(c,0,0,0,[[.36,.02],[.6,-.005],[.8,-.05],[.83,-.035],[.8,-.01],[.58,.045],[.41,.075],[.385,.2],[.35,.4],[.29,.47],[0,.49]],st);
   for(const[r,y]of[[.83,-.036],[.7,.012],[.56,.05],[.4,.17],[.376,.28],[.352,.39]]){const e=add(c,new T.TorusGeometry(r,.013,10,64),st2);e.rotation.x=Math.PI/2;e.position.y=y}
   {const e=add(c,new T.TorusGeometry(.415,.034,12,64),clay("#3f7f80",{n:2,bump:3}));e.rotation.x=Math.PI/2;e.position.y=.09}
   const F=faceOf("jeolmeuni"),k=clay("#3f7f80",{n:2,bump:2});for(const s of[-1,1])taper(h,[[s*.6,.5,.06],ringAt(F,.25,s*1.2,.02),ringAt(F,-.1,s*1.12,.02),ringAt(F,-.36,s*.75,.02),[s*.05,-.53,.42]],()=>.016,k)}},
 haengja:{md:1,hs:1.05,lobe:0,blush:.75,eye:"open",smile:.45,brow:"#4a3a2e",br:1.15,JK:"#a3764f",NV:"#5f5a49",MT:"#dba94c"}});
// 행자승: 머리에 두른 흰 수건, 주근깨, 싸리빗자루(broom:0이면 뺌)
function haengja(o={}){const L=LOOK;LOOK="haengja";const m=novice(o);LOOK=L;const B=m.g.children[0],h=B.children.find(c=>c.isGroup),F=faceOf("haengja"),c=clay("#f4ead6",{n:1.4,bump:3});
 const R=[];for(let i=0;i<=40;i++){const a=i/40*TAU+Math.PI*.75;R.push(ringAt(F,.36-.05*Math.cos(a),a,.015))}taper(h,R,k=>.085*(1+.06*Math.sin(k*40)),c,{n:140,flat:Vx(.55,1,.55)});
 const K=ringAt(F,.36,1.05,.05);ball(h,...K,.085,c);for(const[dx,dy]of[[.2,.12],[.17,-.17]])taper(h,[K,[K[0]+dx*.6,K[1]+dy*.8,K[2]+.02],[K[0]+dx,K[1]+dy,K[2]-.02]],k=>.05+.03*Math.sin(Math.PI*k),c,{flat:Vx(1,1,.6)});
 const f=clay("#cf7a4e",{bump:.5});for(const s of[-1,1])for(const[x,y]of[[.27,-.12],[.35,-.085],[.42,-.13]]){const p=onF(s*x,y,.0,F);ball(h,p.x,p.y,p.z,.013,f,[1,1,.4]).castShadow=false}
 if((o.broom??1)&&o.fingers==null){const w=clay("#8a5638",{n:2,bump:4}),q=clay("#c79a55",{n:2,bump:4}),q2=clay("#a97c40",{n:2,bump:4}),P=k=>[.02-.16*k,2.0-1.75*k,.82+.1*k];taper(B,[0,.5,1].map(k=>P(k*.62)),()=>.04,w);
  const a=Vx(...P(.62));for(let i=0;i<14;i++){const u=i/14*TAU,r=.05+.04*(i%2);taper(B,[[a.x+Math.cos(u)*.03,a.y+.14,a.z+Math.sin(u)*.03],[a.x-.03+Math.cos(u)*r*1.3,a.y-.22,a.z+.02+Math.sin(u)*r],[a.x-.06+Math.cos(u)*r*2.4,a.y-.62-.03*(i%3),a.z+.05+Math.sin(u)*r*1.7]],k=>.034*(1-.55*k),i%2?q:q2)}for(const y of[.06,-.08])ball(B,a.x-.01,a.y+y,a.z+.01,.075,w,[1.1,.32,1.1])}
 return m}
