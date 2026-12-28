import { test } from "node:test";
import assert from "node:assert/strict";
import { askApi } from "./ai.mjs";

const schema = { type: "object", additionalProperties: false, required: ["a"], properties: { a: { type: "number" } } };
const fake = (r, seen = {}) => ({ beta: { messages: { create: async (body, more) => { Object.assign(seen, { body, more }); return r; } } } });
test("Claude API: 지시문, 형식, 문장을 보내고 답을 읽는다", async () => {
  const seen = {}, r = await askApi("지시", schema, "문장", { timeout: 5000, api: fake({ stop_reason: "end_turn", content: [{ type: "thinking", thinking: "" }, { type: "text", text: '{"a":1}' }] }, seen) });
  assert.deepEqual(r, { a: 1 }); assert.equal(seen.body.system, "지시"); assert.deepEqual(seen.body.output_config.format, { type: "json_schema", schema });
  assert.equal(seen.body.messages[0].content, "문장"); assert.equal(seen.body.tools, undefined); assert.equal(seen.more.timeout, 5000);
});
test("Claude API: 거절되거나 잘리거나 형식이 틀리면 실패로 본다", async () => {
  for (const stop_reason of ["refusal", "max_tokens", "schema_enforcement_failed"]) await assert.rejects(askApi("", schema, "", { api: fake({ stop_reason, content: [{ type: "text", text: '{"a":1}' }] }) }));
  for (const content of [[], [{ type: "text", text: "{" }]]) await assert.rejects(askApi("", schema, "", { api: fake({ stop_reason: "end_turn", content }) }));
});
