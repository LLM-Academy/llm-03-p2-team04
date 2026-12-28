// 휴대폰의 실제 위치를 코치가 읽는 값으로 바꾼다. 위치는 이 화면의 메모리에만 두고 저장하거나 보내지 않는다.
import { measure, project } from "./coach.mjs";
const R = 111320;
// 위도 · 경도를 origin에서 잰 m로 바꾼다. 산 하나 크기에서는 평면으로 봐도 된다.
export const flat = origin => { const k = R * Math.cos(origin[0] * Math.PI / 180); return ([lat, lon]) => ({ x: (lon - origin[1]) * k, y: (lat - origin[0]) * R }); };
// [위도, 경도] 목록을 코스 선으로. 왕복이면 되돌아오는 길을 이어 붙인다. until은 되돌아올 곳(m)
export function toLine(points, back = false, until = Infinity) {
  const to = flat(points[0]), all = measure(points.map(to)), cut = all.filter(p => p.s <= until);
  const next = all[cut.length];
  if (next && until < next.s) { const a = cut.at(-1), k = (until - a.s) / (next.s - a.s); cut.push({ x: a.x + (next.x - a.x) * k, y: a.y + (next.y - a.y) * k }); }
  return { to, line: measure(back ? [...cut, ...cut.slice(0, -1).toReversed()] : cut) };
}
export class Tracker {
  constructor(to) { this.to = to; this.fixes = []; }
  add({ lat, lon, acc, t }) { this.fixes.push({ ...this.to([lat, lon]), acc, t }); while (this.fixes.length > 1 && t - this.fixes[1].t >= 30) this.fixes.shift(); }
  // 빠르기는 약 30초 동안 옮겨 간 거리로 잰다. 가만히 있어도 위치가 몇 m씩 흔들리기 때문이다.
  read(now, hr = null) {
    const b = this.fixes.at(-1), a = this.fixes[0];
    if (!b) return null;
    const span = b.t - a.t;
    return { t: now, x: b.x, y: b.y, acc: now - b.t > 30 ? Infinity : b.acc, hr, v: span >= 10 ? Math.hypot(b.x - a.x, b.y - a.y) / span : 1 };
  }
}
// 들머리에 닿았나. 되돌아오는 선은 앞쪽 절반만 본다.
export function startAt(line, p, back = false) { const h = project(line, p, 0, back ? line.at(-1).s / 2 : Infinity); return { near: h.d <= 40 && p.acc <= 50, d: h.d, s: h.s }; }
// 걸으면서 연습 길을 만든다. 흐린 위치와 5m 안의 흔들림은 뺀다.
export class Recorder {
  constructor() { this.points = []; this.m = 0; }
  add({ lat, lon, acc }) {
    if (!(acc <= 25)) return false;
    const last = this.points.at(-1);
    if (last) { const p = flat(last)([lat, lon]), d = Math.hypot(p.x, p.y); if (d < 5) return false; this.m += d; }
    this.points.push([lat, lon]); return true;
  }
}
