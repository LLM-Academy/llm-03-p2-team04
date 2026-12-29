// 컷 하나를 그려 결과/ 폴더에 그림으로 저장한다. 외장 그래픽(RTX)을 쓴다. GPU=intel 을 주면 내장 그래픽을 쓴다
//   node 그리기.mjs c2 t=0.5,2.6     0.5초와 2.6초만 시험으로 그린다
//   node 그리기.mjs c2               컷 전체를 나눠서 그린다
//   node 그리기.mjs c2 range=48,96  고친 구간만 다시 그린다(48~95번째 장)
//   node 그리기.mjs c2 미리=0,5      0~5초를 가볍게(초당 8장) 그려 결과/미리/c2.mp4로 묶는다
//   node 그리기.mjs look look=A      캐릭터 후보 A의 전신, 얼굴, 옆모습을 그린다
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { spawn, spawnSync } from "node:child_process"; import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, "결과"), [cut, arg = ""] = process.argv.slice(2);
if (!/^([a-z]\d|look)$/.test(cut ?? "")) { console.log("컷 이름을 적어 주세요. 예: node 그리기.mjs c2 t=0.5"); process.exit(1); }
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", TYPE = { ".js": "text/javascript", ".html": "text/html", ".png": "image/png" };
const PROF = path.join(HERE, "크롬"), GPU = process.env.GPU === "intel" ? [] : ["--force_high_performance_gpu"];
const wipe = d => fs.promises.rm(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }).catch(() => {});
const alive = id => { try { process.kill(id, 0); return true; } catch (e) { return e.code !== "ESRCH"; } };
// 중간에 꺼져서 남은 크롬 임시 폴더를 치운다. 다른 그리기가 쓰는 폴더는 두고 간다
if (fs.existsSync(PROF)) for (const d of fs.readdirSync(PROF)) { const m = d.match(/^(?:[a-z]\d|look)-(\d+)-[a-z0-9]+$/); if (m && !alive(+m[1])) await wipe(path.join(PROF, d)); }
const inside = (base, p) => { const f = path.resolve(base, "." + path.sep + p); return f.startsWith(base + path.sep) ? f : null; };
fs.mkdirSync(path.join(OUT, "f", cut), { recursive: true });
function once(query, rename = n => n) {
  return new Promise((ok, no) => {
    let chrome, count = 0, bad = null; const prof = path.join(PROF, cut + "-" + process.pid + "-" + Math.random().toString(36).slice(2, 7));
    let ended = false, timer;
    const end = async () => { if (ended) return; ended = true; clearTimeout(timer); server.closeAllConnections(); server.close();
      if (chrome?.pid && chrome.exitCode === null) { const gone = new Promise(f => chrome.once("exit", f)); chrome.kill(); await Promise.race([gone, new Promise(f => setTimeout(f, 5000))]); }
      await wipe(prof); bad ? no(new Error(bad)) : ok(count); };
    // 180초 동안 새 그림이 한 장도 없으면 멈춘다
    const wait = () => { clearTimeout(timer); timer = setTimeout(() => { bad = "시간이 너무 오래 걸려 멈췄어요: " + query; end(); }, 180000); };
    const server = http.createServer((q, r) => {
      const u = new URL(q.url, "http://x"), name = decodeURIComponent(u.pathname).slice(1);
      if (q.method === "POST") { const b = []; q.on("data", d => b.push(d)).on("end", () => { const body = Buffer.concat(b); r.end();
        if (name === "save") { const f = inside(OUT, rename(u.searchParams.get("n") ?? "")); if (f) { fs.writeFileSync(f, body); count++; if (!ended) wait(); } } else if (name === "log") { const m = body.toString(); if (/error/i.test(m)) bad = m; } else if (name === "done") end(); }); return; }
      const f = name.startsWith("그림/") ? inside(path.join(HERE, "..", "그림"), name.slice(3)) : inside(HERE, name); if (!f || !fs.existsSync(f) || !TYPE[path.extname(f)]) { r.statusCode = 404; return r.end(); }
      r.setHeader("content-type", TYPE[path.extname(f)]); r.end(fs.readFileSync(f));
    }).listen(0, "127.0.0.1", () => { chrome = spawn(CHROME, ["--headless=new", "--user-data-dir=" + prof, "--no-first-run", "--ignore-gpu-blocklist", ...GPU, `http://127.0.0.1:${server.address().port}/scene.html?only=${cut}&${query}`], { stdio: "ignore" }); chrome.on("error", e => { bad = "크롬을 열지 못했어요: " + e.message; end(); }); });
    wait();
  });
}
if (cut === "look" && !arg) { console.log("후보 이름을 적어 주세요. 예: node 그리기.mjs look look=A"); process.exit(1); }
if (arg.startsWith("미리=")) {
  const [a, b] = arg.slice(3).split(",").map(Number), dir = path.join(OUT, "미리", cut);
  if (!(b > a)) { console.log("초를 적어 주세요. 예: node 그리기.mjs c2 미리=0,5"); process.exit(1); }
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const ts = Array.from({ length: Math.ceil((b - a) * 8) }, (_, i) => a + i / 8); let i = 0;
  await once("n=4&t=" + ts.join(","), () => `미리/${cut}/${String(i++).padStart(4, "0")}.jpg`);
  const mp4 = path.join(OUT, "미리", cut + ".mp4"), p = spawnSync("python", ["-c", "import sys,subprocess,imageio_ffmpeg as f;sys.exit(subprocess.run([f.get_ffmpeg_exe(),'-framerate','8','-i',sys.argv[1],'-pix_fmt','yuv420p','-y','-loglevel','error',sys.argv[2]]).returncode)", path.join(dir, "%04d.jpg"), mp4], { stdio: "inherit" });
  console.log(i, "장 미리보기:", p.status === 0 ? mp4 : dir); if (p.status !== 0) process.exitCode = 1;
} else if (arg) console.log(await once("n=" + (process.env.N ?? 20) + "&" + arg), "장 저장:", OUT);
else { // 60장씩 나눠 두 개씩 그린다. 더 그릴 것이 없으면 멈춘다
  let from = 0, total = 0, more = true;
  while (more) { const got = await Promise.all([0, 1].map(i => once(`n=20&range=${from + i * 60},${from + i * 60 + 60}`))); from += 120; total += got[0] + got[1]; more = got[1] === 60; console.log(cut, total); }
}
