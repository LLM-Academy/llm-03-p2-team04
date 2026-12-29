import { test } from "node:test";
import assert from "node:assert/strict";
import { app, recommend, weather, tempCert, limiter } from "./server.mjs";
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
test("통제를 확인하지 못하면 화면에도 추천이 없다", async () => {
  const no = () => ({ ok: false, why: "오늘 통제를 확인하지 못함" }), r = await recommend({ 조건: me }, { ask: off, control: no });
  assert.equal(r.코스.length, 0); assert.equal(r.뺀코스.length, 5);
  const d = await recommend({ 조건: me, 시연: true }, { ask: off, control: no }); assert.ok(d.코스.length); assert.equal(d.시연, true); assert.equal(d.코스[0].checked, null);
  assert.equal((await recommend({ 조건: me, 시연: "true" }, { ask: off, control: no })).코스.length, 0, "시연은 true일 때만");
});
test("느낌만 있는 기록으로 다음 코스를 맞춘다", async () => {
  const r = await recommend({ 조건: me, 시연: true, 기록: { 코스: "일광산 2번", 느낌: "힘듦", 마지막구간: 4, 왕복: false, 분: 95 } }, { ask: off });
  assert.equal(r.종류, "기록에 맞춘 코스"); assert.equal(r.코스.length, 1); assert.ok(r.코스[0].last <= r.코스[0].total);
  for (const 기록 of [{ 코스: "없는 코스", 느낌: "힘듦" }, { 코스: "__proto__", 느낌: "힘듦" }, { 코스: "일광산 2번", 느낌: "최고" }, { 코스: "일광산 2번", 느낌: "힘듦", 마지막구간: 99 }]) await assert.rejects(recommend({ 조건: me, 시연: true, 기록 }, { ask: off }));
});
test("구간 안내: 앱이 새 구간표를 쓰고, 예전 기록은 거리로 옮겨 읽는다", async () => {
  const { 구간 } = await (await import("./server.mjs")).routes["GET /api/data"](); assert.equal(구간["황령산 2번"].length, 12); assert.equal(구간["황령산 2번"][0].guide.추천행동, "걷기");
  const ask = 기록 => recommend({ 조건: me, 시연: true, 기록 }, { ask: off }), old = { 코스: "일광산 2번", 느낌: "힘듦", 왕복: false, 분: 95 };
  assert.deepEqual((await ask({ ...old, 마지막구간: 4 })).코스, (await ask({ ...old, 마지막구간: 5, 구간표: "V0.2" })).코스);
});
test("처음인 사람에게는 초급을 보여 준다", async () => {
  const r = await recommend({ 조건: me, 시연: true }, { ask: off }); assert.equal(r.코스[0].grade, "초급"); assert.equal(r.코스[0].back, true); assert.equal("station" in r.조건, false); assert.equal(r.코스[0].minutes % 30, 0);
  const s = await recommend({ 조건: { ...me, time_min: 30 }, 시연: true }, { ask: off }); assert.deepEqual(s.코스, r.코스, "말한 시간으로 빼지 않는다");
});
test("빠진 조건은 되묻는다", async () => assert.match((await recommend({ 조건: { ...me, run_km: null } }, { ask: off })).질문, /몇 km/));
test("날씨 값이 비면 지어내지 않고 실패한다", async () => {
  assert.equal(Object.keys(fromFiles().산).length, 5);
  const daily = { time: ["2026-12-28"], temperature_2m_min: [1], temperature_2m_max: [5], precipitation_probability_max: [null], wind_speed_10m_max: [2], sunset: ["2026-12-28T17:18"] };
  await assert.rejects(weather("장산", async () => ({ ok: true, json: async () => ({ daily }) }))); await assert.rejects(weather("한라산"));
});
const serve = async (key, f) => { const s = app(key).listen(0, "127.0.0.1"); await new Promise(r => s.once("listening", r)); try { await f(`http://127.0.0.1:${s.address().port}`); } finally { s.closeAllConnections(); s.close(); } };
test("서버: 정해 둔 파일만 주고 이상한 요청을 막는다", () => serve(null, async u => {
  for (const p of ["/", "/coach.mjs", "/guide.mjs", "/runner.mjs", "/place.mjs", "/height.mjs", "/그림/산들.webp", "/api/data"]) assert.equal((await fetch(u + p)).status, 200, p);
  for (const p of ["/server.mjs", "/..%2f..%2fCLAUDE.md", "/api/none", "/__proto__"]) assert.equal((await fetch(u + p)).status, 404, p);
  assert.equal((await fetch(u + "/api/recommend", { method: "POST", body: "{}" })).status, 415);
  assert.equal((await fetch(u + "/api/recommend", { method: "POST", headers: { "content-type": "application/json" }, body: "null" })).status, 400);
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
