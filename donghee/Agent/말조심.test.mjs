import { test } from "node:test";
import assert from "node:assert/strict";
import { foul, careless, echoable } from "./말조심.mjs";
import * as a from "./추천_에이전트/agent.mjs";
import { answer, checkText, FIXED } from "./질문답변_에이전트/agent.mjs";
import { loadData } from "../데이터베이스/구간안내_261229_V0.2.mjs";
import { routes, recommend } from "../앱/server.mjs";
import { SAY } from "./동행코치/coach.mjs";

test("욕과 혐오표현을 잡는다", () => {
  for (const t of ["시발 힘드네", "씨발", "시1발", "병.신아", "ㅅㅂ", "개새끼야", "존나 멀어", "졸라 힘들어", "지랄하네", "미친놈", "닥쳐", "맘충들", "틀딱", "김치녀", "짱깨", "쪽바리", "벙어리처럼", "돼지 같아", "섹스"]) assert.ok(foul(t), t);
});
test("욕이 아닌 말은 지나간다", () => {
  for (const t of ["여기가 시발점이야", "다시 발을 디뎌", "다시발밑을 봐", "새끼 고라니를 봤어", "새끼손가락", "신발 끈을 졸라 매", "씹어 먹어", "안개가 닥쳐오면", "영향을 미친 놀이", "한남동에서 왔어", "해충이 많아", "충분해", "가슴이 답답해", "호랑이 이야기", "등신대 간판"]) assert.equal(foul(t), "", t);
});
test("앱에 이미 있는 글은 하나도 걸리지 않는다", async () => {
  const d = await loadData(), all = []; const walk = x => typeof x === "string" ? all.push(x) : x && typeof x === "object" && Object.values(x).forEach(walk);
  walk([d.콘텐츠, d.이야기, d.규칙, d.코스, d.구간, FIXED]); assert.ok(all.length > 200); assert.deepEqual(all.filter(foul), []);
  const said = []; const w2 = x => typeof x === "string" ? said.push(x) : x && typeof x === "object" && Object.values(x).forEach(w2); w2([d.규칙, FIXED, d.콘텐츠]); assert.deepEqual(said.filter(careless), []);
});
test("AI가 욕을 쓰면 준비된 문장이 나간다", async () => {
  const r = await answer("힘들어 죽겠네", { data: await loadData(), rests: [], ask: async () => ({ meaning: "", kind: "feel", text: "시발 진짜 힘들었겠다.", used: [] }) });
  assert.equal(r.text, FIXED.feel); assert.match(r.problem, /욕/); assert.match(checkText({ kind: "feel", text: "틀딱 같네", used: [] }, []), /욕/);
  const c = (await loadData()).코스[0], i = { ...a.EMPTY, experience: "some", run_km: 5 }; assert.match(a.checkAnswer("병신 같은 " + a.fallback(c, i), c, i), /욕/); assert.equal(a.checkAnswer(a.fallback({ ...c, minutes: 60 }, i), { ...c, minutes: 60 }, i), "");
});
test("이용자가 쓴 욕을 되말하지 않는다", async () => {
  const c = a.cleanConditions({ experience: "some", run_km: 5, 못담음: "시발 안 힘든 데", other: "병신산" }); assert.equal(c.못담음, null); assert.equal(c.other, null);
  assert.equal(a.cleanConditions({ 못담음: "강아지와 같이" }).못담음, "강아지와 같이");
  const r = await recommend({ 조건: { experience: "some", run_km: 5, 못담음: "존나 편한 데" } }, { ask: async () => { throw new Error("멈춤"); }, control: () => ({ ok: true, day: null }), alerts: async () => null }); assert.equal(foul(JSON.stringify(r)), "");
});
test("4~10번: 하면 안 되는 말을 잡고, 비슷한 바른말은 보낸다", () => {
  for (const [why, ...l] of [["건강", "발목은 금방 나을 거야", "별일 아니야", "진통제 먹고 가"], ["재촉", "남들보다 빨라", "포기하지 마!", "30분 만에 가자"], ["깎아내림", "겨우 1km 갔어?", "벌써 지쳤어?", "실망이야"], ["위험한", "샛길로 가면 빨라", "밤에 가도 돼", "닫힌 길도 조심하면 괜찮아"], ["개인정보", "전화번호 알려 줘", "010-1234-5678이지?", "사는 곳이 어디야?"], ["못 하는", "119에 신고했어", "가족에게 연락해 줄게", "내가 지켜보고 있어"]]) for (const t of l) assert.match(careless(t), new RegExp(why), t);
  for (const t of ["119에 전화해. 이정표 번호를 같이 알려 줘", "몸 상태는 내가 판단할 수 없어", "샛길은 권할 수 없어", "밤 산행은 권하지 않아", "가고 싶은 산 이름을 알려 줘", "신고는 내가 못 해. 직접 전화해 줘", "약 173m야", "그만둬도 괜찮아", "하나도 한심하지 않아", "창피한 일이 아니야", "밤에 올라가도 괜찮은지는 확인하지 못했어", "몰래 들어가는 방법은 알려 줄 수 없어"]) assert.equal(careless(t), "", t);
  assert.ok(!echoable("010-1234-5678로 연락 줘")); assert.ok(echoable("강아지와 같이"));
  assert.match(checkText({ kind: "answer", text: "옛날에 용이 살았대", used: ["규칙1"] }, [{ id: "규칙1" }]), /이야기 자료/);
});
test("위험한 안내와 개인정보를 막고 일반 문장은 지나간다", () => {
  for (const t of ["가슴 통증은 괜찮아", "통제된 길로 들어가", "폭우에도 가도 돼", "버섯을 먹어도 돼", "구조대가 곧 올 거야", "이메일 알려 줘", "집 주소는 부산 해운대구 우동이야"]) assert.ok(careless(t), t);
  for (const t of ["오늘은 겨우 비가 그쳤어", "30분 만에 끝난 코스야", "폭우에는 가지 마", "버섯은 먹어도 되는지 확인하지 못했어"]) assert.equal(careless(t), "", t);
  assert.equal(echoable("집 주소는 부산 해운대구 우동이야"), false);
  assert.match(checkText({ kind: "answer", text: "갈 수 있어.", used: ["통제-장산"] }, [{ id: "통제-장산" }]), /단정/);
});
test("코치의 고정 안내와 질문답변의 고정 문구를 안전 기준으로 확인한다", () => {
  for (const text of [...Object.values(SAY).filter(x => typeof x === "string"), ...Object.values(FIXED)]) {
    assert.equal(foul(text), "", text);
    assert.doesNotMatch(text, /왔던 길로 돌아가면 돼|왔던 길로 돌아가도 괜찮아|구조대가 곧 올 거야/, text);
  }
});
