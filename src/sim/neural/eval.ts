/**
 * Compare a trained steering policy with the scripted AI on the same start states:
 * the same worker, the same ticks, once driven by each. Prints per-start and mean
 * packs banked, deaths and damage taken.
 *
 *   npx tsx src/sim/neural/eval.ts --policy train/runs/ppo1/policy.json --pool train/data/eval.jsonl --ticks 8000
 *   add --calm to wipe enemies (the curriculum's first stage)
 */
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { NeuralWorkerEnv, type StepInfo } from "@/sim/neural/env";
import { mlpAct, type PolicyWeights } from "@/sim/neural/policy";

const { values } = parseArgs({
  options: {
    policy: { type: "string" },
    pool: { type: "string" },
    ticks: { type: "string", default: "8000" },
    calm: { type: "boolean", default: false },
  },
});
if (!values.policy || !values.pool) {
  console.error("usage: eval.ts --policy <policy.json> --pool <starts.jsonl> [--ticks N] [--calm]");
  process.exit(2);
}
const weights = JSON.parse(readFileSync(values.policy, "utf8")) as PolicyWeights;
const starts = readFileSync(values.pool, "utf8")
  .split("\n")
  .filter((line) => line.trim());
const episodeTicks = Number(values.ticks);
const enemies = !values.calm;

type Totals = { banked: number; deaths: number; damage: number };
const add = (t: Totals, i: StepInfo) => {
  t.banked += i.banked;
  t.deaths += i.deaths;
  t.damage += i.damage;
};

function play(start: string, neural: boolean): Totals {
  const env = new NeuralWorkerEnv();
  let obs = env.reset({ start: JSON.parse(start), episodeTicks, enemies });
  const totals: Totals = { banked: 0, deaths: 0, damage: 0 };
  for (;;) {
    const r = neural ? env.step(mlpAct(weights, obs)) : env.stepScripted();
    add(totals, r.info);
    obs = r.obs;
    if (r.truncated || r.terminated) return totals;
  }
}

const sum = { scripted: { banked: 0, deaths: 0, damage: 0 }, neural: { banked: 0, deaths: 0, damage: 0 } };
const fmt = (t: Totals) => `banked ${t.banked.toFixed(2)} deaths ${t.deaths} damage ${t.damage.toFixed(2)}`;
starts.forEach((start, i) => {
  const s = play(start, false);
  const n = play(start, true);
  for (const k of ["banked", "deaths", "damage"] as const) {
    sum.scripted[k] += s[k];
    sum.neural[k] += n[k];
  }
  console.log(`start ${i}: scripted ${fmt(s)} | neural ${fmt(n)}`);
});
const mean = (t: Totals): Totals => ({
  banked: t.banked / starts.length,
  deaths: t.deaths / starts.length,
  damage: t.damage / starts.length,
});
console.log(`MEAN over ${starts.length} starts, ${episodeTicks} ticks, enemies ${enemies ? "on" : "off"}:`);
console.log(`  scripted ${fmt(mean(sum.scripted))}`);
console.log(`  neural   ${fmt(mean(sum.neural))}`);
