// 부싼 시작 화면 V0.2 "머리카락 속 부산": 산들의 머리카락 속으로 뛰어들어, 틈에서 틈으로 다섯 산신을 만나고 다시 빠져나온다.
// 처음부터 끝까지 컷 없이 이어진다. 모든 자리는 진행값 p(0~1) 하나로 정해져서, 되감으면 그대로 거꾸로 간다.
// 장면 그림은 팀이 만든 것이다(그림/ 폴더, 출처는 읽어보기_261231_V0.1.md). 높이는 "앱용코스/5개산 구간안내 앱전용.csv"(추정값), 질문은 donghee/brand/story/줄글이야기_261228_V0.1.md.
"use strict";
window.BussanOpening = (() => {
  const W = 390, HH = 844, TAU = Math.PI * 2, LEN = 68, RIDE = 44;      // LEN: 이야기 속 시간, RIDE: 저절로 갈 때 걸리는 초
  // at: [이름이 뜨는 때, 질문이 뜨는 때, 머무는 때, 사라지는 때]
  const M = [
    { n: "일광산", q: "벼락은 왜 일광산 쪽으로\n떨어졌을까?", lo: 48, hi: 372, at: [12.2, 13, 14.3, 15.3], fx: "번쩍" },
    { n: "운봉산", q: "구름은 왜 선녀가 올 때마다\n봉우리를 가렸을까?", lo: 49, hi: 260, at: [18.7, 19.6, 20.9, 21.9], fx: "뿅", day: 1 },
    { n: "장산", q: "매일 오던 천녀가\n왜 그날만 늦었을까?", lo: 174, hi: 389, at: [37, 37.8, 39.2, 40.2], fx: "짹", day: 1 },
    { n: "황령산", q: "동짓날 밤에 꺼진 불,\n누가 다시 켰을까?", lo: 45, hi: 393, at: [50.4, 51.2, 52.6, 53.4], fx: "화르르" },
    { n: "구봉산", q: "봉수대는 왜 다른 산에서\n이사를 왔을까?", lo: 137, hi: 502, at: [58.4, 59.2, 60.4, 61.4], fx: "쿵" },
  ];
  const STOPS = [0, ...M.map(m => m.at[2] / LEN), 1];
  const LOGO = "/_blob/1eea16c83d6d3849036454279c516f4a", ART = Object.fromEntries("storm sea1 ridge pond sea2 gate door temple dark lit beacon turtle hills rock kkoe bul gu beon geo".split(" ").map(n => [n, "/_img/" + n]));
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, seg = (x, a, b) => clamp((x - a) / (b - a)), ease = t => t * t * (3 - 2 * t), bell = (t, a, b, c, d) => seg(t, a, b) * (1 - seg(t, c, d));
  const back = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.cos(t * 7.5) * Math.exp(-t * 4.6) * (1 - t);      // 통통 튀며 나타나기
  const rnd = i => { const x = Math.sin(i * 91.7 + 4.3) * 24634.634; return x - Math.floor(x); };
  const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  const css = `
  .bo{position:fixed;left:0;top:0;width:390px;height:844px;z-index:30;overflow:hidden;background:#f0b9a0;color:#fff;font-family:'Noto Sans KR','Malgun Gothic',sans-serif;letter-spacing:-.4px;touch-action:none;user-select:none;-webkit-user-select:none;transition:opacity .65s}
  .bo.out{opacity:0;pointer-events:none}
  .bo canvas{position:absolute;left:0;top:0;width:390px;height:844px;display:block}
  .bo button{font:inherit;letter-spacing:inherit;border:0;margin:0;padding:0;cursor:pointer;color:inherit;background:none}
  .bo button:focus-visible{outline:3px solid #ffe08a;outline-offset:3px}
  .bo .hit{position:absolute;inset:0;width:100%;height:100%}.bo .hit:focus-visible{outline-offset:-6px}
  .bo .t{position:absolute;margin:0;pointer-events:none;text-shadow:0 2px 16px #06202ecc,0 1px 3px #06202e80}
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
    const pic = Object.fromEntries(Object.entries(ART).map(([k, s]) => { const i = new Image(); i.src = s; return [k, i]; })), pics = Object.values(pic);

    /* ── 한 번만 그려 두는 조각: 뭉게구름, 큰 소나무 ── */
    const bake = (w, h, f) => { const a = document.createElement("canvas"); a.width = w; a.height = h; f(a.getContext("2d", { willReadFrequently: true })); const b = document.createElement("canvas"); b.width = w; b.height = h; b.getContext("2d").drawImage(a, 0, 0); return b; };
    const puff = [["#ffffff", "#e3eff2", "#a9c6d2"], ["#fffaf0", "#f6e3d2", "#d2a9a0"], ["#7f8fb8", "#46557f", "#1d2748"]].map((c, k) => bake(520, 330, x => {
      // 몸통을 먼저 한 덩어리로 칠하고, 볼록한 곳마다 빛만 부드럽게 얹어 솜처럼 보이게 한다
      const B = [[110, 214, 58], [410, 216, 60], [178, 176, 76], [338, 170, 80], [258, 142, 94], [90, 232, 44], [432, 236, 42], [230, 210, 84], [310, 214, 84]].map((o, i) => [o[0] + (rnd(i + k * 11) - .5) * 26, o[1] + (rnd(i + 20 + k * 11) - .5) * 20, o[2]]);
      for (const [X, Y, r] of B) { const q = x.createRadialGradient(X, Y, r * .82, X, Y, r * 1.06); q.addColorStop(0, c[1]); q.addColorStop(1, c[1] + "00"); x.fillStyle = q; x.fillRect(X - r * 1.1, Y - r * 1.1, r * 2.2, r * 2.2); }
      x.globalCompositeOperation = "source-atop"; const v = x.createLinearGradient(0, 150, 0, 300); v.addColorStop(0, c[2] + "00"); v.addColorStop(1, c[2]); x.fillStyle = v; x.fillRect(0, 0, 520, 330);
      for (const [X, Y, r] of B) { const q = x.createRadialGradient(X - r * .22, Y - r * .38, 0, X - r * .1, Y - r * .16, r * .98); q.addColorStop(0, c[0]); q.addColorStop(.35, c[0] + "cc"); q.addColorStop(1, c[0] + "00"); x.fillStyle = q; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); }
      x.globalCompositeOperation = "destination-in"; const q = x.createLinearGradient(0, 190, 0, 318); q.addColorStop(0, "#000"); q.addColorStop(1, "#0000"); x.fillStyle = q; x.fillRect(0, 0, 520, 330); }));
    const trunk = (() => { const c = document.createElement("canvas"); c.width = 990; c.height = HH * 1.5; const g = c.getContext("2d", { willReadFrequently: true }), e = 330; g.scale(1.5, 1.5);
        const edge = s => y => e + s * (94 + Math.sin(y * .011 + s) * 14 + Math.max(0, y - 700) * .3), l = edge(-1), r = edge(1); g.fillStyle = "#4a2f24"; g.beginPath(); for (let y = -10; y <= HH + 10; y += 20) g.lineTo(l(y), y); for (let y = HH + 10; y >= -10; y -= 20) g.lineTo(r(y), y); g.fill(); g.save(); g.clip();
        // 껍질: 위아래로 길게 갈라진 결
        for (let j = 0; j < 64; j++) { const x = e - 108 + (j % 8) * 30 + rnd(j) * 16, y = Math.floor(j / 8) * 122 - 70 + rnd(j + 20) * 80, h = 90 + rnd(j + 40) * 70, w = 9 + rnd(j + 60) * 8; g.fillStyle = ["#6d4630", "#7d5239", "#5d3b2a"][j * 7 % 3]; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + w * 1.5, y + h * .25, x + w * .4, y + h * .6, x + w * .6, y + h); g.bezierCurveTo(x - w, y + h * .75, x - w * 1.3, y + h * .35, x, y); g.fill(); g.strokeStyle = "#a9745055"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - 1, y + h * .15); g.quadraticCurveTo(x + w * .4, y + h * .4, x, y + h * .75); g.stroke(); }
        const sh = g.createLinearGradient(e - 100, 0, e + 100, 0); sh.addColorStop(0, "#1d0f0a99"); sh.addColorStop(.4, "#1d0f0a00"); sh.addColorStop(1, "#1d0f0a88"); g.fillStyle = sh; g.fillRect(e - 180, 0, 360, HH); g.restore();
        // 솔잎 뭉치: 바늘잎을 부채꼴로 편다
        for (let j = 0; j < 26; j++) { const x = e + (rnd(j) - .5) * 430, y = -14 + rnd(j + 30) * 150 - Math.abs(x - e) * .12, n = 74 + rnd(j + 60) * 34; g.lineWidth = 3; g.lineCap = "round"; for (let c = 0; c < 3; c++) { g.strokeStyle = ["#143a2b", "#2c6340", "#5f9a4c"][c]; g.beginPath(); for (let q = c; q < 27; q += 3) { const w = q / 26 * Math.PI * 1.25 - .4, l = n * (.8 + rnd(q + j) * .3) * (1 - c * .1); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(w) * l * .6, y + Math.sin(w) * l * .4, x + Math.cos(w) * l, y + Math.sin(w) * l * .8); } g.stroke(); } }
      const b = document.createElement("canvas"); b.width = c.width; b.height = c.height; b.getContext("2d").drawImage(c, 0, 0); return b; })();

    /* ── 카메라 ── */
    const vgrad = (y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((x, i) => q.addColorStop(i / (c.length - 1), x)); return q; };
    const wash = (c, a) => { if (a > .003) { g.fillStyle = rgb(c, a); g.fillRect(-60, -60, W + 120, HH + 120); } };
    const glow = (x, y, r, c, a) => { if (a <= .003) return; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rgb(c, a)); q.addColorStop(.4, rgb(c, a * .45)); q.addColorStop(1, rgb(c, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
    // 그림 속 점(u,v)이 화면 (x,y)에 오게 놓는다. 화면 밖이 비지 않게 가장자리에서 멈춘다
    function lay(n, u, v, s = 1, x = W / 2, y = HH / 2, a = 1) {
      const im = pic[n], iw = im.naturalWidth || 720, ih = im.naturalHeight || 800, k = Math.max(W / iw, HH / ih) * s * 1.03, w = iw * k, h = ih * k, X = clamp(x - u * w, W - w + 6, -6), Y = clamp(y - v * h, HH - h + 6, -6);
      if (im.naturalWidth && a > 0) { g.globalAlpha = a; g.drawImage(im, X, Y, w, h); g.globalAlpha = 1; } return { w, h, X: q => X + q * w, Y: q => Y + q * h, x: X, y: Y };
    }
    // 그림 n의 틈 r=[u0,v0,u1,v1]로 들어간다. e: 0 멀리, 1 완전히 들어감. 틈 안에는 다음 장면이 이미 작게 살아 있다
    function dive(n, r, from, e, path, inner, over, melt = true) {
      const im = pic[n], iw = im.naturalWidth || 720, ih = im.naturalHeight || 800, k0 = Math.max(W / iw, HH / ih) * 1.03, cu = (r[0] + r[2]) / 2, cv_ = (r[1] + r[3]) / 2, s1 = Math.max(W / ((r[2] - r[0]) * iw * k0), HH / ((r[3] - r[1]) * ih * k0)) * 1.75, s = from[2] * (s1 / from[2]) ** e;
      const w0 = iw * k0 * from[2], h0 = ih * k0 * from[2], px = W / 2 + (cu - from[0]) * w0, py = HH / 2 + (cv_ - from[1]) * h0, m = lay(n, cu, cv_, s, mix(px, W / 2, ease(e)), mix(py, HH / 2, ease(e)));
      const x0 = m.X(r[0]), y0 = m.Y(r[1]), w = m.X(r[2]) - x0, h = m.Y(r[3]) - y0, cx = x0 + w / 2, cy = y0 + h / 2;
      if (inner) { const k = Math.min(1, Math.max(w / W, h / HH)), f = ease(seg(w / W, .5, 1.3)); g.save(); g.beginPath(); path ? path(cx, cy, w, h) : g.rect(x0, y0, w, h); g.clip(); g.translate(mix(cx, W / 2, f), mix(cy, HH / 2, f)); g.scale(k, k); g.translate(-W / 2, -HH / 2); inner(); g.restore(); const o = 1 - seg(e, .03, .34); if (melt && o > 0 && im.naturalWidth) { g.save(); g.beginPath(); path ? path(cx, cy, w, h) : g.rect(x0, y0, w, h); g.clip(); g.globalAlpha = o; g.drawImage(im, m.x, m.y, m.w, m.h); g.restore(); } }
      over?.(m, cx, cy, w, h); return m;
    }
    // 앞으로 날아가며 지나치는 것들. o=[x,y,z,크기,돌림,종류], d: 지금까지 나아간 거리
    const fly = (L, d, put, near = .16) => { for (const o of [...L].sort((a, b) => b[2] - a[2])) { const z = o[2] - d; if (z < near || z > 7) continue; const k = 1 / z; g.save(); g.globalAlpha = clamp((7 - z) / 2) * clamp((z - near) / .22); g.translate(W / 2 + o[0] * k, HH / 2 + o[1] * k); g.scale(k * o[3], k * o[3]); if (o[4]) g.rotate(o[4]); put(o); g.restore(); } };
    const cloudAt = o => { const c = puff[o[5] || 0]; g.drawImage(c, -260, -185); };
    const heap = (n, sd, z0, z1, wide, kind = 0) => Array.from({ length: n }, (_, i) => { const a = rnd(i + sd) * TAU, r = wide * (.45 + rnd(i + sd + 50) * .75); return [Math.cos(a) * r, Math.sin(a) * r * 1.5, mix(z0, z1, i / n), .8 + rnd(i + sd + 90) * .7, (rnd(i + sd + 20) - .5) * .4, kind]; });
    const WALL = { a: heap(13, 3, .7, 4.6, 330), b: heap(22, 31, .5, 4.6, 230), c: heap(14, 77, .4, 2.2, 230), d: heap(9, 140, .8, 4.4, 420), n: heap(16, 190, .6, 5, 270, 2) };
    const motes = (n, sd, t, c, up = 26, size = 2.4) => { g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < n; i++) { const y = ((rnd(i + sd) * 900 - t * up * (.5 + rnd(i + sd + 9))) % 900 + 900) % 900 - 28, x = rnd(i + sd + 30) * W + Math.sin(t * 1.3 + i) * 16; glow(x, y, size * (2.5 + 3 * rnd(i + 70)), c, .35 + .45 * Math.sin(t * 2.6 + i * 2)); } g.restore(); };
    const rays = (x, y, r, c, a, t, n = 14) => { if (a <= 0) return; g.save(); g.globalCompositeOperation = "lighter"; g.translate(x, y); const q = g.createRadialGradient(0, 0, 10, 0, 0, r); q.addColorStop(0, rgb(c, a * .34)); q.addColorStop(1, rgb(c, 0)); g.fillStyle = q; for (let i = 0; i < n; i++) { const b = i / n * TAU + t * .12 + rnd(i) * .3; for (const f of [1, .72, .45, .2]) { const w = (.06 + rnd(i + 5) * .13) * f; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(b - w) * r, Math.sin(b - w) * r); g.lineTo(Math.cos(b + w) * r, Math.sin(b + w) * r); g.fill(); } } g.restore(); };

    /* ── 산신 다섯: 팀 그림 그대로, 몸짓만 준다. (x,y)는 발밑, h는 키 ── */
    function who(n, x, y, h, c, o = {}) {
      const im = pic[n]; if (!im.naturalWidth || h < 1) return; const w = h * im.naturalWidth / im.naturalHeight, S = Math.sin;
      g.save(); g.translate(x, y); if (o.a !== undefined) g.globalAlpha *= o.a; if (o.turn) g.rotate(o.turn); if (o.lit) glow(0, -h * .5, h * 1.05, o.lit, .75);
      if (o.ground) { g.fillStyle = "rgba(8,24,34,.3)"; g.beginPath(); g.ellipse(0, 0, w * .4, h * .035, 0, 0, TAU); g.fill(); }
      if (n === "kkoe") { // 날갯짓: 어깨를 축으로 양 날개만 위아래로 기울인다
        const f = S(c * 9) * .34, L = .37, Q = .62, iw = im.naturalWidth, ih = im.naturalHeight, y0 = -h * .5 + S(c * 9 + 2.4) * h * .035;
        for (const [a, b, j, d] of [[0, L, L, 1], [Q, 1, Q, -1]]) { g.save(); g.translate((j - .5) * w, y0); g.transform(1 - Math.abs(f) * .25, f * d, 0, 1, 0, 0); g.translate(-(j - .5) * w, 0); g.drawImage(im, a * iw, 0, (b - a) * iw, ih, (a - .5) * w, -h * .5, (b - a) * w, h); g.restore(); }
        g.drawImage(im, L * iw - 1, 0, (Q - L) * iw + 2, ih, (L - .5) * w - w / iw, y0 - h * .5, (Q - L) * w + 2 * w / iw, h);
      } else {
        if (n === "bul") g.transform(1 + S(c * 7) * .015, 0, S(c * 5) * .05 + S(c * 11) * .02, 1 + S(c * 8) * .03, 0, 0); else if (n === "beon") { g.rotate(S(c * 3) * .05); g.translate(0, S(c * 3.6) * h * .02 - h * .02); g.scale(1 + S(c * 7.2) * .012, 1 - S(c * 7.2) * .012); } else { const b = S(c * 2) * .016; g.scale(1 + b, 1 - b); }
        g.drawImage(im, -w / 2, -h, w, h);
      }
      g.restore();
    }
    // 앞장서서 길을 알려 주는 갈매기(산들 그림에 있던 갈매기)
    const GULL = [[5.4, 330, 300, 0], [6.4, 250, 330, .62], [8.6, 150, 300, .5], [9.9, 190, 330, .12], [16.8, 300, 560, 0], [17.6, 270, 300, .6], [18.6, 330, 240, .3], [19, 380, 200, 0], [23.6, 60, 260, 0], [24.4, 150, 330, .5], [25.4, 180, 420, .15], [25.8, 190, 430, 0], [28.6, 60, 470, 0], [29.3, 130, 330, .62], [30.6, 270, 300, .55], [32.4, 230, 360, .4], [33.6, 200, 400, .08], [33.8, 200, 400, 0], [41.4, 360, 200, 0], [42.2, 270, 250, .6], [44, 200, 330, .4], [45, 196, 380, 0]];
    const gull = (t, c) => { let i = 1; while (i < GULL.length - 1 && GULL[i][0] < t) i++; const a = GULL[i - 1], b = GULL[i]; if (t < a[0] || t > b[0]) return; const u = ease(seg(t, a[0], b[0])), s = mix(a[3], b[3], u); if (s < .03 || !SandeulRunner.img.naturalWidth) return; g.save(); g.translate(mix(a[1], b[1], u), mix(a[2], b[2], u) + Math.sin(c * 3) * 5); g.rotate(Math.sin(c * 1.7) * .08); g.scale(s, s * (1 + Math.sin(c * 8) * .1)); g.drawImage(SandeulRunner.img, 484, 447, 157, 88, -78, -44, 157, 88); g.restore(); };

    /* ── 장면들. t: 이야기 속 시간, c: 실제 시계(숨쉬기, 반짝임) ── */
    // 0~6초, 61~68초: 산들. 머리카락이 부산의 산이다
    function hero(t, c, e, inner) {
      const fin = t > 34, K = fin ? .31 : .5, fx = fin ? 178 : 176, fy = fin ? 712 : 700, hx = fx + 262 * K, hy = fy - 622 * K, z = 22 ** (e * e * .35 + e * .65), px = mix(hx, W / 2, ease(e)), py = mix(hy, HH / 2, ease(e));
      const near = (d) => { g.translate(px, py); g.scale(1 + (z - 1) * d, 1 + (z - 1) * d); g.translate(-hx, -hy); };
      g.fillStyle = "#a5dcec"; g.fillRect(-60, -60, W + 120, HH + 120);
      g.save(); near(.35); const im = pic.hills; if (im.naturalWidth) { const h = 1000, w = h * im.naturalWidth / im.naturalHeight, dx = (((fin ? 0 : t * 26) % 60) + 60) % 60; g.drawImage(im, -250 + dx, -92, w, h); } g.restore();
      wash([255, 214, 160], .16); g.fillStyle = vgrad(-20, 420, "rgba(9,58,74,.62)", "rgba(9,58,74,.3)", "rgba(9,58,74,0)"); g.fillRect(-60, -60, W + 120, 500);
      if (fin) crowd(t, c);
      g.save(); near(1); g.fillStyle = "rgba(6,40,34,.35)"; g.beginPath(); g.ellipse(fx, fy + 3, 175 * K, 17 * K, 0, 0, TAU); g.fill(); g.translate(fx, fy); g.imageSmoothingQuality = "high"; SandeulRunner.draw(g, calm ? .02 : c * 1.45, K, calm ? 0 : c); g.restore();
      if (e > .04 && inner) { // 머리카락 사이로 구름 낀 부산이 열린다
        const r = 31 * z * seg(e, .04, .3), k = clamp(r * 1.9 / HH, .05, 1); g.save(); g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, q = r * (1 + .06 * Math.sin(a * 5 + 1) + .04 * Math.sin(a * 9)); g.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q * .86); } g.clip(); g.translate(px, py); g.scale(k, k); g.translate(-W / 2, -HH / 2); inner(); g.restore();
        if (e < 1) for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + .2, s = r / 330 * (.8 + rnd(i) * .5); g.save(); g.globalAlpha = seg(e, .04, .14) * (1 - seg(e, .84, .99)); g.translate(px + Math.cos(a) * r * 1.02, py + Math.sin(a) * r * .9); g.scale(s, s); g.rotate((rnd(i + 5) - .5) * .5); g.drawImage(puff[0], -260, -185); g.restore(); }
      }
    }
    function crowd(t, c) { // 마지막에 다섯이 모두 모인다
      for (const [n, x, y, h, at, lit] of [["gu", 72, 566, 116, 64.6], ["geo", 318, 672, 92, 65], ["beon", 56, 724, 130, 65.4], ["bul", 272, 744, 92, 65.8, [255, 170, 70]], ["kkoe", 196, 470, 90, 66.2]]) { const k = calm ? +(t > at) : back(seg(t, at, at + .9)); if (k > 0) who(n, x, y, h * k, c + x, { lit, ground: n !== "kkoe" }); } }
    // 부산 바다 위를 낮게 난다 → 먹구름
    function sea(t, c) { const u = seg(t, 4, 10), dk = ease(seg(t, 8.2, 9.8)); lay("sea1", mix(.3, .52, u), mix(.62, .45, u), 1.05 + u * u * 1.1); shimmer(t, c, mix(690, 820, u)); wash([14, 24, 58], dk * .72); lay("storm", .5, .5, 1.02, W / 2, HH / 2, ease(seg(t, 9.1, 10))); fly(WALL.a, (t - 4) * .95, cloudAt); if (dk) { g.save(); g.globalAlpha = dk * (1 - seg(t, 9.3, 10)); for (let i = 0; i < 6; i++) { const s = 1 + rnd(i) * .5; g.drawImage(puff[2], i * 90 - 170 + Math.sin(c * .4 + i) * 8, mix(-330, -120 + (i % 2) * 40, dk), 520 * s * .7, 330 * s * .7); } g.restore(); } }
    const shimmer = (t, c, y0) => { g.fillStyle = "rgba(255,255,255,.35)"; for (let i = 0; i < 24; i++) { const y = y0 + (i * 9.3) % 180, w = 6 + 16 * Math.abs(Math.sin(c * 1.1 + i * 1.7)); if (y < HH + 40) g.fillRect(rnd(i) * W - w / 2, y, w, 1.6); } };
    // 벼락이 옆으로 꺾여 떨어지고, 하나였던 산이 둘로 갈라진다
    const ZIG = [[0, -.03], [.1, .05], [.2, -.05], [.3, .06], [.4, -.02], [.5, .07], [.62, -.05], [.74, .05], [.86, -.04], [1, .03]];
    function storm(t, c) {
      const gap = ease(seg(t, 11.1, 12.6)) * 92 + ease(seg(t, 15, 16.5)) * 330, hit = seg(t, 10.35, 10.75), s = 1.02 + seg(t, 10, 16.5) * .3, shake = calm ? 0 : bell(t, 10.7, 10.8, 11, 12.4) * 7, sx = Math.sin(t * 61) * shake, sy = Math.cos(t * 47) * shake;
      const land = () => { lay("storm", .5, .5, s, W / 2 + sx, HH / 2 + sy); g.strokeStyle = "rgba(190,210,255,.22)"; g.lineWidth = 1.1; g.beginPath(); for (let i = 0; i < 60; i++) { const x = rnd(i) * 460 - 20, y = (rnd(i + 80) * 900 + c * 900) % 900 - 30; g.moveTo(x, y); g.lineTo(x - 5, y + 22); } g.stroke(); };
      if (gap <= 0) land(); else {
        g.fillStyle = "#1a1c46"; g.fillRect(-60, -60, W + 120, HH + 120); const lit = seg(t, 11.1, 11.8); glow(W / 2, 470, 560, [255, 206, 92], lit); glow(W / 2, 470, 260, [255, 246, 200], lit); rays(W / 2, 470, 640, [255, 226, 130], .42 * lit, c);
        motes(18, 3, c, [255, 230, 140], 60, 3);
        const go = ease(seg(t, 15, 16.5)), k = back(seg(t, 11.7, 13)); who("beon", W / 2 - go * 90, mix(760, 704, seg(t, 11.7, 13)) + go * 420, 330 * k * (1 + seg(t, 13, 15) * .05 + go * 1.6), c, { lit: [255, 236, 150] });
        for (const d of [-1, 1]) { const edge = v => W / 2 + (ZIG.reduce((r, z, i) => i && v > ZIG[i - 1][0] && v <= z[0] ? mix(ZIG[i - 1][1], z[1], (v - ZIG[i - 1][0]) / (z[0] - ZIG[i - 1][0])) : r, ZIG[0][1])) * W; g.save(); g.translate(d * gap, 0); g.translate(W / 2, HH); g.rotate(d * gap * .00035); g.translate(-W / 2, -HH); g.beginPath(); g.moveTo(d < 0 ? -500 : W + 500, -80); for (let i = 0; i <= 30; i++) g.lineTo(edge(i / 30), i ? i < 30 ? i / 30 * HH : HH + 80 : -80); g.lineTo(d < 0 ? -500 : W + 500, HH + 80); g.closePath(); g.save(); g.clip(); land(); if (d < 0) { g.fillStyle = "#0d1230"; g.fillRect(-500, -80, 500, HH + 160); } else { g.fillStyle = "#0d1230"; g.fillRect(W, -80, 500, HH + 160); } g.restore();
          g.beginPath(); for (let i = 0; i <= 30; i++) g.lineTo(edge(i / 30), i / 30 * HH); g.lineJoin = "round"; g.strokeStyle = `rgba(255,214,110,${.35 * lit})`; g.lineWidth = 16; g.stroke(); g.strokeStyle = `rgba(255,244,196,${lit})`; g.lineWidth = 4; g.stroke(); g.restore(); }
      }
      if (hit > 0 && t < 11.7) { const P = [[318, -20], [282, 86], [330, 150], [262, 232], [296, 290], [176, 346], [214, 402], [195, 470]], n = hit * (P.length - 1), a = 1 - seg(t, 10.95, 11.25); g.save(); g.globalCompositeOperation = "lighter"; g.lineJoin = "round"; g.beginPath(); g.moveTo(...P[0]); for (let i = 1; i <= Math.ceil(n); i++) { const u = Math.min(1, n - i + 1); g.lineTo(mix(P[i - 1][0], P[i][0], u), mix(P[i - 1][1], P[i][1], u)); } for (const [w, col] of [[34, `rgba(120,150,255,${.22 * a})`], [15, `rgba(255,224,130,${.55 * a})`], [5, `rgba(255,255,240,${a})`]]) { g.lineWidth = w; g.strokeStyle = col; g.stroke(); } g.restore(); }
      wash([255, 250, 224], calm ? 0 : bell(t, 10.68, 10.76, 10.8, 11.5) * .8); wash([255, 252, 240], ease(seg(t, 15.4, 16.5)));
    }
    // 구름을 뚫고 나가면, 구름에 감싸인 봉우리가 사실은 산신의 모자다
    function unbong(t, c) {
      const u = seg(t, 16.5, 22.5); lay("ridge", mix(.36, .52, u), .5, 1.04 + u * .22); glow(80, 200, 300, [255, 246, 210], .55);
      const up = ease(seg(t, 18.1, 19.5)), k = 1 + Math.sin(seg(t, 19.2, 19.9) * Math.PI) * .05; for (let i = 0; i < 5; i++) g.drawImage(puff[0], i * 104 - 210 + Math.sin(c * .5 + i) * 7, 520 + (i % 2) * 34, 330, 210);
      who("gu", W / 2, mix(1010, 742, up), 356 * k, c); for (let i = 0; i < 6; i++) g.drawImage(puff[0], i * 92 - 190 + Math.sin(c * .6 + i * 2) * 9, 636 + (i % 2) * 40, 370, 236);
      fly(WALL.b, (t - 16.5) * 1.5, cloudAt); wash([255, 252, 240], 1 - ease(seg(t, 16.5, 17.6)));
      const cl = ease(seg(t, 21.7, 23)); if (cl) for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, r = mix(760, rnd(i) * 210, cl), s = 1.5 + rnd(i + 4) * .6; g.drawImage(puff[0], W / 2 + Math.cos(a) * r - 260 * s, HH / 2 + Math.sin(a) * r * 1.35 - 185 * s, 520 * s, 330 * s); } wash([255, 255, 255], cl);
    }
    // 선녀의 연못. 물에 비친 하늘 속으로 뛰어든다
    function pond(t, c) {
      const e = seg(t, 24.4, 26.7) ** 1.25, v = [mix(.3, .36, seg(t, 22.6, 24.4)), .56, 1.06];
      dive("pond", [.2, .655, .66, .8], v, e, (x, y, w, h) => g.ellipse(x, y, w * .62, h * mix(.62, .9, e), 0, 0, TAU), e > .1 ? () => { sky2(t, c); } : null, (m, x, y, w, h) => { g.save(); g.lineWidth = 1.5; for (let i = 0; i < 4; i++) { const q = (t * .9 + i / 4) % 1; g.strokeStyle = `rgba(255,255,255,${.55 * (1 - q) * (1 - e * .6)})`; g.beginPath(); g.ellipse(x, y, w * .5 * q, h * .42 * q, 0, 0, TAU); g.stroke(); } g.restore(); });
      motes(12, 60, c, [255, 236, 160], 14, 2.6); fly(WALL.c, (t - 22.9) * 2.4, cloudAt); wash([255, 255, 255], 1 - ease(seg(t, 23, 23.8)));
    }
    // 물속에서 해운대 앞바다로 솟아오른다
    function sky2(t, c) {
      const u = seg(t, 26, 32), up = ease(seg(t, 26.9, 28.6)), y = mix(-70, HH + 90, up); lay("sea2", mix(.47, .55, u), mix(.56, .48, u), 1.04 + u * .35); shimmer(t, c, mix(620, 700, u)); fly(WALL.d, (t - 28) * .7, cloudAt);
      if (y < HH + 80) { const w = x => y + Math.sin(x * .03 + c * 2.4) * 9 + Math.sin(x * .071 - c * 3) * 5; g.save(); g.beginPath(); g.moveTo(-60, HH + 60); for (let x = -60; x <= W + 60; x += 10) g.lineTo(x, w(x)); g.lineTo(W + 60, HH + 60); g.closePath(); g.fillStyle = vgrad(Math.max(-60, y), HH, "rgba(86,190,214,.78)", "rgba(20,104,150,.94)"); g.fill(); g.clip(); rays(W * .6, y - 40, 900, [210, 250, 255], .3, c, 11); for (let i = 0; i < 34; i++) { const Y = HH + 40 - ((rnd(i) * 900 + c * 90 * (.5 + rnd(i + 3))) % 960), r = 2 + rnd(i + 6) * 8; g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 1.3; g.fillStyle = "rgba(255,255,255,.16)"; g.beginPath(); g.arc(rnd(i + 40) * W + Math.sin(c * 2 + i) * 6, Y, r, 0, TAU); g.fill(); g.stroke(); } g.restore();
        g.beginPath(); for (let x = -60; x <= W + 60; x += 10) g.lineTo(x, w(x)); g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 5; g.stroke();
        const sp = bell(t, 27, 27.5, 28, 28.7); g.fillStyle = `rgba(255,255,255,${.85 * sp})`; for (let i = 0; i < 40; i++) { const a = -Math.PI * (.12 + rnd(i) * .76), r = up * (120 + rnd(i + 8) * 420); g.beginPath(); g.arc(W / 2 + Math.cos(a) * r, y + Math.sin(a) * r * .8 + up * up * 160, 1.5 + rnd(i + 20) * 5, 0, TAU); g.fill(); } }
    }
    // 큰 소나무가 눈앞을 스치면 그 뒤는 해 질 녘 절 마당이다. 불 켜진 창으로 들어간다
    const pines = (d, a = 1) => fly([[-250, 0, 1.6, .8], [270, 0, 2.3, .9], [-330, 0, 3.1, 1.05], [350, 0, 4, 1.1]], d, () => { g.globalAlpha *= a; g.drawImage(trunk, -330, -470, 660, HH); if (pic.rock.naturalWidth) g.drawImage(pic.rock, -300, 210, 600, 291); });
    const gate = (t, c) => { const e = seg(t, 32.3, 34.9) ** 1.2; dive("gate", [.4, .475, .6, .6], [.5, .5, 1.12], e, null, e > .02 ? () => { g.globalAlpha = 1; door(t, c); } : null, (m, x, y, w) => { glow(x, y, w * 1.6, [255, 214, 130], .55 * (1 - e)); }); motes(14, 90, c, [255, 214, 140], 16, 2.6); pines((t - 30.6) * 1.15); };
    function woods(t, c) { const z = seg(t, 30, 32), x = mix(-330, W + 330, ease(z)); g.save(); g.beginPath(); g.rect(x, -60, 1200, HH + 120); g.clip(); sky2(t, c); g.restore(); g.save(); g.beginPath(); g.rect(-900, -60, x + 900, HH + 120); g.clip(); gate(t, c); g.restore(); g.drawImage(trunk, x - 396, -30, 792, HH * 1.2); }
    // 문 앞. 천녀를 막았던 빛이 새어 나오고, 문이 열리며 꾀꼬리가 날아오른다
    function door(t, c) {
      const e = seg(t, 35.6, 37.4) ** 1.3, op = ease(seg(t, 35.5, 36.9)), R = [.285, .145, .715, .565];
      if (t < 37.4) dive("door", R, [.5, .36, 1.55 + seg(t, 33, 35.6) * .12], e, null, () => light(t, c), (m, x, y, w, h) => { const im = pic.door; if (!im.naturalWidth || op >= 1) return; const iw = im.naturalWidth, ih = im.naturalHeight, mid = (R[0] + R[2]) / 2; g.save(); g.beginPath(); g.rect(x - w / 2, y - h / 2, w, h); g.clip(); for (const [a, d] of [[R[0], -1], [mid, 1]]) g.drawImage(im, a * iw, R[1] * ih, (mid - R[0]) * iw, (R[3] - R[1]) * ih, m.X(a) + d * op * w * .52, y - h / 2, w / 2 + .5, h); g.restore(); const q = seg(t, 34.6, 35.6) * (1 - seg(op, 0, .5)); g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = `rgba(255,240,190,${q})`; g.fillRect(x - 2, y - h / 2, 4, h); g.restore(); glow(x, y, w * 1.3, [255, 224, 150], .6 * q); }, false);
      else light(t, c);
    }
    function light(t, c) {
      g.fillStyle = vgrad(0, HH, "#ffe3a0", "#ffcf74", "#f8ab4e"); g.fillRect(-60, -60, W + 120, HH + 120); const out = ease(seg(t, 40.1, 41.5)); if (out) { g.globalAlpha = out; bay(t, c); g.globalAlpha = 1; }
      const a = 1 - out; glow(W / 2, 500, 420, [255, 255, 240], a * .7); rays(W / 2, 500, 800, [255, 252, 225], .7 * a, c, 16); motes(16, 120, c, [255, 255, 235], 40, 3);
      const k = back(seg(t, 36.2, 37.6)), z = seg(t, 40, 41.4) ** 2; if (z < 1) { who("kkoe", W / 2 + z * 120, mix(560, 640, k) - z * 760, 268 * k * (1 + z * 3.6), c, { turn: Math.sin(c * 1.5) * .04 - z * .3 });
        for (let i = 0; i < 9; i++) { const q = (c * .16 + rnd(i)) % 1; g.save(); g.globalAlpha = Math.sin(q * Math.PI) * a; g.translate(rnd(i + 5) * W + Math.sin(c + i) * 26, 300 + q * 560); g.rotate(Math.sin(c * 1.6 + i) * .9 + i); g.fillStyle = i % 3 ? "#f2b21f" : "#46555f"; g.beginPath(); g.moveTo(0, -14); g.quadraticCurveTo(8, 0, 0, 15); g.quadraticCurveTo(-8, 0, 0, -14); g.fill(); g.strokeStyle = "#fff7"; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -12); g.lineTo(0, 17); g.stroke(); g.restore(); } }
    }
    // 노을 진 광안대교
    function bay(t, c) {
      const u = seg(t, 40, 46), H0 = 470, pan = mix(30, -90, u); g.fillStyle = vgrad(-20, H0, "#3a3f7c", "#a2557f", "#f07f5e", "#ffc67a"); g.fillRect(-60, -60, W + 120, H0 + 62); const sx = 132 + pan * .3, sy = mix(392, 436, u); glow(sx, sy, 330, [255, 214, 130], .95); g.fillStyle = "#fff2c4"; g.beginPath(); g.arc(sx, sy, 39, 0, TAU); g.fill();
      g.save(); for (let i = 0; i < 6; i++) { g.globalAlpha = .72; const s = .3 + rnd(i) * .36; g.drawImage(puff[1], i * 96 - 130 + pan * .5 + Math.sin(c * .2 + i) * 6, 170 + rnd(i + 8) * 180, 520 * s, 330 * s * .72); } g.restore();
      const hill = (y, a, sd, c0, c1, k) => { g.beginPath(); g.moveTo(-60, HH + 60); for (let x = -60; x <= W + 60; x += 8) { const X = x - pan * k; g.lineTo(x, y - Math.max(0, (Math.sin(X * .011 + sd) * .6 + Math.sin(X * .027 + sd * 2) * .28 + .3)) * a); } g.lineTo(W + 60, HH + 60); g.fillStyle = vgrad(y - a, y + 30, c0, c1); g.fill(); };
      hill(H0 + 2, 74, 1.2, "#8a5f86", "#c87b78", .4); hill(H0 + 2, 46, 4.1, "#5c4a78", "#9a6078", .6);
      for (let i = 0; i < 24; i++) { const x = 226 + i * 13 + pan * .7, w = 8 + rnd(i) * 5, h = 16 + rnd(i + 40) * (i > 6 && i < 14 ? 92 : 40); g.fillStyle = vgrad(H0 - h, H0, "#6b5688", "#4b3f70"); g.fillRect(x, H0 - h, w, h + 2); g.fillStyle = "rgba(255,222,146,.85)"; for (let k = 0; k < h / 7 - 1; k++) if (rnd(i * 9 + k) > .45) g.fillRect(x + 1.5 + (k % 2) * 3.4, H0 - h + 4 + k * 7, 2, 2.6); }
      g.fillStyle = vgrad(H0, HH, "#f6a271", "#a85f80", "#3d3c70"); g.fillRect(-60, H0, W + 120, HH - H0 + 60); for (let i = 0; i < 38; i++) { const w = (12 + i * 2.1) * (.45 + .55 * Math.sin(c * 1.6 + i * 1.9)); g.fillStyle = `rgba(255,232,170,${.75 - i * .017})`; g.fillRect(sx - w + Math.sin(i * 5) * 12, H0 + 3 + i * 6.4, w * 2, 2.3); }
      // 다리: 가까운 쪽이 크게 보이게 비스듬히 놓는다
      const D = q => [mix(-90, 500, q) + pan * 1.3, mix(560, 498, q)], size = q => mix(1.25, .62, q), line = (q0, q1, dip, up) => { g.beginPath(); for (let i = 0; i <= 24; i++) { const v = i / 24, q = mix(q0, q1, v), [x, y] = D(q); g.lineTo(x, y - size(q) * mix(up, up - dip, 4 * v * (1 - v))); } }, TOW = [.3, .72];
      g.lineCap = "round"; for (const q of TOW) { const [x, y] = D(q), s = size(q); for (const d of [0, 15]) { g.fillStyle = d ? "#cdb6c8" : "#fff0e2"; g.beginPath(); g.roundRect(x - 5 * s + d * s, y - 150 * s, 9 * s, 190 * s, 3); g.fill(); } g.fillStyle = "#ffe6d2"; for (const h of [146, 96, 40]) g.fillRect(x - 4 * s, y - h * s, 22 * s, 6 * s); g.fillStyle = "rgba(60,48,96,.35)"; g.fillRect(x - 12 * s, y + 38 * s, 34 * s, 5 * s); }
      g.strokeStyle = "#ffe9d6"; g.lineWidth = 3; line(TOW[0], TOW[1], 128, 146); g.stroke(); line(-.12, TOW[0], 60, 146); g.stroke(); line(TOW[1], 1.14, 60, 146); g.stroke();
      g.lineWidth = 1; g.strokeStyle = "rgba(255,238,220,.75)"; g.beginPath(); for (let i = 1; i < 22; i++) { const v = i / 22, q = mix(TOW[0], TOW[1], v), [x, y] = D(q); g.moveTo(x, y); g.lineTo(x, y - size(q) * (146 - 128 * 4 * v * (1 - v))); } g.stroke();
      for (const [o, w, col] of [[9, 10, "#6e5580"], [0, 7, "#fff0e0"]]) { g.beginPath(); for (let q = -.1; q <= 1.15; q += .05) { const [x, y] = D(q); g.lineTo(x, y + o * size(q)); } g.strokeStyle = col; g.lineWidth = w; g.stroke(); } g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 26; i++) { const q = i / 25 * 1.2 - .08, [x, y] = D(q); glow(x, y - 4, 9 * size(q), [255, 214, 120], .8); } g.restore();
    }
    // 너덜겅 바위틈. 이끼 낀 바위들이 다가와 그 사이로 밤이 보인다
    function rocks(t, c) {
      const z = seg(t, 44, 46.2); bay(t, c); if (z <= 0) return; const r = 9 * 92 ** (z ** .9), cx = W / 2, cy = 420, im = pic.rock; g.save(); g.globalAlpha = seg(z, 0, .1);
      const ring = (q, n, sd) => { g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU, w = q * (.9 + rnd(i + sd) * .2); g.lineTo(cx + Math.cos(a) * w * .8, cy + Math.sin(a) * w * 1.15); } g.closePath(); };
      for (const [m, col] of [[4.6, "#141d2c"], [3.1, "#1d2a38"], [2, "#263745"]]) { ring(r * m, 19, m * 9); g.fillStyle = col; g.fill(); if (im.naturalWidth) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + m, k = r * m * .0036 * (.9 + rnd(i + m) * .4); if (r * m > 2600) break; g.save(); g.translate(cx + Math.cos(a) * r * m * .74, cy + Math.sin(a) * r * m * 1.06); g.rotate(a - Math.PI / 2 + (rnd(i) - .5) * .4); g.scale(k, k); g.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight * .9, -240, -150, 480, 210); g.restore(); } ring(r * m, 19, m * 9); g.fillStyle = `rgba(14,22,46,${.1 + .13 * m})`; g.fill(); }
      ring(r, 15, 3); g.save(); g.clip(); const k = clamp(r * 1.9 / HH, .02, 1); g.translate(mix(cx, W / 2, k), mix(cy, HH / 2, k)); g.scale(k, k); g.translate(-W / 2, -HH / 2); g.globalAlpha = 1; temple(t, c); g.restore();
      if (im.naturalWidth && r < 1500) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .3, s = r * .0042 * (.85 + rnd(i + 30) * .4); g.save(); g.translate(cx + Math.cos(a) * r * .92, cy + Math.sin(a) * r * 1.3); g.rotate(a - Math.PI / 2 + (rnd(i + 9) - .5) * .5); g.scale(s, s); g.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight * .9, -240, -120, 480, 210); g.restore(); } g.restore();
    }
    // 동짓날 밤의 절 → 부엌 → 꺼진 아궁이에 불이 돌아온다
    const temple = (t, c) => { const e = seg(t, 46.6, 49) ** 1.2; dive("temple", [.478, .525, .625, .645], [.5, .53, 1.06 + seg(t, 44.6, 46.6) * .08], e, null, e > .02 ? () => kitchen(t, c) : null, (m, x, y, w) => glow(x, y, w * 1.5, [255, 204, 110], .5 * (1 - e))); if (e < .8) snow(c, 1 - e); };
    const snow = (c, a) => { g.fillStyle = `rgba(235,242,255,${.8 * a})`; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc((rnd(i) * 430 + Math.sin(c * .7 + i) * 18 + 430) % 430 - 20, (rnd(i + 60) * 900 + c * (22 + rnd(i) * 26)) % 900 - 28, 1 + rnd(i + 9) * 2, 0, TAU); g.fill(); } };
    function kitchen(t, c) {
      const fire = ease(seg(t, 49.7, 50.4)), e = seg(t, 53.4, 55.4) ** 1.2, HE = [.42, .63, .665, .79], v = [.52, .56, 1.06], fl = 1 + Math.sin(c * 9) * .04 + Math.sin(c * 23) * .03;
      const arch = (x, y, w, h) => { g.moveTo(x - w / 2, y + h / 2); g.lineTo(x - w / 2, y); g.bezierCurveTo(x - w / 2, y - h * .72, x + w / 2, y - h * .72, x + w / 2, y); g.lineTo(x + w / 2, y + h / 2); };
      const m = dive("dark", HE, v, e, arch, null); if (fire && pic.lit.naturalWidth) { g.globalAlpha = fire; g.drawImage(pic.lit, m.x, m.y, m.w, m.h); g.globalAlpha = 1; }
      dive("lit", HE, v, e, arch, e > .01 ? () => beacon(t, c) : null, (q, x, y, w, h) => { if (fire) glow(x, y, w * 1.6 * fl, [255, 150, 50], .34 * fire * (1 - e)); }, ); if (fire < 1 && !e) { const n = dive("dark", HE, v, 0, arch, null); g.globalAlpha = fire; g.drawImage(pic.lit, n.x, n.y, n.w, n.h); g.globalAlpha = 1; glow(n.X(.54), n.Y(.75), 170 * fl, [255, 150, 50], .34 * fire); }
      if (fire) motes(18, 160, c, [255, 170, 70], 90, 2.6);
      const inn = seg(t, 50.1, 51.4), away = ease(seg(t, 53.1, 54)), k = back(inn) * (1 - away), hx = m.X(.543), hy = m.Y(.79); if (k > 0) who("bul", mix(hx, W / 2, ease(inn) * (1 - away)), mix(hy, 742, ease(inn) * (1 - away)) - Math.sin(inn * Math.PI) * 90, mix(40, 300, k), c, { lit: [255, 170, 70], a: clamp(k * 4) });
    }
    // 아궁이 불이 봉수대 불이 되고, 뒤로 물러나면 산이 아니라 거북이다
    let soft = null; const feather = () => { if (soft || !pic.beacon.naturalWidth) return soft; const a = document.createElement("canvas"); a.width = 720; a.height = 800; const x = a.getContext("2d"); x.drawImage(pic.beacon, 0, 0, 720, 800); x.globalCompositeOperation = "destination-in"; x.translate(350, 430); x.scale(1, 1.12); const q = x.createRadialGradient(0, 0, 290, 0, 0, 352); q.addColorStop(0, "#000"); q.addColorStop(1, "#0000"); x.fillStyle = q; x.fillRect(-500, -500, 1000, 1000); return soft = a; };
    function beacon(t, c) {
      const im = pic.turtle, e = ease(seg(t, 55, 58.6)), S = 9.4 * (.66 / 9.4) ** e * (1 - seg(t, 58.6, 62) * .04), w = 782 * S, h = w * 800 / 720, X = mix(W / 2, 241, e) - .59 * w, Y = mix(430, 436, e) - .36 * h; g.fillStyle = "#1c2b5c"; g.fillRect(-60, -60, W + 120, HH + 120);
      if (im.naturalWidth) { g.drawImage(im, 0, 0, im.naturalWidth, 2, X, -60, w, Math.max(0, Y + 62)); g.drawImage(im, 0, im.naturalHeight - 2, im.naturalWidth, 2, X, Y + h - 1, w, Math.max(0, HH + 60 - Y - h)); g.drawImage(im, X, Y, w, h); }
      const bw = .188 * w, bh = bw * 800 / 720, bx = X + .5007 * w, by = Y + .3 * h, a = 1 - seg(t, 57.1, 57.7); if (a > 0) { const px = X + .605 * w, py = Y + .312 * h, q = g.createRadialGradient(px, py, 0, px, py, .078 * w); q.addColorStop(0, rgb([58, 72, 118], a)); q.addColorStop(.7, rgb([58, 72, 118], a)); q.addColorStop(1, rgb([58, 72, 118], 0)); g.fillStyle = q; g.fillRect(px - .09 * w, py - .09 * w, .18 * w, .18 * w); const full = pic.beacon, fa = 1 - seg(t, 55.3, 56.2); g.globalAlpha = a; if (feather()) g.drawImage(soft, bx, by, bw, bh); if (fa && full.naturalWidth) { g.globalAlpha = fa; g.drawImage(full, bx, by, bw, bh); } g.globalAlpha = 1; }
      g.save(); g.globalCompositeOperation = "lighter"; for (const [u, v, r] of [[.59, .35, .15], [.14, .345, .07], [.375, .28, .07], [.89, .22, .06], [.825, .31, .06]]) glow(X + u * w, Y + v * h, r * w * (1 + Math.sin(c * 8 + u * 30) * .09), [255, 146, 50], .5 * e); g.restore();
      g.fillStyle = vgrad(560, HH, "rgba(8,16,38,0)", "rgba(8,16,38,.82)"); g.fillRect(-60, 560, W + 120, HH - 500); for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(255,246,214,${seg(t, 56.5, 58) * (.35 + .45 * Math.sin(c * 1.6 + i * 2.1))})`; g.fillRect(rnd(i) * W, rnd(i + 99) * 250, 1.8, 1.8); }
      motes(12, 210, c, [255, 190, 100], 40, 2.4);
    }

    // 차례표: [언제까지, 장면]. 틈이 다 열리는 때에 다음 장면으로 넘어가서 이음매가 없다
    const DIVE = t => seg(t, 2.6, 6) ** 1.1, RISE = t => 1 - ease(seg(t, 61.4, 64.6));
    const CUTS = [[6, (t, c) => hero(t, c, DIVE(t), () => sea(t, c))], [10, sea], [16.5, storm], [23, unbong], [26.7, pond], [30, sky2], [32, woods], [34.9, gate], [41.5, door], [44, bay], [46.2, rocks], [49, temple], [55.4, kitchen], [61.4, beacon], [99, (t, c) => hero(t, c, RISE(t), () => beacon(t, c))]];
    const shade = bake(195, 422, x => { const q = x.createRadialGradient(97, 211, 120, 97, 211, 270); q.addColorStop(0, "#0000"); q.addColorStop(1, "rgba(6,20,40,.42)"); x.fillStyle = q; x.fillRect(0, 0, 195, 422); });
    function draw(p, c) {
      const t = p * LEN, run = calm ? 0 : bell(t, 5, 6.5, 60, 63) * (1 - M.reduce((a, m) => Math.max(a, bell(t, m.at[0] - .6, m.at[0], m.at[3], m.at[3] + .6)), 0)), sx = Math.sin(t * 4.2) * 2.6 * run + look.x * 6, sy = -Math.abs(Math.sin(t * 4.2)) * 6 * run + look.y * 6;
      g.setTransform(R, 0, 0, R, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.save(); g.translate(W / 2 + sx, HH / 2 + sy); g.scale(1.03, 1.03); g.rotate(Math.sin(t * 2.1) * .004 * run); g.translate(-W / 2, -HH / 2);   // 산들의 눈높이처럼 살짝 흔들린다
      CUTS.find(x => t <= x[0])[1](t, c); gull(t, c); g.restore(); g.drawImage(shade, 0, 0, W, HH);
      g.fillStyle = vgrad(650, HH, "rgba(6,24,40,0)", "rgba(6,24,40,.62)"); g.fillRect(0, 650, W, HH - 650);
    }
    const look = { x: 0, y: 0, tx: 0, ty: 0 }; el.addEventListener("pointermove", e => { const b = el.getBoundingClientRect(); look.tx = (e.clientX - b.left) / b.width * 2 - 1; look.ty = (e.clientY - b.top) / b.height * 2 - 1; });

    /* ── 글자 ── */
    const put = (e, v, y = 0) => { const o = v < .01 ? "off" : ""; if (e._o !== o) { e._o = o; e.classList.toggle("off", !!o); } if (e._v !== v) { e._v = v; e.style.opacity = v; if (y) e.style.transform = `translateY(${((1 - v) * y).toFixed(1)}px)`; } };
    const text = (e, s) => { if (e._t !== s) { e._t = s; e.innerHTML = s; } };
    let now = -1, topped = -1;
    function words(p) {
      if (calm) { look.tx = look.ty = 0; } look.x += (look.tx - look.x) * .06; look.y += (look.ty - look.y) * .06;
      const t = p * LEN, i = Math.max(0, M.findIndex(m => t < m.at[3] + .1)), last = t > M[4].at[3] ? 4 : i, m = M[last], a = m.at, on = hello ? 0 : bell(t, a[0], a[0] + .5, a[3] - .5, a[3]), first = hello ? 1 : 1 - seg(t, 1.4, 2.6), end = hello ? 0 : seg(t, 66, 67);
      put(E.logo, Math.max(first, hello ? 0 : seg(t, 64.4, 65.4)), -14); put(E.tap, hello ? 0 : first, 12); put(E.sub, hello ? 1 : end, 12); text(E.sub, hello ? "오늘도 같이 달리자!" : "산마다 이야기가 하나씩 살아.\n어느 산부터 깨울까?");
      put(E.name, on, 18); put(E.alt, on, 18); put(E.q, on * seg(t, a[1], a[1] + .6), 18); el.classList.toggle("day", !!m.day);
      text(E.alt, `코스에서 가장 높은 곳, 약 <b>${Math.round(mix(m.lo, m.hi, ease(seg(t, a[0] + .1, a[1]))))}m</b>`);
      if (now !== last) { now = last; text(E.name, m.n); text(E.q, m.q); tabs.forEach((b, j) => { b.classList.toggle("now", j === last); b.toggleAttribute("aria-current", j === last); }); }
      const bar = hello ? 0 : Math.min(1 - first, 1 - seg(t, 64.6, 65.6)); put(E.nav, bar); put(E.run, calm ? 0 : bar); put(E.skip, hello ? 1 : 1 - end); put(E.go, end, 14);
      let j = 0; while (j < 5 && p > STOPS[j + 1]) j++; E.done.style.transform = `scaleX(${clamp((j - .5 + (j < 5 ? seg(p, STOPS[j], STOPS[j + 1]) : 1)) / 5)})`;
      if (on > 0 && topped < last) { topped = last; if (!calm && !hello) opt.fx?.(m.fx); } if (t < a[0] && topped >= last) topped = last - 1;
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
      if (glide !== null) { const d = glide - goal, s = dt * Math.max(.05, Math.abs(d) * .8); if (Math.abs(d) <= s) { goal = glide; glide = null; } else goal += Math.sign(d) * s; }
      if (Math.abs(fling) > .002 && !drag) { goal = clamp(goal + fling * dt); fling *= Math.exp(-dt * 3.2); }
      cur = calm || Math.abs(goal - cur) < 1e-5 ? goal : cur + (goal - cur) * (1 - Math.exp(-dt / .16));
      const p = hello ? seg(clock, 0, 2.7) * 1.2 / LEN : cur; if (hello && clock > 2.7) finish();
      const sig = calm ? p + "|" + pics.filter(i => i.naturalWidth).length + !!SandeulRunner.img.naturalWidth : ""; if (!calm || sig !== frozen) { frozen = sig; draw(p, calm ? 1 : clock); } words(p);
      requestAnimationFrame(tick);
    }
    const PER = 1 / 7600;                                            // 7600점을 밀면 처음부터 끝까지 간다
    E.hit.addEventListener("pointerdown", e => { moved = false; if (hello || calm) return; drag = { x: e.clientX, y: e.clientY, d: 0, at: performance.now(), v: 0 }; fling = 0; E.hit.setPointerCapture(e.pointerId); });
    E.hit.addEventListener("pointermove", e => { if (!drag) return; const d = (e.clientX - drag.x) + (drag.y - e.clientY); if (!moved && Math.abs(d) < 8) return; const t = performance.now(), q = d - drag.d; if (!moved) { moved = true; wake(); } drag.v = mix(drag.v, q * PER / Math.max(.008, (t - drag.at) / 1000), .4); drag.d = d; drag.at = t; nudge(q * PER); });
    const drop = () => { if (drag && moved && performance.now() - drag.at < 80) fling = clamp(drag.v, -.2, .2); drag = null; }; E.hit.addEventListener("pointerup", drop); E.hit.addEventListener("pointercancel", drop);
    E.hit.addEventListener("click", () => { if (moved) { moved = false; return; } if (hello) return finish(); wake(); if (calm) next(1); else if (ride) setRide(false); else if (goal < 1) setRide(true); });
    el.addEventListener("wheel", e => { e.preventDefault(); if (hello || calm) return; wake(); fling = 0; nudge(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) / 9500); }, { passive: false });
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
