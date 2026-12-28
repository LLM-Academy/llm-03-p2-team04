import { test } from "node:test";
import assert from "node:assert/strict";
import { app, recommend, weather, places, tempCert } from "./server.mjs";
import { loadStories, WHO } from "./이야기.mjs";

const me = { experience: "first", run_km: 5, time_min: 180, station: null }, off = async () => { throw new Error("멈춤"); };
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
test("빠진 조건은 되묻는다", async () => assert.match((await recommend({ 조건: { ...me, run_km: null } }, { ask: off })).질문, /몇 km/));
test("날씨 값이 비면 지어내지 않고 실패한다", async () => {
  assert.equal(Object.keys(places()).length, 5);
  const daily = { time: ["2026-12-28"], temperature_2m_min: [1], temperature_2m_max: [5], precipitation_probability_max: [null], wind_speed_10m_max: [2], sunset: ["2026-12-28T17:18"] };
  await assert.rejects(weather("장산", async () => ({ ok: true, json: async () => ({ daily }) }))); await assert.rejects(weather("한라산"));
});
const serve = async (key, f) => { const s = app(key).listen(0, "127.0.0.1"); await new Promise(r => s.once("listening", r)); try { await f(`http://127.0.0.1:${s.address().port}`); } finally { s.closeAllConnections(); s.close(); } };
test("서버: 정해 둔 파일만 주고 이상한 요청을 막는다", () => serve(null, async u => {
  for (const p of ["/", "/coach.mjs", "/runner.mjs", "/place.mjs", "/그림/산들.webp", "/api/data"]) assert.equal((await fetch(u + p)).status, 200, p);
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
