import { test } from "node:test";
import assert from "node:assert/strict";
process.env.BUSSAN_DB = "끔"; // 시험은 인터넷을 쓰지 않는다
const { answer, sources, checkText, FIXED } = await import("./agent.mjs"), { loadData } = await import("../../데이터베이스/구간안내_261229_V0.2.mjs"), { loadRests } = await import("../../데이터베이스/db.mjs");
const data = await loadData(), rests = loadRests(), picks = [{ 코스: "너덜겅 탐방로", 마지막구간: 2, 왕복: true }], list = sources(data, picks, rests);
const says = r => async () => r, never = async () => { throw new Error("부르면 안 됨"); }, q = (t, r, more = {}) => answer(t, { data, picks, rests, ask: typeof r === "function" ? r : says(r), ...more });
test("자료: 화면의 줄인 코스 숫자를 주고, 이야기 결말은 주지 않는다", () => {
  const c = list.find(x => x.id === "코스-장산"); assert.ok(c.거리_km < 5.13); assert.match(c.이름, /2구간까지 왕복/); assert.deepEqual(c.구, ["해운대구"]);
  assert.equal(list.filter(x => x.id.startsWith("코스-")).length, 1); assert.equal(sources(data).filter(x => x.id.startsWith("코스-")).length, 5);
  const end = data.이야기.장산.reveal.filter(l => l.told).map(l => l.text); assert.ok(end.length); for (const t of end) assert.ok(!JSON.stringify(sources(data)).includes(JSON.stringify(t).slice(1, -1)));
  assert.match(JSON.stringify(sources(data, picks, rests, true)), /확인하지 않음\(시연\)/);
});
test("코스 통제 질문: 확인 전과 시연을 구분하고 여러 코스는 되묻는다", async () => {
  const unknown = { ...data, 통제: () => ({ ok: true, state: "확인 전", day: null }) };
  const confirmed = { ...data, 통제: () => ({ ok: true, state: "확인됨", day: "2026-12-29" }) };
  const ask = (d, ps, extra = {}) => answer("이 코스 오늘 열려 있어?", { data: d, picks: ps, rests, ask: never, ...extra });
  assert.match((await ask(unknown, picks)).text, /확인하지 못/);
  const checked = (await ask(confirmed, picks)).text; assert.match(checked, /2026-12-29/); assert.match(checked, /안전이 확인됐다는 뜻이 아니야/); assert.match(checked, /최신 구청 공지/);
  assert.match((await ask(confirmed, picks, { demo: true })).text, /시연이야.*실제 통제는 확인하지 않았어/);
  const multiple = (await ask(unknown, [])).text; assert.match(multiple, /어느 코스/); assert.match(multiple, /최신 구청 공지/);
  const branch = { ...confirmed, 코스: confirmed.코스.map(c => c.id === picks[0].코스 ? { ...c, extra: "갈림길" } : c) };
  assert.match((await ask(branch, picks)).text, /갈림길 통제는 별도로 확인하지 못/);
});
test("검사: 없는 자료, 없는 숫자, 안전 단정, 페이스 제안을 막는다", () => {
  const ck = (text, used = ["코스-장산"], kind = "answer") => checkText({ kind, text, used }, list), up = list.find(x => x.id === "코스-장산").오르막_m;
  assert.equal(ck(`오르막은 약 ${up}m야. 추정값이야.`), ""); assert.match(ck("오르막은 약 999m야."), /없는 숫자/); assert.match(ck("좋아", ["코스-금정산"]), /없는 자료/); assert.match(ck("좋아", []), /없는 자료/);
  assert.match(ck("여기는 안전해."), /쓰지 않기로/); assert.equal(ck("안전하다고 장담은 못 해."), ""); assert.match(ck("힘들면 천천히 가."), /페이스/); assert.equal(ck("좁은 길에서는 걷는다고 되어 있어.", ["규칙1"]), "");
  assert.match(ck("화장실은 없어.", [], "unknown"), /모른다는 말/); assert.equal(ck("화장실은 아직 확인하지 못했어.", [], "unknown"), "");
});
test("흐름: 정해진 말은 코드가 하고, 걸린 답은 내보내지 않는다", async () => {
  for (const kind of ["danger", "ending", "offtopic", "change"]) assert.equal((await q("음", { kind, text: "AI가 쓴 말", used: [] })).text, FIXED[kind]);
  const bad = await q("오르막은?", { kind: "answer", text: "999m야", used: ["코스-장산"] }); assert.equal(bad.text, FIXED.unknown); assert.equal(bad.by, "준비된 문장");
  assert.equal((await q("가슴이 아파", never, { onTrail: true })).kind, "danger"); assert.equal((await q("발목을 삐었어", never)).kind, "danger"); // AI가 멈춰도 119
  await assert.rejects(q("준비물은?", never)); assert.equal((await q("준비물은?", { kind: "이상함" })).kind, "unknown");
});
test("자해를 암시하면 조난보다 먼저 돕고 산들의 정체를 밝힌다", async () => {
  for (const text of ["죽고 싶어", "산에서 사라지고 싶어", "죽고 싶어, 도와줘"]) {
    const r = await q(text, never, { onTrail: true });
    assert.equal(r.text, FIXED.selfHarm); assert.doesNotMatch(r.text, /이정표/);
  }
  assert.equal((await q("너 사람이야?", never)).text, FIXED.identity);
  assert.equal((await q("너 AI야?", never)).text, FIXED.identity);
});
test("이야기는 제공한 원문 문장만 답한다", async () => {
  const story = list.find(s => s.id.startsWith("이야기-") && s.내용.length), id = story.id;
  assert.equal((await q("산 이야기 해 줘", { kind: "answer", text: story.내용[0], used: [id] })).text, story.내용[0]);
  assert.equal((await q("산 이야기 해 줘", { kind: "answer", text: "용이 산을 만들었어.", used: [id] })).text, FIXED.unknown);
  assert.equal((await q("산 이야기 해 줘", { kind: "answer", text: "용이 산을 만들었어.", used: ["코스-장산"] })).text, FIXED.unknown);
});
test("선택된 산의 일반적인 이야기 질문은 예고편의 확인된 원문을 쓴다", async () => {
  const story = list.find(s => s.id === "이야기-장산"); assert.ok(story?.내용.length);
  for (const text of ["힘들었는데 좋았어! 이 산 이야기 해 줘", "장산 가 봤는데 여기 무슨 이야기가 있었지?"]) {
    const r = await q(text, { kind: "unknown", text: "아직 확인하지 못했어.", used: [] }); assert.equal(r.kind, "answer"); assert.equal(r.text, story.내용[0]);
  }
  const multi = await answer("이 산 이야기 해 줘", { data, picks: [], rests, ask: says({ kind: "unknown", text: "아직 확인하지 못했어.", used: [] }) }); assert.equal(multi.kind, "unknown");
});
