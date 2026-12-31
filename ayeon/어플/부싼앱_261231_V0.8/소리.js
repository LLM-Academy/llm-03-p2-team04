// 산들 목소리, 앱을 켤 때의 로고 효과음, 설화 배경음악(2026-12-31 추가)을 튼다. 다른 효과음은 2026-12-30에 뺐다. 앱 틀(/)이 들고 있으면 화면이 바뀌어도 소리가 끊기지 않는다.
"use strict";
window.bussanSound = (() => {
  // 브라우저는 사람이 한 번 누르기 전에는 소리를 막는다. 어디를 누르든 그때 켠다
  const touch = () => { window.bussanSound.prime?.(); if (!window.bussanSound.loud()) window.bussanSound.wake(); window.bussanSound.again?.(); }; for (const e of ["pointerdown", "pointerup", "keydown"]) addEventListener(e, touch, true);
  try { if (parent !== window && parent.bussanSound) return parent.bussanSound; } catch {}
  const C = window.AudioContext ?? window.webkitAudioContext, kept = {}, line = []; let ctx = null, now = null, turn = 0, tune = null;
  const on = () => { try { ctx ??= C && new C(); } catch {} return ctx; };
  const load = k => kept[k] ??= fetch((window.bussanPack?.("v" + k)) ?? "/_blob/v" + k + "?4").then(r => { if (!r.ok) throw new Error("소리 없음"); return r.arrayBuffer(); }).then(b => on().decodeAudioData(b)).catch(() => { delete kept[k]; return null; });
  const next = async () => {
    if (now || !line.length) return;
    const me = turn, k = line.shift(); now = k; const b = await load(k); if (ctx.state !== "running") await api.wake();
    if (me !== turn) return;
    if (!b || ctx.state !== "running") { now = null; return next(); }
    const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); now = s; api.last = k; api.count++;
    s.onended = () => { if (now === s) { now = null; next(); } }; s.start();
  };
  const hush = () => { turn++; line.length = 0; try { now?.stop?.(); } catch {} now = null; };
  // 로고 효과음: 영상과 같은 때부터 튼다. 마지막 "둥"(소리 3.55초)이 별이 반짝이는 때(영상 2.99초)와 맞도록 앞의 무음 0.56초를 건너뛴다
  const stop = () => { try { tune?.stop(); } catch {} tune = null; };
  const logo = async v => { if (!on()) return; const b = await load("logo"); if (!b || ctx.state !== "running" || !v?.isConnected || v.ended) return; stop(); const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0, v.currentTime + .56 + (ctx.outputLatency || 0)); tune = s; api.sync = [ctx.currentTime, v.currentTime, performance.now()]; api.last = "logo"; api.count++; };
  const none = () => {}; // 화면이 부르는 효과음은 아무 소리도 내지 않는다
  // 설화 배경음악: 화면이 "산번호-장번호"를 보내면 그 산의 노래를 튼다(0 장산 · 1 황령산 · 2 운봉산 · 3 일광산 · 4 구봉산). "in-"은 시작 화면의 노래(부싼 브금1)다. 빈 값이면 줄이며 멈춘다. 장이 넘어가도 끊기지 않는다
  const LOUD = .35, INTRO = .6, song = m => window.bussanPack?.("bgm" + m) ?? "/_blob/bgm" + m;
  let el = null, gain = null, want = "", cur = "", rest = 0, tail = .6, primed = false;
  const player = () => { if (!el && on()) { el = new Audio(); el.loop = true; el.preload = "auto"; gain = ctx.createGain(); gain.gain.value = 0; ctx.createMediaElementSource(el).connect(gain).connect(ctx.destination); } return el; };
  const fade = (to, s) => { const t = ctx.currentTime, g = gain.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + s); };
  // 아이폰은 사람이 누른 순간에 한 번 틀어 본 플레이어만 나중에 소리를 낸다. 처음 눌렀을 때 무음을 틀어 둔다
  const HUSH = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==";
  const prime = () => { if (primed || want || !player()) return; el.src = HUSH; el.play().then(() => { primed = true; if (!want) el.pause(); }, () => {}); };
  const music = () => {
    clearTimeout(rest);
    if (!want || document.hidden) { if (el && cur) { const s = document.hidden ? .6 : tail; fade(0, s); rest = setTimeout(() => el.pause(), s * 1000 + 50); } return; }
    if (!player()) return;
    if (cur !== want || el.error) { cur = want; gain.gain.cancelScheduledValues(0); gain.gain.value = 0; el.src = song(want); }
    if (ctx.state !== "running") api.wake();
    el.play().then(() => { primed = true; }, () => {}); want === "in" ? fade(INTRO, 3) : fade(LOUD, 1.5);
  };
  const scene = (k, s = .6) => { const m = /^(?:[0-4]|in)(?=-)/.exec(k ?? "")?.[0] ?? ""; if (m === want && (!m || !el?.paused)) return; want = m; tail = s; music(); };
  const again = () => { if (want && el?.paused) music(); }; // 소리가 막혀 있던 때 시작한 노래는 처음 누를 때 튼다

  // 급한 말은 하던 말을 끊고, 나머지는 하던 말이 끝난 뒤 하나만 이어 말한다
  const api = { last: "", count: 0, scenes: 0, fxs: 0, hush, load, logo, stop, scene, quiet: s => scene("", s), again, prime, bgm: () => ({ want, src: el?.src ?? "", on: !!el && !el.paused, t: el?.currentTime ?? 0, gain: gain?.gain.value ?? 0 }), fx: none, play(k, first) { if (k === "logo" || !on()) return; if (first) hush(); else line.length = 0; line.push(k); next(); },
    loud: () => on()?.state === "running", wake: async () => { try { await Promise.race([on()?.resume(), new Promise(r => setTimeout(r, 600))]); } catch {} }, when: f => on()?.addEventListener("statechange", () => { if (ctx.state === "running") f(); }) };
  document.addEventListener("visibilitychange", () => { if (document.hidden) { hush(); stop(); } music(); });
  return api;
})();
