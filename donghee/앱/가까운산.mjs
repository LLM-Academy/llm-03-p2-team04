// 휴대폰 위치에서 가까운 산을 찾는다. 브라우저 안에서만 계산하고 좌표는 저장하거나 보내지 않는다.
// 거리는 산 좌표까지의 직선이다. 실제로 가는 길이나 시간이 아니다.
const R = 6371, rad = d => d * Math.PI / 180;
export function straight(a, b) {
  const x = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
export const FAR = 60, BLUR = 3000; // 가설: 가장 가까운 산이 60km 넘게 떨어졌거나 위치 오차가 3km를 넘으면 쓰지 않는다
// here: { lat, lon, acc(m) }, mountains: { 산: { lat, lon } }
export function nearest(here, mountains) {
  if (!Number.isFinite(here?.lat) || !Number.isFinite(here?.lon)) return { list: [], why: "위치를 읽지 못했어." };
  if (here.acc > BLUR) return { list: [], why: "위치가 너무 흐려서 가까운 산을 고르지 못했어." };
  const list = Object.entries(mountains).map(([산, p]) => ({ 산, km: straight(here, p) })).sort((a, b) => a.km - b.km);
  return !list.length || list[0].km > FAR ? { list: [], why: "지금은 부산에서 멀리 있어서 위치를 쓰지 않았어." } : { list, why: "" };
}
