// 모든 산에 쓰는 공통 규칙과, 산마다 사람이 확정한 연출을 읽고 쓴다. 만드는 AI와 채점하는 AI가 같은 것을 읽는다
import fs from "node:fs";
import path from "node:path";

const FILE = new URL("./공통규칙_261231_V0.1.md", import.meta.url);
export function rules(stage, md = fs.readFileSync(FILE, "utf8")) {
  const list = md.split("## 변경 기록")[0].split("\n").filter(l => /^\|/.test(l)).map(l => l.split("|").slice(1, -1).map(c => c.trim())).filter(c => c.length === 3 && c[0].split(/,\s*/).includes(stage)).map(c => "- " + c[1]);
  return list.length ? `\n\n[모든 산에 쓰는 규칙]\n${list.join("\n")}` : "";
}

// 숫자 규격: 규격_261231_V0.1.md의 표를 읽는다. { 이름: { 기준, 이하, 종류, 무엇 } }
export const SPEC = Object.fromEntries(fs.readFileSync(new URL("./규격_261231_V0.1.md", import.meta.url), "utf8").split("## 재 봤지만")[0].split("\n").filter(l => /^\|/.test(l)).map(l => l.split("|").slice(1, -1).map(c => c.trim())).filter(c => c.length === 6 && /^[\d.]+ (이하|이상)$/.test(c[2])).map(c => [c[0], { 무엇: c[1], 기준: parseFloat(c[2]), 이하: /이하/.test(c[2]), 종류: c[3] }]));
export const misses = (name, v) => SPEC[name].이하 ? v > SPEC[name].기준 : v < SPEC[name].기준;
export const BIG = SPEC["큰 산 넓이"].기준;
// 관문: 하나라도 걸리면 점수와 상관없이 탈락하는 조건. 단계마다 번호를 새로 매긴다
const GATE = new URL("./관문_261231_V0.1.md", import.meta.url);
export const gates = (stage, md = fs.readFileSync(GATE, "utf8")) => md.split("## 변경 기록")[0].split("\n").filter(l => /^\|/.test(l)).map(l => l.split("|").slice(1, -1).map(c => c.trim())).filter(c => c.length === 4 && c[0].split(/,\s*/).includes(stage)).map((c, i) => ({ 번호: i + 1, 대상: c[1], 조건: c[2], 탈락: c[3] }));
export const gateText = l => l.map(x => `- ${x.번호}번 ${x.대상}: ${x.조건}. 탈락하는 예: ${x.탈락}`).join("\n");

const fileOf = dir => path.join(dir, "확정.json"), all = dir => fs.existsSync(fileOf(dir)) ? JSON.parse(fs.readFileSync(fileOf(dir), "utf8")) : [];
const put = (dir, l) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(fileOf(dir), JSON.stringify(l, null, 1)); };
const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
// 장이 0이면 모든 장에 맞는 것. 취소한 것은 지우지 않고 표시만 한다
export const locks = (dir, page) => all(dir).filter(x => !x.취소 && (page === undefined || x.장 === 0 || x.장 === page));
export function lock(dir, page, text, who, auto = false) {
  if (!Number.isInteger(page) || page < 0 || page > 4 || !text?.trim()) throw new Error('예: node agent.mjs 확정 운봉산 1 "일곱 빛이 내려와 연못에 비친다" (모든 장이면 0)');
  const l = all(dir), x = { 번호: Math.max(0, ...l.map(y => y.번호)) + 1, 장: page, 내용: text.trim(), 누가: who, 때: today(), 자동: auto }; put(dir, [...l, x]); return x;
}
export function unlock(dir, no, why = "") { const l = all(dir), x = l.find(y => y.번호 === no && !y.취소); if (!x) throw new Error(`확정 ${no}번이 없어요.`); x.취소 = today() + (why && ": " + why); put(dir, l); return x; }
export const lockText = l => l.length ? `\n\n[사람이 확정한 것. 바꾸지 않는다. 지킬 수 없으면 마음대로 바꾸지 말고 까닭을 적는다]\n${l.map(x => `- ${x.번호}번: ${x.내용}`).join("\n")}` : "";
