import { readFileSync, readdirSync } from "node:fs";
const dir = process.argv[2]; const all = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(`${dir}/${f}`)));
const table = (part, cols) => {
  const by = new Map(); for (const r of all) for (const x of r[part]) by.set(x.mode, [...(by.get(x.mode) ?? []), x]);
  console.log(`\n## ${part}\n\n| design | runs | ${cols.join(" | ")} | charged twice, each run |\n| --- | --- | ${cols.map(() => "---:").join(" | ")} | --- |`);
  for (const [m, xs] of by) console.log(`| ${m} | ${xs.length} | ${cols.map((c) => xs.reduce((a, x) => a + x[c], 0).toLocaleString("en")).join(" | ")} | ${xs.map((x) => x.ordersChargedTwice).join(", ")} |`);
};
console.log("# Totals of all runs");
table("replies", ["orders", "paidAgain", "ordersChargedTwice", "paidButNotCharged", "onStatementButNotPaidHere", "stillUnknown"]);
table("crash", ["killed", "orders", "ordersChargedTwice", "paidButNotCharged", "onStatementButNotPaidHere", "stillUnknown"]);
console.log(`\nMachines: ${[...new Set(all.map((r) => `${r.cpu}, ${r.cores} cores, Node.js ${r.node}, ${r.version.split(" on ")[0]}`))].join("; ")}`);
