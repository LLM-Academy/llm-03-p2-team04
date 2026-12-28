import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Coach, makeLegs, project } from "./coach.mjs";
import { toLine, Tracker, Recorder, startAt, flat } from "./위치.mjs";
const C = JSON.parse(readFileSync(new URL("../../앱/코스선.json", import.meta.url), "utf8"));
const n = C.되돌아올구간, legs = makeLegs(C.구간, n, true), until = legs.at(-1).to / 2, { to, line } = toLine(C.선, true, until);
const from = q => [C.선[0][0] + q.y / 111320, C.선[0][1] + q.x / (111320 * Math.cos(C.선[0][0] * Math.PI / 180))];
const at = s => { const i = Math.max(1, line.findIndex(q => q.s >= s)), a = line[i - 1], b = line[i], k = (s - a.s) / (b.s - a.s || 1); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; };
let seed = 7; const shake = m => ((seed = seed * 16807 % 2147483647) / 2147483647 - 0.5) * 2 * m;

test("코스선.json의 선과 구간표가 맞는다", () => {
  assert.ok(Math.abs(line.at(-1).s - legs.at(-1).to) < 1); assert.equal(C.구간.at(n - 1).place, "관음사 근처");
  assert.ok(C.구간.every((s, i) => s.no === i + 1 && s.up >= Math.max(0, s.rise - 10)));
});
test("흔들리는 실제 같은 위치로 끝까지 걷고, 벗어나면 알린다", () => {
  const run = stray => {
    const c = new Coach({ legs, line }), k = new Tracker(to); let s = 0, side = 0, out = false;
    for (let t = 0; t < 3 * 3600 && c.mode !== "끝"; t += 5) {
      if (stray && s > 700 && !out) { side += 6; if (c.off && side > 70) out = true; } else if (side > 0) side -= 5; else s += 6;
      const p = at(Math.min(s, line.at(-1).s)); const [lat, lon] = from({ x: p.x + side * 0.7 + shake(6), y: p.y - side * 0.7 + shake(6) });
      k.add({ lat, lon, acc: 12, t }); c.step(k.read(t));
    }
    return c.log.map(e => e.type);
  };
  const calm = run(false); assert.equal(calm.at(-1), "완주"); assert.ok(!calm.some(x => /이탈|멈춤|흐림/.test(x)), String(calm));
  const off = run(true); assert.ok(off.indexOf("이탈") >= 0 && off.indexOf("복귀") > off.indexOf("이탈"), String(off)); assert.equal(off.at(-1), "완주");
});
test("가만히 있으면 흔들려도 멈춘 것으로 본다", () => {
  const c = new Coach({ legs, line }), k = new Tracker(to), p = at(300); c.s = 300;
  for (let t = 0; t < 400; t += 5) { const [lat, lon] = from({ x: p.x + shake(2), y: p.y + shake(2) }); k.add({ lat, lon, acc: 10, t }); c.step(k.read(t)); }
  assert.ok(c.log.some(e => e.type === "오래 멈춤"));
});
test("위치가 끊기면 오래된 값을 지금 위치로 쓰지 않는다", () => {
  const k = new Tracker(to); assert.equal(k.read(0), null); k.add({ lat: C.선[0][0], lon: C.선[0][1], acc: 5, t: 0 });
  assert.equal(k.read(20).acc, 5); assert.equal(k.read(31).acc, Infinity);
});
test("들머리에서 멀면 시작하지 않는다", () => {
  assert.ok(startAt(line, { ...at(10), acc: 10 }, true).near); assert.ok(!startAt(line, { x: 5000, y: 0, acc: 10 }, true).near); assert.ok(!startAt(line, { ...at(10), acc: 200 }, true).near);
});
test("걸은 길을 연습 코스로 만든다", () => {
  const r = new Recorder(), o = [35.1, 129]; for (let i = 0; i < 40; i++) r.add({ lat: o[0] + i * 5 / 111320, lon: o[1], acc: i === 9 ? 60 : 8 });
  assert.ok(Math.abs(r.m - 195) < 6); assert.ok(r.points.length < 41); assert.equal(r.add({ lat: r.points.at(-1)[0], lon: o[1], acc: 5 }), false);
  assert.ok(Math.abs(toLine(r.points, true).line.at(-1).s - r.m * 2) < 1);
});
test("묻는 동안 도착점을 지나쳐도 이탈이 아니라 완주다", () => {
  const c = new Coach({ legs, line }), end = line.at(-1); c.s = end.s - 60; c.t = 0; c.out = []; c.ask("직접 부름", "");
  for (let t = 5; t <= 55; t += 5) c.step({ t, ...at(Math.min(end.s, end.s - 60 + t * 2)), y: end.y - Math.max(0, t - 30) * 4, acc: 10, hr: null, v: 1 });
  c.reply("ok"); c.step({ t: 60, x: end.x, y: end.y - 120, acc: 10, hr: null, v: 1 });
  assert.equal(c.log.at(-1).type, "완주"); assert.ok(!c.log.some(e => e.type === "이탈"));
});
