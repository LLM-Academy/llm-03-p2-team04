// 부싼 앱 서버. 사용법은 README.md
import { createServer } from "node:http";
import { createServer as createTls } from "node:https";
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { networkInterfaces, tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import * as a from "../Agent/추천_에이전트/agent.mjs";
import * as m from "../Agent/추천_에이전트/맞춤.mjs";
import { cleanWalk, walking, MODE_Q } from "../Agent/추천_에이전트/걷기.mjs";
import { readAnswer } from "../Agent/동행코치/answer.mjs";
import { answer as askSandeul } from "../Agent/질문답변_에이전트/agent.mjs";
import { loadRests, settings } from "../데이터베이스/db.mjs";
import { loadData, moveRecord } from "../데이터베이스/구간안내_261229_V0.2.mjs";
import { withBranches, lineOf } from "../Agent/추천_에이전트/갈림길.mjs";
import { usesApi } from "../Agent/ai.mjs";
import { readAlerts, keeper, withTexts } from "../Agent/통제확인_에이전트/긴급.mjs";
import { officesOf } from "../Agent/통제확인_에이전트/주기.mjs";
import { controlNotice } from "../Agent/통제확인_에이전트/주의.mjs";

const file = p => new URL(encodeURI(p), import.meta.url);
const TYPE = { html: "text/html; charset=utf-8", mjs: "text/javascript; charset=utf-8", webp: "image/webp" };
const STATIC = { "/": "index.html", "/coach.mjs": "../Agent/동행코치/coach.mjs", "/guide.mjs": "../Agent/동행코치/구간안내코치_261229_V0.2.mjs", "/runner.mjs": "../Agent/동행코치/가상러너.mjs", "/place.mjs": "../Agent/동행코치/위치.mjs", "/detour.mjs": "../Agent/동행코치/새길.mjs", "/watch.mjs": "../Agent/동행코치/워치.mjs", "/height.mjs": "고도.mjs", "/near.mjs": "가까운산.mjs", "/record.mjs": "기록저장.mjs", "/control-notice.mjs": "../Agent/통제확인_에이전트/주의.mjs" };
for (const n of ["산들", "로고", "배지", "장산", "운봉산", "황령산", "일광산", "구봉산"]) STATIC[`/그림/${n}.webp`] = `그림/${n}.webp`;

// ---------- 날씨 (코드) ----------
const cache = new Map();
export async function weather(산, get = fetch) {
  const { 산: places } = await loadData(); // 팀의 산 좌표만 쓴다. 사용자의 위치는 쓰지 않는다
  if (!Object.hasOwn(places, 산 ?? "")) throw new Bad("모르는 산");
  const p = places[산];
  const old = cache.get(산);
  if (old && Date.now() - old.at < 30 * 60e3) return old.data;
  const r = await get(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&daily=temperature_2m_min,temperature_2m_max,precipitation_probability_max,wind_speed_10m_max,sunset&wind_speed_unit=ms&timezone=Asia%2FSeoul&forecast_days=2`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error("날씨 " + r.status);
  const d = (await r.json()).daily;
  const data = { 불러온시각: new Date().toISOString(), 날: d.time.map((t, i) => ({ 날짜: t, 최저: d.temperature_2m_min[i], 최고: d.temperature_2m_max[i], 비: d.precipitation_probability_max[i], 바람: d.wind_speed_10m_max[i], 일몰: d.sunset[i].slice(11) })) };
  for (const x of data.날) if (Object.values(x).some(v => v === null || v === undefined)) throw new Error("날씨 값이 비어 있음");
  cache.set(산, { at: Date.now(), data });
  return data;
}

// ---------- 갑작스러운 통제에 대비 (코드) ----------
const alertsNow = keeper(() => { const s = settings(); return readAlerts(s.gov, { safety: s.safety }); });
const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date());

// ---------- 요청 처리 ----------
class Bad extends Error {}
// 화면에 필요한 값만 보낸다.
const card = (r, segments, demo) => {
  const v = r.course, base = v.base ?? v.id;
  return { id: base, name: v.name, mountain: v.mountain, areas: a.areasOf(base), km: v.km, up: v.up, grade: v.grade, steep: v.steep, minutes: a.round30(v.minutes), from: v.from, fromM: v.fromM, to: v.to, toM: v.toM, careful: v.careful,
    last: v.last ?? segments[base].length, total: segments[base].length, back: v.back ?? false, change: v.change ?? null, rests: ON.쉬어갈곳 ? m.restsOn(v, loadRests()) : [], on: today(), checked: v.extra === "갈림길" ? null : v.checked ?? null, control: v.extra === "갈림길" ? "갈림길 통제는 별도 확인 전" : v.control ?? null, status: v.extra === "갈림길" ? "확인 전" : v.state ?? "확인 전", 통제주의: controlNotice(demo), offices: officesOf(a.parentOf(base)), loop: v.loop ?? false, extra: v.extra ?? null, reason: r.reason, by: r.by };
};
export async function recommend(body, { ask = a.askClaude, control, alerts = alertsNow } = {}) {
  if (String(body.부탁 ?? "").length > 300) throw new Bad("바라는 점은 300자까지 입력해 줘.");
  const i = a.cleanConditions(body.조건 ?? {}), q = body.방식 === true && !i.mode ? MODE_Q : a.nextQuestion(i); // 방식: 뛸지 걸을지를 먼저 고르는 화면만 보낸다
  if (q) return { 질문: q, 조건: i };
  // 갈림길 코스는 그것을 그릴 수 있는 화면이 청할 때만 넣는다. 기록은 늘 읽을 수 있게 구간은 모두 둔다
  const known = await loadData(), full = withBranches(known), data = body.갈림길 === true && ON.갈림길 ? full : { ...full, 코스: known.코스 }, courses = data.코스, segments = data.구간, demo = body.시연 === true;
  const 긴급 = demo ? null : await alerts();
  if (긴급?.멈춤) return { 조건: i, 시연: demo, 종류: "멈춤", 코스: [], 뺀코스: [], 긴급 }; // 태풍 · 호우 특보 중에는 고르지 않는다
  // 사용자 쪽 값이라 모양을 다시 확인한다. 하나 또는 최근 것부터 적은 목록(5개까지)을 받는다
  const readOne = b => {
    if (!b || typeof b !== "object") throw new Bad("기록을 읽지 못함");
    if (!Object.hasOwn(segments, b.코스 ?? "")) throw new Bad("모르는 코스");
    const said = { 좋았음: typeof b.좋았음 === "boolean" ? b.좋았음 : null, 중단: b.중단 === true, 까닭: m.WHY.filter(x => Array.isArray(b.까닭) && b.까닭.includes(x)), 돌아온_km: b.돌아온_km > 0 && b.돌아온_km < 100 ? +b.돌아온_km : null, 다음: ["less", "same", "more", "stop"].includes(b.다음) ? b.다음 : null, 다침: b.다침 === true };
    try { b = moveRecord(b, segments); } catch (e) { throw new Bad(e.message); } // 예전 구간 번호로 남은 기록을 새 번호로 바꾼다
    const one = { 코스: b.코스, 느낌: b.느낌, ...said, 힘든구간: b.힘든구간 ?? null, 조건: walking(b.조건) ? { mode: "walk", walk_min: cleanWalk(b.조건).walk_min ?? null } : { run_km: a.cleanConditions(b.조건 ?? {}).run_km ?? i.run_km }, 마지막구간: b.마지막구간, 왕복: b.왕복, 분: b.분, ...(Array.isArray(b.구간별) && b.구간별.length && { 구간별: b.구간별.slice(0, 40).map(l => ({ 구간: l?.구간, 방향: l?.방향, 분: l?.분 })) }) };
    try { m.readRecord(one, segments); } catch (e) { throw new Bad(e.message); }
    return one;
  };
  // 가장 최근 기록이 틀리면 알리고, 그 전 기록이 틀리면 그것만 뺀다
  const record = [body.기록 ?? []].flat().slice(0, 5).flatMap((b, n) => { try { return [readOne(b)]; } catch (e) { if (!n) throw e; return []; } });
  const key = (id, last, back) => `${id}#${last}#${back === true}`, before = new Set((Array.isArray(body.보인코스) ? body.보인코스 : []).slice(0, 12).map(x => key(x?.코스, x?.마지막구간, x?.왕복)));
  const r = await m.personal(i, { courses, segments, control: demo ? () => ({ ok: true, day: null }) : withTexts(control ?? data.통제, 긴급, a.areasOf), record, wish: String(body.부탁 ?? "").slice(0, 300), rests: ON.쉬어갈곳 ? loadRests() : [], near: body.가까운순, seen: before, ask });
  // 바꿔 달라고 했는데 같은 코스만 나오면 그렇다고 말한다. 못 알아들은 것처럼 보이지 않게 한다
  if (before.size && r.answers.length && r.answers.every(({ course: v }) => before.has(key(v.base ?? v.id, v.last ?? segments[v.base ?? v.id].length, v.back)))) r.안내 = [r.안내, "바뀐 조건으로 다시 봤는데, 지금은 같은 코스가 가장 잘 맞아."].filter(Boolean).join(" ");
  return { 조건: { ...i, ...a.cleanPlaces(r.조건 ?? i), 바람: a.cleanPrefs((r.조건 ?? i).바람) }, 안내: r.안내 ?? null, 시연: demo, 긴급, 종류: r.kind, 코스: r.answers.map(x => card(x, segments, demo)), 뺀코스: r.all.filter(c => c.drop && !c.extra).map(c => ({ name: c.name, mountain: c.mountain, why: c.drop })) };
}
// 자유 질문. 다른 코스를 바라면 말한 지역을 조건에 담아 돌려준다. 질문은 저장하지 않는다.
export async function question(b, { ask = a.askClaude, alerts = alertsNow } = {}) {
  const q = String(b.질문 ?? "").trim(); if (!q) throw new Bad("질문이 비어 있음"); if (q.length > 300) throw new Bad("질문은 300자까지 입력해 줘.");
  const plain = await loadData(), all = withBranches(plain), has = (Array.isArray(b.코스들) ? b.코스들 : []).some(x => !plain.코스.some(c => c.id === x?.코스)), known = has ? all : plain, 긴급 = b.시연 === true ? null : await alerts();
  const r = await askSandeul(q, { data: { ...known, 통제: withTexts(known.통제, 긴급, a.areasOf) }, picks: b.코스들, rests: ON.쉬어갈곳 ? loadRests() : [], history: b.앞대화, demo: b.시연 === true, onTrail: b.산길 === true, ask });
  if (r.rejected) console.error("답변 검사에 걸림");
  const out = { 종류: r.kind, 답: r.text, 쓴쪽: r.by };
  if (r.controlCourse) out.통제공지 = officesOf(a.parentOf(r.controlCourse));
  if (r.kind === "change") try {
    const names = (Array.isArray(b.코스들) ? b.코스들 : []).map(x => String(x?.코스 ?? "")), known = a.cleanConditions(b.조건 ?? {});
    const { 그만, ...c } = await a.understand(q, known, null, ask, { 다녀온산: b.다녀온산, 보이는코스: all.코스.filter(x => names.includes(x.id)).map(x => x.name), 앞대화: b.앞대화, 방식: Boolean(known.mode) });
    // "더 쉬운 데"는 지금 보이는 코스와 견준다. 여럿이면 가장 쉬운(또는 가장 힘든) 것이 기준이다
    const d0 = all, shown = (Array.isArray(b.코스들) ? b.코스들 : []).slice(0, 3).flatMap(p => { const x = d0.코스.find(k => k.id === p?.코스); return x ? m.variants(x, d0.구간[x.id]).filter(v => v.last === p.마지막구간 && v.back === (p.왕복 === true)) : []; });
    const up = c.바람.some(p => p === "harder" || p === "longer"), edge = f => (up ? Math.max : Math.min)(...shown.map(f)); if (shown.length) c.기준 = { effort: edge(v => v.effort), km: edge(v => v.km) };
    const like = c.바람.map(p => a.PREFS[p]).join(", ");
    const out1 = [...c.been, ...c.avoid], where = [c.want.length && `${c.want.join(", ")} 쪽으로`, out1.length && `${out1.join(", ")}은 빼고`.replace(/([가-힣])은 빼고$/, (_, l) => l + ((l.charCodeAt(0) - 44032) % 28 ? "은" : "는") + " 빼고")].filter(Boolean).join(" ");
    out.조건 = c; if (where || like) out.답 = `알겠어. ${[where, like && `${like}로`].filter(Boolean).join(" ")} 다시 찾아볼까?`;
    else if (c.mode !== known.mode) out.답 = `알겠어. 이번엔 ${walking(c) ? "걷는" : "뛰는"} 걸로 다시 찾아볼까?`;
    else if (c.maybe.length) out.답 = `${c.maybe.join(", ")}도 후보로 볼까? 조건 화면에서 고르면 그쪽으로 찾아볼게.`; // 알아들은 뜻을 코드가 다시 말해 준다
  } catch {}
  return out;
}
// 팀이 정하면 켜는 기능. 켜기.json의 false를 true로 바꾼다.
const ON = JSON.parse(readFileSync(file("켜기.json"), "utf8"));
// 휴대폰이 기록을 직접 넣을 주소와 공개 키. 꺼져 있거나 공개 키가 아니면 주지 않는다.
export function recordSettings(on = ON.기록저장, set = settings()) {
  const role = k => { try { return JSON.parse(Buffer.from(k.split(".")[1], "base64url")).role; } catch { return null; } };
  if (on !== true || !set.url || !(set.read?.startsWith("sb_publishable_") || role(set.read ?? "") === "anon")) return null;
  return { url: set.url, key: set.read, ids: Object.fromEntries(JSON.parse(readFileSync(file("../Agent/통제확인_에이전트/코스.json"), "utf8")).map(c => [c.이름, c.id])) };
}
// 코스 선과 그 둘레의 길(OpenStreetMap). 실제 위치로 코스를 따라갈 때만 받는다.
let TRAILS = null;
export function trail(name) {
  TRAILS ??= JSON.parse(readFileSync(file("../Agent/동행코치/길자료.json"), "utf8"));
  const extra = lineOf(name ?? "", TRAILS.코스); if (extra) return { 출처: TRAILS.출처, ...extra };
  if (!Object.hasOwn(TRAILS.코스, name ?? "")) throw new Bad("모르는 코스");
  return { 출처: TRAILS.출처, ...TRAILS.코스[name] };
}
export const routes = {
  "GET /api/data": async () => { const d = await loadData(); return { 이야기: d.이야기, 규칙: d.규칙, 콘텐츠: d.콘텐츠, 주의: d.주의, 쉬어갈곳: ON.쉬어갈곳 ? loadRests() : [], 기록저장: recordSettings(), 산좌표: d.산, 지역: Object.fromEntries(d.코스.map(c => [c.mountain, a.areasOf(c.id)])), 코스: d.코스.map(c => ({ name: c.name, km: c.km, up: c.up })), 구간: withBranches(d).구간 }; },
  "GET /api/alert": () => alertsNow(),
  "GET /api/trail": (_, q) => trail(q.get("코스")),
  "GET /api/weather": (_, q) => weather(q.get("산")),
  "POST /api/understand": async b => { const 문장 = String(b.문장 ?? ""); if (문장.length > 500) throw new Bad("조건은 500자까지 입력해 줘."); const c = await a.understand(문장, a.cleanConditions(b.조건 ?? {}), a.nextQuestion(a.cleanConditions(b.조건 ?? {})) && b.질문 ? String(b.질문).slice(0, 100) : null, a.askClaude, { 다녀온산: b.다녀온산, 방식: b.방식 === true }); if (c.그만) return { 그만: true, 답: "알겠어. 억지로 고르지 않을게. 다시 가고 싶을 때 불러 줘." }; return { 조건: c, 질문: b.방식 === true && !c.mode ? MODE_Q : a.nextQuestion(c) }; },
  "POST /api/recommend": b => recommend(b),
  "POST /api/answer": b => readAnswer(b.대답),
  "POST /api/ask": b => question(b),
  "POST /api/words": async b => { const { 느낌, 좋았음, 다음, 중단, 까닭, 다침 } = await m.readWords(String(b.말 ?? "")); return { 느낌, 좋았음, 다음, 중단, 까닭, 다침 }; },
};
// 배포했을 때 AI 비용이 넘치지 않게 요청 수를 센다. 서버를 다시 켜면 0부터 센다.
export function limiter({ perPerson = 20, perDay = 300, now = Date.now } = {}) {
  let day = "", all = 0, people = new Map();
  return who => {
    const t = now(), d = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(t);
    if (d !== day) { day = d; all = 0; people = new Map(); }
    const recent = (people.get(who) ?? []).filter(x => t - x < 600e3);
    if (all >= perDay) return "오늘은 많이들 찾아와서 여기까지야. 내일 다시 와 줘.";
    if (recent.length >= perPerson) return "잠깐 쉬었다가 10분 뒤에 다시 해 줘.";
    all++; people.set(who, [...recent, t]); return null;
  };
}
// 맨 뒤 주소만 믿는다. 앞쪽은 보낸 사람이 마음대로 적을 수 있다.
const visitor = req => String(req.headers["x-forwarded-for"] ?? "").split(",").at(-1).trim() || req.socket.remoteAddress;
let busy = 0;
// 배포: { hosts: 허용할 주소 목록, limit: limiter() }
export function app(key = null, tls = null, deploy = null) {
  const make = tls ? f => createTls(tls, f) : createServer;
  return make(async (req, res) => {
    const send = (code, body, type = "application/json; charset=utf-8", more = {}) => { res.writeHead(code, { "content-type": type, "cache-control": "no-store", "x-content-type-options": "nosniff", ...more }); res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
    let counted = false;
    try {
      const url = new URL(req.url, "http://x"), path = decodeURIComponent(url.pathname);
      if (deploy && path === "/healthz") return send(200, "ok", "text/plain");
      if (deploy) { if (!deploy.hosts.includes((req.headers.host ?? "").toLowerCase())) return send(403, "막힌 주소", "text/plain; charset=utf-8"); }
      else if (key) { // 휴대폰으로 열 때는 열쇠가 든 주소로 들어온 사람만 쓴다
        if (url.searchParams.get("key") === key) return send(302, "", "text/plain", { location: "/", "set-cookie": `key=${key}; HttpOnly; SameSite=Strict; Path=/${tls ? "; Secure" : ""}` });
        if (!(req.headers.cookie ?? "").split(/;\s*/).includes(`key=${key}`)) return send(403, "서버 창에 나온 주소로 들어와 주세요.", "text/plain; charset=utf-8");
      } else if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? "")) return send(403, "막힌 주소", "text/plain; charset=utf-8");
      if (req.method === "GET" && Object.hasOwn(STATIC, path)) { const f = STATIC[path]; return existsSync(file(f)) ? send(200, readFileSync(file(f)), TYPE[f.split(".").pop()]) : send(404, {}); }
      const run = routes[`${req.method} ${path}`];
      if (!run) return send(404, { 오류: "없는 주소" });
      let body = {};
      if (req.method === "POST") {
        if (!/^application\/json/.test(req.headers["content-type"] ?? "")) return send(415, { 오류: "JSON만 받음" });
        let text = ""; for await (const c of req) { text += c; if (text.length > 20000) return send(413, { 오류: "너무 김" }); }
        try { body = JSON.parse(text); } catch { throw new Bad("JSON이 아님"); }
        if (!body || typeof body !== "object") throw new Bad("JSON이 아님");
        const stop = deploy?.limit(visitor(req)); if (stop) return send(429, { 오류: stop });
        if (busy >= 4) return send(503, { 오류: "잠깐 붐벼. 조금 뒤에 다시 해 줘." });
        busy++; counted = true;
      }
      send(200, await run(body, url.searchParams));
    } catch (e) {
      if (!(e instanceof Bad)) console.error(new Date().toLocaleTimeString("ko-KR"), e.message);
      if (!res.headersSent) send(e instanceof Bad ? 400 : 502, { 오류: e.message });
    } finally { if (counted) busy--; }
  });
}
// 휴대폰 브라우저는 https에서만 위치를 준다. 켤 때마다 임시 인증서를 만들고 파일은 바로 지운다.
export function tempCert(ips) {
  const dir = mkdtempSync(join(tmpdir(), "bussan-")), k = join(dir, "k.pem"), c = join(dir, "c.pem");
  try {
    for (const bin of ["openssl", ...["ucrt64", "mingw64", "usr"].map(d => `C:/Program Files/Git/${d}/bin/openssl.exe`)]) try {
      execFileSync(bin, ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "7", "-subj", "/CN=bussan-test", "-addext", "subjectAltName=DNS:localhost," + ["127.0.0.1", ...ips].map(i => "IP:" + i).join(","), "-keyout", k, "-out", c], { stdio: "ignore" });
      return { key: readFileSync(k), cert: readFileSync(c) };
    } catch {}
    return null;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const open = process.argv.includes("--배포"), hosts = (process.env.BUSSAN_HOST ?? "").toLowerCase().split(",").map(s => s.trim()).filter(Boolean), num = (v, d) => +v > 0 ? +v : d;
  if (open && !hosts.length) { console.error("배포하려면 BUSSAN_HOST에 앱 주소를 넣는다. 예: BUSSAN_HOST=bussan.example.com"); process.exit(1); }
  if (open && !usesApi()) console.error("ANTHROPIC_API_KEY가 없다. 이 서버에 Claude Code 로그인도 없으면 AI 없이 직접 고르기와 준비된 문장으로만 돌아간다.");
  const deploy = open ? { hosts, limit: limiter({ perPerson: num(process.env.BUSSAN_PERSON_LIMIT, 20), perDay: num(process.env.BUSSAN_DAY_LIMIT, 300) }) } : null;
  const phone = !open && process.argv.includes("--폰"), port = +(process.env.PORT ?? 4173), key = phone ? randomBytes(9).toString("base64url") : null;
  const ips = Object.values(networkInterfaces()).flat().filter(n => n.family === "IPv4" && !n.internal).map(n => n.address), tls = phone ? tempCert(ips) : null, http = tls ? "https" : "http";
  app(key, tls, deploy).listen(port, phone || open ? "0.0.0.0" : "127.0.0.1", () => {
    loadData().then(d => console.log("자료 읽은 곳:", d.읽은곳));
    console.log(`이 컴퓨터: ${http}://localhost:${port}/${key ? "?key=" + key : ""}`);
    if (phone) for (const ip of ips) console.log(`같은 와이파이의 휴대폰: ${http}://${ip}:${port}/?key=${key}`);
    if (phone) console.log(tls ? "인증서 경고가 나오면 이 컴퓨터의 주소가 맞는지 보고 계속 들어간다. 직접 만든 임시 인증서라서 나온다." : "openssl이 없어 http로 열었다. 휴대폰에서 위치 연습은 되지 않는다.");
  });
}
