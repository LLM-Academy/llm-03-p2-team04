// OpenStreetMap에서 받은 길과 코스 선으로 ../길자료.json을 만든다. 받는 법은 ../README.md의 "길 자료 다시 만들기"
// 쓰는 법: node 만들기.mjs 길.json 경계와지명.json 확인일
import { readFileSync, writeFileSync } from "node:fs";
import { measure, project } from "../coach.mjs";
import { flat } from "../위치.mjs";

const at = p => new URL(encodeURI(p), import.meta.url), json = p => JSON.parse(readFileSync(p, "utf8"));
const [roads, places, day] = process.argv.slice(2);
if (!day) throw new Error("쓰는 법: node 만들기.mjs 길.json 경계와지명.json 확인일");
const LINES = json(at("../../../../ayeon/어플/부싼앱_261229_V0.1/코스선.json")), COURSE = { "너덜겅 탐방로": "0-0", "황령산 2번": "1-1", "운봉산 둘레길": "2-0", "일광산 2번": "3-1", "엄광산 3번": "4-1" };
const NEAR = 600, EDGE = 100; // 코스에서 600m 안의 길만 담는다. 닫힌 곳은 100m 넉넉하게 뺀다
// 폐쇄로 공고된 길이 어느 선인지 지도에 적혀 있지 않다. 그래서 그 길이 들어 있을 만한 곳의 산길을 모두 뺀다.
const CLOSED = {
  "너덜겅 탐방로": { 상자: [35.1742, 129.1465, 35.1868, 129.1525], 까닭: "해운대구 고시 제2026-167호: 약수암~중봉 방향 갈림길 폐쇄" },
  "황령산 2번": { 구: "연제구", 까닭: "연제구 고시 제2026-1110호: 황령산 8곳 폐쇄. 위치를 몰라 연제구 안 산길을 모두 뺌" },
  "엄광산 3번": { 구: "동구", 까닭: "동구 고시 제2026-72호: 7곳 폐쇄. 위치를 몰라 동구 안 산길을 모두 뺌" },
};
const TRAIL = /^(path|footway|steps|track)$/;
const ways = json(roads).elements.filter(w => w.geometry && !/^(no|private|customers)$/.test(w.tags.access ?? "") && !/^(no|private)$/.test(w.tags.foot ?? "") && !/^(bad|horrible|no)$/.test(w.tags.trail_visibility ?? "") && !/demanding|alpine/.test(w.tags.sac_scale ?? ""));
const borders = Object.fromEntries(json(places).elements.filter(e => e.members).map(e => [e.tags.name, e.members.filter(m => m.geometry && m.role !== "inner").map(m => m.geometry)]));
if (["연제구", "동구"].some(g => !borders[g])) throw new Error("구 경계가 없음");
const inside = (rings, q) => { let hit = false; for (const l of rings) for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i]; if ((a.lat > q.lat) !== (b.lat > q.lat) && q.lon < (b.lon - a.lon) * (q.lat - a.lat) / (b.lat - a.lat) + a.lon) hit = !hit; } return hit; };

const out = { 출처: "길: © OpenStreetMap contributors (ODbL) https://www.openstreetmap.org/copyright", 확인일: day, 상태: "지도 자료. 답사 전", 코스: {} };
for (const [name, k] of Object.entries(COURSE)) {
  const 선 = LINES[k].점, to = flat(선[0]), line = measure(선.map(to)), shut = CLOSED[name], rings = shut?.구 ? borders[shut.구] : null;
  const rim = rings?.map(l => measure(l.map(q => to([q.lat, q.lon]))));
  const closed = q => !shut ? false : shut.상자 ? q.lat >= shut.상자[0] && q.lat <= shut.상자[2] && q.lon >= shut.상자[1] && q.lon <= shut.상자[3] : inside(rings, q) || rim.some(l => { const h = project(l, to([q.lat, q.lon])); return h && h.d < EDGE; });
  const 점 = [], 이음 = [], id = new Map(), seen = new Map(); let dropped = 0;
  const ok = q => { const key = q.lat + "," + q.lon; if (!seen.has(key)) seen.set(key, { near: project(line, to([q.lat, q.lon])).d <= NEAR, closed: closed(q) }); return seen.get(key); };
  const node = q => { const key = q.lat + "," + q.lon; if (!id.has(key)) { id.set(key, 점.length); 점.push([+q.lat.toFixed(6), +q.lon.toFixed(6)]); } return id.get(key); };
  for (const w of ways) for (let i = 1; i < w.geometry.length; i++) {
    const a = w.geometry[i - 1], b = w.geometry[i]; if (!a || !b || !ok(a).near || !ok(b).near) continue;
    if (TRAIL.test(w.tags.highway) && (ok(a).closed || ok(b).closed)) { dropped++; continue; }
    이음.push(node(a), node(b));
  }
  out.코스[name] = { 선, 선출처: LINES[k].출처, 뺀까닭: shut?.까닭 ?? null, 점, 이음 };
  console.log(name, `점 ${점.length} · 이음 ${이음.length / 2} · 닫혀서 뺀 이음 ${dropped}`);
}
writeFileSync(at("../길자료.json"), JSON.stringify(out));
