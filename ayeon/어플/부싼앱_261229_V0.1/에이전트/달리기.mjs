// 동행 코치 에이전트를 달리는 화면에 잇는다. 판단은 donghee/Agent/동행코치의 코드가 그대로 한다.
// 위치는 지금 관리자 화면이 움직이는 가상 위치다. 진짜 GPS를 쓰려면 Fake 대신 같은 모양({ lat, lon, acc, hr })을 주는 것으로 바꾼다.
import { Coach, makeLegs as plainLegs, measure, project } from "/coach/coach.mjs";
import { GuideCoach, makeLegs } from "/coach/guide.mjs";
import { toLine, Tracker } from "/coach/place.mjs";

const R = 111320, START = { 움직임: "달리기", 이탈: false, 심박: "보통", 흐림: false }; // 달리기를 시작할 때마다 되돌린다
export const KEEP = { 배속: 10, 나이: 30, 출발: "10:00", 곳: "" };                      // 관리자가 바꿀 때까지 남는다
export const SPEED = { 달리기: 1.7, 걷기: 0.9, 멈춤: 0 };                               // m/s. 가상 값
const HEART = { 보통: 0.72, 높음: 0.97 };                                              // 최대심박의 비율. 가상 값
const on = (line, s) => {
  const i = Math.max(1, line.findIndex(q => q.s >= s)), a = line[i - 1], b = line[i], n = b.s - a.s || 1, k = Math.min(1, Math.max(0, (s - a.s) / n));
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
};

// 가상 위치와 가상 심박
export class Fake {
  constructor(line, origin, ctl) { Object.assign(this, { line, origin, ctl, s: 0, side: 0, hr: 105 }); }
  // 굽은 길에서는 옆으로 가도 다른 쪽 길과 만난다. 길에서 가장 멀어지는 쪽을 고른다.
  away() {
    const p = on(this.line, this.s); let best = null;
    for (let i = 0; i < 16; i++) { const x = Math.cos(i * Math.PI / 8), y = Math.sin(i * Math.PI / 8), d = Math.min(...[60, 100, 150].map(m => project(this.line, { x: p.x + x * m, y: p.y + y * m }).d)); if (!best || d > best.d) best = { x, y, d }; }
    return best;
  }
  next(dt, hold) {
    const c = this.ctl, v = hold ? 0 : SPEED[c.움직임];
    if (v) {
      if (c.이탈) { if (!this.side) this.dir = this.away(); this.side = Math.min(300, this.side + 1.2 * dt); }
      else if (this.side > 0) this.side = Math.max(0, this.side - 1.2 * dt);
      else this.s = Math.min(this.line.at(-1).s, this.s + v * dt);
    }
    const want = (220 - c.나이) * (c.심박 === "높음" ? HEART.높음 : v ? HEART.보통 : 0.58);
    this.hr += (want - this.hr) * (1 - Math.exp(-dt / 45));
    const p = on(this.line, this.s), x = p.x + (this.dir?.x ?? 0) * this.side, y = p.y + (this.dir?.y ?? 0) * this.side;
    return { lat: this.origin[0] + y / R, lon: this.origin[1] + x / (R * Math.cos(this.origin[0] * Math.PI / 180)), acc: c.흐림 ? 90 : 8, hr: Math.round(this.hr) };
  }
}
// 정해 둔 코스가 없는 달리기. 코스 이탈은 볼 수 없고, 멈춤과 심박만 본다.
class FreeCoach extends Coach {
  place(p, dt) { if (this.was && p.v >= 0.2) this.s += Math.min(5 * dt, Math.hypot(p.x - this.was.x, p.y - this.was.y)); this.was = p; }
}

// data: { 점, 구간 } (서버의 /api/ride), back · last: 왕복과 돌아올 구간, km: 화면에 보여 줄 전체 거리(팀 자료의 값)
export class Ride {
  constructor({ data, back = false, last = null, km = null, sunset = null, ctl = {} }) {
    this.ctl = { ...KEEP, ...ctl, ...START };
    const free = !data?.점, pts = free ? [[35.1635, 129.1588], [35.1635, 130.2]] : data.점, segs = free ? null : data.구간;
    const whole = toLine(pts).line.at(-1).s, all = segs?.reduce((t, s) => t + s.km, 0) * 1000, k = segs ? whole / all : 1; // 구간표의 거리를 길 좌표의 길이에 맞춘다
    const fit = segs?.map(s => ({ ...s, km: s.km * k })), until = fit && last && last < fit.length ? fit.slice(0, last).reduce((t, s) => t + s.km, 0) * 1000 : Infinity;
    const { to, line } = toLine(pts, back, until);
    this.line = measure(line);
    const legs = fit ? makeLegs(fit, last || fit.length, back) : plainLegs([{ no: 1, km: (back ? this.line.at(-1).s / 2 : this.line.at(-1).s) / 1000, rise: 0, up: null, slope: 0 }], 1, back);
    const o = { legs, line: this.line, age: this.ctl.나이, sunset };
    this.free = free; this.coach = free ? new FreeCoach(o) : fit ? new GuideCoach(o) : new Coach(o);
    this.km = free ? null : km ?? this.coach.total / 1000;
    this.gps = new Tracker(to); this.src = new Fake(this.line, pts[0], this.ctl);
    this.t = 0; this.rest = 0; this.at = null;
  }
  get asking() { return this.coach.mode === "묻는 중"; }
  // 진짜로 흐른 초를 받아 배속만큼 달린다. 대답을 기다릴 때는 배속을 끈다.
  tick(sec, hold = false) {
    const out = [], rate = this.asking ? 1 : this.ctl.배속, dt = Math.min(5, Math.max(1, rate / 5));
    this.rest = Math.min(30, this.rest + sec * rate);
    while (this.rest >= dt && this.coach.mode !== "끝") {
      this.rest -= dt; this.t += dt;
      const f = this.src.next(dt, hold); this.hr = f.hr;
      this.gps.add({ ...f, t: this.t });
      const p = this.at = this.gps.read(this.t, f.hr);
      out.push(...this.coach.step(p));
      if (this.asking && this.ctl.배속 > 1 && out.some(e => e.level === "확인")) { this.rest = 0; break; }
    }
    return out;
  }
  // 관리자의 건너뛰기. 걸린 시간이 가짜가 되므로 이 달리기는 추천에 쓸 기록으로 남기지 않는다.
  jump(to) {
    const c = this.coach; if (this.free || c.mode !== "가는 중") return;
    c.s = this.src.s = Math.max(c.s, c.total * to); this.src.side = 0; this.ctl.이탈 = false; this.gps.fixes = []; this.jumped = true;
    Object.assign(c, { off: false, away: 0, track: [], gap: 0 });
  }
  reply(kind) { return this.coach.reply(kind); }
  // 화면에 보여 줄 값. dx · dy는 코스 선에서 떨어진 m
  view() {
    const c = this.coach, r = on(this.line, c.s), p = this.at;
    return { s: this.free ? c.s / 1000 : (c.mode === "끝" ? 1 : c.s / c.total) * this.km, total: this.km, t: this.t, hr: this.hr ?? null, mode: c.mode, off: c.off, left: c.off ? c.left : 0, dx: p && !this.free ? p.x - r.x : 0, dy: p && !this.free ? p.y - r.y : 0, ctl: this.ctl };
  }
  // 추천 에이전트가 읽는 기록. 심박 숫자와 위치는 남기지 않는다.
  record(id, cond) { if (this.jumped) return null; try { const r = this.coach.record(id, "적당", cond); return r.구간별.length && r.구간표 ? r : null; } catch { return null; } }
}

// 화면에서 부르는 곳: window.bussan.ride({ k, back, last, km, mountain, onEvent })
export async function start({ k, back, last, km, mountain, admin }) {
  const get = p => fetch("/api/" + p).then(r => { if (!r.ok) throw new Error("연결 안 됨"); return r.json(); });
  const [data, sky] = await Promise.all([k ? get("ride?k=" + k) : null, mountain ? get("weather?산=" + encodeURIComponent(mountain)).catch(() => null) : null]);
  const ctl = { ...KEEP, ...admin.read() }, sec = t => { const [h, m] = t.split(":"); return h * 3600 + m * 60; }, now = new Date();
  const from = ctl.출발 === "지금" ? now.getHours() * 3600 + now.getMinutes() * 60 : sec(ctl.출발), down = sky?.날?.[0]?.일몰;
  return new Ride({ data, back, last, km, ctl, sunset: down ? sec(down) - from : null });
}
