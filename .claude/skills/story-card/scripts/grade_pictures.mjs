// 손으로 만든 그림이나 시안을 이야기카드 관문, 숫자 규격, 채점표로 잰다. 에이전트 폴더에서 실행한다
//   node <스킬 폴더>/scripts/grade_pictures.mjs 목록.json
// 목록.json: [{ "이름": "뾰족한 산", "그림": "판/.../z1-t1.jpg", "글": "이 장의 글", "계획": "낮, 멀리. 무엇이 주인공인지", "거리": "멀리|중간|가까이", "주인공": "novice" }]
//   주인공은 사람이 나올 때만 적는다. 그림 옆에 z1-t1-산.json(meta=1로 그리면 생김)이 있으면 산 넓이와 나무 수를, z1-t1.json이 있으면 얼굴 크기도 잰다. 그림을 옮길 때 함께 옮긴다
// 결과는 목록.json 옆에 <목록>-점수.json으로 남는다. AI를 그림마다 한두 번 부른다
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { pathToFileURL } from "node:url";
if (!process.argv[2] || !fs.existsSync("agent.mjs") || !fs.existsSync("채점.mjs")) { console.error("이야기카드 에이전트 폴더에서 목록.json과 함께 실행해 주세요"); process.exit(1); }
const load = f => import(pathToFileURL(path.resolve(f))), { grade, brief } = await load("채점.mjs"), { rules } = await load("규칙.mjs"), { areaText, pictureSpecs, specCap } = await load("agent.mjs"), { spent } = await load("눈.mjs");
const file = path.resolve(process.argv[2]), list = JSON.parse(fs.readFileSync(file, "utf8")), full = { 수준: 5, 까닭: "사람이나 산신 항목은 재지 않음", 고칠것: [] };
const py = (...a) => JSON.parse(execFileSync("python", ["그림.py", ...a], { env: { ...process.env, PYTHONIOENCODING: "utf-8" } }).toString());
const base = [["기준작(황령산)", "판/기준.jpg"], ["기준작의 큰 산(황령산 2장)", "../../앱/그림/황령산이야기/s2-처음.webp"]];
const out = await Promise.all(list.map(async x => { try {
  const f = x.그림, m = f.replace(/\.\w+$/, "-산.json"), hill = fs.existsSync(m) ? JSON.parse(fs.readFileSync(m, "utf8")) : null, faces = fs.existsSync(f.replace(/\.\w+$/, ".json"));
  const specs = pictureSpecs([[f]], (faces ? py("재기", f) : {}), py("규격", f), [hill?.넓이], [hill?.나무], [{ 주인공: x.주인공 ?? "" }], [x.거리]);
  const g = specCap(specs, await grade("2단계", { rules: rules("그림"), measured: { "밝은 얼굴": full, "산신은 최소한": full }, images: [...base, ["채점할 그림", f]], text: `한 컷짜리 멈춘 그림이다. 이 장의 글: ${x.글}\n컷 계획: ${x.계획}${hill ? areaText([hill.넓이]) : ""}` }));
  console.log(`\n## ${x.이름}: ${brief(g)}\n${specs.map(s => `${s.이름} ${s.값}`).join(", ")}${hill ? "" : " (산 넓이와 나무는 재지 못함)"}${faces ? "" : " (얼굴 크기는 재지 못함)"}`);
  for (const s of g.항목.filter(s => s.수준 < 4.5)) console.log(`- ${s.항목} ${s.수준}: ${s.까닭}`);
  for (const s of g.관문 ?? []) console.log(`- 관문 ${s.대상}: ${s.본것}`);
  return { 이름: x.이름, 그림: f, 규격: specs, 채점: g };
} catch (e) { console.log(`\n## ${x.이름}: 재지 못함 - ${e.message.slice(0, 300)}`); process.exitCode = 1; return { 이름: x.이름, 오류: e.message }; } }));
fs.writeFileSync(file.replace(/\.json$/, "") + "-점수.json", JSON.stringify(out, null, 1));
console.log(`\nAI ${spent.번}번, 읽은 토큰 ${spent.읽음}, 쓴 토큰 ${spent.씀}`); process.exit();
