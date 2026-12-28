import { test } from "node:test";
import assert from "node:assert/strict";
import { tables, more } from "./자료옮기기.mjs";
import { loadData, loadRests, fromFiles, strict, saveStatus, parseEnv } from "./db.mjs";

const plain = x => JSON.parse(JSON.stringify(x)), by = l => [...l].sort((x, y) => x.id < y.id ? -1 : 1);
// Supabase인 척하는 가짜. 넣을 자료를 그대로 돌려준다.
const 급수 = r => { const e = r.거리_km + r.누적오르막_m / 100, c = r.누적오르막_m / r.거리_km; return e < 12 && c < 60 ? "초급" : e >= 20 || (e >= 12 && c >= 80) ? "숙련" : "중급"; };
const rows = t => plain(({ ...tables, ...more })[t]).map(r => ({ ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v?.json ?? v])), ...(t === "코스" && { 급수: 급수(r) }) }));
const set = { url: "https://db.test", read: "sb_publishable_x", write: "sb_secret_x" }, table = u => decodeURIComponent(new URL(u).pathname.split("/").at(-1));
const fake = async u => ({ ok: true, json: async () => rows(table(u)) });

test("DB에서 읽은 값이 파일에서 읽은 값과 같다", async () => {
  const d = await loadData({ get: fake, set, fresh: true }), f = fromFiles();
  assert.equal(d.읽은곳, "DB"); assert.deepEqual(by(d.코스), by(f.코스)); assert.deepEqual(d.구간, f.구간); assert.deepEqual(d.산, f.산);
  assert.deepEqual(d.콘텐츠, f.콘텐츠); assert.deepEqual(d.이야기, plain(f.이야기)); assert.deepEqual(d.규칙.규칙, f.규칙.규칙); assert.deepEqual(d.규칙.준비물, f.규칙.준비물); assert.equal(d.규칙.준비물출처, f.규칙.준비물출처);
});
test("DB가 안 열리거나 표가 비면 파일을 쓰고 추천은 막는다", async () => {
  for (const get of [async () => { throw new Error("끊김"); }, async () => ({ ok: false, status: 401 }), async () => ({ ok: true, json: async () => [] })]) {
    const d = await loadData({ get, set, fresh: true }); assert.equal(d.읽은곳, "파일(DB 실패)"); assert.equal(d.코스.length, 5); assert.equal(d.통제("일광산 2번").ok, false);
  }
});
test("통제: 오늘 것만 믿고, 이 컴퓨터의 결과가 막혀 있으면 막는다", () => {
  const s = (확인일, 추천) => ({ 확인일, 코스: [{ 이름: "가", 추천, 이유: "까닭" }] }), d = "2026-12-29";
  assert.equal(strict(s(d, true), null, d)("가").ok, true); assert.equal(strict(s("2026-12-28", true), null, d)("가").ok, false); assert.equal(strict(s(d, true), s(d, false), d)("가").ok, false);
  assert.equal(strict(s(d, true), s("2026-12-28", false), d)("가").ok, true); assert.equal(strict(s(d, false), s(d, true), d)("가").ok, false); assert.equal(strict({ 확인일: null, 코스: [] }, null, d)("가").ok, false);
});
test("코스 상태는 비밀 키가 있을 때만 쓰고, 읽기에는 공개 키만 쓴다", async () => {
  const s = { 확인일: "2026-12-29", 코스: [{ id: "JS1", 추천: false, 이유: "해운대구: 통제 중" }, { id: "UB1", 추천: true, 이유: "" }] }; let sent;
  assert.equal(await saveStatus(s, { set: { ...set, write: "" }, get: () => assert.fail() }), false);
  assert.equal(await saveStatus(s, { set, get: async (u, o) => { sent = { t: table(u), ...o }; return { ok: true }; } }), true);
  assert.equal(sent.t, "코스상태"); assert.equal(sent.headers.apikey, set.write); assert.deepEqual(JSON.parse(sent.body).map(r => [r.통제상태, r.추천가능]), [["통제 중", false], ["확인일 기준 통제 안내 없음", true]]);
  await loadData({ set, fresh: true, get: async (u, o) => { assert.equal(o.headers.apikey, set.read); return fake(u); } });
});
test("데이터 목록 46개를 빠짐없이 옮긴다", () => {
  const n = p => more.데이터목록.filter(r => r.진행도 === p).length; assert.deepEqual([more.데이터목록.length, n("확보 완료"), n("요청 중"), n("확보 전")], [46, 25, 0, 21]);
});
test(".env의 빈 키는 빈칸으로 읽는다", () => assert.deepEqual(parseEnv("SUPABASE_URL=https://a\r\nSUPABASE_PUBLISHABLE_KEY=\r\nSUPABASE_SECRET_KEY=\"b\"\n"), { SUPABASE_URL: "https://a", SUPABASE_PUBLISHABLE_KEY: "", SUPABASE_SECRET_KEY: "b" }));

test("산별 주의는 검수한 줄만 나온다", async () => {
  assert.deepEqual((await loadData({ get: fake, set, fresh: true })).주의, []);
  const get = async u => ({ ok: true, json: async () => rows(table(u)).map(r => table(u) === "산별주의" ? { ...r, 검수자: "팀원" } : r) }), d = await loadData({ get, set, fresh: true });
  assert.equal(d.주의.length, 6); assert.equal(d.주의[1].코스, "너덜겅 탐방로"); assert.equal(d.주의[0].코스, null);
});
test("쉬어 갈 곳 23곳은 코스 표의 이름과 맞고 확인할 것을 알린다", () => {
  const l = loadRests(), names = new Set(fromFiles().코스.map(c => c.id)); assert.equal(l.length, 23);
  for (const r of l) { assert.ok(names.has(r.코스), r.코스); assert.ok(Number.isFinite(r.km) && Number.isFinite(r.떨어짐_m)); assert.match(r.확인할것, /^지금도 있는지/); }
});
