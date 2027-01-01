import { pictureSpecs, specCap, areaText, blinkCap, castFaults, darkCap, MOUNTAIN, mountainCap, planFaults, steps } from "./agent.mjs"; import { dex, overlaps, people } from "./도감.mjs"; import { cannot, designFaults, questions, stressText, WAYS } from "./설계.mjs"; import { actors, choose, lookLeft } from "./모습.mjs";
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { lock, locks, rules, unlock, BIG, gates } from "./규칙.mjs";
import { checkMe, codeFaults, compose, cutFaults, cutsJs, dollLevel, faceLevel, lacking, lengthLevel, mascotFault, mascotRefs, mascotSource, placeOf, skinCode, stuck, propsJs, stale, storyOf, textFaults, videoLevels } from "./agent.mjs";
import { grade, readCard, todo, total } from "./채점.mjs";
const at = f => new URL(f, import.meta.url), read = f => fs.readFileSync(at(f), "utf8");
const cut = (o = {}) => ({ 준비: "ground();", 장면: 'who("uisang",[0,0,0],0);', 초: 2, 시간: "노을", 얼굴빛: 6, 흐림: .05, 안개: true, 달: false, 카메라: { 처음: { 자리: [0, 2.6, 11], 보는곳: [0, 2, 0], 화각: 29 }, 끝: { 자리: [0, 2.6, 10], 보는곳: [0, 2, 0], 화각: 29 }, 시작초: 0, 끝초: 2 }, ...o });
test("산마다 원본 파일이 있고 해당 산신만 한 컷에 쓴다", () => {
  for (const file of Object.values(mascotRefs)) assert.ok(fs.existsSync(at('../../../leesu/산신/' + file)));
  assert.ok(fs.existsSync(mascotSource("백양산")));
  assert.equal(mascotSource("새로운산"), null);
  assert.match(read("그림기준.md"), /섬유·양모/);
  assert.ok(readCard(read("채점표_261230_V0.1.md"), "산신 인형").find(x => x.항목 === "귀여운 점토").필수);
  const bird = cut({ 장면: `puppet ( "장산산신", [0,0,0], 0);` });
  assert.equal(mascotFault([cut(), bird], "장산"), null);
  assert.ok(mascotFault([cut()], "장산"));
  assert.ok(mascotFault([bird, bird], "장산"));
  assert.ok(mascotFault([bird, cut({ 장면: `puppet('구봉산산신', [0,0,0], 0)` })], "장산"));
});
test("글은 80~120자, 2~4문장, 요로 끝나야 한다", () => {
  assert.deepEqual(textFaults("가".repeat(50) + "했어요. " + "나".repeat(40) + "했어요."), []);
  assert.equal(textFaults("짧았다.").length, 3);
});
test("이야기의 물음표는 본문과 제목 모두 통과하지 못한다", () => {
  const ok = { 제목: "연못", 본문: "가".repeat(50) + "했어요. " + "나".repeat(40) + "했어요." };
  assert.ok(textFaults(ok.본문.replace("했어요.", "했을까요?")).some(x => x.includes("질문")));
  assert.ok(lengthLevel([ok, ok, ok, { ...ok, 제목: "연못은 어디일까요?" }]).수준 < 3);
});
test("위험하거나 매번 달라지는 코드는 막는다", () => {
  for (const c of ["fetch('/x')", "document.title", "while(true){}", "Math.random()", "const a=;", "}); alert(1); (()=>{"]) assert.ok(codeFaults(c), c);
  assert.equal(codeFaults("const a=move(0,1);who('uisang',[0,0,0],a);"), null);
});
test("이상한 카메라와 원본 그림 붙이기는 막는다", () => {
  assert.deepEqual(cutFaults(cut()), []);
  const c = cut(); c.카메라 = { ...c.카메라, 끝: { 자리: [0, 1], 보는곳: [0, 0, 0], 화각: 90 } }; assert.equal(cutFaults(c).length, 1);
  assert.equal(cutFaults(cut({ 장면: 'paperBird(G,"몸",0,0,0,1)' })).length, 1);
});
test("얼굴 밝기는 주인공 75, 조연 65로 매긴다", () => {
  const f = (밝기, 주인공) => faceLevel([["a/z1-t1.jpg"]], { "z1-t1": [{ 이름: "uisang", 밝기 }] }, [{ 주인공 }]).수준;
  assert.deepEqual([f(75, "uisang"), f(74, "uisang"), f(65, "wonhyo"), f(40, "wonhyo")], [5, 4, 5, 1]);
});
test("원고에서 네 장을 읽는다", () => assert.deepEqual(storyOf(read("../../brand/story/줄글이야기_261228_V0.1.md"), "장산").pages.map(x => x.n), [1, 2, 3, 4]));
test("운봉산의 세 장 원고를 읽고 글자 수를 평가한다", () => {
  const pages = storyOf(read("../../brand/story/줄글이야기_261228_V0.1.md"), "운봉산").pages;
  assert.deepEqual(pages.map(x => x.n), [1, 2, 3]);
  assert.equal(lengthLevel(pages.map(p => ({ 제목: p.title, 본문: p.text }))).수준, 5);
});
const CARD = read("채점표_261230_V0.1.md"), TITLES = ["1단계", "2단계", "3단계", "소품과 건물", "산신 인형"];
test("채점표마다 배점이 100점이다", () => { for (const t of TITLES) assert.ok(readCard(CARD, t).length >= 4); assert.throws(() => readCard("## 1단계\n|가|50|나|AI|다|", "1단계"), /100/); });
test("코드가 재는 항목은 모두 재는 법이 있다", () => {
  const code = t => readCard(CARD, t).filter(r => r.코드).map(r => r.항목);
  assert.deepEqual(code("1단계"), ["글자 수"]); assert.deepEqual(code("2단계"), ["밝은 얼굴", "산신은 최소한"]); assert.deepEqual(code("3단계").sort(), Object.keys(videoLevels([])).sort());
});
test("80점 셈: 모두 4면 80점, 필수가 3보다 낮으면 79점을 못 넘는다", () => {
  const card = readCard(CARD, "2단계"), all = n => Object.fromEntries(card.map(r => [r.항목, { 수준: n }]));
  assert.equal(total(card, all(4)).총점, 80); assert.equal(total(card, all(9)).총점, 100);
  const g = total(card, { ...all(5), "이야기 전달": { 수준: 2.5 } }); assert.equal(total(card, { ...all(5), "이야기 전달": { 수준: 3.5, 낮음: 2 } }).총점, 79); assert.ok(total(card, { ...all(5), "이야기 전달": { 수준: 3, 낮음: 3 } }).총점 > 80); assert.equal(g.원점수, 87.5); assert.equal(g.총점, 79); assert.throws(() => total(card, {}), /빠진/);
});
test("채점 AI 둘의 평균을 쓰고, 빠뜨린 항목이 있으면 다시 묻는다", async () => {
  let n = 0; const ask = async () => { n++; const low = n === 1; return { 채점: readCard(CARD, "1단계").filter(r => !r.코드 && !(n === 2 && r.항목 === "문체")).map(r => ({ 항목: r.항목 + (r.필수 ? " (필수)" : ""), 수준: low ? (r.필수 ? 4 : 3) : 5, 까닭: "", 고칠것: low ? [{ 번호: 1, 할일: "고친다" }] : [] })) }; };
  const g = await grade("1단계", { text: "", measured: { "글자 수": { 수준: 5 } }, gates: [], ask }); assert.equal(n, 3); assert.equal(g.항목.find(x => x.항목 === "문체").수준, 4.5); assert.equal(g.총점, 87.5); assert.ok(todo(g).length);
});
test("글자 수가 어긋난 장이 있으면 통과할 수 없다", () => {
  const ok = { 본문: "가".repeat(50) + "했어요. " + "나".repeat(40) + "했어요." }; assert.equal(lengthLevel([ok, ok, ok, ok]).수준, 5); assert.ok(lengthLevel([ok, ok, ok, { 본문: "짧아요." }]).수준 < 3);
});
test("영상 길이, 반복, 산신 수를 잰다", () => {
  const v = [["모션그래픽 길이(초)", 12.5, false], ["반복 이음매", 1, true], ["반복 움직임", .05, false], ["채도(%)", 40, true], ["하이라이트 p95", 150, false]].map(([항목, 값, 통과]) => ({ 항목, 값, 통과 })), l = videoLevels(v);
  assert.deepEqual([l.길이.수준, l.반복.수준, l["화면 품질"].수준], [1, 2.5, 2.5]); assert.equal(dollLevel([cut(), cut({ 장면: 'puppet("꾀꼬리",[0,0,0],0);' })]).수준, 5); assert.equal(dollLevel([1, 2].map(() => cut({ 장면: "puppet('꾀꼬리',[0,0,0],0);" }))).수준, 1);
});
test("한 장이라도 80점이 안 되면 보여 주지 않는다", () => assert.deepEqual(lacking({ 단계: "2단계 그림", 할장: [3, 4], 장: { 3: { 점수: { 총점: 92 } }, 4: { 점수: { 총점: 79.5 } } } }), ["4장 79.5점"]));
test("지금의 scene.js 복사본에 장면을 붙일 수 있다", () => {
  const src = read("../../앱/이야기그림_만들기/scene.js"), s = compose(src, "const CAST={};\n" + cutsJs([cut(), cut()]) + read("도구상자.js"));
  assert.match(s, /\[lmnoyz\]/); assert.ok(s.trimEnd().endsWith('await fetch("/done",{method:"POST"});'));
  assert.throws(() => compose("다른 코드", ""));
});
test("답 형식의 한글 이름을 영어로 보내고 한글로 되돌린다", async () => {
  const { english } = await import("./눈.mjs"), { schema, back } = english({ type: "object", properties: { 컷: { type: "array", items: { type: "object", properties: { 초: { type: "number" } }, required: ["초"] } } }, required: ["컷"] });
  assert.doesNotMatch(JSON.stringify(schema.required) + Object.keys(schema.properties), /[가-힣]/); assert.deepEqual(back({ k0: [{ k1: 2 }] }), { 컷: [{ 초: 2 }] });
});

test("원고가 바뀌면 알아챈다", () => {
  const p = storyOf(read("../../brand/story/줄글이야기_261228_V0.1.md"), "장산").pages, s = o => ({ 종류: "이야기", 산: "장산", 원고: p.map((x, i) => i ? x : { ...x, ...o }) });
  assert.deepEqual(stale(s({})), []); assert.deepEqual(stale(s({ text: "옛 글" })), ["1장 글"]); assert.deepEqual(stale(s({ text: "옛 글", move: "" })), ["1장 글과 그림의 움직임"]);
});
test("확인하는 사람의 폴더에 저장한다", () => {
  assert.deepEqual(checkMe("이수", "leesu"), { 이름: "이수", 폴더: "leesu" });
  for (const [n, f] of [["이수", "archive"], ["이수", "없는폴더"], ["이수", "../밖"], ["이수", undefined], ["", "leesu"]]) assert.throws(() => checkMe(n, f));
  const mine = placeOf({ 이름: "이수", 폴더: "leesu" }), first = placeOf({ 이름: "동희", 폴더: "donghee" });
  for (const p of Object.values(mine)) assert.match(p.replaceAll("\\", "/"), /\/leesu\/이야기카드\/[^/]+$/);
  assert.match(first.작업.replaceAll("\\", "/"), /이야기카드_에이전트\/작업$/); assert.match(first.그림.replaceAll("\\", "/"), /donghee\/앱\/그림$/);
});
test("소품 코드는 문법에 맞게 붙는다", () => new Function("T", propsJs([{ 이름: "돛배", 실제높이: 4, 코드: "box(g,0,0,0,1,1,1,'#8a5638',.1);" }])));
test("공통 규칙은 단계에 맞는 것만 읽는다", () => {
  assert.match(rules("영상"), /빛이 오는 쪽/); assert.doesNotMatch(rules("이야기"), /빛이 오는 쪽/); assert.match(rules("이야기"), /주어/); assert.equal(rules("없는단계"), "");
});
test("확정한 것을 적고, 장에 맞게 읽고, 푼다", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "card-")); lock(d, 1, "일곱 빛", "동희"); lock(d, 0, "3D 장면", "동희"); lock(d, 2, "1컷: 춤", "동희", true);
  assert.deepEqual(locks(d, 1).map(x => x.번호), [1, 2]); assert.deepEqual(locks(d).length, 3); unlock(d, 1, "바꿈"); assert.deepEqual(locks(d, 1).map(x => x.번호), [2]); assert.equal(lock(d, 1, "새것", "동희").번호, 4);
  assert.throws(() => unlock(d, 1)); assert.throws(() => lock(d, NaN, "x", "동희")); assert.throws(() => lock(d, 1, " ", "동희")); fs.rmSync(d, { recursive: true });
});
const say = (...v) => { let n = 0; const ask = async () => { const 판단 = v[n++]; return { 결함: [], 확정확인: [{ 번호: 1, 판단, 본것: "선녀가 보임", 어디: 2 }], 채점: readCard(CARD, "1단계").filter(r => !r.코드).map(r => ({ 항목: r.항목, 수준: 5, 까닭: "", 고칠것: [] })) }; }; return grade("1단계", { text: "", measured: { "글자 수": { 수준: 5 } }, locks: [{ 번호: 1, 내용: "일곱 빛" }], gates: [], ask }).then(g => ({ g, n })); };
test("확정한 것을 어기면 만점이어도 불합격이고, 채점이 갈리면 세 번째에게 묻는다", async () => {
  let r = await say("어김", "어김"); assert.equal(r.g.총점, 79); assert.equal(r.g.원점수, 100); assert.equal(todo(r.g)[0].항목, "확정한 것"); assert.equal(todo(r.g)[0].번호, 2); assert.equal(r.n, 2);
  r = await say("어김", "지킴", "지킴"); assert.equal(r.g.총점, 100); assert.equal(r.n, 3); r = await say("지킴", "어김", "어김"); assert.equal(r.g.총점, 79); r = await say("지킴", "보이지 않음"); assert.equal(r.g.총점, 100);
});
test("점수가 오르지 않으면 되풀이를 멈춘다", () => { assert.ok(!stuck([56, 73])); assert.ok(!stuck([56, 73.5, 73.5])); assert.ok(stuck([56, 73.5, 73.5, 76])); assert.ok(!stuck([60, 64, 70])); });
test("원본 표면 인형의 코드는 문법에 맞고 금지한 말이 없다", () => assert.equal(codeFaults(skinCode("일광산산신")), null));
// ---------- 다른 산의 이야기도 만드는 흐름 ----------
const all6 = ["윤곽", "얼굴", "머리", "옷", "색", "소품"], reg = dex(new URL("./도감", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1").split("/").map(decodeURIComponent).join("/"));
const page4 = (o = {}) => Array.from({ length: 4 }, (_, i) => ({ 장번호: i + 1, 사건: "일", 장소: "들", 시간: "아침", 색: "연두", 산신: "나오지 않음", 산신까닭: "", ...o }));
const book = (o = {}) => ({ 종류: "설화", 출처: ["부산역사문화대전"], 틀: "이름의 까닭", 줄거리: "", 시대: "", 사건: [1, 2, 3].map(() => ({ 무엇: "말", 자료속말: "쇠로 만든 말" })), 사람: [], 산신: { 이름: "쇠말", 종류: "말", 모습: "" }, 장: page4(), 그리지않을것: [], 닮은이야기: [], ...o });
test("도감에는 그림이 있고, 부를 수 있는 사람은 그림자도 있다", () => {
  assert.ok(people(reg).length >= 16); assert.equal(new Set(people(reg).map(p => p.id)).size, people(reg).length);
  for (const x of reg) for (const k of ["그림", "그림자"]) if (x[k]) assert.ok(fs.existsSync(at("./" + x[k])), x[k]);
  for (const p of people(reg)) assert.deepEqual(Object.keys(p.특징), all6);
});
test("네 가지 이상과 윤곽이 다르고, 머리나 옷까지 닮으면 얼굴도 달라야 한다", () => {
  const r = (다른것, o = {}) => ({ 견줌: [{ 이름: "원효", 다른것, 같은사람같음: false, 까닭: "" }], 그림자로구별: true, 그림자닮은이름: "", ...o });
  assert.deepEqual(overlaps(["원효"], r(["윤곽", "얼굴", "머리", "옷"])), []);
  assert.equal(overlaps(["원효"], r(["윤곽", "얼굴", "머리"])).length, 1); assert.deepEqual(overlaps(["원효"], r(["윤곽", "머리", "옷", "색"])), []); assert.equal(overlaps(["원효"], r(["윤곽", "머리", "색", "소품"])).length, 1); assert.equal(overlaps(["원효"], r(["얼굴", "머리", "옷", "색", "소품"])).length, 1);
  assert.equal(overlaps(["원효", "의상"], r(all6)).length, 1, "빠뜨린 사람이 있으면 불합격"); assert.equal(overlaps(["원효"], r(all6, { 그림자로구별: false })).length, 1);
});
test("설계서의 출처와 사건은 자료에 있는 말이어야 한다", () => {
  const src = "- 출처: 부산역사문화대전. 쇠로 만든 말을 묻었다."; assert.deepEqual(designFaults(book(), src, 4, reg), []);
  assert.equal(designFaults(book({ 출처: ["없는 책 이름"] }), src, 4, reg).length, 1); assert.equal(designFaults(book({ 장: page4().slice(1) }), src, 4, reg).length, 1);
  assert.equal(cannot(book({ 출처: [], 사건: [] })).length, 2); assert.deepEqual(cannot(book()), []);
});
test("산신의 종류가 같으면 묻고, 답하면 다시 묻지 않는다", () => {
  const horse = [...reg, { 분류: "산신", 이름: "망아지", 산: ["봉래산"], 종류: "말", 색: "흰색" }], s = { 산: "철마산", 흐름: 2, 설계: book({ 장: page4({ 산신: "한 컷" }) }) };
  const q = questions(s, horse); assert.equal(q.length, 1); assert.match(q[0].물음, /망아지/); assert.deepEqual(questions(s, reg), []);
  assert.deepEqual(questions({ ...s, 답: { [q[0].열쇠]: "작고 쇠로" } }, horse), []); assert.deepEqual(questions({ ...s, 산: "봉래산" }, horse), []);
});
test("80점을 넘고 겹치지 않은 시안만 셋 모여야 고를 수 있다", () => {
  const x = (번호, 총점 = 85, 겹침 = []) => ({ 번호, 점수: { 총점 }, 겹침 }), s = { 산: "철마산", 설계: book({ 사람: [{ 이름: "대장장이", 도감이름: "" }, { 이름: "원효", 도감이름: "원효" }] }), 모습: { 대장장이: { 시안: [x(1), x(2, 79), x(3, 90, ["원효와 닮음"])] } } };
  assert.equal(lookLeft(s).length, 1); assert.throws(() => choose(s, "대장장이", 2)); assert.throws(() => choose(s, "대장장이", 3)); assert.throws(() => choose(s, "원효", 1));
  s.모습.대장장이.시안 = [x(1), x(2), x(3)]; assert.deepEqual(lookLeft(s), []); choose(s, "대장장이", 2); assert.equal(s.모습.대장장이.고름, 2);
  assert.deepEqual(actors(s, reg).map(p => p.id), ["wonhyo"], "같은 인물은 도감의 디자인을 그대로 쓴다");
});
test("산신의 몫과 배우를 어긴 코드는 막고, 옛 이야기는 그대로 둔다", () => {
  const god = cut({ 장면: `puppet("철마산산신",[0,0,0],0);` }); assert.equal(mascotFault([cut()], "철마산", "나오지 않음"), null); assert.ok(mascotFault([god], "철마산", "나오지 않음")); assert.equal(mascotFault([god, god], "철마산", "여러 컷"), null);
  const c = { 산: "철마산", 장번호: 1, 설계: book(), 배우: [{ id: "wonhyo", 이름: "원효" }] }; assert.equal(castFaults(cut(), c).length, 1); assert.equal(castFaults(god, c).length, 1); assert.deepEqual(castFaults(cut(), {}), []);
  assert.deepEqual(steps({ 단계: "2단계 그림" }), ["1단계 이야기", "2단계 그림", "3단계 영상"]); assert.equal(steps({ 흐름: 2 }).length, 4);
});
test("강조는 이야기마다 고르되 강하게는 한 번, 되풀이되는 번쩍임은 불합격", () => {
  assert.equal(WAYS.length, 8); const g = 세기 => ({ 순간: "말이 욺", 세기, 방식: WAYS[0], 어떻게: "빛이 닿음", 속도: "느리게", 까닭: "" }), src = "부산역사문화대전 쇠로 만든 말";
  assert.deepEqual(designFaults(book({ 장: page4({ 강조: g("약하게") }) }), src, 4, reg), []); assert.equal(designFaults(book({ 장: page4({ 강조: g("강하게") }) }), src, 4, reg).length, 1);
  assert.equal(stressText(g("없음")), "없음"); assert.equal(stressText(undefined), "없음"); assert.match(stressText(g("약하게")), /말이 욺/);
  const ok = { 총점: 90, 막힘: [], 어김: [] }; assert.equal(blinkCap(3, ok).총점, 90); assert.equal(blinkCap(5, ok).총점, 79); assert.ok(blinkCap(5, ok).막힘.includes("번쩍임"));
});
test("검은 화면이 있으면 만점이어도 불합격이고, 어느 컷인지 짚는다", () => {
  const ok = { 총점: 95, 막힘: [], 어김: [] }; assert.equal(darkCap([0, 0], [3, 4], ok), ok);
  const g = darkCap([.5, 3.2], [3, 4], ok); assert.equal(g.총점, 79); assert.equal(g.어김[0].어디, 2); assert.equal(darkCap([1, 9], [3, 4], ok).어김[0].어디, 2); assert.equal(darkCap([.2, 0], [3, 4], ok).어김[0].어디, 1);
});
test("충격은 눌리고 멈췄다가 터지고, 튕긴 뒤 꼭 1에서 멈춘다", () => {
  const src = read("도구상자.js"), body = src.match(/const burst=(\(a,d=\.2\)=>\{.+\});?\r?\n/)[1], at = t => new Function("t", "TAU", "E", `return (${body.replace(/;$/, "")})(1)`)(t, Math.PI * 2, x => x * x * x * (x * (6 * x - 15) + 10));
  assert.ok(Math.abs(at(.5)) < 1e-9); assert.ok(Math.abs(at(1.1) + .06) < 1e-9 && Math.abs(at(1.2) + .06) < 1e-9); assert.ok(at(1.32) > .7); assert.ok(at(1.5) > 1.02); assert.equal(at(1.93), 1); assert.equal(at(5), 1);
});
test("산의 표현은 컷마다 고르고, 채점할 때도 규칙으로 읽는다", () => {
  assert.equal(MOUNTAIN.length, 4); const guide = read("장면쓰는법.md"); for (const x of MOUNTAIN.slice(1)) assert.ok(guide.includes(`"${x}"`), x);
  for (const k of ["그림", "영상"]) assert.match(rules(k), /카메라와의 거리/); assert.match(rules("영상"), /튕기며 멈춘다/); assert.doesNotMatch(rules("그림"), /튕기며 멈춘다/);
});
test("관문은 단계마다 있고, 하나라도 걸리면 만점이어도 불합격이며 둘째 AI를 부르지 않는다", async () => {
  for (const k of ["계획", "이야기", "그림", "영상", "소품", "산신", "인물"]) assert.ok(gates(k).length >= 2, k);
  assert.ok(gates("그림").some(x => x.대상 === "산")); assert.ok(!gates("이야기").some(x => x.대상 === "산"));
  const run = async (...v) => { let n = 0; const ask = async () => { const 판단 = v[n++]; return { 결함: [], 확정확인: [], 관문확인: [{ 번호: 1, 본것: "공을 쌓은 모양", 판단, 어디: 2, 할일: "소나무로 바꾼다" }], 채점: readCard(CARD, "1단계").filter(r => !r.코드).map(r => ({ 항목: r.항목, 수준: 5, 까닭: "", 고칠것: [] })) }; }; return { g: await grade("1단계", { text: "", measured: { "글자 수": { 수준: 5 } }, gates: [{ 번호: 1, 대상: "산", 조건: "산으로 보임", 탈락: "덤불" }], ask }), n }; };
  let r = await run("탈락"); assert.equal(r.n, 1); assert.equal(r.g.총점, 79); assert.equal(todo(r.g)[0].항목, "관문 산"); assert.equal(todo(r.g)[0].번호, 2);
  r = await run("통과", "탈락"); assert.equal(r.n, 2); assert.equal(r.g.총점, 79); r = await run("통과", "해당 없음"); assert.equal(r.g.총점, 100);
});
test("계획서의 자리, 시간표, 빈 배경, 그릴 수 없는 말은 AI 없이 거른다", () => {
  const ok = { 크기: "멀리", 초: 3, 인물: ["novice", "haengja"], 움직임: "고개를 든다", 처음자세: "고개를 숙임", 끝자세: "산을 올려다봄", 자리: [{ 누구: "novice", 처음x: -1.3, 끝x: -1.3 }, { 누구: "haengja", 처음x: 1.3, 끝x: 1.3 }], 배경: { 앞: "낮은 풀과 돌", 가운데: "황토 산길", 뒤: "봉우리 하나와 소나무" }, 시간표: [{ 부터: .5, 까지: 1.5, 무엇: "고개를 든다" }] };
  assert.deepEqual(planFaults([ok]), []);
  for (const [o, m] of [[{ 자리: [ok.자리[0], { 누구: "haengja", 처음x: 0, 끝x: 0 }] }, /겹친다/], [{ 자리: [ok.자리[0]] }, /빠졌다/], [{ 시간표: [{ 부터: 2, 까지: 4, 무엇: "걷기" }] }, /안에 끝나지/], [{ 배경: { ...ok.배경, 뒤: "산" } }, /뒤에/], [{ 끝자세: "자연스럽게 선다" }, /그릴 수 없는/], [{ 자리: [ok.자리[0], { 누구: "haengja", 처음x: 3, 끝x: 3 }] }, /화면 밖/]]) assert.match(planFaults([ok, { ...ok, ...o }]).map(x => x.컷 + x.할일).join(), m);
});
test("덩어리 숲은 산이 화면의 15% 이하일 때만 쓴다", () => {
  assert.match(gates("그림").find(x => x.대상 === "산").조건, new RegExp(BIG + "% 초과")); const c = [cut({ 준비: "hills([],0,{woods:.5});" })], ok = { 총점: 90, 막힘: [] };
  assert.deepEqual(cutFaults(c[0]), []); assert.equal(mountainCap([BIG], c, ok), ok); const g = mountainCap([22], c, ok); assert.equal(g.총점, 79); assert.equal(g.관문[0].어디, 1); assert.equal(mountainCap([22], [cut()], ok), ok);
  assert.match(areaText([22, 9, 0]), /1컷 22%\(큰 산\), 2컷 9%\(배경 산\), 3컷 0%\(산 없음\)/);
});
test("숫자 규격은 표에서 읽고, 탈락은 막고 참고는 알리기만 한다", () => {
  assert.equal(BIG, 15); const ok = { 총점: 90, 막힘: [], 항목: [] };
  let g = specCap([{ 이름: "빈 땅", 값: 20.8, 컷: 2 }, { 이름: "명암", 값: 45, 컷: 1 }], ok); assert.equal(g.총점, 79); assert.equal(todo(g)[0].번호, 2);
  g = specCap([{ 이름: "빈 땅", 값: 16.7, 컷: 1 }, { 이름: "명암", 값: 31, 컷: 1 }], ok); assert.equal(g.총점, 90); assert.match(todo(g)[0].항목, /명암/);
  const f = (이름, x, 폭) => ({ 이름, 폭, 위: 10, 칸: [x, .1, x + 폭 / 100, .4] }), l = pictureSpecs([["z1.jpg"]], { z1: [f("a", .1, 20), f("b", .15, 20)] }, { z1: { "빈 땅": 5, 명암: 60 } }, [40], [5], [{ 주인공: "a" }], ["중간"]), v = Object.fromEntries(l.map(x => [x.이름, x.값]));
  assert.equal(v["큰 산 나무"], 8); assert.equal(v["중간 얼굴"], 20); assert.equal(v["얼굴 겹침"], 75); assert.ok(!("큰 산 나무" in Object.fromEntries(pictureSpecs([["z1.jpg"]], {}, {}, [9], [Infinity], [{}], ["멀리"]).map(x => [x.이름, 1]))));
});
