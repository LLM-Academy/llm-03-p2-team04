// 부싼 시작 화면: 산들이 다섯 산을 한 번에 이어 달린다.
// 순서는 실제 경도 순(동 → 서)이고, 오르막 모양은 "앱용코스/5개산 구간안내 앱전용.csv"의 출발점~가장 높은 곳이다(높이는 추정값).
// 질문은 donghee/brand/story/줄글이야기_261228_V0.1.md의 "달리기 전 질문"을 옮겼다(일광산만 줄임).
"use strict";
window.BussanOpening = (() => {
  const W = 390, HH = 844, FOOT = 262, BASE = 606, PX = .95;
  const A = 170, C = 830, P = 330, D = 390, T = A + C + P + D, LEAD = 700;
  const M = [
    { n: "일광산", c: "일광산 2번", q: "벼락은 왜 일광산 쪽으로\n떨어졌을까?", pic: "/_blob/c588a9258c047ee660a382bba1810a02", w: 104, fx: "번쩍",
      h: [[0, 48], [1.88, 200], [2.74, 323], [2.96, 372]] },
    { n: "운봉산", c: "운봉산 둘레길", q: "구름은 왜 선녀가 올 때마다\n봉우리를 가렸을까?", pic: "/_blob/10d2e2ca92ef91ba99b22d27eee9cc1c", w: 142, fx: "뿅",
      h: [[0, 49], [1.9, 190], [2.1, 151], [2.7, 166], [3.28, 66], [4.36, 135], [4.84, 260]] },
    { n: "장산", c: "너덜겅 탐방로", q: "매일 오던 천녀가\n왜 그날만 늦었을까?", pic: "/_blob/d653682868d598dd564f88a083b01e81", w: 176, fx: "짹",
      h: [[0, 174], [.48, 281], [.78, 279], [1.46, 345], [1.8, 313], [2.36, 383], [2.7, 389]] },
    { n: "황령산", c: "황령산 2번", q: "동짓날 밤에 꺼진 불,\n누가 다시 켰을까?", pic: "/_blob/bfbc78b45282705070c4b552c31a7cdd", w: 112, fx: "화르르",
      h: [[0, 45], [.26, 101], [.46, 105], [.98, 206], [1.26, 193], [1.62, 223], [2.24, 393]] },
    { n: "구봉산", c: "엄광산 3번", q: "봉수대는 왜 다른 산에서\n이사를 왔을까?", pic: "/_blob/a658a6a534eae9e45ea670413f90e1af", w: 196, fx: "쿵",
      h: [[0, 137], [.5, 221], [.7, 249], [3.08, 425], [3.5, 502]] },
  ];
  const LOGO = "/_blob/1eea16c83d6d3849036454279c516f4a";
  const END = 4 * T + A + C + 70;                       // 구봉산 꼭대기에서 멈춘다
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
  const rnd = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const lin = (h, k) => { for (let i = 1; i < h.length; i++) if (k <= h[i][0]) return mix(h[i - 1][1], h[i][1], (k - h[i - 1][0]) / (h[i][0] - h[i - 1][0])); return h[h.length - 1][1]; };
  // 표에 있는 높이(m). 글자로 보여 줄 때는 이 값을, 땅을 그릴 때는 부드럽게 다듬은 값을 쓴다
  const metre = s => {
    const i = clamp(Math.floor(s / T), 0, 4), u = s - i * T, m = M[i], top = m.h[m.h.length - 1];
    if (u <= A) return m.h[0][1]; if (u <= A + C) return lin(m.h, (u - A) / C * top[0]); if (u <= A + C + P || i === 4) return top[1];
    return mix(top[1], M[i + 1].h[0][1], ease((u - A - C - P) / D));
  };
  const STEP = 5, N = Math.ceil((5 * T + LEAD * 2) / STEP);
  const blur = (a, r) => { const o = new Float32Array(a.length); let sum = 0; const g = i => a[clamp(i, 0, a.length - 1)]; for (let i = -r; i <= r; i++) sum += g(i); for (let i = 0; i < a.length; i++) { o[i] = sum / (2 * r + 1); sum += g(i + r + 1) - g(i - r); } return o; };
  let raw = new Float32Array(N); for (let i = 0; i < N; i++) raw[i] = metre(i * STEP - LEAD) * PX;
  const land = blur(blur(raw, 9), 9), cam = blur(blur(raw, 34), 34);
  const at = (a, s) => { const x = clamp((s + LEAD) / STEP, 0, N - 1.001), i = x | 0; return mix(a[i], a[i + 1], x - i); };
  const ground = s => at(land, s) + Math.sin(s * .021) * 3 + Math.sin(s * .047 + 1) * 1.6;

  // 시간대: [어디서(산 번호 기준), 하늘 위, 하늘 가운데, 지평선, 바다, 먼 산, 가운데 산, 가까운 산, 땅 위, 땅 아래, 길, 안개, 물들임(곱하기)]
  const KEY = [
    [0, "#5d86a8", "#f0b9a0", "#ffe2b0", "#7fb0b8", "#93a9b4", "#5f8f8a", "#3f7a66", "#4c8a5a", "#173f39", "#f0cf9c", "#ffe9d2", "#ffe6d6"],
    [.62, "#6fb2cf", "#ffd9a8", "#fff0c4", "#72b9c4", "#9bbcc0", "#69a48f", "#458b67", "#5fa35c", "#1b4d3e", "#f6dba9", "#fff3dc", "#fff4e2"],
    [1.62, "#86c5dc", "#cfe9ea", "#f5f7ea", "#86c6cf", "#a9cdd0", "#7db79f", "#4f9b74", "#68ad62", "#1c5344", "#f7e2b8", "#ffffff", "#fbfffb"],
    [2.62, "#3f9fd0", "#9ad6e6", "#e6f5ea", "#2f9fb8", "#86bcc8", "#5caa8c", "#398a62", "#58a555", "#164c3d", "#f8dfae", "#f4fcfa", "#ffffff"],
    [3.1, "#4d8fc0", "#c9d3cf", "#ffdca6", "#4f9cad", "#8aa9b4", "#5f9382", "#3c7c5e", "#5c9650", "#17453a", "#f4cf98", "#ffeccf", "#fff0dc"],
    [3.62, "#4a4f86", "#ec8a6c", "#ffc27a", "#a8707c", "#8d6f8e", "#5f5a72", "#3f5a58", "#56743f", "#17352f", "#eeb27a", "#ffc9a0", "#ffd2b4"],
    [4.2, "#141f45", "#39427a", "#a26a82", "#2f3c66", "#3d4672", "#2b3f5a", "#1f3f46", "#2f5a48", "#0b2428", "#b99a86", "#6f78a6", "#9fa6d0"],
    [4.62, "#0b1736", "#1d3160", "#3f5a8c", "#1d3a62", "#2b4169", "#203a54", "#173640", "#2a5647", "#081d22", "#a9a08f", "#7f95c2", "#96a5d4"],
  ].map(k => [k[0], ...k.slice(1).map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)))]);
  const tone = p => { let i = 1; while (i < KEY.length - 1 && KEY[i][0] < p) i++; const a = KEY[i - 1], b = KEY[i], t = ease(clamp((p - a[0]) / (b[0] - a[0]))); return a.slice(1).map((c, j) => c.map((v, k) => Math.round(mix(v, b[j + 1][k], t)))); };
  const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`, blend = (a, b, t) => a.map((v, i) => Math.round(mix(v, b[i], t)));

  const css = `
  .bo{position:fixed;left:0;top:0;width:390px;height:844px;z-index:30;overflow:hidden;background:#f0b9a0;color:#fff;font-family:'Noto Sans KR','Malgun Gothic',sans-serif;letter-spacing:-.4px;touch-action:none;user-select:none;-webkit-user-select:none;transition:opacity .65s}
  .bo.out{opacity:0;pointer-events:none}
  .bo canvas{position:absolute;left:0;top:0;width:390px;height:844px;display:block}
  .bo button{font:inherit;letter-spacing:inherit;border:0;margin:0;padding:0;cursor:pointer;color:inherit;background:none}
  .bo button:focus-visible{outline:3px solid #ffe08a;outline-offset:3px}
  .bo .hit{position:absolute;inset:0;width:100%;height:100%}.bo .hit:focus-visible{outline-offset:-6px}
  .bo .bar{position:absolute;left:0;top:0;width:390px;height:40px;pointer-events:none;font-size:15px;font-weight:700}
  .bo .bar span{position:absolute;left:28px;top:12px;line-height:22px}.bo .bar svg{position:absolute;left:314px;top:16px}
  .bo .skip{position:absolute;left:292px;top:44px;width:82px;height:44px;border-radius:22px;background:#fffffff0;color:#173844;font-size:15px;font-weight:700}
  .bo .t{position:absolute;pointer-events:none;margin:0;transition:opacity .4s,transform .5s cubic-bezier(.2,.8,.3,1);text-shadow:0 1px 14px #0a2f3a59}
  .bo .bar,.bo .name,.bo .alt,.bo .q,.bo .sub{transition:opacity .4s,transform .5s cubic-bezier(.2,.8,.3,1),color .5s}
  .bo.day .bar,.bo.day .name,.bo.day .alt,.bo.day .q,.bo.day .sub{color:#0c3b45;text-shadow:0 0 16px #ffffffb3}
  .bo .hide{opacity:0;transform:translateY(12px)}
  .bo .name{left:26px;top:96px;font:400 60px/1.05 Jua,'Noto Sans KR',sans-serif;letter-spacing:-1px}
  .bo .alt{left:28px;top:164px;font-size:16px;line-height:24px;font-weight:700}
  .bo .alt b{font:400 24px/24px Jua,sans-serif;letter-spacing:0;font-variant-numeric:tabular-nums}
  .bo .q{left:26px;top:206px;width:340px;font:400 27px/38px Jua,'Noto Sans KR',sans-serif;letter-spacing:0;white-space:pre-line;word-break:keep-all}
  .bo .logo{left:42px;top:112px;width:306px;height:157px;object-fit:contain;filter:drop-shadow(0 6px 16px #0a2f3a55)}
  .bo .sub{left:20px;top:280px;width:350px;text-align:center;font:400 25px/35px Jua,'Noto Sans KR',sans-serif;letter-spacing:0;white-space:pre-line}
  .bo .tap{left:20px;top:716px;width:350px;text-align:center;font:400 28px/40px Jua,'Noto Sans KR',sans-serif;letter-spacing:0;animation:boTap 1.5s ease-in-out infinite}
  @keyframes boTap{50%{transform:translateY(-7px)}}
  .bo .go{position:absolute;left:16px;top:760px;width:358px;height:60px;border-radius:30px;background:#fff;color:#173844;font-size:20px;font-weight:700;transition:opacity .5s .3s,transform .5s .3s}
  .bo .nav{position:absolute;left:16px;top:742px;width:358px;height:80px;transition:opacity .4s}
  .bo .nav svg{position:absolute;left:0;top:0;width:358px;height:44px;overflow:visible;pointer-events:none}
  .bo .nav button{position:absolute;top:0;width:71.6px;height:80px;padding-top:50px;font-size:14px;font-weight:700;opacity:.72;transition:opacity .3s}.bo .nav button.now{opacity:1}
  .bo .off{opacity:0;visibility:hidden;pointer-events:none}
  @media(prefers-reduced-motion:reduce){.bo,.bo *{transition:none!important;animation:none!important}}`;

  // opt: mode "full" | "hello", locked(소리가 아직 막혔나), calm(움직임 줄이기), unlock(), fx(이름), sound(이름), onEnd()
  function mount(opt = {}) {
    const calm = !!opt.calm, hello = opt.mode === "hello", el = document.createElement("div"); el.className = "bo"; el.setAttribute("role", "region"); el.setAttribute("aria-label", "부싼 시작 화면");
    // 아래 산 모양 띠: 서쪽(구봉산)이 왼쪽, 동쪽(일광산)이 오른쪽. 화면 속 달리는 방향과 같다
    const SX = 358 / (5 * T), nx = s => 358 - clamp(s, 0, 5 * T) * SX, ny = s => 40 - at(land, s) * .073;
    let line = ""; for (let s = 0; s <= 5 * T; s += 20) line += `${line ? "L" : "M"}${nx(s).toFixed(1)} ${ny(s).toFixed(1)}`;
    el.innerHTML = `<style>${css}</style><canvas aria-hidden="true"></canvas><button class="hit" type="button" aria-label="눌러서 출발하기"></button>
      <div class="bar" aria-hidden="true"><span>9:41</span><svg width="52" height="14" viewBox="0 0 52 14"><g fill="currentColor"><rect y="8" width="3" height="5" rx="1"/><rect x="5" y="5" width="3" height="8" rx="1"/><rect x="10" y="2" width="3" height="11" rx="1"/><rect x="22" y="2" width="25" height="11" rx="3.5"/><rect x="48.5" y="5.5" width="2" height="4" rx="1"/></g></svg></div>
      <img class="t logo" src="${LOGO}" alt="부싼"><p class="t sub hide"></p><p class="t tap">톡 누르면 출발!</p>
      <h1 class="t name hide"></h1><p class="t alt hide"></p><p class="t q hide" aria-live="polite"></p>
      <div class="nav off"><svg viewBox="0 0 358 44" aria-hidden="true"><path d="${line}" fill="none" stroke="#ffffff66" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path class="done" d="${line}" pathLength="1" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="1 1" stroke-dashoffset="1"/><circle r="6" fill="#ff8a3d" stroke="#fff" stroke-width="2.5"/></svg>${M.map((m, i) => `<button type="button" data-i="${i}" style="left:${(4 - i) * 71.6}px">${m.n}</button>`).join("")}</div>
      <button class="skip off" type="button">건너뛰기</button><button class="go off" type="button">같이 가자</button>`;
    document.body.append(el);
    const $ = q => el.querySelector(q), cv = $("canvas"), g = cv.getContext("2d"); let R = Math.min(2, Math.max(1.5, (window.devicePixelRatio || 1))); cv.width = W * R; cv.height = HH * R; let slow = 0;
    const show = (q, v, k = "hide") => $(q).classList.toggle(k, !v), pics = {};
    for (const s of M.map(m => m.pic)) { const i = new Image(); i.src = s; pics[s] = i; }

    // ---- 미리 그려 두는 것: 소나무, 종이결 ----
    const pine = [0, 1, 2].map(v => { const c = document.createElement("canvas"); c.width = 240; c.height = 300; const x = c.getContext("2d"); x.scale(2, 2);
      x.strokeStyle = "#6d4630"; x.lineCap = "round"; x.lineWidth = 7; x.beginPath(); x.moveTo(60, 147); x.quadraticCurveTo(50 + v * 9, 108, 61, 62); x.stroke(); x.strokeStyle = "#956345"; x.lineWidth = 2; x.beginPath(); x.moveTo(58, 145); x.quadraticCurveTo(48 + v * 9, 108, 59, 66); x.stroke();
      x.strokeStyle = "#6d4630"; x.lineWidth = 4; x.beginPath(); x.moveTo(57 + v * 3, 100); x.lineTo(32 + v * 24, 82); x.stroke();
      for (const [a, b, r, q] of [[32 + v * 26, 82, 25, 11], [62, 64, 43, 17], [54 + v * 6, 43, 34, 15], [61, 25, 22, 12]]) { const y = x.createLinearGradient(0, b - q, 0, b + q); y.addColorStop(0, "#7fb14e"); y.addColorStop(.5, "#3f7d3f"); y.addColorStop(1, "#1d4a34"); x.fillStyle = y; x.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.PI * 2, k = 1 + .07 * Math.sin(t * 7 + v + a); x.lineTo(a + Math.cos(t) * r * k, b + Math.sin(t) * q * (Math.sin(t) > 0 ? .7 : 1) * k); } x.fill();
        x.strokeStyle = "#a9cf6a66"; x.lineWidth = 1.2; for (let i = -2; i <= 2; i++) { x.beginPath(); x.ellipse(a + i * r * .3, b + 1, r * .22, q * .6, 0, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); } }
      return c; });
    const grain = (() => { const c = document.createElement("canvas"); c.width = c.height = 160; const x = c.getContext("2d"), d = x.createImageData(160, 160); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 15; } x.putImageData(d, 0, 0); return g.createPattern(c, "repeat"); })();

    // ---- 산 한 겹: 면을 칠하고, 산들 머리카락처럼 능선을 따라 결을 넣는다 ----
    const ridge = (f, top, low, hi, n, gap, a, wd = 1.3, end = HH) => {
      const ys = []; let hiY = 999; for (let x = -10; x <= W + 10; x += 8) { const y = f(x); ys.push(y); hiY = Math.min(hiY, y); }
      const path = (o, k) => { for (let i = 0; i < ys.length; i++) { const y = mix(ys[i], hiY + 130, 1 - k) + o; i ? g.lineTo(i * 8 - 10, y) : g.moveTo(-10, y); } };
      g.beginPath(); path(0, 1); g.lineTo(W + 10, end); g.lineTo(-10, end); g.closePath(); const q = g.createLinearGradient(0, hiY, 0, hiY + 250); q.addColorStop(0, rgb(top)); q.addColorStop(1, rgb(low)); g.fillStyle = q; g.fill();
      if (!n) return; g.save(); g.clip(); g.lineWidth = wd;
      for (let j = 0; j < n; j++) { g.beginPath(); path(4 + j * gap + (j % 3) * 2, 1 - j / n * .55); g.strokeStyle = rgb(j % 3 === 1 ? low : hi, a * (1 - j / n * .8)); g.stroke(); }
      g.restore();
    };
    const wave = (sd, amp) => u => (Math.sin(u * .0061 + sd) * .5 + Math.sin(u * .0137 + sd * 2.3) * .3 + Math.sin(u * .031 + sd * 4.1) * .11) * amp;
    const far = wave(2.1, 46), mid = wave(4.4, 66), near = wave(.7, 54);
    const cloud = (x, y, k, c, a) => { g.fillStyle = rgb(c, a); g.beginPath(); for (const [dx, dy, r] of [[-46, 4, 17], [-22, -7, 25], [8, -14, 31], [37, -3, 23], [58, 6, 14]]) { g.moveTo(x + (dx + r) * k, y + dy * k); g.arc(x + dx * k, y + dy * k, r * k, 0, 7); } g.rect(x - 46 * k, y + 2 * k, 104 * k, 19 * k); g.fill(); };
    const fog = (y, h, c, a) => { const q = g.createLinearGradient(0, y - h, 0, y + h); q.addColorStop(0, rgb(c, 0)); q.addColorStop(.5, rgb(c, a)); q.addColorStop(1, rgb(c, 0)); g.fillStyle = q; g.fillRect(0, y - h, W, h * 2); };

    // ---- 산마다 멀리 보이는 것 ----
    const seen = (i, y, x, c, night, t, land_) => {
      const ink = rgb(c);
      if (i === 0 || i === 4) for (let b = 0; b < 3; b++) { const X = x - 90 + b * 95 + Math.sin(t * .3 + b) * 6, Y = y + 13 + b * 10, k = .7 + b * .2; g.fillStyle = ink; g.beginPath(); g.moveTo(X - 20 * k, Y); g.lineTo(X + 20 * k, Y); g.lineTo(X + 13 * k, Y + 8 * k); g.lineTo(X - 14 * k, Y + 8 * k); g.fill(); g.fillRect(X - 6 * k, Y - 10 * k, 11 * k, 10 * k); g.fillRect(X + 8 * k, Y - 17 * k, 1.6, 17 * k); if (night > .2) { g.fillStyle = `rgba(255,214,130,${night})`; g.fillRect(X - 3 * k, Y - 7 * k, 4, 3); } }
      if (i === 2 || i === 4) { g.fillStyle = rgb(land_); g.beginPath(); g.ellipse(x + 4, y + 13, 190, 11, 0, 0, 7); g.fill(); }
      if (i === 2 || i === 4) for (let b = 0; b < 17; b++) { const w = 9 + rnd(b) * 7, h = (i === 2 ? 26 : 12) + rnd(b + 40) * (i === 2 ? 48 : 22), X = x - 150 + b * 18; g.fillStyle = ink; g.beginPath(); g.roundRect(X, y - h + 6, w, h + 8, 2.5); g.fill(); g.fillStyle = night > .3 ? `rgba(255,218,140,${night * .9})` : "rgba(255,255,255,.4)"; for (let k = 0; k < h / 8 - 1; k++) if (rnd(b * 9 + k) > .4) g.fillRect(X + 2.5 + rnd(b + k) * (w - 7), y - h + 11 + k * 8, 2.4, 2.4); }
      if (i === 3) { const L = x - 190, y0 = y + 14; g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.moveTo(L - 60, y0); g.lineTo(L + 440, y0); g.stroke(); g.lineWidth = 5; for (const X of [L + 110, L + 270]) { g.beginPath(); g.moveTo(X, y0 + 14); g.lineTo(X, y0 - 58); g.stroke(); } g.lineWidth = 1.6; g.beginPath(); g.moveTo(L - 20, y0); g.quadraticCurveTo(L + 60, y0 - 12, L + 110, y0 - 56); g.quadraticCurveTo(L + 190, y0 + 44, L + 270, y0 - 56); g.quadraticCurveTo(L + 320, y0 - 12, L + 400, y0); g.stroke();
        g.lineWidth = .8; g.beginPath(); for (let k = 0; k < 17; k++) { const X = L + 115 + k * 9.4, u = (X - L - 110) / 160, Y = y0 - 56 * (1 - u) ** 2 + 88 * u * (1 - u) - 56 * u * u; g.moveTo(X, Math.min(Y, y0)); g.lineTo(X, y0); } g.stroke(); g.fillStyle = "rgba(255,226,150,.95)"; for (let k = 0; k < 24; k++) g.fillRect(L - 10 + k * 17, y0 - 3, 2.4, 2.4); }
    };

    let S = calm ? END : 0, v = 0, phase = opt.locked || calm ? "wait" : "run", step = 0, last = 0, clock = 0, hold = 0, drag = null, jump = null, cur = -1, topped = -1, dead = false, fin = false, gone = 0, greet = 0;
    if (calm) phase = "run";
    const gull = [[.2, 364, .9], [.7, 372, .7], [.45, 360, .55]];
    function draw() {
      const p = S / T, c = tone(p), [s0, s1, s2, sea, r1, r2, r3, g1, g2, road, mist, tint] = c, night = clamp((p - 3.75) / .6), hc = at(cam, S), rise = hc * .3, t = clock;
      g.setTransform(R, 0, 0, R, 0, 0);
      const hz = 372 + rise * .22; let q = g.createLinearGradient(0, 0, 0, hz); q.addColorStop(0, rgb(s0)); q.addColorStop(.62, rgb(s1)); q.addColorStop(1, rgb(s2)); g.fillStyle = q; g.fillRect(0, 0, W, HH);
      if (night > 0) for (let i = 0; i < 70; i++) { const a = night * (.45 + .5 * Math.sin(t * 1.4 + i * 2.1)); if (a > 0) { g.fillStyle = `rgba(255,246,214,${a})`; g.beginPath(); g.arc(rnd(i) * W, rnd(i + 99) * 330, .7 + rnd(i + 7) * 1.1, 0, 7); g.fill(); } }
      // 해는 동쪽에서 떠서 서쪽으로 지고, 달이 이어받는다
      const orb = (x, y, r, a, b, k) => { if (k <= 0) return; g.globalAlpha = k; const o = g.createRadialGradient(x, y, r * .6, x, y, r * 4.4); o.addColorStop(0, b); o.addColorStop(1, b.slice(0, 7) + "00"); g.fillStyle = o; g.fillRect(x - r * 5, y - r * 5, r * 10, r * 10); g.fillStyle = a; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; };
      const d = clamp((p + .1) / 3.95), sx = mix(326, 66, d), sy = hz + 26 - Math.sin(d * Math.PI) * 318; orb(sx, sy, 31, p > 3.2 || p < .4 ? "#fff0c0" : "#fffbe6", p > 3.1 ? "#ffb06a99" : "#fff0b499", clamp((4.02 - p) * 5));
      orb(306, mix(300, 142, ease(night)), 25, "#fdf3d0", "#b9c8ff55", night);
      const cl = blend(mist, [255, 255, 255], .35 * (1 - night)); for (let i = 0; i < 5; i++) { const k = .55 + rnd(i + 3) * .6, X = ((rnd(i) * 620 + S * (.03 + i * .008) + t * 3) % 620) - 110; cloud(X, 84 + i * 47 + rise * .12, k, cl, (.72 - night * .5) * (i % 2 ? .7 : 1)); }
      // 바다
      q = g.createLinearGradient(0, hz, 0, hz + 170); q.addColorStop(0, rgb(blend(sea, s2, .45))); q.addColorStop(.35, rgb(sea)); q.addColorStop(1, rgb(blend(sea, r3, .5))); g.fillStyle = q; g.fillRect(0, hz, W, HH - hz);
      const gx = night > .5 ? 306 : sx; for (let i = 0; i < 26; i++) { const Y = hz + 4 + i * 4.2, w = (8 + i * 1.5) * (.5 + .5 * Math.sin(t * 1.7 + i * 1.9)); g.fillStyle = rgb(blend(s2, [255, 250, 225], .6), .5 - i * .014); g.fillRect(gx - w + Math.sin(i * 5) * 9, Y, w * 2, 1.7); }
      // 먼 산 → 풍경 → 가운데 산 → 가까운 산. 높이 오를수록 아래로 가라앉아 바다가 넓게 보인다
      const par = (f, k, b) => x => b - f((FOOT - x) + S * k + 900 * k);
      ridge(par(u => Math.max(-14, far(u) * 1.1), .1, hz + 4), r1, blend(r1, mist, .5), mist, 0, 0, 0, 1, hz + 7);
      for (let i = 0; i < 5; i++) { const a = clamp(1.5 - Math.abs(p - i - .6) * 2.6); if (a > 0) { g.globalAlpha = a; seen(i, hz + 10 + rise * .1, 195 + (p - i - .6) * 260, i === 3 ? blend(r1, [40, 34, 70], .45) : i === 2 ? blend(r1, [255, 255, 255], .55) : blend(r1, [20, 40, 60], .4), night, t, blend(r2, mist, .15)); g.globalAlpha = 1; } }
      fog(hz + 96 + rise * .42, 40, mist, .5);
      ridge(par(mid, .24, hz + 92 + rise * .42), r2, blend(r2, mist, .32), blend(r2, [255, 255, 235], .5), 11, 11, .32);
      fog(hz + 146 + rise * .5, 50, mist, .5 - night * .15);
      const nf = par(near, .5, hz + 172 + rise * .62); ridge(nf, r3, blend(r3, g2, .45), blend(r3, [240, 255, 190], .5), 14, 10, .34);
      for (let i = Math.floor((S * .5 - 260) / 46); i < (S * .5 + 330) / 46; i++) { if (rnd(i + 5) < .35) continue; const x = FOOT - (i * 46 + rnd(i) * 30 - S * .5), k = .2 + rnd(i + 31) * .13, y = nf(x) + 5; g.drawImage(pine[(i % 3 + 3) % 3], x - 60 * k * 2, y - 147 * k * 2, 240 * k, 300 * k); }
      fog(hz + 236 + rise * .55, 60, mist, .36 - night * .1);

      // 달리는 산
      const gy = x => BASE + hc - ground(S + FOOT - x) , tree = (i, back) => { const s = i * 74 + rnd(i + 60) * 44, x = FOOT - (s - S); if (x < -110 || x > W + 110) return; const u = ((s % T) + T) % T; if (s < 60 || u > A + C - 60 && u < A + C + P + 10 || s > 5 * T - D) return; const k = (back ? .36 : .5) + rnd(i + 12) * .2; g.drawImage(pine[(i % 3 + 3) % 3], x - 60 * k * 2, gy(x) + (back ? 9 : 6) - 147 * k * 2, 240 * k, 300 * k); };
      const i0 = Math.floor((S - 260) / 74), i1 = Math.ceil((S + 400) / 74);
      for (let i = i0; i < i1; i++) if (rnd(i * 3 + 1) > .42) tree(i, true);
      ridge(gy, g1, g2, blend(g1, [226, 240, 140], .55), 22, 13, .42, 1.8);
      // 길: 능선 위에 얹힌 흙길
      const band = (o, w, col) => { g.beginPath(); for (let x = -10; x <= W + 10; x += 6) x < -5 ? g.moveTo(x, gy(x) + o) : g.lineTo(x, gy(x) + o); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
      band(13, 25, rgb(blend(road, g2, .5))); band(10, 21, rgb(road)); band(3, 3, rgb(blend(road, [255, 255, 240], .5), .8));
      for (let i = Math.floor((S - 160) / 23); i < (S + 300) / 23; i++) { const x = FOOT - (i * 23 + rnd(i) * 14 - S); g.fillStyle = rgb(blend(road, g2, .42), .6); g.beginPath(); g.ellipse(x, gy(x) + 7 + rnd(i + 8) * 10, 1.6 + rnd(i + 2) * 2.4, 1.4, 0, 0, 7); g.fill(); }
      for (let i = Math.floor((S - 160) / 31); i < (S + 300) / 31; i++) { const x = FOOT - (i * 31 + rnd(i + 70) * 22 - S), y = gy(x) + 24; g.strokeStyle = rgb(blend(g1, [235, 245, 150], .3)); g.lineWidth = 2; g.lineCap = "round"; g.beginPath(); for (const a of [-4, 0, 4]) { g.moveTo(x + a * .5, y); g.quadraticCurveTo(x + a, y - 5, x + a * 1.7, y - 8 - rnd(i) * 4); } g.stroke(); }
      g.globalCompositeOperation = "multiply"; q = g.createLinearGradient(0, hz - 10, 0, hz + 60); q.addColorStop(0, "#fff"); q.addColorStop(1, rgb(tint)); g.fillStyle = q; g.fillRect(0, 0, W, HH); g.globalCompositeOperation = "source-over";

      // 출발 팻말과 산에 사는 친구
      for (let i = 0; i < 5; i++) {
        const x = FOOT - (i * T + 78 - S); if (x > -60 && x < W + 60) { const y = gy(x) + 4; g.strokeStyle = "#7a4d30"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 52); g.stroke(); g.fillStyle = "#a96f43"; g.beginPath(); g.moveTo(x + 27, y - 66); g.lineTo(x - 23, y - 66); g.lineTo(x - 35, y - 52); g.lineTo(x - 23, y - 38); g.lineTo(x + 27, y - 38); g.closePath(); g.fill(); g.strokeStyle = "#c78d5c"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 20, y - 61); g.lineTo(x + 24, y - 61); g.stroke(); g.fillStyle = "#fff6e2"; g.font = "400 17px Jua,'Noto Sans KR',sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("출발", x - 1, y - 51); }
        const m = M[i], im = pics[m.pic], sc = i * T + A + C + 232, X = FOOT - (sc - S); if (!im.naturalWidth || X < -130 || X > W + 130) continue;
        const near_ = clamp((S - i * T - A - C + 130) / 110), k = calm ? 1 : near_ < 1 ? 1 - Math.cos(near_ * 7) * Math.exp(-near_ * 4.2) * (1 - near_) : 1, w = m.w, h = w * im.naturalHeight / im.naturalWidth, y = gy(X) + 10; if (k <= .02) continue;
        g.fillStyle = "rgba(8,34,34,.26)"; g.beginPath(); g.ellipse(X, y - 2, w * .42, 6, 0, 0, 7); g.fill();
        if (i === 3 || i === 4) { const o = g.createRadialGradient(X, y - h * .6, 8, X, y - h * .6, 120); o.addColorStop(0, "rgba(255,190,96,.5)"); o.addColorStop(1, "rgba(255,170,80,0)"); g.fillStyle = o; g.fillRect(X - 120, y - h * .6 - 120, 240, 240); }
        g.save(); g.translate(X, y); g.scale(k * (1 + Math.sin(t * 2.4) * .012), k * (1 - Math.sin(t * 2.4) * .016)); g.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight * .94, -w / 2, -h * .955, w, h * .94); g.restore();
      }
      // 산들: 발이 길에 닿고, 비탈만큼 몸이 기운다
      const y = gy(FOOT) + 7, sl = Math.atan2(gy(FOOT - 26) - gy(FOOT + 26), -52), lean = clamp(Math.atan(Math.tan(sl)), -.5, .5) * .5;
      g.save(); g.translate(FOOT, y); g.rotate(clamp(Math.atan2(gy(FOOT + 26) - gy(FOOT - 26), 52), -.6, .6)); g.fillStyle = "rgba(8,34,34,.28)"; g.beginPath(); g.ellipse(-4, 1, 46, 5.5, 0, 0, 7); g.fill(); g.restore();
      if (v > 120) for (let i = 0; i < 4; i++) { const a = (t * 1.9 + i * .25) % 1; g.fillStyle = rgb(blend(road, [255, 255, 255], .4), .55 * (1 - a)); g.beginPath(); g.arc(FOOT + 34 + a * 46 + i * 3, gy(FOOT + 34 + a * 46) - 2 - a * 15, 3 + a * 8, 0, 7); g.fill(); }
      g.save(); g.translate(FOOT, y - 1); g.rotate(lean); g.imageSmoothingQuality = "high"; SandeulRunner.draw(g, calm ? .02 : step, .236, t); g.restore();
      // 산과 산 사이는 구름바다를 지난다
      const u = p < 4.9 ? S - Math.floor(p) * T : 0, w = p >= 4 ? 0 : Math.sin(clamp((u - A - C - P + 60) / (D + 150)) * Math.PI) + (p > .5 && u < 90 ? Math.sin(clamp((u + D + P + 0) / (D + P + 90)) * Math.PI) * .25 : 0);
      if (w > .01) { for (let i = 0; i < 7; i++) { const X = ((i * 97 + S * 1.25) % 680) - 130; cloud(X, 650 + (i % 3) * 46 - w * 74, 1.5 + (i % 3) * .45, mist, Math.min(1, w) * .92); } fog(760, 180, mist, w * .7); }
      q = g.createLinearGradient(0, 650, 0, HH); q.addColorStop(0, rgb(g2, 0)); q.addColorStop(1, rgb(blend(g2, [0, 0, 0], .25), .85)); g.fillStyle = q; g.fillRect(0, 650, W, HH - 650);
      g.strokeStyle = rgb(night > .4 ? [214, 224, 255] : [255, 255, 255], .85); g.lineWidth = 2; for (const [a, b, z] of gull) { const X = W + 40 - ((a * 500 + t * 17 * z + S * .07) % 480), Y = b + Math.sin(t + a * 9) * 7, f = Math.sin(t * 5 + a * 20) * 4 * z; g.beginPath(); g.moveTo(X - 11 * z, Y - f); g.quadraticCurveTo(X - 5 * z, Y - 6 * z, X, Y); g.quadraticCurveTo(X + 5 * z, Y - 6 * z, X + 11 * z, Y - f); g.stroke(); }
      g.fillStyle = grain; g.globalCompositeOperation = "overlay"; g.fillRect(0, 0, W, HH); g.globalCompositeOperation = "source-over";
    }
    function words() {
      const wait = phase === "wait", i = clamp(Math.floor((S + 60) / T), 0, 4), u = S - i * T, up = u > A + C - 70 && u < A + C + P + 20, end = fin && !hello;
      show(".logo", wait || end); show(".tap", wait); $(".tap").style.visibility = wait ? "" : "hidden";
      show(".sub", end || hello && !wait); if (!$(".sub").textContent) $(".sub").textContent = hello ? "오늘도 같이 달리자!" : "산마다 이야기가 하나씩 살아.\n어느 산부터 깨울까?";
      el.classList.toggle("day", !wait && !end && S > (hello ? 0 : .16) * T && S < 3.13 * T);
      const on = !wait && !end && !hello && u < A + C + P + 70; for (const q of [".name", ".alt"]) show(q, on); show(".q", on && up);
      if (cur !== i) { cur = i; $(".name").textContent = M[i].n; $(".q").textContent = M[i].q; el.querySelectorAll(".nav button").forEach((b, k) => { b.classList.toggle("now", k === i); b.toggleAttribute("aria-current", k === i); }); }
      const h = Math.round(metre(Math.max(S, i * T))); const a = up ? `코스에서 가장 높은 곳, 약 <b>${h}m</b>` : u < A ? `${M[i].c} 출발, 약 <b>${h}m</b>` : `${M[i].c}, 약 <b>${h}m</b>`; if ($(".alt").dataset.a !== a) { $(".alt").dataset.a = a; $(".alt").innerHTML = a; }
      show(".nav", !wait && !hello && !end, "off"); show(".skip", !wait && !end, "off"); show(".go", end, "off"); $(".go").style.opacity = "";
      $(".done").setAttribute("stroke-dashoffset", 1 - clamp(S / (5 * T))); $("circle").setAttribute("cx", nx(S)); $("circle").setAttribute("cy", ny(S));
      if (up && topped !== i && phase === "run") { topped = i; if (!calm && !hello) opt.fx?.(M[i].fx); }
    }
    function tick(now) {
      if (dead) return; const dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now; clock += dt;
      // 느린 휴대폰에서는 그림을 조금 거칠게 해서 끊김을 줄인다
      slow = dt > .03 ? slow + 1 : Math.max(0, slow - 1); if (slow > 25 && R > 1) { R = Math.max(1, R - .5); cv.width = W * R; cv.height = HH * R; slow = 0; }
      if (phase === "run" && !calm) {
        const u = S - clamp(Math.floor(S / T), 0, 4) * T, top = u > A + C - 20 && u < A + C + 110;
        if (jump !== null) { const d = jump - S; S += d * Math.min(1, dt * 5.5); v = Math.min(700, Math.abs(d) * 5); if (Math.abs(d) < 3) { jump = null; v = 200; } }
        else if (!drag && now > hold) { const want = S >= END - 1 ? 0 : top ? 54 : u > A + C ? 740 : 640; v += (want - v) * Math.min(1, dt * (want < v ? 9 : 5)); S = Math.min(END, S + v * dt); }
        if (S >= END - 1 && !fin && !hello) { gone += dt; if (gone > 1) { fin = true; opt.fx?.("별"); } } else if (S < END - 40) { fin = false; gone = 0; }
        if (hello) { greet += dt; if (greet > 2.7) finish(); }
      }
      if (calm) fin = true; step += dt * (phase === "wait" ? 1.35 : clamp(v / 330, 1.35, 1.9)); /* 1초에 몇 바퀴(왼발+오른발) */ draw(); words(); if (!calm || !el.dataset.ok || clock < 1.5) requestAnimationFrame(tick); el.dataset.ok = 1;
    }
    let over = false;
    function finish() { if (over) return; over = true; opt.onEnd?.(); el.classList.add("out"); setTimeout(() => { dead = true; removeEventListener("keydown", key); el.remove(); }, calm ? 0 : 680); }
    const start = async () => { phase = "run"; try { await opt.unlock?.(); } catch {} opt.sound?.("logo"); };
    const next = () => { const i = Math.floor(S / T), u = S - i * T; jump = null; if (i >= 4 && u > A + C - 80) { S = END; gone = 9; return; } jump = u < A + C - 80 ? i * T + A + C - 10 : (i + 1) * T + 40; };
    // 끌면 앞뒤로 움직이고, 톡 누르면 다음으로 간다
    const hit = $(".hit"); let moved = false;
    hit.addEventListener("pointerdown", e => { moved = false; if (phase === "run" && !calm && !hello) { drag = { x: e.clientX, y: e.clientY, s: S }; hit.setPointerCapture(e.pointerId); } });
    hit.addEventListener("pointermove", e => { if (!drag) return; const d = (e.clientX - drag.x) + (drag.y - e.clientY); if (Math.abs(d) > 8) { moved = true; jump = null; S = clamp(drag.s + d * 3, 0, END); v = 200; } });
    const drop = () => { if (drag && moved) hold = performance.now() + 700; drag = null; }; hit.addEventListener("pointerup", drop); hit.addEventListener("pointercancel", drop);
    hit.addEventListener("click", () => { if (moved) { moved = false; return; } if (phase === "wait") { hit.setAttribute("aria-label", "다음으로"); start(); } else if (hello) finish(); else if (!calm && !fin) next(); });
    el.addEventListener("wheel", e => { e.preventDefault(); if (phase !== "run" || calm || hello) return; jump = null; S = clamp(S + e.deltaY * 1.1, 0, END); hold = performance.now() + 500; v = 200; }, { passive: false });
    el.querySelectorAll(".nav button").forEach(b => b.addEventListener("click", () => { jump = b.dataset.i * T + 40; }));
    $(".skip").addEventListener("click", finish); $(".go").addEventListener("click", finish);
    const key = e => { if (e.key === "Escape") finish(); }; addEventListener("keydown", key);
    if (!opt.locked && !calm) start();
    // 글꼴이 늦게 와도 팻말 글자가 바뀌지 않게 미리 부른다
    try { document.fonts?.load("17px Jua", "출발"); } catch {}
    words(); requestAnimationFrame(tick);
    return { el, finish, seek: s => { phase = "run"; S = s; hold = performance.now() + 1e9; jump = null; }, get S() { return S; }, T, END };
  }
  return { mount };
})();
