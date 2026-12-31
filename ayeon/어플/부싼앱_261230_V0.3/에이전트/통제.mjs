// 통제 확인 에이전트를 앱에 잇는다. 고시를 읽고 판단하는 일은 donghee/Agent/통제확인_에이전트의 코드가 그대로 한다.
// 동희 폴더에는 쓰지 않는다. 앱에서 새로 확인한 결과는 이 앱의 결과/ 폴더에만 남긴다.
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import * as agent from "../../../../donghee/Agent/통제확인_에이전트/agent.mjs";
import { loadControl } from "../../../../donghee/Agent/추천_에이전트/agent.mjs";
import { loadData } from "../../../../donghee/데이터베이스/구간안내_261229_V0.2.mjs";

const at = p => new URL(encodeURI(p), import.meta.url), json = p => JSON.parse(readFileSync(p, "utf8"));
const THEIR = "../../../../donghee/Agent/통제확인_에이전트/", when = p => existsSync(p) ? statSync(p).mtimeMs : 0;
const 특보종류 = ["태풍", "호우"];

export function makeControl({ get, ask, wait, dir = at("../결과/"), day = agent.today } = {}) {
  const mine = n => new URL(encodeURI(n), dir), theirs = n => at(THEIR + "결과/" + n);
  const pick = n => when(mine(n)) > when(theirs(n)) ? mine(n) : theirs(n); // 더 나중에 확인한 결과를 쓴다
  const courses = () => json(at(THEIR + "코스.json")), config = () => json(at(THEIR + "설정.json"));
  const fake = { 통제: [], 특보: null }; // 관리자 화면에서 만든 가상 상황. 서버를 끄면 사라진다
  let run = { 상태: "쉬는 중", 시각: null, 기록: [] };
  // 어느 한쪽이라도 통제 중이라고 하면 뺀다
  async function control() {
    const db = (await loadData()).통제, own = loadControl(day(), existsSync(mine("코스상태.json")) ? readFileSync(mine("코스상태.json"), "utf8") : null), newer = pick("코스상태.json").href === mine("코스상태.json").href;
    return name => {
      if (fake.통제.includes(name)) return { ok: false, state: "통제 중", why: "관리자 화면에서 만든 가상 통제", day: day(), 가상: true };
      const a = db(name), b = own(name);
      return !a.ok ? a : !b.ok ? b : newer ? b : a;
    };
  }
  const blocked = s => config().구.some(g => s.구?.[g.이름]?.오류?.startsWith(day()));
  const loadState = n => existsSync(n) ? json(n) : { 구: {} };
  return {
    fake, control,
    set(b) {
      const names = courses().map(c => c.이름);
      if (b.통제 !== undefined) { if (!Array.isArray(b.통제) || b.통제.some(n => !names.includes(n))) return false; fake.통제 = [...new Set(b.통제)]; }
      if (b.특보 !== undefined) { if (b.특보 !== null && !특보종류.includes(b.특보)) return false; fake.특보 = b.특보; }
      return true;
    },
    alerts: real => async () => fake.특보 ? { 준비: true, 특보: [{ 종류: fake.특보, 가상: true }], 산불: [], 멈춤: true } : real(),
    async status(alerts) {
      const g = await control(), a = await alerts(), s = loadState(pick("상태.json")), list = courses();
      return { 코스: list.map(c => { const x = g(c.이름); return { 이름: c.이름, 산: c.산, 상태: x.state, 이유: x.why, 확인일: x.day, 가상: !!x.가상 }; }), 멈춤: a.멈춤, 특보: a.특보, 특보준비: a.준비, 가상특보: fake.특보, 확인할구: agent.due(list, s, day()), 오늘막힘: blocked(s) || blocked(loadState(theirs("상태.json"))), 실행: run };
    },
    // 구청 고시를 새로 읽는다. 오늘 이미 막혔으면 접속하지 않는다(팀 규칙). 확인할 때가 된 구만 본다.
    async check() {
      if (run.상태 === "확인 중") return run;
      const state = loadState(pick("상태.json")), d = day(), all = config(), log = m => run.기록.push(String(m).trim());
      if (blocked(state) || blocked(loadState(theirs("상태.json")))) return run = { 상태: "멈춤", 시각: new Date().toISOString(), 기록: ["오늘 구청 접속이 막혀 있어서 다시 접속하지 않음 (팀 규칙: 그날은 멈춘다)"] };
      const due = agent.due(courses(), state, d), config2 = { ...all, 구: all.구.filter(g => due.includes(g.이름)) };
      run = { 상태: "확인 중", 시각: new Date().toISOString(), 기록: [`확인할 구: ${due.join(", ") || "없음"}`] };
      (async () => {
        try {
          const r = await agent.daily({ config: config2, courses: courses(), state, day: d, log, ...(get && { get }), ...(ask && { ask }), ...(wait && { wait }) });
          mkdirSync(dir, { recursive: true });
          writeFileSync(mine("상태.json"), JSON.stringify(r.state, null, 1));
          writeFileSync(mine("코스상태.json"), JSON.stringify({ 확인일: d, 코스: r.results.map(({ id, 이름, 산, 상태, 추천, 이유, 통제확인일 }) => ({ id, 이름, 산, 상태, 추천, 이유, 통제확인일 })) }, null, 1));
          run.상태 = "끝";
        } catch (e) { log("오류: " + e.message); run.상태 = "오류"; }
      })();
      return run;
    },
    get run() { return run; },
  };
}
