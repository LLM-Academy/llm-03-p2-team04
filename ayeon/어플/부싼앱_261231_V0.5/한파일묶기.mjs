// 앱 전체를 html 파일 하나로 묶는다: node 한파일묶기.mjs 나갈파일.html
// 팀원은 받은 파일을 크롬에서 두 번 누르면 된다. AI는 없고(규칙으로 답함) 허락 전 장비 사진은 '사진 준비 중'으로 나온다. 발표용은 뒤에 --장비사진 을 붙이면 사진도 들어간다.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { page, makeApi, rideData, rests, FILES } from "./server.mjs";
import { loadData } from "../../../donghee/데이터베이스/구간안내_261229_V0.2.mjs";

const out = process.argv[2]; if (!out) throw new Error("만들 파일 이름을 적어 주세요");
const at = p => new URL(encodeURI(p), import.meta.url), text = p => readFileSync(at(p), "utf8"), json = v => JSON.stringify(v).replace(/</g, "\\u003c");
const TYPE = { webp: "image/webp", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml", mp4: "video/mp4", webm: "video/webm", wav: "audio/wav", mp3: "audio/mpeg" };
const pages = Object.fromEntries(readdirSync(at("화면/")).filter(f => /^Ayeon[A-Za-z]+\.dc\.html$/.test(f)).map(f => f.slice(0, -8)).map(n => [n, page(n)]));
const code = Object.fromEntries(Object.keys(FILES).map(k => [k, readFileSync(at(FILES[k]), "utf8")]));
const pics = []; let hidden = 0;
for (const [id, f] of Object.entries(JSON.parse(text("그림/목록.json")))) {
  if (f.includes("허락전") && !process.argv.includes("--장비사진")) { hidden++; continue; }
  const thin = f.replace(/^그림\/(.+)\.png$/, "그림/가벼운/$1.webp"), src = existsSync(at(thin)) ? thin : f;
  pics.push(`<script type="text/plain" data-b="${id}" data-t="${TYPE[src.split(".").pop()]}">${readFileSync(at(src)).toString("base64")}</script>`);
}
const keys = Object.keys(JSON.parse(text("코스선.json"))), all = (await loadData()).산, control = await makeApi()["GET /api/control"]();
if (control.코스.some(c => c.가상) || control.특보?.가상) throw new Error("가상 통제가 켜져 있어요");
const data = { ride: Object.fromEntries(await Promise.all(keys.map(async k => [k, await rideData(k)]))), rests: Object.fromEntries(keys.map(k => [k, rests(k)])), control, places: Object.fromEntries(Object.entries(all).map(([n, p]) => [n, [p.lat, p.lon]])) };

function boot(pages, code, data) {
  const made = {}, blob = (s, t) => URL.createObjectURL(new Blob([s], { type: t }));
  const BLANK = blob('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice"><rect width="400" height="500" fill="#c9e5dd"/><text x="200" y="256" text-anchor="middle" font-family="sans-serif" font-size="20" font-weight="700" fill="#2f6b61">사진 준비 중</text></svg>', "image/svg+xml");
  const pic = window.bussanPack = id => made[id] ??= (() => { const s = document.querySelector(`script[data-b="${id}"]`); if (!s) return BLANK; const b = atob(s.textContent), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return blob(a, s.dataset.t); })();
  // 서로 부르는 코드 파일을 순서대로 blob 주소로 바꾼다
  const mods = {}, mod = k => mods[k] ??= blob(code[k].replace(/(from\s+|import\()"([./][^"]+)"/g, (m, a, p) => { const q = p.startsWith("./") ? k.replace(/[^/]+$/, "") + p.slice(2) : p; return code[q] ? `${a}"${mod(q)}"` : m; }), "text/javascript");
  const none = () => Promise.reject(new Error("이 파일에는 AI가 없어."));
  window.bussanOff = {
    mod, post: none,
    get: async p => {
      const [name, q] = p.split("?"), v = decodeURIComponent((q ?? "").split("=")[1] ?? "");
      if (name === "control") return data.control;
      if (name === "ride" || name === "rests") { if (!data[name][v]) throw new Error("모르는 코스"); return structuredClone(data[name][v]); }
      if (name !== "weather" || !data.places[v]) throw new Error("없는 주소");
      const [lat, lon] = data.places[v], r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_min,temperature_2m_max,precipitation_probability_max,wind_speed_10m_max,sunset&wind_speed_unit=ms&timezone=Asia%2FSeoul&forecast_days=2`, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) throw new Error("날씨"); const d = (await r.json()).daily;
      return { 불러온시각: new Date().toISOString(), 날: d.time.map((t, i) => ({ 날짜: t, 최저: d.temperature_2m_min[i], 최고: d.temperature_2m_max[i], 비: d.precipitation_probability_max[i], 바람: d.wind_speed_10m_max[i], 일몰: d.sunset[i].slice(11) })) };
    },
  };
  // 화면 옮기기: 주소 대신 글을 바꿔 끼운다
  const HOOK = '<script>window.bussanOff=parent.bussanOff;window.bussanPath=parent.bussanNow;addEventListener("click",e=>{const a=e.target.closest&&e.target.closest("a[href]"),m=a&&a.getAttribute("href").match(/(Ayeon[A-Za-z]+)\\.dc\\.html/);if(m){e.preventDefault();setTimeout(()=>parent.bussanGo(m[1]),0)}})<\/script>';
  window.bussanGo = n => {
    if (!pages[n]) return; window.bussanNow = `/${n}.dc.html`;
    document.querySelector("iframe").srcdoc = pages[n].replace("<head>", () => "<head>" + HOOK).replace(/(src=")\.?(\/(?:support|sound|solid|move)\.js)"/g, (m, a, k) => `${a}${mod(k)}"`).replace(/\/_blob\/(\w+)/g, (m, id) => pic(id));
  };
}
let html = text("시연.html").replace('<script src="/sound.js"></script>', () => `<script>${code["/sound.js"].replace(/<\/script/g, "<\\/script")}</script>`)
  .replace('src="/AyeonIntro.dc.html" ', "");
html = html.replace('<script type="module">\nimport { pad } from "/keys.mjs";', () => `${pics.join("\n")}\n<script>(${boot})(${json(pages)}, ${json(code)}, ${json(data)});</script>\n<script type="module">\nconst { pad } = await import(window.bussanOff.mod("/keys.mjs")); setTimeout(() => window.bussanGo("AyeonIntro"), 0);`);
if (/src="\/|from "\//.test(html.replace(/<script>\(function boot[\s\S]*?<\/script>/, "").replace(/<script type="text\/plain"[\s\S]*?<\/script>/g, ""))) throw new Error("바깥을 부르는 주소가 남았어요");
writeFileSync(out, html); console.log(`${(Buffer.byteLength(html) / 1e6).toFixed(1)}MB · 화면 ${Object.keys(pages).length} · 그림과 소리 ${pics.length} · 뺀 사진 ${hidden}`);
