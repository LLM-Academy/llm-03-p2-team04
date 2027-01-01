// 검수 화면. node 화면.mjs 를 켜고 http://127.0.0.1:4860 을 연다. 이 컴퓨터에서만 열린다
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
import { WORK, again, answer, asking, fix, lacking, list, pass, pick, steps } from "./agent.mjs";
import { stressText } from "./설계.mjs";
const PORT = 4860, TYPE = { ".jpg": "image/jpeg", ".mp4": "video/mp4" }, busy = new Map(), wrong = new Map();
const go = (id, f) => { if (busy.has(id)) throw new Error("이 작업은 지금 하는 중이에요."); wrong.delete(id); busy.set(id, Date.now()); f().catch(e => wrong.set(id, e.message)).finally(() => busy.delete(id)); };
const PAGE = `<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>이야기카드 검수</title><style>
*{box-sizing:border-box;margin:0}body{font:400 16px/1.6 'Noto Sans KR','Malgun Gothic',sans-serif;background:#eef4f3;color:#12383f;word-break:keep-all;padding:24px 16px 60px}main{max-width:920px;margin:auto}h1{font-size:24px;margin-bottom:4px}h2{font-size:20px}article{background:#fff;border-radius:20px;padding:22px;margin-top:18px}ol{display:flex;flex-wrap:wrap;gap:6px;list-style:none;padding:0;margin:10px 0 16px}li{padding:3px 12px;border-radius:20px;background:#e6eeee;color:#47666c;font-size:14px}li.on{background:#0b6e66;color:#fff;font-weight:700}.text{font-size:18px;line-height:1.75;margin-bottom:14px}img,video{display:block;max-width:100%;border-radius:14px;margin-bottom:14px}video{width:360px}ul{padding-left:20px;margin:4px 0 14px}.err{color:#a33020;font-weight:700;margin-bottom:12px}h3{font-size:17px;margin-top:18px}small{color:#47666c;font-size:14px}details{margin:10px 0 16px}summary{cursor:pointer;font-weight:700;color:#0b6e66;min-height:32px}table{border-collapse:collapse;font-size:14px;width:100%}th,td{text-align:left;vertical-align:top;padding:8px 10px 8px 0;border-top:1px solid #dbe6e6}th,td:nth-child(2){white-space:nowrap}form{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:start}textarea{font:inherit;padding:10px 12px;border:1px solid #9fb8b8;border-radius:12px;min-height:48px;resize:vertical;width:100%}button{font:inherit;font-weight:700;min-height:48px;padding:0 20px;border:0;border-radius:12px;background:#0b6e66;color:#fff;cursor:pointer}button.b{background:#d6f4ea;color:#0b6e66}button:disabled{opacity:.45;cursor:default}:focus-visible{outline:3px solid #11658d;outline-offset:2px}@media(max-width:600px){form{grid-template-columns:1fr}}
</style><main><h1>이야기카드 검수</h1><p>채점표로 80점을 넘은 것만 보여요. 통과시키거나 고칠 점을 적어 주세요.</p><div id="list" aria-live="polite"></div></main><script>
const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};let old="";
const send=async(id,일,글)=>{const r=await fetch("/do",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({id,일,글})});if(!r.ok)document.getElementById("e-"+id).textContent=await r.text();draw()};
const card=g=>g?el("details",{},el("summary",{textContent:"채점 "+g.총점+"점 자세히 보기"}),el("table",{},...g.항목.map(x=>el("tr",{},el("th",{textContent:x.항목+(x.필수?" (필수)":""),scope:"row"}),el("td",{textContent:x.점수+" / "+x.배점}),el("td",{textContent:x.까닭}))))):"";
const body=(j,f)=>{const o=[];if(j.종류==="인형"){if(j.시안)o.push(el("img",{src:f+j.시안,alt:"인형의 앞, 비스듬히, 옆, 뒤 모습과 동작"}))}
 else if(j.단계==="2단계 모습"){if(j.산신그림)o.push(el("h3",{textContent:"이 산의 산신"}),el("img",{src:f+j.산신그림+"?"+j.때,alt:"산신 인형의 여러 모습"}));for(const p of j.사람){o.push(el("h3",{textContent:p.이름+(p.고름?" · "+p.고름+"번 고름":" · 하나를 골라 주세요")}));for(const x of p.시안)o.push(el("p",{className:"text",textContent:x.번호+"번. "+x.한마디+" ("+x.점+"점)"}),el("img",{src:f+x.그림,alt:p.이름+" 시안 "+x.번호+"번의 앞, 비스듬히, 옆, 뒤 모습"}),el("button",{type:"button",textContent:p.고름===x.번호?"고른 시안":x.번호+"번으로 고르기",disabled:p.고름===x.번호,onclick:()=>send(j.id,"고르기",p.이름+" "+x.번호)}))}}
 else if(j.단계===j.차례[0])o.push(...j.글.map((p,i)=>el("section",{},el("h3",{textContent:(i+1)+". "+p.제목}),el("p",{className:"text",textContent:p.본문}),...(p.강조?[el("p",{textContent:"강조: "+p.강조})]:[]),el("small",{textContent:p.본문.length+"자"+(p.창작.length?" · 창작: "+p.창작.join(" / "):"")}))));
 else o.push(...j.장.map(c=>el("section",{},el("h3",{textContent:c.n+"장 "+c.제목+" · "+(c.점수?c.점수.총점+"점":"")}),el("p",{className:"text",textContent:c.글}),c.영상&&j.단계!=="2단계 그림"?el("video",{src:f+c.n+"장/"+c.영상+"?"+j.때,controls:true,loop:true,muted:true}):c.시안?el("img",{src:f+c.n+"장/"+c.시안,alt:c.n+"장 미리보기. 한 줄이 한 컷이고 왼쪽에서 오른쪽으로 시간이 흐른다"}):"",card(c.점수))));
 if(j.점수&&(j.종류==="인형"||j.단계===j.차례[0]))o.push(card(j.점수));return o};
async function draw(){const r=await fetch("/list");const s=await r.text();if(s===old)return;const typing=[...document.querySelectorAll("textarea")].filter(e=>e.value).map(e=>[e.id,e.value]),open=[...document.querySelectorAll("video")].some(v=>!v.paused);if(open&&old)return;old=s;const list=document.getElementById("list");
 list.replaceChildren(...JSON.parse(s).map(j=>{const f="/file/"+encodeURIComponent(j.id)+"/",end=j.단계==="끝",a=el("article",{},el("h2",{textContent:j.이름}));
  a.append(el("ol",{},...(j.종류==="인형"?["인형"]:j.차례).map(x=>el("li",{textContent:x,className:x===j.단계?"on":""}))));
  if(j.일하는중)a.append(el("p",{textContent:"만드는 중이에요. 80점을 넘으면 여기에 나와요."}));
  else if(j.오류)a.append(el("p",{className:"err",textContent:j.오류}));
  else if(j.물음.length)a.append(...j.물음.map(t=>el("p",{className:"text",textContent:t})));
  else if(j.미달.length)a.append(el("p",{className:"err",textContent:"80점을 넘지 못해 멈췄어요: "+j.미달.join(", ")}),el("details",{},el("summary",{textContent:"모자란 결과 열어 보기"}),...body(j,f)));
  else a.append(...body(j,f));
  a.append(el("p",{className:"err",id:"e-"+j.id}));if(end){a.append(el("p",{textContent:"끝났어요."}));return a}if(j.일하는중)return a;
  if(j.물음.length&&!j.오류){const t=el("textarea",{id:"t-"+j.id,placeholder:"첫 번째 물음의 답",ariaLabel:"물음의 답"});a.append(el("form",{onsubmit:e=>{e.preventDefault();const v=t.value.trim();if(v){t.value="";send(j.id,"답",v)}else t.focus()}},t,el("button",{textContent:"답하기"})));return a}
  const stop=j.오류||j.미달.length,ta=el("textarea",{id:"t-"+j.id,placeholder:"고칠 점. 예: 4장 천녀가 어두워",ariaLabel:"고칠 점"}),ok=el("button",{type:"button",textContent:stop?"다시 하기":j.단계===j.차례.at(-1)?"통과하고 앱에 넣기":"통과",onclick:()=>{ok.disabled=true;send(j.id,stop?"다시":"통과")}});
  a.append(el("form",{onsubmit:e=>{e.preventDefault();const v=ta.value.trim();if(v){ta.value="";send(j.id,"고침",v)}else ta.focus()}},ok,ta,el("button",{className:"b",textContent:"고치기"})));return a}));
 for(const[i,v]of typing){const e=document.getElementById(i);if(e)e.value=v}if(!list.children.length)list.append(el("article",{textContent:"아직 시작한 이야기가 없어요. 터미널에서 node agent.mjs 시작 장산 4 처럼 시작해 주세요."}))}
draw();setInterval(draw,3000)</script></html>`;
const view = s => { const on = busy.has(s.id) || fs.existsSync(path.join(WORK, s.id, "일하는중")), end = s.단계 === "끝"; return { id: s.id, 이름: s.종류 === "인형" ? s.인형이름 + " 인형" : s.산 + " 이야기", 종류: s.종류, 단계: s.단계, 차례: steps(s), 물음: on ? [] : asking(s).map(x => x.물음), 산신그림: s.산신그림, 사람: Object.entries(s.모습 ?? {}).map(([이름, m]) => ({ 이름, 고름: m.고름, 시안: (m.시안 ?? []).filter(x => x && x.점수.총점 >= 80 && !x.겹침.length).map(x => ({ 번호: x.번호, 한마디: x.한마디, 점: x.점수.총점, 그림: x.그림 })) })), 일하는중: on, 오류: wrong.get(s.id) ?? s.오류, 미달: on || end ? [] : lacking(s), 점수: s.점수, 시안: s.시안, 글: s.글?.장.map((p, i) => ({ 강조: s.설계 ? stressText(s.설계.장[i]?.강조) : "", 제목: p.제목, 본문: p.본문, 창작: p.근거.filter(x => x.구분 !== "원문").map(x => x.문장) })) ?? [], 장: s.할장 && s.글 ? s.할장.map(n => ({ n, 제목: s.글.장[n - 1].제목, 글: s.글.장[n - 1].본문, 시안: s.장[n]?.시안, 영상: s.장[n]?.영상, 점수: s.장[n]?.점수 })) : [], 때: fs.statSync(path.join(WORK, s.id, "상태.json")).mtimeMs | 0 }; };
export const server = http.createServer(async (q, r) => {
  const say = (c, b, t = "text/plain; charset=utf-8") => { r.writeHead(c, { "content-type": t, "cache-control": "no-store" }); r.end(b); };
  try {
    // 다른 사이트가 몰래 단추를 누르지 못하게 한다
    if (!/^(127\.0\.0\.1|localhost):\d+$/.test(q.headers.host ?? "")) return say(403, "이 컴퓨터에서만 열 수 있어요.");
    const p = decodeURIComponent(new URL(q.url, "http://x").pathname);
    if (q.method === "POST" && p === "/do") {
      if (q.headers.origin !== "http://" + q.headers.host || !/^application\/json/.test(q.headers["content-type"] ?? "")) return say(403, "검수 화면에서만 할 수 있어요.");
      let b = ""; for await (const d of q) { b += d; if (b.length > 9000) return say(413, "글이 너무 길어요."); }
      const { id, 일, 글 } = JSON.parse(b); if (!list().some(s => s.id === id)) return say(404, "그런 작업이 없어요.");
      if (일 === "통과") go(id, () => pass(id)); else if (일 === "다시") go(id, () => again(id)); else if (일 === "답") go(id, () => answer(id, String(글 ?? ""))); else if (일 === "고르기") { const m = /^(\S+) ([1-3])$/.exec(String(글 ?? "")); if (!m) return say(400, "시안 번호를 알 수 없어요."); pick(id, m[1], m[2]); } else if (일 === "고침") go(id, () => fix(id, String(글 ?? ""))); else return say(400, "모르는 일이에요."); return say(200, "시작했어요.");
    }
    if (q.method !== "GET") return say(405, "안 돼요.");
    if (p === "/") return say(200, PAGE, "text/html; charset=utf-8");
    if (p === "/list") return say(200, JSON.stringify(list().map(view)), "application/json; charset=utf-8");
    const f = path.resolve(WORK, "." + path.sep + p.replace(/^\/file\//, "")), t = TYPE[path.extname(f)];
    if (!p.startsWith("/file/") || !f.startsWith(WORK + path.sep) || !t || !fs.existsSync(f)) return say(404, "없어요.");
    const size = fs.statSync(f).size, m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range ?? ""), a = m ? +m[1] : 0, z = m?.[2] ? Math.min(+m[2], size - 1) : size - 1; if (a > z) return say(416, "");
    r.writeHead(m ? 206 : 200, { "content-type": t, "accept-ranges": "bytes", "content-length": z - a + 1, ...(m ? { "content-range": `bytes ${a}-${z}/${size}` } : {}) }); fs.createReadStream(f, { start: a, end: z }).pipe(r);
  } catch (e) { say(400, e.message); }
});
if (process.argv[1] && path.basename(process.argv[1]) === "화면.mjs") server.listen(PORT, "127.0.0.1", () => console.log(`http://127.0.0.1:${PORT}`));
