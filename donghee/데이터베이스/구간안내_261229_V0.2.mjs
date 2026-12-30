// 현정의 구간 안내표(49구간)를 추천과 동행 코치가 읽는 모양으로 바꾼다. 기존 파일은 고치지 않는다. 설명은 ../기획/구간안내연결_261229_V0.2.md
// 앱에서 쓰기: db.mjs 대신 이 파일의 loadData를 부른다. SQL 만들기: node 구간안내_261229_V0.2.mjs (DB에 접속하지 않는다)
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseCsv } from "../Agent/추천_에이전트/agent.mjs";
import { loadSegments } from "../Agent/추천_에이전트/맞춤.mjs";
import * as db from "./db.mjs";

export const VERSION = "V0.2", ACTS = ["걷기", "천천히", "가볍게 달리기"];
const SOURCE = "hyeonjeong/앱용코스/5개산 구간안내 앱전용.csv";
const read = p => readFileSync(new URL(encodeURI("../../" + p), import.meta.url), "utf8");
const num = (v, what) => { if (v === "" || v === null || v === undefined || !Number.isFinite(+v)) throw new Error(`구간 안내: ${what} 숫자가 아님: ${v}`); return +v; };

// ---------- 표 읽기 (숫자와 문구는 표 그대로) ----------
export const guideRows = () => parseCsv(read(SOURCE));
// CSV 줄과 DB 줄을 모두 받는다. old는 이전 구간표로, 안내가 없는 끝부분을 채울 때만 쓴다.
export function loadGuides(rows = guideRows(), old = loadSegments()) {
  const by = {};
  if (rows.some(r => !r["다른고도자료_ASTER와비교"])) throw new Error("구간 안내: 높이 자료 비교 칸이 비어 있음");
  for (const r of [...rows].sort((x, y) => x.안내번호 - y.안내번호)) {
    const w = `${r.코스명} ${r.안내번호}번`, l = by[r.코스명] ??= [], start = num(r.시작_km, w), end = num(r.끝_km, w), h0 = num(r.시작높이_m, w), h1 = num(r.끝높이_m, w);
    if (+r.안내번호 !== l.length + 1 || start !== (l.at(-1)?.end ?? 0) || !(end > start)) throw new Error("구간 안내가 이어지지 않음: " + w);
    if (!ACTS.includes(r.추천행동) || !r.안내문구) throw new Error("추천 행동이나 문구를 읽지 못함: " + w);
    l.push({ no: +r.안내번호, end, km: +(end - start).toFixed(2), h0, h1, rise: h1 - h0, up: num(r.오르막_m, w), slope: num(r.평균경사_퍼센트, w), max: num(r["가장급한100m경사_퍼센트"], w),
      guide: { 시작_km: start, 끝_km: end, 시작높이_m: h0, 끝높이_m: h1, 평균경사_퍼센트: num(r.평균경사_퍼센트, w), 추천행동: r.추천행동, 안내문구: r.안내문구, 근거: r.추천근거, 노면확인전: r.노면확인 === "노면 확인 전", 답사먼저: !/^같음/.test(r["다른고도자료_ASTER와비교"]), 확인일: r.확인일 } });
  }
  for (const [id, l] of Object.entries(by)) { // 운봉산 6.52km 뒤처럼 안내가 없는 끝부분. 오르막을 모르니 비워 둔다
    const last = l.at(-1), tail = old[id]?.at(-1);
    if (!tail) throw new Error("이전 구간표에 없는 코스: " + id);
    if (tail.end - last.end > 0.05) l.push({ no: last.no + 1, end: tail.end, km: +(tail.end - last.end).toFixed(2), h0: last.h1, h1: tail.h1, rise: tail.h1 - last.h1, up: null, slope: 0, max: 0, guide: null });
  }
  for (const id of Object.keys(old)) if (!by[id]) throw new Error("구간 안내가 없는 코스: " + id);
  return by;
}

// ---------- 앱과 추천이 쓰는 자료 ----------
const kept = new WeakMap();
async function fromDb(get, set) {
  const headers = { apikey: set.read, ...(set.read.startsWith("eyJ") && { authorization: "Bearer " + set.read }) };
  const r = await get(`${set.url}/rest/v1/${encodeURIComponent("구간안내")}?select=*,${encodeURIComponent("코스(코스명)")}`, { headers, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error("Supabase " + r.status);
  return (await r.json()).map(x => ({ ...x, 코스명: x.코스?.코스명, 다른고도자료_ASTER와비교: x.다른고도자료_ASTER와비교 ?? x.다른고도자료_aster와비교 })); // Postgres는 따옴표 없는 칸 이름의 영어를 소문자로 바꾼다
}
// 통제 판단은 db.mjs 그대로다. 구간만 바꾼다. DB에 구간안내 표가 없거나 틀리면 현정의 CSV를 쓴다.
export async function loadData(o = {}) {
  const base = await db.loadData(o), { get = fetch, set = db.settings() } = o;
  if (!kept.has(base)) kept.set(base, (async () => {
    if (base.읽은곳 === "DB") try { return { 구간: loadGuides(await fromDb(get, set), base.구간), 구간읽은곳: "DB" }; } catch (e) { console.error("구간안내 표를 읽지 못해 CSV를 씁니다:", e.message); }
    return { 구간: loadGuides(guideRows(), base.구간), 구간읽은곳: "CSV" };
  })());
  return { ...base, ...await kept.get(base) };
}

// ---------- 예전 기록 옮기기 ----------
// 휴대폰에 남은 기록은 예전 구간 번호다. 그대로 읽으면 다른 곳이 되므로 거리로 가장 가까운 구간을 찾는다.
// 힘든 구간과 구간별 시간은 새 구간에 맞춰 나눌 수 없어 버리고, 걸린 시간은 합계만 남긴다.
export function moveRecord(rec, segs, old = loadSegments()) {
  if (rec.구간표 === VERSION) return rec;
  const was = old[rec.코스], now = segs[rec.코스];
  if (!was || !now) throw new Error("기록의 코스가 구간표에 없음: " + rec.코스);
  const legs = rec.구간별?.length ? rec.구간별 : null, last = legs ? Math.max(...legs.map(l => l.구간)) : rec.마지막구간 ?? was.length, back = legs ? legs.some(l => l.방향 === "오기") : rec.왕복 === true;
  const end = was.find(s => s.no === last)?.end;
  if (end === undefined) throw new Error("기록의 마지막 구간을 읽지 못함: " + last);
  const pool = back ? now.filter(s => s.up !== null) : now, near = last === was.length && !back ? now.at(-1) : pool.reduce((a, b) => Math.abs(b.end - end) < Math.abs(a.end - end) ? b : a);
  return { 코스: rec.코스, 느낌: rec.느낌, 조건: rec.조건, 마지막구간: near.no, 왕복: back, 분: legs ? +legs.reduce((t, l) => t + l.분, 0).toFixed(1) : rec.분 ?? null, 힘든구간: null, 구간표: VERSION };
}

// ---------- SQL 만들기 ----------
const TEXT = ["높낮이변화점", "높낮이유형", "공공난이도_노면", "추천행동", "안내문구", "추천근거", "다른고도자료_ASTER와비교", "노면확인", "추천상태", "값상태"];
const NUM = ["안내번호", "시작_km", "끝_km", "구간길이_m", "시작높이_m", "끝높이_m", "오르막_m", "내리막_m", "평균경사_퍼센트", "가장급한100m경사_퍼센트"];
export function makeSql(rows = guideRows()) {
  loadGuides(rows); // 틀린 표로는 SQL을 만들지 않는다
  const ids = Object.fromEntries(JSON.parse(read("donghee/Agent/통제확인_에이전트/코스.json")).map(c => [c.이름, c.id]));
  const q = v => `'${String(v).replace(/'/g, "''")}'`, cols = ["코스id", ...NUM, ...TEXT, "출처", "확인일"];
  const values = rows.map(r => { if (!ids[r.코스명]) throw new Error("코스ID 없음: " + r.코스명); return `(${[q(ids[r.코스명]), ...NUM.map(k => num(r[k], k)), ...TEXT.map(k => q(r[k])), q(SOURCE + " | " + r.출처), q(r.확인일)].join(", ")})`; });
  return `-- 구간안내_261229_V0.2.mjs가 만든 파일. 직접 고치지 않는다. 2026-12-30에 Supabase에서 실행했다.
-- 구간안내 표를 새로 만들고 현정의 구간 안내 ${rows.length}줄을 넣는다. 기존 구간 표는 건드리지 않는다. 표가 이미 있으면 멈추고 아무것도 바꾸지 않는다.
begin;

create table 구간안내 (
  코스id text not null references 코스,
  안내번호 int not null check (안내번호 > 0),
  시작_km numeric not null check (시작_km >= 0),
  끝_km numeric not null,
  구간길이_m numeric not null check (구간길이_m > 0),
  시작높이_m numeric not null,
  끝높이_m numeric not null,
  오르막_m numeric not null check (오르막_m >= 0),
  내리막_m numeric not null check (내리막_m >= 0),
  평균경사_퍼센트 numeric not null,
  가장급한100m경사_퍼센트 numeric not null,
  높낮이변화점 text,
  높낮이유형 text,
  공공난이도_노면 text,
  추천행동 text not null check (추천행동 in (${ACTS.map(q).join(", ")})),
  안내문구 text not null check (안내문구 <> ''),
  추천근거 text not null,
  다른고도자료_ASTER와비교 text not null,
  노면확인 text not null,
  추천상태 text,
  값상태 text not null default '추정' check (값상태 in ('추정', '검수 완료')),
  출처 text not null,
  확인일 date not null,
  검수자 text,
  primary key (코스id, 안내번호),
  check (끝_km > 시작_km)
);
comment on table 구간안내 is '현정의 구간 안내. 자료에 적힌 방향으로 갈 때만 맞다. 추천행동은 팀 제안, 높이와 경사는 추정값';

alter table 구간안내 enable row level security;
revoke all on 구간안내 from anon, authenticated;
grant select on 구간안내 to anon, authenticated;
grant select, insert, update on 구간안내 to service_role;
create policy 앱읽기 on 구간안내 for select to anon, authenticated using (true);

insert into 구간안내 (${cols.join(", ")}) values
${values.join(",\n")};

commit;

-- 검사: 줄 수는 ${rows.length}, 이어지지 않음은 0이어야 한다.
select (select count(*) from 구간안내) as 줄수,
  (select count(*) from 구간안내 a left join 구간안내 b on b.코스id = a.코스id and b.안내번호 = a.안내번호 - 1 where a.시작_km <> coalesce(b.끝_km, 0)) as 이어지지않음;
`;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  writeFileSync(new URL(encodeURI("06_구간안내_261229_V0.2.sql"), import.meta.url), makeSql());
  console.log(`06_구간안내_261229_V0.2.sql: ${guideRows().length}줄`);
}
