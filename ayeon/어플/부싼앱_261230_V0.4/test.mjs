// node --test : AI와 인터넷을 쓰지 않는다
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { request } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { app, page, makeApi } from "./server.mjs";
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
