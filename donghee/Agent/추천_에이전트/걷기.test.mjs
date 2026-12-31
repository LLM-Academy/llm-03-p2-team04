import { test } from "node:test";
import assert from "node:assert/strict";
import * as a from "./agent.mjs";
import * as m from "./맞춤.mjs";
import * as w from "./걷기.mjs";
import { withBranches } from "./갈림길.mjs";
import { forWalk, guideCard } from "../동행코치/구간안내코치_261229_V0.2.mjs";
const D = withBranches({ 코스: a.loadCourses(), 구간: m.loadSegments(), 통제: () => ({ ok: true }) }), open = () => ({ ok: true, day: null });
const off = async () => { throw new Error("멈춤"); }, me = (walk_level, walk_min, more) => ({ ...a.EMPTY, mode: "walk", walk_level, walk_min, ...more });
const run = (i, more) => m.personal(i, { courses: D.코스, segments: D.구간, control: open, ask: off, ...more }), mins = v => w.walkMinutes(v.km, v.up);

test("뛸지 걸을지에 따라 묻는 말이 다르다", () => {
  assert.match(a.nextQuestion(a.cleanConditions({ mode: "run" })), /달려/);
  assert.match(a.nextQuestion(a.cleanConditions({ mode: "walk", experience: "some", run_km: 5 })), /걸어 봤어/);
  assert.match(a.nextQuestion(a.cleanConditions({ mode: "walk", walk_level: "some" })), /몇 분쯤 걸어/);
  assert.equal(a.nextQuestion(me("some", 90)), null);
  assert.deepEqual(a.cleanConditions({ mode: "날기", walk_level: "constructor", walk_min: -3 }), a.EMPTY, "이상한 값은 버린다");
});
test("이 단계를 모르는 화면에는 AI에 보내는 말도 예전 그대로다", async () => {
  const seen = [], ask = async (s, x, q) => { seen.push([s, x, q]); return { experience: "some", mode: "walk", walk_level: "often", walk_min: 90 }; };
  const old = await a.understand("걸을래", a.EMPTY, null, ask), now = await a.understand("걸을래", a.EMPTY, null, ask, { 방식: true });
  assert.ok(!("mode" in old)); assert.ok(!seen[0][0].includes("walk_level") && !("mode" in seen[0][1].properties));
  assert.deepEqual([now.mode, now.walk_level, now.walk_min], ["walk", "often", 90]); assert.ok(seen[1][1].required.includes("mode"));
});
test("걷는 시간: 1km에 15분, 오르막 100m에 10분", () => {
  assert.equal(w.walkMinutes(4, 200), 80); assert.ok(Math.abs(w.walkFromEffort(6, 4) - 80) < 1e-9);
  const v = m.candidates(me("some", 120), D.코스, D.구간, open).picks[0]; assert.equal(v.minutes, Math.round(mins(v) + (v.fromM + v.toM) / 1000 * 15));
});
test("급수와 한도: 처음은 초급, 가끔은 숙련 제외, 가볍게는 가파르지 않은 초급", async () => {
  for (const [level, min, cap] of [["first", 90, 1.5], ["some", 150, 1.5], ["often", 240, 1.5], ["light", 70, 1.2]]) {
    const i = me(level, min), { picks } = m.candidates(i, D.코스, D.구간, open), r = await run(i); assert.ok(picks.length && r.answers.length, level);
    for (const v of [...picks, ...r.answers.map(x => x.course)]) { assert.equal(w.unfit(v, i), "", v.name); assert.ok(mins(v) <= min * cap + 1e-6, `${level} ${v.name}`); }
  }
  assert.ok(m.candidates(me("often", 240), D.코스, D.구간, open).picks.every(v => v.km > 5), "자주 걷는 사람에게 짧은 초급만 주지 않는다");
  assert.ok(m.candidates(me("light", 70), D.코스, D.구간, open).picks.every(v => !v.steepAny && !v.steepDown));
});
test("가볍게 걷기는 준비 중이라고, 맞는 시간이 없으면 더 길다고 알린다", async () => {
  const r = await run(me("light", 30)); assert.match(r.안내, /준비 중/); assert.match(r.안내, /30분에 맞는 코스는 아직 없어/); assert.ok(r.answers.length);
  assert.doesNotMatch((await run(me("some", 120))).안내 ?? "", /준비 중|아직 없어/);
  const none = await run(me("light", 60, { want: ["황령산"] })); assert.equal(none.kind, "지역 없음"); assert.equal(none.answers.length, 0);
});
test("더 힘들게, 더 쉽게를 따른다", () => {
  const go = 바람 => m.candidates(me("some", 120, { 바람, 기준: { effort: 9, km: 5.5 } }), D.코스, D.구간, open).picks;
  assert.ok(go(["harder"]).every(v => v.effort > 9)); assert.ok(go(["easier"]).every(v => v.effort < 9));
});
test("뛴 기록과 걸은 기록을 섞지 않는다", async () => {
  const rec = 조건 => ({ 코스: "일광산 2번", 느낌: "힘듦", 조건, 마지막구간: 1, 왕복: true, 분: 73 }), i = me("some", 120);
  assert.equal((await run(i, { record: rec({ run_km: 5 }) })).past ?? null, null);
  const r = await run(i, { record: rec({ mode: "walk", walk_min: 120 }) }); assert.ok(r.past); assert.ok(Math.abs(r.past.factor - 1) < 0.05, "걸은 기록은 걷는 식과 견준다");
  assert.ok(r.answers.every(x => x.course.effort <= r.past.effort * 0.9 + 1e-6));
  assert.equal((await run({ ...a.EMPTY, experience: "some", run_km: 5 }, { record: rec({ mode: "walk", walk_min: 120 }) })).past ?? null, null);
});
test("이유: 걷는다고 한 말은 옮기고, 달리기와 없는 쉬움과 걷기 제안은 막는다", async () => {
  const i = me("some", 120), { picks } = m.candidates(i, D.코스, D.구간, open), v = picks[0], ok = m.fallback(v, i, null);
  for (const p of picks) assert.equal(m.check(m.fallback(p, i, null), p, i, null, picks), "", p.name);
  assert.match(ok, /120분 걷는다고 해서/);
  for (const t of [" 달리기 좋아.", " 산책 코스야.", " 완만한 길이야.", " 천천히 걸어 봐.", " 5분이면 돼.", " 안전해."]) assert.notEqual(m.check(ok + t, v, i, null, picks), "", t);
  let sent; await m.fit(i, picks, null, "", async (s, x, q) => { sent = [s, JSON.parse(q.slice(5))]; throw new Error("멈춤"); });
  assert.deepEqual(sent[1].조건, { 이번방식: "산길 걷기", 산을걸어본정도: "산을 가끔 걸음", 평소걷는시간: "120분" }); assert.match(sent[0], /이번에 걷는 사람/);
});
test("구간 안내: 걷는 사람에게는 가볍게 달리기를 빼고 숫자만 남긴다", () => {
  const g = 추천행동 => ({ no: 1, guide: { 시작_km: 0, 끝_km: 1, 추천행동, 안내문구: "원래 문구", 시작높이_m: 10, 끝높이_m: 20, 평균경사_퍼센트: 3, 노면확인전: true } }), [x, y] = forWalk([g("가볍게 달리기"), g("걷기")]);
  assert.equal(guideCard(x.guide).제목, "0~1.00km"); assert.doesNotMatch(JSON.stringify(guideCard(x.guide)), /달리|원래/); assert.equal(guideCard(x.guide).표시, null); assert.equal(y.guide.안내문구, "원래 문구");
});
