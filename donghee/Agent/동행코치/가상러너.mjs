// 워치 대신 쓰는 가상 러너. 심박 · 위치 · 코스 모양이 모두 지어낸 값이다. 페이스는 러너가 스스로 정하고, 이탈했을 때만 코치의 안내를 따른다.
import { measure } from "./coach.mjs";
export const SCENES = {
  하루: "오르막에서 심박이 많이 높아지고, 중간에 길을 벗어남",
  이상: "쉬어도 심박이 안 내려옴",
  늦음: "해 지는 시각이 가까움",
};
// 코스 거리만 맞춘 구불구불한 선. 실제 산길 모양이 아니다.
export function fakeLine(total, back = false) {
  const half = back ? total / 2 : total, pts = [{ x: 0, y: 0 }];
  let a = 0.9;
  for (let s = 20; s <= half + 0.01; s += 20) { a = 0.9 + 0.7 * Math.sin(s / 310); const p = pts.at(-1); pts.push({ x: p.x + 20 * Math.cos(a), y: p.y + 20 * Math.sin(a) }); }
  const rest = half % 20; if (rest > 0.01) { const p = pts.at(-1); pts.push({ x: p.x + rest * Math.cos(a), y: p.y + rest * Math.sin(a) }); }
  return measure(back ? [...pts, ...pts.slice(0, -1).toReversed()] : pts);
}
export const sunsetOf = scene => scene === "늦음" ? 75 * 60 : 5 * 3600;
export class Runner {
  constructor(scene, coach, max = 190) {
    const total = coach.total, climb = coach.legs.find(l => l.slope >= 12) ?? { from: total * 0.3, to: total * 0.5 };
    Object.assign(this, { scene, coach, max, s: 0, side: 0, hr: 105, t: 0, push: climb, tired: false, exitAt: scene === "하루" ? total * 0.62 : Infinity, strayed: false });
  }
  at() {
    const L = this.coach.line, i = Math.max(1, L.findIndex(q => q.s >= this.s)), a = L[i - 1], b = L[i], k = (this.s - a.s) / (b.s - a.s || 1), n = b.s - a.s || 1;
    return { x: a.x + (b.x - a.x) * k - (b.y - a.y) / n * this.side, y: a.y + (b.y - a.y) * k + (b.x - a.x) / n * this.side };
  }
  next(dt = 5) {
    const c = this.coach; this.t += dt;
    const stop = ["쉬는 중", "묻는 중", "도움 요청", "끝"].includes(c.mode) || (this.scene === "이상" && c.log.some(e => e.type === "심박 높음"));
    if (c.log.some(e => e.type === "심박 높음")) this.tired = true; // 알림을 본 러너가 스스로 늦추거나 멈춘다
    const slope = c.leg(this.s).slope, hard = !this.tired && this.scene !== "늦음" && this.s >= this.push.from && this.s < this.push.to;
    let v = stop ? 0 : hard ? 1.6 : slope >= 12 || slope <= -20 ? 0.9 : 1.7;
    if (!stop) {
      if (!this.strayed && this.s >= this.exitAt) { this.side += 1.2 * dt; v = 1.2; if (c.off && this.side > 40) this.strayed = true; }
      else if (this.side > 0) { v = 1; this.side = Math.max(0, this.side - v * dt); }
      else this.s = Math.min(c.total, this.s + v * dt);
    }
    const want = this.max * (hard || (this.scene === "이상" && this.tired) ? 0.97 : stop ? 0.58 : slope >= 12 ? 0.8 : 0.74);
    this.hr += (want - this.hr) * (1 - Math.exp(-dt / (want < this.hr ? 90 : 45)));
    return { t: this.t, ...this.at(), acc: 8, hr: Math.round(this.hr), v };
  }
}
