// 워치 값(심박 · 위치)을 읽어 위험한 때만 알린다. 걷기 · 뛰기 · 쉬기는 이용자가 정한다(동희, 2026-12-28). AI 없이 이 파일만으로 돌아간다(브라우저와 Node 모두). 사용법은 README.md
// 아래 값은 심박 비율 두 개(CDC 구간)를 빼면 모두 임시값이다(가설). 실제 산에서 시험해 고친다.
export const RULE = {
  walk: 0.77, rest: 0.93,    // 최대심박(220-나이 추정)의 비율. CDC의 "격렬한 운동" 구간 77~93%
  restHold: 60,              // 높은 심박이 이만큼(초) 이어지면 한 번 알린다. walk 아래로 내려온 뒤에야 다시 알린다
  recover: 180,              // 멈춘 지 이만큼(초) 지나도 심박이 walk 아래로 안 내려오면 괜찮은지 묻는다
  reply: 60,                 // 물은 뒤 이만큼(초) 답이 없으면 도움 요청 화면으로 간다
  stop: 300,                 // 이만큼(초) 멈춰 있으면 묻는다
  off: 40, offHold: 30,      // 코스 선에서 40m 넘게 벗어난 상태가 30초 이어지면 이탈
  on: 20,                    // 20m 안으로 돌아오면 복귀
  poor: 50, poorHold: 60,    // 위치 오차가 50m를 넘으면 이탈을 판단하지 않는다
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
export const selfHarm = t => /(죽고\s*싶|죽어\s*버리|자살|자해|목숨을\s*끊|스스로\s*목숨|산에서\s*사라지고\s*싶)/.test(t);
export const SELF_HARM_MESSAGE = "많이 힘들구나. 혼자 있지 말고 가까운 사람에게 지금 함께 있어 달라고 해 줘. 당장 자신을 해칠 위험이 있으면 직접 119에 전화해 줘.";
export const danger = t => /어지|가슴|흉통|숨.{0,8}(안|못|막|힘들|차|답답)|쓰러|기절|다쳤|다친|피가|피 나|부러|삐[었끗]|접질|못 걷|못 움직|살려|도와|119|길을?\s*(잃|모르)|어디인지\s*모르|(?:다리|무릎|발목|머리|배|허리)[이가은는]?\s*(?:너무\s*)?(?:아파|아프|통증)/.test(t);
// 위험한 말이 있어도 "안 아파", "다친 건 아니고"처럼 부정하는 말이 함께 있을 때만 AI에 뜻을 묻는다. 숨 이야기와 나머지는 묻지 않고 바로 아픔으로 본다.
export const maybeDenied = t => danger(t) && !/숨|쓰러|기절|살려|도와|119|길을?\s*(잃|모르)|어디인지\s*모르|어지러(?:워|웠|운데|움|워서)|(?:다리|무릎|발목|머리|배|허리|가슴)[이가은는]?\s*(?:너무\s*)?(?:아파|아프|통증)/.test(t) && /안 ?(아프|아파|아픈|다쳤|다친|어지|부러|삐)|않|없|아니|아닌/.test(t);
export const ANSWERS = ["ok", "tired", "quit", "unsafe", "hurt", "lost", "unclear"];

export const SAY = {
  hot: "심박이 많이 높아.",
  ask: "괜찮아? 어지럽거나 가슴이 아프면 바로 멈추고 119에 전화해.",
  askStop: "한참 멈춰 있네. 괜찮아?",
  help: "대답이 없어서 도움 요청 화면을 띄웠어. 움직이기 힘들면 119에 전화해.",
  hurt: "움직이지 말고 119에 전화해. 가까운 이정표 번호를 같이 알려 줘.",
  off: "잠깐, 코스에서 벗어난 것 같아. 우선 멈춰 줘.",
  wrong: "돌아가는 길에서 멀어지고 있어. 멈추고 방향을 다시 보자.",
  detour: (way, m) => `지도에 이어지는 다른 길이 있어. ${way}쪽 길로 약 ${m}m 가면 코스와 다시 만나. 이정표가 다르거나 막혀 있으면 왔던 길로 돌아가 줘.`,
  fork: way => `갈림길이야. ${way}쪽 길이 코스로 이어져. 이정표도 같이 봐 줘.`,
  backOn: "다시 코스로 들어왔어. 페이스 유지 화이팅!",
  blind: "위치가 흐려서 길을 말해 줄 수 없어. 움직이지 말고 이정표를 찾아봐. 길을 모르겠으면 119에 전화해.",
  poor: "위치가 흐려. 갈림길에서는 이정표를 보고 가자.",
  late: (min, back) => `해 지기까지 약 ${min}분 남았어. 여기서는 ${back ? "왔던 길로 돌아가는" : "앞으로 가는"} 쪽이 더 짧아.`,
  ok: "알겠어. 페이스 유지 화이팅!",
  tired: "알겠어. 기다릴게.",
  lost: "움직이지 말고 이정표를 찾아봐. 길을 모르겠으면 119에 전화해.",
  unclear: "잘 못 알아들었어. 괜찮으면 '괜찮아', 아프면 '아파'라고 말해 줘.",
  quit: "그래, 여기까지도 충분해. 길을 모르거나 움직이기 힘들면 119에 전화해. 돌아갈 길과 현장 상황을 먼저 확인해 줘.",
  unsafe: "더 가지 않아도 돼. 길을 모르거나 움직이기 어렵다면 119에 전화해. 돌아갈 길과 현장 상황을 먼저 확인해 줘.",
  check: "아픈 데는 없는 거지?",
  done: "끝까지 다녀왔네, 우리 속도로.",
};

export class Coach {
  // sunset: 출발한 때부터 해 질 때까지 남은 초. 모르면 null. trails: 새길.mjs의 Trails. 없으면 왔던 길로만 안내한다
  constructor({ legs, line, age = null, sunset = null, trails = null }) {
    Object.assign(this, { legs, line, max: maxHeart(age), sunset, trails, goal: null });
    Object.assign(this, { mode: "가는 중", off: false, s: 0, t: null, hot: 0, high: false, still: 0, away: 0, blur: 0, since: 0, told: new Set(), track: [], stats: {}, moving: 0, log: [] });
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
      // 이용자가 쉬겠다고 한 때. 다시 움직이거나 심박이 내려오면 말없이 끝낸다. 언제 갈지는 이용자가 정한다.
      if (p.v >= 0.2 || (heat !== null && heat < RULE.walk)) { this.mode = "가는 중"; this.still = 0; }
      else if (p.t - this.since >= RULE.recover) this.ask("안 내려오는 심박", SAY.ask);
      return this.out;
    }
    if (heat !== null && heat < RULE.walk) this.high = false;
    if (this.hot >= RULE.restHold && !this.high) { this.high = true; this.emit("심박 높음", SAY.hot, "알림"); } // 알리기만 하고 상태는 바꾸지 않는다
    if (this.still >= RULE.recover && heat !== null && heat >= RULE.walk) { this.still = 0; this.ask("안 내려오는 심박", SAY.ask); return this.out; }
    if (this.still >= RULE.stop) { this.still = 0; this.ask("오래 멈춤", SAY.askStop); return this.out; }
    if (this.off || this.blur > 0 || this.away > 0) return this.out;

    this.note(p, heat, dt);
    if (this.s >= this.total - 15) { this.mode = "끝"; this.emit("완주", SAY.done); return this.out; }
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
    this.blur = 0; this.far = Math.max(this.far ?? 0, this.s);
    let here = project(this.line, p, this.s);
    if (!here) return;
    if (this.off && this.goal !== null) { const h = project(this.line, p, this.goal, 100); if (h && h.d <= RULE.on) here = h; } // 새 길은 코스의 더 앞쪽에서 만난다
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
      this.plan(p);
      return;
    }
    if (here.d <= RULE.on) { this.off = false; this.goal = null; this.away = 0; this.s = here.s; this.track = [{ x: p.x, y: p.y }]; this.gap = here.d; this.emit("복귀", SAY.backOn); return; }
    if (this.trails) this.track.push({ x: p.x, y: p.y });
    const on = project(this.back, p);
    if (!on) return;
    this.left = this.back.at(-1).s - on.s + on.d + (this.goal === null ? this.gap : this.joinGap);
    this.nearest = Math.min(this.nearest, this.left);
    if (this.left > this.nearest + 30) { this.nearest = this.left; this.emit("반대 방향", SAY.wrong, "행동"); if (this.trails) this.plan(p); return; }
    // 새 길의 갈림길 25m 앞에서 한 번씩 방향을 말한다
    const fork = this.goal === null ? -1 : this.back.findIndex((q, i) => q.fork && i > this.forked && i < this.back.length - 1 && q.s >= on.s - 5 && q.s - on.s <= 25);
    if (fork > 0) { this.forked = fork; this.emit("갈림길", SAY.fork(compass(this.back[fork], this.back.find(q => q.s >= this.back[fork].s + 15) ?? this.back.at(-1))), "행동"); }
  }
  // 돌아갈 길을 정한다. 지도에 더 짧게 이어지는 길이 있으면 그 길, 없으면 지나온 자국을 거꾸로. 길 없는 숲을 가로지르는 직선은 안내하지 않는다
  plan(p) {
    const back = measure(this.track.toReversed()), left = back.at(-1).s + this.gap;
    const way = left ? this.trails?.find({ p, line: this.line, s: this.s, total: this.total, left }) : null;
    this.back = way ? measure(way.points) : back; this.goal = way?.to ?? null; this.joinGap = way?.gap ?? 0; this.forked = 0;
    this.left = this.nearest = way ? this.back.at(-1).s + way.gap : left;
    const dir = compass(p, this.back.find(q => q.s >= 20) ?? this.back.at(-1));
    this.emit(way ? "새 길 안내" : "길 안내", way ? SAY.detour(dir, tens(this.left)) : this.left ? `왔던 길로 ${dir}쪽, 약 ${tens(this.left)}m 돌아가자. 코스에 들어오면 알려 줄게.` : SAY.blind, "행동");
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
    this.emit("늦음", SAY.late(Math.max(0, Math.round((this.sunset - this.t) / 60)), this.s < this.total - this.s), "알림");
  }
  // 사용자의 대답. kind는 ANSWERS 중 하나. 계속 갈지는 사용자가 정한다.
  reply(kind) {
    this.out = [];
    if (!["묻는 중", "도움 요청"].includes(this.mode)) return this.out;
    if (kind === "ok") { this.mode = "가는 중"; this.hot = this.still = 0; this.emit("대답: 괜찮음", SAY.ok); }
    else if (kind === "tired") { this.mode = "쉬는 중"; this.since = this.t; this.emit("대답: 힘듦", SAY.tired); }
    else if (kind === "quit") { this.mode = "쉬는 중"; this.since = this.t; this.emit("대답: 그만 갈래", SAY.quit); }
    else if (kind === "unsafe") { this.mode = "쉬는 중"; this.since = this.t; this.emit("대답: 상황이 나쁨", SAY.unsafe, "알림"); }
    else if (kind === "hurt") { this.mode = "도움 요청"; this.emit("대답: 아픔", SAY.hurt, "위급"); }
    else if (kind === "lost") { this.mode = "도움 요청"; this.emit("대답: 길 모름", SAY.lost, "위급"); }
    else if (kind === "check") this.emit("다시 확인", SAY.check, "확인"); // 기다리는 시간은 늘리지 않는다
    else if (this.mode === "묻는 중") { this.emit("못 알아들음", SAY.unclear, "확인"); } // 기다리는 시간은 늘리지 않는다
    return this.out;
  }
  // 추천 에이전트(맞춤.mjs)가 읽는 기록 모양 그대로다.
  record(코스, 느낌, 조건) {
    // 심박 숫자는 남기지 않는다. 본인 평균보다 5% 넘게 높았던 구간 하나만 남긴다(동희, 2026-12-28).
    const legs = Object.values(this.stats).filter(r => r.known && r.초 >= 30), hr = legs.filter(r => r.심박초 > 0), avg = r => r.심박합 / r.심박초;
    const mean = hr.reduce((t, r) => t + r.심박합, 0) / (hr.reduce((t, r) => t + r.심박초, 0) || 1), top = hr.toSorted((x, y) => avg(y) - avg(x))[0];
    return { 코스, 느낌, 조건, 구간별: legs.map(r => ({ 구간: r.구간, 방향: r.방향, 분: +(r.초 / 60).toFixed(1) })), 힘든구간: top && avg(top) > mean * 1.05 ? { 구간: top.구간, 방향: top.방향 } : null };
  }
}
