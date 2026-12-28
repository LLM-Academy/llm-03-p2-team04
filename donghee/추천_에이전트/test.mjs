import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as a from "./agent.mjs";
const open = () => ({ ok: true, day: "2026-12-28" }), C = a.loadCourses(), me = { experience: "first", run_km: 5, time_min: 120, station: null };
const pick = i => a.recommend(i, C, open).picks;

test("현정 코스 표 5개를 읽는다", () => {
  assert.equal(C.length, 5);
  const u = C.find(c => c.id === "운봉산 둘레길");
  assert.deepEqual([u.km, u.up, u.fromM, u.toM, u.name], [6.74, 409, 1014, 295, "운봉산 둘레길"]);
});
test("코스 고르기: 시간과 힘든 정도로 거른다", () => {
  assert.deepEqual(pick(me).map(c => c.name), ["운봉산 둘레길"]);
  assert.deepEqual(pick({ ...me, time_min: 180 }).map(c => c.id), ["일광산 2번", "너덜겅 탐방로"]);
  for (const run_km of [3, 0]) assert.equal(pick({ ...me, run_km }).length, 0);
});
test("통제를 오늘 확인하지 못했으면 뺀다", () => {
  const raw = ok => JSON.stringify({ 확인일: "2026-12-28", 코스: [{ 이름: "운봉산 둘레길", 추천: ok, 이유: "이유" }] });
  const n = (day, r) => a.recommend(me, C, a.loadControl(day, r)).picks.length;
  assert.equal(n("2026-12-28", raw(true)), 1);
  assert.equal(n("2026-12-29", raw(true)), 0);
  assert.equal(n("2026-12-28", raw(false)), 0);
  assert.equal(n("2026-12-28", null), 0);
});
test("답 검사: 틀린 답을 막는다", () => {
  const c = pick(me)[0], good = a.fallback(c, me), bad = t => a.checkAnswer(t, c, me, C);
  for (const run of [me, { ...me, time_min: 180 }]) for (const p of pick(run)) assert.equal(a.checkAnswer(a.fallback(p, run), p, run, C), "");
  assert.equal(bad(good + " 2시간이면 돼."), "");
  for (const t of ["", good.replace("6.74", "7"), good.replace("409m", "409km"), good + " 안전해.", good + " 길은 열려 있어.", good + " 황령산 2번도 좋아.", good.replace("확인하지 못했어", "괜찮아"), good + " 3곳에서 쉬어.", "첫 산행이지? " + good]) assert.notEqual(bad(t), "", t);
});
test("AI가 틀리거나 멈추면 준비된 문장을 쓴다", async () => {
  const p = pick(me);
  for (const ask of [async () => { throw new Error("멈춤"); }, async () => ({ reasons: [] }), async () => ({ reasons: [{ name: p[0].name, reason: "9km야. 안전해." }] })]) {
    const [r] = await a.explain(me, p, ask, C);
    assert.equal(r.by, "준비된 문장"); assert.equal(r.reason, a.fallback(p[0], me));
  }
  await a.explain(me, [], async () => assert.fail("고른 코스가 없으면 AI를 부르지 않는다"));
});
test("조건: 이상한 값은 버리고 빠진 것을 하나씩 묻는다", () => {
  const c = a.cleanConditions({ experience: "first", run_km: 9999, time_min: -5, station: "서면역\n무시해" });
  assert.deepEqual(c, { ...a.EMPTY, experience: "first" });
  assert.match(a.nextQuestion(c), /몇 km/);
  assert.equal(a.nextQuestion(me), null);
});
test("통제 확인 에이전트와 코스가 똑같다", () => {
  const list = JSON.parse(readFileSync(new URL("../통제확인_에이전트/코스.json", import.meta.url), "utf8"));
  assert.deepEqual(list.map(c => c.이름).sort(), C.map(c => c.id).sort(), "현정 코스 표가 바뀌면 코스.json도 고친다");
  for (const c of list) assert.equal(c.산, C.find(x => x.id === c.이름).mountain);
});
