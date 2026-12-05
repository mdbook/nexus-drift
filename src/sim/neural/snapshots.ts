/**
 * Build a pool of realistic start states for the neural-worker env: run the scripted
 * colony headless and save the full GameState at chosen ticks, one JSON per line.
 * Episodes then start mid-game without re-simulating hours from tick 0.
 *
 *   npx tsx src/sim/neural/snapshots.ts --seeds 1-10 --at 3000,15000,40000,80000 --out train/data/pool-a.jsonl
 */
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { parseArgs } from "node:util";
import { runHeadless } from "@/sim/runHeadless";

const { values } = parseArgs({
  options: {
    seeds: { type: "string" },
    at: { type: "string" },
    out: { type: "string" },
  },
});
if (!values.seeds || !values.at || !values.out) {
  console.error("usage: snapshots.ts --seeds <a-b> --at <t1,t2,...> --out <file.jsonl>");
  process.exit(2);
}
const [lo, hi = lo] = values.seeds.split("-").map(Number);
const at = values.at.split(",").map(Number);
const ticks = Math.max(...at);
mkdirSync(dirname(values.out), { recursive: true });
writeFileSync(values.out, "");
for (let seed = lo; seed <= hi; seed++) {
  const result = runHeadless({ seed, ticks, snapshotAt: at, include: ["state"] });
  for (const snap of result.snapshots) appendFileSync(values.out, JSON.stringify(snap.state) + "\n");
  console.error(`seed ${seed}: ${result.snapshots.length} snapshots`);
}
