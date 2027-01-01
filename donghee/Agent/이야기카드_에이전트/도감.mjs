// 지금까지 나온 사람, 산신, 이야기의 도감. 새 사람이 겹치는지 견주고, 같은 사람은 같은 인형을 다시 쓴다
import fs from "node:fs";
import path from "node:path";

export const SIX = ["윤곽", "얼굴", "머리", "옷", "색", "소품"], NEED = 4;
// 기본.json은 처음부터 있던 것, 나머지는 통과할 때마다 한 파일씩 늘어난다
export const dex = (...dirs) => [...new Set(dirs)].filter(d => fs.existsSync(d)).flatMap(d => fs.readdirSync(d).filter(f => f.endsWith(".json")).sort().flatMap(f => JSON.parse(fs.readFileSync(path.join(d, f), "utf8"))));
export const people = l => l.filter(x => x.분류 === "사람"), gods = l => l.filter(x => x.분류 === "산신"), tales = l => l.filter(x => x.분류 === "이야기");
export const add = (dir, file, x) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, file + ".json"), JSON.stringify(x, null, 1)); };
export const peopleText = l => people(l).map(p => `- ${p.이름}(${p.산.join(", ")}): ${SIX.map(k => `${k} ${p.특징[k]}`).join(" / ")}`).join("\n");
export const talesText = (l, not) => tales(l).filter(x => !x.산.includes(not)).map(x => `- ${x.산[0]}: ${x.줄거리}. 장소 ${x.장소}. 시간 ${x.시간}. 색 ${x.색}. 쓴 연출: ${x.연출.join(", ")}${x.강조 ? `. 쓴 강조: ${x.강조}` : ""}`).join("\n");
// 같은 산의 산신은 같은 캐릭터이므로 견주지 않는다
export const alike = (l, mountain, kind, near) => gods(l).filter(g => !g.산.includes(mountain) && (g.종류 === kind || g.이름 === near));

// 견준 답에서 겹치는 곳을 찾는다. 여섯 가지 중 네 가지 이상과 윤곽이 꼭 달라야 한다.
// 같은 몸틀을 써서 얼굴은 조금씩 닮는다. 머리나 옷까지 닮았을 때는 얼굴도 꼭 달라야 한다
export function overlaps(names, r) {
  const e = [];
  for (const n of names) { const x = r.견줌.find(y => y.이름 === n); if (!x) { e.push(`견주지 않은 사람: ${n}`); continue; } const d = new Set(x.다른것), same = SIX.filter(k => !d.has(k)); if (x.같은사람같음 || d.size < NEED || !d.has("윤곽") || !d.has("얼굴") && !(d.has("머리") && d.has("옷"))) e.push(`닮은 사람: ${n}. 바꿀 것: ${same.join(", ") || "전체 인상"}. ${x.까닭}`); }
  if (!r.그림자로구별) e.push(`검은 그림자가 비슷한 사람: ${r.그림자닮은이름 || "있음"}. 머리나 소품, 몸의 바깥 모양을 바꾼다`);
  return e;
}

// ---------- AI가 빚은 사람 ----------
const RANGE = { sx: [.8, 1.2], sy: [.85, 1.2], jaw: [.2, .45], nose: [.5, 1.6], hs: [.9, 1.15], w: [.75, 1.45], ht: [.85, 1.1], lobe: [0, .1], blush: [.3, .8], ex: [.8, 1.1], ey: [.7, 1.1], tilt: [-.3, .2], gap: [.9, 1.1], smile: [-.5, 1.2], br: [.5, 2.6], size: [.7, 1.1], hem: [.14, 1.1] }, COLOR = ["skin", "brow", "JK", "NV"];
const Num = { type: "number" }, Str = { type: "string" };
const values = { ...Object.fromEntries(Object.keys(RANGE).map(k => [k, Num])), ...Object.fromEntries(COLOR.map(k => [k, Str])), eye: { type: "string", enum: ["open", "half", "smile"] } };
export const PersonSchema = { type: "object", properties: { 값: { type: "object", properties: values, required: Object.keys(values), additionalProperties: false }, 머리덮음: { type: "boolean" }, 옷코드: Str, 팔코드: Str, 머리코드: Str }, required: ["값", "머리덮음", "옷코드", "팔코드", "머리코드"], additionalProperties: false };
export function personFaults(p, codeFaults) {
  const e = [["옷", p.옷코드], ["팔", p.팔코드], ["머리", p.머리코드]].map(([n, c]) => [n, codeFaults(c)]).filter(x => x[1]).map(x => `${x[0]} 코드: ${x[1]}`);
  for (const [k, [a, b]] of Object.entries(RANGE)) if (!(p.값[k] >= a && p.값[k] <= b)) e.push(`${k}는 ${a}~${b}`);
  for (const k of COLOR) if (!/^#[0-9a-f]{6}$/i.test(p.값[k])) e.push(`${k}는 #으로 시작하는 여섯 자리 색`);
  if (!["open", "half", "smile"].includes(p.값.eye)) e.push("eye는 open, half, smile 중 하나"); return e;
}
export const personJs = p => { const id = JSON.stringify(p.id); return `LOOKS[${id}]={adult:1,capped:${p.머리덮음 ? 1 : 0},${[...Object.keys(RANGE), ...COLOR, "eye"].map(k => `${k}:${JSON.stringify(p.값[k])}`).join(",")},\nplain({B,at,line}){const once=onceOf(${id});if(${p.값.hem}>.3)trouser_(B,${JSON.stringify(p.값.NV)},${p.값.w});${p.옷코드}\n},\narms(c){const{B,arm,SKN,o,w}=c,once=onceOf(${id});${p.팔코드}\n},\ntop(h){const F=faceOf(${id}),once=onceOf(${id});${p.머리코드}\n}};\n`; };
// once: 무거운 덩어리는 한 번만 빚는다. legs: 짧은 저고리 아래의 바지
const HELP = `const ONCE_={},onceOf=id=>(k,f)=>ONCE_[id+k]??=(()=>{const g=f();g.userData.keep=true;return g})(),trouser_=(B,c,w)=>{const m=clay(c,{n:1.2,bump:3.4});for(const s of[-1,1])taper(B,[[s*.17*w,1.25,0],[s*.24*w,.9,.02],[s*.24*w,.6,.05],[s*.2,.3,.03],[s*.2,.2,.03]],k=>.27-.05*k-.13*ss(.72,1,k),m,{n:60,rad:28})};\n`;
export const peopleJs = l => HELP + people(l).filter(p => p.옷코드).map(personJs).join("");
export const standJs = p => ({ 이름: p.id, 코드: `const m=robed(${JSON.stringify(p.id)},{...o,t});m.scale.setScalar(.64*(LOOKS[${JSON.stringify(p.id)}].size??1));g.add(m);` });
