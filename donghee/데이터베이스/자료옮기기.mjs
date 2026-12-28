// 팀 CSV·JSON을 읽어 02_자료넣기.sql과 05_자료더하기.sql을 만든다. 비밀번호나 키를 쓰지 않는다. 사용법은 README.md
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseCsv } from "../Agent/추천_에이전트/agent.mjs";
import { loadStories, FILES } from "../앱/이야기.mjs";
import { statusRows } from "./db.mjs";

const read = p => readFileSync(new URL(encodeURI("../../" + p), import.meta.url), "utf8");
const csv = p => parseCsv(read(p));
const F = {
  산: "donghee/reseach/csv/2026-12-23-부산산목록.csv", 코스: "hyeonjeong/5대산 코스정보/코스목록_261228_V0.1.csv",
  구간: "hyeonjeong/5대산 코스정보/구간표_261228_V0.1.csv", 고시: "donghee/reseach/csv/2026-12-28-부산전체통제표.csv",
  이야기: "donghee/reseach/csv/2026-12-23-설화키워드맵.csv", 규칙: "donghee/앱/규칙준비물.json",
  연결: "donghee/Agent/통제확인_에이전트/코스.json", 상태: "donghee/Agent/통제확인_에이전트/결과/코스상태.json",
};
const 규제 = "archive/규칙/산별통제규제_261224_V0.1.md", 조심 = "archive/기획안/급수별코스-마스코트_261224_V0.1.md", 예전코스 = "hyeonjeong/2026-12-23-장산코스.csv";
const die = m => { throw new Error(m); };
const val = v => { const s = String(v ?? "").trim(); return s === "" || s === "-" || s === "미정" || s.startsWith("[확인 필요") ? null : s; };
const num = v => { const s = val(v); if (s === null) return null; return Number.isFinite(+s) ? +s : die("숫자가 아님: " + s); };

// ---------- 산 ----------
const ID = { 장산: "JS", 황령산: "HR", 운봉산: "UB", 일광산: "IG", 구봉산: "GB", 승학산: "SH", 백양산: "BY", 봉래산: "BR", 엄광산: "EG", 구덕산: "GD", 시약산: "SY", "천마산(서구)": "CM", "아미산(서구)": "AM",
  장군산: "JG", 수정산: "SJ", 금련산: "GR", 배산: "BS", 윤산: "YS", 개좌산: "GJ", 철마산: "CL", 달음산: "DE", "아홉산(기장)": "AH", "연대봉(가덕도)": "YD", "금정산(고당봉)": "KJ" };
const 캐릭터 = {
  장산: ["노란 꾀꼬리", "장산-노랑꾀꼬리", "매일 오던 천녀가 왜 그날만 늦었을까?"], 운봉산: ["수줍은 구름", "운봉산-수줍은구름", "구름은 왜 선녀가 올 때마다 봉우리를 가렸을까?"],
  황령산: ["꼬마 불씨", "황령산-꼬마불씨", "꺼진 불을 누가 다시 켰을까?"], 일광산: ["꼬마 번개", "일광산-꼬마번개", "벼락은 왜 일광산 쪽으로 떨어졌을까?"],
  구봉산: ["엎드린 거북", "구봉산-엎드린거북", "봉수대는 왜 다른 산에서 이사를 왔을까?"],
};
// 규제 문서의 국립공원 칸을 그대로 읽는다. "경계 [확인 필요]"는 확인 필요로 둔다.
const 공원 = Object.fromEntries([...read(규제).matchAll(/^\|\**([^|*]+)\**\|\**(아님|일부 포함|포함|경계)/gm)].map(m => [m[1], m[2] === "경계" ? "확인 필요" : m[2]]));
const 산목록 = csv(F.산), 산 = 산목록.map(r => {
  const c = 캐릭터[r.산], base = r.산.startsWith("금정산") ? "금정산" : r.산, 문헌 = num(r["높이_m(문헌)"]);
  return { 산id: ID[r.산] ?? die("산ID 없음: " + r.산), 산이름: r.산, 구군: r["구·군(정상 300m 안)"].split("·"), 위도: num(r.위도), 경도: num(r.경도), 국립공원: 공원[base] ?? die("국립공원 칸 없음: " + base),
    추천상태: ["금정산", "백양산"].includes(base) ? "보류" : "확인 전", 소개: null, 캐릭터이름: c?.[0], 캐릭터그림: c && `leesu/산신/${c[1]}_261228_V0.1.png`, 예고한줄: c?.[2], 높이_m: 문헌 ?? num(r["높이_m(OSM)"]),
    출처: [F.산, val(r["높이 출처"]), 문헌 === null && "높이: OpenStreetMap", "국립공원: " + 규제].filter(Boolean).join(" | "), 확인일: r.확인일, 확인상태: "확인 필요", 검수자: null };
});

// ---------- 코스 · 구간 ----------
const 에이전트 = JSON.parse(read(F.연결)), idOf = name => 에이전트.find(c => c.이름 === name)?.id ?? die("코스ID 없음: " + name);
// 현정 CSV에 없는 칸. 근거는 출처에 적는다. 너덜겅은 현정 좌표가 초록공원에서 시작한다.
const 더함 = {
  "너덜겅 탐방로": { 시작점: "초록공원", 종점: "장산폭포", 형태: "편도", 원본난이도: "하" },
  "운봉산 둘레길": { 시작점: "해운대수목원", 종점: "윗반송역", 형태: "편도", 원본난이도: "하" },
};
const 코스 = csv(F.코스).map(r => ({
  코스id: idOf(r.코스명), 코스명: r.코스명, 산id: ID[r.산], 구군: 에이전트.find(c => c.이름 === r.코스명).구, 시작점: null, 종점: null, 형태: null, 원본난이도: null, ...더함[r.코스명],
  거리_km: num(r.거리_km), 누적오르막_m: num(r.누적오르막_m), 오르막계산기준: "10m 미만 오르내림을 뺌", 경사한도넘음: /경사 한도 넘음/.test(r.급수), 조심할구간: val(r.조심할구간), 좌표끊김: val(r.좌표끊김),
  시작역: val(r.출발역), 시작역_걷는거리_m: num(r.출발역_걷는거리_m), 종점역: val(r.도착역), 종점역_걷는거리_m: num(r.도착역_걷는거리_m), 노면: null, 탈출로: null, 값상태: r.값상태, 변경메모: null,
  출처: [F.코스, r.출처, 더함[r.코스명] && "시작점·종점·원본난이도: " + 예전코스].filter(Boolean).join(" | "), 확인일: r.확인일, 확인상태: "확인 필요", 검수자: null,
}));
const 구간 = csv(F.구간).map(r => ({
  코스id: idOf(r.코스명), 구간번호: num(r.구간번호), 시작_km: num(r.시작_km), 끝_km: num(r.끝_km), 구간길이_km: num(r.구간길이_km), 시작높이_m: num(r.시작높이_m), 끝높이_m: num(r.끝높이_m), 구간오르막_m: num(r.구간오르막_m),
  평균경사_퍼센트: num(r.평균경사_퍼센트), 최대경사_퍼센트: num(r.최대경사_퍼센트), 공공난이도: r.공공난이도 === "자료 없음" ? null : val(r.공공난이도), 노면: r.노면상태 === "노면 확인 전" ? null : val(r.노면상태),
  제안: val(r.제안), 제안근거: val(r.제안근거), 값상태: r.값상태, 출처: F.구간 + " | " + r.출처, 확인일: r.확인일, 확인상태: "확인 필요", 검수자: null,
}));

// ---------- 통제 ----------
const 문의 = {}, 링크 = {
  해운대구: "https://www.haeundae.go.kr/index.do?menuCd=DOM_000000104001002000", 연제구: "https://www.yeonje.go.kr/portal/saeol/gosi/list.do?mId=0206030000", 기장군: "https://www.gijang.go.kr/index.gijang",
  동구: "https://www.bsdonggu.go.kr/index.donggu?menuCd=DOM_000000103001002000", 서구: "https://www.bsseogu.go.kr/index.bsseogu?menuCd=DOM_000000103001013000",
};
for (const r of 산목록) for (const m of r["통제 문의처"].matchAll(/([가-힣]+[구군]) (051-[\d-]+)/g)) 문의[m[1]] = m[0];
const 통제고시 = csv(F.고시).map((r, i) => {
  const g = r.근거.match(/고시 (제[\d-]+호)\((\d{4}-\d\d-\d\d)\)/) ?? die("고시번호를 읽지 못함: " + r.근거), [a, b] = r.통제기간.split("~");
  return { 고시구간id: "N" + String(i + 1).padStart(3, "0"), 구군: r.구군, 고시번호: g[1], 고시일: g[2], 노선번호: val(r.노선번호), 산이름: val(r.산), 구간: r.구간, 거리_km: num(r.거리km), 고시표시: r.고시표시, 이유: null, 시작일: a, 종료일: b, 이용시간: null,
    문의처: 문의[r.구군] ?? die("문의처 없음: " + r.구군), 근거문장: null, 근거링크: 링크[r.구군], 메모: val(r.메모), 출처: F.고시, 확인일: r.확인일, 확인상태: /가설/.test(r.메모) ? "확인 필요" : "원문 확인", 검수자: null };
});
const 코스고시연결 = 에이전트.flatMap(c => c.구.flatMap(구 => (c.지나는구간[구]?.length ? c.지나는구간[구] : [null]).map(s => ({
  코스id: c.id, 구군: 구, 고시구간id: s && (통제고시.find(n => n.구군 === 구 && n.구간 === s)?.고시구간id ?? die("고시 구간 없음: " + s)), 못이은곳: c.못이은곳 ?? (s ? null : "코스와 고시 구간을 아직 잇지 못함"),
  연결확인일: c.연결확인?.날짜, 연결확인자1: c.연결확인?.사람[0], 연결확인자2: c.연결확인?.사람[1], 구청확인일: c.사람확인?.날짜, 구청확인고시: c.사람확인?.고시?.[구], 구청답변: c.사람확인?.메모,
})))).map((r, i) => ({ 연결id: "L" + String(i + 1).padStart(3, "0"), ...r }));
const 코스상태 = statusRows(JSON.parse(read(F.상태)));

// ---------- 이야기 · 규칙 · 주의 · 배지 ----------
const 다른이름 = { 금정산: "금정산(고당봉)", "봉래산(영도)": "봉래산" };
const 이야기 = csv(F.이야기).map(r => ({
  이야기id: "S" + r.번호.padStart(3, "0"), 산id: ID[다른이름[r.산] ?? r.산] ?? null, 산이름: r.산, 이야기: r.이야기, 종류: r.종류, 절: val(r.절), 요약: r.요약, 장소: val(r.장소), 키워드: r.키워드.split("|").map(s => s.trim()).filter(Boolean),
  등장: val(r.등장), 주의할점: val(r["주의할 점"]), 지나는코스id: null, 출처: r.출처, 확인일: r.확인일, 확인상태: r["확인 상태"], 검수자: val(r.검수자),
}));
const j = JSON.parse(read(F.규칙)), 조건 = { "붐비는 때 피하기": ["주말"], "산 지키기": ["절·제당 근처", "통제 기간"] }, 팀 = /팀원이 확인함/.test(j.상태) ? "팀원" : null;
const 규칙준비물 = [
  ...j.규칙.map(([제목, 내용], i) => ({ 규칙id: "R" + String(i + 1).padStart(2, "0"), 구분: "에티켓", 제목, 내용, 적용조건: 조건[제목] ?? ["항상"], 순서: i + 1, 출처: "팀 제안: " + j.규칙출처 })),
  ...j.준비물.map((제목, i) => ({ 규칙id: "P" + String(i + 1).padStart(2, "0"), 구분: "준비물", 제목, 내용: null, 적용조건: ["항상"], 순서: i + 1, 출처: "팀 제안: " + j.준비물출처 })),
].map(r => ({ ...r, 확인일: "2026-12-28", 확인상태: "팀 제안", 검수자: 팀 }));
// 초안이다. 검수자가 비어 있어 팀원이 확인하기 전에는 앱에 보이지 않는다.
const 산별주의 = [
  ["JS", null, "정상은 군 시설이 있어 열리는 시간이 따로 있다. 지금 시간은 아직 확인하지 못했다.", 조심],
  ["JS", "JS1", "돌밭이 있는 길이다. 돌밭이 어디인지는 아직 확인하지 못했다.", 조심],
  ["UB", "UB1", "5.73~6.03km에 급한 내리막이 있다.", F.코스],
  ["HR", "HR2", "1.61~2.22km에 급한 오르막이 있고, 0~0.30km에도 아주 가파른 곳이 있다.", F.코스],
  ["IG", "IG2", "정상을 지나 3.04~3.44km에 급한 내리막이 있다.", F.코스],
  ["GB", "GB3", "3.51~4.02km와 5.12~5.62km에 급한 내리막이 있다.", F.코스],
].map(([산id, 코스id, 내용, 출처], i, all) => ({ 주의id: "W" + String(i + 1).padStart(2, "0"), 산id, 코스id, 내용, 순서: all.slice(0, i + 1).filter(x => x[0] === 산id).length, 출처, 확인일: "2026-12-28", 확인상태: "확인 필요", 검수자: null }));
const 배지 = ["장산", "운봉산", "황령산", "일광산", "구봉산"].map(n => ({ 배지id: "B-" + ID[n], 종류: "산", 산id: ID[n], 이름: n + " 배지", 그림: "leesu/배지/완주배지_261228_V0.1.png", 받는조건: "다녀온 뒤 완주 버튼을 누름", 출처: "archive/기획안/부싼-기획안_261224_V0.1.md 05칸 [제안]", 확인일: "2026-12-28", 확인상태: "팀 제안", 검수자: null }));

// ---------- 더한 표 4개 ----------
const 알기 = JSON.parse(read("donghee/앱/콘텐츠.json")), 산길알기 = 알기.글.map((g, i) => ({ 글id: g.id, 순서: i + 1, 제목: g.제목, 한줄: g.한줄, 문단: g.문단, 표: g.표 ?? null, 출처목록: { json: g.출처 }, 정리일: 알기.정리일, 상태: 알기.상태 }));
const 날짜 = p => { const d = p.match(/_(\d\d)(\d\d)(\d\d)_/) ?? die("파일 이름에 날짜가 없음: " + p); return `20${d[1]}-${d[2]}-${d[3]}`; };
const 이야기대사 = Object.entries(loadStories()).map(([n, s]) => ({ 산id: ID[n], 내용: { json: s }, 원본파일: FILES[n], 정리일: 날짜(FILES[n]) }));
const 선파일 = "hyeonjeong/앱용코스/코스선_261228_V0.1.geojson", 수정안 = JSON.parse(read("donghee/앱/코스선.json"));
const 코스선 = [
  ...JSON.parse(read(선파일)).features.map(({ properties: p, geometry: g }) => ({ 선id: idOf(p.코스명), 코스id: idOf(p.코스명), 이름: p.코스명, 선: { json: g.coordinates.map(([lon, lat]) => [lat, lon]) }, 구간: null, 상태: `${p.값상태}. 통제 ${p.통제}`, 주의: p.주의, 출처: 선파일 + " | " + p.출처, 확인일: 날짜(선파일) })),
  { 선id: "HR-제안1", 코스id: null, 이름: 수정안.이름, 선: { json: 수정안.선 }, 구간: { json: 수정안.구간 }, 상태: 수정안.상태, 주의: "통제 확인 전", 출처: 수정안.출처, 확인일: 수정안.확인일 },
];
const 글자 = s => s.replace(/\[([^\]]+)\]\(https?:[^)]+\)/g, "$1").replace(/\*\*|`/g, "").trim() || null;
const 데이터목록 = read("donghee/기획/데이터목록_261228_V0.1.md").split(/^## /m).filter(s => /^[2-6]\. /.test(s)).flatMap(s => s.split("\n").filter(l => /^\|/.test(l)).slice(2).map(l => {
  const c = l.trim().split("|").slice(1, -1); if (c.length !== 6) die("데이터 목록의 칸 수가 다름: " + l);
  const [자료, 진행도, 쓰는곳, 받는방법, 남은일, 근거] = c.map(글자);
  return { 분야: s.split("\n")[0].replace(/^\d\. /, "").trim(), 자료, 진행도, 쓰는곳, 받는방법, 남은일, 근거, 링크: [...l.matchAll(/\]\((https?:[^)]+)\)/g)].map(x => x[1]) };
})).map((r, i) => ({ 번호: i + 1, ...r }));
export const more = { 산길알기, 이야기대사, 코스선, 데이터목록 };

export const tables = { 산, 코스, 구간, 통제고시, 코스고시연결, 코스상태, 이야기, 규칙준비물, 산별주의, 배지 };

// ---------- SQL 쓰기 ----------
const q = v => v === null || v === undefined ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : v.json ? q(JSON.stringify(v.json)) + "::jsonb" : Array.isArray(v) ? `array[${v.map(q).join(",")}]::text[]` : `'${String(v).replace(/'/g, "''")}'`;
const insert = (name, rows, end = "nothing") => { const k = Object.keys(rows[0]); return `insert into ${name} (${k.join(", ")}) values\n${rows.map(r => `(${k.map(c => q(r[c])).join(", ")})`).join(",\n")}\non conflict ${end === "nothing" ? "" : `(${k[0]}) `}do ${end === "nothing" ? end : "update set " + k.slice(1).map(c => `${c} = excluded.${c}`).join(", ")};`; };
const sql = ["-- 자료옮기기.mjs가 만든 파일. 직접 고치지 않는다.", "-- 이미 있는 줄은 건드리지 않으므로 여러 번 실행해도 팀원이 고친 값이 남는다.", "begin;", ...Object.entries(tables).map(([n, r]) => insert(n, r)), "commit;", ""].join("\n\n");
const sql2 = ["-- 자료옮기기.mjs가 만든 파일. 직접 고치지 않는다. 04_표더하기.sql 다음에 실행한다.", "-- 산길알기 · 이야기대사 · 코스선은 팀 파일이 원본이라 새 값으로 바꾼다. 데이터목록은 DB에서 고치므로 이미 있는 줄을 건드리지 않는다.", "begin;",
  ...Object.entries(more).map(([n, r]) => insert(n, r, n === "데이터목록" ? "nothing" : "update")), "commit;", ""].join("\n\n");
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  writeFileSync(new URL(encodeURI("02_자료넣기.sql"), import.meta.url), sql);
  writeFileSync(new URL(encodeURI("05_자료더하기.sql"), import.meta.url), sql2);
  console.log(Object.entries({ ...tables, ...more }).map(([n, r]) => `${n} ${r.length}줄`).join(" · "));
}
