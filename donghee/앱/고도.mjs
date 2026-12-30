// 구간표의 높이로 코스의 수직 정보를 만든다. 서버 없이 브라우저와 Node 모두에서 돌아간다.
// 높이는 구간이 나뉘는 곳만 안다. 그 사이의 작은 오르내림은 모른다. 값은 모두 현정 구간표의 추정값이다.
export function profile(segs, last = segs.length, back = false) {
  const pts = [];
  for (const s of segs.slice(0, last)) {
    const start = +(s.end - s.km).toFixed(2), p = pts.at(-1);
    if (!p || p.h !== s.h0) pts.push({ km: start, h: s.h0 }); // 좌표가 끊긴 곳은 같은 거리에 두 높이가 생긴다
    pts.push({ km: s.end, h: s.h1 });
  }
  if (!back) return pts;
  const turn = pts.at(-1).km;
  return [...pts, ...pts.slice(0, -1).reverse().map(p => ({ km: +(turn * 2 - p.km).toFixed(2), h: p.h }))];
}
// 구간 중간에서 돌아온 때. 그 거리까지만 남기고, 마지막 구간의 높이와 오르막은 거리에 맞춰 나눈다(추정).
export function cut(segs, km) {
  const out = [];
  for (const s of segs) {
    const start = s.end - s.km; if (start >= km - 0.005) break;
    const f = Math.min(1, (km - start) / s.km), rise = (s.h1 - s.h0) * f;
    out.push(f === 1 ? s : { ...s, km: +(km - start).toFixed(2), end: +km.toFixed(2), h1: Math.round(s.h0 + rise), rise: Math.round(rise), up: s.up === null ? null : Math.max(Math.round(s.up * f), Math.round(rise), 0) });
  }
  return out;
}
// up을 주면 코스 표의 오르막을 그대로 쓰고, 내리막은 그 값에서 높이 차이를 빼서 구한다.
// 오르막을 모르는 구간이 섞이면 지어내지 않고 null을 돌려준다.
export function vertical(segs, last = segs.length, back = false, up = null) {
  const part = segs.slice(0, last), rise = part.reduce((t, s) => t + s.h1 - s.h0, 0), hs = part.flatMap(s => [s.h0, s.h1]);
  const known = part.every(s => s.up !== null), one = known ? part.reduce((t, s) => t + s.up, 0) : null;
  const total = up ?? (one === null ? null : back ? one + part.reduce((t, s) => t + Math.max(0, s.up - (s.h1 - s.h0)), 0) : one);
  return { km: +(part.at(-1).end * (back ? 2 : 1)).toFixed(2), up: total, down: total === null ? null : back ? total : Math.max(0, total - rise), low: Math.min(...hs), high: Math.max(...hs) };
}
export function heightAt(pts, km) {
  const i = pts.findIndex(p => p.km >= km);
  if (i < 0) return pts.at(-1).h;
  if (i === 0) return pts[0].h;
  const a = pts[i - 1], b = pts[i];
  return Math.round(a.h + (b.h - a.h) * (b.km === a.km ? 1 : (km - a.km) / (b.km - a.km)));
}
