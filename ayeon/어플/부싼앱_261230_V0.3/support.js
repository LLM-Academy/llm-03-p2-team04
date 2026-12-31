// 캔버스 화면(.dc.html)을 일반 브라우저에서 움직이게 하는 작은 실행기. {{ 값 }}, <sc-if>, on이벤트만 다룬다.
"use strict";
class DCLogic { setState(x) { Object.assign(this.state, typeof x === "function" ? x(this.state) : x); this.draw?.(); } }
// 화면이 AI와 날씨를 부르는 곳. 캔버스에는 이 값이 없어서 정해 둔 규칙으로 답한다.
window.bussan = (() => {
  const read = async r => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.오류 ?? "연결 안 됨"); return d; };
  // 관리자 화면과 같은 브라우저 안에서만 주고받는다. 위치는 저장하거나 밖으로 보내지 않는다.
  const wire = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("bussan-admin");
  const admin = { read: () => { try { return JSON.parse(localStorage.getItem("bussan-admin") || "{}"); } catch { return {}; } }, send: m => wire?.postMessage(m), hear: f => wire?.addEventListener("message", e => f(e.data)) };
  return {
    scene: k => k ? window.bussanSound?.scene(k) : window.bussanSound?.quiet(), fx: k => window.bussanSound?.fx(k),
    sound: (k, now) => window.bussanSound?.play(k, now), hush: () => window.bussanSound?.hush(), when: f => window.bussanSound?.when(f),
    loud: ask => ask ? window.bussanSound?.wake() ?? Promise.resolve() : window.bussanSound?.loud() ?? true,
    // 코스를 3D로 보기. 처음 부를 때만 파일을 받는다
    solid: o => new Promise((ok, no) => { if (window.bussanSolid) return ok(); const s = document.createElement("script"); s.src = window.bussanOff?.mod("/solid.js") ?? "/solid.js"; s.onload = ok; s.onerror = no; document.head.append(s); }).then(() => window.bussanSolid.open(o)),
    admin, ride: async o => (await import(window.bussanOff?.mod("/ride.mjs") ?? "/ride.mjs")).start({ ...o, admin }),
    get: p => window.bussanOff ? window.bussanOff.get(p) : fetch("/api/" + p, { signal: AbortSignal.timeout(12000) }).then(read),
    post: (p, b) => window.bussanOff ? window.bussanOff.post() : fetch("/api/" + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b), signal: AbortSignal.timeout(120000) }).then(read),
    hear: () => new Promise((ok, no) => {
      const S = window.SpeechRecognition ?? window.webkitSpeechRecognition;
      if (!S) return no(new Error("이 브라우저에서는 말을 들을 수 없어. 글로 써 줘."));
      const r = new S(); let got = "";
      r.lang = "ko-KR"; r.onresult = e => { got = e.results[0][0].transcript; };
      r.onerror = e => no(new Error(e.error === "not-allowed" ? "마이크를 켜면 들을 수 있어. 글로 써 줘도 돼." : "잘 못 들었어. 다시 말해 줄래?"));
      r.onend = () => got ? ok(got) : no(new Error("잘 못 들었어. 다시 말해 줄래?"));
      r.start();
    }),
  };
})();
addEventListener("DOMContentLoaded", () => {
  const src = document.querySelector("script[data-dc-script]").textContent, C = new Function("DCLogic", src + "\nreturn Component")(DCLogic), c = new C();
  c.state ??= {};
  let v = {};
  const HOLE = /\{\{ (\w+) \}\}/g, fill = s => s.replace(HOLE, (_, k) => v[k] ?? "");
  // 틀 하나를 진짜 요소로 만들고, 값이 바뀌면 고칠 일을 jobs에 모은다
  function make(t, jobs) {
    if (t.nodeType === 3) {
      const n = document.createTextNode(t.data);
      if (t.data.includes("{{")) jobs.push(() => { const x = fill(t.data); if (n.data !== x) n.data = x; });
      return n;
    }
    if (t.nodeType !== 1) return document.createComment("");
    if (t.localName === "sc-if") {
      const key = t.getAttribute("value").match(/\w+/)[0], mark = document.createComment(key), box = document.createDocumentFragment(); let live = null;
      box.append(mark);
      jobs.push(() => {
        if (v[key] && !live) { const own = [], f = document.createDocumentFragment(); for (const k of t.childNodes) f.append(make(k, own)); live = { own, nodes: [...f.childNodes] }; for (const j of own) j(); mark.after(...f.childNodes); }
        else if (!v[key] && live) { for (const n of live.nodes) drop(n); live = null; }
        else if (live) for (const j of live.own) j();
      });
      // 안쪽 sc-if가 나중에 붙인 요소까지 지우려고, 끝 표시를 하나 둔다
      const drop = n => { if (n.nodeType === 8 && n.kids) n.kids(); n.remove(); };
      mark.kids = () => { if (live) { for (const n of live.nodes) drop(n); live = null; } };
      return box;
    }
    const n = document.createElementNS(t.namespaceURI, t.localName);
    for (const { name, value } of t.attributes) {
      const on = /^on([a-z]+?)(capture)?$/.exec(name), hole = value.includes("{{");
      if (on && hole) { const key = value.match(/\w+/)[0]; n.addEventListener(on[1], e => v[key]?.(e), !!on[2]); }
      else if (!hole) n.setAttribute(name, value);
      else if (name === "value") jobs.push(() => { const x = fill(value); if (n.value !== x) n.value = x; });
      else if (["muted", "playsinline", "autoplay", "loop"].includes(name)) jobs.push(() => { const yes = !!v[value.match(/\w+/)[0]]; n.toggleAttribute(name, yes); if (name === "muted") n.muted = yes; });
      else jobs.push(() => { const x = fill(value); if (n.getAttribute(name) !== x) n.setAttribute(name, x); });
    }
    for (const k of t.childNodes) n.append(make(k, jobs));
    return n;
  }
  const tpl = document.getElementById("dc").content, root = document.createElement("main"), jobs = [];
  for (const k of tpl.querySelector("helmet")?.childNodes ?? []) document.head.append(k.cloneNode(true));
  for (const k of tpl.childNodes) if (k.localName !== "helmet") root.append(make(k, jobs));
  c.draw = () => { v = c.renderVals(); for (const j of jobs) j(); };
  c.draw();
  const css = document.createElement("style"); css.textContent = "html{background:#dfe9ec}body{min-height:100vh;display:flex;justify-content:center}main{flex:none}button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #0d7fb0;outline-offset:2px}";
  document.head.append(css); document.body.append(root);
  const fit = () => { root.style.zoom = Math.min(1, innerHeight / 844, innerWidth / 390); }; fit(); addEventListener("resize", fit);
  c.componentDidMount?.(); addEventListener("pagehide", () => c.componentWillUnmount?.());
  window.dc = c;
});
