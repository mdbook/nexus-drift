# Sim Harness — Headless Runner, CLI, Export

**Source files:** `src/sim/runHeadless.ts`, `src/sim/cli.ts`, `src/sim/trace.ts`, `src/game/trace.ts`
**Tests:** `src/sim/__tests__/runHeadless.test.ts`, `src/sim/__tests__/trace.test.ts`
**Key invariants:** the harness is **observation, not simulation** — with tracing off it makes ZERO behavioral changes to `src/game/` sim logic; it never imports `persistence.ts` (localStorage, not Node-safe); the seed is **required** (never falls back to `Date.now()`) so runs are deterministic; export is plain `JSON.stringify(state)` + reload via the existing `migrateGameState` (no bespoke serializer); one-way dependency `src/sim → src/game` only (the trace **interface** lives in `src/game/trace.ts` so sim code can reference it without a back-edge).

The full design + phasing lives in [`docs/sim-harness-plan.md`](../sim-harness-plan.md). This shard documents **Phase 1** (the read-only core) and **Phase 2** (decision traces). Phase 3 (aggregation/viewer) is not yet built.

## What it is

A thin wrapper that runs the already-pure sim core off-screen and captures snapshots at chosen ticks. It reuses `createInitialGameState(seed)` + `advanceGame` (one call = one tick) + `computeDerived` — it adds observation, not simulation.

## Running it

```bash
npm run sim -- --seed 42 --ticks 200 --snapshot 50,100,200
npm run sim -- --seed 42 --ticks 5000 --every 500 --state --out run.json
```

Flags (parsed with Node's stdlib `util.parseArgs` — no CLI dependency):

| Flag                                   | Required | Meaning                                                                  |
| -------------------------------------- | -------- | ------------------------------------------------------------------------ |
| `--seed <n>`                           | yes      | RNG seed (integer). Determinism — always pass one.                       |
| `--ticks <n>`                          | yes      | Number of ticks to advance. Tick 0 is the initial state.                 |
| `--snapshot <csv>`                     | no       | Exact tick indices to capture, e.g. `50,100,200`.                        |
| `--every <n>`                          | no       | Also capture every N ticks. Unioned with `--snapshot`.                   |
| `--state`                              | no       | Include the full `GameState` per snapshot (heavy; default is off).       |
| `--trace`                              | no       | Capture autobuy + worker-target decision traces into `result.traces`.    |
| `--autobuy-master <all\|none\|custom>` | no       | Override `state.upgradeAutoMaster` on the initial state. Default: `all`. |
| `--out <path>`                         | no       | Write JSON to a file. Omit to write to stdout.                           |

If neither `--snapshot` nor `--every` is given, a single snapshot at the final tick is captured.

> **Note:** `npm run sim` prints npm's own lifecycle banner to stdout ahead of the JSON. For a clean machine-readable file use `--out <path>` — it writes only the JSON via `fs.writeFileSync`.

## Programmatic API — `runHeadless(opts)`

```ts
interface SimRunOpts {
  seed: number; // required — determinism
  ticks: number; // run-to-tick-N
  snapshotAt?: number[]; // exact tick indices (default: [ticks])
  snapshotEvery?: number; // OR/AND periodic capture
  include?: SnapshotChannel[]; // "state" | "derived" (default ["derived"])
  trace?: boolean; // attach a decision-trace collector (default off)
  autobuyMaster?: "all" | "none" | "custom"; // overrides state.upgradeAutoMaster (default "all")
}
interface SimSnapshot {
  tick: number;
  derived: DerivedState;
  state?: GameState;
}
interface SimRunResult {
  seed: number;
  ticks: number;
  schemaVersion: number;
  snapshots: SimSnapshot[];
}
```

`derived` (the `computeDerived` metrics surface — rates, defenseScore, threatScore, enemyCounts, colonyHealth, progression director, etc.) is always captured. `state` is opt-in via `include: ["derived", "state"]` because GameState arrays are heavy. Requested ticks are clamped to `[0, ticks]`, de-duped, and sorted.

**`autobuyMaster` default.** 4.0 Phase 1a made a _fresh_ `createInitialGameState` default `upgradeAutoMaster` to `"none"` (manual play, for new players). The harness exists to analyze the autonomous sim — including autobuy decisions — so `runHeadless` overrides that on its initial state and defaults `autobuyMaster` to `"all"`, restoring the pre-4.0 always-autobuying harness behavior. Pass `"none"` to analyze manual-only play, or `"custom"` to exercise per-upgrade opt-in flags (`state.upgradeAutoFlags`). This is a harness-only override — it never touches `src/game/factories.ts`'s fresh-save default.

## Export / reload

Export is plain `JSON.stringify(result)`. The only non-POJO in `GameState` is the `Rng` instance, which serializes as `{ "state": <n> }` — exactly the shape `migrateGameState` reads back (`raw.rng.state` → `Rng.fromState`). To reload a captured `state`, feed the parsed JSON to `migrateGameState`. This is the existing save/load path; the harness adds no serializer of its own.

## Decision traces (Phase 2)

The two decision systems the operator cares about — **autobuy** (upgrade auto-purchase) and **worker target-picking** ("pathfinding") — compute their choices transiently each tick and store nothing, so there is no snapshot to read. Phase 2 adds an **opt-in trace sink** that records _why_ each decision was made, with **zero behavior change when off**.

**How it threads.** `advanceGame(prev, ctx?: SimTraceCtx)` takes one optional sink and forwards it ONLY to the two steps that reach an instrumented fn — `stepWorkers` (→ `chooseWorkerTarget` / `chooseFleeDirectionTarget`) and `stepAutobuy`. Every other subsystem call is byte-identical. The sole production caller (`useGameLoop.ts`) passes nothing, so the game is unaffected. The trace only READS already-computed locals and pushes to the sink; it draws no `rng`, allocates nothing when `ctx` is undefined, and never reorders a step.

**Dependency direction.** The sink **interface** + record types live in `src/game/trace.ts` (so instrumented sim files can reference the type via an intra-`src/game` edge); the concrete **collector** lives in `src/sim/trace.ts`. The arrow stays one-way `src/sim → src/game` — `src/game` never imports from `src/sim`.

**Using it programmatically:**

```ts
const result = runHeadless({ seed: 42, ticks: 5000, trace: true });
result.traces?.autobuy; // AutobuyTraceRecord[]
result.traces?.workers; // WorkerTargetTraceRecord[]
```

Or attach a collector directly to `advanceGame`:

```ts
import { createTraceCollector } from "@/sim/trace";
const collector = createTraceCollector();
let s = createInitialGameState(42);
for (let i = 0; i < 5000; i++) s = advanceGame(s, collector);
const traces = collector.drain(); // { autobuy, workers }
```

**Record shapes** (from `src/game/trace.ts`):

```ts
type AutobuyTraceRecord = {
  tick: number;
  candidates: { key: UpgradeKey; weight: number }[];
  emergency: boolean; // true = came from the emergency-choice path (candidates is empty)
  chosenKey: UpgradeKey | null; // null on a no-purchase tick
};

type WorkerTargetTraceRecord = {
  tick: number;
  agentId: number;
  candidates: {
    nodeId: number;
    score: number;
    // "why" fields surfaced (not recomputed) from scoreWorkerNode:
    harvestBias: number;
    fearMod: number;
    spookedTicks: number;
    pathThreat: number;
    corruption: number;
  }[];
  chosenId: number | null;
  stickyHeld: boolean; // true = sticky retargeting held the current node over a better candidate
};
```

One `AutobuyTraceRecord` is emitted per autobuy tick (i.e. when the `AUTO_TICK` gate opens). One `WorkerTargetTraceRecord` is emitted per worker retarget — including flee-direction retargets, where `stickyHeld` is always `false`.

**Behavior-neutrality is proven, not assumed.** `src/sim/__tests__/trace.test.ts` runs a fixed seed with and without a collector and asserts the final `GameState`s (including the `Rng`) are deep-equal, alongside content tests for the autobuy and worker records.

## Neural worker env

A research harness for training a neural net to steer one worker (long-term goal: replace the hand-written worker AI). It lives in `src/sim/neural/`; the Python trainer and its quick start are in [`train/README.md`](../../train/README.md). Nothing here runs in the browser build.

- **Steering hook.** `advanceGame(state, trace?, controller?)` takes an optional `WorkerController` (`src/game/control.ts`), called once per tick for each active, healthy worker. A returned `SteerCommand` (`dx`, `dy` heading, `throttle` 0..1) moves that worker through `steerWorker` in `subsystems/movement.ts`; `null` leaves it on the scripted AI. See [workers.md](workers.md#external-steering-neural-worker-harness). The game loop never passes a controller.
- **`observe.ts`.** `observeWorker(state, agent, memory)` builds a fixed-length egocentric vector (`OBS_DIM`): 17 self features (HP, cargo, home offset, panic, defense-kit state, kind), the 8 nearest live enemies (offset, velocity, HP, whether it targets this worker, cloak, kind group) and the 6 nearest nodes (offset, HP, corruption, crew already there, kind). Positions are divided by `OBS_RANGE` (400) and clipped to ±1. Pure arithmetic, no rng.
- **`env.ts`.** `NeuralWorkerEnv` steers the lowest-id active worker of a kind (miner by default). `reset({ start?, seed?, kind?, actionRepeat = 4, episodeTicks = 6000, enemies = true })` starts from a snapshot or a fresh autobuy-on colony; `step([dx, dy, throttle])` holds the command for `actionRepeat` ticks. Reward (`REWARD`): +1 per full pack banked, +0.1 per pack picked up, minus damage as a share of max HP, -2 per death, -3 if corrupted, +0.5 per 400px closed on the current goal (the nearest node while the pack has room, home once it is full; skipped on the step the goal switches) and a small turn penalty. The goal shaping went in after the first PPO run learned to stand still on banking reward alone. A reboot's teleport home is charged back against the last live goal distance, so the shaping stays potential-based across deaths; without it, dying and walking out again earned reward and PPO learned to death-loop near home. `reset({ reward: { progress: 5 } })` (or `ppo.py --reward`) overrides individual weights per episode. The episode limit is a truncation, not a terminal. `enemies: false` wipes every enemy each tick (the calm curriculum stage). `stepScripted()` lets the scripted AI drive and labels what it did as an action, for behavior cloning.
- **`server.ts`.** JSON-lines bridge over stdin/stdout (`config`, `opts`, `reset`, `step`, `scripted`) hosting a batch of envs that auto-reset; `train/envs.py` runs several of these processes. `--listen <port>` (or `host:port`) is the network mode for sims on other machines: one stdio server process per TCP connection, pool snapshots sent inline as `poolLines` (a network client can not name files; `NEURAL_NO_POOL_FILES` enforces it in the children). The trainer reaches them with `--remote host:port`, one per process.
- **`snapshots.ts`.** Saves full `GameState`s from scripted headless runs at chosen ticks into a JSONL start pool, so episodes begin mid-game.
- **`policy.ts` / `eval.ts`.** `mlpAct` runs an exported `policy.json` (MLP actor plus observation normalizer) in TypeScript, returning the mean action or, for a discrete policy with an `actions` table, the argmax entry; `policyController` wraps it as a `WorkerController`. `eval.ts` plays each start state once with the policy and once with the scripted AI over the same ticks and prints packs banked, deaths and damage.

`src/sim/__tests__/neuralEnv.test.ts` covers a null-returning controller staying byte-identical to no controller, fixed-size deterministic observations, steering along the commanded heading, mining and banking for reward, goal-progress shaping (positive toward the nearest node, negative away, charged back when a death sends the worker home), steered flee speed matching the scripted evade speed, scripted action labels, and the TypeScript MLP forward pass (continuous and discrete argmax).

## Execution route

`src/sim/*` and `src/game/*` import each other via the `@/` → `src/` tsconfig path alias. `tsx` (devDependency) resolves that alias automatically from `tsconfig.json`, so `npm run sim` needs no extra wiring. `@types/node` is a devDependency so the CLI (`process`, `node:fs`, `node:util`) typechecks under `tsc --noEmit`. Node's native TS stripping is **not** enough — it does not resolve tsconfig `paths`.
