// 워치 값(심박 · 위치)을 읽어 지금 할 행동을 하나씩 정한다. AI 없이 이 파일만으로 돌아간다(브라우저와 Node 모두). 사용법은 README.md
// 아래 값은 심박 비율 두 개(CDC 구간)를 빼면 모두 임시값이다(가설). 실제 산에서 시험해 고친다.
export const RULE = {
  walk: 0.77, rest: 0.93,    // 최대심박(220-나이 추정)의 비율. CDC의 "격렬한 운동" 구간 77~93%
  restHold: 60,              // 높은 심박이 이만큼(초) 이어지면 쉬게 한다
  recover: 180,              // 쉬고 이만큼(초) 지나도 안 내려오면 괜찮은지 묻는다
  reply: 60,                 // 물은 뒤 이만큼(초) 답이 없으면 도움 요청 화면으로 간다
  stop: 300,                 // 쉬자고 하지 않았는데 이만큼(초) 멈춰 있으면 묻는다
  off: 40, offHold: 30,      // 코스 선에서 40m 넘게 벗어난 상태가 30초 이어지면 이탈
  on: 20,                    // 20m 안으로 돌아오면 복귀
  poor: 50, poorHold: 60,    // 위치 오차가 50m를 넘으면 이탈을 판단하지 않는다
  ahead: 100, up: 12, down: 20, // 100m 앞 구간의 평균 경사가 오르막 12% 이상, 내리막 20% 이상이면 미리 알린다
  dusk: 30,                  // 해 지기 30분 전까지 다녀오게 한다
};
export const maxHeart = age => age >= 10 && age <= 100 ? 220 - age : null;

// ---------- 코스 ----------
// 구간표(맞춤.mjs의 loadSegments)로 갈 때와 올 때를 이어 붙인다. 거리는 m.
export function makeLegs(segs, last = segs.length, back = false) {
  const go = segs.slice(0, last), legs = []; let at = 0;
  const add = (s, way, rise, up) => { const m = s.km * 1000; legs.push({ no: s.no, way, from: at, to: at += m, slope: Math.sign(rise) * s.slope, effort: s.km + (up ?? 0) / 100, known: up !== null }); };
  for (const s of go) add(s, "가기", s.rise, s.up);
  if (back) for (const s of go.toReversed()) add(s, "오기", -s.rise, s.up === null ? null : Math.max(0, s.up - s.rise));
  return legs;
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// 코스 선에 앞에서부터 잰 거리(s)를 붙인다. 점은 m 단위 평면 좌표다.
export function measure(points) {
  let s = 0;
  return points.map((p, i) => ({ ...p, s: i ? s += dist(points[i - 1], p) : 0 }));
}
// 지금 있던 곳(near) 앞뒤 400m 안에서만 가장 가까운 곳을 찾는다. 갔던 길로 돌아오는 코스에서 갈 때와 올 때를 섞지 않기 위해서다.
export function project(line, p, near = null, span = 400) {
  let best = null;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], len = b.s - a.s;
    if (!len || (near !== null && (b.s < near - span || a.s > near + span))) continue;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (len * len)));
    const s = a.s + t * len, d = Math.hypot(a.x + t * (b.x - a.x) - p.x, a.y + t * (b.y - a.y) - p.y);
    const cost = d + (near !== null && s < near ? 0.5 : 0); // 비슷하면 앞으로 간 쪽
    if (!best || cost < best.cost) best = { s, d, cost };
  }
  return best;
}
const compass = (a, b) => ["북", "북동", "동", "남동", "남", "남서", "서", "북서"][Math.round(Math.atan2(b.x - a.x, b.y - a.y) / (Math.PI / 4) + 8) % 8];
const tens = m => Math.max(10, Math.round(m / 10) * 10);

// ---------- 대답 ----------
// 위험한 말은 AI보다 코드가 먼저 잡는다. "안 어지러워"도 걸리지만, 놓치는 것보다 낫다.
export const danger = t => /어지|가슴|흉통|숨.{0,6}(안|못|막)|쓰러|기절|다쳤|다친|피가|피 나|부러|삐[었끗]|접질|못 걷|못 움직|살려|도와|119/.test(t);
export const ANSWERS = ["ok", "tired", "hurt", "lost", "unclear"];

const SAY = {
  climb: "곧 오르막이야. 여기부터는 같이 걷자.",
  climbHot: "곧 오르막이야. 지금도 숨이 찰 테니 미리 걷자.",
  drop: "곧 급한 내리막이야. 뛰지 말고 천천히 걷자.",
  rest: "조금 무리한 것 같아. 길 옆에 잠깐 서서 쉬자.",
  recovered: "숨이 좀 돌아왔어? 괜찮으면 천천히 다시 가 보자.",
  ask: "괜찮아? 어지럽거나 가슴이 아프면 바로 멈추고 119에 전화해.",
  askStop: "한참 멈춰 있네. 괜찮아?",
  help: "대답이 없어서 도움 요청 화면을 띄웠어. 움직이기 힘들면 119에 전화해.",
  hurt: "움직이지 말고 119에 전화해. 가까운 이정표 번호를 같이 알려 줘.",
  off: "잠깐, 코스에서 벗어난 것 같아. 우선 멈춰 줘.",
  wrong: "돌아가는 길에서 멀어지고 있어. 멈추고 방향을 다시 보자.",
  backOn: "다시 코스로 들어왔어. 천천히 이어 가자.",
  blind: "위치가 흐려서 길을 말해 줄 수 없어. 움직이지 말고 이정표를 찾아봐. 길을 모르겠으면 119에 전화해.",
  poor: "위치가 흐려. 갈림길에서는 이정표를 보고 가자.",
  late: "이대로 가면 해 지기 전에 여유가 없어. 여기서 왔던 길로 돌아가자.",
  lateGo: "해 질 때가 가까워. 지금은 앞으로 가는 쪽이 더 짧아. 천천히라도 꾸준히 가자.",
  ok: "알겠어. 천천히 다시 가 보자.",
  tired: "그럼 더 쉬자. 힘들면 왔던 길로 돌아가도 괜찮아.",
  lost: "움직이지 말고 이정표를 찾아봐. 길을 모르겠으면 119에 전화해.",
  unclear: "잘 못 알아들었어. 괜찮으면 '괜찮아', 아프면 '아파'라고 말해 줘.",
  done: "끝까지 다녀왔네, 우리 속도로.",
};

export class Coach {
  // sunset: 출발한 때부터 해 질 때까지 남은 초. 모르면 null
  constructor({ legs, line, age = null, sunset = null }) {
    Object.assign(this, { legs, line, max: maxHeart(age), sunset });
    Object.assign(this, { mode: "가는 중", off: false, s: 0, t: null, hot: 0, still: 0, away: 0, blur: 0, since: 0, told: new Set(), track: [], stats: {}, moving: 0, log: [] });
    this.total = legs.at(-1).to;
  }
  emit(type, say, level = "안내") { const e = { t: this.t ?? 0, type, say, level }; this.log.push(e); this.out.push(e); }
  leg(s = this.s) { return this.legs.find(l => s < l.to) ?? this.legs.at(-1); }
  ask(type, say) { this.mode = "묻는 중"; this.since = this.t; this.emit(type, say, "확인"); }
  // 값 하나: { t: 초, x, y: m, acc: 위치 오차 m, hr: 심박 또는 null, v: 속도 m/s }
  step(p) {
    this.out = [];
    const dt = this.t === null ? 0 : Math.max(0, Math.min(30, p.t - this.t));
    this.t = p.t;
    if (this.mode === "끝") return this.out;
    this.place(p, dt);
    const heat = this.max && p.hr > 0 ? p.hr / this.max : null;
    this.still = p.v < 0.2 ? this.still + dt : 0;
    this.hot = heat !== null && heat >= RULE.rest ? this.hot + dt : 0;

    if (this.mode === "도움 요청") return this.out;
    if (this.mode === "묻는 중") {
      if (p.t - this.since >= RULE.reply) { this.mode = "도움 요청"; this.emit("답 없음", SAY.help, "위급"); }
      return this.out;
    }
    if (this.mode === "쉬는 중") {
      if (heat !== null && heat < RULE.walk) { this.mode = "가는 중"; this.still = 0; this.emit("회복", SAY.recovered); }
      else if (p.t - this.since >= RULE.recover) this.ask("안 내려오는 심박", SAY.ask);
      return this.out;
    }
    if (this.hot >= RULE.restHold) { this.mode = "쉬는 중"; this.since = p.t; this.hot = 0; this.emit("무리", SAY.rest, "행동"); return this.out; }
    if (this.still >= RULE.stop) { this.still = 0; this.ask("오래 멈춤", SAY.askStop); return this.out; }
    if (this.off || this.blur > 0 || this.away > 0) return this.out;

    this.note(p, heat, dt);
    if (this.s >= this.total - 15) { this.mode = "끝"; this.emit("완주", SAY.done); return this.out; }
    const next = this.legs.find(l => l.from > this.s && l.from - this.s <= RULE.ahead);
    if (next && !this.told.has(next)) {
      this.told.add(next);
      if (next.slope >= RULE.up) this.emit("오르막 앞", heat !== null && heat >= RULE.walk ? SAY.climbHot : SAY.climb, "행동");
      else if (next.slope <= -RULE.down) this.emit("급한 내리막 앞", SAY.drop, "행동");
    }
    this.light();
    return this.out;
  }
  // 위치: 이탈 확인 → 왔던 길 안내 → 복귀 확인
  place(p, dt) {
    if (!this.off && this.s >= this.total - 15) return; // 다 왔으면 더 걸어가도 이탈로 보지 않는다
    if (!(p.acc <= RULE.poor)) {
      const was = this.blur; this.blur += dt;
      if (was < RULE.poorHold && this.blur >= RULE.poorHold) this.emit("위치 흐림", this.off ? SAY.blind : SAY.poor, this.off ? "위급" : "안내");
      return;
    }
    this.blur = 0;
    const here = project(this.line, p, this.s);
    if (!here) return;
    if (!this.off) {
      if (here.d <= RULE.off) {
        this.s = here.s; this.away = 0;
        // 자국은 코스 선에 붙어 있던 마지막 곳부터 남긴다. 그래야 돌아갈 거리를 짧게 말하지 않는다.
        if (here.d <= RULE.on || !this.track.length) { this.track = [{ x: p.x, y: p.y }]; this.gap = here.d; } else this.track.push({ x: p.x, y: p.y });
        return;
      }
      this.away += dt; this.track.push({ x: p.x, y: p.y });
      if (this.away < RULE.offHold) return;
      this.off = true; this.emit("이탈", SAY.off, "행동");
      this.back = measure(this.track.toReversed()); // 지나온 자국을 거꾸로. 길 없는 숲을 가로지르는 직선은 안내하지 않는다
      this.left = this.nearest = this.back.at(-1).s + this.gap;
      const mark = this.back.find(q => q.s >= 20) ?? this.back.at(-1);
      this.emit("길 안내", this.left ? `왔던 길로 ${compass(p, mark)}쪽, 약 ${tens(this.left)}m 돌아가자. 코스에 들어오면 알려 줄게.` : SAY.blind, "행동");
      return;
    }
    if (here.d <= RULE.on) { this.off = false; this.away = 0; this.s = here.s; this.track = [{ x: p.x, y: p.y }]; this.gap = here.d; this.emit("복귀", SAY.backOn); return; }
    const on = project(this.back, p);
    if (!on) return;
    this.left = this.back.at(-1).s - on.s + on.d + this.gap;
    this.nearest = Math.min(this.nearest, this.left);
    if (this.left > this.nearest + 30) { this.nearest = this.left; this.emit("반대 방향", SAY.wrong, "행동"); }
  }
  // 구간별 시간과 심박. 쉬거나 헤맨 시간은 뺀다.
  note(p, heat, dt) {
    if (p.v < 0.2) return;
    const l = this.leg(), k = l.way + l.no, r = this.stats[k] ??= { 구간: l.no, 방향: l.way, 초: 0, 심박합: 0, 심박초: 0, known: l.known };
    r.초 += dt; this.moving += dt;
    if (heat !== null) { r.심박합 += p.hr * dt; r.심박초 += dt; }
  }
  // 해 지기 전에 다녀올 수 있나. 지금까지의 빠르기로 남은 힘든 정도를 걷는다고 본다.
  light() {
    if (this.sunset === null || this.told.has("늦음")) return;
    const cost = (a, b) => this.legs.reduce((t, l) => t + l.effort * Math.max(0, Math.min(b, l.to) - Math.max(a, l.from)) / (l.to - l.from), 0);
    const done = cost(0, this.s);
    if (done < 0.5) return;
    const pace = this.moving / done, room = this.sunset - RULE.dusk * 60 - this.t, ahead = cost(this.s, this.total) * pace;
    if (ahead <= room) return;
    this.told.add("늦음");
    // 돌아가는 길은 오르내림이 뒤집혀 정확히 모른다. 거리로만 견준다.
    if (this.s < this.total - this.s) this.emit("늦음", SAY.late, "행동"); else this.emit("늦음", SAY.lateGo, "행동");
  }
  // 사용자의 대답. kind는 ANSWERS 중 하나. 계속 갈지는 사용자가 정한다.
  reply(kind) {
    this.out = [];
    if (!["묻는 중", "도움 요청"].includes(this.mode)) return this.out;
    if (kind === "ok") { this.mode = "가는 중"; this.hot = this.still = 0; this.emit("대답: 괜찮음", SAY.ok); }
    else if (kind === "tired") { this.mode = "쉬는 중"; this.since = this.t; this.emit("대답: 힘듦", SAY.tired); }
    else if (kind === "hurt") { this.mode = "도움 요청"; this.emit("대답: 아픔", SAY.hurt, "위급"); }
    else if (kind === "lost") { this.mode = "도움 요청"; this.emit("대답: 길 모름", SAY.lost, "위급"); }
    else if (this.mode === "묻는 중") { this.emit("못 알아들음", SAY.unclear, "확인"); } // 기다리는 시간은 늘리지 않는다
    return this.out;
  }
  // 추천 에이전트(맞춤.mjs)가 읽는 기록 모양 그대로다.
  record(코스, 느낌, 조건) {
    return { 코스, 느낌, 조건, 구간별: Object.values(this.stats).filter(r => r.known && r.초 >= 30).map(r => ({ 구간: r.구간, 방향: r.방향, 분: +(r.초 / 60).toFixed(1), ...(r.심박초 && { 심박: Math.round(r.심박합 / r.심박초) }) })) };
  }
}
