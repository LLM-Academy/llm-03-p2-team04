// node --test : 화면과 AI 없이, 가상 위치로 15개 코스를 끝까지 달려 본다
import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
register("data:text/javascript," + encodeURIComponent(`const M={"/coach/coach.mjs":"coach.mjs","/coach/guide.mjs":"구간안내코치_261229_V0.2.mjs","/coach/place.mjs":"위치.mjs","/coach/detour.mjs":"새길.mjs","/coach/watch.mjs":"워치.mjs"},B=${JSON.stringify(new URL("../../../../donghee/Agent/동행코치/", import.meta.url).href)};export const resolve=(s,c,n)=>M[s]?{url:new URL(encodeURI(M[s]),B).href,shortCircuit:true}:n(s,c)`));
const { Ride, start } = await import("./달리기.mjs"), { rideData } = await import("../server.mjs");
const TURN = ["1-0", "2-1", "3-0", "4-0"], run = (r, sec, hold) => { const e = []; for (let i = 0; i < sec * 5; i++) e.push(...r.tick(0.2, hold)); return e; };
const make = async (k, o = {}) => new Ride({ data: await rideData(k), back: TURN.includes(k), ctl: { 배속: 60 }, ...o }), kinds = e => e.map(x => x.type);

test("15개 코스를 끝까지 달리면 이탈 없이 완주로 끝난다", async () => {
  for (let m = 0; m < 5; m++) for (let l = 0; l < 3; l++) {
    const r = await make(`${m}-${l}`), e = kinds(run(r, 700));
    assert.equal(r.coach.mode, "끝", `${m}-${l} ${r.view().s}`); assert.ok(!e.includes("이탈"), `${m}-${l} 이탈`); assert.equal(e.at(-1), "완주");
  }
});
test("돌아오는 추천 코스는 거리가 맞고, 구간 안내와 기록이 남는다", async () => {
  const r = await make("1-1", { back: true, last: 5, km: 3.24 }), e = run(r, 300), rec = r.record("황령산 2번", { experience: "some", run_km: 5 });
  assert.equal(r.coach.mode, "끝"); assert.ok(kinds(e).includes("구간 안내")); assert.ok(Math.abs(r.view().s - 3.24) < 0.05);
  assert.ok(rec.구간별.length >= 5 && !JSON.stringify(rec).includes("심박"));
  const { readRecord } = await import(new URL(encodeURI("../../../../donghee/Agent/추천_에이전트/맞춤.mjs"), import.meta.url));
  assert.equal(readRecord(rec, { "황령산 2번": (await rideData("1-1")).구간 }).course, "황령산 2번");
});
test("15개 코스 어디에서 벗어나도 알아챈다", async () => {
  for (let m = 0; m < 5; m++) for (let l = 0; l < 3; l++) for (const to of [0.1, 0.45, 0.8]) {
    const r = await make(`${m}-${l}`); r.jump(to); run(r, 1); r.ctl.이탈 = true;
    assert.ok(kinds(run(r, 4)).includes("이탈"), `${m}-${l} ${to}`); r.ctl.이탈 = false; assert.ok(kinds(run(r, 8)).includes("복귀"), `${m}-${l} ${to} 복귀`);
  }
});
test("건너뛰면 이탈이 풀리고, 기록은 남기지 않는다", async () => {
  const r = await make("1-1"); run(r, 3); r.ctl.이탈 = true; run(r, 3); r.jump(0.93); const e = kinds(run(r, 20));
  assert.ok(!e.includes("이탈")); assert.equal(r.coach.mode, "끝"); assert.equal(r.record("황령산 2번", { run_km: 5 }), null);
});
test("길을 벗어나면 알리고, 돌아오면 다시 알린다", async () => {
  const r = await make("1-1"); run(r, 5); r.ctl.이탈 = true;
  const away = kinds(run(r, 6)); assert.ok(away.includes("이탈") && /길 안내/.test(away.join()), away.join()); assert.ok(r.view().off);
  r.ctl.이탈 = false; assert.ok(kinds(run(r, 6)).includes("복귀")); assert.equal(r.view().off, false);
});
test("오래 멈추면 묻고, 대답이 없으면 도움 화면으로 간다. 대답하면 이어 달린다", async () => {
  for (const hold of [true, false]) {
    const r = await make("0-0"); run(r, 5); if (!hold) r.ctl.움직임 = "멈춤";
    assert.ok(kinds(run(r, 8, hold)).includes("오래 멈춤")); assert.ok(r.asking);
    if (hold) { assert.ok(kinds(run(r, 61, true)).includes("답 없음")); assert.equal(r.coach.mode, "도움 요청"); }
    r.reply("ok"); assert.equal(r.coach.mode, "가는 중");
  }
});
test("심박이 높거나, 위치가 흐리거나, 해가 지려 하면 알린다", async () => {
  const a = await make("1-1"); run(a, 3); a.ctl.심박 = "높음"; assert.ok(kinds(run(a, 10)).includes("심박 높음"));
  const b = await make("1-1"); run(b, 3); b.ctl.흐림 = true; assert.ok(kinds(run(b, 3)).includes("위치 흐림"));
  const c = await make("0-1", { sunset: 3600 }); assert.ok(kinds(run(c, 60)).includes("늦음"));
});
test("정해 둔 코스가 없어도 거리와 멈춤은 본다", async () => {
  const r = new Ride({ data: null, ctl: { 배속: 60 } }); run(r, 10); assert.ok(Math.abs(r.view().s - 1) < 0.15, r.view().s);
  assert.ok(kinds(run(r, 8, true)).includes("오래 멈춤"));
});
test("관리자가 아무것도 정하지 않았어도 시작한다", async t => {
  const old = globalThis.fetch; t.after(() => { globalThis.fetch = old; });
  globalThis.fetch = async p => ({ ok: true, json: async () => p.includes("ride") ? await rideData("1-1") : { 날: [{ 일몰: "17:19" }] } });
  const r = await start({ k: "1-1", back: false, last: null, km: 3.93, mountain: "황령산", admin: { read: () => ({}) } });
  assert.equal(r.ctl.배속, 10); assert.equal(r.coach.sunset, 7 * 3600 + 19 * 60); run(r, 3); assert.ok(r.view().s > 0);
});
test("갈라진 진짜 길로 벗어나면 새 길을 안내받고, 그 길로 돌아와 완주한다", async () => {
  const seen = [];
  for (const k of ["0-0", "1-1", "2-0", "3-1", "4-1"]) for (const to of [0.05, 0.3, 0.6]) {
    const r = await make(k); r.jump(to); run(r, 1); if (!r.src.branch(r.coach.trails)) continue;
    r.ctl.이탈 = true; const e = []; for (let i = 0; i < 400 && !e.some(x => /길 안내/.test(x.type)); i++) e.push(...r.tick(0.2));
    seen.push(k); assert.ok(e.some(x => x.type === "이탈"), k + " 이탈"); assert.ok(e.some(x => x.type === "새 길 안내"), `${k} ${to} ${kinds(e)}`); assert.ok(r.view().detour.length > 1);
    r.ctl.이탈 = false; const back = run(r, 60); assert.ok(kinds(back).includes("복귀"), `${k} ${to} 복귀 ${kinds(back)}`); run(r, 700); assert.equal(r.coach.mode, "끝", k);
  }
  console.log("새 길이 나온 곳", seen.join(" ")); assert.ok(seen.length);
});
test("워치를 이으면 가상 심박 대신 워치 값을 쓰고, 끊기면 모르는 것으로 둔다", async () => {
  const r = await make("1-1"); let hr = 151; r.watch = { read: () => hr }; run(r, 2); assert.equal(r.view().hr, 151); hr = null; run(r, 1); assert.equal(r.view().hr, null);
});
