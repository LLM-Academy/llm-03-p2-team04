// 시연과 시험에 쓰는 키. 시연 화면(/demo)과 관리자 화면(/admin)이 함께 쓴다.
// 휴대폰 틀(iframe) 안의 앱을 사람처럼 눌러 준다. 서버는 건드리지 않고, 이 브라우저에 남은 기록만 바꾼다.
const MT = ["장산", "황령산", "운봉산", "일광산", "구봉산"], ORDER = [1, 4, 0, 2, 3], PICK = [0, 1, 0, 1, 1], LAST = [3, 3, 2, 3, 3]; // PICK: 높낮이표가 있는 코스, LAST: 마지막 장(운봉산은 세 장)
const SAMPLE = [
  { id: 3, im: 1, nm: "황령산 2번 왕복", d: "2026. 12. 29.", w: "화요일 아침 산길 러닝", km: 3.24, up: 270, t: "58:20", done: true, b: ["b-hwangnyeong", "b-back", "b-walk"] },
  { id: 2, im: 0, nm: "너덜겅 탐방로", d: "2026. 12. 27.", w: "일요일 오전 산길 러닝", km: 5.13, up: 333, t: "1:32:10", done: true, b: ["b-jangsan", "b-first"] },
  { id: 1, im: -1, nm: "우리 집 뒷산", d: "2026. 12. 25.", w: "금요일 오후 자유 달리기", km: 2.1, up: 84, t: "24:10", done: false, b: [] },
];
const wait = ms => new Promise(r => setTimeout(r, ms)), STOP = Symbol("멈춤");
const log = () => { try { return JSON.parse(localStorage.getItem("bussan-log") || "[]"); } catch { return []; } };
const nextTale = () => { const done = log().filter(r => r.done).map(r => r.im); return ORDER.find(i => !done.includes(i)) ?? 1; };

export function demo(frame, tell) {
  const wire = new BroadcastChannel("bussan-admin"); let turn = 0, wipe = 0;
  const run = async (name, job) => {
    try { sessionStorage.setItem("bussan-gps", "off"); } catch {} // 시연은 늘 가상 위치로 한다
    const me = ++turn, live = () => { if (me !== turn) throw STOP; };
    const w = () => frame.contentWindow, path = () => w().bussanPath ?? w().location.pathname, dc = () => w().dc, step = t => { live(); tell(t); };
    const rest = async ms => { await wait(ms); live(); };
    const until = async (ok, ms, what) => { for (const end = Date.now() + ms; ;) { live(); try { if (ok()) return; } catch {} if (Date.now() > end) throw new Error(what); await wait(120); } };
    const go = async page => { live(); try { w().dc = null; } catch {} if (window.bussanGo) window.bussanGo(page); else w().location.href = `/${page}.dc.html`; await until(() => path() === `/${page}.dc.html` && dc()?.state, 15000, "화면이 안 열려요"); await rest(700); };
    const find = text => [...w().document.querySelectorAll("main button,main a")].find(b => b.textContent.trim().startsWith(text) || (b.getAttribute("aria-label") || "").startsWith(text));
    const tap = async (text, ms = 900) => {
      await until(() => find(text), 9000, `'${text}' 버튼이 안 보여요`);
      const b = find(text), r = b.getBoundingClientRect(), dot = w().document.createElement("i");
      dot.style.cssText = `position:fixed;z-index:99;pointer-events:none;left:${r.left + r.width / 2 - 26}px;top:${r.top + r.height / 2 - 26}px;width:52px;height:52px;border-radius:26px;background:#ff8a3d99;border:3px solid #fff;box-sizing:border-box`;
      w().document.body.append(dot); dot.animate([{ transform: "scale(.3)", opacity: 0 }, { opacity: 1, offset: .5 }, { transform: "scale(1.25)", opacity: 0 }], { duration: 650 });
      await rest(420); b.click(); setTimeout(() => dot.remove(), 300); await rest(ms);
    };
    const set = ctl => wire.postMessage({ type: "ctl", ctl }), at = page => until(() => path() === `/${page}.dc.html` && dc()?.state, 15000, "다음 화면이 안 열려요");
    const ran = () => until(() => dc().state.vw, 15000, "달리기가 시작되지 않아요. 통제나 특보가 켜져 있는지 봐 주세요");
    // 출발 준비(가는 길 → 출발점 → 오늘 산 → 조심할 것)를 넘기고 산신에게 인사한다
    const ready = async ms => { await at("AyeonReady"); for (let i = 0; i < 4 && !find("준비 끝"); i++) { await rest(ms); await tap("다음", 400); } await rest(ms); await tap("준비 끝", 300); await at("AyeonRun"); await rest(ms); if (find("응, 출발할게")) await tap("응, 출발할게", 300); };
    // 코스를 골라 달리기까지. 설정은 이번 달리기에만 쓴다
    const begin = async (im, speed) => { await go("AyeonPlan"); dc().setState({ v: "info", im, il: PICK[im], rd: 0 }); await rest(1200); await tap("러닝 시작", 300); await ready(500); await ran(); set({ 배속: speed, 움직임: "달리기", 이탈: false }); };
    const finish = async () => { step("도착할 때까지 달려요"); await until(() => dc().state.vw?.mode === "끝", 120000, "도착하지 못했어요"); await rest(2600); step("도장을 받아요"); await tap("마치기", 300); await at("AyeonDone"); await rest(1800); };
    const last = async () => { step("산에서 돌아와 마지막 장을 들어요"); await tap("마지막 장 듣기", 300); await at("AyeonTale"); await until(() => !dc().state.gr, 9000, "이야기가 안 열려요"); await rest(7000); await tap("다 들었어", 600); step("잠든 산 하나가 깨어났어요"); };
    try { await job({ step, rest, until, go, tap, set, at, ran, ready, begin, finish, last, dc }); if (me === turn && job.end) tell(`${name} · ${job.end}`); }
    catch (e) { if (e !== STOP && me === turn) tell(`${name} · 멈췄어요: ${e.message}`); }
  };
  // 한 산을 처음부터 끝까지: 이야기 → 코스 → 준비 → 달리기 → 도장 → 후기 → 마지막 장. 되풀이해서 보여 줄 수 있게 그 산의 지난 시연 기록만 먼저 지운다
  const whole = async (d, im) => {
    const n = MT[im], end = LAST[im]; localStorage.setItem("bussan-log", JSON.stringify(log().filter(r => !(r.im === im && r.k?.시연))));
    await d.go("AyeonPlan"); d.step(`${n}의 산신을 만나요`); await d.tap(`${n} 이야기와`, 600); await d.until(() => d.dc().state.v === "tale", 9000, "이야기가 안 열려요"); await d.rest(2600);
    d.step("달리기 전에 이야기를 들어요"); for (let i = 0; i < end; i++) await d.tap("다음", 3200);
    if (d.dc().state.p === end) { await d.rest(600); if (!log().some(r => r.done && r.im === im)) { d.step("마지막 장은 산에 있어요"); await d.rest(1200); await d.tap("마지막 장 찾으러 가기", 1800); } else await d.tap("건너뛰기", 1500); }
    d.step("코스를 보고 출발해요"); if (PICK[im]) await d.tap("중급", 1800); await d.tap("러닝 시작", 300); d.step("역에서 가는 길, 오늘 날씨와 통제를 먼저 봐요"); await d.ready(2600); await d.ran(); d.step(`산들이와 ${n}을 달려요 (가상 위치)`); await d.rest(4500); d.set({ 배속: 120 }); await d.finish();
    d.step("오늘 어땠는지 물어봐요"); await d.tap("힘들었어", 2200); await d.last();
  };
  const KEYS = [
    ["1", "처음 켰을 때", async d => { for (const k of ["bussan-met", "bussan-seen"]) { localStorage.removeItem(k); sessionStorage.removeItem(k); } d.step("로고 다음에 산들의 머리카락 속 부산으로 들어가요"); await d.go("AyeonIntro"); }],
    ["2", "이야기 듣기", async d => { const n = MT[nextTale()]; d.step(`${n}을 눌러 산신을 만나요`); await d.go("AyeonPlan"); await d.tap(`${n} 이야기와`, 600); await d.until(() => d.dc().state.v === "tale", 9000, "이야기가 안 열려요"); d.step("그림이 저절로 넘어가요"); await d.until(() => d.dc().state.p === LAST[MT.indexOf(n)], 90000, "이야기가 넘어가지 않아요"); d.step("마지막 장은 산에 다녀와야 열려요"); }],
    ["3", "완주하는 흐름 보기", d => { d.step("아직 끝을 모르는 이야기를 골라요"); return whole(d, nextTale()); }],
    ["4", "완주하고 도장 받기", async d => { d.step("도착 바로 앞에서 시작해요"); await d.begin(nextTale(), 30); await d.rest(900); wire.postMessage({ type: "jump", to: 0.96 }); await d.finish(); d.step("새 도장이에요. '마지막 장 듣기'를 누르면 이야기가 이어져요"); }],
    ["5", "산들과 AI 대화", async d => {
      await d.go("AyeonHome"); d.dc().setState({ open: true }); await d.rest(700); const say = "산길은 처음이야. 평소에 3km쯤 뛰어. 어디가 좋아?"; d.step(`"${say}"라고 물었어요`); d.dc().tell(say); await d.rest(500);
      await d.until(() => !d.dc().state.wm, 90000, "대답이 오지 않아요"); d.step(d.dc().state.ac ? "산들이 코스를 골라 줬어요. 이어서 말을 걸어 보세요" : "대답이 왔어요. 이어서 말을 걸어 보세요");
    }],
    ["6", "자유롭게 같이 달리기", async d => { sessionStorage.removeItem("bussan-course"); await d.go("AyeonFree"); await d.ran(); d.set({ 배속: 10, 움직임: "달리기" }); d.step("코스를 고르지 않아도 산들이 옆에서 달려요 (가상 위치)"); }],
    ["7", "길을 벗어나면", async d => {
      d.step("장산에서 길이 갈라지는 곳까지 가요"); await d.begin(0, 10); await d.rest(800); wire.postMessage({ type: "jump", to: 0.51 }); await d.rest(500); d.set({ 이탈: true, 배속: 10 });
      await d.until(() => d.dc().state.vw.off, 40000, "길을 벗어나지 않았어요"); d.step("벗어난 걸 알아챘어요"); await d.until(() => d.dc().state.vw.detour, 40000, "이어지는 길을 찾지 못했어요"); d.step("이어지는 다른 길을 점선으로 알려 줘요"); await d.rest(5000);
      d.set({ 이탈: false }); await d.until(() => !d.dc().state.vw.off, 60000, "코스로 돌아오지 못했어요"); d.set({ 배속: 1 }); d.step("코스로 돌아왔어요");
    }],
    ["8", "오래 멈추면", async d => { d.step("달리다가 멈춰요"); await d.begin(1, 30); await d.rest(1500); d.set({ 움직임: "멈춤" }); await d.until(() => d.dc().state.sos, 40000, "묻지 않았어요"); d.step("괜찮은지 물어봐요. 대답을 쓰거나 '괜찮아'를 눌러 보세요"); }],
    ["9", "산들 목소리 듣기", async d => { await d.go("AyeonFree"); await d.ran(); d.set({ 움직임: "달리기", 배속: 1 }); await d.rest(300); const S = window.bussanSound; await S?.wake(); d.step("지금 목소리"); S?.play("hello", true); await d.rest(6500); d.step("다른 후보 목소리"); S?.play("hello2", true); await d.rest(6000); d.step("AI로 만든 목소리예요 (Supertonic 3)"); }],
    ["[", "달리는 지도", async d => {
      d.step("새로 그린 지도 위를 달려요"); await d.begin(1, 10); await d.rest(6000); d.step("출발, 약수터, 도착 같은 곳을 그림으로 보여 줘요 (가상 위치)");
    }],
    ["=", "산들에게 질문하기", async d => {
      await d.go("AyeonHome"); d.dc().setState({ open: true, log: [], k: "" }); await d.rest(700); d.step("준비물을 물어봐요"); d.dc().tell("준비물 알려 줘"); await d.rest(3500);
      d.step("코스를 골라 달라고 해요"); d.dc().byPick([0, 3, 2, 0]); await d.rest(600); await d.until(() => !d.dc().state.wm, 90000, "대답이 오지 않아요"); await d.rest(3500);
      d.step("그 코스에 대해 물어봐요"); d.dc().tell("가는 길에 화장실 있어?"); await d.rest(500); await d.until(() => !d.dc().state.wm, 90000, "대답이 오지 않아요"); d.step("팀이 확인한 자료 안에서만 답해요");
    }],
    ["0", "기록 모두 지우기", async d => {
      if (Date.now() - wipe > 5000) { wipe = Date.now(); d.step("한 번 더 누르면 이 브라우저의 기록과 도장이 모두 지워져요"); return; }
      wipe = 0; for (const s of [localStorage, sessionStorage]) for (const k of Object.keys(s)) if (k.startsWith("bussan-") && k !== "bussan-admin") s.removeItem(k);
      await d.go("AyeonRecord"); d.step("모두 지웠어요. 1을 누르면 처음 켠 모습부터 볼 수 있어요");
    }],
    ["-", "보기용 기록 넣기", async d => { const have = log(); localStorage.setItem("bussan-log", JSON.stringify([...have, ...SAMPLE.filter(s => !have.some(r => r.id === s.id))])); await d.go("AyeonRecord"); d.step("지어낸 기록 3개를 넣었어요. 실제로 달린 기록이 아니에요"); }],
    // 산마다 처음부터 끝까지
    ...MT.map((n, im) => ["qwert"[im], n, d => whole(d, im), true]),
  ];
  const press = k => { const f = KEYS.find(x => x[0] === k); if (f) run(f[1], f[2]); };
  const key = e => { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName ?? "")) return; press(e.key); };
  addEventListener("keydown", key); const hook = () => { try { frame.contentWindow.addEventListener("keydown", key); } catch {} }; frame.addEventListener("load", hook); hook();
  return { keys: KEYS.map(([k, t, , mt]) => [k, t, !!mt]), press };
}
// 키판을 그린다
export function pad(box, note, frame, after = () => {}) {
  const d = demo(frame, t => { note.textContent = t; });
  const make = ([k, t]) => { const b = document.createElement("button"), n = document.createElement("kbd"); b.type = "button"; n.textContent = k.toUpperCase(); b.append(n, t); b.onclick = () => { d.press(k); if (k !== "0") after(); }; return b; };
  const row = document.createElement("div"), h = document.createElement("p"); row.className = "mts"; h.textContent = "산별로 처음부터 끝까지 보기"; row.append(h, ...d.keys.filter(x => x[2]).map(make));
  box.replaceChildren(row, ...d.keys.filter(x => !x[2]).map(make));
}
