// 새 사람마다 서로 다른 시안 3개를 빚고, 도감의 사람과 겹치는 것은 보여 주기 전에 거른다
import fs from "node:fs";
import path from "node:path";
import { PASS, brief, grade, todo } from "./채점.mjs";
import { rules } from "./규칙.mjs";
import { PersonSchema, SIX, overlaps, people, peopleText, personFaults, personJs, standJs } from "./도감.mjs";
import { designText } from "./설계.mjs";

export const WANT = 3, TURNS = 4;
const O = p => ({ type: "object", properties: p, required: Object.keys(p), additionalProperties: false }), A = items => ({ type: "array", items }), Str = { type: "string" }, Num = { type: "number" }, Bool = { type: "boolean" };
const Six = O(Object.fromEntries(SIX.map(k => [k, Str])));
export const passed = m => (m?.시안 ?? []).filter(x => x && x.점수.총점 >= PASS && !x.겹침.length);
export const newPeople = s => (s.설계?.사람 ?? []).filter(p => !p.도감이름);
export const lookLeft = s => newPeople(s).filter(p => passed(s.모습?.[p.이름]).length < WANT).map(p => `${p.이름} 시안 ${passed(s.모습?.[p.이름]).length}/${WANT}개`);
export const idOf = (s, name) => `${s.산}_${name}`;
// 이 이야기에 나오는 배우: 도감의 같은 사람과, 고른 새 사람
export const actors = (s, l) => (s.설계?.사람 ?? []).map(p => { const x = people(l).find(y => p.도감이름 ? y.이름 === p.도감이름 : y.id === idOf(s, p.이름)); return x && { id: x.id, 이름: p.이름, 동작: x.동작 ?? [], 바지: (x.값?.hem ?? 0) > .3 }; }).filter(Boolean);

const HOW = `점토 인형을 만드는 캐릭터 디자이너다. 이미 있는 몸틀에 값과 코드 세 조각으로 새 사람을 입힌다. 이미 나온 사람과 닮으면 쓸 수 없다. 옷 색만 바꾸지 말고 머리와 모자의 바깥 모양, 몸집, 얼굴, 소품을 다르게 한다.
- 화면에서 큰 머리에 작은 손발, 부드러운 무광 점토, 단순하고 밝은 색으로 귀엽게 보이게 한다. 신분, 나이, 하는 일이 겉모습으로 읽히게 한다. 시대에 맞는 옷과 물건만 쓴다.
- 값: sx .8~1.2와 sy .85~1.2 머리의 폭과 높이, jaw .2~.45 턱의 폭, nose .5~1.6, hs .9~1.15 머리 크기, w .75~1.45 몸의 폭, ht .85~1.1 몸의 높이, lobe 0~.1 귓불, blush .3~.8, eye open|half|smile, ex .8~1.1과 ey .7~1.1 눈의 폭과 높이, tilt -.3~.2 눈꼬리, gap .9~1.1 두 눈 사이, smile -.5~1.2, br .5~2.6 눈썹 굵기, size .7~1.1 온몸 크기(아이는 .75쯤), hem .14~1.1 겉옷 자락의 높이(.14 긴 옷, .85 짧은 저고리에 바지), skin 피부, brow 눈썹, JK 옷, NV 바지의 색(#여섯 자리).
- 머리덮음: 머리카락이나 모자가 있으면 true. false면 막 깎은 머리다.
- 좌표: 바닥 y 0, 목 y 2.16, 앞이 +z. 몸은 y .14에서 반지름 .6, y 1.4에서 .42쯤이며 w를 곱한다. h(머리)는 가운데가 0인 자리표로 귀 x ±.68, 정수리 y .8, 턱 y -.6, 얼굴 앞 z .75쯤이다.
- 옷코드: plain({B,at,line})의 몸통. at(방향 라디안(0 앞), 높이, 띄움)은 옷 위의 점, line(높이, 띄움, 굵기, 재료)는 몸을 두른 띠. 허리띠, 앞치마, 조끼, 봇짐처럼 옷을 알아보게 하는 것을 B에 붙인다.
- 팔코드: arms({B,arm,SKN,o,w})의 몸통. 두 팔을 꼭 만든다. arm(1|-1,[팔꿈치],[손목],{r1:.18,drop:.45})는 소매를 그리고 손을 붙일 {d,w2}를 준다. 손은 add(B,hand3(0),SKN)이나 handC()로 만들어 손목 끝에 붙인다. 소품은 손에 닿게 쥐게 한다. o.t는 시각, 동작 이름의 값은 o.이름(0~1)이다.
- 머리코드: top(h)의 몸통. F는 이 사람의 머리 모양 함수, ringAt(F,높이,방향,띄움)은 머리 둘레의 점, onF(x,y,띄움,F)는 얼굴 위의 점이다. 머리카락, 모자, 수염을 h에 붙인다. 머리카락은 머리를 조금 부풀린 뒤 얼굴과 귀를 파낸 sculpt로 만든다.
- sculpt는 무거우니 꼭 once("이름",()=>sculpt(함수,[최소],[최대],칸수 100 이하))로 감싼다. 
- 도구: add, ball, cap, taper, lathe, box, clay("#색",{n:1.4,bump:3}), lump, sculpt, smin, smax, ell, seg, ss, mix, Vx, T, TAU, lerp3, ringAt, onF, hand3, handC, once. while, import, Math.random은 쓸 수 없다.
- 동작은 0~2개. 팔이나 소품이 이야기에 필요할 때만 만들고 이름은 띄어쓰기 없는 한글.

아래는 이미 있는 세 사람의 코드다. 쓰는 법만 보고 생김새는 가져오지 않는다.
`;
const Person = O({ ...PersonSchema.properties, 동작: A(O({ 이름: Str, 뜻: Str })) });

export async function looks(s, l, { ask, dir, here, show, note, save, each, py }, fix) {
  const all = newPeople(s); s.모습 ??= {};
  if (fix) { const hit = all.filter(p => all.length === 1 || fix.includes(p.이름)); if (!hit.length) throw new Error("누구를 고칠지 이름을 함께 적어 주세요: " + all.map(p => p.이름).join(", ")); for (const p of hit) { const m = s.모습[p.이름] ??= {}; m.요청 = [...(m.요청 ?? []), fix]; m.이전 = [...(m.이전 ?? []), ...(m.시안 ?? []).filter(Boolean).map(x => x.그림)]; m.방향 = m.시안 = m.고름 = null; } }
  if (!all.some(p => passed(s.모습[p.이름]).length < WANT)) return;
  const sample = fs.readFileSync(path.join(here, "인물.js"), "utf8"), out = path.join(dir, "시도"); fs.mkdirSync(out, { recursive: true });
  for (const p of all) {
    const m = s.모습[p.이름] ??= {}; if (passed(m).length >= WANT) continue;
    // 같은 이야기에서 먼저 만든 새 사람도 함께 견준다. 이름은 서로 달라야 한다
    const mates = all.filter(x => x !== p).flatMap(x => { const y = s.모습[x.이름]; return (y?.고름 ? [y.시안[y.고름 - 1]] : passed(y)).map(z => ({ 분류: "사람", 이름: `${x.이름} 시안 ${z.번호}`, 산: [s.산], 특징: z.특징, 그림: path.join(dir, z.그림), 그림자: path.join(dir, z.그림자) })); });
    const base = [...people(l).map(x => ({ ...x, 그림: path.join(here, x.그림), 그림자: x.그림자 && path.join(here, x.그림자) })), ...mates];
    const about = `이야기: ${s.설계.줄거리}${designText(s.설계)}\n\n만들 사람: ${p.이름}, ${p.신분과나이}. 전해지는 생김새: ${p.전해지는생김새 || "없음(상상)"}${m.요청?.length ? `\n동희가 말한 점(꼭 지킨다): ${m.요청.join(" / ")}` : ""}`;
    if (!m.방향) m.방향 = (await ask(`그림책 캐릭터 디자이너다. 한 사람을 두고 서로 확실히 다른 디자인 방향을 ${WANT}개 낸다. 셋은 윤곽과 얼굴부터 달라야 하고, 이미 나온 사람과는 ${SIX.join(", ")} 가운데 네 가지 이상, 특히 윤곽과 얼굴이 달라야 한다. 신분과 시대에 맞고 단순하고 귀엽게 한다.\n${rules("인형")}`, O({ 방향: A(O({ 한마디: Str, 특징: Six })) }), `${about}\n\n이미 나온 사람:\n${peopleText(base)}`)).방향.slice(0, WANT);
    if (m.방향.length < WANT) { m.방향 = null; throw new Error(`${p.이름}의 디자인 방향이 ${WANT}개가 아니에요. 다시 해 주세요.`); }
    m.시안 ??= []; save();
    const refs = await sheets(base, out, p.이름, py);
    const make = async (i, extra = []) => {
      let cur = m.시안[i]?.사람 ?? null, pic = m.시안[i] && path.join(dir, m.시안[i].그림), list = extra.length ? extra : m.시안[i] ? [...m.시안[i].겹침, ...todo(m.시안[i].점수).map(f => f.할일)] : [], best = extra.length ? null : m.시안[i] ?? null; const 방향 = m.방향[i];
      for (let k = 1; k <= TURNS && !(best && best.점수.총점 >= PASS && !best.겹침.length); k++) {
        const r = await ask(HOW + sample + rules("인형"), Person, `${about}\n\n디자인 방향: ${JSON.stringify(방향)}\n이미 나온 사람(닮으면 안 됨):\n${peopleText(base)}${cur ? `\n\n지금 코드: ${JSON.stringify(cur)}\n고칠 점:\n- ${list.join("\n- ")}\n잘된 부분은 그대로 둔다.` : ""}`, [refs.front, ...(cur && pic ? [["지금 만든 사람: 앞, 비스듬히, 옆, 뒤", pic]] : [])]);
        cur = { id: idOf(s, p.이름), ...r }; const e = personFaults(cur, show.codeFaults); if (e.length) { list = e; continue; }
        const n = m.번째 = (m.번째 ?? 0) + 1, name = `모습_${p.이름}_${n}`, 그림 = `시도/${name}.jpg`, 그림자 = `시도/${name}-그림자.jpg`;
        try { await show.draw(`${s.id}/모습-${p.이름}-${i + 1}`, cur, path.join(dir, 그림), path.join(dir, 그림자)); } catch (x) { list = ["그리기 오류: " + x.message.slice(-700)]; note(`${p.이름} 시안 ${i + 1} 그리기 오류를 고침: ${x.message.slice(-160)}`); continue; }
        pic = path.join(dir, 그림); const [겹침, 점수] = await Promise.all([compare(ask, pic, path.join(dir, 그림자), base, refs), grade("새 인물", { unit: "그림", asked: m.요청, rules: rules("인형"), images: [["같은 세계의 이미 나온 사람들", refs.front[1]], ["채점할 새 사람: 앞, 비스듬히, 옆, 뒤", pic]], text: `새로 만든 사람이라 피부색, 머리, 옷도 채점한다. 번호는 모두 1로 적는다.\n${about}\n디자인 방향: ${JSON.stringify(방향)}` })]);
        const x = { 번호: i + 1, 한마디: 방향.한마디, 특징: 방향.특징, 사람: cur, 그림, 그림자, 점수, 겹침 }; note(`${p.이름} 시안 ${i + 1} ${brief(점수)}${겹침.length ? ". 겹침: " + 겹침.join(" / ") : ". 겹치지 않음"}`);
        if (!best || x.겹침.length < best.겹침.length || x.겹침.length === best.겹침.length && x.점수.총점 > best.점수.총점) best = x;
        cur = best.사람; pic = path.join(dir, best.그림); list = [...best.겹침, ...todo(best.점수).map(f => f.할일)];
      }
      if (best) { m.시안[i] = best; save(); }
    };
    const left = () => m.방향.map((_, i) => i).filter(i => { const x = m.시안[i]; return !(x && x.점수.총점 >= PASS && !x.겹침.length); });
    await each(left(), i => make(i));
    // 시안 셋도 서로 달라야 고르는 뜻이 있다
    if (!left().length) for (const i of [1, 2]) { const before = m.시안.slice(0, i).map(x => ({ 이름: `시안 ${x.번호}`, 특징: x.특징, 그림: path.join(dir, x.그림), 그림자: path.join(dir, x.그림자) })), x = m.시안[i], e = await compare(ask, path.join(dir, x.그림), path.join(dir, x.그림자), before, await sheets(before, out, p.이름 + "-시안", py)); if (e.length) { note(`${p.이름} 시안 ${i + 1}이 앞의 시안과 닮아 다시 만듦`); m.시안[i] = null; await make(i, e); const y = m.시안[i]; if (y) { const f = await compare(ask, path.join(dir, y.그림), path.join(dir, y.그림자), before, await sheets(before, out, p.이름 + "-시안", py)); y.겹침.push(...f); save(); } } }
  }
}
async function sheets(base, out, name, py) {
  const uniq = [...new Map(base.map(x => [x.그림, x])).keys()], who = f => base.filter(x => x.그림 === f).map(x => x.이름).join(", "), front = path.join(out, `도감_${name}.jpg`), dark = path.join(out, `도감_${name}-그림자.jpg`), sh = base.filter(x => x.그림자);
  await py("앞모습", front, "0", ...uniq); await py("모음", dark, "5", ...sh.map(x => x.그림자));
  return { front: [`이미 나온 사람들. 왼쪽 위부터 한 줄에 다섯씩: ${uniq.map(who).join(" | ")}`, front], dark: [`이미 나온 사람들의 그림자. 왼쪽 위부터 한 줄에 다섯씩: ${sh.map(x => x.이름).join(" | ")}. 여기 없는 사람은 앞모습의 바깥선을 본다`, dark] };
}
// 만든 의도를 모르는 AI에게 그림만 보여 주고 견주게 한다
export async function compare(ask, pic, dark, base, refs) {
  const names = base.map(x => x.이름), r = await ask(`캐릭터가 서로 헷갈리는지 보는 사람이다. 그림만 보고 새 사람을 이미 나온 사람 하나하나와 견준다. 다른것에는 ${SIX.join(", ")} 가운데 어린이가 한눈에 다르다고 할 것만 적는다. 같은 점토 질감, 큰 머리, 작은 손발은 모두 같은 것이 맞으니 닮은 점으로 세지 않는다. 옷 색만 다르면 다른 사람으로 보지 않는다. 봐주지 않는다.`,
    O({ 견줌: A(O({ 이름: { type: "string", enum: names }, 다른것: A({ type: "string", enum: SIX }), 같은사람같음: Bool, 까닭: Str })), 그림자로구별: Bool, 그림자닮은이름: Str }), `다음 사람과 빠짐없이 견준다: ${names.join(", ")}`, [refs.front, refs.dark, ["새 사람: 앞, 비스듬히, 옆, 뒤", pic], ["새 사람의 그림자", dark]]);
  return overlaps(names, r);
}
export function choose(s, name, n) {
  if (!newPeople(s).some(p => p.이름 === name)) throw new Error("이 이야기의 새 인물이 아니에요: " + name); const x = passed(s.모습?.[name]).find(y => y.번호 === n); if (!x) throw new Error(`${name}의 ${n}번 시안은 고를 수 없어요. 80점을 넘고 겹치지 않은 시안만 골라요.`);
  s.모습[name].고름 = n; return x;
}
