import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as a from "./agent.mjs";
const open = () => ({ ok: true, day: "2026-12-28" }), C = a.loadCourses(), me = { experience: "some", run_km: 5, time_min: null };
const pick = i => a.recommend(i, C, open).picks;

test("현정 코스 표 5개를 읽는다", () => {
  assert.equal(C.length, 5);
  const u = C.find(c => c.id === "운봉산 둘레길");
  assert.deepEqual([u.km, u.up, u.fromM, u.toM, u.name], [6.74, 409, 1014, 295, "운봉산 둘레길"]);
});
test("코스 고르기: 힘든 정도와 경험으로만 거른다", () => {
  assert.deepEqual(pick(me).map(c => c.id), ["일광산 2번", "너덜겅 탐방로"]);
  assert.deepEqual(pick({ ...me, time_min: 30 }), pick(me), "말한 시간이 짧아도 코스를 빼지 않는다");
  assert.equal(pick({ ...me, experience: "first" }).length, 0, "기본 코스는 모두 중급이라 처음인 사람에게 주지 않는다");
  for (const run_km of [3, 0]) assert.equal(pick({ ...me, run_km }).length, 0);
});
test("통제 중만 빼고, 확인하지 못했거나 오래된 것은 확인 전으로 알린다", () => {
  const raw = o => JSON.stringify({ 확인일: "2026-12-28", 코스: [{ 이름: "운봉산 둘레길", 이유: "이유", ...o }] }), get = (day, r) => a.loadControl(day, r)("운봉산 둘레길");
  const good = raw({ 상태: "확인됨", 추천: true, 통제확인일: "2026-12-20" });
  assert.deepEqual(get("2027-01-03", good), { ok: true, state: "확인됨", why: "이유", day: "2026-12-20" });
  assert.equal(get("2027-01-04", good).state, "확인 전", "에이전트를 돌린 날이 아니라 구청을 확인한 날부터 센다");
  assert.equal(get("2026-12-28", raw({ 상태: "확인 전", 추천: false })).state, "확인 전"); assert.equal(get("2026-12-28", null).state, "확인 전");
  for (const o of [{ 상태: "통제 중", 추천: false }, { 추천: false, 이유: "해운대구: 통제 중" }, { 상태: "모르는 값", 추천: true }]) assert.equal(get("2027-04-01", raw(o)).ok, false);
  const closed = a.loadControl("2026-12-28", JSON.stringify({ 확인일: "2026-12-28", 코스: C.map(c => ({ 이름: c.id, 상태: "통제 중", 추천: false, 이유: "통제 중" })) })), r = a.recommend(me, C, closed);
  assert.equal(r.picks.length, 0); assert.match(a.render({ all: r.all, answers: [] }), /통제 중인 코스뿐/);
});
test("답 검사: 틀린 답을 막는다", () => {
  const c = pick(me)[0], good = a.fallback(c, me), bad = t => a.checkAnswer(t, c, me, C);
  for (const run of [me, { ...me, run_km: 10 }]) for (const p of pick(run)) assert.equal(a.checkAnswer(a.fallback(p, run), p, run, C), "");
  assert.equal(bad(good + ` 예상 시간은 ${a.hours(c.minutes)}이야.`), ""); assert.notEqual(bad(good + ` ${c.minutes}분이면 돼.`), "", "자세한 분은 말하지 않는다");
  assert.equal(bad(good + " 산길을 몇 번 달려 봤고 평소 5km를 뛰니까 골랐어."), "", "조건을 옮긴 말은 막지 않는다");
  assert.ok(!JSON.stringify(a.payload(me, pick(me))).includes("pace"), "AI에 걷기 · 뛰기 판단을 보내지 않는다");
  for (const t of ["", good.replace(String(c.km), "7"), good.replace(c.up + "m", c.up + "km"), good + " 안전해.", good + " 길은 열려 있어.", good + " 황령산 2번도 좋아.", good.replace("확인하지 못했어", "괜찮아"), good + " 3곳에서 쉬어.", good + " 9시간이면 돼.", good + " 오르막은 걸어도 괜찮아.", good + " 천천히 가자.", good + " 평지는 달려 보자.", good + " 네 페이스대로 가."]) assert.notEqual(bad(t), "", t);
  assert.match(a.checkAnswer("첫 산행이지? " + good, c, { ...me, experience: "first" }, C), /등산 경험/);
});
test("시간은 30분 단위로 올려 보여 준다", () => {
  assert.deepEqual([24, 30, 31, 60, 76, 102, 120].map(a.hours), ["약 30분", "약 30분", "약 1시간", "약 1시간", "약 1시간 30분", "약 2시간", "약 2시간"]);
  const s = JSON.stringify(a.payload({ ...me, time_min: 77 }, pick(me))); assert.match(s, /예상시간/); assert.doesNotMatch(s, /minutes|time_min|77/);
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
