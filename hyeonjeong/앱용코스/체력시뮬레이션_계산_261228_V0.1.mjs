// AI 체력 시뮬레이션의 계산 부분. 숫자는 모두 여기서만 만든다. 실행: node 체력시뮬레이션_계산_261228_V0.1.mjs
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
export const 인물 = [
  { id: "A", 이름: "첫 산길", 설명: "산길이 처음이고 전부 걷는다", 체중: 60, 걷기_kmh: 4, 달리기_분: null, 평소_km: null },
  { id: "B", 이름: "평소 5km 러너", 설명: "평지를 1km에 7분으로 5km 달린다", 체중: 65, 걷기_kmh: 5, 달리기_분: 7, 평소_km: 5 },
  { id: "C", 이름: "180cm 78kg 남성", 설명: "근력 운동을 하고, 평지를 1km에 8분으로 4km 달린다. 산길은 처음", 체중: 78, 걷기_kmh: 5, 달리기_분: 8, 평소_km: 4 },
];
const MET = { 걷기: 6.0, 천천히: 6.0, 달림: 7.5 };
export function 구간계산(s, p) {
  const km = +s.구간길이_km, up = +s.구간오르막_m, down = up - (s.끝높이_m - s.시작높이_m);
  const 방법 = p.달리기_분 ? s.제안 : "걷기";
  let 분 = 방법 === "걷기" ? km / p.걷기_kmh * 60 + up / 10 : (km + up / 100) * p.달리기_분 * (방법 === "달림" ? 1.15 : 1.3);
  if (방법 === "걷기" && down > up && +s.평균경사_퍼센트 > 21) 분 += down / 300 * 10;
  return { ...s, 방법, 내리막: down, 분, kcal: MET[방법] * p.체중 * 분 / 60 };
}
// 구간별 힘듦. 가설: 등급 경계(60m, 150m)와 피로로 한 단계 올리는 규칙은 임시값이며 실제 기록으로 고친다.
export const 등급 = ["편함", "보통", "힘듦", "매우 힘듦"];
export function 힘듦붙이기(구간, p) {
  let 누적힘 = 0, 누적분 = 0;
  for (const s of 구간) {
    const km = +s.구간길이_km, up = +s.구간오르막_m, 오름 = up / km;
    const 전힘 = 누적힘, 전분 = 누적분;
    누적힘 += km + up / 100; 누적분 += s.분;
    // 구간에 들어설 때 이미 평소 거리(걷는 사람은 60분)를 넘었으면 피로로 한 단계 올린다.
    const 지침 = p.평소_km ? 전힘 > p.평소_km : 전분 > 60;
    s.힘듦 = 등급[Math.min(3, (오름 < 60 ? 0 : 오름 < 150 ? 1 : 2) + (지침 ? 1 : 0))];
    s.내리막주의 = s.내리막 > up && +s.최대경사_퍼센트 > 25;
    s.평소대비 = p.평소_km ? Math.round(누적힘 / p.평소_km * 100) : null;
    s.누적분 = Math.round(누적분);
    s.근거 = [`높이 ${s.시작높이_m}→${s.끝높이_m}m`, up > 0 ? `1km당 오르막 ${Math.round(오름)}m` : "10m 이상 오르막 없음", `최대 경사 ${s.최대경사_퍼센트}%`,
      ...(지침 ? [p.평소_km ? `이 구간 전에 이미 평소 ${p.평소_km}km만큼 힘을 씀` : "이미 60분 넘게 걸음"] : [])].join(", ");
  }
}
export function 추천이유(구간, p) {
  const 달림 = 구간.filter(s => s.방법 === "달림").sort((a, b) => b.구간길이_km - a.구간길이_km)[0], 편한 = 구간.filter(s => !s.내리막주의 && 등급.indexOf(s.힘듦) < 2).sort((a, b) => b.구간길이_km - a.구간길이_km)[0];
  const 좋은 = 달림 ? `${달림.시작_km}~${달림.끝_km}km는 평균 경사 ${달림.평균경사_퍼센트}%로 달릴 만한 구간이에요.` : 편한 ? `${편한.시작_km}~${편한.끝_km}km는 평균 경사 ${편한.평균경사_퍼센트}%로 걷기에 덜 힘든 편이에요.` : "덜 힘든 구간을 찾지 못했어요.";
  const 센 = [...구간].sort((a, b) => 등급.indexOf(b.힘듦) - 등급.indexOf(a.힘듦) || b.구간오르막_m / b.구간길이_km - a.구간오르막_m / a.구간길이_km)[0], 급 = 구간.filter(s => s.내리막주의).sort((a, b) => b.최대경사_퍼센트 - a.최대경사_퍼센트)[0];
  const 넘음 = p.평소_km && 구간.find(s => s.평소대비 > 100);
  return { 좋은, 조심: [`${센.시작_km}~${센.끝_km}km가 가장 힘들 것으로 예상돼요(${센.힘듦}, 1km당 오르막 ${Math.round(센.구간오르막_m / 센.구간길이_km)}m).`,
    급 && `${급.시작_km}~${급.끝_km}km 내리막은 최대 경사 ${급.최대경사_퍼센트}%라 걸어서 내려오세요.`,
    넘음 && `${넘음.시작_km}~${넘음.끝_km}km에서 평소 ${p.평소_km}km 달리기만큼의 힘을 넘겨요.`].filter(Boolean) };
}
export function 코스계산(구간들, 코스, p) {
  const 구간 = 구간들.map(s => 구간계산(s, p)), 합 = k => 구간.reduce((a, s) => a + s[k], 0);
  힘듦붙이기(구간, p);
  const 비율 = p.평소_km ? 코스.힘든정도 / p.평소_km : null;
  return { 구간, 이유: 추천이유(구간, p), 분: 합("분"), kcal: 합("kcal"), 비율, 판정: 비율 === null ? "평소 거리 없음" : 비율 <= 1.3 ? "대부분 달리기" : 비율 <= 2.3 ? "걷기 섞기" : "평소보다 많이 힘듦" };
}
const csv = u => { const [h, ...b] = readFileSync(new URL(u, import.meta.url), "utf8").replace(/^\uFEFF/, "").trim().split(/\r?\n/).map(l => [...l.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map(m => m[1].replace(/^"|"$/g, "").replace(/""/g, '"'))); return b.map(r => Object.fromEntries(h.map((k, i) => [k, r[i]]))); };
export function 전체() {
  const 구 = csv("../5대산 코스정보/구간표_261228_V0.1.csv"), 목 = csv("../5대산 코스정보/코스목록_261228_V0.1.csv");
  return ["황령산 2번", "일광산 2번", "엄광산 3번"].map(n => { const 코스 = 목.find(c => c.코스명 === n); return { 코스, 결과: 인물.map(p => ({ p, ...코스계산(구.filter(s => s.코스명 === n), 코스, p) })) }; });
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) for (const { 코스, 결과 } of 전체()) for (const r of 결과)
  console.log(코스.코스명, r.p.이름, Math.round(r.분) + "분", Math.round(r.kcal) + "kcal", r.비율?.toFixed(2) ?? "-", r.판정, r.구간.map(s => `${s.방법}${Math.round(s.분)}/${s.힘듦}${s.내리막주의 ? "↓" : ""}${s.평소대비 ? "/" + s.평소대비 + "%" : ""}`).join(" "));
