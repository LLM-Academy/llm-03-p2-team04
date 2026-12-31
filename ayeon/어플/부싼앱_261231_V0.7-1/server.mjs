// 부싼 앱: 아연 화면 + 동희 AI 에이전트 + 오픈메테오 날씨. 사용법은 README.md
// AI와 통제, 날씨 코드는 donghee/ 폴더의 것을 그대로 불러 쓴다. 여기에는 복사하지 않는다.
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { networkInterfaces } from "node:os";
import { randomBytes } from "node:crypto";

const at = p => new URL(encodeURI(p), import.meta.url);
const { routes, recommend, trail, question } = await import(at("../../../donghee/앱/server.mjs"));
const { loadData } = await import(at("../../../donghee/데이터베이스/구간안내_261229_V0.2.mjs"));
const { loadRests } = await import(at("../../../donghee/데이터베이스/db.mjs")), { restsOn } = await import(at("../../../donghee/Agent/추천_에이전트/맞춤.mjs"));
const { controlNotice } = await import(at("../../../donghee/Agent/통제확인_에이전트/주의.mjs")), { officesOf } = await import(at("../../../donghee/Agent/통제확인_에이전트/주기.mjs"));
const { makeControl } = await import(at("에이전트/통제.mjs"));
class Bad extends Error {}
// 브라우저에서 돌아가는 코드. 동행 코치는 동희 폴더의 파일을 그대로 내보낸다.
const COACH = "../../../donghee/Agent/동행코치/";
export const FILES = { "/support.js": "support.js", "/ride.mjs": "에이전트/달리기.mjs", "/coach/coach.mjs": COACH + "coach.mjs", "/coach/guide.mjs": COACH + "구간안내코치_261229_V0.2.mjs", "/coach/place.mjs": COACH + "위치.mjs", "/coach/detour.mjs": COACH + "새길.mjs", "/coach/watch.mjs": COACH + "워치.mjs", "/keys.mjs": "시연키.mjs", "/sound.js": "소리.js", "/move.js": "움직임.js", "/solid.js": "입체.js", "/land.js": "입체자료.js", "/three.js": "three.js" };
const LINES = JSON.parse(readFileSync(at("코스선.json"), "utf8")), TABLE = { "0-0": "너덜겅 탐방로", "1-1": "황령산 2번", "2-0": "운봉산 둘레길", "3-1": "일광산 2번", "4-1": "엄광산 3번" };
// 달릴 코스의 길 좌표와 구간표. 구간표는 다섯 코스에만 있다.
export async function rideData(k) {
  if (!Object.hasOwn(LINES, k ?? "")) throw new Bad("모르는 코스");
  const id = TABLE[k]; if (!id) return { 점: LINES[k].점, 출처: LINES[k].출처, 구간: null, 길: null };
  const { 출처, 점, 이음 } = trail(id); // 코스를 벗어났을 때 이어지는 다른 길 (OpenStreetMap)
  return { 점: LINES[k].점, 출처: LINES[k].출처, 구간: (await loadData()).구간[id], 길: { 출처, 점, 이음 } };
}
// 앉아서 쉬어 갈 곳. 추천을 거치지 않고 고른 코스에도 보여 주려고, 동희의 고르는 기준을 그대로 불러 쓴다. 구간표가 있는 다섯 코스만 나온다.
export function rests(k) {
  if (!Object.hasOwn(LINES, k ?? "")) throw new Bad("모르는 코스");
  return TABLE[k] ? restsOn({ id: TABLE[k], km: Infinity, back: false }, loadRests()).filter(r => r.앉을곳).map(({ 종류, 이름, km, 떨어짐_m }) => ({ 종류, 이름, km, 떨어짐_m })) : [];
}
// 에이전트 세 개를 잇는 주소. 관리자 화면의 가상 통제와 가상 특보도 추천에 함께 들어간다.
export function makeApi(ctl = makeControl()) {
  const alerts = ctl.alerts(routes["GET /api/alert"]); let last = null;
  const admin = async () => ({ ...await ctl.status(alerts), 추천: last });
  return {
    "GET /api/weather": routes["GET /api/weather"], "POST /api/understand": routes["POST /api/understand"], "POST /api/answer": routes["POST /api/answer"], "POST /api/ask": b => question(b), "POST /api/words": routes["POST /api/words"],
    "POST /api/recommend": async b => {
      const r = await recommend(b, { control: await ctl.control(), alerts });
      if (r.종류) last = { 시각: new Date().toISOString(), 종류: r.종류, 코스: r.코스.map(c => c.name), 고른쪽: r.코스[0]?.by ?? null, 뺀코스: r.뺀코스 ?? [] };
      return r;
    },
    "GET /api/ride": (_, q) => rideData(q.get("k")), "GET /api/rests": (_, q) => rests(q.get("k")),
    "GET /api/control": async () => { const s = await ctl.status(alerts); return { 코스: s.코스, 멈춤: s.멈춤, 특보: s.특보, 통제주의: controlNotice(), 구청: Object.fromEntries(s.코스.map(c => [c.산, officesOf(c.이름)])) }; },
    "GET /api/admin": admin,
    "POST /api/admin": async b => { if (!ctl.set(b)) throw new Bad("모르는 값"); return admin(); },
    "POST /api/check": async () => { await ctl.check(); return admin(); },
  };
}
const PICS = JSON.parse(readFileSync(at("그림/목록.json"), "utf8")); // 화면 속 그림 주소 → 파일
const TYPE = { webp: "image/webp", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml", mp4: "video/mp4", webm: "video/webm", wav: "audio/wav", mp3: "audio/mpeg" };
const HEAD = '<meta name="viewport" content="width=390, viewport-fit=cover"><script src="/sound.js"></script><script src="/move.js"></script>';

// 캔버스 화면(.dc.html)을 그대로 두고, 내보낼 때만 브라우저가 읽는 모양으로 바꾼다.
export const page = name => readFileSync(at(`화면/${name}.dc.html`), "utf8").replace("<head>", "<head>" + HEAD).replace("<x-dc>", '<template id="dc">').replace("</x-dc>", "</template>");

let busy = 0;
// 팀원에게 열 때(--팀): 열쇠가 든 링크로 들어온 사람만 받는다. 관리자 화면은 서버를 켠 컴퓨터에서만 열린다.
const LOCAL = /^(::1|(::ffff:)?127\.0\.0\.1)$/, mine = /^(localhost|127\.0\.0\.1)(:\d+)?$/;
export const app = (api = makeApi(), team = null, local = req => LOCAL.test(req.socket.remoteAddress ?? "")) => createServer(async (req, res) => {
  const send = (code, body, type = "application/json; charset=utf-8", more = {}) => { res.writeHead(code, { "content-type": type, "cache-control": "no-store", "x-content-type-options": "nosniff", ...more }); res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
  let counted = false;
  try {
    const url = new URL(req.url, "http://x"), path = decodeURIComponent(url.pathname), key = `${req.method} ${path}`, host = req.headers.host ?? "", home = local(req) && mine.test(host);
    if (!home) {
      if (!team || !team.hosts.includes(host.replace(/:\d+$/, ""))) return send(403, "막힌 주소", "text/plain; charset=utf-8");
      if (path === "/" && url.searchParams.get("k") === team.key) return send(302, "", "text/plain", { location: "/", "set-cookie": `bussan=${team.key}; HttpOnly; SameSite=Strict; Path=/` });
      if (!(req.headers.cookie ?? "").split(/; */).includes("bussan=" + team.key)) return send(403, "아연에게 받은 링크로 들어와 주세요.", "text/plain; charset=utf-8");
      if (path === "/admin" || path === "/api/admin" || path === "/api/check") return send(403, "관리자 화면은 서버를 켠 컴퓨터에서만 열려요.", "text/plain; charset=utf-8");
    }
    if (Object.hasOwn(api, key)) {
      let body = {};
      if (req.method === "POST") {
        if (!/^application\/json/.test(req.headers["content-type"] ?? "")) return send(415, { 오류: "JSON만 받음" });
        let text = ""; for await (const c of req) { text += c; if (text.length > 20000) return send(413, { 오류: "너무 김" }); }
        try { body = JSON.parse(text); } catch { body = null; }
        if (!body || typeof body !== "object") return send(400, { 오류: "JSON이 아님" });
        if (busy >= 4) return send(503, { 오류: "잠깐 붐벼. 조금 뒤에 다시 해 줘." });
        busy++; counted = true;
      }
      return send(200, await api[key](body, url.searchParams));
    }
    if (req.method !== "GET") return send(404, { 오류: "없는 주소" });
    if (path === "/" || path === "/demo") return send(200, readFileSync(at("시연.html")), "text/html; charset=utf-8");
    if (path === "/admin") return send(200, readFileSync(at("관리자.html")), "text/html; charset=utf-8");
    if (Object.hasOwn(FILES, path)) return send(200, readFileSync(at(FILES[path])), "text/javascript; charset=utf-8");
    const m = path.match(/^\/(Ayeon[A-Za-z]+)\.dc\.html$/);
    if (m && existsSync(at(`화면/${m[1]}.dc.html`))) return send(200, page(m[1]), "text/html; charset=utf-8");
    if (path.startsWith("/_blob/") && Object.hasOwn(PICS, path.slice(7))) {
      const f = PICS[path.slice(7)], file = at(f), type = TYPE[f.split(".").pop()];
      if (!existsSync(file)) return send(404, "그림 없음", "text/plain; charset=utf-8");
      const buf = readFileSync(file), r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? "");
      const keep = { "cache-control": "max-age=3600", "accept-ranges": "bytes" };
      if (!r || +r[1] >= buf.length) return send(200, buf, type, keep);
      const end = Math.min(r[2] ? +r[2] : buf.length - 1, buf.length - 1);
      return send(206, buf.subarray(+r[1], end + 1), type, { ...keep, "content-range": `bytes ${r[1]}-${end}/${buf.length}` });
    }
    send(404, { 오류: "없는 주소" });
  } catch (e) {
    const wrong = e.constructor.name === "Bad"; // 동희 서버가 "입력이 틀림"으로 알리는 오류
    if (!wrong) console.error(new Date().toLocaleTimeString("ko-KR"), e.message);
    if (!res.headersSent) send(wrong ? 400 : 502, { 오류: e.message });
  } finally { if (counted) busy--; }
});
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const port = +(process.env.PORT ?? 4174);
  const hosts = Object.values(networkInterfaces()).flat().filter(n => n.family === "IPv4" && !n.internal && !n.address.startsWith("169.")).map(n => n.address);
  const team = process.argv.includes("--팀") ? { key: randomBytes(9).toString("base64url"), hosts } : null;
  app(undefined, team).listen(port, team ? "0.0.0.0" : "127.0.0.1", () => {
    console.log(`부싼 앱: http://localhost:${port}/  · 시연: http://localhost:${port}/demo  · 관리자: http://localhost:${port}/admin  (끄기: Ctrl+C)`);
    if (team) for (const h of hosts) console.log(`팀원 링크 (같은 와이파이, 서버를 끄면 사라짐): http://${h}:${port}/?k=${team.key}`);
  });
}
