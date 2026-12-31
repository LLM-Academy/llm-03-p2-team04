// 완성한 세 장 영상을 이야기카드 채점표 3단계로 매긴다. node 채점하기.mjs [장번호...]
import fs from "node:fs"; import path from "node:path"; import { execFile } from "node:child_process"; import { fileURLToPath } from "node:url";
import { brief, grade, todo } from "../../../채점.mjs"; import { videoLevels } from "../../../agent.mjs";
const HERE = path.dirname(fileURLToPath(import.meta.url)), UP = path.resolve(HERE, "../../.."), ROOT = path.resolve(UP, "../.."), OUT = path.join(HERE, "결과/운봉산이야기");
const run = (...a) => new Promise(ok => execFile("python", a, { cwd: UP, maxBuffer: 1e8, env: { ...process.env, PYTHONUTF8: "1" } }, (e, o, x) => { if (e && !o) console.log(x.slice(-400)); ok(o); }));
const md = fs.readFileSync(path.join(ROOT, "brand/story/줄글이야기_261228_V0.1.md"), "utf8").split("## 운봉산")[1].split("\n## ")[0], TEXT = Object.fromEntries([...md.matchAll(/^\|\*\*(\d)\. [^|]*\|([^|]*)\|/gm)].map(m => [m[1], m[2]]));
const PLAN = { 1: ["한 컷 7.4초. 맑은 낮, 하늘 구름에서 선녀를 뜻하는 일곱 빛이 하나씩 내려와 연못 위에서 둥근 원을 이루어 천천히 돌고, 옛 연못에도 원이 비친다. 멀리서 본 모습이라 선녀 대신 빛으로 보이는 것은 동희가 정했다", ""], 2: ["1컷 3.1초: 마을 마당에서 일곱 선녀가 둥글게 춤춘다. 2컷 5.6초: 산신(산 모자를 쓴 구름)이 몸을 흔들어 박자를 타며 바라보다, 눈웃음을 짓자 몸에서 같은 색 구름이 퍼져 마을을 덮고 봉우리 둘레까지 차오른다. 산신이 팔은 움직이지 않고 몸으로만 박자를 타는 것은 동희가 정했다", "약 3.1초(0.2초 동안 녹아 넘어감)"], 3: ["한 컷 7.4초. 노을 속으로 일곱 빛이 하나씩 멀어지고, 산신의 뒷모습이 몸을 세워 올려다보다가 살포시 내려앉아 혼자 남는다. 뒷모습과 빛은 동희가 정했다", ""] };
await Promise.all((process.argv.slice(2).length ? process.argv.slice(2) : ["1", "2", "3"]).map(async n => {
  const file = path.join(HERE, `운봉산-${n}장-3D_261231_V0.2.mp4`), sheet = path.join(HERE, `결과/움직임${n}.jpg`), table = path.join(HERE, `결과/잰값${n}.json`), txt = path.join(HERE, `결과/글${n}.txt`); fs.writeFileSync(txt, TEXT[n]);
  const [, change] = await Promise.all([run("그림.py", "장면모음", file, sheet, "24"), run("그림.py", "변화", file), run("검사.py", "운봉산", "--장", n, "--폴더", OUT, "--글", txt, "--표", table)]);
  const g = await grade("3단계", { asked: ["선녀의 춤이 어색하지 않게", "선녀들이 똑같은 쌍둥이 같지 않게"].slice(0, n === "2" ? 2 : 0), measured: videoLevels(JSON.parse(fs.readFileSync(table, "utf8"))),
    images: [["기준작(황령산). 점토 느낌과 화면의 자", path.join(ROOT, "앱/그림/황령산이야기/s2-끝.webp")], ["영상에서 같은 간격으로 뽑은 24장. 왼쪽 위에서 오른쪽 아래로 시간이 흐른다", sheet]],
    text: `이 장의 글: ${TEXT[n]}\n컷 계획: ${PLAN[n][0]}\n마지막 컷 뒤 3초는 잔잔한 반복이라 거의 가만히 있는 것이 맞다.\n프로그램이 잰 화면 변화량(8분의 1초마다. 0에 가까우면 멈춤, 컷이 바뀌는 곳만 크게 튀어야 함): ${change}\n컷이 바뀌는 때: ${PLAN[n][1] || "없음"}` });
  fs.writeFileSync(path.join(HERE, `결과/채점${n}.json`), JSON.stringify(g, null, 1)); console.log(`${n}장 ${brief(g)}\n` + g.항목.map(x => `  - ${x.항목} ${x.수준}: ${x.까닭}`).join("\n") + "\n  고칠 것: " + todo(g).slice(0, 7).map(f => f.할일).join(" / "));
}));
process.exit(0);
