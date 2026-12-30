// 고시를 언제 다시 확인하나. 1년에 6번, 정한 날부터 한 번씩이다. 2026-12-30 동희 결정.
// 2026년 고시가 올라온 날(9/15 연제, 9/18 기장 · 수영, 9/23 서구, 10/1 동구 · 영도, 10/30과 12/18 해운대)의 바로 뒤로 잡았다.
// 3/1은 중간 점검, 5/16은 통제가 끝난 다음 날이다. 그 사이의 갑작스러운 통제는 긴급.mjs의 기상특보와 산불위험으로 대비한다.
import { readFileSync } from "node:fs";

export const CHECKS = ["03-01", "05-16", "09-25", "10-05", "11-05", "12-20"];
// 그날까지 온 확인 날 가운데 가장 최근 것. 1~2월은 지난해 12/20이다.
export const turnOf = day => { const y = +day.slice(0, 4), d = CHECKS.findLast(c => c <= day.slice(5)); return d ? `${y}-${d}` : `${y - 1}-${CHECKS.at(-1)}`; };
// 마지막 확인이 아직 쓸 만한가. 그 뒤로 확인 날이 오지 않았으면 쓴다. 앞날로 적힌 날짜는 믿지 않는다.
export const fresh = (last, day) => Boolean(last) && last <= day && last >= turnOf(day);
export const nextCheck = last => { const y = +last.slice(0, 4), d = CHECKS.find(c => c > last.slice(5)); return d ? `${y}-${d}` : `${y + 1}-${CHECKS[0]}`; };

const json = n => JSON.parse(readFileSync(new URL(encodeURI(n), import.meta.url), "utf8").replace(/^\uFEFF/, ""));
// 코스가 지나는 구와 구청 고시 화면 주소. 주소를 모르면 null.
export function officesOf(name, courses = json("코스.json"), config = json("설정.json")) {
  return (courses.find(c => c.이름 === name)?.구 ?? []).map(g => ({ 이름: g, 링크: config.구.find(x => x.이름 === g)?.공지 ?? null }));
}
