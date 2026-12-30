// 산들 달리기: 그림 여러 장을 넘기는 대신, 관절별 조각을 매 순간 계산해 움직인다. 두 다리가 번갈아 나간다.
"use strict";
window.SandeulRunner = (() => {
  const P = /*PARTS*/null, SRC = "/*ATLAS*/", img = new Image(); img.src = SRC;
  const rad = Math.PI / 180, HIP = [236, 424], KNEE = [153, 515], ANK = [112, 620], TAU = Math.PI * 2;
  const L1 = Math.hypot(KNEE[0] - HIP[0], KNEE[1] - HIP[1]), L2 = Math.hypot(ANK[0] - KNEE[0], ANK[1] - KNEE[1]);
  const A1 = Math.atan2(HIP[0] - KNEE[0], KNEE[1] - HIP[1]) / rad, A2 = Math.atan2(KNEE[0] - ANK[0], ANK[1] - KNEE[1]) / rad, SOLE = 17;
  // 한 걸음 주기: [때, 허벅지(앞+), 무릎 굽힘, 발끝 들림]
  const GAIT = [[0, 27, 16, 10], [.09, 20, 30, 0], [.2, 3, 32, 0], [.33, -19, 20, -32], [.43, -20, 46, -62], [.55, -2, 88, -78], [.67, 30, 102, -56], [.79, 51, 80, -20], [.9, 45, 34, 8]];
  // 주기가 이어지는 부드러운 곡선(단조 아님, 캣멀롬)
  const curve = (p, k) => { p = ((p % 1) + 1) % 1; const n = GAIT.length; let i = n - 1; for (let j = 0; j < n; j++) if (GAIT[j][0] <= p) i = j; const g = j => GAIT[((j % n) + n) % n], t = j => g(j)[0] + Math.floor(j / n), a = t(i), b = t(i + 1), u = (p - a) / (b - a), y0 = g(i)[k], y1 = g(i + 1)[k], m0 = (y1 - g(i - 1)[k]) / (b - t(i - 1)) * (b - a), m1 = (g(i + 2)[k] - y0) / (t(i + 2) - a) * (b - a); return y0 * (2 * u ** 3 - 3 * u * u + 1) + m0 * (u ** 3 - 2 * u * u + u) + y1 * (3 * u * u - 2 * u ** 3) + m1 * (u ** 3 - u * u); };
  const leg = p => { const th = curve(p, 1), sh = th - Math.max(4, curve(p, 2)), ft = curve(p, 3), kx = -Math.sin(th * rad) * L1, ky = Math.cos(th * rad) * L1, ax = kx - Math.sin(sh * rad) * L2, ay = ky + Math.cos(sh * rad) * L2; return { th, sh, ft, kx, ky, ax, ay }; };
  // 발바닥에서 가장 낮은 점까지의 거리(엉덩이 기준)
  const low = p => { const l = leg(p), r = (l.ft - 0) * rad; let m = 0; for (const [x, y] of [[-88, 54], [18, 58], [-60, 58]]) m = Math.max(m, l.ay + x * Math.sin(r) + y * Math.cos(r)); return m; };
  const NB = 80, bob = (() => { let a = []; for (let i = 0; i < NB; i++) { const p = i / NB, q = p % .5; a.push(Math.max(low(p), low(p + .5)) + (q > .34 ? Math.sin((q - .34) / .16 * Math.PI) * 27 : 0)); } for (let k = 0; k < 3; k++) a = a.map((v, i) => (a[(i + NB - 1) % NB] + v * 2 + a[(i + 1) % NB]) / 4); return a; })();
  const hipH = p => { const x = (((p % 1) + 1) % 1) * NB, i = x | 0; return bob[i] + (bob[(i + 1) % NB] - bob[i]) * (x - i); };

  // 물결치는 조각은 따로 그린 뒤 한 번에 옮겨서 세로 이음매가 보이지 않게 한다
  const pads = {}, pad = n => { const m = P[n]; let x = pads[n]; if (!x) { const c = document.createElement("canvas"); c.width = m[2]; c.height = m[3] + 48; x = pads[n] = c.getContext("2d"); } x.clearRect(0, 0, m[2], m[3] + 48); return x; };
  // g: 캔버스, p: 걸음 주기(1 = 왼발+오른발), k: 크기. 원점은 발 아래 땅
  function draw(g, p, k, t) {
    if (!img.naturalWidth) return false;
    const G = g, c = p * TAU, put = n => { const m = P[n]; g.drawImage(img, m[0], m[1], m[2], m[3], m[4], m[5], m[2], m[3]); };
    const turn = (x, y, a, f) => { g.save(); g.translate(x, y); g.rotate(a * rad); g.translate(-x, -y); f(); g.restore(); };
    // 세로로 잘게 나눠 물결치게 그린다(머리카락, 옷끈)
    const flow = (n, x0, amp, len, sp, lag) => { const g = pad(n); const m = P[n], s = 3; const fix = Math.round(clampN(x0 - m[4], 0, m[2])); if (fix > 0) g.drawImage(img, m[0], m[1], fix, m[3], 0, 24, fix, m[3]); for (let x = fix; x < m[2]; x += s) { const w = Math.min(s, m[2] - x), u = (m[4] + x - x0) / 400, d = amp * Math.pow(Math.max(0, u), 1.25) * Math.sin(c * sp - (m[4] + x - x0) / len + lag); g.drawImage(img, m[0] + x, m[1], w, m[3], x, 24 + d, w, m[3]); } G.drawImage(g.canvas, m[4], m[5] - 24); };
    const swing = Math.cos((p - .84) * TAU), h = hipH(p);           // swing 1: 가까운 다리가 앞
    const limb = (q, far) => {
      const l = leg(q);
      g.save(); g.translate(HIP[0] + (far ? 16 : 0), HIP[1]);
      // 정강이와 신발
      g.save(); g.translate(l.kx, l.ky); g.rotate((l.sh - A2) * rad); g.fillStyle = far ? "#d99763" : "#f0b27c"; g.beginPath(); g.arc(1, 0, 27, 0, 7); g.fill(); g.translate(-KNEE[0], -KNEE[1]); put(far ? "shinF" : "shin"); g.restore();
      g.save(); g.translate(l.ax, l.ay); g.rotate((l.ft - SOLE) * rad); g.translate(-ANK[0], -ANK[1]); put(far ? "shoeF" : "shoe"); g.restore();
      // 바지
      g.rotate((l.th - A1) * rad); g.translate(-HIP[0], -HIP[1]); put(far ? "thF" : "thA"); g.restore();
    };
    // 팔: w 1이면 앞, -1이면 뒤. 팔꿈치를 굽힌 채 어깨에서 흔들고, 앞으로 올 때 조금 더 굽힌다
    const arm = (x, y, w, far) => {
      const up = far ? -20 + 43 * w : -17 + 33 * w, bend = far ? 96 : 80 + 9 * w, f = far ? "F" : "", AX = 62.8;   // 각도: 아래가 0, 앞이 +
      g.save(); g.translate(x, y); g.rotate(up * rad); g.scale(.86, 1);
      g.save(); g.rotate(AX * rad); g.translate(-250, -298); put("upper" + f); g.restore(); g.restore();
      const L = 65, ex = x - Math.sin(up * rad) * L, ey = y + Math.cos(up * rad) * L;
      g.save(); g.translate(ex, ey); g.rotate((up + bend) * rad); g.scale(-.84, far ? .94 : 1.04); g.rotate(AX * rad); g.translate(-308, -327); put("fore" + f); g.restore();
    };
    g.save(); g.scale(k, k); g.translate(-HIP[0], -HIP[1] - h);
    const lean = -5 - 1.4 * Math.cos(2 * c - .6), top = f => turn(HIP[0], HIP[1], lean, f);
    // 옷끈(몸 뒤)
    top(() => { const s = Math.sin(c * 2 - .5) * 4; g.lineCap = "round"; for (const [w, col] of [[17, "#5f9470"], [13, "#8fc399"], [4, "#b5dcb4"]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(268, 348); g.bezierCurveTo(310, 372, 345, 358 + s, 392, 334); g.stroke(); } flow("ribU", 385, 34, 46, 2, 0); flow("ribL", 325, 30, 52, 2, .8); });
    limb(p + .5, true);
    g.fillStyle = "#22384f"; g.beginPath(); g.ellipse(HIP[0] + 4, HIP[1] + 4, 74, 40, 0, 0, 7); g.fill();
    limb(p, false);
    top(() => {
      const nod = 1.6 * Math.cos(2 * c + .5), dy = 2.2 * Math.sin(2 * c + .4);
      arm(147, 299, swing, true);
      put("torso");
      g.save(); g.translate(0, dy); turn(200, 245, nod + 2, () => flow("head", 250, 13, 95, 2, .4)); g.restore();
      arm(247, 298, -swing, false);
      g.save(); g.translate(Math.sin(t * 1.3) * 7, Math.sin(t * 2.6) * 8 + dy - 4); turn(440, 45, Math.sin(t * 2.6 + 1) * 4, () => put("gull")); g.restore();
    });
    g.restore(); return true;
  }
  const clampN = (x, a, b) => Math.min(b, Math.max(a, x));
  return { draw, img };
})();
