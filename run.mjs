import { fork } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import { SERVICE, call, pool, rng, sleep } from "./common.mjs";
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const seed = Number(arg("seed", 1)), orders = Number(arg("orders", 20000)), kills = Number(arg("kills", 100)), only = arg("only", "all");
const start = (file, conf) => new Promise((ok, ng) => { const p = fork(file, [JSON.stringify(conf)], { stdio: ["ignore", "inherit", "inherit", "ipc"] }); p.once("message", () => ok(p)); p.once("error", ng); });
const stop = (p) => new Promise((ok) => { p.once("exit", ok); p.kill("SIGKILL"); });
const db = pool(4);
const reset = async () => {
  await db.query("DROP TABLE IF EXISTS payments, net_charges");
  await db.query("CREATE TABLE payments (key text PRIMARY KEY, order_id int NOT NULL, network_id uuid NOT NULL, status text NOT NULL)");
  await db.query("CREATE TABLE net_charges (id uuid PRIMARY KEY, order_id int NOT NULL, status text NOT NULL)");
};
// The shop. The same payment keeps its key. The customer pays again, with a new key, only after being told it failed.
const buy = async (order) => {
  for (let n = 1; ; n++) {
    const key = `${order}-${n}`;
    for (;;) {
      const r = await call(SERVICE, "/pay", { key, order }).catch(() => null);
      if (r?.status === "paid") return n;
      if (r?.status === "failed") break;
      await sleep(50);
    }
  }
};
const count = async (sql) => (await db.query(`SELECT count(*) AS n FROM (${sql}) q`)).rows[0].n;
const audit = async () => ({
  ordersChargedTwice: await count("SELECT 1 FROM net_charges WHERE status = 'charged' GROUP BY order_id HAVING count(*) > 1"),
  paidButNotCharged: await count("SELECT 1 FROM payments p LEFT JOIN net_charges c ON c.id = p.network_id AND c.status = 'charged' WHERE p.status = 'paid' AND c.id IS NULL"),
  // What a comparison with the network's statement finds, number by number
  onStatementButNotPaidHere: await count("SELECT 1 FROM net_charges c LEFT JOIN payments p ON p.network_id = c.id WHERE c.status = 'charged' AND p.status IS DISTINCT FROM 'paid'"),
  stillUnknown: await count("SELECT 1 FROM payments WHERE status IN ('unknown', 'sending')"),
});
const out = { seed, orders, kills, version: (await db.query("SELECT version()")).rows[0].version, node: process.version, cpu: os.cpus()[0].model, cores: os.cpus().length, arch: os.arch(), replies: [], crash: [] };

if (only !== "crash") for (const [mode, remember] of [["say-failed", true], ["ask-then-fail", true], ["wait-ask-then-fail", true], ["cancel", false], ["cancel", true], ["send-again-same-number", true]]) {
  await reset(); const t0 = Date.now();
  const network = await start("network.mjs", { seed, late: 0.02, lost: 0.01, remember }); const service = await start("service.mjs", { mode, timeout: 200 });
  let next = 0, paidAgain = 0;
  // Warm up both processes, then forget it, so that a slow start is not mistaken for a missing reply
  await Promise.all(Array.from({ length: 100 }, async (_, i) => { for (let k = 0; k < 20; k++) await buy(-(i * 20 + k + 1)); }));
  await sleep(1500); await db.query("TRUNCATE payments, net_charges");
  await Promise.all(Array.from({ length: 100 }, async () => { while (next < orders) if ((await buy(++next)) > 1) paidAgain++; }));
  await sleep(1500); // everything still on the way has arrived
  out.replies.push({ mode: mode === "cancel" ? `cancel, network ${remember ? "remembers" : "forgets"} unknown numbers` : mode, orders, paidAgain, ...(await audit()), seconds: Math.round((Date.now() - t0) / 1000) });
  console.log(out.replies.at(-1)); await stop(service); await stop(network);
}
if (only !== "replies") for (const mode of ["record-after", "record-before-new-number", "record-before-same-number"]) {
  await reset(); const rand = rng(seed); let next = 0, done = false, killed = 0;
  const network = await start("network.mjs", { seed, late: 0, lost: 0, remember: true }); let service = await start("service.mjs", { mode, timeout: 2000 });
  const shop = Promise.all(Array.from({ length: 20 }, async () => { while (!done) await buy(++next); }));
  for (let i = 0; i < kills; i++) { await sleep(100 + rand() * 200); await stop(service); killed++; service = await start("service.mjs", { mode, timeout: 2000 }); }
  done = true; await shop; await sleep(300);
  out.crash.push({ mode, killed, orders: next, ...(await audit()) });
  console.log(out.crash.at(-1)); await stop(service); await stop(network);
}
await db.end(); mkdirSync("results", { recursive: true }); writeFileSync(arg("out", "results/local.json"), JSON.stringify(out, null, 2));
