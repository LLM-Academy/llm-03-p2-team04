// 코스를 벗어났을 때 지도에 있는 다른 길로 코스에 다시 들어가는 길을 찾는다. 길 자료는 길자료.json(OpenStreetMap)
// 폐쇄 공고가 있는 곳은 자료를 만들 때 이미 뺐다. 그 밖의 길은 열려 있다고 본다(동희, 2026-12-30).
// 아래 값은 모두 임시값이다(가설).
import { project } from "./coach.mjs";
export const TRAIL = {
  snap: 20,     // 길에서 20m 안에 있어야 그 길 위에 있다고 본다
  join: 15,     // 코스 선에서 15m 안이면 코스와 만난 것으로 본다
  far: 1000,    // 새 길은 1km까지만
  skip: 1000,   // 코스를 1km 넘게 건너뛰지 않는다
  save: 30,     // 왔던 길로 돌아가는 것보다 30m 넘게 짧을 때만 새 길을 말한다
};
export class Trails {
  constructor({ 점, 이음 }, to) {
    this.at = 점.map(to); this.next = 점.map(() => []);
    for (let i = 0; i < 이음.length; i += 2) { const a = 이음[i], b = 이음[i + 1], m = this.gap(a, b); this.next[a].push([b, m]); this.next[b].push([a, m]); }
  }
  gap(a, b) { return Math.hypot(this.at[a].x - this.at[b].x, this.at[a].y - this.at[b].y); }
  // 지금 서 있는 길. 길에서 멀면 null. 숲을 가로질러 가라고 하지 않기 위해서다.
  snap(p) {
    let best = null;
    for (let a = 0; a < this.at.length; a++) for (const [b, m] of this.next[a]) {
      if (b < a || !m) continue;
      const A = this.at[a], B = this.at[b], t = Math.max(0, Math.min(1, ((p.x - A.x) * (B.x - A.x) + (p.y - A.y) * (B.y - A.y)) / (m * m)));
      const x = A.x + t * (B.x - A.x), y = A.y + t * (B.y - A.y), d = Math.hypot(x - p.x, y - p.y);
      if (d <= TRAIL.snap && (!best || d < best.d)) best = { a, b, d, x, y, toA: t * m, toB: (1 - t) * m };
    }
    return best;
  }
  // s: 코스를 벗어난 곳, total: 코스 전체, left: 왔던 길로 돌아갈 거리. 돌려주는 points의 fork는 갈림길이다.
  find({ p, line, s, total, left }) {
    const on = this.snap(p); if (!on) return null;
    const cost = new Map([[on.a, on.d + on.toA], [on.b, on.d + on.toB]]), from = new Map(), done = new Set(); let best = null;
    for (;;) {
      let n = null; for (const [k, v] of cost) if (!done.has(k) && (n === null || v < cost.get(n))) n = k;
      if (n === null || cost.get(n) > TRAIL.far) break;
      done.add(n);
      const h = project(line, this.at[n], s, TRAIL.skip);
      if (h && h.d <= TRAIL.join && h.s >= s && h.s - s <= TRAIL.skip) { const all = cost.get(n) + h.d + total - h.s; if (!best || all < best.all) best = { n, all, to: h.s, gap: h.d }; continue; } // 코스에 닿으면 그 너머는 찾지 않는다
      for (const [b, m] of this.next[n]) if (!done.has(b) && cost.get(n) + m < (cost.get(b) ?? Infinity)) { cost.set(b, cost.get(n) + m); from.set(b, n); }
    }
    if (!best || best.all > left + total - s - TRAIL.save) return null;
    const path = []; for (let n = best.n; n !== undefined; n = from.get(n)) path.unshift({ ...this.at[n], fork: this.next[n].length > 2 });
    return { points: [{ x: p.x, y: p.y }, { x: on.x, y: on.y }, ...path], to: best.to, gap: best.gap };
  }
}
