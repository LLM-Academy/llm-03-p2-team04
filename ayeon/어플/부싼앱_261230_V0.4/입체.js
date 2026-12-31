// 코스를 3D로 미리 달려 보고, 달리다 헷갈리면 앞길을 본다.
// 바탕: '추천 코스 3D 연출 시안'(three.js). 지형은 실제 높이, 길은 코스선.json. 나무는 그림이다.
"use strict";
window.bussanSolid = (() => {
  const url = k => window.bussanOff?.mod(k) ?? k, pic = id => window.bussanOff ? parent.bussanPack(id) : "/_blob/" + id;
  const need = (k, has) => has() ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = url(k); s.onload = ok; s.onerror = () => no(new Error(k)); document.head.append(s); });
  const INK = "#0b2530", TEAL = "#066a5f", GR = "#4a636b", COL = ["#0a7ea4", "#c08a1e", "#b8410f", "#066a5f"], WORD = ["달리기", "천천히", "걷기", "길 따라"], UP = 1.5;
  const near = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2, far = m => m < 950 ? Math.max(10, Math.round(m / 10) * 10) + "m" : (m / 1000).toFixed(1) + "km";
  const el = (tag, css, html = "", more = {}) => { const e = document.createElement(tag); e.style.cssText = css; e.innerHTML = html; for (const k in more) e.setAttribute(k, more[k]); return e; };
  const icon = d => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

  // 길에서 꺾이는 곳: 앞뒤 30m의 방향 차이가 40도를 넘는 자리
  function bends(P) {
    const at = d => { let i = 1; while (i < P.length - 1 && P[i].d < d) i++; const a = P[i - 1], b = P[i], t = Math.max(0, Math.min(1, (d - a.d) / (b.d - a.d || 1))); return [near(a.x, b.x, t), near(a.z, b.z, t)]; };
    const L = P.at(-1).d, all = []; for (let d = 30; d < L - 30; d += 6) { const [a, b, c] = [at(d - 30), at(d), at(d + 30)], h = Math.atan2(b[0] - a[0], -(b[1] - a[1])), g = Math.atan2(c[0] - b[0], -(c[1] - b[1])); let t = (g - h) * 180 / Math.PI; t = ((t + 540) % 360) - 180; all.push([d, t]); }
    return all.filter(([d, t]) => Math.abs(t) > 40 && !all.some(([e, u]) => Math.abs(e - d) < 45 && (Math.abs(u) > Math.abs(t) || Math.abs(u) === Math.abs(t) && e < d)));
  }

  async function open(o) {
    const host = document.querySelector("main > div") ?? document.body; if (host.querySelector("[data-solid]")) return;
    const box = el("section", "position:absolute;left:0;top:0;width:390px;height:844px;z-index:60;overflow:hidden;background:linear-gradient(#a9d8ea,#fdf0dc 60%,#e8f3ee);font-family:'Noto Sans KR',sans-serif;color:" + INK, "", { "data-solid": "", role: "dialog", "aria-label": o.mode === "way" ? "길 보기" : "3D로 달려 보기" });
    const pill = "position:absolute;height:44px;border:0;border-radius:22px;background:#fff;color:" + INK + ";font:700 15px 'Noto Sans KR',sans-serif;box-shadow:0 4px 14px #0b3a3626;display:flex;align-items:center;justify-content:center;cursor:pointer;";
    const wait = el("p", "position:absolute;left:0;top:380px;width:390px;margin:0;text-align:center;font-size:17px;line-height:26px;font-weight:700", "산을 세우는 중이야…"); box.append(wait);
    const x = el("button", pill + "left:16px;top:44px;" + (o.mode === "way" ? "padding:0 16px 0 10px;gap:4px" : "width:44px"), icon('<path d="M15 5L8 12L15 19"/>') + (o.mode === "way" ? "달리기로" : ""), { type: "button", "aria-label": o.mode === "way" ? "달리기로 돌아가기" : "닫기" }); box.append(x);
    let dead = false, stop = () => {}; const close = () => { if (dead) return; dead = true; stop(); box.remove(); o.closed?.(); }; x.onclick = close; host.append(box);
    try { await Promise.all([need("/three.js", () => window.THREE), need("/land.js", () => window.bussanLand)]); } catch { wait.innerHTML = "3D를 불러오지 못했어.<br>지도로 봐 줘."; return; }
    if (dead) return; const T = window.THREE, L = window.bussanLand[o.k]; if (!L) { wait.textContent = "이 길은 아직 3D 자료가 없어."; return; }
    let R; try { R = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch { wait.innerHTML = "이 기기에서는 3D가 안 보여.<br>지도로 봐 줘."; return; }

    // ---------- 땅 ----------
    const raw = Uint8Array.from(atob(L.h), c => c.charCodeAt(0)), H = new Int16Array(raw.buffer), N = L.N, W = L.R * 2, step = W / (N - 1);
    const cell = (x, z, f) => { const u = Math.max(0, Math.min(N - 1.001, (x + L.R) / step)), v = Math.max(0, Math.min(N - 1.001, (z + L.R) / step)), i = u | 0, j = v | 0, a = u - i, b = v - j; return f(H[j * N + i]) * (1 - a) * (1 - b) + f(H[j * N + i + 1]) * a * (1 - b) + f(H[(j + 1) * N + i]) * (1 - a) * b + f(H[(j + 1) * N + i + 1]) * a * b; };
    const alt = (x, z) => cell(x, z, h => h < 0 ? 0 : h / 4), sea = (x, z) => cell(x, z, h => h < 0 ? 1 : 0) > .5, up = (x, z) => sea(x, z) ? -14 : alt(x, z) * UP;
    let P = []; for (let i = 0, d = 0; i < L.p.length; i += 2) { const x = L.p[i], z = L.p[i + 1], q = P.at(-1); if (q) d += Math.hypot(x - q.x, z - q.z); P.push({ x, z, d }); }
    const all = P.at(-1).d, L1 = all * (o.frac ?? 1); P = P.filter(p => p.d <= L1 + .01); if (P.length < 2) return; for (const p of P) p.y = up(p.x, p.z);
    for (let k = 0; k < 3; k++) for (let i = 1; i < P.length - 1; i++) P[i].y = Math.max(up(P[i].x, P[i].z), (P[i - 1].y + 2 * P[i].y + P[i + 1].y) / 4);
    const LEN = P.at(-1).d, spot = d => { d = Math.max(0, Math.min(LEN, d)); let a = 0, b = P.length - 1; while (b - a > 1) { const m = a + b >> 1; if (P[m].d <= d) a = m; else b = m; } const p = P[a], q = P[b], t = (d - p.d) / (q.d - p.d || 1); return new T.Vector3(near(p.x, q.x, t), near(p.y, q.y, t), near(p.z, q.z, t)); };
    const head = (d, dir, r = 40) => { const v = spot(d + dir * r).sub(spot(d - dir * r)); v.y = 0; return v.lengthSq() ? v.normalize() : new T.Vector3(0, 0, -1); };
    const S = new T.Scene(); S.fog = new T.Fog(0xe9f1ea, 500, Math.max(2400, W * .9));
    S.add(new T.HemisphereLight(0xffffff, 0x9fc7a0, 1.9)); const sun = new T.DirectionalLight(0xfff0d0, 2.3); sun.position.set(-L.R * .7, L.R * 1.1, L.R * .35); S.add(sun);
    const M = c => new T.MeshStandardMaterial({ color: c, roughness: 1 }), geo = new T.PlaneGeometry(W, W, 191, 191); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), lo = new T.Color("#e7e6cf"), mid = new T.Color("#9fcf97"), hi = new T.Color("#5fa779"), c = new T.Color();
    const slope = (x, z) => Math.hypot(alt(x + 18, z) - alt(x - 18, z), alt(x, z + 18) - alt(x, z - 18)) / 36;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), h = alt(x, z), g = Math.min(1, Math.max(0, h - 25) / 60 + slope(x, z) * 2.2); pos.setY(i, up(x, z)); c.copy(lo).lerp(mid, Math.min(1, g * 1.5)).lerp(hi, Math.min(1, h / 420)); c.toArray(col, i * 3); }
    geo.setAttribute("color", new T.BufferAttribute(col, 3)); geo.computeVertexNormals(); S.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
    const water = new T.Mesh(new T.PlaneGeometry(W * 3, W * 3), new T.MeshStandardMaterial({ color: 0x5cb8d6, roughness: .35 })); water.rotation.x = -Math.PI / 2; water.position.y = -5; if (H.some(h => h < 0)) S.add(water);

    // ---------- 나무: 길에서 떨어진 산자락에만 ----------
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, grid = new Set(P.flatMap(p => { const o = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) o.push((Math.round(p.x / 9) + i) + "," + (Math.round(p.z / 9) + j)); return o; }));
    const blob = new T.IcosahedronGeometry(1, 2); blob.setAttribute("normal", blob.attributes.position.clone());
    const ball = new T.InstancedMesh(blob, M(0xffffff), 3400), mt = new T.Matrix4(), green = ["#4d9a63", "#63ad6e", "#3f8a5c", "#79bb74"]; let n = 0;
    for (let k = 0; k < 30000 && n < 3400; k++) { let x, z; if (k % 5 < 4) { const p = P[rnd() * P.length | 0], a = rnd() * 6.28, r = 11 + rnd() ** 1.5 * 300; x = p.x + Math.cos(a) * r; z = p.z + Math.sin(a) * r; } else { x = (rnd() * 2 - 1) * L.R; z = (rnd() * 2 - 1) * L.R; } if (Math.abs(x) > L.R || Math.abs(z) > L.R || sea(x, z) || alt(x, z) < 45 && slope(x, z) < .13 || grid.has(Math.round(x / 9) + "," + Math.round(z / 9))) continue; const s = 3.4 + rnd() * 4; mt.makeScale(s, s * 1.12, s).setPosition(x, up(x, z) + s * .7, z); ball.setMatrixAt(n, mt); ball.setColorAt(n, c.set(green[rnd() * 4 | 0])); n++; } ball.count = n; S.add(ball);

    // ---------- 길 ----------
    const ribbon = (half, lift, list) => { const v = [], ix = []; list.forEach((p, i) => { const a = list[Math.max(0, i - 1)], b = list[Math.min(list.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l * half, nz = (b.x - a.x) / l * half; const e = 5 / half, h = Math.max(p.y, up(p.x + nx * e, p.z + nz * e), up(p.x - nx * e, p.z - nz * e)) + lift; for (const s of [1, -1]) v.push(p.x + nx * s, h, p.z + nz * s); if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }); const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
    const dense = []; for (let d = 0; d < LEN; d += 6) { const p = spot(d); dense.push({ x: p.x, y: p.y, z: p.z, d }); } { const p = spot(LEN); dense.push({ x: p.x, y: p.y, z: p.z, d: LEN }); }
    const road = (m, c, o = {}) => { const a = new T.Mesh(m, new T.MeshBasicMaterial({ color: c, side: T.DoubleSide, fog: false, ...o })); S.add(a); return a; };
// 꺾이는 곳이 뾰족하지 않게 선만 둥글린다. 거리와 꺾이는 곳 안내는 원래 길로 센다
    for (let k = 0; k < 6; k++) { const q = dense.map(p => [p.x, p.z]); for (let i = 1; i < dense.length - 1; i++) { dense[i].x = (q[i - 1][0] + 2 * q[i][0] + q[i + 1][0]) / 4; dense[i].z = (q[i - 1][1] + 2 * q[i][1] + q[i + 1][1]) / 4; } }
    const segs = o.segs?.length ? o.segs : [[0, 1, 3]], part = (a, b) => dense.filter(p => p.d >= a * LEN - 6 && p.d <= b * LEN + 6), draw = (w, up, deep, tag) => { const over = { depthTest: deep, transparent: !deep }, l = [road(ribbon(w * 1.5, up, dense), 0xffffff, over)]; l[0].renderOrder = 1; for (const [a, b, v] of segs) { const q = part(a, b); if (q.length > 1) { const m = road(ribbon(w, up + 1.3, q), COL[v], { ...over, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); m.renderOrder = 2; l.push(m); } } return l; };
    draw(3, 1.2, true); const wide = draw(Math.max(9, Math.max(...P.map(p => Math.abs(p.x - P[0].x) + Math.abs(p.z - P[0].z))) * .008), 6, false); // 전체 보기에서만 굵게
    const level = f => (segs.find(s => f <= s[1]) ?? segs.at(-1))[2];
    // 가는 쪽을 알려 주는 화살표가 길 위를 흐른다
    const arrow = new T.Shape(); arrow.moveTo(0, 3.4); arrow.lineTo(2.3, -2.2); arrow.lineTo(0, -.8); arrow.lineTo(-2.3, -2.2); const ag = new T.ShapeGeometry(arrow); ag.rotateX(Math.PI / 2); const arrows = Array.from({ length: 9 }, () => { const m = road(ag, 0xffffff, { depthTest: false }); m.renderOrder = 3; return m; });
    // 이름표와 깃발
    const tags = []; const tag = (d, text, bg, big) => { const e = el("div", "position:absolute;left:0;top:0;transform-origin:50% 100%;pointer-events:none;white-space:nowrap", `<span style="display:block;padding:0 ${big ? 12 : 10}px;border-radius:14px;background:${bg};color:#fff;font-size:${big ? 14 : 13}px;line-height:${big ? 28 : 25}px;font-weight:700;box-shadow:0 3px 9px #0b3a3633">${text}</span><span style="display:block;width:2px;height:16px;margin:0 auto;background:${bg}"></span>`); box.append(e); tags.push([e, spot(d).add(new T.Vector3(0, 9, 0))]); };
    tag(0, "출발", "#0a7ea4", true); tag(LEN, o.back ? "반환점" : "도착", "#d9601a", true); for (const [f, t] of o.marks ?? []) if (f > .03 && f < .97) tag(f * LEN, t, TEAL);
    // 산들: 뒷모습으로 달린다
    const tx = new T.TextureLoader().load(pic("sdback")); tx.colorSpace = T.SRGBColorSpace; tx.repeat.set(.1, 1); const girl = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthTest: false })); girl.center.set(.42, .03); girl.renderOrder = 5; S.add(girl);
    const ring = new T.Mesh(new T.RingGeometry(4.6, 6.4, 40), new T.MeshBasicMaterial({ color: 0x0a7ea4, transparent: true, opacity: .55, depthTest: false })); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 2; S.add(ring);

    // ---------- 화면 ----------
    const cv = R.domElement; cv.style.cssText = "position:absolute;left:0;top:0;width:390px;height:844px;touch-action:none"; cv.setAttribute("aria-label", "코스를 입체로 그린 그림"); wait.remove(); box.prepend(cv); R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.setSize(390, 844, false);
    const cam = new T.PerspectiveCamera(52, 390 / 844, 6, W * 5), way = o.mode === "way", turns = bends(P), card = "position:absolute;left:12px;width:366px;box-sizing:border-box;border-radius:26px;background:#ffffff;box-shadow:0 10px 30px #0b3a362e;";
    const live = () => o.live?.() ?? { s: 0 }, where = () => { const v = live(), k = o.km || 1; const b = o.back && v.s > k; return { d: Math.max(0, Math.min(1, b ? (2 * k - v.s) / k : v.s / k)) * LEN, dir: b ? -1 : 1, off: v.off }; };
    const unit = (o.km || LEN / 1000) * 1000 / LEN; // 화면에 쓰는 거리는 팀이 검수한 값에 맞춘다
    let mode = way ? "way" : "map", t0 = performance.now(), d = way ? where().d : 0, play = true, spin = 0, tip = 0, drag = null, peek = 0;
    const name = el("div", "position:absolute;left:" + (way ? 142 : 72) + "px;top:44px;height:44px;max-width:" + (way ? 232 : 236) + "px;padding:0 16px;box-sizing:border-box;border-radius:22px;background:#ffffffe8;font-size:15px;line-height:44px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis", ""); name.textContent = o.name; box.append(name);
    const whole = el("button", pill + "right:16px;top:98px;padding:0 15px", "전체 보기", { type: "button" }); box.append(whole);
    const foot = el("div", card + "bottom:14px;padding:16px 18px 16px"); box.append(foot);
    if (way) foot.innerHTML = `<div style="display:flex;align-items:center;gap:14px"><span data-i style="flex:none;width:62px;height:62px;border-radius:20px;background:${TEAL};color:#fff;display:flex;align-items:center;justify-content:center"></span><div style="min-width:0"><p data-a role="status" style="margin:0;font-size:22px;line-height:30px;font-weight:700"></p><p data-b style="margin:2px 0 0;font-size:15px;line-height:22px;color:${GR}"></p></div></div><button type="button" data-p style="width:100%;height:52px;margin-top:14px;border:0;border-radius:18px;background:${INK};color:#fff;font:700 17px 'Noto Sans KR',sans-serif;cursor:pointer">앞길 미리 보기</button><p style="margin:10px 0 0;font-size:13px;line-height:19px;color:${GR};text-align:center">길이 다르게 보이면 멈춰서 이정표를 먼저 봐.</p>`;
    else foot.innerHTML = `<div style="display:flex;align-items:baseline;gap:8px"><b data-a style="font-size:19px;line-height:28px"></b><span data-b style="margin-left:auto;font-size:15px;color:${GR}"></span></div><svg data-g width="330" height="52" viewBox="0 0 330 52" style="display:block;margin-top:8px" aria-hidden="true"></svg><input data-r type="range" min="0" max="1000" value="0" aria-label="코스에서 볼 곳" style="display:block;width:330px;height:30px;margin:0;accent-color:${TEAL}"><button type="button" data-p style="width:100%;height:50px;margin-top:6px;border:0;border-radius:18px;background:${INK};color:#fff;font:700 17px 'Noto Sans KR',sans-serif;cursor:pointer">잠깐 멈추기</button>`;
    const q = k => foot.querySelector(`[data-${k}]`), btn = q("p"), range = q("r"), graph = q("g"); let mark = null;
    if (graph) { const hs = Array.from({ length: 111 }, (_, i) => { const p = spot(i / 110 * LEN); return alt(p.x, p.z); }), a = Math.min(...hs), b = Math.max(...hs, a + 40), X = i => i * 3, Y = h => 48 - (h - a) / (b - a) * 40; graph.innerHTML = segs.map(([u, v, l]) => { const i0 = Math.round(u * 110), i1 = Math.round(v * 110); let s = `M${X(i0)} 52`; for (let i = i0; i <= i1; i++) s += `L${X(i)} ${Y(hs[i]).toFixed(1)}`; return `<path d="${s}L${X(i1)} 52Z" fill="${COL[l]}" opacity=".85"/>`; }).join("") + '<g><path d="M0 0V52" stroke="#0b2530" stroke-width="2"/><circle r="6" cy="6" fill="#0b2530" stroke="#fff" stroke-width="2.5"/></g>'; mark = graph.lastChild; }
    if (range) range.oninput = () => { d = range.value / 1000 * LEN; play = false; btn.textContent = "이어서 달려 보기"; if (mode === "map") mode = "fly"; };
    btn.onclick = () => { if (way) { peek = peek ? 0 : performance.now(); mode = "way"; whole.textContent = "전체 보기"; return; } if (d >= LEN - 1) { d = 0; play = true; } else play = !play; if (mode !== "fly") mode = "fly", whole.textContent = "전체 보기"; };
    whole.onclick = () => { mode = mode === "all" ? way ? "way" : "fly" : "all"; peek = 0; whole.textContent = mode === "all" ? "따라가기" : "전체 보기"; spin = tip = 0; };
    cv.onpointerdown = e => { drag = [e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId); } catch {} }; cv.onpointermove = e => { if (!drag) return; spin -= (e.clientX - drag[0]) * .008; tip = Math.max(-.5, Math.min(.9, tip + (e.clientY - drag[1]) * .005)); drag = [e.clientX, e.clientY]; }; cv.onpointerup = cv.onpointercancel = () => { drag = null; };

    const box3 = new T.Box3().setFromPoints(P.map(p => new T.Vector3(p.x, p.y, p.z))), ctr = box3.getCenter(new T.Vector3()), size = Math.max(box3.max.x - box3.min.x, box3.max.z - box3.min.z, 500), eye = new T.Vector3(), look = new T.Vector3(), E = new T.Vector3(), K = new T.Vector3(), Yv = new T.Vector3(0, 1, 0);
    const follow = (d, dir, back, high, ahead) => { const h = head(d, dir).applyAxisAngle(Yv, spin), p = spot(d); eye.copy(p).addScaledVector(h, -back); eye.y = Math.max(p.y + high * (1 + tip), up(eye.x, eye.z) + high * .55); look.copy(p).addScaledVector(h, ahead); look.y = Math.max(p.y, spot(d + dir * ahead).y * .5 + p.y * .5) + (way ? -2 : 2); };
    const above = () => { const a = .5 + spin, r = size * 2.1, up_ = .8 + tip * .4; eye.set(ctr.x + Math.sin(a) * r * .75, ctr.y + r * up_, ctr.z + Math.cos(a) * r * .75); look.copy(ctr); look.y -= size * .28; };
    const flat = () => { eye.set(ctr.x, ctr.y + size * 2.4, ctr.z + 1); look.copy(ctr); };
    const compass = h => ["북쪽", "북동쪽", "동쪽", "남동쪽", "남쪽", "남서쪽", "서쪽", "북서쪽"][(Math.round(Math.atan2(h.x, -h.z) / (Math.PI / 4)) + 8) % 8];
    const ICON = { go: '<path d="M12 20V4M5 11l7-7 7 7"/>', r: '<path d="M6 20V12a4 4 0 0 1 4-4h9M14 3l5 5-5 5"/>', l: '<path d="M18 20V12a4 4 0 0 0-4-4H5M10 3L5 8l5 5"/>', end: '<path d="M6 21V4M6 4l12 4-12 5"/>', off: '<path d="M4 4l16 16M20 4L4 20"/>' };
    const put = (e, s) => { if (e.textContent !== s) e.textContent = s; }; let last = performance.now(), id = 0, first = true, ic = "";
    const tick = now => {
      if (dead) return; id = requestAnimationFrame(tick); if (way && live().shut) return close(); const dt = Math.min(.05, (now - last) / 1000); last = now; let dir = 1, v = d, w = null;
      if (way) { w = where(); dir = w.dir; d = first ? w.d : near(d, w.d, Math.min(1, dt * 3)); v = d; if (peek) { const t = (now - peek) / 9000; if (t >= 1) peek = 0; else v = Math.max(0, Math.min(LEN, d + dir * 420 * Math.sin(Math.PI * Math.min(1, t)) ** .8)); } }
      else if (mode === "map") { if (now - t0 > 700) mode = "fly"; }
      else if (play && mode !== "all" || play && mode === "all") { d = Math.min(LEN, d + dt * LEN / Math.max(22, Math.min(45, LEN / 130))); if (d >= LEN) play = false; v = d; }
      if (mode === "map") flat(); else if (mode === "all") above(); else follow(v, dir, way ? 58 : 64, way ? 27 : 25, way ? 70 : 85);
      const k = first ? 1 : 1 - Math.exp(-dt * (mode === "all" || now - t0 < 3200 ? 2.2 : 3.4)); E.lerp(eye, k); K.lerp(look, k); S.fog.far = near(S.fog.far, mode === "all" || mode === "map" ? W * 30 : Math.max(2400, W * .9), k); S.fog.near = S.fog.far * .22; cam.position.copy(E); cam.lookAt(K); first = false;
      const p = spot(way ? d : v); girl.position.copy(p); girl.position.y += 2; const big = mode === "all" || mode === "map" ? E.distanceTo(p) * .1 : 20; girl.scale.set(big * .74, big, 1); const run = way ? !!live().moving : play; tx.offset.x = (run ? Math.floor(now / 62) % 10 : 2) / 10; ring.position.copy(p); ring.position.y += 3; const s = big / 20 * (1 + .18 * Math.sin(now / 300)); ring.scale.set(s, s, 1);
      for (const m of wide) m.visible = mode === "all" || mode === "map"; arrows.forEach((m, i) => { const a = v + dir * (16 + (i * 14 + now / 60 % 14)); m.visible = mode !== "all" && mode !== "map" && a > 4 && a < LEN - 4; if (m.visible) { m.position.copy(spot(a)); m.position.y += 3.4; const q = spot(a + dir * 6); q.y += 3.4; m.lookAt(q); } });
      R.render(S, cam); const u = new T.Vector3(); for (const [e, at] of tags) { u.copy(at).project(cam); const on = u.z < 1 && Math.abs(u.x) < 1.1 && u.y > -.5 && u.y < .72; e.style.display = on ? "" : "none"; if (on) e.style.transform = `translate(${((u.x + 1) * 195).toFixed(1)}px,${((1 - u.y) * 422).toFixed(1)}px) translate(-50%,-100%)`; }
      if (way) {
        const next = turns.filter(([a]) => (a - d) * dir > 8).sort((a, b) => (a[0] - b[0]) * dir)[0], left = (dir > 0 ? LEN - d : d) * unit, m = next ? Math.abs(next[0] - d) * unit : 1e9, g = next ? next[1] * dir : 0; let a, b, i;
        if (w.off) { i = "off"; a = "길에서 벗어났어"; b = w.off; } else if (left < 25) { i = "end"; a = dir > 0 && o.back ? "반환점이야" : "다 왔어!"; b = dir > 0 && o.back ? "여기서 돌아가면 돼" : "수고했어"; }
        else if (m < left) { i = g > 0 ? "r" : "l"; a = `${far(m)} 앞에서 ${g > 0 ? "오른쪽" : "왼쪽"}`; b = `길이 ${Math.abs(g) > 100 ? "크게 " : ""}꺾여`; } else { i = "go"; a = "길 따라 쭉 가"; b = `${dir > 0 && o.back ? "반환점" : "도착"}까지 ${far(left)}`; }
        if (!w.off && left >= 25) b += ` · 지금 ${compass(head(d, dir))}으로`; put(q("a"), a); put(q("b"), b); if (ic !== i) { ic = i; q("i").innerHTML = `<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[i]}</svg>`; q("i").style.background = i === "off" ? "#b3261e" : TEAL; } put(btn, peek ? "내 자리로" : "앞길 미리 보기");
      } else { const f = v / LEN, e = spot(v), l = level(f); put(q("a"), f > .995 ? o.back ? "반환점이야" : "도착!" : l === 3 ? "길을 따라가 보자" : WORD[l] + " 구간"); q("a").style.color = COL[l]; put(q("b"), (f * LEN * unit / 1000).toFixed(2) + "km · 해발 약 " + Math.round(alt(e.x, e.z)) + "m"); if (document.activeElement !== range || play) range.value = Math.round(f * 1000); mark.setAttribute("transform", `translate(${(f * 330).toFixed(1)} 0)`); put(btn, d >= LEN - 1 ? "처음부터 다시" : play ? "잠깐 멈추기" : "이어서 달려 보기"); }
    };
    id = requestAnimationFrame(tick); stop = () => { cancelAnimationFrame(id); S.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); tx.dispose(); R.dispose(); R.forceContextLoss(); };
    window.bussanSolid.see = () => ({ mode, d, len: LEN, n, turns: turns.length, tri: R.info.render.triangles });
  }
  return { open };
})();
