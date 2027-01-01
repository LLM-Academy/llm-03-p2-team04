// AI에게 글과 그림을 함께 보여 주고 정해진 형식으로 답을 받는다
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { askApi, usesApi } from "../ai.mjs";

// 이 프로그램이 켜진 동안 쓴 양. API로 부를 때는 번만 센다
export const spent = { 번: 0, 읽음: 0, 씀: 0 };
const MODEL = "claude-opus-5-6";
// 답 형식의 이름은 영어만 되므로 한글 이름을 k0, k1...로 바꿔 보내고, 받은 답은 되돌린다
export function english(schema) {
  const ko = [], en = new Map(), key = k => { if (!en.has(k)) { en.set(k, "k" + ko.length); ko.push(k); } return en.get(k); };
  const go = s => s.type === "object" ? { ...s, properties: Object.fromEntries(Object.entries(s.properties).map(([k, v]) => [key(k), { ...go(v), description: k }])), required: s.required.map(key) } : s.type === "array" ? { ...s, items: go(s.items) } : s;
  const back = v => Array.isArray(v) ? v.map(back) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [ko[+k.slice(1)] ?? k, back(x)])) : v;
  return { schema: go(schema), back };
}
export async function ask(system, schema, text, images = [], timeout = 900000) {
  spent.번++; const e = english(schema), content = [...images.flatMap(([name, f]) => [{ type: "text", text: name }, { type: "image", source: { type: "base64", media_type: ({ ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg" })[path.extname(f).toLowerCase()] ?? "image/jpeg", data: fs.readFileSync(f).toString("base64") } }]), { type: "text", text }];
  return e.back(await (usesApi() ? askApi(system, e.schema, content, { timeout }) : askCode(system, e.schema, content, timeout)));
}
function askCode(system, schema, content, timeout) {
  // 도구를 모두 꺼서 AI는 답만 한다
  const args = ["-p", "--model", MODEL, "--tools", "", "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose", "--system-prompt", system, "--json-schema", JSON.stringify(schema)];
  return new Promise((ok, fail) => {
    const p = spawn("claude", args, { cwd: tmpdir(), windowsHide: true, stdio: ["pipe", "pipe", "ignore"] }), parts = []; let late = false;
    const timer = setTimeout(() => { late = true; p.kill(); }, timeout);
    p.on("error", e => { clearTimeout(timer); fail(new Error("AI를 부르지 못함: " + e.message)); }); p.stdin.on("error", () => {});
    p.stdout.on("data", d => parts.push(d));
    p.on("close", () => {
      clearTimeout(timer); let r;
      for (const l of Buffer.concat(parts).toString().split("\n")) { try { const x = JSON.parse(l); if (x.type === "result") r = x; } catch {} }
      if (r?.usage) { const u = r.usage; spent.읽음 += (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0); spent.씀 += u.output_tokens ?? 0; }
      if (r && !r.is_error && r.structured_output) return ok(r.structured_output);
      fail(new Error(late ? "AI가 시간 안에 답하지 않음" : "AI가 정해진 형식으로 답하지 않음: " + String(r?.result ?? r?.subtype ?? "답 없음").slice(0, 300)));
    });
    p.stdin.end(JSON.stringify({ type: "user", message: { role: "user", content } }) + "\n");
  });
}
