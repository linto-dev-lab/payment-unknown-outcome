// Provokes the double charge found in run 52733422745: the process is killed while its first write still waits in the database.
// Which of the two waiting writes goes first is up to the database, so one round can pass by luck. Run many rounds.
import { fork } from "node:child_process";
import { SERVICE, call, pool, sleep } from "./common.mjs";
const start = (file, conf) => new Promise((ok) => { const p = fork(file, [JSON.stringify(conf)], { stdio: ["ignore", "inherit", "inherit", "ipc"] }); p.once("message", () => ok(p)); });
const stop = (p) => new Promise((ok) => { p.once("exit", ok); p.kill("SIGKILL"); });
const db = pool(4); const conf = { mode: "record-before-same-number", timeout: 2000 };
const pay = () => { call(SERVICE, "/pay", { key: "1-1", order: 1 }).catch(() => {}); };
const until = async (sql, n) => { for (let i = 0; i < 200; i++) { if ((await db.query(sql)).rows[0].n >= n) return; await sleep(25); } throw new Error(`timed out: ${sql}`); };
const waiting = "SELECT count(*) AS n FROM pg_locks WHERE relation = 'payments'::regclass AND NOT granted";
await db.query("DROP TABLE IF EXISTS payments, net_charges");
await db.query("CREATE TABLE payments (key text PRIMARY KEY, order_id int NOT NULL, network_id uuid NOT NULL, status text NOT NULL)");
await db.query("CREATE TABLE net_charges (id uuid PRIMARY KEY, order_id int NOT NULL, status text NOT NULL)");
const network = await start("network.mjs", { seed: 1, late: 0, lost: 1, remember: true }); // charges are made, replies never arrive
const lock = await db.connect(); await lock.query("BEGIN"); await lock.query("LOCK TABLE payments IN SHARE MODE"); // reads pass, writes wait
let service = await start("service.mjs", conf); pay(); await until(waiting, 1); await stop(service);
service = await start("service.mjs", conf); pay(); await until(waiting, 2);
await lock.query("COMMIT"); lock.release();
await until("SELECT count(*) AS n FROM net_charges", 1); await stop(service);
service = await start("service.mjs", conf); pay(); await sleep(1000);
const { n } = (await db.query("SELECT count(*) AS n FROM net_charges WHERE status = 'charged'")).rows[0];
console.log(`charges for one order: ${n}`); await stop(service); await stop(network); await db.end(); process.exitCode = n === 1 ? 0 : 1;
