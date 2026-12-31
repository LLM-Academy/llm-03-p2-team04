// 동행 코치 에이전트를 달리는 화면에 잇는다. 판단은 donghee/Agent/동행코치의 코드가 그대로 한다.
// 위치는 두 가지다. real이면 휴대폰 GPS(feed로 받는다), 아니면 관리자 화면이 움직이는 가상 위치(Fake)다.
import { Coach, RULE, makeLegs as plainLegs, measure, project } from "/coach/coach.mjs";
import { forWalk, GuideCoach, makeLegs } from "/coach/guide.mjs";
import { toLine, Tracker } from "/coach/place.mjs";
import { Trails } from "/coach/detour.mjs";
export { Watch } from "/coach/watch.mjs";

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
  // 코스에서 갈라지는 진짜 길을 앞쪽 250m에서 찾는다. 코치가 새 길을 말해 줄 수 있는 곳만 고른다. 없으면 null
  branch(T) {
    const total = this.line.at(-1).s, near = p => project(this.line, p, this.s + 125, 125), forks = [];
    T.at.forEach((p, n) => { const h = near(p); if (h && h.d <= 12 && h.s > this.s + 5 && T.next[n].length > 2) forks.push([h.s, n]); });
    for (const [s, n] of forks.sort((a, b) => a[0] - b[0])) {
      const cost = new Map([[n, 0]]), from = new Map(), todo = [n];
      while (todo.length) {
        const a = todo.shift();
        for (const [b, m] of T.next[a]) { const c = cost.get(a) + m; if (c > 260 || c >= (cost.get(b) ?? Infinity) || project(this.line, T.at[b]).d <= 12) continue; cost.set(b, c); from.set(b, a); todo.push(b); }
      }
      for (const [e, m] of [...cost].sort((a, b) => b[1] - a[1])) {
        if (m < 90) break;
        const way = []; for (let q = e; q !== undefined; q = from.get(q)) way.unshift(T.at[q]);
        const path = measure(way); if (this.tryOut(T, s, path)) return { s, path, at: 0, on: false };
      }
    }
    return null;
  }
  // 코치를 하나 더 만들어 미리 걸어 본다. 그 길에서 코치가 새 길을 말하면 true
  tryOut(T, s, path) {
    const c = new Coach({ legs: plainLegs([{ no: 1, km: this.line.at(-1).s / 1000, rise: 0, up: null, slope: 0 }]), line: this.line, trails: T }); c.s = s;
    for (let at = 0, t = 0; at < path.at(-1).s; at += 2 * SPEED.달리기, t += 2) { const e = c.step({ t, ...on(path, at), acc: 8, hr: null, v: SPEED.달리기 }).find(e => /길 안내/.test(e.type)); if (e) return e.type === "새 길 안내"; }
    return false;
  }
  // 갈라진 길을 걷는다. 돌아올 때는 코치가 알려 준 길을 따라간다.
  stroll(m, away, coach) {
    const o = this.out;
    if (!o.on) { if (!away) { this.out = null; return; } this.s = Math.min(o.s, this.s + m); o.on = this.s >= o.s; return; }
    if (away) { o.ret = null; if (!coach?.off) o.at = Math.min(o.path.at(-1).s, o.at + m); return; }
    if (!o.ret) {
      const p = this.spot(), all = coach?.off ? coach.back : o.path.toReversed(), line = measure(all.map(({ x, y }) => ({ x, y })));
      o.ret = line; o.rp = project(line, p)?.s ?? 0; o.to = coach?.off && coach.goal !== null ? coach.goal : o.s;
    }
    o.rp += m; if (o.rp >= o.ret.at(-1).s) { this.s = o.to; this.out = null; }
  }
  spot() {
    const o = this.out; if (o?.on) return o.ret ? on(o.ret, o.rp) : on(o.path, o.at);
    const p = on(this.line, this.s); return { x: p.x + (this.dir?.x ?? 0) * this.side, y: p.y + (this.dir?.y ?? 0) * this.side };
  }
  next(dt, hold, coach) {
    const c = this.ctl, v = hold ? 0 : SPEED[c.움직임];
    if (v) {
      if (c.이탈 && !this.out && !this.side && coach?.trails) this.out = this.branch(coach.trails);
      if (this.out) this.stroll(v * dt, c.이탈, coach);
      else if (c.이탈) { if (!this.side) this.dir = this.away(); this.side = Math.min(300, this.side + 1.2 * dt); }
      else if (this.side > 0) this.side = Math.max(0, this.side - 1.2 * dt);
      else this.s = Math.min(this.line.at(-1).s, this.s + v * dt);
    }
    const want = (220 - c.나이) * (c.심박 === "높음" ? HEART.높음 : v ? HEART.보통 : 0.58);
    this.hr += (want - this.hr) * (1 - Math.exp(-dt / 45));
    const { x, y } = this.spot();
    return { lat: this.origin[0] + y / R, lon: this.origin[1] + x / (R * Math.cos(this.origin[0] * Math.PI / 180)), acc: c.흐림 ? 90 : 8, hr: Math.round(this.hr) };
  }
}
// 정해 둔 코스가 없는 달리기. 코스 이탈은 볼 수 없고, 멈춤과 심박만 본다.
class FreeCoach extends Coach {
  place(p, dt) {
    if (this.path) return this.walk(p, dt);
    if (this.was && p.v >= 0.2) this.s += Math.min(5 * dt, Math.hypot(p.x - this.was.x, p.y - this.was.y)); this.was = p;
  }
  // 진짜 GPS. 최근 위치를 섞어 흔들림을 누르고, 오차보다 작은 움직임은 거리로 세지 않고, 말이 안 되게 빠른 움직임은 자른다. 쉬는 동안 움직인 거리도 뺀다.
  walk(p, dt) {
    if (!(p.acc <= RULE.poor)) return super.place(p, dt);
    this.blur = 0; const w = this.was, k = 1 - Math.exp(-dt / 6), q = this.mid = this.mid ? { x: this.mid.x + (p.x - this.mid.x) * k, y: this.mid.y + (p.y - this.mid.y) * k } : p; p = { ...p, x: q.x, y: q.y }; if (!w || this.hold) { this.was = p; if (!w) this.path.push({ x: p.x, y: p.y }); return; }
    const d = Math.hypot(p.x - w.x, p.y - w.y); if (d < Math.max(6, Math.min(20, p.acc))) return;
    this.s += Math.min(d, 8 * (p.t - w.t)); this.was = p; this.path.push({ x: p.x, y: p.y });
  }
}

// data: { 점, 구간 } (서버의 /api/ride), back · last: 왕복과 돌아올 구간, km: 화면에 보여 줄 전체 거리(팀 자료의 값)
export class Ride {
  constructor({ data, back = false, last = null, km = null, sunset = null, ctl = {}, real = false, from = null, walk = false }) {
    this.pace = walk ? "걷기" : "달리기"; this.ctl = { ...KEEP, ...ctl, ...START, 움직임: this.pace };
    const free = !data?.점, o0 = from ?? [35.1635, 129.1588], pts = free ? [o0, [o0[0], o0[1] + 1.04]] : data.점, segs = free ? null : walk && data.구간 ? forWalk(data.구간) : data.구간; // 걷는 사람에게는 "가볍게 달리기"를 권하지 않는다 (동희)
    const whole = toLine(pts).line.at(-1).s, all = segs?.reduce((t, s) => t + s.km, 0) * 1000, k = segs ? whole / all : 1; // 구간표의 거리를 길 좌표의 길이에 맞춘다
    const fit = segs?.map(s => ({ ...s, km: s.km * k })), until = fit && last && last < fit.length ? fit.slice(0, last).reduce((t, s) => t + s.km, 0) * 1000 : Infinity;
    const { to, line } = toLine(pts, back, until);
    this.line = measure(line);
    const legs = fit ? makeLegs(fit, last || fit.length, back) : plainLegs([{ no: 1, km: (back ? this.line.at(-1).s / 2 : this.line.at(-1).s) / 1000, rise: 0, up: null, slope: 0 }], 1, back);
    const o = { legs, line: this.line, age: this.ctl.나이, sunset, trails: data?.길 ? new Trails(data.길, to) : null };
    this.free = free; this.coach = free ? new FreeCoach(o) : fit ? new GuideCoach(o) : new Coach(o);
    this.km = free ? null : km ?? this.coach.total / 1000;
    this.gps = new Tracker(to); this.src = real ? null : new Fake(this.line, pts[0], this.ctl); this.to = to; this.t00 = pts[0];
    this.real = real; this.back = back; this.inbox = []; this.t0 = Date.now(); if (real && free) this.coach.path = [];
    this.t = 0; this.rest = 0; this.at = null; this.watch = null; // 워치를 이으면 가상 심박 대신 진짜 심박을 쓴다
  }
  get asking() { return this.coach.mode === "묻는 중"; }
  // 출발점에 왔으면 0, 아니면 출발점까지 곧은 거리(m)
  arrive({ lat, lon }) {
    if (this.free) return 0;
    const p = this.to([lat, lon]); return project(this.line, p, 0, 200).d <= RULE.off ? 0 : Math.max(1, Math.round(Math.hypot(p.x - this.line[0].x, p.y - this.line[0].y)));
  }
  // 위치를 찾기 전에 먼저 출발했으면, 처음 잡힌 곳에서 이어 간다. 자유 달리기는 그곳을 시작점으로, 코스는 길 위의 가까운 곳으로 맞춘다
  first(f) {
    if (this.free) { const o = [f.lat, f.lon], k = R * Math.cos(o[0] * Math.PI / 180); this.t00 = o; this.to = ([a, b]) => ({ x: (b - o[1]) * k, y: (a - o[0]) * R }); this.gps = new Tracker(this.to); return; }
    if (f.acc > RULE.poor) return;
    const h = project(this.line, this.to([f.lat, f.lon]), 0, this.back ? this.line.at(-1).s / 2 : Infinity); if (h && h.d <= RULE.off) this.coach.s = h.s;
  }
  feed(f) { this.inbox.push(f); }
  begin(now = Date.now()) { this.t0 = now; }
  // 진짜 시계로 달린다. 새 위치가 오면 그때마다, 안 오면 5초마다 코치에게 알린다.
  follow(hold, now = Date.now()) {
    const out = [], c = this.coach; if (c.mode === "끝") return out;
    c.hold = hold; this.clock = (now - this.t0) / 1000;
    const step = (t, f) => {
      this.t = t; this.hr = this.watch ? this.watch.read() : null;
      const gap = t - (this.last ?? t); if (f) { if (!this.fix) this.first(f); this.fix = f; this.last = t; this.gps.add({ ...f, t }); }
      const p = this.gps.read(t, this.hr); if (!p) return; this.at = p;
      // 화면이 꺼져 한동안 위치를 못 받았으면, 그사이 갔을 만한 곳까지 넓게 찾는다
      if (f && gap > 60 && !this.free && !c.off && p.acc <= RULE.poor) { const h = project(this.line, p, c.s, 400 + gap * 3); if (h && h.d <= RULE.off) c.s = h.s; }
      out.push(...c.step(p));
    };
    for (const f of this.inbox.splice(0)) { const t = Math.max(0, (f.ms - this.t0) / 1000); if (!this.fix || t > this.t) step(t, f); }
    if (this.clock - this.t >= 5) step(this.clock, null);
    return out;
  }
  // 진짜로 흐른 초를 받아 배속만큼 달린다. 대답을 기다릴 때는 배속을 끈다.
  tick(sec, hold = false) {
    if (this.real) return this.follow(hold);
    const out = [], rate = this.asking ? 1 : this.ctl.배속, dt = Math.min(5, Math.max(1, rate / 5));
    this.rest = Math.min(30, this.rest + sec * rate);
    while (this.rest >= dt && this.coach.mode !== "끝") {
      this.rest -= dt; this.t += dt;
      const f = this.src.next(dt, hold, this.coach); this.hr = this.watch ? this.watch.read() : f.hr;
      this.gps.add({ ...f, t: this.t });
      const p = this.at = this.gps.read(this.t, this.hr);
      out.push(...this.coach.step(p));
      if (this.asking && this.ctl.배속 > 1 && out.some(e => e.level === "확인")) { this.rest = 0; break; }
    }
    return out;
  }
  // 건너뛴 만큼 시간도 어림해 더해 보여 준다(skip).
  // 관리자의 건너뛰기. 걸린 시간이 가짜가 되므로 이 달리기는 추천에 쓸 기록으로 남기지 않는다.
  jump(to) {
    const c = this.coach; if (this.real || this.free || c.mode !== "가는 중") return;
    const was = c.s; c.s = this.src.s = Math.max(c.s, c.total * to); this.skip = (this.skip ?? 0) + (c.s - was) / SPEED[this.pace]; this.src.side = 0; this.src.out = null; this.ctl.이탈 = false; this.gps.fixes = []; this.jumped = true;
    Object.assign(c, { off: false, away: 0, track: [], gap: 0 });
  }
  reply(kind) { return this.coach.reply(kind); }
  // 화면에 보여 줄 값. dx · dy는 코스 선에서 떨어진 m
  view() {
    const c = this.coach, r = on(this.line, c.s), p = this.at;
    return { s: this.free ? c.s / 1000 : (c.mode === "끝" ? 1 : c.s / c.total) * this.km, total: this.km, t: this.real ? this.clock ?? 0 : this.t + (this.skip ?? 0), hr: this.hr ?? null, mode: c.mode, off: c.off, left: c.off ? c.left : 0, dx: p && !this.free ? p.x - r.x : 0, dy: p && !this.free ? p.y - r.y : 0, ctl: this.real ? { ...this.ctl, 움직임: !p ? "달리기" : p.v < 0.2 ? "멈춤" : p.v < 1.4 ? "걷기" : "달리기" } : this.ctl, real: this.real, acc: p?.acc ?? null, spot: this.real && this.fix ? [this.fix.lat, this.fix.lon] : null, path: c.path ?? null, me: p ? { x: p.x, y: p.y } : null, detour: c.off && c.goal !== null ? c.back.map(q => ({ x: q.x - r.x, y: q.y - r.y })) : null };
  }
  // 추천 에이전트가 읽는 기록. 심박 숫자와 위치는 남기지 않는다.
  record(id, cond) { if (this.jumped) return null; try { const r = this.coach.record(id, "적당", cond); return r.구간별.length && r.구간표 ? r : null; } catch { return null; } }
}

// 화면에서 부르는 곳: window.bussan.ride({ k, back, last, km, mountain, onEvent })
export async function start({ k, back, last, km, mountain, admin, real = false, from = null, walk = false }) {
  const get = p => globalThis.bussanOff ? globalThis.bussanOff.get(p) : fetch("/api/" + p).then(r => { if (!r.ok) throw new Error("연결 안 됨"); return r.json(); });
  const [data, sky] = await Promise.all([k ? get("ride?k=" + k) : null, mountain ? get("weather?산=" + encodeURIComponent(mountain)).catch(() => null) : null]);
  const ctl = { ...KEEP, ...admin.read() }, sec = t => { const [h, m] = t.split(":"); return h * 3600 + m * 60; }, now = new Date();
  const left = real || ctl.출발 === "지금" ? now.getHours() * 3600 + now.getMinutes() * 60 : sec(ctl.출발), down = sky?.날?.[0]?.일몰;
  return new Ride({ data, back, last, km, ctl, real, from, walk, sunset: down ? sec(down) - left : null });
}
