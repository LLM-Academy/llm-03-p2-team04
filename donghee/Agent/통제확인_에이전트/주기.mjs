// 고시를 며칠마다 확인하나. 2026-12-29 동희 결정. 2026년 고시가 9월 중순~10월 말에 몰리고 통제가 5/15에 끝나는 것을 보고 정했다.
import { readFileSync } from "node:fs";

const PLAN = [["01-01", 14], ["05-10", 7], ["05-25", 30], ["09-10", 7], ["11-11", 14]];
export const cadence = day => PLAN.findLast(([from]) => day.slice(5) >= from)[1];
const age = (last, day) => (Date.parse(day) - Date.parse(last)) / 864e5;
// 마지막 확인이 아직 쓸 만한가. 앞날로 적힌 날짜는 믿지 않는다.
export const fresh = (last, day) => Boolean(last) && age(last, day) >= 0 && age(last, day) <= cadence(day);
export const nextCheck = last => { const d = new Date(Date.parse(last) + cadence(last) * 864e5); return d.toISOString().slice(0, 10); };

const json = n => JSON.parse(readFileSync(new URL(encodeURI(n), import.meta.url), "utf8").replace(/^\uFEFF/, ""));
// 코스가 지나는 구와 구청 고시 화면 주소. 주소를 모르면 null.
export function officesOf(name, courses = json("코스.json"), config = json("설정.json")) {
  return (courses.find(c => c.이름 === name)?.구 ?? []).map(g => ({ 이름: g, 링크: config.구.find(x => x.이름 === g)?.공지 ?? null }));
}
