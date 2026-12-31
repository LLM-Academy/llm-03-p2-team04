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
test("시간에 맞는 코스를 우선하고 없으면 긴 대안이라고 알린다", async () => {
  const run = time_min => m.personal({ ...me, time_min }, { courses: C, segments: S, control: open, ask: async () => { throw new Error("멈춤"); } });
  const enough = await run(240); assert.ok(enough.answers.length); assert.ok(enough.answers.every(x => a.round30(x.course.minutes) <= 240));
  const short = await run(10); assert.ok(short.answers.length); assert.ok(short.answers.every(x => a.round30(x.course.minutes) > 10)); assert.match(short.안내, /대안/);
});
test("대략적인 시간은 가까운 예상 시간을 우선하고 이내는 상한으로 쓴다", () => {
  const maximum = m.candidates({ ...me, time_min: 120, time_kind: "maximum" }, C, S, open);
  assert.ok(maximum.picks.length); assert.ok(maximum.picks.every(v => a.round30(v.minutes) <= 120));
  const approximate = m.candidates({ ...me, time_min: 120, time_kind: "approximate" }, C, S, open);
  assert.ok(approximate.picks.length); assert.equal(new Set(approximate.picks.map(v => Math.abs(a.round30(v.minutes) - 120))).size, 1);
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
  const timed = m.candidates({ ...five, time_min: 60 }, C, S, open, h); assert.ok(timed.picks.every(v => a.round30(v.minutes) <= 60) || timed.timeUnmet);
});
test("통제를 확인하지 못한 코스는 줄여도 추천하지 않는다", () => {
  assert.equal(m.candidates(me, C, S, () => ({ ok: false, why: "통제 확인 전" })).picks.length, 0);
});
test("AI가 없는 코스를 고르거나 숫자를 바꾸면 막는다", async () => {
  const past = m.readRecord(rec("힘듦"), S), { picks } = m.candidates(five, C, S, open, past), v = picks[0], ok = m.fallback(v, five, past);
  for (const p of picks) assert.equal(m.check(m.fallback(p, five, past), p, five, past, picks), "", p.name);
  const by = async r => (await m.fit(five, picks, past, "", async () => ({ picks: [r] })))[0].by;
  assert.equal(await by({ id: v.key, reason: ok }), "AI");
  for (const r of [{ id: "금정산#1", reason: ok }, { id: v.key, reason: ok + " 9구간도 더했어." }, { id: v.key, reason: ok.replace(v.km + "km", "9km") }, { id: v.key, reason: ok + " 심박이 높았어." }, { id: v.key, reason: ok + " 안전해." }, { id: v.key, reason: ok + " 지난번보다 조금 더 길어." }]) assert.equal(await by(r), "준비된 문장", r.reason);
});
test("말하지 않은 쉼터 선호나 가파른 길을 완만하다고 쓴 이유는 막는다", () => {
  const picks = m.candidates({ ...five, experience: "some" }, C, S, open).picks, v = picks.find(x => x.steepAny); assert.ok(v);
  const base = m.fallback(v, five, null);
  assert.match(m.check(base + " 앉을 곳을 원해서 골랐어.", v, five, null, picks), /말하지 않은/);
  assert.match(m.check(base + " 완만한 코스야.", v, five, null, picks), /가파른/);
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
  assert.deepEqual(a.cleanPlaces({ want: ["장산", "서울", "장산", "기장군"], avoid: ["기장군"], other: " 금정산 " }), { want: ["장산"], avoid: ["기장군"], been: [], other: "금정산" });
  assert.deepEqual(a.cleanPlaces({}), { want: [], avoid: [], been: [], other: null });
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
  const ask = async (sys, schema, input) => { if (schema.properties.effort) return { effort: "힘듦", liked: "good", next: "same", hurt: false, quit: false, places: [{ name: "해운대구", role: "go" }], other: null }; seen = input; throw new Error("멈춤"); };
  const r = await go2({ experience: "some", run_km: 8, want: ["기장군"] }, { record: { ...rec, 다침: true }, wish: "해운대로", ask });
  assert.ok(["장산", "운봉산"].includes(r.answers[0].course.mountain)); assert.match(seen, /"마음에듦": true/); assert.doesNotMatch(seen, /다침|hurt/);
});
test("맥락: 이름이 나왔다고 추천하지 않는다. 가 본 산은 빼고, 다시 가고 싶다면 넣는다", async () => {
  const say = (places, more = {}) => a.readPlaces({ places: places.map(([name, role]) => ({ name, role })), ...more }, ["일광산"]);
  assert.deepEqual(say([["장산", "talk"]]).want, []); assert.deepEqual(say([["장산", "been"]]).been, ["장산"]); assert.deepEqual(say([["장산", "been"], ["장산", "go"]]), { want: ["장산"], avoid: [], been: [], other: null, allow: [], start: null, anywhere: false, maybe: [], 바람: [], 없는자료: [], 못담음: null });
  assert.deepEqual(say([], { new_only: true }).been, ["일광산"]);
  const old = { ...a.EMPTY, want: ["해운대구"] }, been = a.mergePlaces(old, say([["장산", "been"]])); assert.deepEqual([been.want, been.been], [["해운대구"], ["장산"]]);
  const allowed = a.mergePlaces({ ...a.EMPTY, been: ["장산"], avoid: ["일광산"] }, say([["장산", "allow"]])); assert.deepEqual(allowed.been, []); assert.deepEqual(allowed.want, []); assert.deepEqual(allowed.avoid, ["일광산"]);
  assert.deepEqual(a.mergePlaces(been, say([["기장군", "go"]])).want, ["기장군"]); assert.deepEqual(a.mergePlaces(been, say([["기장군", "go"]])).been, ["장산"]); assert.deepEqual(a.mergePlaces(been, say([["장산", "go"]])).been, []);
  for (const experience of ["first", "some"]) for (const run_km of [3, 5, 10]) { const r = await go2({ experience, run_km, been: ["장산"] }); assert.ok(r.answers.length); assert.ok(r.answers.every(x => x.course.mountain !== "장산")); }
  assert.ok((await go2({ experience: "some", run_km: 5, want: ["해운대구"], been: ["장산"] })).answers.every(x => x.course.mountain === "운봉산"));
});
test("중간에 돌아오면 간 데까지만 세고, 다음에 더 힘든 길을 권하지 않는다", async () => {
  const rec = { 코스: "일광산 2번", 느낌: "힘듦", 조건: { run_km: 0 }, 마지막구간: 1, 왕복: true, 중단: true }, me = { experience: "first", run_km: 0 }, p = km => m.readRecord({ ...rec, 돌아온_km: km }, S2);
  const full = m.readRecord({ ...rec, 중단: false }, S2); assert.equal(p(0.72).km, 1.44); assert.ok(p(0.72).effort < full.effort / 2); assert.ok(p(0.3).effort < p(0.72).effort); assert.ok(p(null).effort < full.effort); assert.ok(Math.abs(p(99).effort - full.effort) < 0.1);
  for (const km of [0.3, 0.72, 1.5, null]) for (const 다음 of [null, "more"]) { const r = await go2(me, { record: { ...rec, 돌아온_km: km, 다음 } }); if (!r.answers.length) { assert.equal(r.kind, "맞는 코스 없음"); assert.match(r.안내, /억지로/); } for (const x of r.answers) assert.ok(x.course.effort <= r.past.effort, `${km} ${x.course.name}`); }
});
test("그만두겠다고 하면 코스를 고르지 않는다", async () => {
  const ask = async (sys, schema) => { assert.ok(schema.properties.effort, "고르기 AI를 부르면 안 됨"); return { meaning: "", effort: "힘듦", liked: null, next: "stop", quit: true, hurt: false, places: [], other: null, new_only: false, anywhere: false }; };
  const r = await go2({ experience: "first", run_km: 0 }, { record: { 코스: "일광산 2번", 느낌: "힘듦", 조건: { run_km: 0 }, 마지막구간: 1, 왕복: true }, wish: "그만둘래", ask }); assert.equal(r.kind, "쉬어 가기"); assert.equal(r.answers.length, 0);
});
test("자세한 분류: 역할마다 다르게 쓴다", () => {
  const r = a.readPlaces({ places: [["장산", "again"], ["황령산", "maybe"], ["구봉산", "later"], ["일광산", "been_bad"], ["운봉산", "talk"]].map(([name, role]) => ({ name, role })), prefs: ["easier", "없는말"], no_data: ["경치"] });
  assert.deepEqual([r.want, r.maybe, r.avoid, r.been, r.바람, r.없는자료], [["장산"], ["황령산"], ["일광산", "구봉산"], [], ["easier"], ["경치"]]);
  assert.deepEqual(a.mergePrefs(["easier", "gentle"], ["harder"]), ["gentle", "harder"]);
});
test("바라는 점: 맞는 후보 안에서만 고르고, 없으면 못 지켰다고 말한다", async () => {
  const base = { effort: 8.5, km: 5.13 }, me = { experience: "some", run_km: 8, 기준: base };
  for (const [p, ok] of [["easier", v => v.effort < base.effort], ["shorter", v => v.km < base.km], ["harder", v => v.effort > base.effort], ["longer", v => v.km > base.km], ["gentle", v => !v.steepAny], ["no_steep_down", v => !v.steepDown]]) { const r = await go2({ ...me, 바람: [p] }); assert.ok(r.answers.length && r.answers.every(x => ok(x.course)), p); assert.equal(r.안내, null, p); }
  const no = await go2({ ...me, want: ["황령산"], 바람: ["gentle"], 없는자료: ["경치"] }); assert.match(no.안내, /경치 자료는 아직 없어서/); assert.match(no.안내, /가파르지 않은 코스는 없어서/);
});
test("까닭: 힘들었던 것을 다음 코스에 반영하고, 날씨나 시간 탓이면 몸의 한계로 보지 않는다", async () => {
  assert.deepEqual(m.fromWhy(["내리막", "거리", "날씨"]), ["no_steep_down", "shorter"]); assert.deepEqual(m.bound("힘듦", { 까닭: ["날씨"] }), { limit: 1, target: 0.95 }); assert.deepEqual(m.bound("힘듦", { 까닭: ["날씨", "오르막"] }), { limit: 0.9, target: 0.75 });
  const rec = { 코스: "일광산 2번", 느낌: "적당", 조건: { run_km: 5 }, 마지막구간: 2, 왕복: true, 중단: true, 돌아온_km: 0.5 }, e = more => m.readRecord({ ...rec, ...more }, S2);
  assert.ok(e({ 까닭: ["날씨"] }).effort > e({}).effort); assert.equal(e({ 까닭: ["날씨"] }).limit, 1); assert.equal(e({ 까닭: ["날씨"], 느낌: "힘듦" }).effort, e({}).effort); assert.equal(e({ 까닭: ["날씨"], 다침: true }).effort, e({}).effort);
  const r = await go2({ experience: "some", run_km: 8 }, { record: { ...rec, 중단: false, 느낌: "힘듦", 까닭: ["내리막"] } }); assert.ok(r.answers.every(x => !x.course.steepDown));
});
test("위치: 비슷하게 맞을 때만 가까운 산이 먼저고, 말로 한 곳이 위치보다 먼저다", async () => {
  const first = async (i, near) => (await go2(i, { near })).answers[0].course.mountain, me = { experience: "some", run_km: 9 };
  const near = ["일광산", "운봉산", "장산", "황령산", "구봉산"]; assert.equal(await first(me, near), "일광산"); assert.equal(await first(me, near.toReversed()), "구봉산");
  assert.equal(await first({ ...me, want: ["장산"] }, near), "장산"); assert.deepEqual((await go2({ ...me, start: "서구" }, { near })).answers.map(x => x.course.id), (await go2(me)).answers.map(x => x.course.id));
  const x = (await go2({ experience: "first", run_km: 5 }, { near: ["황령산"] })).answers[0].course; assert.equal(x.grade, "초급"); // 가까워도 처음이면 초급만
  const r = await go2({ experience: "first", run_km: 5 }, { near: ["운봉산", "일광산"] }); assert.equal(r.answers[0].course.mountain, "운봉산"); assert.match(r.안내, /가장 가까운 운봉산/);
});
test("마지막 검사: 말과 어긋난 코스는 어디서 잘못되었든 내보내지 않는다", () => {
  const all = C2.flatMap(c => m.variants(c, S2[c.id])), v = (f, i, more = {}) => m.audit({ kind: "x", answers: [{ course: all.find(f) }], 조건: { ...a.EMPTY, ...i }, ...more }, S2);
  const jang = x => x.mountain === "장산" && !x.back; assert.equal(v(jang, { been: ["장산"] }).kind, "맞는 코스 없음"); assert.equal(v(jang, { want: ["기장군"] }).answers.length, 0); assert.equal(v(jang, {}).answers.length, 1);
  assert.equal(v(jang, { 바람: ["shorter"], 기준: { effort: 5, km: 3 } }).answers.length, 0); assert.equal(v(jang, { 바람: ["shorter"], 못지킴: ["shorter"], 기준: { effort: 5, km: 3 } }).answers.length, 1); assert.equal(v(jang, {}, { past: { effort: 5, feel: "힘듦" } }).answers.length, 0);
});
test("못 담은 말은 버리지 않고 알린다", async () => { const r = await go2({ experience: "some", run_km: 8, 못담음: "강아지와 같이" }); assert.match(r.안내, /강아지와 같이/); });

// ---------- 다양하게 (2026-12-31) ----------
test("닫힌 코스에서 갈라진 길도 함께 뺀다", async () => {
  const { withBranches } = await import("./갈림길.mjs"), d = withBranches({ 코스: C2, 구간: S2, 통제: n => ({ ok: n !== "일광산 2번", why: "통제 중", day: null }) });
  assert.ok(d.코스.filter(c => c.extra === "갈림길").length > 10); assert.ok(d.코스.every(c => a.areasOf(c.id).length)); assert.ok(!d.코스.some(c => c.extra === "갈림길" && c.mountain === "황령산"), "황령산은 폐쇄 노선 이름을 몰라 새 갈래를 만들지 않는다");
  for (const experience of ["first", "some", "often"]) for (const run_km of [0, 3, 5, 8, 15]) { const r = await m.personal({ ...a.EMPTY, experience, run_km }, { courses: d.코스, segments: d.구간, control: d.통제, ask: dead }); assert.ok(r.answers.length); assert.ok(r.answers.every(x => x.course.mountain !== "일광산")); assert.ok(r.answers.every(x => m.check(x.reason, { change: "", ...x.course, base: x.course.base ?? x.course.id }, { ...a.EMPTY, experience, run_km }, null, []) === ""), r.answers.map(x => x.reason).join()); if (experience === "first") assert.ok(r.answers.every(x => x.course.grade === "초급")); }
});
test("더 힘들게: 견줄 코스가 없으면 원래 권했을 코스보다 힘든 것을 준다", async () => {
  const plain = (await go2({ experience: "some", run_km: 5 })).answers[0].course, hard = (await go2({ experience: "some", run_km: 5, 바람: ["harder"] })).answers, easy = (await go2({ experience: "some", run_km: 5, 바람: ["easier"] })).answers;
  assert.ok(hard.length && hard.every(x => x.course.effort > plain.effort)); assert.ok(easy.length && easy.every(x => x.course.effort < plain.effort));
});
test("AI가 같은 산만 고르면 다른 산으로 채운다", async () => {
  const { picks } = m.candidates(five, C2, S2, open2), one = picks[0], r = await m.fit(five, picks, null, "", async () => ({ picks: [{ id: one.key, reason: m.fallback(one, five, null) }, { id: one.key, reason: "" }] }));
  assert.equal(r[0].by, "AI"); assert.ok(r.length >= 2); assert.equal(new Set(r.map(x => x.course.mountain)).size, r.length);
});
test("왔던 길로 되돌아오기 싫다고 하면 되돌아오는 코스를 주지 않는다", async () => {
  const { withBranches } = await import("./갈림길.mjs"), d = withBranches({ 코스: C2, 구간: S2, 통제: open2 });
  for (const experience of ["first", "some"]) { const r = await m.personal({ ...a.EMPTY, experience, run_km: 5, 바람: ["loop"] }, { courses: d.코스, segments: d.구간, control: d.통제, ask: dead }); assert.ok(r.answers.length); assert.ok(r.answers.every(x => !x.course.back)); }
});
