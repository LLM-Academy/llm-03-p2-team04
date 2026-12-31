// 동행 코치에 구간 안내를 더한다. coach.mjs는 고치지 않고 이어받는다. 브라우저와 Node 모두에서 돌아간다.
// 추천 행동과 문구는 현정의 표에서만 가져온다. AI나 이 코드가 새로 만들지 않는다(동희, 2026-12-29).
import { Coach, makeLegs as baseLegs } from "./coach.mjs";

// segs는 구간안내_261229_V0.2.mjs의 loadGuides 모양. 표는 한 방향 기준이라 돌아오는 길에는 안내를 붙이지 않는다.
export function makeLegs(segs, last = segs.length, back = false) {
  return baseLegs(segs, last, back).map(l => ({ ...l, guide: l.way === "가기" ? segs.find(s => s.no === l.no).guide ?? null : null }));
}
// 걷는 사람에게는 "가볍게 달리기"와 그 문구를 빼고 구간의 거리, 높이, 경사만 남긴다. 다른 행동을 새로 권하지 않는다(동희, 2026-12-31).
const PLAIN = "이 구간의 높이와 경사야.";
export const forWalk = segs => segs.map(s => s.guide?.추천행동 === "가볍게 달리기" ? { ...s, guide: { ...s.guide, 추천행동: null, 안내문구: PLAIN } } : s);
// 화면에 나눠 보여 줄 네 조각. 문구는 표의 문장만 쓰고 말을 덧붙이지 않는다. "노면 확인 전"은 현정의 표대로 가볍게 달리기에만 붙인다.
const km = v => v === 0 ? "0" : v.toFixed(2);
export const guideCard = g => ({
  제목: `${km(g.시작_km)}~${km(g.끝_km)}km${g.추천행동 ? ` · ${g.추천행동}` : ""}`, 문구: g.안내문구,
  숫자: `높이 ${g.시작높이_m}→${g.끝높이_m}m · 평균 경사 ${g.평균경사_퍼센트.toFixed(1)}% (추정값)`,
  표시: g.추천행동 === "가볍게 달리기" && g.노면확인전 ? "노면 확인 전" : null,
});
const NONE = { 가기: "여기부터는 구간 안내 자료가 없어.", 오기: "돌아가는 길은 구간 안내가 아직 없어. 올 때와 오르막 내리막이 반대야." };

export class GuideCoach extends Coach {
  constructor(o) { super(o); this.guided = -1; }
  step(p) {
    const out = super.step(p);
    // 위험 알림이 먼저다. 다른 말을 했거나, 묻는 중이거나, 길을 벗어났거나, 위치가 흐리면 다음으로 미룬다.
    if (out.length || this.mode !== "가는 중" || this.off || this.blur > 0 || this.away > 0) return out;
    const l = this.leg(), n = this.legs.indexOf(l), before = this.legs[this.guided];
    if (n <= this.guided) return out; // 위치가 흔들려 뒤로 가도 같은 안내를 되풀이하지 않는다
    this.guided = n;
    if (l.guide) { this.emit("구간 안내", l.guide.안내문구); Object.assign(this.log.at(-1), { 구간: l.no, 카드: guideCard(l.guide) }); }
    else if (!before || before.guide || before.way !== l.way) this.emit("구간 안내 없음", NONE[l.way]);
    return out;
  }
  // 어느 구간표의 번호인지 함께 남긴다. 예전 기록과 섞이지 않게 하기 위해서다.
  record(...a) { return { ...super.record(...a), 구간표: "V0.2" }; }
}
