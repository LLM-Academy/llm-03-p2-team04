// 기본 코스 5개에 갈림길로 도는 코스와 반대쪽에서 출발하는 코스를 더한다. 설명은 README.md의 "갈림길 코스"
// 숫자는 미리 만든 표(갈림길코스.json)와 구간표에서만 가져온다. AI는 만들지 않고 고르기만 한다.
import { readFileSync } from "node:fs";
import { parentOf } from "./agent.mjs";

const FILE = JSON.parse(readFileSync(new URL(encodeURI("갈림길코스.json"), import.meta.url), "utf8"));
export const NOTE = FILE.상태;
const BACK = " 반대쪽";
// 황령산은 뒤집지 않는다. 그쪽 끝(2.72~3.93km)은 일부가 차도로 계산되고 길 검증이 보류라 현정이 초급 후보에서 뺐다(5개산-초급코스후보_261228_V0.1.md 4장).
const SKIP = ["황령산 2번"];
// 반대쪽에서 출발: 구간표를 뒤집는다. 오르막은 되돌아올 때의 오르막(오르막 - 높이 차이)이다. 오르막을 모르는 구간이 있으면 만들지 않는다.
export function reverse(course, segs) {
  if (SKIP.includes(course.id) || segs.some(s => s.up === null)) return null;
  let end = 0;
  const flip = segs.toReversed().map((s, i) => ({ no: i + 1, end: end = +(end + s.km).toFixed(2), km: s.km, h0: s.h1, h1: s.h0, rise: -s.rise, up: Math.max(0, s.up - s.rise), slope: s.slope, max: s.max, guide: null }));
  const up = Math.max(1, course.up - (segs.at(-1).h1 - segs[0].h0));
  return { segs: flip, course: { ...course, id: course.id + BACK, name: `${course.name} 반대쪽 출발`, extra: "반대쪽", up, from: course.to, fromM: course.toM, to: course.from, toM: course.fromM, careful: "구간 안내와 반대 방향이라 이정표를 잘 봐 줘" } };
}
export function withBranches(data) {
  const 코스 = [...data.코스], 구간 = { ...data.구간 };
  for (const c of data.코스) { const r = reverse(c, data.구간[c.id]); if (r) { 코스.push(r.course); 구간[r.course.id] = r.segs; } }
  for (const b of FILE.코스) {
    const p = data.코스.find(c => c.id === b.부모); if (!p) continue;
    const over = b.경사15초과_퍼센트;
    코스.push({ ...p, id: b.id, name: `${b.산} 갈림길로 도는 길 ${b.id.at(-1)}`, extra: "갈림길", loop: true, km: b.거리_km, up: b.오르막_m, to: p.from, toM: p.fromM, steep: over > 30, rough: over > 20, gap: "",
      careful: `갈림길에서 다른 길로 들어가. 가장 가파른 100m의 경사는 약 ${b.가장급한100m_퍼센트}%(추정)` });
    구간[b.id] = b.구간;
  }
  return { ...data, 코스, 구간, 통제: name => data.통제(parentOf(name)) };
}
// 지도에 그리고 따라갈 선. 더한 코스가 아니면 null
export function lineOf(id, trails) {
  const b = FILE.코스.find(c => c.id === id); if (b) return { ...trails[b.부모], 선: b.선, 선출처: FILE.출처 };
  const p = parentOf(id); return id === p + BACK && trails[p] ? { ...trails[p], 선: trails[p].선.toReversed() } : null;
}
