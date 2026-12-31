// 앱과 에이전트가 Supabase를 읽고 쓰는 곳. 열쇠는 이 폴더의 .env에만 둔다. 사용법은 README.md
import { readFileSync, existsSync } from "node:fs";
import * as a from "../Agent/추천_에이전트/agent.mjs";
import * as m from "../Agent/추천_에이전트/맞춤.mjs";
import { loadStories } from "../앱/이야기.mjs";

const file = p => new URL(encodeURI(p), import.meta.url), text = p => readFileSync(file(p), "utf8");
const MOUNTAINS = ["장산", "운봉산", "황령산", "일광산", "구봉산"];
const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date());

// ---------- 접속 ----------
// 값이 빈 줄에서 다음 줄을 값으로 읽지 않게 한 줄씩 본다
export const parseEnv = t => Object.fromEntries(t.split(/\r?\n/).map(l => l.match(/^\s*(SUPABASE_\w+|DATA_GO_KR_KEY|SAFETY_DATA_KEY)\s*=(.*)$/)).filter(Boolean).map(x => [x[1], x[2].trim().replace(/^(["'])(.*)\1$/, "$2")]));
export function settings() {
  if (process.env.BUSSAN_DB === "끔") return {}; // 시험할 때와 인터넷 없이 쓸 때
  const s = { ...(existsSync(file(".env")) ? parseEnv(text(".env")) : {}) };
  for (const k of ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY", "DATA_GO_KR_KEY", "SAFETY_DATA_KEY"]) if (process.env[k]) s[k] = process.env[k]; // 배포한 서버의 비밀 변수
  return { url: s.SUPABASE_URL?.replace(/\/+$/, ""), read: s.SUPABASE_PUBLISHABLE_KEY, write: s.SUPABASE_SECRET_KEY, gov: s.DATA_GO_KR_KEY, safety: s.SAFETY_DATA_KEY };
}
async function call(url, key, path, more = {}, get = fetch) {
  // 예전 방식의 열쇠(eyJ...)만 Authorization에도 넣는다
  const headers = { apikey: key, ...(key.startsWith("eyJ") && { authorization: "Bearer " + key }), ...more.headers };
  const r = await get(`${url}/rest/v1/${path}`, { ...more, headers, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`Supabase ${r.status} ${decodeURIComponent(path.split("?")[0])}`);
  return r;
}

// ---------- 읽기 ----------
const MAYBE = ["코스상태", "산별주의"]; // 비어 있어도 되는 표. 산별주의는 팀원이 검수한 줄만 온다
const FROM = { 산: "", 코스: "", 구간: "", 코스상태: "자동확인일.desc", 규칙준비물: "순서", 산별주의: "순서", 산길알기: "순서", 이야기대사: "" };
// 구청을 실제로 확인한 날은 표에 칸이 없어 이유 앞에 적어 둔다. 자동확인일은 에이전트를 돌린 날이다.
const readStatus = r => { const m = r.이유?.match(/^확인일 (\d{4}-\d\d-\d\d) · ([\s\S]*)$/); return { 상태: r.추천가능 ? "확인됨" : r.통제상태 === "확인 필요" ? "확인 전" : "통제 중", 이유: m?.[2] || r.이유 || r.통제상태, ...(m && { 통제확인일: m[1] }) }; };
// DB의 줄을 팀 CSV·JSON과 같은 모양으로 바꾼다. 숫자 검사와 계산은 예전 코드를 그대로 쓴다.
export function shape(t) {
  for (const n of Object.keys(FROM)) if (!MAYBE.includes(n) && !t[n]?.length) throw new Error(`${n} 표가 비어 있음`);
  const 산이름 = Object.fromEntries(t.산.map(r => [r.산id, r.산이름])), 코스명 = Object.fromEntries(t.코스.map(r => [r.코스id, r.코스명]));
  const day = t.코스상태.map(r => r.자동확인일).sort().at(-1) ?? null, 준비 = t.규칙준비물.filter(r => r.구분 === "준비물"), 글 = t.산길알기;
  return {
    산: Object.fromEntries(t.산.filter(r => MOUNTAINS.includes(r.산이름)).map(r => [r.산이름, { lat: +r.위도, lon: +r.경도 }])),
    코스: a.loadCourses(t.코스.map(r => ({ ...r, 산: 산이름[r.산id], 출발역: r.시작역, 출발역_걷는거리_m: r.시작역_걷는거리_m, 도착역: r.종점역, 도착역_걷는거리_m: r.종점역_걷는거리_m,
      급수: r.급수 + (r.경사한도넘음 ? "(경사 한도 넘음)" : ""), 좌표끊김: r.좌표끊김 ?? "", 조심할구간: r.조심할구간 ?? "" }))),
    구간: m.loadSegments([...t.구간].sort((x, y) => x.구간번호 - y.구간번호).map(r => ({ ...r, 코스명: 코스명[r.코스id], 구간오르막_m: r.구간오르막_m ?? "" }))),
    통제자료: { 확인일: day, 코스: t.코스.map(c => t.코스상태.filter(r => r.코스id === c.코스id).sort((x, y) => y.자동확인일.localeCompare(x.자동확인일))[0]).filter(Boolean).map(r => ({ 이름: 코스명[r.코스id], 추천: r.추천가능, ...readStatus(r) })) },
    규칙: { 규칙: t.규칙준비물.filter(r => r.구분 !== "준비물").map(r => [r.제목, r.내용]), 준비물: 준비.map(r => r.제목), 준비물출처: (준비[0]?.출처 ?? "").replace(/^팀 제안: /, "") },
    주의: (t.산별주의 ?? []).filter(r => r.검수자).map(r => ({ 산: 산이름[r.산id], 코스: 코스명[r.코스id] ?? null, 내용: r.내용, 확인일: r.확인일 })),
    콘텐츠: { 정리일: 글[0].정리일, 상태: 글[0].상태, 글: 글.map(r => ({ id: r.글id, 제목: r.제목, 한줄: r.한줄, 문단: r.문단, ...(r.표 && { 표: r.표 }), 출처: r.출처목록 })) },
    이야기: Object.fromEntries(t.이야기대사.map(r => [산이름[r.산id], r.내용])),
  };
}
export const fromFiles = () => ({
  산: Object.fromEntries(a.parseCsv(text("../reseach/csv/2026-12-23-부산산목록.csv")).filter(r => MOUNTAINS.includes(r.산)).map(r => [r.산, { lat: +r.위도, lon: +r.경도 }])),
  코스: a.loadCourses(), 구간: m.loadSegments(), 규칙: JSON.parse(text("../앱/규칙준비물.json")), 콘텐츠: JSON.parse(text("../앱/콘텐츠.json")), 주의: [], // 검수 표시는 DB에만 있다
  이야기: loadStories(),
});
// 쉬어 갈 곳은 현정의 CSV가 원본이다. DB 표는 아직 없다.
export const loadRests = (csv = text("../../hyeonjeong/5대산 코스정보/쉬어갈곳_261228_V0.1.csv")) => a.parseCsv(csv).map(r => ({
  코스: r.코스명, 종류: r.종류, 이름: r.이름 === "이름 없음" || r.이름 === r.종류 ? null : r.이름, km: +r.위치_km, 떨어짐_m: +r.길에서거리_m, 확인할것: r.확인상태.replace(/^\[확인 필요: |\]$/g, ""), 확인일: r.확인일 }));
// 이 컴퓨터의 결과가 DB만큼 새것이면 둘 중 더 조심스러운 쪽을 쓴다. 에이전트가 DB에 쓰지 못한 날을 위해서다.
export function strict(db, local, day = today()) {
  const rank = g => !g.ok ? 2 : g.state === "확인됨" ? 0 : 1;
  const d = a.loadControl(day, JSON.stringify(db)), l = local?.확인일 >= (db.확인일 ?? "") ? a.loadControl(day, JSON.stringify(local)) : null;
  return name => { const x = d(name), y = l?.(name); return y && rank(y) > rank(x) ? y : x; };
}
const LOCAL = "../Agent/통제확인_에이전트/결과/코스상태.json";
let kept = null;
export async function loadData({ get = fetch, set = settings(), fresh = false } = {}) {
  if (!set.url || !set.read) return { 읽은곳: "파일", ...fromFiles(), 통제: a.loadControl() };
  if (!fresh && kept && Date.now() - kept.at < 60e3) return kept.data;
  let data;
  try {
    const rows = await Promise.all(Object.entries(FROM).map(async ([t, order]) => [t, await (await call(set.url, set.read, `${encodeURIComponent(t)}?select=*${order && "&order=" + encodeURIComponent(order)}`, {}, get)).json()]));
    const { 통제자료, ...rest } = shape(Object.fromEntries(rows));
    data = { 읽은곳: "DB", ...rest, 통제: strict(통제자료, existsSync(file(LOCAL)) ? JSON.parse(text(LOCAL)) : null) };
  } catch (e) { // 글과 코스는 파일로 이어 간다. 파일에 통제 중이면 빼고, 나머지는 모두 확인 전으로 본다
    console.error("DB를 읽지 못해 파일을 씁니다. 통제는 확인 전으로 봅니다:", e.message);
    data = { 읽은곳: "파일(DB 실패)", ...fromFiles(), 통제: name => { const g = a.loadControl()(name); return g.ok ? { ...g, state: "확인 전", why: "통제 자료를 불러오지 못함" } : g; } };
  }
  kept = { at: Date.now(), data };
  return data;
}

// ---------- 쓰기 (통제 확인 에이전트만) ----------
// DB의 추천가능은 "확인됨"이라는 뜻이다(표의 규칙). 확인 전인 코스도 앱은 추천하므로, 추천할 수 있는 코스는 통제상태가 '통제 중'이 아닌 줄로 센다.
const sure = c => c.상태 ? c.상태 === "확인됨" : c.추천 === true;
export const statusRows = s => s.코스.map(c => ({
  코스id: c.id, 자동확인일: s.확인일, 통제상태: sure(c) ? "확인일 기준 통제 안내 없음" : c.상태 === "통제 중" || /통제 중/.test(c.이유) ? "통제 중" : "확인 필요", 추천가능: sure(c),
  이유: ((c.통제확인일 ? `확인일 ${c.통제확인일} · ` : "") + String(c.이유 ?? "").trim()) || null,
}));
export async function saveStatus(s, { get = fetch, set = settings() } = {}) {
  if (!set.url || !set.write) return false;
  await call(set.url, set.write, encodeURIComponent("코스상태") + "?on_conflict=" + encodeURIComponent("코스id,자동확인일"), {
    method: "POST", headers: { "content-type": "application/json", prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(statusRows(s)),
  }, get);
  return true;
}
