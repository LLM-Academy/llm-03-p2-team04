// 운봉산 3D 장면을 그린다. 앱의 scene.js(황령산 · 장산을 만든 코드) 뒤에 운봉산.js를 붙여 크롬에서 그린다. scene.js는 고치지 않는다
//   node 그리기.mjs ub t=0.5,2 [장면마다 겹쳐 그릴 수]     순간 그림 → 결과/ub-t0.5.jpg
//   node 그리기.mjs ub all 16                             한 컷 전체 → 결과/f/ub/0000.jpg ...
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url";
const HERE=path.dirname(fileURLToPath(import.meta.url)),SRC=path.resolve(HERE,"../../../../../앱/이야기그림_만들기"),OUT=path.join(HERE,"결과"),[cut,arg="t=0",n="8",...ex]=process.argv.slice(2),CHROME=process.env.CHROME??"C:/Program Files/Google/Chrome/Application/chrome.exe";
const TYPE={".js":"text/javascript",".html":"text/html",".png":"image/png"},DONE='await fetch("/done",{method:"POST"});';
const js=()=>{const s=fs.readFileSync(path.join(SRC,"scene.js"),"utf8"),a=s.replace('const SOFT=/^[lmno]\\d$/.test(q??"");',"const SOFT=true;"),i=a.lastIndexOf(DONE);if(a===s||i<0)throw new Error("scene.js의 짜임이 바뀌었어요");return a.slice(0,i)+fs.readFileSync(path.join(HERE,"운봉산.js"),"utf8")+"\n"+DONE};
fs.mkdirSync(path.join(OUT,"f",cut),{recursive:true});
const inside=(b,p)=>{const f=path.resolve(b,"."+path.sep+p);return f.startsWith(b+path.sep)?f:null};
function once(query){return new Promise((ok,no)=>{const prof=fs.mkdtempSync(path.join(os.tmpdir(),"unbong-"));let c,cnt=0,bad=null,timer,end0=false;
 const end=async()=>{if(end0)return;end0=true;clearTimeout(timer);sv.closeAllConnections();sv.close();if(c&&c.exitCode===null){const g=new Promise(f=>c.once("exit",f));c.kill();await Promise.race([g,new Promise(f=>setTimeout(f,4000))])}await fs.promises.rm(prof,{recursive:true,force:true,maxRetries:8,retryDelay:300}).catch(()=>{});bad?no(new Error(bad)):ok(cnt)};
 const wait=()=>{clearTimeout(timer);timer=setTimeout(()=>{bad="90초 동안 새 그림이 없어 멈춤";end()},90000)};
 const sv=http.createServer((q,r)=>{const u=new URL(q.url,"http://x"),m=decodeURIComponent(u.pathname).slice(1);
  if(q.method==="POST"){const b=[];q.on("data",d=>b.push(d)).on("end",()=>{const B=Buffer.concat(b);r.end();if(m==="save"){const f=inside(OUT,u.searchParams.get("n")??"");if(f){fs.writeFileSync(f,B);cnt++;wait()}}else if(m==="log"){const s=B.toString();if(/error/i.test(s)){bad=s;end()}}else if(m==="done")end()});return}
  if(m==="scene.js"){r.setHeader("content-type","text/javascript");try{return r.end(js())}catch(e){bad=e.message;r.end();return end()}}
  const f=m.startsWith("p/")?inside(path.join(HERE,"조각"),m.slice(2)):inside(SRC,m);if(!f||!fs.existsSync(f)||!TYPE[path.extname(f)]){r.statusCode=404;return r.end()}r.setHeader("content-type",TYPE[path.extname(f)]);r.end(fs.readFileSync(f))}).listen(0,"127.0.0.1",()=>{c=spawn(CHROME,["--headless=new","--user-data-dir="+prof,"--no-first-run","--ignore-gpu-blocklist","--force_high_performance_gpu",`http://127.0.0.1:${sv.address().port}/scene.html?only=${cut}&n=${n}&${query}`],{stdio:"ignore"})});wait()})}
const T0=Date.now();
if(arg!=="all")console.log(cut,await once(arg+(ex[0]?"&"+ex[0]:"")),"장",((Date.now()-T0)/1000).toFixed(1)+"초");
else{fs.rmSync(path.join(OUT,"f",cut),{recursive:true,force:true});fs.mkdirSync(path.join(OUT,"f",cut),{recursive:true});let from=0,more=true,sum=0;while(more){const g=await Promise.all([0,1,2].map(i=>once(`range=${from+i*30},${from+i*30+30}`)));from+=90;sum+=g.reduce((a,b)=>a+b);more=g[2]===30}console.log(cut,sum,"장",((Date.now()-T0)/1000).toFixed(1)+"초")}
