// 컷 하나를 그려 결과/ 폴더에 그림으로 저장한다.
//   node 그리기.mjs c2 t=0.5,2.6     0.5초와 2.6초만 시험으로 그린다
//   node 그리기.mjs c2               컷 전체를 나눠서 그린다
//   node 그리기.mjs look look=A      캐릭터 후보 A의 전신, 얼굴, 옆모습을 그린다
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, "결과"), [cut, arg = ""] = process.argv.slice(2);
if (!/^([a-z]\d|look)$/.test(cut ?? "")) { console.log("컷 이름을 적어 주세요. 예: node 그리기.mjs c2 t=0.5"); process.exit(1); }
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", TYPE = { ".js": "text/javascript", ".html": "text/html", ".png": "image/png" };
const inside = (base, p) => { const f = path.resolve(base, "." + path.sep + p); return f.startsWith(base + path.sep) ? f : null; };
fs.mkdirSync(path.join(OUT, "f", cut), { recursive: true });
function once(query) {
  return new Promise((ok, no) => {
    let chrome, count = 0, bad = null; const prof = path.join(HERE, "크롬", cut + "-" + process.pid + "-" + Math.random().toString(36).slice(2, 7));
    const end = () => { clearTimeout(timer); chrome?.kill(); server.closeAllConnections(); server.close(); bad ? no(new Error(bad)) : ok(count); };
    const server = http.createServer((q, r) => {
      const u = new URL(q.url, "http://x"), name = decodeURIComponent(u.pathname).slice(1);
      if (q.method === "POST") { const b = []; q.on("data", d => b.push(d)).on("end", () => { const body = Buffer.concat(b); r.end();
        if (name === "save") { const f = inside(OUT, u.searchParams.get("n") ?? ""); if (f) { fs.writeFileSync(f, body); count++; } } else if (name === "log") { const m = body.toString(); if (/error/i.test(m)) bad = m; } else if (name === "done") end(); }); return; }
      const f = name.startsWith("그림/") ? inside(path.join(HERE, "..", "그림"), name.slice(3)) : inside(HERE, name); if (!f || !fs.existsSync(f) || !TYPE[path.extname(f)]) { r.statusCode = 404; return r.end(); }
      r.setHeader("content-type", TYPE[path.extname(f)]); r.end(fs.readFileSync(f));
    }).listen(0, "127.0.0.1", () => { chrome = spawn(CHROME, ["--headless=new", "--user-data-dir=" + prof, "--no-first-run", "--ignore-gpu-blocklist", `http://127.0.0.1:${server.address().port}/scene.html?only=${cut}&${query}`], { stdio: "ignore" }); chrome.on("error", e => { bad = "크롬을 열지 못했어요: " + e.message; end(); }); });
    const timer = setTimeout(() => { bad = "시간이 너무 오래 걸려 멈췄어요: " + query; end(); }, 180000);
  });
}
if (cut === "look" && !arg) { console.log("후보 이름을 적어 주세요. 예: node 그리기.mjs look look=A"); process.exit(1); }
if (arg) console.log(await once("n=" + (process.env.N ?? 20) + "&" + arg), "장 저장:", OUT);
else { // 35장씩 나눠 두 개씩 그린다. 더 그릴 것이 없으면 멈춘다
  let from = 0, total = 0, more = true;
  while (more) { const got = await Promise.all([0, 1].map(i => once(`n=20&range=${from + i * 35},${from + i * 35 + 35}`))); from += 70; total += got[0] + got[1]; more = got[1] === 35; console.log(cut, total); }
}
