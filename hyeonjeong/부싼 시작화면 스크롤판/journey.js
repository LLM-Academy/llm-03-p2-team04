// 부싼 시작 화면 스크롤판: 손으로 밀면 산들이 다섯 산을 오른다. 되감으면 거꾸로 간다.
// 화면의 모든 자리는 진행값 p(0~1) 하나로 정해진다. 자동 달리기도 p를 조금씩 늘릴 뿐이다.
// 산 순서와 높이는 "앱용코스/5개산 구간안내 앱전용.csv"(높이는 추정값), 질문은 donghee/brand/story/줄글이야기_261228_V0.1.md에서 온 값으로, 기존 시작 화면과 같다.
"use strict";
window.BussanOpening = (() => {
  const W = 390, HH = 844, TAU = Math.PI * 2;
  // h: [출발점부터 거리 km, 높이 m]
  const M = [
    { n: "일광산", c: "일광산 2번", q: "벼락은 왜 일광산 쪽으로\n떨어졌을까?", pic: "/_blob/c588a9258c047ee660a382bba1810a02", w: 84, fx: "번쩍", h: [[0, 48], [1.88, 200], [2.74, 323], [2.96, 372]] },
    { n: "운봉산", c: "운봉산 둘레길", q: "구름은 왜 선녀가 올 때마다\n봉우리를 가렸을까?", pic: "/_blob/10d2e2ca92ef91ba99b22d27eee9cc1c", w: 112, fx: "뿅", h: [[0, 49], [1.9, 190], [2.1, 151], [2.7, 166], [3.28, 66], [4.36, 135], [4.84, 260]] },
    { n: "장산", c: "너덜겅 탐방로", q: "매일 오던 천녀가\n왜 그날만 늦었을까?", pic: "/_blob/d653682868d598dd564f88a083b01e81", w: 132, fx: "짹", h: [[0, 174], [.48, 281], [.78, 279], [1.46, 345], [1.8, 313], [2.36, 383], [2.7, 389]] },
    { n: "황령산", c: "황령산 2번", q: "동짓날 밤에 꺼진 불,\n누가 다시 켰을까?", pic: "/_blob/bfbc78b45282705070c4b552c31a7cdd", w: 92, fx: "화르르", h: [[0, 45], [.26, 101], [.46, 105], [.98, 206], [1.26, 193], [1.62, 223], [2.24, 393]] },
    { n: "구봉산", c: "엄광산 3번", q: "봉수대는 왜 다른 산에서\n이사를 왔을까?", pic: "/_blob/a658a6a534eae9e45ea670413f90e1af", w: 140, fx: "쿵", h: [[0, 137], [.5, 221], [.7, 249], [3.08, 425], [3.5, 502]] },
  ];
  const LOGO = "/_blob/1eea16c83d6d3849036454279c516f4a";
  const CUT = [0, .22, .4, .58, .76, 1], HALF = .028, RIDE = 26;   // 산이 바뀌는 때, 바뀌는 시간의 절반, 끝까지 자동으로 가는 초
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, seg = (x, a, b) => clamp((x - a) / (b - a)), ease = t => t * t * (3 - 2 * t);
  const rnd = i => { const x = Math.sin(i * 91.7 + 4.3) * 24634.634; return x - Math.floor(x); };
  const from = i => i ? CUT[i] - HALF : 0, to = i => i < 4 ? CUT[i + 1] + HALF : 1;
  const RUN = [[.15, .62], [.2, .62], [.2, .62], [.2, .62], [.18, .66]];              // 장면 안에서 달리는 구간
  const climb = (i, p) => seg((p - from(i)) / (to(i) - from(i)), ...RUN[i]);
  const when = (i, k) => mix(from(i), to(i), mix(RUN[i][0], RUN[i][1], k));
  const STOPS = [0, ...M.map((m, i) => i < 4 ? mix(from(i), to(i), .7) : .9), 1];
  const metre = (i, k) => { const h = M[i].h, d = clamp(k) * h[h.length - 1][0]; for (let j = 1; j < h.length; j++) if (d <= h[j][0]) return mix(h[j - 1][1], h[j][1], (d - h[j - 1][0]) / (h[j][0] - h[j - 1][0])); return h[h.length - 1][1]; };
  // 땅 모양: 높이 표를 부드럽게 다듬는다. 출발 앞과 꼭대기 뒤는 편평하게 이어진다
  const N = 200, land = M.map((m, i) => { let a = Array.from({ length: N + 1 }, (_, j) => metre(i, (j / N) * 1.6 - .3) - m.h[0][1]); for (let r = 0; r < 3; r++) a = a.map((_, j) => { let s = 0; for (let d = -4; d <= 4; d++) s += a[clamp(j + d, 0, N)]; return s / 9; }); return a; });
  const height = (i, k) => { const x = clamp((k + .3) / 1.6) * N, j = Math.min(N - 1, x | 0); return mix(land[i][j], land[i][j + 1], x - j); };

  // 산마다 하늘 색: 해돋이, 맑은 아침, 한낮, 노을, 밤. 기존 시작 화면의 색을 그대로 쓴다
  const TONE = [
    ["#5d86a8", "#f0b9a0", "#ffe2b0", "#7fb0b8", "#93a9b4", "#5f8f8a", "#3f7a66", "#4c8a5a", "#173f39", "#f0cf9c", "#ffe9d2"],
    ["#86c5dc", "#cfe9ea", "#f5f7ea", "#86c6cf", "#a9cdd0", "#7db79f", "#4f9b74", "#68ad62", "#1c5344", "#f7e2b8", "#ffffff"],
    ["#3f9fd0", "#9ad6e6", "#e6f5ea", "#2f9fb8", "#86bcc8", "#5caa8c", "#398a62", "#58a555", "#164c3d", "#f8dfae", "#f4fcfa"],
    ["#4a4f86", "#ec8a6c", "#ffc27a", "#a8707c", "#8d6f8e", "#5f5a72", "#3f5a58", "#56743f", "#17352f", "#eeb27a", "#ffc9a0"],
    ["#0b1736", "#1d3160", "#3f5a8c", "#1d3a62", "#2b4169", "#203a54", "#173640", "#2a5647", "#081d22", "#a9a08f", "#7f95c2"],
  ].map(r => r.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))));
  const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`, blend = (a, b, t) => a.map((v, i) => Math.round(mix(v, b[i], t)));

  const css = `
  .bo{position:fixed;left:0;top:0;width:390px;height:844px;z-index:30;overflow:hidden;background:#f0b9a0;color:#fff;font-family:'Noto Sans KR','Malgun Gothic',sans-serif;letter-spacing:-.4px;touch-action:none;user-select:none;-webkit-user-select:none;transition:opacity .65s}
  .bo.out{opacity:0;pointer-events:none}
  .bo canvas{position:absolute;left:0;top:0;width:390px;height:844px;display:block}
  .bo button{font:inherit;letter-spacing:inherit;border:0;margin:0;padding:0;cursor:pointer;color:inherit;background:none}
  .bo button:focus-visible{outline:3px solid #ffe08a;outline-offset:3px}
  .bo .hit{position:absolute;inset:0;width:100%;height:100%}.bo .hit:focus-visible{outline-offset:-6px}
  .bo .t{position:absolute;margin:0;pointer-events:none;text-shadow:0 1px 14px #0a2f3a80}
  .bo.day .name,.bo.day .alt,.bo.day .q{color:#0c3b45;text-shadow:0 0 16px #ffffffb3}
  .bo .name{left:26px;top:96px;font:400 60px/1.05 Jua,'Noto Sans KR',sans-serif;letter-spacing:-1px}
  .bo .alt{left:28px;top:164px;font-size:16px;line-height:24px;font-weight:700}
  .bo .alt b{font:400 24px/24px Jua,sans-serif;letter-spacing:0;font-variant-numeric:tabular-nums}
  .bo .q{left:26px;top:206px;width:340px;font:400 27px/38px Jua,'Noto Sans KR',sans-serif;letter-spacing:0;white-space:pre-line;word-break:keep-all}
  .bo .logo{left:42px;top:112px;width:306px;height:157px;object-fit:contain;filter:drop-shadow(0 6px 16px #0a2f3a55)}
  .bo .sub{left:20px;top:284px;width:350px;text-align:center;font:400 25px/35px Jua,'Noto Sans KR',sans-serif;letter-spacing:0;white-space:pre-line}
  .bo .tap{left:20px;top:738px;width:350px;text-align:center;font:400 26px/36px Jua,'Noto Sans KR',sans-serif;letter-spacing:0}
  .bo .tap i{display:block;width:14px;height:14px;margin:0 auto 6px;border:solid #fff;border-width:4px 0 0 4px;transform:rotate(45deg);animation:boUp 1.5s ease-in-out infinite}
  @keyframes boUp{50%{transform:translateY(-8px) rotate(45deg)}}
  .bo .nav{filter:drop-shadow(0 1px 5px #0a2f3acc)}
  .bo .pill{box-shadow:0 2px 10px #0a2f3a33;position:absolute;height:44px;border-radius:22px;background:#fffffff0;color:#173844;font-size:15px;font-weight:700}
  .bo .skip{left:292px;top:44px;width:82px}.bo .run{left:282px;top:688px;width:92px}
  .bo .go{position:absolute;left:16px;top:760px;width:358px;height:60px;border-radius:30px;background:#fff;color:#173844;font-size:20px;font-weight:700}
  .bo .nav{position:absolute;left:16px;top:742px;width:358px;height:80px}
  .bo .nav i{position:absolute;left:0;top:22px;width:358px;height:4px;border-radius:2px;background:#ffffff59}
  .bo .nav i+i{background:#fff;transform-origin:100% 50%}
  .bo .nav button{position:absolute;top:0;width:71.6px;height:80px;padding-top:44px;font-size:14px;font-weight:700;opacity:.75}
  .bo .nav button::before{content:"";position:absolute;left:28.8px;top:17px;width:14px;height:14px;border-radius:7px;background:#fff}
  .bo .nav button.now{opacity:1}.bo .nav button.now::before{background:#ff8a3d;box-shadow:0 0 0 3px #fff}
  .bo .off{visibility:hidden;pointer-events:none}
  @media(prefers-reduced-motion:reduce){.bo,.bo *{transition:none!important;animation:none!important}}`;

  // opt: mode "full" | "hello", locked(먼저 눌러야 하나), calm(움직임 줄이기), host, unlock(), fx(이름), sound(이름), onEnd()
  function mount(opt = {}) {
    const calm = !!opt.calm, hello = opt.mode === "hello", el = document.createElement("div");
    el.className = "bo"; el.setAttribute("role", "region"); el.setAttribute("aria-label", "부싼 시작 화면");
    // 이름표는 서쪽(구봉산)이 왼쪽, 동쪽(일광산)이 오른쪽이다. 산들이 달리는 방향과 같다
    el.innerHTML = `<style>${css}<\/style><canvas aria-hidden="true"><\/canvas><button class="hit" type="button" aria-label="출발하기"><\/button>
      <img class="t logo" src="${LOGO}" alt="부싼" draggable="false"><p class="t sub"><\/p><p class="t tap"><i><\/i>${calm ? "톡 누르면 다음 산으로" : "위로 밀면 산들이 달려요"}<\/p>
      <h1 class="t name"><\/h1><p class="t alt"><\/p><p class="t q" aria-live="polite"><\/p>
      <div class="nav"><i><\/i><i class="done"><\/i>${M.map((m, i) => `<button type="button" data-i="${i}" style="left:${(4 - i) * 71.6}px">${m.n}<\/button>`).join("")}<\/div>
      <button class="pill run" type="button">달리기<\/button><button class="pill skip" type="button">건너뛰기<\/button><button class="go" type="button">같이 가자<\/button>`;
    (opt.host || document.body).append(el);
    const $ = q => el.querySelector(q), E = Object.fromEntries(["logo", "sub", "tap", "name", "alt", "q", "nav", "done", "run", "skip", "go", "hit"].map(k => [k, $("." + k)])), tabs = [...el.querySelectorAll(".nav button")];
    const cv = $("canvas"), g = cv.getContext("2d"); let R = clamp(window.devicePixelRatio || 1, 1.5, 2), slow = 0; const size = () => { cv.width = W * R; cv.height = HH * R; }; size();
    cv.addEventListener("contextrestored", () => { frozen = ""; });
    const pics = M.map(m => { const i = new Image(); i.src = m.pic; return i; });

    /* ── 그림 조각 ── */
    const vgrad = (y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((x, i) => q.addColorStop(i / (c.length - 1), x)); return q; };
    const glow = (x, y, r, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rgb(c, a)); q.addColorStop(1, rgb(c, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
    const disc = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    const cloud = (x, y, k, c, a) => { g.fillStyle = rgb(c, a); g.beginPath(); for (const [dx, dy, r] of [[-52, 5, 16], [-28, -8, 24], [6, -17, 33], [38, -5, 24], [62, 7, 13]]) { g.moveTo(x + (dx + r) * k, y + dy * k); g.arc(x + dx * k, y + dy * k, r * k, 0, TAU); } g.rect(x - 52 * k, y, 114 * k, 20 * k); g.fill(); };
    const pine = (x, y, k, leaf, bark) => {
      g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = rgb(bark); g.lineCap = "round"; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(-13, -50, 3, -118); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(-5, -56); g.lineTo(-32, -78); g.stroke();
      for (const [a, b, r, h] of [[-32, -80, 27, 12], [6, -96, 46, 18], [-4, -120, 35, 16], [4, -140, 21, 12]]) { g.fillStyle = rgb(blend(leaf, [8, 40, 36], .4)); g.beginPath(); g.ellipse(a, b + 4, r, h, 0, 0, TAU); g.fill(); g.fillStyle = rgb(leaf); g.beginPath(); g.ellipse(a, b, r, h * .8, 0, 0, TAU); g.fill(); g.fillStyle = rgb(blend(leaf, [226, 240, 140], .3)); g.beginPath(); g.ellipse(a - r * .15, b - h * .3, r * .6, h * .3, 0, 0, TAU); g.fill(); }
      g.restore();
    };
    // 산 한 겹과 능선을 따라 흐르는 결
    const ridge = (f, top, low, line, n) => {
      const ys = []; for (let x = -12; x <= W + 12; x += 8) ys.push(f(x)); const hi = Math.min(...ys);
      const trace = o => ys.forEach((y, j) => g[j ? "lineTo" : "moveTo"](j * 8 - 12, y + o));
      g.save(); g.beginPath(); trace(0); g.lineTo(W + 12, HH); g.lineTo(-12, HH); g.closePath(); g.fillStyle = vgrad(hi, hi + 260, rgb(top), rgb(low)); g.fill(); g.clip(); g.lineWidth = 1.5;
      for (let j = 0; j < n; j++) { const s = 1 - j / n; g.beginPath(); ys.forEach((y, x) => g[x ? "lineTo" : "moveTo"](x * 8 - 12, mix(hi + 110, y, .35 + .65 * s) + 6 + j * 13)); g.strokeStyle = rgb(line, .34 * s); g.stroke(); }
      g.restore();
    };
    const hills = (sd, a) => x => (Math.sin(x * .0085 + sd) * .55 + Math.sin(x * .019 + sd * 2.7) * .3 + Math.sin(x * .043 + sd * 5.1) * .1) * a;
    // 멀리 보이는 것: 배, 마을, 광안대교
    const boats = (x, y, c, lit) => { for (let b = 0; b < 3; b++) { const X = x + b * 74, Y = y + b * 11, k = .7 + b * .2; g.fillStyle = rgb(c); g.beginPath(); g.moveTo(X - 19 * k, Y); g.lineTo(X + 19 * k, Y); g.lineTo(X + 12 * k, Y + 8 * k); g.lineTo(X - 13 * k, Y + 8 * k); g.fill(); g.fillRect(X - 6 * k, Y - 9 * k, 11 * k, 9 * k); g.fillRect(X + 8 * k, Y - 16 * k, 1.6, 16 * k); if (lit) { g.fillStyle = "#ffd682"; g.fillRect(X - 3 * k, Y - 6 * k, 4, 3); } } };
    const town = (x, y, c, lit, tallest) => { for (let b = 0; b < 16; b++) { const w = 10 + rnd(b) * 7, h = 12 + rnd(b + 40) * tallest, X = x + b * 18; g.fillStyle = rgb(c); g.fillRect(X, y - h, w, h + 14); g.fillStyle = lit ? "rgba(255,218,140,.85)" : "rgba(255,255,255,.45)"; for (let k = 0; k < h / 8 - 1; k++) if (rnd(b * 9 + k) > .4) g.fillRect(X + 2.5 + rnd(b + k) * (w - 7), y - h + 5 + k * 8, 2.4, 2.4); } };
    const bridge = (x, y, c) => { g.strokeStyle = rgb(c); g.lineWidth = 3; g.beginPath(); g.moveTo(x - 90, y); g.lineTo(x + 420, y); g.stroke(); for (const X of [x + 80, x + 240]) { g.lineWidth = 5; g.beginPath(); g.moveTo(X, y + 14); g.lineTo(X, y - 58); g.stroke(); } g.lineWidth = 1; const rope = (a, b, d) => { const f = u => y - 56 + d * 4 * u * (1 - u); g.beginPath(); for (let u = 0; u <= 1.001; u += .05) { const X = mix(a, b, u); g.moveTo(X, y); g.lineTo(X, f(u)); g.lineTo(mix(a, b, u + .05), f(Math.min(1, u + .05))); } g.stroke(); }; rope(x + 80, x + 240, 46); rope(x - 80, x + 80, 46); rope(x + 240, x + 400, 46); g.fillStyle = "#ffe296"; for (let k = 0; k < 24; k++) g.fillRect(x - 80 + k * 20, y - 3, 2.4, 2.4); };

    /* ── 산 하나 = 포스터 한 장. k: 얼마나 올랐나(0~1), u: 장면 안의 때 ── */
    const SPAN = 640, FLOOR = 664, UP = .6;                         // 코스 전체 폭, 출발점 높이, 1m가 몇 점인가
    function place(i, k, u) {                                        // 산들은 오른쪽에서 왼쪽 위로 화면을 가로지른다
      const sx = mix(316, Math.max(176, M[i].w + 62), ease(k)) + (1 - seg(u, 0, RUN[i][0])) * (i ? 40 : 0), lift = height(i, k) * UP * .42, pan = sx + k * SPAN;
      const X = q => pan - q * SPAN, Q = x => (pan - x) / SPAN, Y = q => FLOOR - height(i, q) * UP + lift;
      return { sx, lift, pan, X, Q, Y };
    }
    function scene(i, p, t) {
      const u = (p - from(i)) / (to(i) - from(i)), k = climb(i, p), c = TONE[i], [s0, s1, s2, sea, r1, r2, r3, g1, g2, road, mist] = c, night = i === 4, L = place(i, k, u), hz = 392 + L.lift * .3, near = (u - .5) * 60;
      g.fillStyle = vgrad(0, hz, rgb(s0), rgb(blend(s0, s1, .6)), rgb(s1), rgb(s2)); g.fillRect(0, 0, W, HH);
      if (night) for (let j = 0; j < 80; j++) { g.fillStyle = `rgba(255,246,214,${.5 + .4 * Math.sin(t * 1.4 + j * 2.1)})`; disc((rnd(j) * 430 + near * .1 + 430) % 430 - 20, rnd(j + 99) * 350, .7 + rnd(j + 7)); }
      // 해와 달
      const [ox, oy, or, oc, og] = [[318, hz - mix(4, 84, u), 38, "#fff0c0", [255, 208, 140]], [300, 262, 27, "#fffbe6", [255, 246, 200]], [212, 318, 27, "#ffffff", [255, 250, 210]], [92, hz - mix(76, 14, u), 44, "#fff0c0", [255, 160, 96]], [326, 384, 24, "#fdf3d0", [170, 190, 255]]][i];
      glow(ox, oy, or * 4.6, og, .7); g.fillStyle = oc; if (!night) disc(ox, oy, or); else { g.beginPath(); g.arc(ox, oy, or, -1.9, 1.5); g.quadraticCurveTo(ox + or * .75, oy - 2, ox + Math.cos(-1.9) * or, oy + Math.sin(-1.9) * or); g.fill(); }
      const cc = night ? [70, 92, 140] : blend(mist, [255, 255, 255], .4);
      for (let j = 0; j < (i === 1 ? 7 : 4); j++) cloud(((rnd(j + i * 9) * 560 + near * (1 + j * .3) + t * 3 + 600) % 600) - 100, (i === 1 ? 300 : 316) + (j % 4) * 26, .5 + rnd(j + 3) * .55, cc, night ? .4 : .72);
      // 바다와 윤슬
      g.fillStyle = vgrad(hz, hz + 190, rgb(blend(sea, s2, .5)), rgb(sea), rgb(blend(sea, r3, .5))); g.fillRect(0, hz, W, HH - hz);
      for (let j = 0; j < 22; j++) { const w = (9 + j * 1.6) * (.55 + .45 * Math.sin(t * 1.7 + j * 1.9)); g.fillStyle = rgb(blend(s2, [255, 250, 225], .6), .55 - j * .02); g.fillRect(ox - w + Math.sin(j * 5) * 9, hz + 4 + j * 4.4, w * 2, 1.8); }
      ridge(x => hz + 6 - Math.max(-12, hills(i * 1.7 + 2, 42)(x - near * .4)), r1, blend(r1, mist, .5), mist, 0); g.fillStyle = rgb(sea, i === 1 ? .2 : .55); g.fillRect(0, hz + 9, W, 60);
      const ink = blend(r1, i === 2 ? [255, 255, 255] : [24, 34, 64], i === 2 ? .6 : .45);
      if (i === 0) boats(60 + near * .8, hz + 22, ink); if (i === 2) town(40 + near * .8, hz + 12, ink, false, 58); if (i === 3) bridge(20 + near * .8, hz + 16, ink); if (night) { town(40 + near * .8, hz + 10, ink, true, 26); boats(130 + near, hz + 26, ink, true); }
      ridge(x => hz + 76 - hills(i * 2.3 + 4, 38)(x - near * 1.6), r2, blend(r2, mist, .35), blend(r2, [255, 255, 235], .5), 8);
      if (i === 1) for (let j = 0; j < 5; j++) cloud(((j * 118 + near * 3 + t * 5 + 700) % 590) - 100, hz + 92 + (j % 2) * 22, 1.05, mist, .8);   // 운봉산은 구름이 허리를 감는다
      ridge(x => hz + 134 - hills(i * 3.1 + 1, 34)(x - near * 2.6), r3, blend(r3, g2, .45), blend(r3, [240, 255, 190], .5), 10);

      // 오르는 산
      const gy = x => L.Y(L.Q(x)), leaf = blend(g1, [20, 74, 54], .35), bark = night ? [58, 50, 52] : [109, 70, 48];
      for (let j = -3; j < 15; j++) { const q = j * .1 + rnd(j + i * 20 + 9) * .07; if (q > .84 && q < 1.12 || rnd(j * 3 + i) < .25) continue; const x = L.X(q); if (x > -60 && x < W + 60) pine(x, gy(x) + 12, .42 + rnd(j + i * 7 + 30) * .3, leaf, bark); }
      ridge(gy, g1, g2, blend(g1, [226, 240, 140], .55), 17);
      const band = (o, w, col) => { g.beginPath(); for (let x = -12; x <= W + 12; x += 6) g[x < -6 ? "moveTo" : "lineTo"](x, gy(x) + o); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
      band(11, 21, rgb(blend(road, g2, .5))); band(8, 17, rgb(road)); band(3, 2.5, rgb(blend(road, [255, 255, 240], .5), .8));
      for (let j = -14; j < 62; j++) { const x = L.X(j / 46 + rnd(j + 50) * .015); if (x < -10 || x > W + 10) continue; g.fillStyle = rgb(blend(road, g2, .4), .6); g.beginPath(); g.ellipse(x, gy(x) + 7 + rnd(j + 80) * 8, 1.5 + rnd(j + 90) * 2.2, 1.3, 0, 0, TAU); g.fill(); }
      if (i === 2) for (let j = 0; j < 46; j++) { const x = L.X(.2 + rnd(j + 200) * .75), r = 7 + rnd(j + 260) * 12, y = gy(x) + 40 + rnd(j + 230) * 100; g.fillStyle = rgb(blend([146, 160, 158], g2, rnd(j) * .35)); g.beginPath(); for (let a = 0; a < 7; a++) g.lineTo(x + Math.cos(a / 7 * TAU) * r * (.8 + rnd(j + a) * .4), y + Math.sin(a / 7 * TAU) * r * .7); g.fill(); g.fillStyle = "#ffffff38"; g.beginPath(); g.ellipse(x - r * .15, y - r * .3, r * .5, r * .16, -.2, 0, TAU); g.fill(); }   // 장산 너덜겅의 돌
      // 출발 팻말
      { const x = L.X(-.075), y = gy(x) + 4; if (x < W + 50) { g.fillStyle = "#7a4d30"; g.fillRect(x - 3, y - 52, 6, 54); g.fillStyle = "#a96f43"; g.beginPath(); for (const [a, b] of [[27, -66], [-23, -66], [-35, -52], [-23, -38], [27, -38]]) g.lineTo(x + a, y + b); g.fill(); g.fillStyle = "#fff6e2"; g.font = "400 17px Jua,'Noto Sans KR',sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("출발", x - 1, y - 51); } }
      // 꼭대기에 사는 친구: 다가가면 통통 튀며 나타난다
      const pk = summit(i, L), im = pics[i], a = seg(k, .8, 1), pop = calm ? +(a > .5) : a < 1 ? 1 - Math.cos(a * 7) * Math.exp(-a * 4.2) * (1 - a) : 1;
      if (im.naturalWidth && pop > .02) { const w = M[i].w, h = w * im.naturalHeight / im.naturalWidth; g.fillStyle = "rgba(8,34,34,.26)"; g.beginPath(); g.ellipse(pk.x, pk.y - 2, w * .42 * pop, 5, 0, 0, TAU); g.fill(); if (i > 2) glow(pk.x, pk.y - h * .5, 120, [255, 184, 92], .5 * pop); g.save(); g.translate(pk.x, pk.y); g.scale(pop * (1 + Math.sin(t * 2.4) * .012), pop * (1 - Math.sin(t * 2.4) * .016)); g.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight * .94, -w / 2, -h * .95, w, h * .94); g.restore(); }
      // 산들: 걸음도 올라간 만큼 정해져서, 되감으면 다리도 거꾸로 움직인다
      const y = gy(L.sx) + 7, tilt = Math.atan2(gy(L.sx + 26) - gy(L.sx - 26), 52);
      g.save(); g.translate(L.sx, y); g.rotate(clamp(tilt, -.6, .6)); g.fillStyle = "rgba(8,34,34,.28)"; g.beginPath(); g.ellipse(-3, 1, 38, 5, 0, 0, TAU); g.fill(); g.restore();
      if (k > .02 && k < .98) for (let j = 0; j < 4; j++) { const b = (k * 16 + j * .25) % 1, x = L.sx + 28 + b * 40; g.fillStyle = rgb(blend(road, [255, 255, 255], .4), .5 * (1 - b)); disc(x, gy(x) - 2 - b * 13, 3 + b * 7); }
      g.save(); g.translate(L.sx, y - 1); g.rotate(clamp(tilt, -.5, .5) * .5); g.imageSmoothingQuality = "high"; SandeulRunner.draw(g, k * 8 + .02, .2, calm ? 0 : t); g.restore();
      // 맨 앞: 가장 많이 움직이는 풀숲
      const fx = L.pan * 1.5; for (let j = Math.floor(-fx / 34) - 1; j < (W - fx) / 34 + 1; j++) { const x = j * 34 + fx + rnd(j + 11) * 16, h = 34 + rnd(j + 71) * 50; g.fillStyle = rgb(blend(g2, [0, 0, 0], .16)); g.beginPath(); for (let b = -2; b <= 2; b++) { g.moveTo(x + b * 6 - 5, HH); g.quadraticCurveTo(x + b * 7, 790 - h * .4, x + b * 15 + Math.sin(t * 1.3 + j) * 3, 764 - h + Math.abs(b) * 14); g.quadraticCurveTo(x + b * 9 + 5, 800 - h * .3, x + b * 6 + 6, HH); } g.fill(); }
      g.fillStyle = vgrad(640, HH, rgb(g2, 0), rgb(blend(g2, [0, 0, 0], .3), .9)); g.fillRect(0, 640, W, HH - 640);
    }
    const summit = (i, L) => { const x = L.X(1) - M[i].w * .5 - 46; return { x, y: L.Y(L.Q(x)) + 9 }; };

    // 눈앞을 지나는 큰 소나무는 한 번만 그려 두고 옮긴다. 매번 솔잎을 그리면 그래픽 장치가 버티지 못한다
    const trunk = (() => { const c = document.createElement("canvas"); c.width = 990; c.height = HH * 1.5; const g = c.getContext("2d", { willReadFrequently: true }), e = 330; g.scale(1.5, 1.5);
        const edge = s => y => e + s * (94 + Math.sin(y * .011 + s) * 14 + Math.max(0, y - 700) * .3), l = edge(-1), r = edge(1); g.fillStyle = "#4a2f24"; g.beginPath(); for (let y = -10; y <= HH + 10; y += 20) g.lineTo(l(y), y); for (let y = HH + 10; y >= -10; y -= 20) g.lineTo(r(y), y); g.fill(); g.save(); g.clip();
        // 껍질: 위아래로 길게 갈라진 결
        for (let j = 0; j < 64; j++) { const x = e - 108 + (j % 8) * 30 + rnd(j) * 16, y = Math.floor(j / 8) * 122 - 70 + rnd(j + 20) * 80, h = 90 + rnd(j + 40) * 70, w = 9 + rnd(j + 60) * 8; g.fillStyle = ["#6d4630", "#7d5239", "#5d3b2a"][j * 7 % 3]; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + w * 1.5, y + h * .25, x + w * .4, y + h * .6, x + w * .6, y + h); g.bezierCurveTo(x - w, y + h * .75, x - w * 1.3, y + h * .35, x, y); g.fill(); g.strokeStyle = "#a9745055"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - 1, y + h * .15); g.quadraticCurveTo(x + w * .4, y + h * .4, x, y + h * .75); g.stroke(); }
        const sh = g.createLinearGradient(e - 100, 0, e + 100, 0); sh.addColorStop(0, "#1d0f0a99"); sh.addColorStop(.4, "#1d0f0a00"); sh.addColorStop(1, "#1d0f0a88"); g.fillStyle = sh; g.fillRect(e - 180, 0, 360, HH); g.restore();
        // 솔잎 뭉치: 바늘잎을 부채꼴로 편다
        for (let j = 0; j < 26; j++) { const x = e + (rnd(j) - .5) * 430, y = -14 + rnd(j + 30) * 150 - Math.abs(x - e) * .12, n = 74 + rnd(j + 60) * 34; g.lineWidth = 3; g.lineCap = "round"; for (let c = 0; c < 3; c++) { g.strokeStyle = ["#143a2b", "#2c6340", "#5f9a4c"][c]; g.beginPath(); for (let q = c; q < 27; q += 3) { const w = q / 26 * Math.PI * 1.25 - .4, l = n * (.8 + rnd(q + j) * .3) * (1 - c * .1); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(w) * l * .6, y + Math.sin(w) * l * .4, x + Math.cos(w) * l, y + Math.sin(w) * l * .8); } g.stroke(); } }
      return c; })();
    /* ── 산이 바뀌는 순간 네 가지. z: 0~1 ── */
    const clipTo = (path, f) => { g.save(); g.beginPath(); path(); g.clip(); f(); g.restore(); };
    const CHANGE = [
      // 구름이 몰려와 덮고 지나간다
      (z, a, b, t) => { const e = mix(-330, W + 330, z); clipTo(() => g.rect(e, 0, W + 700, HH), a); clipTo(() => g.rect(-700, 0, e + 700, HH), b); for (let j = 0; j < 27; j++) { const r = 74 + rnd(j + 5) * 40; g.fillStyle = ["#ffffff", "#f3fafa", "#fff4e6"][j % 3]; disc(e + (j % 3 - 1) * 118 + (rnd(j) - .5) * 50, (j / 26) * (HH + 60) - 30 + Math.sin(t + j) * 4, r); } },
      // 눈앞으로 큰 소나무가 지나간다
      (z, a, b) => { const e = mix(-230, W + 230, z); clipTo(() => g.rect(e, 0, W + 500, HH), a); clipTo(() => g.rect(-500, 0, e + 500, HH), b);
        g.drawImage(trunk, e - 330, 0, 660, HH); },
      // 너덜겅 바위틈이 다가와 그 사이로 빠져나간다
      (z, a, b) => { const s = .04 * 70 ** z, cx = 195, cy = 430, ring = (r, n, sd) => { for (let j = 0; j < n; j++) { const q = j / n * TAU, w = r * (.88 + rnd(j + sd) * .24); g[j ? "lineTo" : "moveTo"](cx + Math.cos(q) * w * .8 * s, cy + Math.sin(q) * w * 1.15 * s); } g.closePath(); }; a(); if (z <= 0) return;
        g.globalAlpha = seg(z, 0, .12); for (const [r, c] of [[1180, "#1c2f30"], [820, "#2b4445"], [560, "#45605e"], [400, "#6b8481"]]) { g.fillStyle = c; g.beginPath(); ring(r, 17, r); g.fill(); } clipTo(() => ring(270, 13, 3), b); g.globalAlpha = 1; },
      // 황령산 불빛 속으로 들어가면 밤의 구봉산이다
      (z, a, b, t, pa) => { const f = summit(3, place(3, climb(3, pa), (pa - from(3)) / (to(3) - from(3)))), fy = f.y - 52, e = ease(seg(z, 0, .55)), s = 9 ** e; if (z < .55) { g.save(); g.translate(mix(f.x, 195, e), mix(fy, 420, e)); g.scale(s, s); g.translate(-f.x, -fy); a(); g.restore(); } else b();
        const w = z < .55 ? seg(z, .12, .5) : 1 - ease(seg(z, .58, 1)); if (w > 0) { const q = g.createRadialGradient(195, 420, 20, 195, 420, 620); q.addColorStop(0, rgb([255, 240, 190], w)); q.addColorStop(.5, rgb([255, 178, 84], w)); q.addColorStop(1, rgb([226, 98, 50], w)); g.fillStyle = q; g.fillRect(0, 0, W, HH); } },
    ];
    function draw(p, t) {
      g.setTransform(R, 0, 0, R, 0, 0);
      for (let i = 0; i < 4; i++) if (Math.abs(p - CUT[i + 1]) < HALF) return CHANGE[i](seg(p, CUT[i + 1] - HALF, CUT[i + 1] + HALF), () => scene(i, p, t), () => scene(i + 1, p, t), t, p);
      scene(CUT.findIndex((c, i) => i < 5 && p <= CUT[i + 1]), p, t);
    }

    /* ── 글자 ── */
    const put = (e, v, y = 0) => { const o = v < .01 ? "off" : ""; if (e._o !== o) { e._o = o; e.classList.toggle("off", !!o); } if (e._v !== v) { e._v = v; e.style.opacity = v; if (y) e.style.transform = `translateY(${((1 - v) * y).toFixed(1)}px)`; } };
    const text = (e, s) => { if (e._t !== s) { e._t = s; e.innerHTML = s; } };
    let now = -1, topped = -1;
    function words(p) {
      const i = CUT.findIndex((c, j) => j < 5 && p <= CUT[j + 1]), u = (p - from(i)) / (to(i) - from(i)), k = climb(i, p), first = hello ? 1 : 1 - seg(p, .01, .035), end = hello ? 0 : seg(p, .955, .985), on = hello ? 0 : seg(u, i ? .2 : .15, i ? .26 : .21) * (i < 4 ? 1 - seg(u, .725, .765) : 1 - seg(p, .925, .95));
      put(E.logo, Math.max(first, end), -14); put(E.tap, hello ? 0 : first, 12); put(E.sub, hello ? 1 : end, 12); text(E.sub, hello ? "오늘도 같이 달리자!" : "산마다 이야기가 하나씩 살아.\n어느 산부터 깨울까?");
      put(E.name, on, 14); put(E.alt, on, 14); put(E.q, on * seg(k, .84, .96), 14); el.classList.toggle("day", i < 3);
      const h = Math.round(metre(i, k)); text(E.alt, k > .985 ? `코스에서 가장 높은 곳, 약 <b>${h}m</b>` : `${M[i].c}${k < .01 ? " 출발" : ""}, 약 <b>${h}m</b>`);
      if (now !== i) { now = i; text(E.name, M[i].n); text(E.q, M[i].q); tabs.forEach((b, j) => { b.classList.toggle("now", j === i); b.toggleAttribute("aria-current", j === i); }); }
      const bar = hello ? 0 : Math.min(1 - first, 1 - end); put(E.nav, bar); put(E.run, calm ? 0 : bar); put(E.skip, hello ? 1 : 1 - end); put(E.go, end, 14);
      E.done.style.transform = `scaleX(${clamp((i - .5 + k) / 5)})`;
      if (k >= 1 && topped < i) { topped = i; if (!calm && !hello) opt.fx?.(M[i].fx); } if (k < .5 && topped >= i) topped = i - 1;
    }

    /* ── 움직이기: goal은 손이 가리키는 곳, cur는 부드럽게 뒤따르는 곳 ── */
    let goal = 0, cur = 0, ride = false, glide = null, fling = 0, last = 0, clock = 0, dead = false, over = false, drag = null, moved = false, woke = false, frozen = "";
    const wake = async () => { if (woke) return; woke = true; try { await opt.unlock?.(); } catch {} opt.sound?.("logo"); };
    const setRide = v => { ride = v && !calm; if (ride) { glide = null; fling = 0; if (goal >= 1) goal = 0; } E.run.textContent = ride ? "멈추기" : "달리기"; };
    const nudge = d => { setRide(false); glide = null; goal = clamp(goal + d); };
    const glideTo = p => { setRide(false); fling = 0; if (calm) goal = cur = p; else glide = p; };
    const next = d => { const at = glide ?? goal, s = d > 0 ? STOPS.find(x => x > at + .004) : [...STOPS].reverse().find(x => x < at - .004); if (s !== undefined) glideTo(s); };
    function finish() { if (over) return; over = true; opt.onEnd?.(); el.classList.add("out"); setTimeout(() => { dead = true; removeEventListener("keydown", key); el.remove(); }, calm ? 0 : 680); }
    function tick(ms) {
      if (dead) return; const dt = last ? Math.min(.1, (ms - last) / 1000) : 0; last = ms; clock += dt;
      slow = dt > .03 ? slow + 1 : Math.max(0, slow - 1); if (slow > 25 && R > 1) { R = Math.max(1, R - .5); size(); slow = 0; }   // 느린 휴대폰에서는 그림을 조금 거칠게
      if (ride) { goal = clamp(goal + dt / RIDE); if (goal >= 1) setRide(false); }
      if (glide !== null) { const d = glide - goal, s = dt * .16; if (Math.abs(d) <= s) { goal = glide; glide = null; } else goal += Math.sign(d) * s; }
      if (Math.abs(fling) > .002 && !drag) { goal = clamp(goal + fling * dt); fling *= Math.exp(-dt * 3.2); }
      cur = calm || Math.abs(goal - cur) < 1e-5 ? goal : cur + (goal - cur) * (1 - Math.exp(-dt / .13));
      const p = hello ? mix(from(0), when(0, .45), ease(seg(clock, 0, 2.7))) : cur; if (hello && clock > 2.7) finish();
      const sig = calm ? p + "|" + pics.filter(i => i.naturalWidth).length + !!SandeulRunner.img.naturalWidth : ""; if (!calm || sig !== frozen) { frozen = sig; draw(p, calm ? 1 : clock); } words(p);
      requestAnimationFrame(tick);
    }
    const PER = 1 / 3400;                                            // 3400점을 밀면 처음부터 끝까지 간다
    E.hit.addEventListener("pointerdown", e => { moved = false; if (hello || calm) return; drag = { x: e.clientX, y: e.clientY, d: 0, at: performance.now(), v: 0 }; fling = 0; E.hit.setPointerCapture(e.pointerId); });
    E.hit.addEventListener("pointermove", e => { if (!drag) return; const d = (e.clientX - drag.x) + (drag.y - e.clientY); if (!moved && Math.abs(d) < 8) return; const t = performance.now(), q = d - drag.d; if (!moved) { moved = true; wake(); } drag.v = mix(drag.v, q * PER / Math.max(.008, (t - drag.at) / 1000), .4); drag.d = d; drag.at = t; nudge(q * PER); });
    const drop = () => { if (drag && moved && performance.now() - drag.at < 80) fling = clamp(drag.v, -.5, .5); drag = null; }; E.hit.addEventListener("pointerup", drop); E.hit.addEventListener("pointercancel", drop);
    E.hit.addEventListener("click", () => { if (moved) { moved = false; return; } if (hello) return finish(); wake(); if (calm) next(1); else if (ride) setRide(false); else if (goal < 1) setRide(true); });
    el.addEventListener("wheel", e => { e.preventDefault(); if (hello || calm) return; wake(); fling = 0; nudge(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) / 5200); }, { passive: false });
    tabs.forEach(b => b.addEventListener("click", () => glideTo(STOPS[+b.dataset.i + 1])));
    E.run.addEventListener("click", () => { wake(); setRide(!ride); }); E.skip.addEventListener("click", finish); E.go.addEventListener("click", finish);
    const key = e => { if (e.key === "Escape") return finish(); if (hello) return; const d = { ArrowUp: 1, ArrowLeft: 1, PageDown: 1, ArrowDown: -1, ArrowRight: -1, PageUp: -1 }[e.key]; if (d) { e.preventDefault(); wake(); next(d); } }; addEventListener("keydown", key);
    if (!opt.locked && !calm) { wake(); if (!hello) setRide(true); }
    try { document.fonts?.load("17px Jua", "출발"); } catch {}
    words(0); requestAnimationFrame(tick);
    return { el, finish, seek: p => { setRide(false); glide = null; fling = 0; goal = cur = clamp(p); }, get p() { return cur; }, get goal() { return goal; }, get riding() { return ride; }, STOPS };
  }
  return { mount };
})();
