// 갑자기 길이 닫힐 수 있는 날인지 본다: 기상특보(기상청)와 산불위험(국립산림과학원). 구청에는 접속하지 않는다.
// 길이 닫혔는지는 여기서 알 수 없다. 못 읽으면 null로 두고 "특보 없음"으로 바꾸지 않는다.
const API = "https://apis.data.go.kr/";
const SHOW = ["태풍", "호우", "대설", "강풍"], STOP = ["태풍", "호우"]; // STOP이면 코스 추천을 멈춘다
const ymd = t => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(t).replaceAll("-", "");
const list = x => Array.isArray(x) ? x : x ? [x] : [];

async function call(path, query, key, get) {
  // 포털은 인증키를 두 모양으로 준다. 이미 바뀐 모양(%가 있음)이면 그대로 쓴다.
  const q = `ServiceKey=${/%[0-9A-F]{2}/i.test(key) ? key : encodeURIComponent(key)}&` + new URLSearchParams(query);
  const r = await get(API + path + "?" + q, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error("응답 " + r.status);
  const j = await r.json(), head = j.response?.header, body = j.response?.body;
  if (head?.resultCode !== "00") throw new Error("결과 " + (head?.resultMsg ?? "모양이 다름"));
  const items = list(body?.items?.item);
  if (!items.length) throw new Error("내용이 비어 있음");
  if (Number(body.totalCount) > items.length) throw new Error("일부만 옴");
  return items;
}
// "o 호우주의보 : 부산, 울산" 같은 줄에서 부산 땅에 내려진 것만 고른다. 부산앞바다는 뺀다.
export function readWarnings(text) {
  const t = String(text ?? "").trim(), found = [];
  if (/^[o○\s]*없음\.?$/.test(t)) return [];
  const parts = [...t.matchAll(/([가-힣]+)(주의보|경보)\s*:\s*([\s\S]*?)(?=[가-힣]+(?:주의보|경보)\s*:|$)/g)];
  if (!parts.length) throw new Error("특보 글을 읽지 못함");
  for (const [, 종류, 등급, 곳] of parts) if (SHOW.includes(종류) && /부산(?!\s*앞바다)/.test(곳)) found.push({ 종류, 등급 });
  return found;
}
async function warnings(key, get) {
  const items = await call("1360000/WthrWrnInfoService/getPwnStatus", { pageNo: 1, numOfRows: 100, dataType: "JSON" }, key, get);
  return readWarnings(items.reduce((a, b) => String(b.tmFc) > String(a.tmFc) ? b : a).t6);
}
// 등급을 나누는 기준은 API에 적혀 있지 않다. 그래서 "매우높음" 면적(d4)이 있는 구만 알린다.
// 산불위험은 오후에 높아지므로 지금 값만 보지 않고 오늘 하루의 예보(3시간 간격)를 모두 본다.
async function fire(key, now, get) {
  const items = await call("1400377/forestPointV2/forestPointListSigunguSearchV2", { pageNo: 1, numOfRows: 1000, _type: "json", upplocalcd: "26", excludeForecast: 0 }, key, get);
  const when = x => String(x.analdate ?? "").replace(/\D/g, ""), first = items.map(when).sort()[0];
  if (![ymd(now), ymd(now - 864e5)].includes(first.slice(0, 8))) throw new Error("오래된 산불위험 자료: " + first);
  const rows = items.filter(x => when(x).startsWith(ymd(now)));
  if (!rows.length) throw new Error("오늘 산불위험 값이 없음");
  if (rows.some(x => x.d4 === undefined || x.d4 === null || x.d4 === "" || !Number.isFinite(+x.d4) || !x.sigun)) throw new Error("산불위험 값이 비어 있음");
  return [...new Set(rows.filter(x => +x.d4 > 0).map(x => String(x.sigun).trim().split(/\s+/).at(-1)))];
}
export async function readAlerts(key, { get = fetch, now = Date.now() } = {}) {
  if (!key) return { 준비: false, 특보: null, 산불: null, 멈춤: false };
  // 오류에는 주소와 인증키를 남기지 않는다.
  const safe = (name, p) => p.catch(e => { console.error(`${name} 읽기 실패:`, String(e.message).replaceAll(key, "***").slice(0, 100)); return null; });
  const [특보, 산불] = await Promise.all([safe("기상특보", warnings(key, get)), safe("산불위험", fire(key, now, get))]);
  return { 준비: true, 특보, 산불, 멈춤: Boolean(특보?.some(x => STOP.includes(x.종류))), 확인시각: new Date(now).toISOString() };
}
// 30분 동안 다시 묻지 않는다. 못 읽은 것이 있으면 5분 뒤에 다시 묻는다.
export function keeper(read, clock = Date.now) {
  let kept = null;
  return async () => {
    if (!kept || clock() >= kept.until) { const p = read(); kept = { p, until: clock() + 5 * 60e3 }; const x = await p; if (!x.준비 || (x.특보 && x.산불)) kept.until = clock() + 30 * 60e3; }
    return kept.p;
  };
}
