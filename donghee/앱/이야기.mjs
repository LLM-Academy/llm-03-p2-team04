// 팀원이 쓴 이야기 문서를 읽어 화면에 쓸 모양으로 바꾼다. 대사는 문서에서만 고친다.
import { readFileSync } from "node:fs";
const ROOT = new URL("../../", import.meta.url);
export const FILES = {
  장산: "donghee/brand/story/장산스토리_261224_V0.1.md", 운봉산: "donghee/brand/story/운봉산스토리_261224_V0.1.md",
  황령산: "hyunsu/황령산이야기_261224_V0.1.md", 일광산: "donghee/brand/story/일광산스토리_261224_V0.1.md", 구봉산: "donghee/brand/story/구봉산스토리_261224_V0.1.md",
};
export const WHO = { 장산: "꾀꼬리", 운봉산: "구름", 황령산: "불씨", 일광산: "번개", 구봉산: "거북" };
const bare = s => s.replace(/\*\*/g, "").trim();
const quote = s => bare(s).replace(/^["“]|["”]$/g, "");
function lines(block) {
  const out = [];
  for (const raw of block.split("\n")) {
    const l = raw.trim(); let m;
    if (!l || /^[#|>▶]/.test(l) || /배지 획득|^---/.test(l)) continue;
    if ((m = l.match(/^\*\*([^*:]+):\*\*\s*(.+)$/))) {
      let text = m[2], act = text.match(/^\*\((.+?)\)\*\s*/); if (act) text = text.slice(act[0].length);
      const mark = text.match(/^(📖|📜)\s*/u); out.push({ who: m[1], text: mark ? text.slice(mark[0].length) : text, ...(act && { act: act[1] }), ...(mark && { told: mark[1] }) });
    } else if ((m = l.match(/^\*\(?(.+?)\)?\*$/)) && !/이야기는 여기까지|^…+$/.test(m[1])) out.push({ who: "", text: m[1] });
  }
  return out;
}
const between = (t, a, b) => { const i = t.search(a); if (i < 0) return ""; const r = t.slice(i).replace(/^.*\n/, ""), j = r.search(b); return j < 0 ? r : r.slice(0, j); };
const table = (t, head) => { const i = t.indexOf(head); return i < 0 ? [] : t.slice(i).split("\n\n")[0].split("\n").slice(2).map(r => r.split("|").slice(1, -1).map(quote)); };
export function parseStory(산, md) {
  md = md.replace(/\r\n/g, "\n");
  const old = 산 === "황령산", t = old ? md.slice(md.indexOf("### 대사"), md.indexOf("# 이전 안")) : md, end = old ? /^#### /m : /^### |^## /m;
  const before = between(t, /^#+ ①/m, end), after = between(t, old ? /^#+ ② 트레킹 후 · 팥죽/m : /^#+ ②/m, end), replay = between(t, old ? /^#+ ② 트레킹 후 · 되감기/m : /^#+ ③/m, end);
  let guesses, ending = lines(replay);
  if (old) {
    guesses = [...before.matchAll(/^▶ \*\*(.+?)\*\* → \*\*산들:\*\* (.+)$/gm)].map(m => ({ pick: m[1], reply: m[2].trim() }));
    const hit = ending.find(l => l.text.startsWith("(추측이 맞으면)")).text.replace(/^\(.+?\)\s*/, ""), miss = ending.find(l => l.text.startsWith("(다르면)")).text.replace(/^\(.+?\)\s*/, "");
    guesses.forEach((g, i) => g.after = i === guesses.length - 1 ? hit : miss.replace("‘내 추측’", `‘${g.pick.replace(/\.$/, "")}’`));
    ending = ending.filter(l => !/^\((추측이 맞으면|다르면)\)/.test(l.text));
  } else {
    const A = table(before, "|고르는 말|"), B = table(replay, "|처음에 고른 추측|");
    guesses = A.map((r, i) => ({ pick: r[0], reply: r[1], after: B[i][1] }));
  }
  // 고르는 말이 나온 자리에서 예고편을 둘로 나눈다. 뒤쪽은 고른 다음에 보여 준다.
  const at = old ? before.indexOf("▶") : before.indexOf("**나의 추측 고르기**"), intro = lines(before.slice(0, at)), outro = lines(before.slice(at).replace("**나의 추측 고르기**", ""));
  const riddle = old ? md.match(/^# 황령산 이야기: (.+?) · /m)[1] + "?" : md.match(/^\|\*\*수수께끼\*\*\|(.+?)\|$/m)[1];
  const early = [...between(md, /^## 중간에 돌아온 날/m, /^## /m).matchAll(/^> \*\*(.+?):\*\* "(.+?)"$/gm)].map(m => ({ who: m[1], text: m[2] }));
  // 황령산 문서에는 중간에 돌아온 날의 대사가 없어 산들의 공통 대사만 쓴다.
  if (!early.length) early.push({ who: "산들", text: "잘 돌아왔어. 네 추측은 내가 적어 둘게. 이야기는 어디 안 가." });
  // 되감기의 첫 장면 뒤에 내 추측을 되짚는 말이 들어간다.
  const n = ending.findIndex(l => l.who), cut = n < 0 ? ending.length : n;
  const src = old ? md : md.slice(md.search(/^## 출처/m)), sources = [...src.split("# 이전 안")[0].matchAll(/\[([^\]]+)\]\((https?:[^)]+)\)/g)].map(m => ({ name: m[1], url: m[2] }));
  return { 산, who: WHO[산], riddle, intro, guesses, outro, reveal: lines(after), replay: ending.slice(0, cut), finish: ending.slice(cut), early, sources: sources.filter((s, i) => sources.findIndex(x => x.url === s.url) === i),
    kind: 산 === "구봉산" ? "이름 유래와 역사 기록" : "전해지는 이야기", note: 산 === "장산" ? "2차 자료(시민기자 글)로 확인한 이야기" : "", file: FILES[산] };
}
export const loadStories = () => Object.fromEntries(Object.entries(FILES).map(([산, f]) => [산, parseStory(산, readFileSync(new URL(encodeURI(f), ROOT), "utf8"))]));
