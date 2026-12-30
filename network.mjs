// The card network, with its own records. A request can wait on the way in, and a reply can be lost on the way out.
import { NETWORK, pool, rng, serve, sleep } from "./common.mjs";
const { seed, late, lost, remember } = JSON.parse(process.argv[2]);
const db = pool(20); const rand = rng(seed + 1000);
const act = {
  // The same number is charged once. A number that was cancelled is never charged.
  "/charge": async ({ id, order }) => {
    await db.query("INSERT INTO net_charges (id, order_id, status) VALUES ($1, $2, 'charged') ON CONFLICT (id) DO NOTHING", [id, order]);
    return (await db.query("SELECT status FROM net_charges WHERE id = $1", [id])).rows[0];
  },
  "/inquiry": async ({ id }) => (await db.query("SELECT status FROM net_charges WHERE id = $1", [id])).rows[0] ?? { status: "not found" },
  "/cancel": async ({ id, order }) => {
    if (remember) await db.query("INSERT INTO net_charges (id, order_id, status) VALUES ($1, $2, 'cancelled') ON CONFLICT (id) DO UPDATE SET status = 'cancelled'", [id, order]);
    else await db.query("UPDATE net_charges SET status = 'cancelled' WHERE id = $1", [id]);
    return { status: "cancelled" };
  },
};
await serve(NETWORK, async (path, body) => {
  const slow = rand() < late, drop = rand() < lost;
  await sleep(slow ? 250 + rand() * 500 : 1 + rand() * 20);
  const reply = await act[path](body);
  if (!drop) return reply;
});
process.send("ready");
