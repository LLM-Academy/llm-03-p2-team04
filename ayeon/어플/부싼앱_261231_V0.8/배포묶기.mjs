// 인터넷에 올릴 묶음을 만든다: node 배포묶기.mjs 폴더   (올리는 법은 README)
// 관리자 화면과 키는 넣지 않는다. AI는 Cloudflare Workers AI(이름 AI)를 이으면 켜진다. 장비 사진은 --장비사진을 붙일 때만 넣는다.
import { mkdirSync, writeFileSync, readFileSync, copyFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { page, makeApi, rideData, rests, FILES } from "./server.mjs";
import { bundleAI } from "./배포AI.mjs";
import { loadData } from "../../../donghee/데이터베이스/구간안내_261229_V0.2.mjs";

const out = process.argv[2]; if (!out) throw new Error("묶음을 만들 폴더를 적어 주세요");
if (existsSync(out) && readdirSync(out).length) throw new Error("빈 폴더가 아니에요: " + out);
const at = p => new URL(encodeURI(p), import.meta.url), put = (p, s) => { mkdirSync(join(out, p, ".."), { recursive: true }); writeFileSync(join(out, p), s); };
const pages = readdirSync(at("화면/")).filter(f => /^Ayeon[A-Za-z]+\.dc\.html$/.test(f)).map(f => f.slice(0, -8));
const list = [], keep = (u, s) => list.push([u, createHash("sha1").update(s).digest("base64url").slice(0, 8)]); let size = 0; // 휴대폰에 미리 받아 둘 것 (저장.js)
for (const n of pages) { put(`p/${n}.txt`, page(n)); keep(`/${n}.dc.html`, page(n)); }
const code = Object.keys(FILES); code.forEach((k, i) => { put(`c/${i}.txt`, readFileSync(at(FILES[k]))); keep(k, readFileSync(at(FILES[k]))); });
const TYPE = { webp: "image/webp", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml", mp4: "video/mp4", webm: "video/webm", wav: "audio/wav", mp3: "audio/mpeg" }, pics = {}; let hidden = 0;
mkdirSync(join(out, "b"), { recursive: true });
for (const [id, f] of Object.entries(JSON.parse(readFileSync(at("그림/목록.json"), "utf8")))) {
  if (f.includes("허락전") && !process.argv.includes("--장비사진")) { pics[id] = null; hidden++; continue; }
  const thin = f.replace(/^그림\/(.+)\.png$/, "그림/가벼운/$1.webp"), src = existsSync(at(thin)) ? thin : f; // 큰 그림은 가벼운 것으로
  const ext = src.split(".").pop(); copyFileSync(at(src), join(out, "b", `${id}.${ext}`)); pics[id] = [ext, TYPE[ext]];
  // 이야기 영상, 배경음악, 장비 사진은 빼고, 켤 때 나오는 로고 영상과 소리, 산들 목소리는 넣는다
  if (!f.includes("허락전") && (!/^mp/.test(ext) || /intro\.mp4$|logo\.mp3$/.test(f) || /소리\/산들\//.test(f))) { const b = readFileSync(at(src)); keep("/_blob/" + id, b); size += b.length; }
}
const keys = Object.keys(JSON.parse(readFileSync(at("코스선.json"), "utf8"))); for (const k of keys) { const d = JSON.stringify(await rideData(k)); put(`r/${k}.json`, d); keep("/api/ride?k=" + k, d); keep("/api/rests?k=" + k, JSON.stringify(rests(k))); }
put("demo.txt", readFileSync(at("시연.html"))); keep("/", readFileSync(at("시연.html")));
put(`c/${code.push("/sw.js") - 1}.txt`, `const LIST = ${JSON.stringify(list)};\n` + readFileSync(at("저장.js"), "utf8"));
const control = await makeApi()["GET /api/control"](), all = (await loadData()).산, places = Object.fromEntries(Object.entries(all).map(([n, p]) => [n, [p.lat, p.lon]]));
if (control.코스.some(c => c.가상) || control.특보?.가상) throw new Error("가상 통제가 켜져 있어요");
const brain = await bundleAI();
put("_worker.js", `${brain.js}
const site = (() => { // AI 코드와 이름이 겹치지 않게 따로 감싼다
const PAGES = ${JSON.stringify(pages)}, CODE = ${JSON.stringify(code)}, PICS = ${JSON.stringify(pics)}, KEYS = ${JSON.stringify(keys)}, PLACES = ${JSON.stringify(places)}, CONTROL = ${JSON.stringify(control)}, RESTS = ${JSON.stringify(Object.fromEntries(keys.map(k => [k, rests(k)])))};
${readFileSync(at("배포서버.js"), "utf8").replace("export default {", "return {")}
})();
export default site;`);
console.log(`화면 ${pages.length} · 코스 ${keys.length} · 그림 ${Object.keys(pics).length - hidden} · 뺀 사진 ${hidden} · 미리 받기 ${list.length}개(그림과 소리 ${(size / 1e6).toFixed(1)}MB)`);
