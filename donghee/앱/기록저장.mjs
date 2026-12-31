// 동의한 이용자의 다녀온 기록을 Supabase에 익명으로 넣고 읽는다. 휴대폰 브라우저에서 돈다. 표는 ../데이터베이스/07_다녀온기록_261229_V0.1.sql
// 공개 키와 이용자 본인의 익명 로그인만 쓴다. DB가 본인 기록만 보여 준다. 위치와 심박은 보내지 않는다.
const TABLE = encodeURIComponent("다녀온기록"), KEY = "bussan-db", q = encodeURIComponent;
const within = (n, lo, hi) => typeof n === "number" && n >= lo && n <= hi ? n : null;
// http에서도 되도록 randomUUID 대신 직접 만든다
export function newId() {
  const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
  return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? "-" : "") + x.toString(16).padStart(2, "0")).join("");
}
// 걸은 기록은 DB에 걷기인지 적을 칸이 없어 휴대폰에만 둔다. 넣으면 다음에 뛴 기록으로 읽힌다
// 시연, 어디까지 갔는지 모르는 기록, 예전 구간 번호 기록은 넣지 않는다
export const canSend = r => !r.시연 && Boolean(r.맞춤?.마지막구간) && !r.맞춤.중단 && r.맞춤.조건?.mode !== "walk" && r.맞춤.구간표 === "V0.2";
export function toRow(r, ids) {
  const m = r.맞춤;
  return { 기록id: r.id, 코스id: ids[m.코스], 날짜: r.날짜, 완주: r.완주, 느낌: m.느낌, 마지막구간: m.마지막구간, 왕복: m.왕복, 분: m.분 > 0 ? within(m.분, 0, 1440) : null, 평소거리_km: within(m.조건?.run_km, 0, 100), 구간표: m.구간표 };
}
export function fromRow(x, ids) {
  const 코스 = Object.keys(ids).find(k => ids[k] === x.코스id); if (!코스) return null;
  return { 코스, 느낌: x.느낌, 조건: { run_km: x.평소거리_km === null ? null : +x.평소거리_km }, 마지막구간: x.마지막구간, 왕복: x.왕복, 분: x.분 === null ? null : +x.분, 구간표: x.구간표 };
}
export function recordStore({ url, key, ids }, { store = localStorage, get = (...a) => fetch(...a), now = Date.now } = {}) {
  const send = async (path, token, more = {}) => {
    const r = await get(url + path, { ...more, headers: { apikey: key, "content-type": "application/json", ...(token && { authorization: "Bearer " + token }), ...more.headers }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error("기록 저장소 " + r.status);
    return r;
  };
  const session = () => JSON.parse(store.getItem(KEY) ?? "null");
  async function token() {
    const s = session();
    if (s && s.until > now() + 60e3) return s.access;
    // 이어 쓰기에 실패해도 새 익명 이용자를 만들지 않는다. 만들면 예전 기록을 지울 수 없게 된다
    const j = await (s ? send("/auth/v1/token?grant_type=refresh_token", null, { method: "POST", body: JSON.stringify({ refresh_token: s.refresh }) }) : send("/auth/v1/signup", null, { method: "POST", body: "{}" })).then(r => r.json());
    if (!j.access_token || !j.refresh_token) throw new Error("익명 로그인을 하지 못함");
    store.setItem(KEY, JSON.stringify({ access: j.access_token, refresh: j.refresh_token, until: now() + (j.expires_in ?? 3600) * 1000 }));
    return j.access_token;
  }
  let line = Promise.resolve(); // 넣는 중에 지우기가 끼어들지 않게 하나씩 한다
  const turn = f => { const p = line.then(f); line = p.catch(() => {}); return p; };
  return {
    // 오래된 것부터 넣어 순서를 지킨다. 같은 기록을 두 번 보내도 한 줄만 남는다
    add: list => turn(async () => {
      const rows = list.filter(r => canSend(r) && ids[r.맞춤.코스]).map(r => toRow(r, ids)).reverse(); if (!rows.length) return;
      await send(`/rest/v1/${TABLE}?on_conflict=${q("기록id")}`, await token(), { method: "POST", headers: { prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify(rows) });
    }),
    recent: (n = 5) => turn(async () => {
      if (!session()) return [];
      const r = await send(`/rest/v1/${TABLE}?select=*&order=${q("날짜.desc,만든때.desc")}&limit=${n}`, await token());
      return (await r.json()).map(x => fromRow(x, ids)).filter(Boolean);
    }),
    clear: () => turn(async () => {
      if (!session()) return;
      await send(`/rest/v1/${TABLE}?${q("기록id")}=not.is.null`, await token(), { method: "DELETE", headers: { prefer: "return=minimal" } });
      store.removeItem(KEY);
    }),
  };
}
