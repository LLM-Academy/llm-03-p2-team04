// 공개 사이트(bussan-trail.pages.dev)를 그대로 보여 주되, sound.js와 노래만 이 폴더 것으로 바꿔 끼운다. 사이트는 바뀌지 않는다.
// 켜기: node 미리보기.mjs → http://localhost:4180 (끄기: Ctrl+C)
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
const SITE = "https://bussan-trail.pages.dev", at = p => new URL(p, import.meta.url);
createServer(async (req, res) => {
  try {
    const path = new URL(req.url, "http://x").pathname, song = /^\/bgm\/([0-4])\.mp3$/.exec(path);
    if (path === "/sound.js") return res.writeHead(200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-store" }).end(readFileSync(at("sound.js")));
    if (song) {
      const buf = readFileSync(at(`bgm/${song[1]}.mp3`)), r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? ""), head = { "content-type": "audio/mpeg", "accept-ranges": "bytes" };
      if (!r || +r[1] >= buf.length) return res.writeHead(200, { ...head, "content-length": buf.length }).end(buf);
      const end = Math.min(r[2] ? +r[2] : buf.length - 1, buf.length - 1);
      return res.writeHead(206, { ...head, "content-length": end + 1 - +r[1], "content-range": `bytes ${r[1]}-${end}/${buf.length}` }).end(buf.subarray(+r[1], end + 1));
    }
    const body = []; for await (const c of req) body.push(c);
    const headers = {}; for (const k of ["content-type", "range", "accept"]) if (req.headers[k]) headers[k] = req.headers[k];
    const a = await fetch(SITE + req.url, { method: req.method, headers, body: body.length ? Buffer.concat(body) : undefined });
    const out = {}; for (const k of ["content-type", "content-range", "accept-ranges", "cache-control"]) if (a.headers.get(k)) out[k] = a.headers.get(k);
    res.writeHead(a.status, out).end(Buffer.from(await a.arrayBuffer()));
  } catch (e) { if (!res.headersSent) res.writeHead(502); res.end(String(e.message)); }
}).listen(+(process.env.PORT ?? 4180), "127.0.0.1", () => console.log("미리보기: http://localhost:4180/"));
