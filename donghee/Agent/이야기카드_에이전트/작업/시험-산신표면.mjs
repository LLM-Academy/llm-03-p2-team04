// 산신 원본마다 표면 입히기를 해 보고 점수를 잰다. 인형 목록에는 넣지 않는다. node 작업/시험-산신표면.mjs 일광산 ...
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
import { WORK, mascotSource, skin } from "../agent.mjs";
await Promise.all(process.argv.slice(2).map(async m => { const s = { id: "시험-산신표면/" + m, 종류: "인형", 인형이름: m + "산신", 단계: "인형" }, d = path.join(WORK, s.id), o = mascotSource(m); fs.mkdirSync(d, { recursive: true });
  execFileSync("python", ["-c", "import sys;from PIL import Image;i=Image.open(sys.argv[1]).convert('RGB');i.thumbnail((1000,1000));i.save(sys.argv[2],quality=90)", o, path.join(d, "견본.jpg")]);
  try { await skin(s, o); fs.writeFileSync(path.join(d, "점수.json"), JSON.stringify(s.점수, null, 1)); } catch (e) { console.log(m, "오류", e.message); } }));
process.exit(0);
