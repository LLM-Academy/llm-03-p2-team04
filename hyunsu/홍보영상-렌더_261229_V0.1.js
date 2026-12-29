// 부싼 홍보영상 20초 (9:16, 1080x1920, 30fps) 렌더 코드
// 실행: node 홍보영상-렌더_261229_V0.1.js <저장소 경로> <node_modules가 있는 작업 폴더> [미리보기 초 목록]
const fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process');
const [, , repo, work, previews] = process.argv;
const puppeteer = require(path.join(work, 'node_modules/puppeteer-core'));
const ffmpeg = require(path.join(work, 'node_modules/ffmpeg-static'));
const FPS = 30, DUR = 20;

const files = {
  bus: 'hyunsu/홍보영상-시안1-버스_261229_V0.1.jpg',
  run: 'hyunsu/홍보영상-시안2-부산_261229_V0.1.jpg',
  map: 'hyunsu/홍보영상-지도화면_261229_V0.1.png',
  sandeul: 'ayeon/brand/캐릭터 산들/산들러닝화수정버전_261228_V0.1.png',
  logo: 'ayeon/brand/부싼 로고/부싼로고-앱색청록_261228_V0.1.png',
};

// ---------- 소리 합성 ----------
function makeAudio(file) {
  const SR = 44100, n = SR * DUR, L = new Float32Array(n);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const add = (t, len, fn) => { const s = Math.floor(t * SR), e = Math.min(n, s + Math.floor(len * SR)); for (let i = s; i < e; i++) L[i] += fn((i - s) / SR); };
  const note = m => 440 * Math.pow(2, (m - 69) / 12);
  const piano = (t, m, v = .12) => add(t, 2.2, x => v * Math.exp(-2.2 * x) * Math.min(1, x * 200) * (Math.sin(6.283 * note(m) * x) + .35 * Math.sin(12.566 * note(m) * x) + .12 * Math.sin(18.85 * note(m) * x)));
  // 비 + 버스 엔진 (0~9초)
  let lp = 0, prev = 0;
  add(0, 9.6, x => { const w = rnd(); lp += .25 * (w - lp); const hp = lp - prev; prev = lp; const f = Math.min(1, x * 2) * (x > 8 ? Math.max(0, (9.6 - x) / 1.6) : 1); return f * (hp * .22 + lp * .025 + .018 * Math.sin(6.283 * 55 * x) + .01 * Math.sin(6.283 * 82 * x)); });
  [[.3, 57], [1.1, 64], [1.9, 60], [2.7, 62], [3.5, 53], [4.3, 60], [5.1, 65], [5.5, 72], [6.3, 69], [7.1, 67], [7.9, 72], [8.7, 76]].forEach(([t, m]) => piano(t, m));
  [3.25, 3.75, 4.25, 4.7].forEach(t => add(t, .05, x => .2 * rnd() * Math.exp(-120 * x)));
  [[5.0, 88], [5.08, 95]].forEach(([t, m]) => add(t, 1.2, x => .12 * Math.exp(-4 * x) * Math.sin(6.283 * note(m) * x)));
  add(7.7, .12, x => .25 * Math.exp(-40 * x) * Math.sin(6.283 * 600 * x));
  // 숨 고르기 뒤 상승음
  let r = 0; add(10.35, .65, x => { r += (.02 + x * .5) * (rnd() - r); return r * x * .55; });
  // 청춘 밴드 (11초~, 150bpm)
  const beat = .4, chords = [[48, 60, 64, 67], [43, 59, 62, 67], [45, 60, 64, 69], [41, 60, 65, 69]];
  const kick = t => add(t, .25, x => .55 * Math.exp(-14 * x) * Math.sin(6.283 * (50 * x + 4 * (1 - Math.exp(-30 * x)))));
  const snare = t => add(t, .2, x => .22 * Math.exp(-22 * x) * (rnd() + .5 * Math.sin(6.283 * 190 * x)));
  const hat = t => { let p = 0; add(t, .06, x => { const w = rnd(), h = w - p; p = w; return .05 * h * Math.exp(-60 * x); }); };
  const guitar = (t, m, v) => add(t, .38, x => { const p = (note(m) * x) % 1; return v * Math.exp(-6 * x) * Math.min(1, x * 300) * ((2 * p - 1) * .5 + Math.sin(6.283 * p) * .5); });
  add(11, 1.6, x => { const w = rnd(); return .16 * w * Math.exp(-3 * x); });
  for (let i = 0, t = 11; t < 19.35; i++, t = 11 + i * beat) {
    kick(t); if (i % 2) snare(t); hat(t); hat(t + beat / 2);
    const c = chords[Math.floor(i / 4) % 4];
    guitar(t, c[0], .14); guitar(t + beat / 2, c[0], .1);
    c.slice(1).forEach(m => guitar(t + beat / 2, m, .045));
  }
  [76, 79, 81, 79, 74, 79, 83, 79, 76, 81, 84, 81, 77, 81, 84, 86, 88, 86, 84, 79].forEach((m, i) => { const t = 11.4 + i * .4; if (t < 19.2) add(t, .5, x => .09 * Math.min(1, x * 40) * Math.exp(-3 * x) * Math.sin(6.283 * note(m) * x + .5 * Math.sin(6.283 * 5.5 * x))); });
  kick(19.4); [48, 60, 64, 67, 72].forEach(m => guitar(19.4, m, .1)); [72, 76, 79, 84].forEach(m => piano(19.4, m, .07));
  // WAV
  const b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) { const fade = i > n - SR * .3 ? (n - i) / (SR * .3) : 1; b.writeInt16LE(Math.round(Math.tanh(L[i] * 1.1) * fade * 30000), 44 + i * 2); }
  fs.writeFileSync(file, b);
}

// ---------- 화면 (브라우저 안에서 실행) ----------
async function setup(src) {
  const load = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
  const I = {}; for (const k in src) I[k] = await load(src[k]);
  const W = 1080, H = 1920;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.imageSmoothingQuality = 'high';
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // 흰 바탕 지우기 (바깥에서 이어진 흰색만)
  function cut(img) {
    const c = mk(img.width, img.height), x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data, w = c.width, h = c.height, seen = new Uint8Array(w * h), st = [];
    for (let i = 0; i < w; i++) st.push(i, i + (h - 1) * w); for (let j = 0; j < h; j++) st.push(j * w, j * w + w - 1);
    while (st.length) { const i = st.pop(); if (seen[i]) continue; seen[i] = 1; const q = i * 4; if (p[q + 3] > 10 && Math.min(p[q], p[q + 1], p[q + 2]) < 236) continue; p[q + 3] = 0; const a = i % w, b = (i / w) | 0; if (a > 0) st.push(i - 1); if (a < w - 1) st.push(i + 1); if (b > 0) st.push(i - w); if (b < h - 1) st.push(i + w); }
    x.putImageData(d, 0, 0); return c;
  }
  const logo = cut(I.logo), sandeul = cut(I.sandeul);

  // 9:16 지도 화면 (양옆은 가장자리 색을 늘려 채움)
  const MS = H / I.map.height, MW = I.map.width * MS, MX = (W - MW) / 2;
  const mapFull = mk(W, H); { const x = mapFull.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(I.map, 0, 0, 1, I.map.height, 0, 0, MX + 2, H); x.drawImage(I.map, I.map.width - 1, 0, 1, I.map.height, MX + MW - 2, 0, MX + 2, H); x.drawImage(I.map, MX, 0, MW, H); }
  const MP = (x, y) => [MX + x * MS, y * MS];

  const clamp = v => Math.max(0, Math.min(1, v)), seg = (t, a, b) => clamp((t - a) / (b - a));
  const ease = v => v * v * (3 - 2 * v), out = v => 1 - Math.pow(1 - v, 3), lerp = (a, b, v) => a + (b - a) * v;
  const R = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };

  // 그림의 (cx,cy 비율) 지점을 화면 가운데에 두고 z배 확대
  function cam(img, cx, cy, z, filter, dx = 0, dy = 0) {
    const s = Math.max(W / img.width, H / img.height) * z, w = img.width * s, h = img.height * s;
    const x = Math.min(0, Math.max(W - w, W / 2 - cx * w)) + dx, y = Math.min(0, Math.max(H - h, H / 2 - cy * h)) + dy;
    g.filter = filter || 'none'; g.drawImage(img, x, y, w, h); g.filter = 'none';
    return (px, py) => [x + px * w, y + py * h];
  }
  const rr = (x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
  const text = (s, x, y, size, color, weight = 700, align = 'center') => { g.font = `${weight} ${size}px "Malgun Gothic"`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y); };
  function glow(x, y, r, color) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, color); gr.addColorStop(1, color.replace(/[\d.]+\)$/, '0)')); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }

  function rain(t, map, amount) {
    g.save(); g.beginPath();
    [[0, 0], [.50, 0], [.53, .24], [.34, .30], [.30, .50], [.37, .60], [0, .76]].forEach(([a, b], i) => { const [x, y] = map(a, b); i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.clip();
    g.strokeStyle = 'rgba(215,232,245,.34)'; g.lineWidth = 2.5;
    for (let i = 0; i < 90 * amount; i++) { const x = R(i) * W * .7, y = ((R(i + 9) * H + t * (900 + R(i + 3) * 700)) % H); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 10, y + 34 + R(i + 5) * 40); g.stroke(); }
    for (let i = 0; i < 26; i++) { const x = R(i + 40) * W * .62, y = (R(i + 51) * H * .7 + t * (30 + R(i) * 90) * (.6 + .4 * Math.sin(t * 3 + i))) % (H * .75); g.fillStyle = 'rgba(230,242,255,.6)'; g.beginPath(); g.ellipse(x, y, 4, 6, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(230,242,255,.18)'; g.fillRect(x - 1.5, y - 50, 3, 46); }
    g.restore();
  }

  // 0~3초 버스
  function sBus(t) {
    const p = ease(seg(t, 0, 3));
    const m = cam(I.bus, lerp(.5, .52, p), lerp(.5, .43, p), lerp(1.02, 1.2, p), 'saturate(.8) brightness(.93)', Math.sin(t * 9) * 1.2, Math.sin(t * 13) * 2);
    rain(t, m, 1);
    const b = seg(t, 1.2, 2.8);
    if (b > 0 && b < 1) for (let i = 0; i < 6; i++) { const [x, y] = m(.47, .455); const k = clamp(b * 1.4 - i * .08); glow(x - k * 190 - i * 8, y + Math.sin(i * 2) * 26 + k * 20, 30 + k * 90, `rgba(235,240,245,${.2 * (1 - k)})`); }
    g.fillStyle = `rgba(0,0,0,${1 - seg(t, 0, .5)})`; g.fillRect(0, 0, W, H);
  }
  function dimBus(t, a) { cam(I.bus, .5, .7, 1.5, 'blur(14px) saturate(.5) brightness(.5)'); g.fillStyle = `rgba(30,42,58,${a})`; g.fillRect(0, 0, W, H); }
  const phone = () => { rr(96, 130, 888, 1660, 96, '#0d1116'); rr(116, 150, 848, 1620, 78, '#e9ebee'); };
  function shoe(x, y, c) { g.strokeStyle = c; g.lineWidth = 10; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12, y - 62); g.lineTo(x + 58, y - 60); g.quadraticCurveTo(x + 80, y - 22, x + 150, y - 14); g.quadraticCurveTo(x + 166, y, x + 148, y + 12); g.lineTo(x + 8, y + 12); g.closePath(); g.stroke(); }

  // 3~5초 무채색 앱 넘기기
  function sScroll(t) {
    dimBus(t, .35); phone();
    const k = t - 3, sc = [.25, .75, 1.25, 1.7].reduce((s, a) => s + 520 * out(seg(k, a, a + .34)), 0);
    g.save(); g.beginPath(); g.roundRect(116, 150, 848, 1620, 78); g.clip();
    for (let i = 0; i < 9; i++) { const y = 230 + i * 520 - sc; if (y > H || y < -500) continue; rr(176, y, 728, 470, 40, i % 2 ? '#3a3d42' : '#cfd2d6'); const c = i % 2 ? '#a8adb3' : '#555a60'; shoe(456, y + 200, c); rr(236, y + 300, 420 - (i % 3) * 60, 34, 17, c); rr(236, y + 362, 300 + (i % 2) * 90, 24, 12, i % 2 ? '#666b72' : '#a5a9ae'); }
    g.restore();
    for (const a of [.25, .75, 1.25, 1.7]) { const v = seg(k, a - .08, a + .34); if (v > 0 && v < 1) { g.fillStyle = `rgba(90,96,104,${.4 * (1 - v * .6)})`; g.beginPath(); g.arc(760, 1470 - 420 * out(v), 62, 0, 7); g.fill(); } }
  }

  // 5~7초 부싼 소개 카드
  function sCard(t) {
    const k = t - 5; dimBus(t, .45);
    const s = .86 + .14 * out(seg(k, 0, .45)); g.save(); g.translate(540, 960); g.scale(s, s); g.translate(-540, -960);
    g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 60; rr(80, 150, 920, 1620, 70, '#fff'); g.shadowBlur = 0;
    const lw = 520; g.drawImage(logo, 540 - lw / 2, 205, lw, lw * logo.height / logo.width);
    g.save(); g.beginPath(); g.roundRect(130, 540, 820, 750, 50); g.clip();
    g.drawImage(I.map, 0, 100, 390, 357, 130, 540, 820, 750); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(130, 540, 820, 750);
    const sh = 640, sw = sh * sandeul.width / sandeul.height, bob = Math.abs(Math.sin(k * 9)) * 34;
    g.fillStyle = 'rgba(0,70,70,.2)'; g.beginPath(); g.ellipse(540, 1250, 190 - bob, 26, 0, 0, 7); g.fill();
    g.translate(540, 920 - bob); g.rotate(Math.sin(k * 9) * .035); g.drawImage(sandeul, -sw / 2, -sh / 2, sw, sh);
    g.restore();
    [['부싼', 1390, 108, '#0b4f52', .35], ['부산 트레일러닝 앱', 1520, 60, '#0d6a69', .55], ['AI가 찾아주는 나만의 산길', 1630, 56, '#0d6a69', .75]].forEach(([s2, y, z, c, a]) => { const v = out(seg(k, a, a + .4)); g.globalAlpha = v; text(s2, 540, y + 30 * (1 - v), z, c); g.globalAlpha = 1; });
    g.restore();
    const f = 1 - seg(k, 0, .25); if (f > 0) { g.fillStyle = `rgba(255,255,255,${f * .8})`; g.fillRect(0, 0, W, H); }
  }

  // 7~8초 얼굴에 비치는 빛
  function sFace(t) {
    const k = t - 7;
    const m = cam(I.bus, .52, .42, lerp(1.55, 1.85, out(seg(k, 0, 1))), `saturate(${lerp(.8, 1.25, seg(k, .1, .7))}) brightness(${lerp(.9, 1.08, seg(k, .1, .7))})`);
    rain(t, m, .6);
    g.globalCompositeOperation = 'screen'; const [x, y] = m(.54, .55); glow(x, y, 720, `rgba(70,230,190,${.55 * seg(k, .05, .5)})`); g.globalCompositeOperation = 'source-over';
    for (const [a, b] of [[.427, .41], [.53, .372]]) { const [ex, ey] = m(a, b), v = out(seg(k, .3, .6)); g.fillStyle = `rgba(245,255,252,${v})`; g.beginPath(); g.arc(ex, ey, 5 * v, 0, 7); g.fill(); }
    const v = seg(k, .65, 1); if (v > 0) { g.strokeStyle = `rgba(255,255,255,${1 - v})`; g.lineWidth = 12; g.beginPath(); g.arc(540, 1700, 40 + v * 500, 0, 7); g.stroke(); }
  }

  // 8~11초 지도 화면
  function sMap(t) {
    if (t < 9) { const v = out(seg(t, 8, 9)); dimBus(t, .4); const s = lerp(.55, 1, v); g.save(); g.translate(540, 960); g.scale(s, s); g.translate(-540, -960); g.beginPath(); g.roundRect(0, 0, W, H, 140 * (1 - v)); g.clip(); g.drawImage(mapFull, 0, 0); g.restore(); return; }
    g.drawImage(mapFull, 0, 0);
    if (t < 10) return; // 9~10초: 완전 정지 (1편과 2편의 이음새)
    const k = t - 10;
    // 캐릭터 이름표가 통통 튐
    [[288, 158, 96, 40, 0], [138, 228, 98, 40, .1], [294, 304, 86, 40, .2], [122, 414, 96, 40, .3], [238, 364, 96, 40, .05]].forEach(([x, y, w, h, d]) => {
      const v = seg(k, d, d + .45); if (v <= 0 || v >= 1) return; const s = 1 + .2 * Math.sin(v * Math.PI), [a, b] = MP(x, y);
      g.save(); g.translate(a + w * MS / 2, b + h * MS / 2 - 18 * Math.sin(v * Math.PI)); g.scale(s, s); g.shadowColor = 'rgba(0,40,60,.35)'; g.shadowBlur = 24; rr(-w * MS / 2, -h * MS / 2, w * MS, h * MS, h * MS / 2, '#fff'); g.shadowBlur = 0; g.beginPath(); g.roundRect(-w * MS / 2, -h * MS / 2, w * MS, h * MS, h * MS / 2); g.clip(); g.drawImage(I.map, x, y, w, h, -w * MS / 2, -h * MS / 2, w * MS, h * MS); g.restore();
    });
    // 황령산에 빛이 모임
    const [hx, hy] = MP(212, 325), v = seg(k, .35, 1);
    glow(hx, hy, 80 + 240 * v, `rgba(255,170,60,${.85 * v})`);
    for (let i = 0; i < 14; i++) { const a = i * .449 * 6.283, d = (1 - v) * 300 + 30; if (v > 0) { g.fillStyle = `rgba(255,245,200,${v})`; g.beginPath(); g.arc(hx + Math.cos(a) * d, hy + Math.sin(a) * d, 7, 0, 7); g.fill(); } }
  }

  function leaves(t, n, speed) {
    for (let i = 0; i < n; i++) { const x = ((R(i + 3) * 1500 - t * speed * (.5 + R(i))) % 1500 + 1500) % 1500 - 200, y = (R(i + 17) * H + t * 120 * R(i + 2) + Math.sin(t * 3 + i) * 50) % H; g.save(); g.translate(x, y); g.rotate(t * (1 + R(i) * 3) + i); g.fillStyle = i % 3 ? '#57b947' : '#a5d85a'; g.beginPath(); g.ellipse(0, 0, 20 + R(i) * 16, 9 + R(i) * 6, 0, 0, 7); g.fill(); g.restore(); }
  }
  function drops(t, n) { for (let i = 0; i < n; i++) { const x = R(i + 61) * W, y = ((R(i + 71) * H - t * (80 + 160 * R(i))) % H + H) % H, r = 6 + R(i + 5) * 16; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2.5; g.fillStyle = 'rgba(200,240,255,.22)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r * .3, y - r * .3, r * .22, 0, 7); g.fill(); } }
  function flare(t) { g.globalCompositeOperation = 'screen'; glow(1020 - t * 4, 80, 620, 'rgba(255,240,200,.55)'); for (let i = 1; i < 6; i++) glow(1020 - i * 170, 80 + i * 190 + Math.sin(t * 2 + i) * 14, 40 + R(i) * 70, 'rgba(160,220,255,.28)'); g.globalCompositeOperation = 'source-over'; }
  function lines(t, a) { g.strokeStyle = `rgba(255,255,255,${a})`; for (let i = 0; i < 34; i++) { const y = R(i + 90) * H, x = W - ((t * (2400 + R(i) * 1600) + R(i + 4) * 2000) % 2200); g.lineWidth = 2 + R(i) * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 140 + R(i + 1) * 260, y); g.stroke(); } }
  const BRIGHT = 'saturate(1.18) brightness(1.04)';

  // 11~12초 지도가 터지며 펼쳐짐
  function sBurst(t) {
    const k = t - 11, [hx, hy] = MP(212, 325);
    const z = 1 + 9 * Math.pow(seg(k, 0, .75), 2.2);
    g.save(); g.translate(lerp(hx, 540, seg(k, 0, .5)), lerp(hy, 960, seg(k, 0, .5))); g.scale(z, z); g.translate(-hx, -hy); g.drawImage(mapFull, 0, 0); g.restore();
    // 푸른 물결이 아래에서 위로 밀려오며 새 그림으로 칠함
    const v = ease(seg(k, .12, .85));
    if (v > 0) {
      const top = H + 140 - v * (H + 300), wave = x => top + Math.sin(x / 110 + k * 14) * 46 + Math.sin(x / 47 - k * 22) * 18;
      g.save(); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 20) g.lineTo(x, wave(x)); g.lineTo(W, H); g.closePath(); g.clip();
      cam(I.run, .6, .3, lerp(2.4, 1.5, out(seg(k, .1, 1))), BRIGHT); g.restore();
      g.strokeStyle = '#8fe3ff'; g.lineWidth = 30; g.beginPath(); for (let x = 0; x <= W; x += 20) x ? g.lineTo(x, wave(x)) : g.moveTo(x, wave(x)); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = 9; g.stroke();
    }
    for (let i = 0; i < 60; i++) { const a = R(i) * 6.283, d = out(k) * (300 + R(i + 1) * 1100), r = (8 + R(i + 2) * 30) * (1 - seg(k, .6, 1)); g.fillStyle = ['#fff', '#8fe3ff', '#3fb98a', '#ffc04d'][i % 4]; g.beginPath(); g.arc(540 + Math.cos(a) * d, 960 + Math.sin(a) * d + 300 * k * k, r, 0, 7); g.fill(); }
    const f = 1 - seg(k, 0, .22); if (f > 0) { g.fillStyle = `rgba(255,255,255,${f * .85})`; g.fillRect(0, 0, W, H); }
  }

  // 12~14초 발
  function sFeet(t) {
    const k = t - 12, step = (k % .4) / .4, kickY = Math.pow(1 - step, 3) * 30;
    const front = k >= 1, u = front ? k - 1 : k;
    const m = cam(I.run, front ? lerp(.68, .71, u) : lerp(.17, .2, u), .9, (front ? 2.5 : 2.7) + .1 * u + .12 * Math.pow(1 - step, 4), BRIGHT, 0, kickY);
    const [fx, fy] = front ? m(.69, .925) : m(.12, .87);
    for (let i = 0; i < 46; i++) { const a = -Math.PI * (.55 + R(i) * .5), d = out(step) * (80 + R(i + 7) * 420); g.fillStyle = i % 4 === 0 ? `rgba(120,85,45,${1 - step})` : `rgba(225,190,130,${(1 - step) * .9})`; g.beginPath(); g.arc(fx + Math.cos(a) * d, fy + Math.sin(a) * d + step * step * 260, 4 + R(i + 2) * 13 * (1 - step * .5), 0, 7); g.fill(); }
    lines(t, .5); leaves(t, 16, 900); drops(t, 14);
    const f = 1 - seg(k, 0, .15); if (f > 0) { g.fillStyle = `rgba(255,255,255,${f})`; g.fillRect(0, 0, W, H); }
  }

  // 14~17초 옆에서 → 얼굴
  function sRun(t) {
    const k = t - 14, bob = -Math.abs(Math.sin(k * Math.PI / .4)) * 22;
    if (k < 1.4) cam(I.run, lerp(.42, .55, ease(k / 1.4)), lerp(.56, .48, k / 1.4), 1.55, BRIGHT, 0, bob);
    else cam(I.run, .52, lerp(.31, .29, seg(k, 1.4, 3)), lerp(2.3, 2.65, out(seg(k, 1.4, 3))), BRIGHT, 0, bob * .6);
    lines(t, k < 1.4 ? .55 : .25); flare(t); leaves(t, 22, k < 1.4 ? 1100 : 500); drops(t, 22);
    const f = 1 - seg(k, 1.4, 1.6); if (k >= 1.4 && f > 0) { g.fillStyle = `rgba(255,255,255,${f})`; g.fillRect(0, 0, W, H); }
  }

  // 17~20초 부산 전경 + 문구
  function sEnd(t) {
    const k = t - 17, p = out(seg(k, 0, 1.8));
    cam(I.run, lerp(.72, .5, p), lerp(.46, .5, p), lerp(2.1, 1.0, p), BRIGHT, 0, Math.sin(k * 7) * 3 * p);
    flare(t); leaves(t, 12, 260); drops(t, 16);
    const a = out(seg(t, 18, 18.5)), b = out(seg(t, 18.45, 18.95));
    if (a > 0) { g.save(); g.shadowColor = 'rgba(0,40,90,.75)'; g.shadowBlur = 26; g.globalAlpha = a; for (let i = 0; i < 2; i++) { text('매일 보던 부산,', 540, 150 + 40 * (1 - a), 88, '#fff', 800); text('처음 달리는 부산.', 540, 270 + 40 * (1 - a), 88, '#fff', 800); } g.restore(); }
    if (b > 0) { g.save(); g.globalAlpha = b; const w = 290, h = w * logo.height / logo.width; g.translate(330, 1790); const s = 1.3 - .3 * b; g.scale(s, s); g.shadowColor = 'rgba(0,40,90,.3)'; g.shadowBlur = 24; rr(-w / 2 - 36, -h / 2 - 22, w + 72, h + 44, 44, '#fff'); g.shadowBlur = 0; g.drawImage(logo, -w / 2, -h / 2, w, h); g.restore(); }
  }

  window.frame = t => {
    g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    (t < 3 ? sBus : t < 5 ? sScroll : t < 7 ? sCard : t < 8 ? sFace : t < 11 ? sMap : t < 12 ? sBurst : t < 14 ? sFeet : t < 17 ? sRun : sEnd)(t);
    return cv.toDataURL('image/jpeg', .93).split(',')[1];
  };
}

(async () => {
  const src = {};
  for (const [k, f] of Object.entries(files)) src[k] = `data:image/${f.endsWith('jpg') ? 'jpeg' : 'png'};base64,` + fs.readFileSync(path.join(repo, f)).toString('base64');
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, protocolTimeout: 600000 });
  const page = await browser.newPage();
  await page.evaluate(setup, src);
  const shot = async t => Buffer.from(await page.evaluate(x => window.frame(x), t), 'base64');
  if (previews) {
    for (const [i, t] of previews.split(',').entries()) fs.writeFileSync(path.join(work, `p${String(i).padStart(2, '0')}.jpg`), await shot(+t));
  } else {
    const wav = path.join(work, 'audio.wav'); makeAudio(wav);
    const out = path.join(repo, 'hyunsu/홍보영상_261229_V0.1.mp4');
    const ff = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', wav, '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = 0; i < FPS * DUR; i++) if (!ff.stdin.write(await shot(i / FPS))) await new Promise(r => ff.stdin.once('drain', r));
    ff.stdin.end(); await new Promise((ok, no) => ff.on('close', c => c ? no(new Error('ffmpeg ' + c)) : ok()));
    console.log('saved', out);
  }
  await browser.close();
})();
