// 갑자기 길이 닫힐 수 있는 날인지 본다: 기상특보(기상청), 산불위험(국립산림과학원), 재난문자(행정안전부). 구청에는 접속하지 않는다.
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
// ---------- 재난문자 ----------
// 주소: 재난안전데이터공유플랫폼 긴급재난문자(DSSP-IF-00247). 인증키는 공공데이터포털 것과 따로 받는다.
const TEXTS = "https://www.safetydata.go.kr/V2/api/DSSP-IF-00247", KEEP = 24 * 3600e3; // 24시간 안의 문자만 본다
const KINDS = [["산불", /산불/], ["산사태", /산사태/], ["멧돼지", /멧돼지/], ["들개", /들개|유기견/], ["낙석", /낙석|토사/], ["벌", /말벌|벌집|벌 ?쏘임/], ["등산로", /입산|등산|탐방로|둘레길/]];
// 실제로 나타났다는 문자만 막는다. "출몰 주의", "출몰 시 행동요령"은 보여 주기만 한다.
const BEAST = /(멧돼지|들개|유기견)[^.]{0,20}?((출몰|출현|목격|발견)(?!\s*(이|가)?\s*(잦|주의|시\s|시에|위험|우려|가능|지역|예방|대비|하면|할|빈번))|포획 ?(중|작업|활동))/;
const ROCK = /(낙석|토사)[^.]{0,10}?(발생|유출|붕괴)(?!\s*(위험|우려|가능|시\s|주의|하지|할))/;
const FIRE = /산불(이|가)?\s*(발생(?!\s*(위험|우려|가능|시\s|하지|을|예방|주의|에 주의))|확산(?!\s*(위험|우려|방지)))|산불[^.]{0,30}(진화 ?중|대피)/;
const SLIDE = /산사태\s*(경보|주의보)/, SHUT = /(입산|등산로|탐방로|둘레길)(을|를|이|가|은|는)?\s*(전면|일부|긴급|출입)?\s*(통제(?!\s*(구역|기간))|금지|폐쇄|제한)/;
const OVER = /(해제|진화 ?완료|포획 ?완료|사살|복구 ?완료|완진|종료|재개방)(?!\s*(전|시|될|까지|때))/;
const OTHERS = /금정산|백양산|승학산|구덕산|시약산|봉래산|천마산|아미산|달음산|철마산|아홉산|개좌산|윤산|배산|연대봉/, OURS = /장산|운봉산|황령산|일광산|구봉산|엄광산/;
// 막음: 산불이 났거나, 산사태 특보이거나, 멧돼지 · 들개가 나타났거나, 낙석이 났거나, 입산 · 등산로를 막는다는 문자. 산불 조심 같은 안내는 보여 주기만 한다.
export function readText({ MSG_CN, RCPTN_RGN_NM, CRT_DT, SN }) {
  const t = String(CRT_DT ?? "").match(/^(\d{4})[/-](\d\d)[/-](\d\d) (\d\d):(\d\d)(?::(\d\d))?/);
  if (!t || typeof MSG_CN !== "string" || typeof RCPTN_RGN_NM !== "string") throw new Error("재난문자 모양이 다름");
  const 내용 = MSG_CN.trim(), at = Date.parse(`${t[1]}-${t[2]}-${t[3]}T${t[4]}:${t[5]}:${t[6] ?? "00"}+09:00`);
  const places = RCPTN_RGN_NM.split(",").map(x => x.trim()).filter(x => x.startsWith("부산")).map(x => x.split(/\s+/)[1] ?? "전체");
  if (!places.length || !KINDS.some(([, re]) => re.test(내용))) return { at, 부산산: false };
  const 구 = places.some(p => !/[구군]$/.test(p)) ? null : [...new Set(places)]; // null이면 부산 전체
  const 종류 = KINDS.find(([, re]) => re.test(내용))[0], 끝남 = OVER.test(내용);
  const far = OTHERS.test(내용) && !OURS.test(내용) && (!구 || !FIRE.test(내용)); // 다른 산만 말한 문자로 우리 코스를 빼지 않는다
  return { at, 부산산: true, id: String(SN ?? 내용), 시각: `${t[2]}-${t[3]} ${t[4]}:${t[5]}`, 구, 종류, 내용, 끝남, 막음: !끝남 && !far && [FIRE, SLIDE, BEAST, ROCK, SHUT].some(re => re.test(내용)) };
}
const covers = (a, b) => !a.구 || (b.구 && b.구.every(g => a.구.includes(g)));
export function pickTexts(rows, now) {
  const all = [...new Map(rows.map(readText).filter(x => x.부산산 && x.at > now - KEEP).map(x => [x.id, x])).values()].sort((a, b) => b.at - a.at);
  // 끝났다는 문자가 뒤에 오면 앞의 같은 종류는 더 막지 않는다.
  return all.map(x => ({ ...x, 막음: x.막음 && !all.some(y => y.끝남 && y.at > x.at && y.종류 === x.종류 && covers(y, x)) })).map(({ 시각, 구, 종류, 내용, 막음 }) => ({ 시각, 구, 종류, 내용, 막음 })).sort((a, b) => b.막음 - a.막음); // 막는 문자를 앞에 둔다
}
async function texts(key, now, get) {
  // crtDt가 "그날"인지 "그날부터"인지 명세에서 확인하지 못했다. 어제와 오늘을 따로 물으면 어느 쪽이어도 빠지지 않는다.
  const days = [ymd(now - 864e5), ymd(now)], one = async day => {
    const rows = [];
    for (let page = 1; page <= 10; page++) {
      const q = `serviceKey=${/%[0-9A-F]{2}/i.test(key) ? key : encodeURIComponent(key)}&` + new URLSearchParams({ returnType: "json", numOfRows: 1000, pageNo: page, crtDt: day });
      const r = await get(TEXTS + "?" + q, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) throw new Error("응답 " + r.status);
      const j = await r.json();
      if (j.header?.resultCode !== "00") throw new Error("결과 " + (j.header?.errorMsg ?? j.header?.resultMsg ?? "모양이 다름"));
      const got = list(j.body), total = Number(j.totalCount);
      if (!Number.isInteger(total) || j.totalCount === null) throw new Error("전체 수가 없음");
      rows.push(...got);
      if (rows.length >= total) { // 날짜 조건이 안 먹으면 2023년 것부터 온다
        if (rows.some(x => String(x.CRT_DT ?? "").replace(/\D/g, "").slice(0, 8) < day)) throw new Error("날짜 조건이 적용되지 않음");
        return rows;
      }
      if (!got.length) break;
    }
    throw new Error("일부만 옴");
  };
  return pickTexts((await Promise.all(days.map(one))).flat(), now);
}
// 이 구를 지나는 코스를 오늘 빼야 하는 문자. 없으면 undefined
export const textFor = (alerts, areas) => alerts?.재난문자?.find(t => t.막음 && (!t.구 || t.구.some(g => areas.includes(g))));
// 통제 상태에 재난문자를 겹친다. areasOf는 코스가 지나는 구를 주는 함수
export const withTexts = (control, alerts, areasOf) => name => {
  const t = textFor(alerts, areasOf(name));
  return t ? { ok: false, state: "통제 중", why: `재난문자(${t.시각}, ${t.구?.join(" · ") ?? "부산 전체"}): ${t.종류} 관련 안내가 있음`, day: null } : control(name);
};
export async function readAlerts(key, { get = fetch, now = Date.now(), safety } = {}) {
  // 오류에는 주소와 인증키를 남기지 않는다.
  const safe = (name, p) => p.catch(e => { console.error(`${name} 읽기 실패:`, [key, safety].filter(Boolean).reduce((t, k) => t.replaceAll(k, "***"), String(e.message)).slice(0, 100)); return null; });
  const [특보, 산불, 재난문자] = await Promise.all([key ? safe("기상특보", warnings(key, get)) : null, key ? safe("산불위험", fire(key, now, get)) : null, safety ? safe("재난문자", texts(safety, now, get)) : null]);
  return { 준비: Boolean(key), 문자준비: Boolean(safety), 재난문자, 특보, 산불, 멈춤: Boolean(특보?.some(x => STOP.includes(x.종류))), 확인시각: new Date(now).toISOString() };
}
// 30분 동안 다시 묻지 않는다. 못 읽은 것이 있으면 5분 뒤에 다시 묻는다.
export function keeper(read, clock = Date.now) {
  let kept = null;
  return async () => {
    if (!kept || clock() >= kept.until) { const p = read(); kept = { p, until: clock() + 5 * 60e3 }; const x = await p; if ((!x.준비 || (x.특보 && x.산불)) && (!x.문자준비 || x.재난문자)) kept.until = clock() + 30 * 60e3; }
    return kept.p;
  };
}
