// 새 일광산 이야기(영상 네 장, 카드 글)를 부싼 앱 폴더에 넣는다
//   node 일광산-앱적용_261231_V0.1.mjs <앱 폴더>      예: ayeon/어플/부싼앱_261230_V0.4 를 복사한 폴더
// 바꾸는 것: 화면/의 이야기 화면 7개, 그림/목록.json, 그림/igtale*.mp4·webp 12개. 다른 산은 건드리지 않는다
// 하나라도 예상과 다르면 아무것도 쓰지 않고 멈춘다. 그다음은 앱 README의 "인터넷에 올리기"를 따른다
import { readFileSync, writeFileSync, readdirSync, copyFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), PIC = join(HERE, "그림", "일광산이야기");
export const FILES = Object.fromEntries([1, 2, 3, 4].flatMap(n => [[`igtale${n}p`, `s${n}-처음.webp`], [`igtale${n}f`, `s${n}-영상.mp4`], [`igtale${n}l`, `s${n}-반복.mp4`]]).map(([k, f]) => [k, join(PIC, f)]));
// 글은 일광산-3컷표_261229_V0.1.md의 "카드 글"에서 읽는다
const cards = [...readFileSync(join(HERE, "일광산-3컷표_261229_V0.1.md"), "utf8").matchAll(/^\|\d장 ([^|]+)\|([^|]+)\|\d+\|/gm)].map(m => [m[1], m[2]]);
if (cards.length !== 4) throw new Error("카드 글 네 장을 찾지 못했어요");
const MADE = "금옥을 별빛, 총각을 초롱 불빛, 옥황상제를 먹구름, 용왕을 물방울로 그린 것. 꼬마 번개와 꺾인 꼬리, 총각의 초가, 금옥이 고개를 숙인 모습, 둘이 바위에 나란히 앉은 모습, 달이 바뀌는 밤. 인물과 초가, 월명사의 생김새도 상상이다";
const FULL = "position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;display:block", yes = "{{ yes }}";
const video = (key, id, more) => `<sc-if value="{{ ${key} }}" hint-placeholder-val="{{ false }}">\n<video src="/_blob/${id}" muted="${yes}" playsInline="${yes}" autoPlay="${yes}" preload="auto" ${more} aria-hidden="true" style="${FULL}"></video></sc-if>\n`;
const MARK = [1, 2, 3, 4].map(n => `<sc-if value="{{ is${n} }}" hint-placeholder-val="{{ false }}">\n<img src="/_blob/igtale${n}p" alt="일광산 이야기 ${n}장 그림" style="${FULL}"></sc-if>\n` + video(`iv${n}_`, `igtale${n}f`, 'onEnded="{{ ended }}"') + video(`il${n}_`, `igtale${n}l`, `loop="${yes}"`)).join("");
export function patch(src, name = "") {
  let s = src.replace(/\r\n/g, "\n");
  const one = (re, to, what) => { const n = [...s.matchAll(new RegExp(re.source, "g" + re.flags))].length; if (n !== 1) throw new Error(`${name}: ${what}이(가) ${n}곳이에요. 앱 코드가 바뀌었는지 봐 주세요`); s = s.replace(re, to); };
  one(/<sc-if value="\{\{ is3 \}\}"[\s\S]*?<video src="\/_blob\/i4f"[\s\S]*?<\/video><\/sc-if>\n/, () => MARK, "영상 자리");
  // 앞 영상이 끝나면(l) 되풀이 영상으로 바꾼다. 장산과 같은 방법
  one(/for \(const q of \[3, 4\]\) \{[\s\S]*?\n?\}; ?\n?\}/, () => 'for (const q of [1, 2, 3, 4]) { const g = s.im === 3 && s.p === q - 1; out["is" + q] = g; out["iv" + q + "_"] = g && !calm && !s.l; out["il" + q + "_"] = g && !calm && s.l; }', "재생 규칙");
  one(/!\(i === 3 && s\.p > 1 && s\.p < 4\)/, () => "!(i === 3 && s.p < 4)", "캐릭터 그림 규칙");
  one(/return Math\.max\(p < 4 && \(m === 1 \|\| m === 4 \|\| (?:m === 0|\(m === 0 && p < 3\))\) \?/, m => m.replace("(m === 1", "(m === 1 || m === 3"), "넘기는 시간");
  one(/\["벼락은 왜 옆으로 떨어졌을까", \[[\s\S]*?\]\], "어디까지 전해지는 이야기야\?", "꼬마 번개와 꺾인 꼬리"/, () => `["벼락은 왜 옆으로 떨어졌을까", ${JSON.stringify(cards)}, "어디까지 전해지는 이야기야?", ${JSON.stringify(MADE)}`, "이야기 글");
  return s;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const app = process.argv[2]; if (!app) { console.log("앱 폴더를 적어 주세요"); process.exit(1); }
  const dir = join(app, "화면"), todo = readdirSync(dir).filter(f => f.endsWith(".dc.html")).map(f => [f, readFileSync(join(dir, f), "utf8")]).filter(([, s]) => s.includes("/_blob/i3f")).map(([f, s]) => [f, patch(s, f)]);
  if (!todo.length) throw new Error("고칠 화면이 없어요. 이미 적용했거나 다른 폴더예요");
  const lp = join(app, "그림", "목록.json"), list = JSON.parse(readFileSync(lp, "utf8"));
  for (const [k, f] of Object.entries(FILES)) { const n = k + f.slice(f.lastIndexOf(".")); copyFileSync(f, join(app, "그림", n)); list[k] = "그림/" + n; }
  for (const [f, s] of todo) writeFileSync(join(dir, f), s);
  writeFileSync(lp, JSON.stringify(list, null, 1) + "\n"); console.log(`화면 ${todo.length}개, 영상과 그림 ${Object.keys(FILES).length}개를 넣었어요: ${todo.map(t => t[0]).join(", ")}`);
}
