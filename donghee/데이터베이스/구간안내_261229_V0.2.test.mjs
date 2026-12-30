import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as g from "./구간안내_261229_V0.2.mjs";
import * as m from "../Agent/추천_에이전트/맞춤.mjs";
import { loadCourses } from "../Agent/추천_에이전트/agent.mjs";
import { Runner, fakeLine } from "../Agent/동행코치/가상러너.mjs";
import { GuideCoach, makeLegs, guideCard } from "../Agent/동행코치/구간안내코치_261229_V0.2.mjs";
import { vertical, profile } from "../앱/고도.mjs";
import { tables } from "./자료옮기기.mjs";

const S = g.loadGuides(), OLD = m.loadSegments(), rows = g.guideRows(), courses = loadCourses(), open = () => ({ ok: true });
const make = (id, last, back = false) => { const legs = makeLegs(S[id], last ?? S[id].length, back); return new GuideCoach({ legs, line: fakeLine(legs.at(-1).to, back), age: 30 }); };
const run = (c, scene = "하루") => { const r = new Runner(scene, c); while (r.t < 6 * 3600 && !["끝", "도움 요청"].includes(c.mode)) c.step(r.next(5)); return c.log; };

test("49구간의 숫자와 문구가 현정의 표와 같다", () => {
  assert.equal(rows.length, 49);
  for (const r of rows) { const s = S[r.코스명][r.안내번호 - 1]; assert.deepEqual([s.end, s.h0, s.h1, s.up, s.slope, s.guide.추천행동, s.guide.안내문구], [+r.끝_km, +r.시작높이_m, +r.끝높이_m, +r.오르막_m, +r.평균경사_퍼센트, r.추천행동, r.안내문구]); }
});
test("코스 끝까지 이어지고, 안내가 없는 곳은 운봉산 끝뿐이다", () => {
  for (const c of courses) { assert.ok(Math.abs(S[c.id].at(-1).end - c.km) <= 0.011, c.id); assert.ok(Math.abs(S[c.id].reduce((t, s) => t + s.km, 0) - c.km) < 0.02, c.id); }
  const none = Object.entries(S).flatMap(([id, l]) => l.filter(s => !s.guide).map(s => [id, s.no, s.km, s.up])); assert.deepEqual(none, [["운봉산 둘레길", 11, 0.22, null]]);
});
test("틀린 표는 받지 않는다", () => {
  const bad = f => assert.throws(() => g.loadGuides(rows.map((r, i) => i === 1 ? { ...r, ...f } : r)));
  bad({ 추천행동: "전력 질주" }); bad({ 안내문구: "" }); bad({ 시작_km: "0.60" }); bad({ 평균경사_퍼센트: "" }); assert.throws(() => g.loadGuides(rows.filter(r => r.산 !== "장산")));
});
test("추천: 줄인 코스와 높이 계산이 새 구간으로 돌아간다", () => {
  for (const c of courses) for (const v of m.variants(c, S[c.id])) { assert.ok(v.effort > 0 && v.km > 0, v.name); assert.ok(profile(S[c.id], v.last, v.back).every(p => Number.isFinite(p.h))); vertical(S[c.id], v.last, v.back, v.up); }
  for (const run_km of [3, 5, 10]) for (const experience of ["first", "some"]) assert.ok(m.candidates({ experience, run_km }, courses, S, open).picks.length, `${experience} ${run_km}`);
  assert.equal(m.candidates({ experience: "first", run_km: 5 }, courses, S, () => ({ ok: false, why: "통제" })).picks.length, 0);
});
test("코치: 가는 길에서는 구간마다 한 번, 표의 문구로 알린다", () => {
  for (const id of Object.keys(S)) {
    const log = run(make(id)), said = log.filter(e => e.type === "구간 안내"), want = S[id].filter(s => s.guide);
    assert.equal(log.at(-1).type, "완주", id); assert.deepEqual(said.map(e => [e.구간, e.say]), want.map(s => [s.no, s.guide.안내문구]), id);
    assert.equal(log.filter(e => e.type === "구간 안내 없음").length, id === "운봉산 둘레길" ? 1 : 0);
  }
});
test("코치: 모든 줄인 왕복을 끝까지 가고, 돌아오는 길에는 가는 길의 문구를 쓰지 않는다", () => {
  for (const id of Object.keys(S)) for (let n = 1; n < S[id].length; n++) if (S[id].slice(0, n).every(s => s.up !== null)) {
    const log = run(make(id, n, true)), i = log.findIndex(e => e.type === "구간 안내 없음");
    assert.equal(log.at(-1).type, "완주", `${id} ${n}`); assert.ok(i > 0); assert.ok(!log.slice(i + 1).some(e => /^구간 안내/.test(e.type)), `${id} ${n}`);
  }
});
test("코치: 가볍게 달리기에만 노면 확인 전이 붙는다", () => {
  const l = Object.values(S).flat().filter(s => s.guide?.추천행동 === "가볍게 달리기"); assert.equal(l.length, 13);
  for (const s of Object.values(S).flat().filter(s => s.guide)) assert.equal(guideCard(s.guide).표시, l.includes(s) ? "노면 확인 전" : null);
});
test("코치: 화면의 다섯 칸이 현정의 앱전용 표(md)와 49줄 모두 같다", () => {
  const md = readFileSync(new URL(encodeURI("../../hyeonjeong/앱용코스/5개산 구간안내 앱전용.md"), import.meta.url), "utf8"), want = [...md.matchAll(/^\| *([\d.]+~[\d.]+) *\| *(\d+→\d+) *\| *([\d.]+)% *\| *([^|]+?) *\| *([^|]+?) *\|/gm)].map(m => m.slice(1, 6).join("|"));
  const order = ["너덜겅 탐방로", "운봉산 둘레길", "황령산 2번", "일광산 2번", "엄광산 3번"], got = order.flatMap(id => run(make(id)).filter(e => e.카드).map(({ 카드: c }) => { const [k, act] = c.제목.split("km · "), n = c.숫자.match(/높이 (.+)m · 평균 경사 (.+)% /); return [k, n[1], n[2], act, c.문구].join("|"); }));
  assert.equal(want.length, 49); assert.deepEqual(got, want);
});
test("코치: 이탈과 도움 요청 중에는 구간 안내를 하지 않는다", () => {
  for (const id of Object.keys(S)) for (const scene of ["하루", "이상"]) { let off = false, stop = false; for (const e of run(make(id), scene)) { if (e.type === "이탈") off = true; if (e.type === "복귀") off = false; if (/안 내려오는|답 없음/.test(e.type)) stop = true; if (/^구간 안내/.test(e.type)) assert.ok(!off && !stop, id); } }
});
test("기록: 새 기록은 그대로, 예전 기록은 거리로 옮긴다", () => {
  const c = make("일광산 2번"); run(c); const now = c.record("일광산 2번", "힘듦", { run_km: 5 });
  assert.equal(now.구간표, "V0.2"); assert.equal(g.moveRecord(now, S), now); assert.equal(m.readRecord(now, S).last, 5);
  const old = { 코스: "일광산 2번", 느낌: "힘듦", 조건: { run_km: 5 }, 마지막구간: 4, 왕복: false, 분: 95 }, moved = g.moveRecord(old, S);
  assert.equal(moved.마지막구간, 5, "예전 4구간은 코스 끝"); assert.equal(m.readRecord(moved, S).minutes, 95);
  const legs = g.moveRecord({ 코스: "황령산 2번", 느낌: "적당", 조건: { run_km: 5 }, 구간별: [{ 구간: 1, 방향: "가기", 분: 5 }, { 구간: 1, 방향: "오기", 분: 4.5 }] }, S);
  assert.deepEqual([legs.마지막구간, legs.왕복, legs.분], [1, true, 9.5]);
  for (const id of Object.keys(OLD)) for (const s of OLD[id]) for (const 왕복 of [false, true]) assert.ok(m.readRecord(g.moveRecord({ ...old, 코스: id, 마지막구간: s.no, 왕복 }, S), S).effort > 0, id);
});
test("DB: 구간안내 표를 읽고, 없으면 CSV를 쓴다. 통제 판단은 바꾸지 않는다", async () => {
  const set = { url: "https://db.test", read: "sb_publishable_x" }, plain = x => JSON.parse(JSON.stringify(x)), t = u => decodeURIComponent(new URL(u).pathname.split("/").at(-1));
  const { more } = await import("./자료옮기기.mjs"), all = { ...tables, ...more };
  const get = missing => async u => { const n = t(u); if (n === "구간안내") return missing ? { ok: false, status: 404 } : { ok: true, json: async () => rows.map(r => ({ ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k.toLowerCase(), v])), 안내번호: +r.안내번호, 코스명: undefined, 코스: { 코스명: r.코스명 } })) };
    return { ok: true, json: async () => plain(all[n]).map(r => ({ ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v?.json ?? v])), ...(n === "코스" && { 급수: "중급" }) })) }; };
  for (const missing of [false, true]) { const d = await g.loadData({ get: get(missing), set, fresh: true }); assert.equal(d.읽은곳, "DB"); assert.equal(d.구간읽은곳, missing ? "CSV" : "DB"); assert.deepEqual(d.구간, S); }
  const down = await g.loadData({ get: async () => { throw new Error("끊김"); }, set, fresh: true }); assert.notEqual(down.통제("일광산 2번").state, "확인됨"); assert.deepEqual(down.구간, S);
});
test("SQL 파일이 지금 표와 같고 기존 표를 고치지 않는다", () => {
  const f = readFileSync(new URL(encodeURI("06_구간안내_261229_V0.2.sql"), import.meta.url), "utf8").replace(/\r/g, ""); assert.equal(f, g.makeSql());
  assert.equal(f.match(/^\('/gm).length, 49); assert.doesNotMatch(f, /\b(drop|delete|truncate|update)\b(?! on 구간안내)/i);
});
