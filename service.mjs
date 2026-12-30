// The payment service. One row per idempotency key sent by the shop.
import { randomUUID } from "node:crypto";
import { NETWORK, SERVICE, call, pool, serve, sleep } from "./common.mjs";
const { mode, timeout } = JSON.parse(process.argv[2]);
const db = pool(20); const working = new Set();
const set = (key, status) => db.query("UPDATE payments SET status = $2 WHERE key = $1", [key, status]);
const net = (path, id, order) => call(NETWORK, path, { id, order }, timeout).catch(() => null);
const until = async (path, id, order) => { for (let wait = 50; ; wait = Math.min(wait * 2, 400)) { const r = await net(path, id, order); if (r) return r; await sleep(wait); } };

// What to do when no reply came
const resolve = {
  "say-failed": async () => "failed",
  "ask-then-fail": async (id, order) => ((await until("/inquiry", id, order)).status === "charged" ? "paid" : "failed"),
  "wait-ask-then-fail": async (id, order) => { await sleep(timeout); return (await until("/inquiry", id, order)).status === "charged" ? "paid" : "failed"; },
  "cancel": async (id, order) => { await until("/cancel", id, order); return "failed"; },
  "send-again-same-number": async (id, order) => ((await until("/charge", id, order)).status === "charged" ? "paid" : "failed"),
};
async function replies({ key, order }) {
  const id = randomUUID();
  const { rowCount } = await db.query("INSERT INTO payments (key, order_id, network_id, status) VALUES ($1, $2, $3, 'sending') ON CONFLICT DO NOTHING", [key, order, id]);
  if (!rowCount) return (await db.query("SELECT status FROM payments WHERE key = $1", [key])).rows[0];
  const r = await net("/charge", id, order);
  if (r) { const status = r.status === "charged" ? "paid" : "failed"; await set(key, status); return { status }; }
  if (mode === "say-failed") { await set(key, "failed"); return { status: "failed" }; }
  await set(key, "unknown");
  resolve[mode](id, order).then((status) => set(key, status));
  return { status: "unknown" };
}
// Where the number for the network lives when the process is killed
async function crash({ key, order }) {
  const saved = (await db.query("SELECT network_id, status FROM payments WHERE key = $1", [key])).rows[0];
  if (saved?.status === "paid") return { status: "paid" };
  if (working.has(key)) return { status: "unknown" };
  working.add(key);
  try {
    let id = randomUUID();
    if (mode !== "record-after") {
      await db.query("INSERT INTO payments (key, order_id, network_id, status) VALUES ($1, $2, $3, 'sending') ON CONFLICT DO NOTHING", [key, order, id]);
      // Read the number back after the write. A killed process may have written one that was not visible above.
      if (mode === "record-before-same-number") id = (await db.query("SELECT network_id FROM payments WHERE key = $1", [key])).rows[0].network_id;
    }
    await until("/charge", id, order);
    await db.query("INSERT INTO payments (key, order_id, network_id, status) VALUES ($1, $2, $3, 'paid') ON CONFLICT (key) DO UPDATE SET status = 'paid', network_id = $3", [key, order, id]);
    return { status: "paid" };
  } finally { working.delete(key); }
}
await serve(SERVICE, async (_path, body) => (mode.startsWith("record-") ? crash(body) : replies(body)));
process.send("ready");
