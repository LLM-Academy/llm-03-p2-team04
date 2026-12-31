// 이번에 뛸지 걸을지를 나누고, 걷는 사람의 기준을 정한다. 숫자는 모두 임시값이다(가설, 2026-12-31). 설명은 README.md의 "뛰기와 걷기"
// mode가 없으면 지금까지처럼 뛰는 사람으로 본다. 이 단계를 모르는 화면(아연 앱)은 달라지지 않는다.
export const MODE = { run: "뛰기", walk: "걷기" };
export const LEVEL = { first: "산은 거의 처음", some: "산을 가끔 걸음", often: "산을 자주 걸음", light: "가볍게 걷기" };
export const walking = i => i?.mode === "walk";
export const MODE_Q = "이번엔 산길을 뛰고 싶어, 걷고 싶어?";
const QUESTIONS = [["walk_level", "산은 얼마나 걸어 봤어? 거의 처음, 가끔, 자주 중에 말해 줘. 가볍게 걷고 싶은 거면 그렇게 말해도 돼."], ["walk_min", "평소에 한 번 걸으면 몇 분쯤 걸어? 대략이면 돼."]];
export const walkQuestion = c => QUESTIONS.find(([k]) => (c[k] ?? null) === null)?.[1] ?? null;
// 값이 있는 칸만 돌려준다. 없던 칸을 만들지 않아야 뛰는 사람의 조건이 예전과 같다.
export function cleanWalk(a) {
  const n = a?.walk_min;
  return { ...(Object.hasOwn(MODE, a?.mode ?? "") && { mode: a.mode }), ...(Object.hasOwn(LEVEL, a?.walk_level ?? "") && { walk_level: a.walk_level }), ...(typeof n === "number" && n >= 5 && n <= 1440 && { walk_min: n }) };
}

// ---------- AI ①에 더하는 말. 화면이 청할 때만 붙인다 ----------
export const MODE_RULE = `
- mode: 이번에 산길을 뛰려는지 걸으려는지. 뛰기, 달리기, 트레일러닝을 바라면 "run", 걷기, 등산, 하이킹, 산책을 바라면 "walk". 새 문장이 이번에 바라는 방식을 분명히 말할 때만 정하고, 아니면 [이미 아는 조건]의 값을 그대로 둔다. "등산은 매주 가", "평소 5km 뛰어"처럼 평소나 지난 일을 말한 것만으로 정하지 않는다.
- walk_level: 산을 걸어 본 정도. 거의 처음이면 "first", 가끔이거나 몇 번이면 "some", 자주면 "often". 이번에 산책이나 가벼운 걷기를 바라면 경험과 상관없이 "light". 말하지 않았으면 기존 값, 없으면 null.
- walk_min: 평소에 한 번 걸으면 걷는 시간(분). 이번에 쓸 수 있는 시간은 time_min이고 여기에 적지 않는다. [방금 한 질문]이 평소 걷는 시간을 물었으면 그 답은 여기에 적고 time_min에 적지 않는다. 범위로 말하면 짧은 쪽. 거리나 하루 걸음 수로 말하면 null.
- missed에 뛰기, 걷기, 산책을 적지 않는다.`;
const nul = (type, more) => ({ type: [type, "null"], ...more });
export const withMode = schema => ({ ...schema, required: [...schema.required, "mode", "walk_level", "walk_min"],
  properties: { ...schema.properties, mode: nul("string", { enum: ["run", "walk", null] }), walk_level: nul("string", { enum: ["first", "some", "often", "light", null] }), walk_min: nul("number") } });

// ---------- 시간과 한도 (코드) ----------
// 네이스미스 규칙(시속 5km + 오르막 600m에 1시간)에서 평지만 시속 4km로 낮췄다. 산에서 걷는 시간이고 쉬는 시간은 넣지 않는다.
export const walkMinutes = (km, up) => km * 15 + up / 10;
// 힘든 정도(거리 + 오르막 ÷ 100)와 거리만 아는 기록에서도 같은 값을 얻는다
export const walkFromEffort = (effort, km) => walkMinutes(km, (effort - km) * 100);
export const capOf = i => i.walk_min * (i.walk_level === "light" ? 1.2 : 1.5);
// 이 사람에게 보이지 않을 까닭. 없으면 빈 글
export function unfit(v, i, past = null) {
  if (i.walk_level === "light") return v.grade !== "초급" || v.steepAny || v.steepDown ? "가볍게 걷기에는 가파르거나 힘듦" : "";
  if (i.walk_level === "first") return past ? (v.grade === "숙련" ? "처음에는 숙련 코스 제외" : "") : v.grade !== "초급" ? "산이 처음이면 초급만 추천" : "";
  return i.walk_level === "often" ? "" : v.grade === "숙련" ? "숙련 코스는 산을 자주 걷는 사람에게만 추천" : "";
}
export const LIGHT_NOTE = "가볍게 걷기는 아직 준비 중이야. 평탄한 산책길 자료가 없어서, 지금 있는 산길 중에 경사 25%를 넘는 곳이 없는 초급 코스(추정)만 골랐어. 산책보다 힘들 수 있어.";
export const LONG_NOTE = i => `평소 걷는 ${i.walk_min}분에 맞는 코스는 아직 없어. 아래는 그보다 긴 코스 중에 짧은 편이야.`;

// ---------- AI ④에 더하는 말과 검사 ----------
export const WALK_RULE = `
이번에 걷는 사람:
- 이 사람은 이번에 산길을 뛰지 않고 걷는다. 달리기, 뛰기, 러닝을 말하지 않는다. 산길달리기경험과 run_km는 없다.
- 첫 문장에서 산을걸어본정도나 평소걷는시간과 코스를 이어 말한다. 이 사람의 말을 옮길 때는 "평소 90분 걷는다고 해서"처럼 "걷는다고 해서"만 쓴다. 그 밖에는 걷기를 권하거나 허락하지 않는다.
- 평소걷는시간은 산이 아닌 길일 수도 있다. 예상시간과 견주거나 빼지 않는다.
- "산책 코스", "산책하기 좋은", "완만한", "편한"이라고 쓰지 않는다.`;
export const walkerPayload = i => ({ 이번방식: "산길 걷기", 산을걸어본정도: LEVEL[i.walk_level], 평소걷는시간: `${i.walk_min}분` });
// 이 사람이 한 말을 옮긴 "걷는다고 해서"만 지운다. 나머지 걷기 제안은 원래 검사가 막는다.
export const dropSaid = t => t.replace(/걷는다고 (?:해서|했으니|했지|해)/g, "");
export function checkWalk(t) {
  const w = t.match(/달리|달려|달린|뛰|뛴|러닝/)?.[0]; if (w) return "걷는 사람에게 달리기를 말함: " + w;
  const s = t.match(/산책|완만|편한|편하게|가벼운 (?:코스|길)/)?.[0]; return s ? "자료에 없는 쉬움을 말함: " + s : "";
}
