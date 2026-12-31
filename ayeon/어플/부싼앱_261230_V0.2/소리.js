// 산들 목소리만 튼다. 효과음, 배경음악, 로고 소리는 2026-12-30에 뺐다. 앱 틀(/)이 들고 있으면 화면이 바뀌어도 소리가 끊기지 않는다.
"use strict";
window.bussanSound = (() => {
  // 브라우저는 사람이 한 번 누르기 전에는 소리를 막는다. 어디를 누르든 그때 켠다
  const touch = () => { if (!window.bussanSound.loud()) window.bussanSound.wake(); }; for (const e of ["pointerdown", "pointerup", "keydown"]) addEventListener(e, touch, true);
  try { if (parent !== window && parent.bussanSound) return parent.bussanSound; } catch {}
  const C = window.AudioContext ?? window.webkitAudioContext, kept = {}, line = []; let ctx = null, now = null, turn = 0;
  const on = () => { try { ctx ??= C && new C(); } catch {} return ctx; };
  const load = k => kept[k] ??= fetch((window.bussanPack?.("v" + k)) ?? "/_blob/v" + k + "?2").then(r => { if (!r.ok) throw new Error("소리 없음"); return r.arrayBuffer(); }).then(b => on().decodeAudioData(b)).catch(() => { delete kept[k]; return null; });
  const next = async () => {
    if (now || !line.length) return;
    const me = turn, k = line.shift(); now = k; const b = await load(k); if (ctx.state !== "running") await api.wake();
    if (me !== turn) return;
    if (!b || ctx.state !== "running") { now = null; return next(); }
    const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); now = s; api.last = k; api.count++;
    s.onended = () => { if (now === s) { now = null; next(); } }; s.start();
  };
  const hush = () => { turn++; line.length = 0; try { now?.stop?.(); } catch {} now = null; };
  const none = () => {}; // 화면이 부르는 효과음과 음악은 아무 소리도 내지 않는다

  // 급한 말은 하던 말을 끊고, 나머지는 하던 말이 끝난 뒤 하나만 이어 말한다
  const api = { last: "", count: 0, scenes: 0, fxs: 0, hush, load, scene: none, quiet: none, fx: none, play(k, first) { if (k === "logo" || !on()) return; if (first) hush(); else line.length = 0; line.push(k); next(); },
    loud: () => on()?.state === "running", wake: async () => { try { await Promise.race([on()?.resume(), new Promise(r => setTimeout(r, 600))]); } catch {} }, when: f => on()?.addEventListener("statechange", () => { if (ctx.state === "running") f(); }) };
  document.addEventListener("visibilitychange", () => { if (document.hidden) hush(); });
  return api;
})();
