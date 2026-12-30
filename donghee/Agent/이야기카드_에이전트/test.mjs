import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { checkMe, codeFaults, compose, cutFaults, cutsJs, dollLevel, faceLevel, lacking, lengthLevel, mascotFault, mascotRefs, mascotSource, placeOf, propsJs, stale, storyOf, textFaults, videoLevels } from "./agent.mjs";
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
  const g = total(card, { ...all(5), "이야기 전달": { 수준: 2.5 } }); assert.equal(g.원점수, 87.5); assert.equal(g.총점, 79); assert.throws(() => total(card, {}), /빠진/);
});
test("채점 AI 둘의 평균을 쓰고, 빠뜨린 항목이 있으면 다시 묻는다", async () => {
  let n = 0; const ask = async () => { n++; const v = n === 1 ? 3 : 5; return { 채점: readCard(CARD, "1단계").filter(r => !r.코드 && !(n === 2 && r.항목 === "문체")).map(r => ({ 항목: r.항목 + (r.필수 ? " (필수)" : ""), 수준: v, 까닭: "", 고칠것: v < 5 ? [{ 번호: 1, 할일: "고친다" }] : [] })) }; };
  const g = await grade("1단계", { text: "", measured: { "글자 수": { 수준: 5 } }, ask }); assert.equal(n, 3); assert.equal(g.항목.find(x => x.항목 === "문체").수준, 4); assert.equal(g.총점, 84); assert.ok(todo(g).length);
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
