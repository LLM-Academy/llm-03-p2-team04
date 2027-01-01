// 채점표가 동희의 눈과 맞는지 시험한다. 답을 아는 영상(통과한 것, 거절한 것)을 지금 채점표로 매겨 견준다
//   node 기준시험.mjs [이름 ...]    기준시험_목록.json: [{ 이름, 답: "통과" | "거절" | "미정", 산, 장, 영상: [파일...], 계획 }]
// 길이, 반복, 화면 품질은 모두 만점으로 두어 AI가 보는 항목만 견준다. 채점표를 고칠 때마다 돌린다
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url";
import { WORK, areaText, gradeVideo, storyOf } from "./agent.mjs";
import { brief, grade } from "./채점.mjs";
import { rules } from "./규칙.mjs"; import { spent } from "./눈.mjs";
const HERE = path.dirname(fileURLToPath(import.meta.url)), list = JSON.parse(fs.readFileSync(path.join(HERE, "기준시험_목록.json"), "utf8")).filter(x => process.argv.length < 3 || process.argv.includes(x.이름)), md = fs.readFileSync(path.join(HERE, "../../brand/story/줄글이야기_261228_V0.1.md"), "utf8"), five = { 수준: 5, 까닭: "시험이라 재지 않음", 고칠것: [] }, out = [];
let k = 0; const one = async () => { while (k < list.length) { const x = list[k++], id = "시험-기준/" + x.이름, dir = path.join(WORK, id), page = x.그림 ? null : storyOf(md, x.산).pages[x.장 - 1]; fs.mkdirSync(dir, { recursive: true });
  // 그림은 2단계 표로 매긴다. { 그림, 글, 계획 }
  if (x.그림) { try { const g = await grade("2단계", { rules: rules("그림"), measured: { "밝은 얼굴": five, "산신은 최소한": five }, images: [["기준작(황령산)", path.join(HERE, "판/기준.jpg")], ["채점할 그림", path.join(HERE, x.그림)]], text: `한 컷짜리 그림이다. 이 장의 글: ${x.글}\n컷 계획: ${x.계획}${areaText(x.산넓이)}` }); fs.writeFileSync(path.join(dir, "점수.json"), JSON.stringify(g, null, 1)); out.push({ ...x, g }); console.log(`${(g.총점 >= 80) === (x.답 === "통과") ? "맞음" : "틀림"} · ${x.이름}(${x.답}) ${brief(g)}`); } catch (e) { console.log(x.이름, "오류", e.message.slice(0, 200)); } continue; }
  let file = x.영상[0]; if (x.영상.length > 1) { file = path.join(dir, "이음.mp4"); execFileSync("python", [path.join(HERE, "그림.py"), "잇기", file, ...x.영상], { cwd: HERE }); }
  try { const g = await gradeVideo({ id, 산: x.산, 장번호: x.장, 산넓이: x.산넓이, 글: { 본문: page.text }, 컷계획: [{ 초: 7, 보여줄것: x.계획, 움직임: x.계획 }], 컷: [{ 초: 7 }] }, file, { 길이: five, 반복: five, "화면 품질": five }); fs.writeFileSync(path.join(dir, "점수.json"), JSON.stringify(g, null, 1)); out.push({ ...x, g });
    console.log(`${x.답 === "미정" ? "참고" : (g.총점 >= 80) === (x.답 === "통과") ? "맞음" : "틀림"} · ${x.이름}(${x.답}) ${brief(g)} · 어김 ${(g.어김 ?? []).map(y => y.번호 + "번").join(", ") || "없음"}`); } catch (e) { console.log(x.이름, "오류", e.message.slice(0, 200)); } } };
await Promise.all([1, 2, 3, 4].map(one)); const known = out.filter(x => x.답 !== "미정"); console.log(`\n동희의 답과 맞은 것 ${known.filter(x => (x.g.총점 >= 80) === (x.답 === "통과")).length}/${known.length}`); console.log(`AI ${spent.번}번, 읽은 토큰 ${spent.읽음}, 쓴 토큰 ${spent.씀}`); process.exit(0);
