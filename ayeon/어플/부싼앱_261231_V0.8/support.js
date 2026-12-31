// 캔버스 화면(.dc.html)을 일반 브라우저에서 움직이게 하는 작은 실행기. {{ 값 }}, <sc-if>, on이벤트만 다룬다.
"use strict";
class DCLogic { setState(x) { Object.assign(this.state, typeof x === "function" ? x(this.state) : x); this.draw?.(); } }
// 화면이 AI와 날씨를 부르는 곳. 캔버스에는 이 값이 없어서 정해 둔 규칙으로 답한다.
window.bussan = (() => {
  const read = async r => { const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.오류 ?? "연결 안 됨"), { status: r.status }); return d; };
  // 관리자 화면과 같은 브라우저 안에서만 주고받는다. 위치는 저장하거나 밖으로 보내지 않는다.
  const wire = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("bussan-admin");
  const admin = { read: () => { try { return JSON.parse(localStorage.getItem("bussan-admin") || "{}"); } catch { return {}; } }, send: m => wire?.postMessage(m), hear: f => wire?.addEventListener("message", e => f(e.data)) };
  const SAVE = !window.bussanOff && location.protocol === "https:" && !!navigator.serviceWorker && !!window.caches;
  if (SAVE) addEventListener("load", () => setTimeout(() => navigator.serviceWorker.register("/sw.js").then(() => navigator.serviceWorker.ready).then(r => r.active.postMessage("fill")).catch(() => {}), 1500));
  return {
    scene: (k, s) => k ? window.bussanSound?.scene(k) : window.bussanSound?.quiet(s), fx: k => window.bussanSound?.fx(k),
    sound: (k, now) => window.bussanSound?.play(k, now), hush: () => window.bussanSound?.hush(), when: f => window.bussanSound?.when(f),
    loud: ask => ask ? window.bussanSound?.wake() ?? Promise.resolve() : window.bussanSound?.loud() ?? true,
    // 코스를 3D로 보기. 처음 부를 때만 파일을 받는다
    solid: o => new Promise((ok, no) => { if (window.bussanSolid) return ok(); const s = document.createElement("script"); s.src = window.bussanOff?.mod("/solid.js") ?? "/solid.js"; s.onload = ok; s.onerror = no; document.head.append(s); }).then(() => window.bussanSolid.open(o)),
    // 산에서 쓸 자료를 휴대폰에 다 받아 두었나 (저장.js). 웹사이트가 아니면 null
    saved: async () => { try { return SAVE ? !!await (await caches.open("bussan")).match("/__done") : null; } catch { return null; } },
    // 휴대폰의 진짜 위치. 이 화면이 열려 있는 동안만 쓰고, 저장하거나 서버로 보내지 않는다. 켰는지만 기억한다.
    gps: (() => {
      const KEY = "bussan-gps", WHY = { 1: ["위치 권한 꺼짐", "위치 권한이 꺼져 있어. 브라우저 설정에서 위치를 허용해 줘."] };
      const box = (s, k) => { try { return window[s].getItem(k); } catch { return null; } }, put = (s, v) => { try { v ? window[s].setItem(KEY, v) : window[s].removeItem(KEY); } catch {} };
      let at = null, bad = "", busy = false, old = false, hunt = null;
      const can = () => !window.bussanOff && window.isSecureContext && !!navigator.geolocation, want = () => can() && box("sessionStorage", KEY) !== "off", on = () => want() && box("localStorage", KEY) === "on";
      const near = p => p[0] > 34.995 && p[0] < 35.38 && p[1] > 128.755 && p[1] < 129.298; // 부산 지도(움직임.js)에 담긴 곳
      return {
        want, on, off: () => put("sessionStorage", "off"), // 시연 버튼을 누르면 이 탭은 가상 위치로 돌아간다
        spot: () => on() && at && near(at) ? at : null,
        label: () => busy && !at ? "내 위치 찾는 중" : bad || (!on() ? "" : !at ? "내 위치 찾는 중" : near(at) ? (old ? "마지막 내 위치" : "지금 내 위치") : "지도 밖 · 예시 위치"),
        // 정확한 위치와 휴대폰이 기억하는 마지막 위치를 함께 묻는다. 인터넷이 없으면 처음 찾는 데 몇 분 걸릴 수 있어, 못 찾아도 화면이 열려 있는 동안 계속 찾는다
        find: () => new Promise((ok, no) => {
          if (!can()) { bad = "위치를 못 써"; return no(new Error("여기서는 위치를 쓸 수 없어. 웹사이트에서 열어 줘.")); }
          busy = true; bad = ""; let done = false; const G = navigator.geolocation;
          const got = (p, sure) => {
            if (!sure && at) return; busy = false; bad = ""; at = [p.coords.latitude, p.coords.longitude]; old = Date.now() - p.timestamp > 600000;
            put("localStorage", "on"); put("sessionStorage", ""); if (sure && hunt !== null) { G.clearWatch(hunt); hunt = null; }
            if (done) window.dc?.setState({}); done = true; ok(at);
          };
          const lost = e => { if (e.code === 1) { busy = false; at = null; bad = WHY[1][0]; if (hunt !== null) { G.clearWatch(hunt); hunt = null; } done = true; no(new Error(WHY[1][1])); } };
          if (hunt !== null) G.clearWatch(hunt);
          hunt = G.watchPosition(p => got(p, true), lost, { enableHighAccuracy: true, maximumAge: 5000 });
          G.getCurrentPosition(p => got(p, false), lost, { enableHighAccuracy: false, maximumAge: Infinity, timeout: 10000 });
        }),
        // 달리는 동안 계속 받는다. 화면이 저절로 꺼지지 않게 한다(안 되는 휴대폰도 있다). 돌려주는 함수를 부르면 끈다.
        watch: (got, fail) => {
          let lock = null, gone = false;
          const id = navigator.geolocation.watchPosition(({ coords: q }) => { put("localStorage", "on"); got({ lat: q.latitude, lon: q.longitude, acc: q.accuracy, ms: Date.now() }); }, e => { if (e.code === 1) fail(WHY[1][1]); }, { enableHighAccuracy: true, maximumAge: 0 }); // 못 찾은 것은 끝이 아니다. 찾을 때까지 기다린다
          const awake = async () => { try { if (document.visibilityState !== "visible") return; const l = await navigator.wakeLock?.request("screen"); if (gone) l?.release(); else lock = l; } catch {} };
          awake(); document.addEventListener("visibilitychange", awake);
          return () => { gone = true; navigator.geolocation.clearWatch(id); document.removeEventListener("visibilitychange", awake); lock?.release?.().catch(() => {}); };
        },
      };
    })(),
    admin, ride: async o => (await import(window.bussanOff?.mod("/ride.mjs") ?? "/ride.mjs")).start({ ...o, admin }),
    get: p => window.bussanOff ? window.bussanOff.get(p) : fetch("/api/" + p, { signal: AbortSignal.timeout(12000) }).then(read),
    post: (p, b) => {
      if (window.bussanOff) return window.bussanOff.post();
      if (navigator.onLine === false) return Promise.reject(new Error("인터넷이 없어"));
      const web = location.protocol === "https:", stop = new AbortController(), t = setTimeout(() => stop.abort(), p === "answer" ? 6000 : web ? 25000 : 120000);
      // 신호는 잡히는데 답이 안 오는 곳: 작은 요청을 함께 보내 4초 안에 안 오면 그만 기다리고 정해 둔 규칙으로 답하게 한다
      if (web) { const u = setTimeout(() => stop.abort(), 4000); fetch("/sw.js", { method: "HEAD", cache: "no-store", signal: stop.signal }).then(() => clearTimeout(u), () => stop.abort()); }
      return fetch("/api/" + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b), signal: stop.signal }).then(read).finally(() => clearTimeout(t));
    },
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
  // 전에 위치를 켰으면 홈이 열릴 때 바로 찾는다
  if (src.includes("out.hw") && window.bussan.gps.on()) window.bussan.gps.find().then(() => c.setState({}), () => c.setState({}));
});
// 지난 후기: 완주 화면이 키워드로 남기고, 기록 화면과 홈이 함께 쓴다. 이 휴대폰에만 둔다.
window.bussanPast = (() => {
  const read = k => { try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch { return []; } }, OUT = ["날씨", "시간", "몸상태"];
  // 다음에 고를 길. 동희의 추천 규칙(맞춤.mjs의 bound, fromWhy)과 같은 쪽으로 말한다. test.mjs가 견준다
  const aim = w => w.다침 || w.다음 === "less" || w.다음 === "stop" ? .75 : w.느낌 === "힘듦" && w.좋았음 === true ? (w.다음 === "more" ? 1 : .95) : w.느낌 === "힘듦" && w.까닭?.length && w.까닭.every(x => OUT.includes(x)) ? .95 : { 힘듦: .75, 적당: 1, 여유: 1.2 }[w.느낌];
  const next = w => {
    const y = w.까닭 ?? [], a = aim(w); if (w.다침) return "다 나은 뒤에 짧은 길로 가자.";
    if (y.includes("무서움") || (y.includes("오르막") && y.includes("내리막"))) return "덜 가파른 길로 가자."; if (y.includes("오르막")) return "오르막이 덜한 길로 가자."; if (y.includes("내리막")) return "급한 내리막이 없는 길로 가자."; if (y.includes("거리")) return "조금 짧은 길로 가자.";
    return a < .9 ? "조금 짧은 길로 가자." : a > 1.05 ? "조금 더 긴 길도 좋겠어." : "이만큼이 좋겠어.";
  };
  // 기록 카드에 보일 키워드. 느낌 하나와 까닭까지 세 개만
  const SAY = { 거리: "긴 거리", 무서움: "무서웠어", 길찾기: "길 찾기", 몸상태: "몸 상태" };
  const words = w => [{ 힘듦: "힘들었어", 적당: "딱 좋아", 여유: "쉬웠어" }[w.느낌], w.다침 && "아팠어", w.느낌 === "힘듦" && w.좋았음 === true && "그래도 좋았어", ...(w.까닭 ?? []).map(x => SAY[x] ?? x)].filter(Boolean).slice(0, 3);
  const keep = (r, w) => { try { localStorage.setItem("bussan-log", JSON.stringify(read("bussan-log").map(e => e.id === r.id ? { ...e, k: { l: words(w), 다음: next(w), 이음: !!r.rec, 시연: !!r.rec?.시연 } } : e))); } catch {} };
  // 다음 추천에 넣을 기록. 뛴 기록은 뛸 때만, 걸은 기록은 걸을 때만. 가장 최근이 시연이면 시연 기록끼리 잇고, 아니면 진짜 기록만 쓴다
  const past = foot => { const l = read("bussan-records").filter(r => (r.조건?.mode === "walk") === foot); return l[0]?.시연 ? l : l.filter(r => !r.시연); };
  return { aim, next, words, keep, past, read, last: () => read("bussan-log").find(e => e.k?.이음) ?? null };
})();
