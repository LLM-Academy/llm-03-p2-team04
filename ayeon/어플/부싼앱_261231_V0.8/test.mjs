// node --test : AI와 인터넷을 쓰지 않는다
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { request } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { registerHooks } from "node:module";
import { app, page, makeApi, rideData, FILES } from "./server.mjs";
import { makeControl } from "./에이전트/통제.mjs";
const at = p => new URL(encodeURI(p), import.meta.url), files = readdirSync(at("화면")), pics = JSON.parse(readFileSync(at("그림/목록.json"), "utf8"));

test("화면의 그림과 링크가 모두 있다 (허락 전 사진과 로고 효과음은 빼고)", () => {
  for (const f of files) {
    const t = readFileSync(at("화면/" + f), "utf8");
    for (const [, k] of t.matchAll(/\/_blob\/(\w+)/g)) assert.ok(pics[k] && (/허락전|logo\.mp3/.test(pics[k]) || existsSync(at(pics[k]))), `${f} ${k}`);
    for (const [, l] of t.matchAll(/href="(Ayeon\w+\.dc\.html)"/g)) assert.ok(files.includes(l), `${f} → ${l}`);
    const js = t.split("data-dc-script")[1].split(">\n").slice(1).join(">\n").split("</script>")[0], C = new Function("DCLogic", js + "\nreturn Component")(class { setState(x) { Object.assign(this.state, x); } }), v = new C().renderVals();
    for (const [, k] of page(f.replace(".dc.html", "")).matchAll(/\{\{ (\w+) \}\}/g)) if (!["true", "false"].includes(k)) assert.notEqual(v[k], undefined, `${f} 값 없음 ${k}`);
  }
});
test("추천 코스는 출발 준비를 거쳐 달리고, 다섯 산 열다섯 코스에 가는 길과 산신 말풍선이 있다", () => {
  const src = n => readFileSync(at(`화면/${n}.dc.html`), "utf8"), make = n => { const js = src(n).split("data-dc-script")[1].split(">\n").slice(1).join(">\n").split("</script>")[0]; return new Function("DCLogic", js + "\nreturn { Component, WAY: typeof WAY === 'undefined' ? 0 : WAY, LIST }")(class { setState(x) { Object.assign(this.state, x); } }); };
  for (const f of files) if (f !== "AyeonReady.dc.html") assert.ok(!/href="AyeonRun\.dc\.html"/.test(src(f.replace(".dc.html", ""))), f + "에서 바로 달리기로 간다");
  assert.ok(/href="AyeonRun\.dc\.html"/.test(src("AyeonReady")) && /href="AyeonReady\.dc\.html"/.test(src("AyeonCourse")));
  const R = make("AyeonReady"), G = make("AyeonRun"), lines = JSON.parse(readFileSync(at("코스선.json"), "utf8"));
  globalThis.window = {};
  try { for (const [k, l] of Object.entries(lines)) { const [im, il] = k.split("-").map(Number), w = R.WAY[k]; assert.deepEqual(w.go, l.점[0].map(x => +x.toFixed(6)), k); assert.ok(w.st.endsWith("역") && w.rv.length === 2);
    window.bussanCourse = { im, il, ax: null }; const r = new R.Component(), last = w.near ? 2 : 3; for (let p = 0; p <= last; p++) { r.state.p = p; const v = r.renderVals(); assert.equal(v.fin, p === last, k); assert.ok(v.rv.startsWith("https://map.kakao.com/link/roadview/35.")); }
    r.state.ct = { 멈춤: true, 특보: [] }; assert.ok(!r.renderVals().fin && r.renderVals().stopd, "특보인데 출발할 수 있다");
    const g = new G.Component().gods(); assert.ok(g.length && g.some(a => a[3]), k + " 말풍선 없음"); } } finally { delete globalThis.window; }
});
test("이 컴퓨터에서 온 요청과 정한 주소만 받는다", async t => {
  const s = app(); await new Promise(r => s.listen(0, "127.0.0.1", r)); t.after(() => { s.closeAllConnections(); s.close(); });
  const ask = (path, o = {}) => new Promise(r => { const q = request({ port: s.address().port, host: "127.0.0.1", path, ...o }, x => { x.resume(); r(x.statusCode); }); q.end(o.body); });
  assert.equal(await ask("/AyeonHome.dc.html"), 200);
  assert.equal(await ask("/", { headers: { host: "evil.example" } }), 403);
  for (const p of ["/../server.mjs", "/_blob/..%2f..%2fserver.mjs", "/server.mjs", "/api/data"]) assert.equal(await ask(p), 404, p);
  assert.equal(await ask("/api/recommend", { method: "POST", body: "{}" }), 415);
  assert.equal(await ask("/api/recommend", { method: "POST", headers: { "content-type": "application/json" }, body: "{" }), 400);
});

// 통제 확인 에이전트: 구청에 접속하지 않고 가짜 응답으로만 본다
const temp = t => { const d = mkdtempSync(join(tmpdir(), "bussan-")); t.after(() => rmSync(d, { recursive: true })); return pathToFileURL(d + "/"); };
const ASK = { 조건: { experience: "some", run_km: 8 }, 시연: false }, noAlert = async () => ({ 준비: false, 특보: null, 산불: null, 멈춤: false });
test("가상 통제를 켜면 추천에서 빠지고, 끄면 돌아온다. 가상 특보면 고르지 않는다", async t => {
  const c = makeControl({ dir: temp(t) }), { recommend } = await import(new URL(encodeURI("../../../donghee/앱/server.mjs"), import.meta.url)), noAI = async () => { throw new Error("AI 끔"); };
  const go = async () => recommend(ASK, { control: await c.control(), alerts: c.alerts(noAlert), ask: noAI }), first = await go();
  assert.ok(first.코스.length); const gone = first.코스[0].id;
  assert.ok(c.set({ 통제: [gone] })); const r = await go();
  assert.ok(!r.코스.some(x => x.id === gone)); assert.ok(r.뺀코스.some(x => /통제/.test(x.why)));
  assert.equal((await c.status(noAlert)).코스.find(x => x.이름 === gone).상태, "통제 중");
  assert.ok(c.set({ 통제: [], 특보: "호우" })); assert.equal((await go()).종류, "멈춤");
  assert.equal(c.set({ 통제: ["없는 코스"] }), false); assert.equal(c.set({ 특보: "맑음" }), false);
});
test("오늘 구청 접속이 막혔으면 다시 접속하지 않는다", async t => {
  let n = 0; const c = makeControl({ dir: temp(t), day: () => "2026-12-29", get: async () => { n++; return ""; } });
  assert.equal((await c.check()).상태, "멈춤"); assert.equal(n, 0);
});
test("다른 날에는 에이전트를 돌리고, 결과를 이 앱 폴더에만 남긴다", async t => {
  const dir = temp(t); let n = 0; const c = makeControl({ dir, day: () => "2027-01-20", wait: async () => {}, get: async () => { n++; throw new Error("curl 실패 (가짜)"); } });
  await c.check(); for (let i = 0; i < 50 && c.run.상태 === "확인 중"; i++) await new Promise(r => setTimeout(r, 20));
  assert.equal(c.run.상태, "끝"); assert.equal(n, 1); assert.ok(existsSync(new URL(encodeURI("코스상태.json"), dir))); // 한 곳이 막히면 전체를 멈춘다
});

test("팀원에게 열 때: 열쇠가 있어야 들어오고, 관리자 화면은 막힌다", async t => {
  const { request } = await import("node:http"), run = async (team, near) => { const s = app(undefined, team, () => near); await new Promise(r => s.listen(0, "127.0.0.1", r)); t.after(() => { s.closeAllConnections(); s.close(); }); return (path, headers = {}, method = "GET") => new Promise((ok, no) => { const q = request({ host: "127.0.0.1", port: s.address().port, path, method, headers: { host: "10.0.0.5:4174", ...headers } }, r => { r.resume(); ok(r); }); q.on("error", no); q.end(); }); };
  const go = await run({ key: "abc", hosts: ["10.0.0.5"] }, false), cookie = "bussan=abc", code = async (...a) => (await go(...a)).statusCode;
  assert.equal(await code("/AyeonHome.dc.html"), 403);
  assert.equal(await code("/?k=x"), 403);
  const r = await go("/?k=abc"); assert.equal(r.statusCode, 302); assert.match(r.headers["set-cookie"][0], /^bussan=abc; HttpOnly/);
  assert.equal(await code("/AyeonHome.dc.html", { cookie }), 200);
  for (const p of ["/admin", "/api/admin", "/%61dmin"]) assert.equal(await code(p, { cookie }), 403);
  assert.equal(await code("/api/admin", { cookie }, "POST"), 403); assert.equal(await code("/api/check", { cookie }, "POST"), 403);
  assert.equal(await code("/admin", { host: "localhost:4174" }), 403, "주소를 localhost라고 속여도 막는다");
  assert.equal(await code("/AyeonHome.dc.html", { cookie, host: "evil.example" }), 403);
  assert.equal((await (await run(null, false))("/AyeonHome.dc.html")).statusCode, 403, "평소에는 이 컴퓨터만");
});
test("통제 주의와 구청 공지를 동희 코드에서 그대로 받아 보낸다", async () => {
  const { controlNotice } = await import("../../../donghee/Agent/통제확인_에이전트/주의.mjs"), r = await makeApi()["GET /api/control"]();
  assert.equal(r.통제주의, controlNotice()); assert.equal(Object.keys(r.구청).length, 5);
  assert.ok(Object.values(r.구청).every(l => l.length && l.every(g => g.이름 && (g.링크 === null || g.링크.startsWith("https:")))));
});
test("대화 화면은 조건을 통째로 보내고, 글자를 몰래 자르지 않는다", () => {
  const t = readFileSync(at("화면/AyeonHome.dc.html"), "utf8");
  assert.ok(!/maxlength/.test(t)); assert.match(t, /body = \{ 방식: true, 조건: c,/); assert.match(t, /this\.setState\(\{ cond: r\["조건"\] \}\)/); assert.match(t, /time_kind: "approximate"/);
});
test("뛸래 · 걸을래: 고르기 전에는 먼저 묻고, 걷는 사람에게는 걷는 조건으로 고르며 달리기를 권하지 않는다", async () => {
  const api = makeApi(), want = { want: [], avoid: [], time_min: 180, time_kind: "approximate" };
  assert.match((await api["POST /api/recommend"]({ 방식: true, 조건: want })).질문, /뛰고 싶어, 걷고 싶어/);
  assert.match((await api["POST /api/recommend"]({ 방식: true, 조건: { ...want, mode: "walk" } })).질문, /얼마나 걸어 봤어/);
  registerHooks({ resolve: (s, c, next) => next(s.startsWith("/coach/") ? at(FILES[s]).href : s, c) }); // 브라우저 주소를 파일로 잇는다
  const { Ride } = await import(at("에이전트/달리기.mjs")), d = await rideData("4-1"), all = w => new Ride({ data: d, walk: w }).coach.legs.map(l => l.guide?.추천행동);
  assert.ok(all(false).includes("가볍게 달리기")); assert.ok(!all(true).includes("가볍게 달리기"));
  for (const n of ["AyeonHome", "AyeonChat"]) assert.match(page(n), /qmw[\s\S]*걸을래/);
});
test("산들 목소리: 화면이 부르는 말은 모두 소리 파일이 있고, 모두 다듬은 소리다", () => {
  const pics = JSON.parse(readFileSync(at("그림/목록.json"), "utf8")), vt = JSON.parse(page("AyeonRun").match(/const VT = (.*);/)[1]);
  for (const k of [...Object.keys(vt), "fin", "ask"]) assert.ok(existsSync(at(pics["v" + k])), k);
  for (const k of Object.keys(vt)) assert.equal(pics["v" + k], `소리/산들/${k}.mp3`); // 또렷하게 다듬은 소리
  for (const [, k] of page("AyeonRun").matchAll(/(?:speak|once)\("(\w+)"/g)) assert.ok(vt[k] || k === "tip", k);
});
test("지난 후기의 다음 한마디는 동희의 추천 규칙과 같은 쪽을 말하고, 추천에는 같은 방식의 기록만 간다", async () => {
  const { bound, fromWhy } = await import(at("../../../donghee/Agent/추천_에이전트/맞춤.mjs")), box = {}, w = {}; const js = readFileSync(at("support.js"), "utf8"); // 브라우저 코드에서 이 부분만 떼어 돌린다
  new Function("window", "localStorage", js.slice(js.indexOf("window.bussanPast ="))) (w, { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; } }); const N = w.bussanPast;
  for (const 느낌 of ["여유", "적당", "힘듦"]) for (const 좋았음 of [true, false, null]) for (const 다음 of [null, "less", "same", "more", "stop"]) for (const 다침 of [true, false]) for (const 까닭 of [[], ["오르막"], ["내리막"], ["거리"], ["무서움"], ["날씨"], ["날씨", "오르막"]]) {
    const q = { 느낌, 좋았음, 다음, 다침, 까닭 }, t = bound(느낌, q).target, s = N.next(q), p = fromWhy(까닭); assert.equal(N.aim(q), t, JSON.stringify(q));
    if (!다침) assert.match(s, p.includes("shorter") || (!p.length && t < .9) ? /짧은/ : p.includes("gentle") ? /오르막이 덜한|덜 가파른/ : p.length ? /급한 내리막/ : t > 1.05 ? /긴/ : /이만큼/, JSON.stringify(q));
  }
  const run = { 코스: "a", 조건: { run_km: 5 } }, walk = { 코스: "b", 조건: { mode: "walk" } }, demo = { ...run, 시연: true }; const past = (l, f) => { box["bussan-records"] = JSON.stringify(l); return N.past(f).length; };
  assert.equal(past([run, walk, run], false), 2); assert.equal(past([run, walk], true), 1); assert.equal(past([demo, run], false), 2); assert.equal(past([run, demo], false), 1);
  assert.deepEqual(N.words({ 느낌: "힘듦", 좋았음: true, 까닭: ["오르막", "날씨"] }), ["힘들었어", "그래도 좋았어", "오르막"]); assert.deepEqual(N.words({ 느낌: "여유" }), ["쉬웠어"]);
});
test("이야기 배경음악: 다섯 산의 노래가 모두 있고, 이야기 화면이 튼다", () => {
  const pics = JSON.parse(readFileSync(at("그림/목록.json"), "utf8"));
  for (let i = 0; i < 5; i++) assert.ok(pics["bgm" + i] && existsSync(at(pics["bgm" + i])), "bgm" + i);
  assert.equal(pics.bgmin, "소리/bgmin.mp3"); assert.match(page("AyeonIntro"), /song\("in-"\)/); // 시작 화면의 노래. 파일은 사용 조건을 알기 전까지 저장소에 올리지 않는다
  for (const f of ["AyeonTale", "AyeonPlan"]) assert.match(page(f), /scene\(/);
});
