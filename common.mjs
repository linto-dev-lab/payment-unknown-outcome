import http from "node:http";
import pg from "pg";
pg.types.setTypeParser(20, Number);
const base = Number(process.env.PORT_BASE ?? 57001);
export const NETWORK = base, SERVICE = base + 1;
export const pool = (max = 20) => {
  const p = new pg.Pool({ connectionString: process.env.PG_URL ?? "postgres://postgres@127.0.0.1:55434/postgres", max });
  p.on("error", () => {});
  return p;
};
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const agent = new http.Agent({ keepAlive: true, maxSockets: Infinity });
// Resolves to the reply, or rejects on a broken connection. With a timeout it resolves to null: no reply came.
export const call = (port, path, body, timeout) => new Promise((ok, ng) => {
  const data = JSON.stringify(body);
  const req = http.request({ port, host: "127.0.0.1", path, method: "POST", agent, headers: { "content-type": "application/json", "content-length": Buffer.byteLength(data) } }, (res) => {
    let s = ""; res.on("data", (c) => (s += c)); res.on("end", () => { clearTimeout(t); try { ok(JSON.parse(s)); } catch (e) { ng(e); } }); res.on("error", ng);
  });
  let t; if (timeout) t = setTimeout(() => { ok(null); req.destroy(); }, timeout);
  req.on("error", (e) => { clearTimeout(t); ng(e); });
  req.end(data);
});
export const serve = (port, handle) => new Promise((ok) => {
  const s = http.createServer((req, res) => {
    let b = ""; req.on("data", (c) => (b += c));
    req.on("end", async () => {
      try { const r = await handle(req.url, JSON.parse(b)); if (r !== undefined && !res.destroyed) res.end(JSON.stringify(r)); }
      catch (e) { console.error(req.url, e.message); res.statusCode = 500; res.end("{}"); }
    });
  });
  s.keepAliveTimeout = 60000; s.listen(port, "127.0.0.1", ok);
});
