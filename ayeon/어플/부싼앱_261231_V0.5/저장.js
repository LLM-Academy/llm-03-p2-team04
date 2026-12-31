// 산에서 인터넷이 끊겨도 앱이 열리게, 화면과 지도, 코스 길, 산들 목소리를 휴대폰에 미리 받아 둔다. 맨 위 LIST(주소, 내용 표시)는 배포묶기.mjs가 채운다.
// 이야기 영상과 배경음악, 장비 사진은 커서 받지 않는다. AI에게 보내는 말(POST)은 건드리지 않는다. 사용자 위치와 기록도 여기에 담지 않는다.
const BOX = "bussan", WAIT = 2500, HASH = Object.fromEntries(LIST);
const own = u => u.origin === location.origin, key = u => u.pathname === "/demo" ? "/" : u.pathname.startsWith("/_blob/") ? u.pathname : u.pathname + u.search;
const font = u => u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com";
let weak = 0, busy = null; // weak: 이때까지는 신호를 기다리지 않고 받아 둔 것부터 쓴다
const net = async (req, ms = WAIT) => {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), ms);
  try { const r = await fetch(req, { signal: stop.signal }); weak = 0; return r; } catch (e) { weak = Date.now() + 20000; throw e; } finally { clearTimeout(t); }
};
// 받지 않은 것과 바뀐 것만 받는다. 도중에 끊기면 다음에 이어서 받는다
const fill = () => busy ??= (async () => {
  const box = await caches.open(BOX), had = await (await box.match("/__had"))?.json() ?? {}, left = () => LIST.filter(([u, h]) => had[u] !== h); let todo = left(), n = 0, bad = 0;
  const note = () => box.put("/__had", new Response(JSON.stringify(had)));
  if (todo.length) await box.delete("/__done");
  // 느린 곳에서 몇 개를 놓치면 잠깐 쉬었다가 남은 것만 다시 받는다(네 번까지)
  for (let go = 0; go < 4 && todo.length; go++) {
    if (go) await new Promise(f => setTimeout(f, 3000 * go)); bad = 0;
    await Promise.all([0, 1, 2, 3].map(async () => { for (let x; (x = todo.shift());) { try { const r = await fetch(x[0], { cache: "no-store" }); if (!r.ok) throw 0; await box.put(x[0], r); had[x[0]] = x[1]; if (++n % 10 === 0) await note(); } catch { bad++; if (bad > 6) todo.length = 0; } } }));
    todo = left(); await note();
  }
  for (const u of Object.keys(had)) if (!HASH[u]) { delete had[u]; await box.delete(u); }
  await note(); if (!left().length) await box.put("/__done", new Response("1"));
})().catch(() => {}).finally(() => { busy = null; });
// 아이폰은 영상을 나눠 달라고 한다
const cut = async (r, req) => {
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get("range") ?? ""); if (!m) return r;
  const b = await r.arrayBuffer(), end = Math.min(m[2] ? +m[2] : b.byteLength - 1, b.byteLength - 1);
  return new Response(b.slice(+m[1], end + 1), { status: 206, headers: { "content-type": r.headers.get("content-type"), "accept-ranges": "bytes", "content-range": `bytes ${m[1]}-${end}/${b.byteLength}` } });
};
const today = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
async function answer(req, u) {
  const box = await caches.open(BOX), k = own(u) ? key(u) : u.href, kept = () => box.match(k), slow = !navigator.onLine || Date.now() < weak;
  if (font(u)) { // 글꼴이 늦으면 휴대폰 글꼴로 먼저 보여 준다
    const old = await kept(); if (old) return old;
    try { if (slow) throw 0; const r = await net(new Request(u.href, { mode: "cors", credentials: "omit" })); if (r.ok) await box.put(k, r.clone()); return r; } catch { return u.hostname === "fonts.googleapis.com" ? new Response("", { headers: { "content-type": "text/css" } }) : Response.error(); }
  }
  if (k.startsWith("/_blob/")) { const old = await kept(); return old ? cut(old, req) : fetch(req); }
  const live = k === "/api/control" || k.startsWith("/api/weather"); // 받을 때마다 새로 담아 둔다. 날씨는 오늘 것만 다시 쓴다
  const old = async () => { const r = await kept(); if (!r || (k.startsWith("/api/weather") && (await r.clone().json()).날?.[0]?.날짜 !== today())) return null; return r; };
  if (slow) { const r = await old(); if (r) return r; }
  try { const r = await net(req); if (r.ok && live) await box.put(k, r.clone()); if (r.status >= 500) throw 0; return r; }
  catch { return await old() ?? (live ? new Response('{"오류":"인터넷이 없어"}', { status: 503, headers: { "content-type": "application/json" } }) : Response.error()); }
}
addEventListener("install", () => skipWaiting());
addEventListener("activate", e => e.waitUntil(clients.claim()));
addEventListener("message", e => { if (e.data === "fill") e.waitUntil(fill()); });
addEventListener("fetch", e => { const u = new URL(e.request.url); if (e.request.method === "GET" && (font(u) || (own(u) && (HASH[key(u)] || /^\/(_blob\/|api\/(control|weather))/.test(u.pathname))))) e.respondWith(answer(e.request, u)); });
