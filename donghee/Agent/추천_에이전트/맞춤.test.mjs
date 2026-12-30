import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as a from "./agent.mjs";
import * as m from "./맞춤.mjs";
const C = a.loadCourses(), S = m.loadSegments(), open = () => ({ ok: true }), rec = n => JSON.parse(readFileSync(new URL(`./시험자료/기록_${n}.json`, import.meta.url), "utf8"));
const me = { experience: "first", run_km: 3, time_min: null }, five = { ...me, run_km: 5 };
const good = v => (v.picks ?? v)[0];

test("구간을 줄인 코스의 숫자를 계산한다", () => {
  assert.equal(Object.values(S).flat().length, 31);
  const v = m.variants(C.find(c => c.id === "일광산 2번"), S["일광산 2번"]);
  assert.equal(v.length, 4);
  assert.deepEqual([v[1].km, v[1].up, v[1].grade], [3.84, 152, "초급"]);
  assert.equal(m.variants(C.find(c => c.id === "운봉산 둘레길"), S["운봉산 둘레길"])[1].up, 178);
});
test("처음: 기본 코스가 맞으면 그대로, 없으면 줄인 코스", async () => {
  const run = i => m.personal(i, { courses: C, segments: S, control: open, ask: async () => { throw new Error("멈춤"); } });
  assert.equal((await run({ ...five, experience: "some" })).kind, "기본 코스");
  const r = await run(me); assert.equal(r.kind, "기본 코스를 줄인 코스"); assert.equal(r.answers[0].course.grade, "초급"); assert.ok(r.answers[0].course.back);
});
test("처음이면 평소 거리와 말한 시간에 상관없이 초급만 준다", async () => {
  for (const run_km of [0, 1, 3, 5, 10, 21]) for (const time_min of [null, 45, 240]) {
    const i = { ...me, run_km, time_min }; let sent;
    const r = await m.personal(i, { courses: C, segments: S, control: open, ask: async (s, x, input) => { sent = JSON.parse(input.slice(5)); throw new Error("멈춤"); } });
    assert.equal(r.answers[0].course.grade, "초급"); assert.ok(sent.후보.every(v => v.grade === "초급"), "AI에게도 초급만 준다");
    assert.equal(r.answers[0].problem, "멈춤"); assert.equal(m.check(r.answers[0].reason, r.answers[0].course, i, null, r.picks), ""); if (!run_km) assert.equal(r.answers[0].course.pace, "mix");
  }
});
test("기록: 힘들었으면 줄이고 여유 있었으면 늘린다", () => {
  const h = m.readRecord(rec("힘듦"), S), e = m.readRecord(rec("여유"), S);
  assert.deepEqual(h.hard, { no: 2, way: "갈 때" }); assert.ok(h.factor > 1.2); assert.ok(e.factor < 0.9);
  const down = m.candidates(five, C, S, open, h).picks, up = m.candidates({ ...five, experience: "some" }, C, S, open, e).picks;
  assert.ok(down.every(v => v.pace === "mix")); assert.ok(down.length && down.every(v => v.effort <= h.effort * 0.9)); assert.ok(down.some(v => /구간을 뺌/.test(v.change)));
  assert.ok(up.length && up.every(v => v.effort <= e.effort * 1.5)); assert.ok(up.some(v => v.effort > e.effort));
  assert.deepEqual(m.candidates({ ...five, time_min: 60 }, C, S, open, h).picks, down, "말한 시간으로 빼지 않는다");
});
test("통제를 확인하지 못한 코스는 줄여도 추천하지 않는다", () => {
  assert.equal(m.candidates(me, C, S, () => ({ ok: false, why: "통제 확인 전" })).picks.length, 0);
});
test("AI가 없는 코스를 고르거나 숫자를 바꾸면 막는다", async () => {
  const past = m.readRecord(rec("힘듦"), S), { picks } = m.candidates(five, C, S, open, past), v = picks[0], ok = m.fallback(v, five, past);
  for (const p of picks) assert.equal(m.check(m.fallback(p, five, past), p, five, past, picks), "", p.name);
  const by = async r => (await m.fit(five, picks, past, "", async () => r)).by;
  assert.equal(await by({ id: v.key, reason: ok }), "AI");
  for (const r of [{ id: "금정산#1", reason: ok }, { id: v.key, reason: ok + " 9구간도 더했어." }, { id: v.key, reason: ok.replace(v.km + "km", "9km") }, { id: v.key, reason: ok + " 심박이 높았어." }, { id: v.key, reason: ok + " 안전해." }, { id: v.key, reason: ok + " 지난번보다 조금 더 길어." }]) assert.equal(await by(r), "준비된 문장", r.reason);
});
test("심박과 구간별 시간은 AI에 보내지 않는다", async () => {
  let sent = "";
  await m.personal(five, { courses: C, segments: S, control: open, record: rec("힘듦"), ask: async (s, x, input) => { sent = input; throw new Error("멈춤"); } });
  assert.ok(sent.includes("힘들었던구간")); assert.doesNotMatch(sent, /심박|"분"|기록_/);
  assert.deepEqual(Object.keys(JSON.parse(sent.slice(5)).지난번), ["느낌", "예상보다", "힘들었던구간"]);
});
test("워치 없이 느낌만으로도 맞춘다", () => {
  const base = { 코스: "일광산 2번", 조건: five }, r = x => m.readRecord({ ...base, ...x }, S);
  const h = r({ 느낌: "힘듦", 분: 92 }), w = m.readRecord(rec("힘듦"), S);
  assert.ok(Math.abs(h.effort - w.effort) < 0.01); assert.equal(h.factor.toFixed(2), w.factor.toFixed(2)); assert.equal(h.hard, null);
  const down = m.candidates(five, C, S, open, h).picks;
  assert.ok(down.length && down.every(v => v.effort <= h.effort * 0.9));
  assert.equal(r({ 느낌: "적당" }).factor, 1, "시간을 안 쓰면 보통 빠르기로 본다");
  assert.equal(r({ 느낌: "적당", 마지막구간: 1, 왕복: true }).km, 3.84);
  assert.ok(m.readRecord({ 코스: "운봉산 둘레길", 느낌: "여유", 조건: five }, S).effort > 10);
  for (const x of [{ 느낌: "적당", 마지막구간: 9 }, { 느낌: "좋음" }]) assert.throws(() => r(x));
});
test("여러 기록: 지난번을 기준으로 하고 그 전 기록은 절반씩만 반영한다", () => {
  const r = (느낌, 마지막구간 = 2, 분 = null) => ({ 코스: "일광산 2번", 느낌, 마지막구간, 왕복: true, 분, 조건: five }), read = (...l) => m.readRecords(l, S), near = (x, y) => assert.ok(Math.abs(x - y) < 1e-9, x + " != " + y);
  assert.deepEqual(read(r("적당")), m.readRecord(r("적당"), S), "하나면 예전과 같다");
  const two = read(r("적당"), r("힘듦"), r("힘듦")); near(two.target, (1 + 0.75 * 0.75) / 1.75); assert.match(two.trend, /조심/); assert.equal(two.feel, "적당");
  const bad = read(r("힘듦"), r("여유"), r("여유"), r("여유"), r("여유")); assert.equal(bad.limit, 0.9, "지난번이 힘들었으면 전에 여유 있었어도 늘리지 않는다"); assert.ok(bad.target <= 0.9 && bad.target > 0.75);
  const down = m.candidates({ ...five, experience: "some" }, C, S, open, bad).picks; assert.ok(down.length && down.every(v => v.effort <= bad.effort * 0.9 + 1e-9));
  assert.equal(read(r("적당"), r("여유", 1)).target, undefined, "훨씬 쉬운 코스가 여유로웠던 것은 보지 않는다");
  assert.ok(read(r("적당", 1), r("적당")).target > 1, "더 힘든 코스도 괜찮았으면 조금 더 간다");
  assert.equal(read(r("적당", 1), r("힘듦")).target, undefined, "훨씬 힘든 코스가 힘들었던 것은 보지 않는다");
  const slow = m.readRecord(r("적당", 2, 200), S).factor; near(read(r("적당"), r("적당", 2, 200)).factor, slow); assert.ok(slow > 1);
  assert.equal(read(r("적당"), { 코스: "없는 코스" }).target, undefined, "틀린 예전 기록은 뺀다"); assert.throws(() => read({ 코스: "없는 코스" }, r("적당")));
  assert.equal(read(...Array(5).fill(r("적당")), r("힘듦")).target, 1, "5개까지만 본다");
});
test("여러 기록: AI에는 줄인 말만 보낸다", async () => {
  let sent; const record = rec("여러번");
  const x = await m.personal({ ...five, experience: "some" }, { courses: C, segments: S, control: open, record, ask: async (s, y, input) => { sent = JSON.parse(input.slice(5)); throw new Error("멈춤"); } });
  assert.match(sent.최근흐름, /조심/); assert.equal(x.kind, "기록에 맞춘 코스"); assert.doesNotMatch(JSON.stringify(sent), /기록id|날짜|"분"/);
});
test("쉬어 갈 곳: 지나는 곳만 붙이고, 비슷하면 있는 쪽을 먼저 보며, 힘든 정도의 한도는 그대로다", async () => {
  const { loadRests } = await import("../../데이터베이스/db.mjs"), R = loadRests(), v = m.variants(C.find(c => c.id === "일광산 2번"), S["일광산 2번"]);
  const one = m.restsOn(v[1], R); assert.ok(one.length && one.every(r => r.km <= v[1].turn && r.코스 === "일광산 2번")); assert.ok(one.some(r => r.이름 === "만화정" && r.앉을곳)); assert.equal(one.find(r => r.km === 0.01).앉을곳, false, "출발점 벤치는 쉬어 갈 곳으로 세지 않는다");
  assert.ok(m.restsOn(v[0], R).length > one.length);
  const a1 = m.candidates(five, C, S, open).picks, b1 = m.candidates(five, C, S, open, null, R).picks, seat = l => l.findIndex(x => m.restsOn(x, R).some(r => r.앉을곳));
  assert.ok(seat(b1) <= seat(a1) && seat(b1) >= 0); assert.ok(b1.every(x => x.effort <= five.run_km * 2.3 && x.grade === "초급"));
  assert.deepEqual(b1.map(x => x.key).sort(), a1.map(x => x.key).sort(), "쉬어 갈 곳 때문에 후보에서 빠지는 코스는 없다");
  assert.deepEqual(m.payload(five, b1, null, "").후보.map(x => Array.isArray(x.쉬어갈곳)), b1.map(() => true));
});

// ---------- 지역과 느낌 (2026-12-30) ----------
const C2 = a.loadCourses(), S2 = m.loadSegments(), open2 = () => ({ ok: true, day: null }), dead = async () => { throw new Error("멈춤"); };
const go2 = (i, more = {}) => m.personal({ ...a.EMPTY, ...i }, { courses: C2, segments: S2, control: open2, ask: dead, ...more });
test("지역: 말한 곳의 산만 고르고, 없으면 바꾸지 않고 묻는다", async () => {
  for (const experience of ["first", "some"]) for (const [want, ok] of [[["해운대구"], ["장산", "운봉산"]], [["기장군"], ["일광산"]], ...(experience === "some" ? [[["황령산"], ["황령산"]]] : [])]) {
    const r = await go2({ experience, run_km: 10, want }); assert.ok(r.answers.length, want[0]); for (const x of r.answers) assert.ok(ok.includes(x.course.mountain), `${want}: ${x.course.name}`);
  }
  const none = await go2({ experience: "some", run_km: 10, want: ["영도구"] }); assert.equal(none.kind, "지역 없음"); assert.equal(none.answers.length, 0); assert.match(none.안내, /영도구 쪽에는 아직 준비한 코스가 없어/);
  const hard = await go2({ experience: "first", run_km: 10, want: ["황령산"] }); assert.equal(hard.kind, "지역 없음"); // 황령산에는 초급이 없다
  const shut = await go2({ experience: "some", run_km: 10, want: ["기장군"] }, { control: () => ({ ok: false, why: "통제 중", day: null }) }); assert.equal(shut.kind, "지역 없음"); assert.match(shut.안내, /지금 맞는 코스가 없어/);
  const not = await go2({ experience: "some", run_km: 10, want: ["해운대구"], avoid: ["장산"] }); assert.ok(not.answers.every(x => x.course.mountain === "운봉산"));
});
test("지역: 정해 둔 이름만 받고, 싫다고 한 곳이 먼저다", () => {
  assert.deepEqual(a.cleanPlaces({ want: ["장산", "서울", "장산", "기장군"], avoid: ["기장군"], other: " 금정산 " }), { want: ["장산"], avoid: ["기장군"], other: "금정산" });
  assert.deepEqual(a.cleanPlaces({}), { want: [], avoid: [], other: null });
});
test("느낌: 힘들었지만 좋았으면 비슷한 데까지, 다쳤으면 무엇을 바라든 줄인다", async () => {
  assert.deepEqual(m.bound("힘듦"), { limit: 0.9, target: 0.75 }); assert.deepEqual(m.bound("힘듦", { 좋았음: true }), { limit: 1, target: 0.95 });
  assert.deepEqual(m.bound("힘듦", { 좋았음: true, 다음: "more" }), { limit: 1, target: 1 }); assert.deepEqual(m.bound("여유", { 다침: true, 다음: "more" }), { limit: 0.9, target: 0.75 });
  assert.deepEqual(m.bound("힘듦", { 좋았음: true, 다음: "less" }), { limit: 0.9, target: 0.75 }); assert.deepEqual(m.bound("적당", { 좋았음: true }), { limit: 1.1, target: 1 });
  const rec = { 코스: "황령산 2번", 느낌: "힘듦", 조건: { run_km: 8 }, 마지막구간: 3, 왕복: true }, me = { experience: "some", run_km: 8 };
  const more = await go2(me, { record: { ...rec, 좋았음: true, 다음: "more" } }); assert.ok(more.answers[0].course.effort <= more.past.effort); assert.match(more.안내, /비슷한 데까지만/);
  const easy = { ...rec, 느낌: "여유", 마지막구간: 1 };
  for (const list of [[{ ...rec, 다침: true, 다음: "more" }], [{ ...rec, 느낌: "여유", 다침: true }, easy, easy]]) { const r = await go2(me, { record: list }); assert.ok(r.answers[0].course.effort <= r.past.effort * 0.9 + 1e-9); }
});
test("부탁에 적은 말은 AI가 나누고 코드가 지킨다. 아픈 이야기는 따로 AI에 보내지 않는다", async () => {
  const rec = { 코스: "황령산 2번", 느낌: "힘듦", 조건: { run_km: 8 }, 마지막구간: 3, 왕복: true }; let seen = "";
  const ask = async (sys, schema, input) => { if (schema.properties.effort) return { effort: "힘듦", liked: "good", next: "same", hurt: false, want: ["해운대구"], avoid: [], other: null }; seen = input; throw new Error("멈춤"); };
  const r = await go2({ experience: "some", run_km: 8, want: ["기장군"] }, { record: { ...rec, 다침: true }, wish: "해운대로", ask });
  assert.ok(["장산", "운봉산"].includes(r.answers[0].course.mountain)); assert.match(seen, /"마음에듦": true/); assert.doesNotMatch(seen, /다침|hurt/);
});
