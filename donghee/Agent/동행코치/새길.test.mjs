import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Coach, makeLegs, measure, project } from "./coach.mjs";
import { toLine, flat } from "./위치.mjs";
import { Trails } from "./새길.mjs";
import { parseHeart, Watch } from "./워치.mjs";
const DATA = JSON.parse(readFileSync(new URL(encodeURI("./길자료.json"), import.meta.url), "utf8"));
const xy = ([x, y]) => ({ x, y });

// 동쪽으로 곧은 1km 코스. 200m에서 북쪽으로 갈라진 길이 500m에서 다시 만난다.
const line = measure([{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 500, y: 0 }, { x: 1000, y: 0 }]);
const 점 = [[200, 0], [220, 60], [480, 60], [500, 0], [350, 300]], 이음 = [0, 1, 1, 2, 2, 3, 2, 4];
const make = trails => { const c = new Coach({ legs: makeLegs([{ no: 1, km: 1, rise: 0, up: 0, slope: 0 }]), line, trails }); return c; };
const walk = (c, pts, t0 = c.t ?? 0) => { let t = t0; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], m = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < m; d += 5) c.step({ t: t += 5, x: a[0] + (b[0] - a[0]) * d / m, y: a[1] + (b[1] - a[1]) * d / m, acc: 8, hr: null, v: 1 }); } return c.log.map(e => e.type); };

test("벗어난 길이 앞에서 코스와 만나면 새 길을 안내하고, 완주까지 간다", () => {
  const c = make(new Trails({ 점, 이음 }, xy)), log = walk(c, [[0, 0], [200, 0], [220, 60], [480, 60], [500, 0], [1000, 0]]);
  assert.deepEqual(log, ["이탈", "새 길 안내", "갈림길", "복귀", "완주"]); assert.match(c.log[1].say, /지도에.*m 가면 코스와 다시 만나.*왔던 길/); assert.match(c.log[2].say, /남쪽|남동쪽/);
});
test("이어지는 길이 없거나 길 위가 아니면 왔던 길로 안내한다", () => {
  assert.equal(walk(make(new Trails({ 점, 이음: [0, 1, 2, 4] }, xy)), [[0, 0], [200, 0], [220, 60], [400, 60]])[1], "길 안내", "막다른 길");
  assert.equal(walk(make(new Trails({ 점, 이음 }, xy)), [[0, 0], [200, 0], [200, -200]])[1], "길 안내", "길 없는 숲");
  assert.equal(walk(make(null), [[0, 0], [200, 0], [220, 60], [400, 60]])[1], "길 안내", "길 자료 없음");
});
test("새 길에서 멀어지면 다시 알리고 길을 새로 정한다", () => {
  const log = walk(make(new Trails({ 점, 이음 }, xy)), [[0, 0], [200, 0], [220, 60], [480, 60], [350, 300]]);
  const i = log.indexOf("반대 방향"); assert.ok(i > 0, String(log)); assert.match(log[i + 1], /길 안내/);
});
test("길 자료: 다섯 코스가 모두 있고, 찾은 길은 자료 속 길만 지난다", () => {
  let found = 0;
  for (const [name, d] of Object.entries(DATA.코스)) {
    const { to, line } = toLine(d.선), T = new Trails(d, to), total = line.at(-1).s; assert.ok(T.at.length > 1000, name);
    for (let n = 0; n < T.at.length; n += 7) {
      const p = T.at[n], h = project(line, p); if (h.d < 60 || h.d > 200) continue;
      const w = T.find({ p, line, s: Math.max(0, h.s - 200), total, left: 400 }); if (!w) continue; found++;
      const m = measure(w.points).at(-1).s; assert.ok(m <= 1020 && w.to >= h.s - 200 && project(line, w.points.at(-1), w.to, 50).d <= 16, name);
      for (const q of w.points.slice(2)) assert.ok(T.at.some(a => a.x === q.x && a.y === q.y));
    }
  }
  assert.ok(found > 50, "찾은 길 " + found);
});
test("길 자료: 폐쇄 공고가 있는 곳의 산길은 없다", () => {
  const d = DATA.코스["황령산 2번"], to = flat(d.선[0]), temple = to([35.16358, 129.08734]); assert.match(d.뺀까닭, /폐쇄/);
  // 마하사(연제구 안) 둘레에는 찻길만 남는다. 뺀 뒤의 길이가 뺀 까닭과 맞는지는 만들기.mjs가 센다
  const near = d.점.filter(q => { const p = to(q); return Math.hypot(p.x - temple.x, p.y - temple.y) < 150; }); assert.ok(near.length < 60, "남은 점 " + near.length);
});

const bytes = (...b) => new DataView(Uint8Array.from(b).buffer);
test("심박 값을 읽는다: 8비트, 16비트, 안 닿음, 이상한 값", () => {
  assert.equal(parseHeart(bytes(0, 142)), 142); assert.equal(parseHeart(bytes(1, 0x96, 0)), 150); assert.equal(parseHeart(bytes(6, 120)), 120); assert.equal(parseHeart(bytes(16, 88, 1, 2)), 88);
  assert.equal(parseHeart(bytes(4, 120)), null); assert.equal(parseHeart(bytes(0, 0)), null); assert.equal(parseHeart(bytes(1, 90)), null); assert.equal(parseHeart(null), null);
});
function fake() { // 가짜 심박 기기
  const c = new EventTarget(); c.startNotifications = async () => {}; const d = new EventTarget(), s = { fail: 0, opens: 0 };
  d.gatt = { connected: false, connect: async () => { s.opens++; if (s.fail-- > 0) throw new Error("멀다"); d.gatt.connected = true; return { getPrimaryService: async () => ({ getCharacteristic: async () => c }) }; }, disconnect: () => { d.gatt.connected = false; d.dispatchEvent(new Event("gattserverdisconnected")); } };
  return { s, d, bluetooth: { requestDevice: async o => { s.ask = o; return d; } }, beat: n => { c.value = bytes(0, n); c.dispatchEvent(new Event("characteristicvaluechanged")); } };
}
test("심박 기기: 잇고, 끊기면 다시 잇고, 오래된 값은 쓰지 않는다", async () => {
  const f = fake(), seen = []; let t = 0; const w = new Watch({ bluetooth: f.bluetooth, now: () => t, wait: async () => {}, onState: s => seen.push(s) });
  assert.equal(await w.connect(), true); assert.deepEqual(f.s.ask.filters, [{ services: ["heart_rate"] }]); assert.equal(w.read(), null);
  f.beat(131); assert.equal(w.read(), 131); t = 11e3; assert.equal(w.read(), null, "10초 넘은 값");
  f.beat(140); f.s.fail = 2; f.d.gatt.disconnect(); assert.equal(w.read(), null, "끊기면 바로 모름"); await new Promise(r => setTimeout(r, 20));
  assert.equal(w.state, "연결됨"); assert.equal(f.s.opens, 4); f.beat(133); assert.equal(w.read(), 133);
  w.close(); await new Promise(r => setTimeout(r, 5)); assert.equal(f.s.opens, 4, "스스로 끊으면 다시 잇지 않는다"); assert.equal(w.read(), null);
});
test("심박 기기: 못 쓰는 브라우저와 고르기 취소", async () => {
  await assert.rejects(new Watch({ bluetooth: null }).connect(), /크롬/);
  assert.equal(await new Watch({ bluetooth: { requestDevice: async () => { throw Object.assign(new Error(), { name: "NotFoundError" }); } } }).connect(), false);
});
