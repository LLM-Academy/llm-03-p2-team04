import { test } from "node:test";
import assert from "node:assert/strict";
import { Coach, makeLegs, project, danger, RULE } from "./coach.mjs";
import { Runner, fakeLine, sunsetOf } from "./가상러너.mjs";
import { readAnswer } from "./answer.mjs";
import * as m from "../추천_에이전트/맞춤.mjs";
import { loadCourses } from "../추천_에이전트/agent.mjs";

const S = m.loadSegments();
const make = (id, o = {}) => { const legs = makeLegs(S[id], o.last, o.back); return new Coach({ legs, line: fakeLine(legs.at(-1).to, o.back), age: "age" in o ? o.age : 30, sunset: o.sunset ?? null }); };
const run = (c, scene, until = 6 * 3600) => { const r = new Runner(scene, c); while (r.t < until && !["끝", "도움 요청"].includes(c.mode)) c.step(r.next(5)); return c.log.map(e => e.type); };
const on = (c, s) => { const L = c.line, i = Math.max(1, L.findIndex(q => q.s >= s)), a = L[i - 1], b = L[i], k = (s - a.s) / (b.s - a.s); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; };
const feed = (c, n, f) => { const out = []; for (let i = 0; i < n; i++) out.push(...c.step({ t: (c.t ?? 0) + 5, acc: 8, hr: 120, v: 1, ...on(c, c.s), ...f(i) })); return out.map(e => e.type); };

test("하루: 심박 높음 → 이탈 → 복귀 → 완주", () => {
  const log = run(make("일광산 2번"), "하루");
  let at = -1;
  for (const x of ["심박 높음", "이탈", "길 안내", "복귀", "완주"]) { const i = log.indexOf(x, at + 1); assert.ok(i > at, `${x} 없음: ${log}`); at = i; }
  assert.equal(log.filter(x => x === "이탈").length, 1);
});
test("다섯 코스와 줄인 코스를 모두 끝까지 간다", () => {
  for (const id of Object.keys(S)) {
    assert.equal(run(make(id), "하루").at(-1), "완주", id);
    for (let n = 1; n < S[id].length; n++) if (S[id].slice(0, n).every(s => s.up !== null)) { const c = make(id, { last: n, back: true }); assert.equal(run(c, "하루").at(-1), "완주", `${id} ${n}`); }
  }
});
test("쉬어도 심박이 안 내려오고 답이 없으면 도움 요청", () => {
  const c = make("일광산 2번"), log = run(c, "이상");
  assert.deepEqual(log.slice(-3), ["심박 높음", "안 내려오는 심박", "답 없음"]);
  const e = c.log.slice(-2); assert.ok(e[1].t - e[0].t >= RULE.reply); assert.match(e[1].say, /119/);
});
test("대답에 따라 움직인다", () => {
  const ask = () => { const c = make("일광산 2번"), r = new Runner("이상", c); while (c.mode !== "묻는 중") c.step(r.next(5)); return c; };
  for (const [k, mode] of [["ok", "가는 중"], ["tired", "쉬는 중"], ["quit", "쉬는 중"], ["unsafe", "쉬는 중"], ["hurt", "도움 요청"], ["lost", "도움 요청"], ["unclear", "묻는 중"]]) { const c = ask(); assert.equal(c.reply(k).length, 1); assert.equal(c.mode, mode, k); }
  const c = ask(); c.reply("unclear"); feed(c, 13, () => ({})); assert.equal(c.mode, "도움 요청", "못 알아들어도 기다리는 시간은 늘지 않는다");
});
test("위험 상황에서 되돌아갈 길을 단정하지 않는다", () => {
  for (const kind of ["quit", "unsafe"]) {
    const c = make("일광산 2번"); c.t = 0; c.out = []; c.ask("직접 부름", "괜찮아?");
    const text = c.reply(kind)[0].say;
    assert.match(text, /길을 모르거나/); assert.match(text, /119/); assert.doesNotMatch(text, /돌아가면 돼|돌아가도 괜찮아/);
  }
});
test("한 번 튄 위치나 흐린 위치로는 이탈이라고 하지 않는다", () => {
  const c = make("일광산 2번"); feed(c, 5, () => ({}));
  const far = p => ({ x: p.x + 200, y: p.y - 200 });
  assert.deepEqual(feed(c, 2, i => i ? {} : far(on(c, c.s))), []);
  assert.deepEqual(feed(c, 20, () => ({ ...far(on(c, c.s)), acc: 90 })), ["위치 흐림"]);
  assert.equal(c.off, false);
});
test("이탈하면 지나온 자국으로만 안내하고, 더 멀어지면 다시 알린다", () => {
  const c = make("일광산 2번"); feed(c, 40, i => on(c, i * 5));
  const base = on(c, c.s), out = [];
  let x = 0; const go = (n, d) => out.push(...feed(c, n, () => ({ x: base.x + (x += d), y: base.y - x })));
  go(14, 6); assert.deepEqual(out, ["이탈", "길 안내"]); assert.match(c.log.at(-1).say, /왔던 길로 (북|남|동|서|북동|남동|남서|북서)쪽, 약 \d+m/);
  assert.ok(c.left >= project(c.line, { x: base.x + x, y: base.y - x }, c.s).d - 1, "돌아갈 거리를 실제보다 짧게 말하지 않는다");
  go(8, 6); assert.equal(out.at(-1), "반대 방향");
  go(12, -11); assert.equal(out.at(-1), "복귀"); assert.equal(c.off, false);
});
test("이탈한 채 위치가 흐려지면 움직이지 말라고 한다", () => {
  const c = make("일광산 2번"), base = on(c, 0); feed(c, 2, () => base); feed(c, 14, i => ({ x: base.x + i * 8, y: base.y - i * 8 }));
  assert.ok(c.off); assert.deepEqual(feed(c, 14, () => ({ acc: 200 })), ["위치 흐림"]); assert.match(c.log.at(-1).say, /움직이지 말고.*119/);
});
test("해 질 때가 가까우면 한 번만 알린다", () => {
  const log = run(make("일광산 2번", { sunset: sunsetOf("늦음") }), "늦음");
  assert.equal(log.filter(x => x === "늦음").length, 1);
  assert.ok(!run(make("일광산 2번", { sunset: 5 * 3600 }), "하루").includes("늦음"));
});
test("나이를 모르면 심박으로 판단하지 않는다", () => {
  const log = run(make("일광산 2번", { age: null }), "하루");
  assert.ok(!log.includes("심박 높음")); assert.equal(log.at(-1), "완주");
});
test("갔던 길로 돌아올 때 갈 때와 올 때를 섞지 않는다", () => {
  const line = fakeLine(3840, true);
  assert.ok(project(line, on({ line }, 1900), 1890).s < 1920); assert.ok(Math.abs(project(line, on({ line }, 2100), 2090).s - 2100) < 5);
});
test("남긴 기록을 추천 에이전트가 읽어 구간을 줄인다", () => {
  const c = make("일광산 2번"); run(c, "하루");
  const i = { experience: "first", run_km: 5, time_min: 180 }, rec = c.record("일광산 2번", "힘듦", i), past = m.readRecord(rec, S);
  assert.equal(rec.구간별.length, 4); assert.equal(past.last, 4); assert.ok(past.hard, "힘들었던 구간을 찾는다");
  const { picks } = m.candidates(i, loadCourses(), S, () => ({ ok: true }), past);
  assert.ok(picks.some(v => /구간을 뺌/.test(v.change)));
});
test("심박이 높으면 한 번만 알리고 상태를 바꾸지 않는다", () => {
  const c = make("일광산 2번"); assert.deepEqual(feed(c, 60, () => ({ hr: 185 })), ["심박 높음"]); assert.equal(c.mode, "가는 중"); assert.equal(c.log[0].say, "심박이 많이 높아.");
  feed(c, 2, () => ({ hr: 120 })); assert.deepEqual(feed(c, 20, () => ({ hr: 185 })), ["심박 높음"], "내려왔다가 다시 높아지면 알린다");
});
test("쉬겠다고 한 뒤 다시 움직이면 말없이 이어 간다", () => {
  const c = make("일광산 2번"); feed(c, 2, () => ({})); c.ask("직접 부름", "무슨 일이야?"); c.reply("tired"); assert.equal(c.mode, "쉬는 중");
  assert.deepEqual(feed(c, 1, () => ({ hr: 160 })), []); assert.equal(c.mode, "가는 중");
});
test("산들은 걷기 · 뛰기 · 쉬기를 시키지 않고, 안전하다거나 병이라고 말하지 않는다", () => {
  const all = Object.keys(S).flatMap(id => ["하루", "이상", "늦음"].flatMap(x => { const c = make(id, { sunset: sunsetOf(x) }); run(c, x); return c.log; }));
  for (const e of all) assert.doesNotMatch(e.say, /안전|병|빨리|포기|걷|걸어|뛰|달리|천천히|쉬자|돌아가자$/, e.say);
});
test("위험한 말은 AI를 부르지 않고 코드가 잡는다", async () => {
  const never = async () => assert.fail("AI를 부름");
  for (const t of ["가슴이 좀 답답해", "어지러워", "발목 접질렀어", "숨을 못 쉬겠어"]) { assert.ok(danger(t), t); assert.equal((await readAnswer(t, never)).kind, "hurt"); }
  assert.equal((await readAnswer("응 괜찮아", async () => ({ kind: "ok" }))).kind, "ok");
  assert.equal((await readAnswer("응", async () => { throw new Error("멈춤"); })).kind, "unclear", "AI가 멈추면 괜찮다고 보지 않는다");
  assert.equal((await readAnswer("응", async () => ({ kind: "아무거나" }))).kind, "unclear");
});
test("증상과 조난을 감지하고 다른 증상의 부정으로 지우지 않는다", async () => {
  const never = async () => assert.fail("AI를 부름");
  for (const t of ["숨쉬기 힘들어", "길을 잃었어", "다리가 아파", "어지럽지만 다친 곳은 없어"]) {
    assert.equal(danger(t), true, t); assert.equal((await readAnswer(t, never)).kind, "hurt", t);
  }
});

test("기록에는 심박 숫자 대신 힘든 구간만 남는다", () => {
  const c = make("일광산 2번"), leg = (구간, hr) => ({ 구간, 방향: "가기", 초: 600, 심박합: hr * 600, 심박초: 600, known: true });
  c.stats = { a: leg(1, 130), b: leg(2, 175) }; const r = c.record("일광산 2번", "힘듦", { run_km: 5 });
  assert.doesNotMatch(JSON.stringify(r), /심박|175/); assert.deepEqual(r.힘든구간, { 구간: 2, 방향: "가기" });
  assert.deepEqual(m.readRecord(r, m.loadSegments()).hard, { no: 2, way: "갈 때" });
  c.stats = { a: leg(1, 150), b: leg(2, 152) }; assert.equal(c.record("일광산 2번", "적당", { run_km: 5 }).힘든구간, null);
});

test("부정하는 말: 분명히 아니라고 하면 다시 묻고, 나머지 위험한 말은 바로 아픔이다", async () => {
  const { readAnswer: read } = await import("./answer.mjs"), { Coach: C, makeLegs: legs, maybeDenied } = await import("./coach.mjs");
  const say = (kind, denied) => async () => ({ kind, denied }), never = async () => { throw new Error("부르면 안 됨"); };
  assert.equal((await read("가슴 안 아파, 괜찮아", say("ok", true))).kind, "check");
  assert.equal((await read("어지러웠지만 이제 문제없어", say("ok", false))).kind, "hurt");
  assert.equal((await read("다친 건 아니고 사진", never)).kind, "hurt"); // AI가 멈추면 아픔으로 본다
  for (const t of ["가슴이 아파", "숨이 안 쉬어져", "도와줘 움직일 수 없어", "발목을 삐었어"]) { assert.equal(maybeDenied(t), false, t); assert.deepEqual(await read(t, never), { kind: "hurt", by: "코드" }); }
  const c = new C({ legs: legs([{ no: 1, km: 1, rise: 0, up: 0, slope: 0 }], 1, false), line: [{ x: 0, y: 0, s: 0 }, { x: 1000, y: 0, s: 1000 }] });
  c.t = 0; c.out = []; c.ask("직접 부름", "괜찮아?"); assert.match(c.reply("check")[0].say, /아픈 데는 없는 거지/); assert.equal(c.mode, "묻는 중"); assert.equal(c.since, 0);
  c.reply("ok"); assert.equal(c.mode, "가는 중");
});
