// Cloudflare Pages에서 도는 작은 서버. 앞의 값들은 배포묶기.mjs가 채운다.
const HEAD = { "x-content-type-options": "nosniff", "x-robots-tag": "noindex", "referrer-policy": "no-referrer" };
const send = (code, body, type = "application/json; charset=utf-8", more = {}) => new Response(typeof body === "string" || body instanceof ArrayBuffer ? body : JSON.stringify(body), { status: code, headers: { ...HEAD, "content-type": type, "cache-control": "no-store", ...more } });
const BLANK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#e4f2ee"/><stop offset="1" stop-color="#b9dcd3"/></linearGradient></defs><rect width="400" height="500" fill="url(#g)"/><text x="200" y="256" text-anchor="middle" font-family="sans-serif" font-size="20" font-weight="700" fill="#2f6b61">사진 준비 중</text></svg>';
async function weather(n) {
  if (!Object.hasOwn(PLACES, n ?? "")) return send(400, { 오류: "모르는 산" });
  const [lat, lon] = PLACES[n], r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_min,temperature_2m_max,precipitation_probability_max,wind_speed_10m_max,sunset&wind_speed_unit=ms&timezone=Asia%2FSeoul&forecast_days=2`, { signal: AbortSignal.timeout(8000), cf: { cacheTtl: 1800, cacheEverything: true } });
  if (!r.ok) throw new Error("날씨 " + r.status);
  const d = (await r.json()).daily, 날 = d.time.map((t, i) => ({ 날짜: t, 최저: d.temperature_2m_min[i], 최고: d.temperature_2m_max[i], 비: d.precipitation_probability_max[i], 바람: d.wind_speed_10m_max[i], 일몰: d.sunset[i].slice(11) }));
  if (날.some(x => Object.values(x).some(v => v === null || v === undefined))) throw new Error("날씨 값이 비어 있음");
  return send(200, { 불러온시각: new Date().toISOString(), 날 });
}
export default { async fetch(req, env) {
  const url = new URL(req.url), path = decodeURIComponent(url.pathname), file = async p => (await env.ASSETS.fetch(new URL(p, url.origin))).arrayBuffer();
  try {
    if (path === "/api/weather") return await weather(url.searchParams.get("산"));
    if (path === "/api/rests") { const k = url.searchParams.get("k"); return Object.hasOwn(RESTS, k ?? "") ? send(200, RESTS[k]) : send(400, { 오류: "모르는 코스" }); }
    if (path === "/api/control") return send(200, CONTROL);
    if (path === "/api/ride") { const k = url.searchParams.get("k"); return KEYS.includes(k) ? send(200, await file(`/r/${k}.json`)) : send(400, { 오류: "모르는 코스" }); }
    if (path.startsWith("/api/")) return send(503, { 오류: "이 주소에는 아직 AI가 연결되지 않았어." });
    if (req.method !== "GET" && req.method !== "HEAD") return send(404, { 오류: "없는 주소" });
    if (path === "/" || path === "/demo") return send(200, await file("/demo.txt"), "text/html; charset=utf-8");
    if (CODE.includes(path)) return send(200, await file(`/c/${CODE.indexOf(path)}.txt`), "text/javascript; charset=utf-8");
    const m = path.match(/^\/(Ayeon[A-Za-z]+)\.dc\.html$/);
    if (m && PAGES.includes(m[1])) return send(200, await file(`/p/${m[1]}.txt`), "text/html; charset=utf-8");
    const id = path.startsWith("/_blob/") ? path.slice(7) : "";
    if (Object.hasOwn(PICS, id)) {
      if (!PICS[id]) return send(200, BLANK, "image/svg+xml");
      const [ext, type] = PICS[id], buf = await file(`/b/${id}.${ext}`), r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get("range") ?? ""), keep = { "cache-control": "public, max-age=86400", "accept-ranges": "bytes" };
      if (!r || +r[1] >= buf.byteLength) return send(200, buf, type, keep);
      const end = Math.min(r[2] ? +r[2] : buf.byteLength - 1, buf.byteLength - 1); // 아이폰은 영상을 나눠 받는다
      return send(206, buf.slice(+r[1], end + 1), type, { ...keep, "content-range": `bytes ${r[1]}-${end}/${buf.byteLength}` });
    }
    return send(404, { 오류: "없는 주소" });
  } catch { return send(502, { 오류: "잠깐 연결이 안 돼." }); }
} };
