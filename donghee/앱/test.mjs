import { test } from "node:test";
import assert from "node:assert/strict";
import { app, recommend, weather, tempCert, limiter, recordSettings, trail, routes } from "./server.mjs";
import { toLine, startAt } from "../Agent/동행코치/위치.mjs";
import { recordStore, newId } from "./기록저장.mjs";
import { fromFiles } from "../데이터베이스/db.mjs";
import { loadStories, WHO } from "./이야기.mjs";
import { profile, vertical, heightAt } from "./고도.mjs";
import { readFileSync } from "node:fs";
import { loadSegments, variants } from "../Agent/추천_에이전트/맞춤.mjs";
import { loadCourses, ACT } from "../Agent/추천_에이전트/agent.mjs";

process.env.BUSSAN_DB = "끔"; // 시험은 인터넷을 쓰지 않는다
const me = { experience: "first", run_km: 5, time_min: null }, off = async () => { throw new Error("멈춤"); };
test("이야기 5편을 빠짐없이 읽는다", () => {
  const all = loadStories(); assert.equal(Object.keys(all).length, 5);
  for (const [산, s] of Object.entries(all)) {
    assert.equal(s.guesses.length, 3); for (const g of s.guesses) assert.ok(g.pick && g.reply && /내 추측은/.test(g.after), 산);
    const text = [...s.intro, ...s.outro, ...s.reveal, ...s.replay, ...s.finish, ...s.early];
    assert.ok(s.intro.length > 8 && s.reveal.length > 5 && s.replay.length && s.finish.length && s.early.length && s.sources.length, 산);
    for (const l of text) { assert.ok(["", "나", "산들", WHO[산], ...(산 === "구봉산" ? ["바위"] : [])].includes(l.who), `${산}: ${l.who}`); assert.doesNotMatch(l.text, /\*\*|📖|📜|추측이 맞으면|\]\(/u, 산); }
    assert.ok([...s.intro, ...s.reveal].some(l => l.told), "전해지는 내용 표시"); assert.match(s.riddle, /\?$/);
  }
});
test("수직 정보: 구간표의 높이와 맞고, 왕복이면 오르막과 내리막이 같다", () => {
  const S = loadSegments();
  assert.deepEqual(vertical(S["일광산 2번"], 4, false, 324), { km: 4.15, up: 324, down: 275, low: 48, high: 358 });
  for (const c of loadCourses()) for (const v of variants(c, S[c.id])) {
    const t = vertical(S[c.id], v.last, v.back, v.up), p = profile(S[c.id], v.last, v.back);
    assert.ok(Math.abs(p.at(-1).km - v.km) < 0.02, v.key); assert.ok(t.low < t.high && t.down >= 0, v.key); assert.ok(p.every((q, i) => !i || q.km >= p[i - 1].km), v.key);
    if (v.back) { assert.equal(t.down, t.up); assert.equal(p[0].h, p.at(-1).h); assert.equal(vertical(S[c.id], v.last, true).up, v.up, "추천 코드와 같은 오르막"); }
  }
  const p = profile(S["일광산 2번"]); assert.equal(heightAt(p, 0), 48); assert.equal(heightAt(p, 3.04), 358); assert.equal(heightAt(p, 99), 97);
  assert.equal(vertical(S["운봉산 둘레길"]).up, null, "모르는 구간이 있으면 지어내지 않는다");
});
test("산길 알기: 글마다 출처가 있다", () => {
  const { 글 } = JSON.parse(readFileSync(new URL(encodeURI("콘텐츠.json"), import.meta.url), "utf8"));
  assert.equal(new Set(글.map(g => g.id)).size, 글.length); assert.ok(글.some(g => g.id === "높이"));
  for (const g of 글) { assert.ok(g.제목 && g.한줄 && g.문단.length && g.출처.length, g.id); for (const [n, u] of g.출처) assert.ok(n && (u === null || u.startsWith("https://")), g.id); }
});
test("추천 이유와 출발 화면은 걷기나 뛰기를 제안하지 않는다", async () => {
  for (const 조건 of [me, { ...me, experience: "some", run_km: 4 }]) for (const c of (await recommend({ 조건, 시연: true }, { ask: off })).코스) assert.doesNotMatch(c.reason, ACT);
  assert.doesNotMatch(readFileSync(new URL("index.html", import.meta.url), "utf8"), /걸어도 괜찮|천천히 (가|걸)/);
});
test("통제 중이면 추천하지 않고, 확인 전이면 구청 링크와 함께 보여 준다", async () => {
  const before = () => ({ ok: true, state: "확인 전", why: "까닭", day: null }), b = await recommend({ 조건: me }, { ask: off, control: before });
  assert.ok(b.코스.length); for (const c of b.코스) { assert.equal(c.status, "확인 전"); assert.equal(c.checked, null); assert.ok(c.offices.length); assert.match(c.on, /^\d{4}-/); }
  assert.equal(b.긴급.준비, false, "키가 없으면 특보가 없다고 하지 않는다");
  const no = () => ({ ok: false, state: "통제 중", why: "통제 중" }), r = await recommend({ 조건: me }, { ask: off, control: no });
  assert.equal(r.코스.length, 0); assert.equal(r.뺀코스.length, 5);
  const d = await recommend({ 조건: me, 시연: true }, { ask: off, control: no }); assert.ok(d.코스.length); assert.equal(d.시연, true); assert.equal(d.코스[0].checked, null);
  assert.equal((await recommend({ 조건: me, 시연: "true" }, { ask: off, control: no })).코스.length, 0, "시연은 true일 때만");
});
test("모든 추천 카드의 통제 주의문구는 시연과 실제를 구별한다", async () => {
  const alerts = async () => null;
  for (const [state, day] of [["확인 전", null], ["확인됨", "2026-12-30"]]) {
    const r = await recommend({ 조건: me }, { ask: off, alerts, control: () => ({ ok: true, state, day }) });
    assert.ok(r.코스.length);
    for (const c of r.코스) { assert.match(c.통제주의, /최신 구청 공지/); assert.match(c.통제주의, /안전이 확인됐다는 뜻이 아니야/); assert.ok(c.offices.length); }
  }
  const demo = await recommend({ 조건: me, 시연: true }, { ask: off, alerts });
  assert.ok(demo.코스.length); assert.ok(demo.코스.every(c => /시연이야.*실제 통제는 확인하지 않았어/.test(c.통제주의)));
});
test("재난문자가 온 구의 코스만 뺀다", async () => {
  const 긴급 = { 준비: false, 문자준비: true, 특보: null, 산불: null, 멈춤: false, 재난문자: [{ 시각: "12-31 09:00", 구: ["기장군"], 종류: "산불", 내용: "산불 발생", 막음: true }] }, control = () => ({ ok: true, state: "확인 전", why: "까닭", day: null });
  const r = await recommend({ 조건: { experience: "some", run_km: 5 } }, { ask: off, control, alerts: async () => 긴급 });
  assert.ok(r.코스.length); assert.ok(r.코스.every(c => !c.areas.includes("기장군"))); assert.match(r.뺀코스.find(c => c.mountain === "일광산").why, /재난문자/);
});
test("태풍 · 호우 특보면 코스를 고르지 않는다", async () => {
  const 긴급 = { 준비: true, 특보: [{ 종류: "호우", 등급: "주의보" }], 산불: [], 멈춤: true, 확인시각: new Date().toISOString() }, o = { ask: () => assert.fail("AI를 부르지 않는다"), alerts: async () => 긴급 };
  const r = await recommend({ 조건: me }, o); assert.equal(r.코스.length, 0); assert.equal(r.종류, "멈춤"); assert.deepEqual(r.긴급, 긴급);
  assert.ok((await recommend({ 조건: me, 시연: true }, { ask: off, alerts: () => assert.fail("시연은 특보를 읽지 않는다") })).코스.length);
});
test("느낌만 있는 기록으로 다음 코스를 맞춘다", async () => {
  const r = await recommend({ 조건: me, 시연: true, 기록: { 코스: "일광산 2번", 느낌: "힘듦", 마지막구간: 4, 왕복: false, 분: 95 } }, { ask: off });
  assert.equal(r.종류, "기록에 맞춘 코스"); assert.ok(r.코스.length >= 1 && r.코스.length <= 3); assert.ok(r.코스[0].last <= r.코스[0].total);
  for (const 기록 of [{ 코스: "없는 코스", 느낌: "힘듦" }, { 코스: "__proto__", 느낌: "힘듦" }, { 코스: "일광산 2번", 느낌: "최고" }, { 코스: "일광산 2번", 느낌: "힘듦", 마지막구간: 99 }]) await assert.rejects(recommend({ 조건: me, 시연: true, 기록 }, { ask: off }));
});
test("구간 안내: 앱이 새 구간표를 쓰고, 예전 기록은 거리로 옮겨 읽는다", async () => {
  const { 구간 } = await (await import("./server.mjs")).routes["GET /api/data"](); assert.equal(구간["황령산 2번"].length, 12); assert.equal(구간["황령산 2번"][0].guide.추천행동, "걷기");
  const ask = 기록 => recommend({ 조건: me, 시연: true, 기록 }, { ask: off }), old = { 코스: "일광산 2번", 느낌: "힘듦", 왕복: false, 분: 95 };
  assert.deepEqual((await ask({ ...old, 마지막구간: 4 })).코스, (await ask({ ...old, 마지막구간: 5, 구간표: "V0.2" })).코스);
});
test("처음인 사람에게는 초급을 보여 준다", async () => {
  const r = await recommend({ 조건: me, 시연: true }, { ask: off }); assert.equal(r.코스[0].grade, "초급"); assert.equal(r.코스[0].back, true); assert.equal("station" in r.조건, false); assert.equal(r.코스[0].minutes % 30, 0);
  const s = await recommend({ 조건: { ...me, time_min: 30 }, 시연: true }, { ask: off }); assert.ok(s.코스.length); assert.ok(s.코스.every(c => c.minutes <= 30) || /예상 시간이/.test(s.안내));
});
test("빠진 조건은 되묻는다", async () => assert.match((await recommend({ 조건: { ...me, run_km: null } }, { ask: off })).질문, /몇 km/));
test("날씨 값이 비면 지어내지 않고 실패한다", async () => {
  assert.equal(Object.keys(fromFiles().산).length, 5);
  const daily = { time: ["2026-12-28"], temperature_2m_min: [1], temperature_2m_max: [5], precipitation_probability_max: [null], wind_speed_10m_max: [2], sunset: ["2026-12-28T17:18"] };
  await assert.rejects(weather("장산", async () => ({ ok: true, json: async () => ({ daily }) }))); await assert.rejects(weather("한라산"));
});
const serve = async (key, f) => { const s = app(key).listen(0, "127.0.0.1"); await new Promise(r => s.once("listening", r)); try { await f(`http://127.0.0.1:${s.address().port}`); } finally { s.closeAllConnections(); s.close(); } };
test("서버: 정해 둔 파일만 주고 이상한 요청을 막는다", () => serve(null, async u => {
  for (const p of ["/", "/coach.mjs", "/guide.mjs", "/runner.mjs", "/place.mjs", "/detour.mjs", "/watch.mjs", "/height.mjs", "/record.mjs", "/control-notice.mjs", "/그림/산들.webp", "/api/data", "/api/alert"]) assert.equal((await fetch(u + p)).status, 200, p);
  for (const p of ["/server.mjs", "/..%2f..%2fCLAUDE.md", "/api/none", "/__proto__"]) assert.equal((await fetch(u + p)).status, 404, p);
  assert.equal((await fetch(u + "/api/recommend", { method: "POST", body: "{}" })).status, 415);
  assert.equal((await fetch(u + "/api/recommend", { method: "POST", headers: { "content-type": "application/json" }, body: "null" })).status, 400);
}));
test("코스 선과 둘레의 길을 준다", () => serve(null, async u => {
  for (const c of loadCourses()) { const r = await (await fetch(u + "/api/trail?" + new URLSearchParams({ 코스: c.id }))).json(); assert.ok(r.선.length > 100 && r.이음.length > 1000, c.id); assert.match(r.출처, /OpenStreetMap/); }
  assert.equal((await fetch(u + "/api/trail?" + new URLSearchParams({ 코스: "한라산" }))).status, 400);
}));
test("휴대폰용 주소는 열쇠가 있어야 열린다", () => serve("abc", async u => {
  assert.equal((await fetch(u + "/")).status, 403); assert.equal((await fetch(u + "/?key=x")).status, 403);
  const r = await fetch(u + "/?key=abc", { redirect: "manual" }); assert.equal(r.status, 302);
  assert.equal((await fetch(u + "/", { headers: { cookie: r.headers.get("set-cookie").split(";")[0] } })).status, 200);
}));
test("휴대폰용 임시 인증서로 https가 열린다", async t => {
  const tls = tempCert(["192.0.2.1"]); if (!tls) return t.skip("openssl 없음");
  const { get } = await import("node:https"), s = app("abc", tls).listen(0, "127.0.0.1"); await new Promise(r => s.once("listening", r));
  try { // 이 시험에서만 방금 만든 인증서를 믿는다
    const r = await new Promise((ok, no) => get({ host: "127.0.0.1", port: s.address().port, path: "/?key=abc", ca: tls.cert }, x => { x.resume(); ok(x); }).on("error", no));
    assert.equal(r.statusCode, 302); assert.match(r.headers["set-cookie"][0], /Secure/);
  } finally { s.closeAllConnections(); s.close(); }
});
test("배포: 정한 주소만 열고, 많이 부르면 막는다", async () => {
  const { request } = await import("node:http"), s = app(null, null, { hosts: ["bussan.test"], limit: limiter({ perPerson: 1, perDay: 9 }) }).listen(0, "127.0.0.1"); await new Promise(r => s.once("listening", r));
  const call = (path, host, body, from = "9.9.9.9") => new Promise((ok, no) => { const q = request({ port: s.address().port, host: "127.0.0.1", path, method: body ? "POST" : "GET", headers: { host, "x-forwarded-for": "1.1.1.1, " + from, ...(body && { "content-type": "application/json" }) } }, r => { r.resume(); ok(r.statusCode); }).on("error", no); q.end(body); });
  try {
    assert.equal(await call("/", "bussan.test"), 200); assert.equal(await call("/", "evil.test"), 403); assert.equal(await call("/", "localhost"), 403); assert.equal(await call("/healthz", "x"), 200);
    const ask = '{"조건":{}}'; assert.equal(await call("/api/recommend", "bussan.test", ask), 200); assert.equal(await call("/api/recommend", "bussan.test", ask), 429); assert.equal(await call("/api/recommend", "bussan.test", ask, "8.8.8.8"), 200, "다른 사람은 막지 않는다");
  } finally { s.closeAllConnections(); s.close(); }
});
test("하루 횟수는 날이 바뀌면 다시 센다", () => {
  let t = Date.parse("2026-12-29T10:00:00+09:00"); const l = limiter({ perPerson: 2, perDay: 3, now: () => t });
  assert.deepEqual([l("a"), l("a")], [null, null]); assert.match(l("a"), /10분/); assert.equal(l("b"), null); assert.match(l("c"), /내일/); t += 864e5; assert.equal(l("a"), null);
});
// ---------- 다녀온 기록 저장 ----------
const IDS = { "일광산 2번": "IG2" }, trip = (x = {}) => ({ id: newId(), 날짜: "2026-12-29", 완주: true, 느낌: "적당", 시연: false, ...x, 맞춤: { 코스: "일광산 2번", 느낌: "적당", 조건: { run_km: 5 }, 마지막구간: 2, 왕복: true, 분: null, 구간표: "V0.2", ...x.맞춤 } });
function fake() { // 가짜 Supabase
  const calls = [], rows = new Map(), box = new Map(), state = { fail: 0, t: 0 };
  const get = async (u, o) => {
    calls.push({ u: decodeURIComponent(u), ...o }); if (state.fail) return { ok: false, status: state.fail };
    if (u.includes("/auth/")) return { ok: true, json: async () => ({ access_token: "a" + calls.length, refresh_token: "r" + calls.length, expires_in: 3600 }) };
    if (o.method === "POST") for (const r of JSON.parse(o.body)) if (!rows.has(r.기록id)) rows.set(r.기록id, r);
    if (o.method === "DELETE") rows.clear();
    return { ok: true, json: async () => [...rows.values()].reverse() };
  };
  const store = { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, v), removeItem: k => box.delete(k) };
  return { calls, rows, box, state, db: recordStore({ url: "https://x.test", key: "sb_publishable_x", ids: IDS }, { store, get, now: () => state.t }) };
}
test("기록 저장: 정한 칸만 보내고 시연과 읽을 수 없는 기록은 뺀다", async () => {
  const f = fake(), good = trip({ 이름: "비밀", 맞춤: { 분: 5000, 심박: 150, 위치: "x" } });
  await f.db.add([trip({ 시연: true }), trip({ 맞춤: { 구간표: undefined } }), { ...trip(), 맞춤: null }]); assert.equal(f.calls.length, 0, "보낼 것이 없으면 이용자도 만들지 않는다");
  await f.db.add([good]); await f.db.add([good]); assert.equal(f.rows.size, 1);
  assert.deepEqual(f.rows.get(good.id), { 기록id: good.id, 코스id: "IG2", 날짜: "2026-12-29", 완주: true, 느낌: "적당", 마지막구간: 2, 왕복: true, 분: null, 평소거리_km: 5, 구간표: "V0.2" });
  assert.match(good.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.deepEqual(await f.db.recent(), [{ 코스: "일광산 2번", 느낌: "적당", 조건: { run_km: 5 }, 마지막구간: 2, 왕복: true, 분: null, 구간표: "V0.2" }]);
  assert.equal(f.calls.filter(c => c.u.endsWith("/signup")).length, 1, "익명 로그인은 한 번");
});
test("기록 저장: 로그인을 이어 쓰고, 지우지 못하면 로그인을 버리지 않는다", async () => {
  const f = fake(); await f.db.add([trip()]); f.state.t = 3600e3; await f.db.recent(); assert.ok(f.calls.some(c => c.u.endsWith("grant_type=refresh_token")));
  f.state.fail = 500; await assert.rejects(f.db.clear()); assert.ok(f.box.has("bussan-db")); f.state.t = 7200e3; f.state.fail = 400; await assert.rejects(f.db.recent()); assert.equal(f.calls.filter(c => c.u.endsWith("/signup")).length, 1);
  f.state.fail = 0; await f.db.clear(); assert.equal(f.rows.size, 0); assert.equal(f.box.size, 0); const n = f.calls.length; assert.deepEqual(await f.db.recent(), []); await f.db.clear(); assert.equal(f.calls.length, n);
});
test("기록 저장: 켜야 나오고, 비밀 키는 휴대폰에 주지 않는다", async () => {
  const set = { url: "https://x.test", read: "sb_publishable_x" };
  assert.equal(recordSettings(false, set), null); assert.equal(recordSettings(true, {}), null); assert.equal(recordSettings(true, { ...set, read: "sb_secret_x" }), null);
  const jwt = role => "eyJ." + Buffer.from(JSON.stringify({ role })).toString("base64url") + ".x"; assert.equal(recordSettings(true, { ...set, read: jwt("service_role") }), null); assert.ok(recordSettings(true, { ...set, read: jwt("anon") }));
  const r = recordSettings(true, set); assert.equal(Object.keys(r.ids).length, 5); assert.deepEqual(Object.keys(r.ids).sort(), loadCourses().map(c => c.id).sort());
});
test("기록 여러 개를 받고, 틀린 예전 기록만 뺀다", async () => {
  const g = { 코스: "일광산 2번", 느낌: "적당", 마지막구간: 2, 왕복: true, 구간표: "V0.2" }, ask = 기록 => recommend({ 조건: me, 시연: true, 기록 }, { ask: off });
  assert.deepEqual((await ask([g])).코스, (await ask(g)).코스); assert.deepEqual((await ask([g, { 코스: "없는 코스" }, null])).코스, (await ask(g)).코스);
  await assert.rejects(ask([{ 코스: "없는 코스" }, g])); assert.notEqual((await ask([])).종류, "기록에 맞춘 코스");
});

test("지역: 바라는 곳을 지키고, 없으면 빈 목록과 할 말을 준다", async () => {
  const ask = async () => { throw new Error("멈춤"); }, control = () => ({ ok: true, day: null }), alerts = async () => null;
  const r = await recommend({ 조건: { experience: "some", run_km: 10, want: ["기장군"] } }, { ask, control, alerts }); assert.deepEqual([...new Set(r.코스.map(c => c.mountain))], ["일광산"]); assert.deepEqual(r.코스[0].areas, ["기장군"]);
  const n = await recommend({ 조건: { experience: "some", run_km: 10, want: ["영도구"] } }, { ask, control, alerts }); assert.equal(n.종류, "지역 없음"); assert.equal(n.코스.length, 0); assert.match(n.안내, /영도구/);
});
test("자유 질문: 다른 지역을 바라면 조건에 담아 돌려준다", async () => {
  const { question } = await import("./server.mjs");
  const ask = async (sys, schema) => schema.properties.kind ? { kind: "change", text: "가진 건 장산뿐이야", used: [] } : { experience: "some", run_km: 8, time_min: null, places: [{ name: "기장군", role: "go" }], other: null };
  const r = await question({ 질문: "기장 쪽은 없어?", 조건: { experience: "some", run_km: 8, want: ["해운대구"] } }, { ask });
  assert.equal(r.종류, "change"); assert.doesNotMatch(r.답, /장산뿐/); assert.deepEqual(r.조건.want, ["기장군"]); assert.match(r.답, /기장군 쪽으로/);
  await assert.rejects(question({ 질문: " " }, { ask }), /비어/);
  await assert.rejects(question({ 질문: "가".repeat(301) }, { ask }), /300자/);
  await assert.rejects(routes["POST /api/understand"]({ 문장: "가".repeat(501) }), /500자/);
  await assert.rejects(recommend({ 부탁: "가".repeat(301) }), /300자/);
});
test("구간 중간에서 돌아오면 높이와 오르막을 거리에 맞춰 나눈다", async () => {
  const { cut } = await import("./고도.mjs"), s = [{ no: 1, km: 1, end: 1, h0: 100, h1: 200, rise: 100, up: 120 }, { no: 2, km: 1, end: 2, h0: 200, h1: 150, rise: -50, up: 10 }];
  assert.deepEqual(cut(s, 0.5), [{ no: 1, km: 0.5, end: 0.5, h0: 100, h1: 150, rise: 50, up: 60 }]); assert.equal(cut(s, 1.5).length, 2); assert.deepEqual(cut(s, 2), s); assert.equal(vertical(cut(s, 0.5), 1, true).km, 1);
});
test("가까운 산: 직선 거리로 줄 세우고, 멀거나 흐리면 쓰지 않는다", async () => {
  const { nearest, straight } = await import("./가까운산.mjs"), 산 = (await (await import("../데이터베이스/db.mjs")).loadData()).산;
  assert.ok(Math.abs(straight({ lat: 35, lon: 129 }, { lat: 36, lon: 129 }) - 111.2) < 0.1);
  for (const [m, p] of Object.entries(산)) assert.equal(nearest({ ...p, acc: 20 }, 산).list[0].산, m);
  assert.match(nearest({ lat: 37.57, lon: 126.98, acc: 20 }, 산).why, /멀리/); assert.match(nearest({ ...산.장산, acc: 5000 }, 산).why, /흐려/); assert.match(nearest(null, 산).why, /읽지 못/);
});
test("바꿔 달라고 했는데 같은 코스면 그렇다고 말한다", async () => {
  const o = { ask: async () => { throw new Error("멈춤"); }, control: () => ({ ok: true, day: null }), alerts: async () => null }, 조건 = { experience: "some", run_km: 8 }, one = await recommend({ 조건 }, o), 보인코스 = one.코스.map(c => ({ 코스: c.id, 마지막구간: c.last, 왕복: c.back }));
  assert.equal(one.안내, null);
  const two = await recommend({ 조건, 보인코스 }, o), id = c => `${c.id}#${c.last}#${c.back}`; assert.ok(two.코스.length); assert.ok(two.코스.every(c => !one.코스.some(x => id(x) === id(c))), "다시 찾으면 안 보여 준 코스가 나온다"); assert.equal(two.안내, null);
  const 전부 = [[1, true], [2, true], [3, true], [4, true], [5, false]].map(([마지막구간, 왕복]) => ({ 코스: "일광산 2번", 마지막구간, 왕복 })); assert.match((await recommend({ 조건: { ...조건, want: ["일광산"] }, 보인코스: 전부 }, o)).안내, /같은 코스가 가장 잘 맞아/, "더 없으면 그렇다고 말한다"); assert.equal((await recommend({ 조건: { ...조건, been: one.코스.map(c => c.mountain) }, 보인코스 }, o)).안내, null);
});

test("갈림길: 청한 화면에만 넣고, 길과 숫자가 표와 맞으며, 원래 코스가 닫히면 함께 빠진다", async () => {
  const o = { ask: async () => { throw new Error("멈춤"); }, control: () => ({ ok: true, day: null }), alerts: async () => null }, 조건 = { experience: "first", run_km: 5 };
  assert.ok((await recommend({ 조건 }, o)).코스.every(c => !c.extra), "아연 앱처럼 청하지 않은 화면에는 주지 않는다");
  const r = await recommend({ 조건, 갈림길: true }, o); assert.ok(r.코스.length >= 2); assert.equal(new Set(r.코스.map(c => c.mountain)).size, r.코스.length, "산이 서로 다르다"); assert.ok(r.코스.every(c => c.grade === "초급"));
  const { 구간 } = await routes["GET /api/data"]();
  for (const [id, segs] of Object.entries(구간).filter(([id]) => / 갈래 | 반대쪽$/.test(id))) {
    const t = trail(id); assert.ok(t.선.length > 10 && t.점.length, id); assert.ok(segs.every((s, k) => s.no === k + 1 && s.up >= Math.max(0, s.rise) && (!k || s.h0 === segs[k - 1].h1)), id);
    const { line } = toLine(t.선); if (/갈래/.test(id)) { assert.ok(Math.abs(line.at(-1).s / 1000 - segs.at(-1).end) < 0.05, id); assert.ok(Math.hypot(line.at(-1).x, line.at(-1).y) < 5, "출발한 곳으로 돌아온다: " + id); assert.ok(startAt(line, { x: 0, y: 0, acc: 5 }, true).s < 50, "출발점을 도착점으로 보지 않는다"); }
  }
  const shut = await recommend({ 조건: { experience: "some", run_km: 6 }, 갈림길: true }, { ...o, control: n => ({ ok: n !== "일광산 2번", why: "통제 중", day: null }) }); assert.ok(shut.코스.length);
  const alert = { 준비: false, 특보: null, 산불: null, 멈춤: false, 재난문자: [{ 시각: "", 구: ["기장군"], 종류: "산불", 내용: "", 막음: true }] }; assert.ok((await recommend({ 조건, 갈림길: true }, { ...o, alerts: async () => alert })).코스.every(c => c.mountain !== "일광산"));
});
test("뛰기와 걷기: 청한 화면에만 먼저 묻고, 걸은 기록은 DB에 보내지 않는다", async () => {
  const o = { ask: async () => { throw new Error("멈춤"); }, control: () => ({ ok: true, day: null }), alerts: async () => null };
  assert.match((await recommend({ 조건: { experience: "some", run_km: 8 }, 방식: true }, o)).질문, /뛰고 싶어, 걷고 싶어/);
  assert.ok((await recommend({ 조건: { experience: "some", run_km: 8 } }, o)).코스.length, "이 단계를 모르는 화면은 그대로 쓴다");
  assert.match((await recommend({ 조건: { mode: "walk", walk_level: "some" }, 방식: true }, o)).질문, /몇 분쯤 걸어/);
  const 조건 = { mode: "walk", walk_level: "some", walk_min: 120 }, r = await recommend({ 조건, 방식: true, 갈림길: true }, o);
  assert.ok(r.코스.length); assert.deepEqual([r.조건.mode, r.조건.walk_min], ["walk", 120]);
  const 맞춤 = { 코스: "일광산 2번", 느낌: "적당", 조건: { mode: "walk", walk_min: 120 }, 마지막구간: 2, 왕복: true, 분: 90, 구간표: "V0.2" };
  assert.equal((await recommend({ 조건, 방식: true, 기록: 맞춤 }, o)).종류, "기록에 맞춘 코스");
  const { canSend } = await import("./기록저장.mjs"); assert.equal(canSend({ 맞춤 }), false); assert.equal(canSend({ 맞춤: { ...맞춤, 조건: { run_km: 5 } } }), true);
});
