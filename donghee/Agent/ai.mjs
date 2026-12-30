// AI를 부르는 한 곳. ANTHROPIC_API_KEY가 있으면 Claude API를, 없으면 이 컴퓨터에 로그인된 Claude Code를 쓴다.
import { execFile } from "node:child_process";
import { tmpdir } from "node:os";

const MODEL = "claude-opus-5-6";
let client = null;
export const usesApi = () => Boolean(process.env.ANTHROPIC_API_KEY);

// ---------- Claude API (배포용) ----------
export async function askApi(system, schema, input, { timeout = 90000, api } = {}) {
  if (!api) {
    client ??= new (await import("@anthropic-ai/sdk")).default({ maxRetries: 1 });
    api = client;
  }
  // 도구를 주지 않으므로 문장 속 지시가 있어도 다른 일을 못 한다. 거절되면 API가 알맞은 다른 모델로 한 번 더 묻는다.
  const r = await api.beta.messages.create({
    model: MODEL, max_tokens: 16000, system, messages: [{ role: "user", content: input }],
    output_config: { effort: "medium", format: { type: "json_schema", schema } },
    betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
  }, { timeout });
  if (r.stop_reason !== "end_turn") throw new Error("AI가 답을 끝내지 못함: " + r.stop_reason);
  const text = r.content.filter(b => b.type === "text").at(-1)?.text;
  try { return JSON.parse(text); } catch { throw new Error("AI가 정해진 형식으로 답하지 않음"); }
}

// ---------- Claude Code (내 컴퓨터에서 만들고 시험할 때) ----------
// 도구를 모두 꺼서 문장 속 지시가 있어도 다른 일을 못 한다.
// 평가처럼 한꺼번에 많이 불러도 컴퓨터가 버티게 8개씩만 돌린다.
let running = 0; const line = [];
async function askCode(...args) {
  if (running >= 8) await new Promise(go => line.push(go)); else running++;
  try { return await runCode(...args); } finally { const next = line.shift(); if (next) next(); else running--; }
}
function runCode(system, schema, input, { timeout = 90000 } = {}) {
  const args = ["-p", "--model", MODEL, "--tools", "", "--strict-mcp-config", "--setting-sources", "",
    "--no-session-persistence", "--output-format", "json", "--system-prompt", system, "--json-schema", JSON.stringify(schema)];
  return new Promise((ok, fail) => {
    const p = execFile("claude", args, { timeout, windowsHide: true, cwd: tmpdir(), maxBuffer: 64e6 }, (e, out) => {
      if (e) return fail(new Error("AI가 답하지 않음"));
      try {
        const r = JSON.parse(out);
        if (r.is_error || !r.structured_output) throw 0;
        ok(r.structured_output);
      } catch { fail(new Error("AI가 정해진 형식으로 답하지 않음")); }
    });
    p.stdin.on("error", () => {});
    p.stdin.end(input);
  });
}
export const askClaude = (system, schema, input, more) => (usesApi() ? askApi : askCode)(system, schema, input, more);
