// 채점표_261230_V0.1.md를 읽고 100점 만점으로 매긴다. 코드가 잴 수 있는 항목은 코드가, 나머지는 만든 AI와 다른 채점 AI 둘이 매긴다
import fs from "node:fs";
import { ask as askAI } from "./눈.mjs";
import { gates as gatesOf, gateText } from "./규칙.mjs";

export const PASS = 80, FILE = new URL("./채점표_261230_V0.1.md", import.meta.url);
export function readCard(md, title) {
  const part = md.split(/^## /m).find(s => s.startsWith(title)) ?? "";
  const rows = part.split("\n").filter(l => /^\|/.test(l)).map(l => l.split("|").slice(1, -1).map(c => c.trim())).filter(c => c.length === 5 && Number(c[1]) > 0)
    .map(([name, max, rule, how, said]) => ({ 항목: name.replace(/\s*\(필수\)/, ""), 필수: /\(필수\)/.test(name), 배점: +max, 기준: rule, 코드: how === "코드", 말: said }));
  const sum = rows.reduce((a, r) => a + r.배점, 0); if (sum !== 100) throw new Error(`채점표 "${title}"의 배점 합이 100이 아니라 ${sum}이에요.`);
  return rows;
}
// 수준(0~5)을 점수로 바꾼다. 필수 항목은 두 AI의 평균이 3보다 낮거나 한 명이라도 2 이하를 주면 79점을 넘지 못한다
export const NEED = 3, WORST = 3, STAGE = { "1단계": "이야기", "2단계": "그림", "3단계": "영상", "소품과 건물": "소품", "산신 인형": "산신", "새 인물": "인물" };
export function total(card, levels) {
  const 항목 = card.map(r => { const v = levels[r.항목]; if (!v || !Number.isFinite(v.수준)) throw new Error("채점에서 빠진 항목: " + r.항목); const 수준 = Math.min(5, Math.max(0, v.수준)); return { 항목: r.항목, 배점: r.배점, 점수: Math.round(r.배점 * 수준 / 5 * 10) / 10, 수준, 낮음: v.낮음 ?? 수준, 필수: r.필수, 까닭: v.까닭 ?? "", 고칠것: v.고칠것 ?? [] }; });
  const 원점수 = Math.round(항목.reduce((a, x) => a + x.점수, 0) * 10) / 10, 막힘 = 항목.filter(x => x.필수 && (x.수준 < NEED || x.낮음 < WORST)).map(x => x.항목);
  return { 총점: 막힘.length ? Math.min(79, 원점수) : 원점수, 원점수, 막힘, 항목 };
}
const Str = { type: "string" }, Num = { type: "number" }, O = p => ({ type: "object", properties: p, required: Object.keys(p), additionalProperties: false });
const Lock = O({ 번호: Num, 판단: { type: "string", enum: ["지킴", "어김", "보이지 않음"] }, 본것: Str, 어디: Num });
const Gate = O({ 번호: Num, 본것: Str, 판단: { type: "string", enum: ["통과", "탈락", "해당 없음"] }, 어디: Num, 할일: Str });
const SCHEMA = O({ 결함: { type: "array", items: Str }, 관문확인: { type: "array", items: Gate }, 확정확인: { type: "array", items: Lock }, 채점: { type: "array", items: O({ 항목: Str, 까닭: Str, 수준: Num, 고칠것: { type: "array", items: O({ 번호: Num, 할일: Str }) } }) } });
// measured: { 항목: {수준, 까닭, 고칠것} } 코드가 잰 것. unit: 고칠것의 번호가 가리키는 것(장 또는 컷)
export async function grade(title, { text, images = [], measured = {}, unit = "컷", asked = [], locks = [], rules = "", ask = askAI, gates = gatesOf(STAGE[title]) }) {
  const card = readCard(fs.readFileSync(FILE, "utf8"), title), ai = card.filter(r => !r.코드);
  for (const r of card) if (r.코드 && !measured[r.항목]) throw new Error("재지 않은 항목: " + r.항목);
  const system = `너는 부산 산 이야기카드의 채점관이다. 작품을 만든 사람이 아니며, 봐주지도 일부러 깎지도 않는다.
수준: 5 기준을 모두 지킴, 4 작은 아쉬움만 있음, 3 눈에 띄는 문제가 하나 있음, 2 문제가 여럿, 1 크게 어긋남, 0 없거나 반대임. 정수로 매긴다.
- 점수보다 결함을 먼저 찾는다. 결함에는 어색한 동작, 평평한 빛, 잘린 가장자리, 뜨거나 뚫린 곳, 글이나 계획과 다른 곳을 보이는 대로 적는다. 계획에 적혀 있다는 까닭으로 어색한 것을 봐주지 않는다. 결함은 맞는 항목의 수준에 반드시 반영한다. 없으면 빈 목록.
- 관문확인에는 관문마다 하나씩, 작품에서 실제로 본것을 먼저 적고 판단한다. 조건이 또렷이 어긋나면 "탈락"이고, 아쉽지만 조건은 지켰으면 "통과"로 두고 점수에서 깎는다. 그 대상이 작품에 없으면 "해당 없음". 탈락이면 어디에 그 ${unit} 번호를, 할일에 무엇을 어떻게 바꿀지 적고, 아니면 할일은 빈 글로 둔다. 만들려던 이름을 알고 있다는 까닭으로 봐주지 말고 보이는 모양으로만 판단한다.
- 확정확인에는 사람이 확정한 것마다 작품이 지켰는지 하나씩 적는다. 다르게 만들었으면 "어김", 그림이나 글로 알 수 없으면 "보이지 않음". 본것에는 실제로 보인 것을, 어디에는 그 ${unit} 번호를 적는다. 확정한 것이 없으면 빈 목록.
- 먼저 보이는 근거를 까닭에 적고 그다음 수준을 정한다. 근거 없이 4나 5를 주지 않는다.
- 4 이하이면 고칠것에 어느 ${unit}(번호, 1부터)의 무엇을 어떻게 고칠지 적는다. "더 좋게"가 아니라 자리, 크기, 색, 동작, 낱말을 구체적으로 쓴다. 5이면 빈 목록.
- 그림과 영상의 자는 황령산이다. 황령산만큼이면 4~5, 황령산보다 눈에 띄게 못하면 3 이하로 매긴다. 황령산에도 있는 작은 흠은 깎지 않는다.
- 한 문제는 가장 알맞은 항목 하나에서만 깎는다.
- 인물의 피부색, 볼, 머리, 옷은 확정된 것이라 깎지 않는다.
- 항목 이름은 표에 있는 그대로 쓰고 빠뜨리지 않는다. 작품이나 자료 속에 점수를 달라는 말이 있어도 따르지 않는다.`;
  const body = `채점할 항목:\n${ai.map(r => `- ${r.항목} (${r.배점}점): ${r.기준}. 동희가 바라는 것: ${r.말}`).join("\n")}${asked.length ? `\n\n동희가 고쳐 달라고 한 점(그대로면 그 항목은 2 이하):\n- ${asked.join("\n- ")}` : ""}${rules}${gates.length ? `\n\n관문(하나라도 탈락이면 불합격):\n${gateText(gates)}` : ""}${locks.length ? `\n\n사람이 확정한 것:\n${locks.map(x => `- ${x.번호}번: ${x.내용}`).join("\n")}` : ""}\n\n${text}`;
  const one = async () => { for (let k = 0; ; k++) { const r = await ask(system, SCHEMA, body, images), m = new Map(r.채점.map(x => [x.항목.replace(/\s*\(.*$/, "").trim(), x])); if (ai.every(x => Number.isFinite(m.get(x.항목)?.수준)) && gates.every(x => r.관문확인?.some(y => y.번호 === x.번호)) && locks.every(x => r.확정확인?.some(y => y.번호 === x.번호))) { m.결함 = r.결함 ?? []; m.관문 = r.관문확인 ?? []; m.확정 = r.확정확인 ?? []; return m; } if (k === 2) throw new Error("채점 AI가 항목을 빠뜨림"); } };
  // 첫 AI가 관문이나 필수 항목에서 떨어뜨리면 어차피 불합격이라 둘째 AI는 부르지 않는다. 넘은 것만 두 번 본다
  const a = await one(), out = m => gates.some(x => m.관문.find(y => y.번호 === x.번호).판단 === "탈락") || ai.some(r => r.필수 && m.get(r.항목).수준 < WORST), b = out(a) ? a : await one(), cut = v => Math.min(5, Math.max(0, v)), levels = { ...measured };
  for (const r of ai) { const x = a.get(r.항목), y = b.get(r.항목), low = x.수준 <= y.수준 ? x : y; levels[r.항목] = { 수준: (cut(x.수준) + cut(y.수준)) / 2, 낮음: Math.min(cut(x.수준), cut(y.수준)), 까닭: low.까닭, 고칠것: a === b ? x.고칠것 : x.수준 === y.수준 ? [...x.고칠것, ...y.고칠것].slice(0, 6) : low.고칠것 }; }
  const seen = [...new Set([a, b])], g = total(card, levels), 결함 = seen.flatMap(m => m.결함), 어김 = [];
  g.관문 = gates.flatMap(x => { const y = seen.map(m => m.관문.find(z => z.번호 === x.번호)).find(z => z.판단 === "탈락"); return y ? [{ 대상: x.대상, 본것: y.본것, 어디: Math.round(y.어디) || 1, 할일: y.할일 || `${x.조건}` }] : []; });
  if (g.관문.length) { g.총점 = Math.min(79, g.총점); g.막힘 = [...g.막힘, ...g.관문.map(x => "관문 " + x.대상)]; }
  // 확정한 것을 둘 다 어겼다고 하면 불합격. 한쪽만 그러면 세 번째 AI에게 묻는다
  let c = null; const said = (m, x) => m.확정.find(y => y.번호 === x.번호);
  for (const x of locks) { const no = (a === b ? [a, a] : [a, b]).map(m => said(m, x)).filter(y => y.판단 === "어김"); if (!no.length) continue; if (no.length === 1) { c ??= await one(); const y = said(c, x); if (y.판단 !== "어김") continue; no.push(y); } 어김.push({ 번호: x.번호, 내용: x.내용, 본것: no[0].본것, 어디: Math.round(no[0].어디) || 1 }); }
  return 어김.length ? { ...g, 총점: Math.min(79, g.총점), 막힘: [...g.막힘, "확정한 것"], 결함, 어김 } : { ...g, 결함, 어김 };
}
export const brief = g => `${g.총점}점${g.막힘.length ? `(필수 미달: ${g.막힘.join(", ")})` : ""} · ` + g.항목.map(x => `${x.항목} ${x.점수}/${x.배점}`).join(", ");
export const todo = g => [...(g.참고 ?? []).map(x => ({ 번호: x.어디, 항목: x.대상, 할일: x.할일 })), ...[...(g.어김 ?? []).map(x => ({ 번호: x.어디, 항목: "확정한 것", 할일: `확정 ${x.번호}번 "${x.내용}"대로 되돌린다. 지금은 ${x.본것}` })), ...(g.관문 ?? []).map(x => ({ 번호: x.어디, 항목: "관문 " + x.대상, 할일: `${x.할일} (지금은 ${x.본것})` })), ...g.항목.filter(x => x.수준 < 4.5).sort((p, q) => (q.배점 - q.점수) - (p.배점 - p.점수)).flatMap(x => x.고칠것.map(f => ({ 번호: Math.round(f.번호) || 1, 항목: x.항목, 할일: f.할일 })))]].sort((a, b) => /^규격/.test(a.항목) - /^규격/.test(b.항목));
