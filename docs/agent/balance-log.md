# Balance Log

Operator audit trail for hands-off balance changes: every constant changed, the
audit finding that justified it, and the BEFORE/AFTER sim-harness measurement
that validates it. Measurements come from `npm run sim` (see `src/sim/cli.ts`),
seeded and deterministic. Ticks run at ~30/s (240000 ticks ≈ 133 min, 900000 ≈
8.3 h). Autobuy master = `all` (harness default), fresh `createInitialGameState`.

---

## 4.1 — Tier-0 economy deadlock unblock (balance)

### The deadlock (verified against code, then reproduced in the harness)

A fresh colony was permanently pinned at Tier 0. Self-reinforcing loop:

- `WORKER_SLOT_UNLOCK_RESOURCE_COSTS` folds a **flux + cores** surcharge into the
  miner/drill/bot **level-3 and level-6** purchases (via `nextUpgradeCost` in
  `utils.ts`).
- flux/cores only drop from enemies gated `minTier >= 1` (corruptors, brutes,
  phantoms, …).
- Tier never advances: director `score` topped out ~41, but Tier 1 required
  `score >= tiersPerScore = 60`. So only mites/wisps spawned → no corruptors →
  **no flux/cores ever** → miner/drill frozen at L2, bot at L0 → income starved
  → score can't climb → tier can't advance. Closed loop.
- Auto-prestige was independently unreachable (`goldGate = 60000` ≈ 83 h).

**BEFORE (baseline, seeds 1 & 7, 240000 ticks / 133 min):**

| metric @ 133 min          | seed 1    | seed 7    |
| ------------------------- | --------- | --------- |
| tier                      | 0         | 0         |
| score                     | 41.7      | 41.7      |
| total upgrades            | 14        | 14        |
| miner / drill / bot level | 2 / 2 / 0 | 2 / 2 / 0 |
| flux / cores              | 0 / 0     | 0 / 0     |
| prestige                  | 0         | 0         |
| ore (unused)              | 19941     | 19881     |

Miner and drill are hard-frozen at exactly L2 (the level→3 flux/cores wall); bot
never leaves L0. flux/cores are 0 for the entire run. ore/gems/energy pile up
unused. This reproduces the audit exactly.

### Changes

#### 1. [LINCHPIN] `WORKER_SLOT_UNLOCK_RESOURCE_COSTS` — redenominate flux+cores → gold+ore

`balance.ts`. `{3: {flux:18, cores:4}, 6: {flux:55, cores:14}}` →
`{3: {gold:80, ore:150}, 6: {gold:500, ore:900}}`.

- **Why:** this is THE unblock. The surcharge is applied only at the two
  slot-unlock rungs (miner/drill/bot L3 and L6) by `nextUpgradeCost`, but it was
  denominated in resources a Tier-0 colony can never earn. Redenominating to
  gold+ore (earnable from tick 1, and ore was piling up unused so it also gets a
  real early sink) keeps the "deliberate, weighty slot-unlock spend" intent while
  making it payable. The surcharge already lands only on the slot-unlock levels,
  so no relocation of the layer was needed — only the denomination was wrong.
- **AFTER:** miner/drill immediately climb past L2 (miner reaches L4–5 by ~10 min,
  L16–19 by end); bot reaches L1. flux/cores start flowing once tier advances
  (see below). See combined AFTER table.

#### 2. `PROGRESSION.tiersPerScore` 60 → 28

`balance.ts`.

- **Why:** at 60, score topped ~41 and Tier 1 (score ≥ 60) was unreachable even
  with the economy unblocked, so the `minTier >= 1` gates (corruptors → flux/cores,
  scouts, raiders, turret) never opened. 28 lands Tier 1 on the unblocked curve.
- **Tuning note (judgment call):** the audit suggested ~28 targeting Tier 1 in
  15–25 min. Harness measurement of the unblocked curve put Tier 1 at ~36–40 min
  at 28. A more aggressive **20** did hit Tier 1 at ~23 min (inside the target
  window) — but over an 8.3 h run it escalated the higher tiers fast enough that
  autobuy's defense investment lagged the wave curve and **seed 1 income-collapse
  stalled** (total upgrades frozen at 58 from ~166 min, gold pinned at 0 as
  harassed miners stopped earning). At 28 both seeds stay healthy for the full
  8.3 h (hp mostly 87–100, upgrades keep climbing to 200+). Since "progression
  doesn't stall" is the core acceptance criterion, the anti-stall 28 wins over
  the faster-gate 20. Tier 1 at ~36–40 min still beats "never."

**Tier-1 timing AFTER (tiersPerScore = 28), score crossing 28:**

| seed | tier @30 min   | tier @60 min   | ~Tier-1 crossing |
| ---- | -------------- | -------------- | ---------------- |
| 1    | 0 (score 24.3) | 1 (score 43.9) | ~36–40 min       |
| 7    | 0 (score 24.3) | 1 (score 43.9) | ~36–40 min       |
| 3    | 0 (score 24.3) | 1 (score 43.9) | ~36–40 min       |
| 5    | 0 (score 24.3) | 1 (score 43.9) | ~36–40 min       |

#### 3. `PRESTIGE.goldGate` 60000 → 10000

`balance.ts`.

- **Why:** the 60k gate predates the 4.0 income cuts and put auto-prestige ~83 h
  out of reach. Lowered per the audit. gemsGate (380) left unchanged — gems accrue
  fast (thousands within the hour), so gold stays the binding _resource_ gate.
- **Measurement caveat:** see #4. goldGate alone did **not** make prestige fire —
  the harness proved a different constant was the true blocker.

#### 4. `PRESTIGE.maxEnemies` 3 → 12 (companion to #3; data-driven addition)

`balance.ts`.

- **Why (harness finding, not in the original fix list):** after lowering goldGate
  to 10000, prestige _still never fired_ across 8.3 h/seed — even with gold at
  20k–24k and gems at 60k+. The auto-prestige branch also requires
  `enemies.length < maxEnemies`, and at Tier 5 the field never falls below ~4
  enemies (enemyCap runs ~24, constant waves). So **maxEnemies = 3, not goldGate,
  was the real prestige blocker.** Raised to 12: the field must clear to under
  half the Tier-5 cap — a genuine dominance lull, not a constant reset — while
  making prestige actually attainable. This is a pure gate constant (no logic
  touched); the autobuy trigger code in `autobuy.ts` is unchanged.
- **BEFORE:** first prestige = NEVER (goldGate=10000, maxEnemies=3), seeds 1 & 7,
  900000 ticks / 8.3 h — despite gold peaking >20k and gems >60k.
- **AFTER:** first prestige fires and the loop becomes live and repeatable:

| seed | first prestige   | prestige count @500 min |
| ---- | ---------------- | ----------------------- |
| 1    | ~333 min (5.5 h) | 55                      |
| 7    | ~350 min (5.8 h) | 52                      |

First auto-prestige at ~5.5 h is a ~15× improvement over the old ~83 h and lands
in a reasonable multi-hour window. (Endgame churns further prestiges every few
minutes once dominant; the combo bonus caps at `ECONOMY.comboMax = 9.9` so the
extra prestiges self-limit their benefit. Making the autobuy _stop_ prestiging
once combo is maxed would be a logic change — out of scope for this data slice.)

#### 5. `data.ts` `turret.minTier` 3 → 2

- **Why:** the turret is the primary fixed perimeter weapon; Tier-3 gating left an
  unblocked colony without a static gun until deep into the run. Tier 2 keeps it
  off the Tier-0/1 opening but available as real pressure arrives.
- **AFTER:** turrets appear in autobuy builds by ~Tier 2 (tur1 by ~60 min, tur3 by
  ~120 min across all four seeds); colony hp holds 87–100 through the mid/late game.

#### 6. `WORKER_SLOTS_BY_LEVEL` — 2nd slot 22 → 10, 3rd slot 42 → 22

`balance.ts` (array shortened accordingly; still AND-gated by
`WORKER_SLOTS_BY_UPGRADE` = upgrade L3 / L6).

- **Why:** the old L22/L42 sector-level gates (paired with the now-fixed flux/cores
  freeze) kept mining single-worker for hours. Pulling them in lets a 2nd
  miner/runner/drone land in the first ~30–40 min and a 3rd around the first
  prestige window, so mining output scales with the unblocked economy.
- **AFTER:** miner upgrade level reaches L16 by ~90 min / L19 by ~133 min across
  seeds (was frozen at L2), reflecting multi-worker mining feeding the curve.

### Combined AFTER (tiersPerScore=28, all changes; 240000 ticks / 133 min)

| metric @133 min     | seed 1     | seed 3     | seed 5     | seed 7     |
| ------------------- | ---------- | ---------- | ---------- | ---------- |
| tier                | 5          | 5          | 5          | 5          |
| score               | 177.1      | 190.9      | 185.4      | 181.5      |
| total upgrades      | 76         | 82         | 79         | 78         |
| miner / drill / bot | 19 / 8 / 1 | 19 / 8 / 1 | 19 / 8 / 0 | 19 / 8 / 1 |
| flux (flowing)      | ~199       | ~200       | ~200       | ~163       |
| cores               | 4          | 2          | 2          | 2          |
| colony hp           | 97         | 100        | 100        | 93         |

Tier 0 → Tier 5, ~14 → ~76–82 upgrades, flux/cores flowing (corruptors and elite
enemies now spawn), miner/drill unfrozen, colony healthy. Deadlock broken on
every seed measured.

### Deliberately left for the follow-up (operator-action / resource-sink slice)

- **ore / gems / energy remain largely vestigial.** This slice gives _ore_ a small
  early sink (the redenominated slot-unlock surcharge, #1), but gems and energy
  still pile up with no meaningful drain, and ore still accumulates into the
  thousands mid/late game. Adding real multi-resource sinks for ore/gems/energy is
  the separate operator-action-economy design change and was intentionally NOT
  done here — this slice is scoped to the deadlock unblock + safe gate loosening.
- **Endgame prestige churn** (see #4) — gating the autobuy from re-prestiging once
  the combo bonus is maxed is a logic change, deferred.
- **Autobuy defense/offense weighting** — the reason the aggressive tiersPerScore=20
  stalled one seed is that autobuy under-invested in defense as tiers escalated;
  that decision code was left untouched (logic), and the tier curve was tuned
  conservatively (28) to stay within its comfort zone instead.

---

## 4.4.0 — Operator-action energy economy + gem upgrade sinks

Picks up the "operator-action / resource-sink slice" flagged as deferred above:
the two dead resources (energy, gems) now matter, and the player's **manual**
operator actions become real decisions. Idle/autobuy play is untouched.

### Energy — manual operator actions cost energy (GENEROUS tuning)

New constants in `OPERATOR_ACTIONS` (`balance.ts`):

| constant           | value | meaning                                                     |
| ------------------ | ----- | ----------------------------------------------------------- |
| `nudgeWorkerCost`  | 1     | energy per worker nudge (`suggestWorkerToNode`)             |
| `markThreatCost`   | 1     | energy per threat mark (`suggestDefensePriority`)           |
| `sendHomeCost`     | 1     | energy per send-home (`suggestWorkerHome`)                  |
| `leadDrainPerTick` | 0.25  | energy/tick while drag-to-lead is held (`stepLeadDrain`)    |
| `startingEnergy`   | 25    | fresh-colony reserve so the first actions are never refused |

Insufficient energy REFUSES the action (helper returns false → the existing
no-op cue now reads "Not enough energy …"). The drag drain auto-releases the
lead at 0 (energy floored, never negative).

Also bumped **`ECONOMY.rates.energyBase` 0.03 → 0.15** (income was too low to
support generous manual play — a fresh colony even started at 0 energy). This is
the only change on the headless/economy path; every operator-action deduction
lives on the UI path (`interactions.ts`) or is gated on the UI-only
`state.leadPoint` (`stepLeadDrain`), so headless/replay stays trace-neutral.

**GENEROUS validation (harness, `npm run sim`):**

- Passive energy income at baseline (0 reactors/shields, full city) is now
  `energyBase = 0.15/s` ≈ **9/min**, before reactors (+15/min each) and combat
  kills (~3/min early) add more. At tick rate 33 ms ≈ 30.3 ticks/s.
- seed 1, autobuy=all, no manual actions: energy = **33.9 @ 1 min → 118.5 @ 10
  min → 334.6 @ 30 min** (starts at the 25 reserve, climbs steadily — never
  starved). seed 7 long run: **1086 @ 1.1 h → 55 944 @ 5.5 h** (idle/autobuy
  spends none).
- Cost of a **normal** manual cadence (say ~4–6 deliberate actions/min ×1 energy
  = 4–6/min) sits **well under** the ~9–12/min income → net-positive; even a busy
  ~12 actions/min is ~neutral, buffered by the 25 reserve. A **spam** burst
  (2–3 clicks/s = 120–180/min) drains the 25 reserve in ~10–15 s, then the wall
  (refusal) rate-limits it until income recovers. Exactly the operator's ask:
  normal play never nags, only spam hits a wall.
- Drag-to-lead held continuously costs 0.25/tick ≈ **7.5/min** — under passive
  income, so a lull-time drag is roughly free, but combined with nudge-spam it
  accelerates depletion and auto-releases at 0.

### Gems — real upgrade sink

Gems piled unused (income outruns the only sink, prestige `gemsGate = 380`).
Added a `GEM_UPGRADE_COST` base (scaled by each upgrade's growth factor like any
cost key) to three high-value mid/late upgrades in `data.ts`:

| upgrade         | gems @ L0 | note                                      |
| --------------- | --------- | ----------------------------------------- |
| reactor         | 15        | thematic — the energy producer costs gems |
| arsenal         | 12        |                                           |
| missileLauncher | 18        |                                           |

**Progression / deadlock unaffected (harness, seed 7, autobuy=all, 600 000
ticks / 5.5 h):** reactor/arsenal/missile all still bought freely
(**React 12 / Ars 12 / Miss 11** by 5.5 h, level 59), and gems still pile to
**~21 500** despite the sink — so gems became a meaningful recurring SPEND, not a
gate. Prestige gates (`goldGate`/`gemsGate`) untouched; gems stay far above
`gemsGate`. The Tier-0 deadlock fix is intact (fresh saves keep progressing).

### Trace-neutrality

- Energy deductions for nudge/mark/send-home are in the UI-called helpers in
  `interactions.ts` — never on the `advanceGame` tick, never in a headless run.
- The drag drain (`stepLeadDrain`, wired into `advanceGame` before `stepWorkers`)
  is gated on `state.leadPoint`, which is written ONLY by the UI pointer handlers
  → strict no-op headless (draws no rng, touches no trace/emit).
- `trace.test.ts` (traced == untraced) and `runHeadless` same-seed determinism
  stay byte-identical; no `recordWorkerTarget`/`recordAutobuy`/autobuy change; no
  rng added. All four gates green, 319 tests (was 310; +9 for the new economy).

---

## 4.5.1 — Operator actions made FREE (action-energy economy removed)

**Reversal of the 4.4.0 "Energy — manual operator actions cost energy" slice
above** (operator decision). The action-energy economy fought hands-on play: the
action-energy _was_ the mined `energy` resource, refilled only by mining energy
nodes / purging enemies (no passive regen beyond `energyBase`), so dragging
workers around — which pulls them off mining — starved the very resource it spent.
The operator hit zero constantly, which both **refused** actions and produced a
**lead-marker flicker** (at 0 energy `stepLeadDrain` cleared `state.leadPoint`
every tick while the held pointer re-stamped it). Fix: make operator actions free,
which also dissolves the flicker at the source (no drain → energy never floors →
`leadPoint` never auto-cleared).

**Removed:**

- The per-action energy cost/refusal in `interactions.ts` — `suggestWorkerToNode`
  (`nudgeWorkerCost`), `suggestDefensePriority` (`markThreatCost`),
  `suggestWorkerHome` (`sendHomeCost`). They now fail only for their real reasons
  (no eligible worker / no live enemy / fleeing worker), never for energy.
- `stepLeadDrain` (`movement.ts`) and its `advanceGame` call — deleted entirely.
  A held lead no longer drains energy and is never auto-released; only the real
  pointer-up (`clearLeadPoint`) clears it.
- The whole `OPERATOR_ACTIONS` object (`nudgeWorkerCost` / `markThreatCost` /
  `sendHomeCost` / `leadDrainPerTick` / `startingEnergy`) from `balance.ts`. The
  fresh-colony energy seed (25) is now an inline literal in
  `createInitialGameState`, matching the other mined-resource seeds.
- The "Not enough energy …" refusal cues in `App.tsx` (kept the real
  "No free worker …" / "Target lost …" / "can't be recalled" cues).

**Kept:** the `energy` resource itself (nodes, mining, HUD, city-integrity
production scaling), the leech enemy energy drain
(`ENEMY_SPECIAL.leech.energyDrainPerTick`, `combat.ts`), combat energy rewards,
the `energyBase = 0.15` income rate, and the 4.4.0 **gem** upgrade sinks
(`GEM_UPGRADE_COST` — unrelated). No prestige/gate change.

**Sink-less note:** with operator spending gone, no **player-controlled** sink for
energy remains — it accumulates unless a leech enemy drains it. Acceptable by
operator decision (like gems pre-4.4.0); a future energy sink can be added.

**Trace-neutrality:** all removed logic was UI-path only (`interactions.ts` /
UI-only `state.leadPoint`), never on the headless/replay tick, so this is a strict
no-op there — no rng, no trace change. `trace.test.ts` and `runHeadless` stay
byte-identical. Tests: removed the 4.4.0 energy-cost/refusal tests, added
free-action + anti-flicker tests (see [operations.md](operations.md) for counts).

---

## 4.8.0: Faster opening (first 20 minutes)

**Finding (play test on 4.5.1, then the harness):** 17 minutes into a fresh run
the colony was still Tier 0 with no defenses, earning about 1 gold/s, while
1.8K ore sat unused. Autobuy made 4 purchases in the first 5 minutes and then
one every 4 to 5 minutes. The next miner level (L6, the second slot-unlock step)
cost 564 gold + 900 ore, so the miner parked at L5 for over half an hour while
the cheaper drill levels drained the gold.

### Changes

All in `balance.ts` unless noted. Chosen so the lift is front-loaded: a flat
income add and cheaper early steps, no change to growth factors, tier
thresholds, enemy tuning or autobuy logic.

| constant                                        | before | after                 |
| ----------------------------------------------- | ------ | --------------------- |
| `ECONOMY.rates.goldBase`                        | 0.18   | 0.45                  |
| `WORKER_SLOT_UNLOCK_RESOURCE_COSTS[3].gold`     | 80     | 40 (ore 150 kept)     |
| `WORKER_SLOT_UNLOCK_RESOURCE_COSTS[6].gold`     | 500    | 120 (ore 900 kept)    |
| `UPGRADES.drill.baseCost` (gold)                | 170    | 110                   |
| `ORE_UPGRADE_COST.drill` (new; `data.ts` drill) | no ore | 120 ore, drill growth |

- **goldBase** is a flat add (+0.27 gold/s before multipliers): +150% of the
  base rate on tick 1, about +7% of the passive gold rate at miner 19 / drill 8.
- **Slot-unlock gold** was the wall that parked the miner at L5. The ore share is
  unchanged, so the step is still a real spend, in the resource that was idle.
- **Drill ore share** gives ore a recurring sink (the 4.1 entry above flagged ore
  as vestigial). Ore now runs short around minute 10 instead of never.

Also fixed in `data.ts`: the miner / drill / bot `effectText` still said extra
workers unlock at sector 22 / 42 and cost flux + cores. Real gates are sector
10 / 22 (`WORKER_SLOTS_BY_LEVEL`) and gold + ore (4.1).

### BEFORE / AFTER, first 40 minutes

`npm run sim -- --seed N --ticks 72728 --every 9091 --state`, autobuy = all.
Seeds 1, 7 and 3 gave the same upgrade counts and tier at every checkpoint
(after the change seed 3 was one upgrade ahead at three checkpoints), so one column each.

| minute | upgrades before | upgrades after | tier before | tier after | gold/s before | gold/s after |
| ------ | --------------- | -------------- | ----------- | ---------- | ------------- | ------------ |
| 5      | 4               | 5              | 0           | 0          | 0.75          | 1.1          |
| 10     | 6               | 8              | 0           | 0          | 1.0           | 1.5          |
| 15     | 7               | 12             | 0           | 0          | 1.0           | 2.0          |
| 20     | 8               | 15             | 0           | 1          | 1.1           | 2.3          |
| 30     | 10              | 20             | 0           | 1          | 1.25          | 2.4          |
| 40     | 12              | 24             | 1           | 2          | 1.3           | 2.4          |

Score at 15 min: 17.6 before, 26.5 after (Tier 1 is 28), so Tier 1 lands at
about minute 16 instead of about minute 37. Unused ore at 15 min: ~1.7K before,
~1.45K after, and it dips under 160 at minute 10. Miner level at 15 min: 5
before, 10 after.

### Late-game check, 133 minutes

`--ticks 240000 --every 27273`, seeds 1 / 7 / 3.

| metric                  | before (1 / 7 / 3) | after (1 / 7 / 3) |
| ----------------------- | ------------------ | ----------------- |
| tier @ 45 min           | 1 / 1 / 1          | 2 / 2 / 2         |
| tier @ 75 min           | 2 / 2 / 2          | 4 / 4 / 4         |
| first checkpoint Tier 5 | 120 min            | 90 min            |
| upgrades @ 120 min      | 68 / 65 / 71       | 93 / 91 / 93      |
| score @ 120 min         | 161 / 154 / 168    | 216 / 210 / 215   |
| turrets @ 120 min       | 3 / 3 / 3          | 4 / 4 / 4         |
| colony hp @ 120 min     | 100 / 71 / 100     | 96 / 100 / 92     |

The whole curve moves about 30 minutes earlier, which is the dead Tier-0 stretch
that was removed. Tier 2 to Tier 5 takes about 45 minutes both before and after,
so the later tiers keep their pace. Colony hp stays between 75 and 100 from
minute 30 on.

### Stall check, 8.3 hours

`--ticks 900000 --every 109092`, seeds 1 and 7. The 4.1 entry rejected a faster
tier curve because one seed stalled from about minute 166, so this is the run
that matters.

| metric                 | seed 1            | seed 7            |
| ---------------------- | ----------------- | ----------------- |
| upgrades @ 2 / 4 / 8 h | 93 / 149 / 200    | 91 / 156 / 201    |
| gold/s @ 2 / 4 / 8 h   | 3.7 / 4.0 / 41    | 3.3 / 3.9 / 38    |
| colony hp, hourly      | 88 to 100         | 84 to 100         |
| first prestige         | between 5 and 6 h | between 5 and 6 h |
| prestige count @ 8 h   | 49                | 51                |

No stall: upgrades climb at every hourly checkpoint and gold never pins at 0.
First prestige stays in the same 5 to 6 hour window the 4.1 entry measured
(about 333 and 350 min), so the earlier start does not pull the prestige loop in.

## 4.11.0: Hauling

Workers carry what they mine and bank it at their home pad
([workers.md](workers.md), Hauling). Half of the gold, ore, gems and energy
income moved onto that cargo (`ECONOMY.passiveShare` 0.5). The goal for the
numbers: same pace as 4.8.0, with the hauled half exposed to play.

**Starting point:** on 4.10.1 mined nodes were about 2% of income (231 units
mined in 40 minutes against roughly 10K ore of passive income), so carrying only
the old node payouts changed nothing measurable.

### Rejected first cut: bigger node yields

`MINING.yield` raised to gold 150 / ore 150 / gems 15 / energy 11, paid into the
packs as the node is worked, times the combo. Two failures:

- **Seed luck.** Which node kinds spawn near the workers decided the run. At 40
  minutes seeds 1 / 3 / 7 had 28 / 24 / 21 upgrades, and seed 7 never reached
  Tier 2 while about 8K ore sat unused. Gold is the bottleneck and seed 7 hauled
  almost none.
- **Late runaway.** Node payouts scale with mining damage (miner and drill
  levels), foundry and the combo, which was harmless at 2% of income. At 120
  minutes seed 1 hauled 68 gold/s against 1.9 passive and had 147 upgrades
  (4.8.0: 93).

### Shipped

| constant                   | value                                          |
| -------------------------- | ---------------------------------------------- |
| `ECONOMY.passiveShare`     | 0.5                                            |
| `HAULING.capacity`         | miner 24, runner 32, drone 24 mining ticks     |
| `HAULING.loadShare`        | gold 0.026, ore 0.078, gems 0.026, energy 0.03 |
| `HAULING.critBonusTicks`   | 2                                              |
| `WORKER_AI.haulNeedWeight` | 0.45                                           |
| `MINING.yield`             | removed                                        |

- **Packs follow the income rate.** One mining tick loads
  `hauled target rate * tick seconds / (crew * loadShare[kind])`, times foundry,
  event yield and node corruption. `loadShare` is the share of crew time spent
  loading that resource, measured as banked cargo over target (so cargo lost to
  downed workers is priced in). The four shares add up to 0.16: a worker spends
  most of its time walking, fleeing and hauling.
- **The combo multiplies critical hauls only** (a bonus of 2 ticks of load). On
  every pack it would have been +75% hauled income at minute 30 (combo 1.75) and
  +450% at minute 120 (combo 5.5).
- **Haul need** steers node choice toward the resource whose hauled income is
  furthest behind its target. This is what removed the seed spread.

### Result, first 40 minutes

`npm run sim -- --seed N --ticks 72728 --every 9091 --state`, autobuy = all,
seeds 1, 3, 7, 11, 23, 42, 5 and 99.

| minute | upgrades 4.8.0 | upgrades 4.11.0, average | range    |
| ------ | -------------- | ------------------------ | -------- |
| 5      | 5              | 5.4                      | 4 to 6   |
| 10     | 8              | 7.6                      | 6 to 9   |
| 15     | 12             | 11.2                     | 7 to 14  |
| 20     | 15             | 13.8                     | 9 to 16  |
| 30     | 20             | 19.1                     | 17 to 21 |
| 40     | 24             | 22.8                     | 22 to 24 |

Tier 1 by minute 20 on 7 of 8 seeds (seed 23 at minute 25), Tier 2 by minute 40
on 4 of 8 (4.8.0: minute 20 and minute 40). Banked cargo over target is about
1.0 in the first 20 minutes and 0.5 to 0.6 from minute 20 to 60, when more
enemies mean more fleeing and lost packs; it is back to 0.75 to 1.1 by minute 80
(measured with gold `loadShare` 0.028 and 6 bonus ticks). Colony hp at the 5
minute checkpoints ranges from 21 to 100 (4.8.0, seeds 1 / 7: 53 to 99).

### Stall check, 8.3 hours

`--ticks 900000 --every 54546`, seeds 1 / 7, the same run as the 4.8.0 entry.

| metric                  | 4.8.0 (1 / 7)                  | 4.11.0 (1 / 7)                               |
| ----------------------- | ------------------------------ | -------------------------------------------- |
| upgrades @ 2 / 4 / 8 h  | 93 / 149 / 200, 91 / 156 / 201 | 91 / 161 / 213, 87 / 159 / 212               |
| Tier 5 checkpoint       | 90 min                         | 90 min                                       |
| colony hp, 30 min steps | 84 to 100                      | 79 to 100 after one 31 at minute 30 (seed 1) |
| first prestige          | between 5 and 6 h              | just before 5 h                              |
| prestige count @ 8 h    | 49 / 51                        | 74 / 68                                      |

No stall: upgrades climb at every checkpoint and gold never pins at 0. The late
game still runs a little ahead of 4.8.0 (about 6% more upgrades at 8 hours, the
first prestige roughly half an hour sooner and the prestige loop about 40%
faster after that). Hauled gold over the passive rate, in a 60 second window,
swings between 0.1 and 7 and sits near 2 to 4 around hour 4 to 5: foundry
levels (+5% each) and critical hauls at combo 8 to 9.9.

The crit bonus was tuned on this run, with gold `loadShare` 0.027 for the first two rows:

| `critBonusTicks`    | upgrades @ 8 h | first prestige    | prestige count @ 8 h | upgrades @ 40 min (average) |
| ------------------- | -------------- | ----------------- | -------------------- | --------------------------- |
| 6                   | 233 / 225      | between 4 and 5 h | 85 / 78              | 23.1                        |
| 4                   | 222 / 221      | just before 5 h   | 65 / 75              | 21.5 (6 seeds)              |
| 2, gold share 0.026 | 213 / 212      | just before 5 h   | 74 / 68              | 22.8                        |

Fewer bonus ticks cost early pace, so the gold share went from 0.027 to 0.026
(slightly bigger gold packs) to put minute 40 back at 22 to 24. If the late
game needs to come down further, the next lever is foundry on packs.

`stats.mined` now counts units loaded, so "Mine 1,000 total resources" lands at
about 8 minutes and the 10,000 one at about 50 minutes (they were hours away).

## 4.12.0: Tar Sprayer

First worker-defense upgrade ([workers.md](workers.md), Worker Defense
Upgrades). A fleeing worker drops a tar patch; enemies inside it move at 0.62
speed at level 1, down to 0.34 at level 8. The goal for the numbers: workers
and the colony take fewer bad hits, and the pace of a run does not move.

40 minute runs with autobuy on All, 8 seeds (1, 3, 5, 7, 11, 23, 42, 99).
"Core upgrades" leaves tar levels out so the pace compares with 4.11.0.

| cut                                  | core upgrades @ 40 min | tar levels @ 40 min | colony hp @ 40 min, average (worst seed) |
| ------------------------------------ | ---------------------- | ------------------- | ---------------------------------------- |
| 4.11.0                               | 22.8 (22 to 24)        | none                | 79 (21)                                  |
| 160 gold + 300 ore                   | 20.8 (19 to 22)        | 3.5                 | 82 (68)                                  |
| 400 ore + 60 energy                  | 22.9                   | 4.0                 | 84 (44)                                  |
| same, tar left out of the tier score | 23.8 (21 to 26)        | 4.1                 | 86 (56)                                  |

- **Gold cost rejected.** Autobuy takes the cheapest tile, so a gold-priced tar
  ate two core upgrades by minute 40. Ore sits at about 8,000 and energy at
  about 450 unspent at minute 40 on 4.11.0, so tar is paid in those. It is the
  first thing a player can spend energy on (`ENERGY_UPGRADE_COST`).
- **Out of the director score.** Counted like any other upgrade, each tar level
  adds about 1.7 score and Tier 2 came about 5 minutes sooner. With more
  worker-defense upgrades planned that would move the whole tier curve, so the
  keys in `WORKER_DEFENSE_KEYS` are left out of `totalUpgrades` and
  `weightedUpgradeScore`. Tar still counts in `defenseScore` (0.6 per level).
- **Result.** The lowest colony hp any seed shows at a 5 minute checkpoint goes
  from 21 to 50 (per seed: 31, 50, 21, 63, 57, 50, 68, 59 before; 62, 66, 57,
  50, 61, 64, 68, 56 after). Units mined by minute 40 go from 9,181 to 9,790,
  about 7% more, because workers spend less time running and rebooting; that
  is where the extra core upgrade comes from.

**8.3 hour check** (seeds 1 / 7, autobuy All; tar is at level 8 by hour 2 on both):

| metric                      | 4.11.0 (1 / 7)                 | 4.12.0 (1 / 7)                 |
| --------------------------- | ------------------------------ | ------------------------------ |
| core upgrades @ 2 / 4 / 8 h | 91 / 161 / 213, 87 / 159 / 212 | 97 / 160 / 215, 93 / 159 / 216 |
| Tier 5 checkpoint           | 90 min                         | 90 min                         |
| lowest colony hp, any step  | 31 / 85                        | 80 / 68                        |
| first prestige              | just before 5 h                | just before 5 h                |
| prestige count @ 8 h        | 74 / 68                        | 64 / 71                        |

No stall: upgrades climb at every checkpoint and gold never pins at 0. Hours 1
to 2 run about 7% ahead on core upgrades (seed 7 reaches Tier 3 by minute 60,
where 4.11.0 was still on Tier 2), and the two versions are level again by
hour 4. If the first two hours need to come back, raise the tar cost or its
`minTier`; do not touch `HAULING.loadShare`.

## 4.13.0: Dodge Jets

Second worker-defense upgrade ([workers.md](workers.md), Worker Defense
Upgrades). When a hit is about to land and the jets are ready, it misses, and
so does every other hit for a short window. The goal for the numbers: fewer
workers knocked out, and the pace of a run does not move.

`stats.workersLost` is new in this release so the sim can count that directly.
Losses swing a lot from seed to seed (21 to 52 in 40 minutes on the same
build), so these runs use 16 seeds (1, 3, 5, 7, 11, 23, 42, 99, 2, 4, 6, 8,
13, 17, 31, 64), 40 minutes, autobuy on All. "Tar only" is this build with
Dodge Jets locked.

| cut                                   | core upgrades @ 40 min | dodge level @ 40 min | workers lost by 40 min | lost, minutes 20 to 40 | units mined |
| ------------------------------------- | ---------------------- | -------------------- | ---------------------- | ---------------------- | ----------- |
| tar only                              | 24.3                   | none                 | 33.0                   | 17.9                   | 9,793       |
| window 30 +6, cooldown 360 -20 (ship) | 23.8                   | 5.2                  | 30.1                   | 15.2                   | 9,117       |

- **First cut did nothing, and why.** With a 24 +4 tick window and a 420 -24
  cooldown, 8 seeds showed 36 workers lost against 33 without the upgrade. Two
  causes. A worker that dodged at its node stayed there: an undamaged worker
  holds its node against one or two enemies, and a miss leaves no damage flag,
  so the window ran out while it stood still. `stepWorkers` now treats a
  dodging worker as off its node, so it bolts. And the window was short:
  counted over four 40 minute runs, 9% to 17% of the hits on workers missed.
  The shipped numbers give 3 missed hits per dodge at level 1 and about 6 at
  level 8.
- **Result.** About 9% fewer workers lost by minute 40, about 15% fewer in
  minutes 20 to 40 once the upgrade is owned. The paired difference over the
  16 seeds is 2.9 fewer with a standard error of 2.2, so read it as a modest
  help, not a large one. Colony hp at minute 40 is level (86.7 to 85.6
  average, worst seed 56 to 67).
- **What it costs the run.** Autobuy has dodge at level 5 by minute 40, which
  takes the ore bank at that point from about 6,200 down to about 850 and gems
  from about 630 to about 230. Core upgrades are half a level behind (miner
  14.4 to 14.1, arsenal 0.3 to 0.1) and units mined are 7% lower. Pace stays
  inside the 22 to 24 band this log has used since 4.8.0.
- **Cost.** 500 ore + 40 gems, growth 1.3, Tier 1, 8 levels. No gold, for the
  same reason as tar. Like tar it is in `WORKER_DEFENSE_KEYS`, so it stays out
  of the director score and counts 0.6 per level in `defenseScore`.

**8.3 hour check** (seeds 1 / 7, autobuy All; dodge is at level 7 by hour 1 and level 8 by hour 2 on both):

| metric                          | 4.12.0 (1 / 7)                           | 4.13.0 (1 / 7)                           |
| ------------------------------- | ---------------------------------------- | ---------------------------------------- |
| core upgrades @ 1 / 2 / 4 / 8 h | 31 / 97 / 160 / 215, 44 / 93 / 159 / 216 | 32 / 97 / 165 / 215, 30 / 91 / 159 / 216 |
| lowest colony hp, any step      | 80 / 68                                  | 90 / 79                                  |
| first prestige                  | just before 5 h                          | just before 5 h                          |
| prestige count @ 8 h            | 64 / 71                                  | 71 / 66                                  |
| workers lost @ 8 h              | not counted                              | 64 / 77                                  |

No stall: upgrades climb at every checkpoint and core upgrades at 8 hours are
the same on both seeds. Seed 7 no longer runs ahead in the first hour (Tier 2
at minute 60, where 4.12.0 had reached Tier 3). If dodge needs to be stronger
later, lengthen `windowPerLevel`; if it drags the first hour, raise its cost.

## 4.14.0: Pack Shield

Third worker-defense upgrade ([workers.md](workers.md), Worker Defense
Upgrades). Each worker carries one charge per level; a charge soaks one whole
hit and refills when the worker unloads at its pad. Same goal as dodge: fewer
workers knocked out, pace unchanged. Same 16 seeds, 40 minutes, autobuy on All.
The baseline is 4.13.0 (tar + dodge).

| cut                                           | core upgrades @ 40 min | shield level @ 40 min | workers lost by 40 min | lost, minutes 20 to 40 | units mined |
| --------------------------------------------- | ---------------------- | --------------------- | ---------------------- | ---------------------- | ----------- |
| 4.13.0                                        | 23.8                   | none                  | 30.1                   | 15.1                   | 9,117       |
| soak only                                     | 23.5                   | 4.8                   | 31.2                   | not kept               | not kept    |
| soak, dodge and pop ignore body blocking      | 24.1                   | 4.8                   | 28.8                   | 13.8                   | 8,998       |
| the same, and the worker runs for its pad     | 23.2                   | 4.9                   | 32.7                   | not kept               | 8,673       |
| the same, and the pop shoves attackers (ship) | 23.6                   | 5.1                   | 26.7                   | 11.8                   | 9,018       |

- **Soaking hits alone did nothing, and why.** A temporary chase log (one
  record per run of contact between a worker and its attackers, six seeds, 942
  chases, 179 of them fatal) showed where workers go down. Every one is fleeing
  at the time, almost all to mites, in one unbroken chase of about 180 ticks and 12
  landed hits. `WORKER_BLOCKING` cuts a worker to 0.69 speed with one enemy
  touching and to 0.38 with two. A drone flees at about 0.98 px per tick, so
  0.68 when touched; a mite closes at 0.62 to 0.67 plus its strafe. A touched
  worker cannot open the gap, and a soaked or dodged hit only moves the next
  one back: in fatal chases a dodge or a pop broke contact before the next hit
  5% of the time.
- **Ignoring body blocking for the window was not enough.** Blocking reaches
  39 px and a mite sits about 18 px away, so a 24 tick window at full speed
  gains about 9 px. 28.8 lost against 30.1, inside the noise (paired
  difference 1.2 fewer, standard error 2.0). The change is kept because it is
  what lets the shove below work, and it applies to Dodge Jets as well.
- **Running for the pad made it worse.** Pointing the worker at its home pad
  for the window cut the share of workers going down at the map edge from 53%
  to 12%, and total losses went up (32.7, and 31.1 with the shove added).
  Workers got run down in the open instead, often after running through the
  enemies that were between them and home. Dropped.
- **The shove works.** A pop moves every enemy in contact out to 64 px.
  Contact is then broken before the next hit in 88% of pops in fatal chases
  and 97% in the rest. 26.7 lost by minute 40 (11% fewer), 11.8 in minutes 20
  to 40 (22% fewer). The paired difference over the 16 seeds is 3.4 fewer with
  a standard error of 2.1. A 90 px shove was no better (27.3).
- **What it costs the run.** Autobuy has the shield at level 5 by minute 40.
  The flux bank goes from 201 (its soft cap) to about 110, ore from about 850
  to about 640. Core upgrades are 0.2 behind and units mined 1% lower. Colony
  hp at minute 40 is 88.3 against 85.6 (worst seed 62 against 67).
- **Cost.** 200 ore + 40 flux, growth 1.3, Tier 1, 6 levels. Flux because it
  sits at its cap from Tier 1 on with nothing else to buy; dodge already
  drains ore and gems. In `WORKER_DEFENSE_KEYS`, so it stays out of the
  director score.
- **Still open: the map edge.** About 60% of knocked out workers go down
  within 30 px of an edge (108 of 179 before the shove; with it, 73 of 155
  are still right on the edge). Evasion steers away from the enemy and nothing else, the worker
  reaches the edge, and it is pinned there moving about 0.3 px per tick. The
  shield buys it one more escape per charge and it runs into the same edge
  again. That is a change to plain evasion, not to an upgrade, and it would
  lower losses for a colony with no worker gear too, so it is left for its own
  release.

**8.3 hour check** (seeds 1 / 7, autobuy All; the shield is at level 6 by hour 1 on both):

| metric                          | 4.13.0 (1 / 7)                           | 4.14.0 (1 / 7)                            |
| ------------------------------- | ---------------------------------------- | ----------------------------------------- |
| core upgrades @ 1 / 2 / 4 / 8 h | 32 / 97 / 165 / 215, 30 / 91 / 159 / 216 | 29 / 94 / 166 / 218, 44 / 106 / 172 / 224 |
| lowest colony hp, any step      | 90 / 79                                  | 68 / 92                                   |
| first prestige                  | just before 5 h                          | just before 5 h / 4.5 h                   |
| prestige count @ 8 h            | 71 / 66                                  | 64 / 62                                   |
| workers lost @ 8 h              | 64 / 77                                  | 40 / 29                                   |

No stall: upgrades climb at every checkpoint. Over a long run the shield does
far more than the 40 minute numbers show, because it is maxed for seven of the
eight hours: workers lost drops by about half. Core upgrades at 8 hours are 1%
and 4% ahead. Seed 7 runs ahead in the first hour again (Tier 3 at minute 60,
as it did in 4.12.0); seed 1 does not. If the shield needs to be weaker, cut
`chargesPerLevel` or `maxLevel` before touching `knockback`: a shove shorter
than the blocking reach (39 px) stops working at all.

## 4.15.0: Edge push

Not an upgrade: a change to plain worker evasion ([workers.md](workers.md),
Evasion). The 4.14.0 chase logs showed about 60% of knocked out workers going
down within 30 px of a map edge. Evasion summed "away from each enemy" and
nothing else, so a chased worker ran until the clamp stopped it and was pinned
there. Two candidate fixes were put behind temporary knobs and run on the same
16 seeds, 40 minutes, autobuy on All, against 4.14.0:

- **Wall push.** Each of the four edges pushes the fleeing worker back in with
  `k * (1 / gap - 1 / buffer)`, zero beyond the buffer. Same scale as the threat
  terms, which are about 1 / distance.
- **Home pull.** A flat pull toward the worker's home pad for every fleeing
  worker (hauling already does this for workers with a well-filled pack, at
  0.02).

| cut                              | workers lost by 40 min | paired difference (standard error) | seeds better | core upgrades @ 40 min | units mined | colony hp @ 40 min (worst seed) |
| -------------------------------- | ---------------------- | ---------------------------------- | ------------ | ---------------------- | ----------- | ------------------------------- |
| 4.14.0                           | 26.7                   |                                    |              | 23.6                   | 9,018       | 88.3 (62)                       |
| wall push 1, buffer 80           | 22.4                   | 4.3 fewer (2.1)                    | 10 of 16     | 23.8                   | 8,715       | 90.1 (36)                       |
| wall push 2.5, buffer 80         | 18.6                   | 8.1 fewer (2.0)                    | 15 of 16     | 23.2                   | 8,291       | 88.9 (59)                       |
| wall push 4, buffer 80           | 21.0                   | 5.7 fewer (2.1)                    | 13 of 16     | 24.2                   | 9,270       | 84.2 (23)                       |
| wall push 7, buffer 80           | 20.2                   | 6.5 fewer (1.5)                    | 14 of 16     | 23.0                   | 8,904       | 93.4 (75)                       |
| wall push 4, buffer 50           | 20.8                   | 5.9 fewer (2.2)                    | 10 of 16     | 24.2                   | 8,980       | 95.1 (82)                       |
| wall push 2.5, buffer 140 (ship) | 18.2                   | 8.5 fewer (1.8)                    | 14 of 16     | 23.9                   | 8,738       | 95.3 (84)                       |
| home pull 0.03                   | 35.4                   | 8.7 more (3.0)                     | 4 of 16      | 23.5                   | 7,367       | 92.9 (69)                       |
| home pull 0.03, wall push 1      | 33.2                   | 6.6 more (2.4)                     | 4 of 16      | 22.6                   | 7,101       | 91.5 (45)                       |
| home pull 0.06, wall push 2.5    | 125.5                  | 98.8 more (7.2)                    | 0 of 16      | 23.2                   | 7,180       | 71.6 (18)                       |

- **The wall push works at every strength tried.** All six cuts land between
  18 and 22 lost, against 26.7. Past 2.5 a stronger push does not help: the
  worker is thrown back toward what is chasing it. A wider buffer at the same
  strength is slightly better and has the best worst-seed colony hp, so 2.5 at
  140 px ships: 18.2 lost, 32% fewer.
- **The home pull makes it worse, as it did in 4.14.0.** Workers run through
  the enemies between them and the pad, and mine less because they spend the
  time walking home. Dropped for good.
- **Pace.** Core upgrades at minute 40 are 23.9 against 23.6, inside the 22 to
  24 target. Units mined moves between 8,300 and 9,300 across the wall-push
  cuts with no trend, which is seed noise.
- Shipped as `WORKER_AI.edgePush` 2.5 and `WORKER_AI.edgeBuffer` 140. The
  shipped code reproduces the "ship" row exactly.

**8.3 hour check** (seeds 1 / 7, autobuy All):

| metric                          | 4.14.0 (1 / 7)                            | 4.15.0 (1 / 7)                           |
| ------------------------------- | ----------------------------------------- | ---------------------------------------- |
| core upgrades @ 1 / 2 / 4 / 8 h | 29 / 94 / 166 / 218, 44 / 106 / 172 / 224 | 33 / 92 / 166 / 217, 30 / 92 / 158 / 212 |
| lowest colony hp, any step      | 68 / 92                                   | 56 / 88                                  |
| first prestige                  | just before 5 h / 4.5 h                   | just before 5 h / just before 5 h        |
| prestige count @ 8 h            | 64 / 62                                   | 68 / 62                                  |
| workers lost @ 8 h              | 40 / 29                                   | 33 / 36                                  |

No stall: upgrades climb at every half hour checkpoint on both seeds. Seed 1
is level with 4.14.0. Seed 7 ends 5% behind it, but 4.14.0's seed 7 was the
run that reached Tier 3 in the first hour; 212 is in line with 4.13.0 on the
same seed (216). Two seeds say nothing about losses over a long run (33 and 36
against 40 and 29, the same total): most knockouts happen in the first hour,
before the shield is maxed, and that is where the 16 seed table above measures
the change. If a later release needs the long-run loss number, run the 16
seeds for 2 hours instead of reading it from this check.

## 4.16.0: Smoke Bomb

Fourth worker-defense upgrade and the first with a button
([workers.md](workers.md), Worker Defense Upgrades). A cloud dropped on a
worker; enemies standing in it cannot see workers. The sim runs it on Auto,
which throws the bomb at the moment a hit would land on a worker with no dodge
or bubble left. Same 16 seeds, 40 minutes, autobuy on All, against 4.15.0.

**Where the losses were.** In the 4.15.0 runs 13.4 of the 18.2 workers lost by
minute 40 go down in the first 20 minutes, at Tier 0. Tar, dodge and the shield
all open at Tier 1, so for that stretch workers had nothing. Energy sat unused
over the same stretch (142 banked at minute 10, 128 at minute 20). So the bomb
has no tier gate and costs energy only.

| cut            | workers lost by 20 min | by 40 min | paired difference @ 40 (standard error) | seeds better | core upgrades @ 40 min | units mined | colony hp @ 40 min (worst seed) | energy banked @ 10 / 20 / 40 min |
| -------------- | ---------------------- | --------- | --------------------------------------- | ------------ | ---------------------- | ----------- | ------------------------------- | -------------------------------- |
| 4.15.0         | 13.4                   | 18.2      |                                         |              | 23.9                   | 8,738       | 95.3 (84)                       | 142 / 128 / 135                  |
| 4.16.0 on Auto | 8.9                    | 13.4      | 4.8 fewer (1.1)                         | 13 of 16     | 24.6                   | 9,305       | 99.7 (98)                       | 38 / 56 / 61                     |

- **Shipped values.** 50 energy, growth 1.5, 5 levels, no tier gate. Cloud
  radius 64 px (contact reaches 32, so everything on the worker is inside).
  The cloud lasts 150 ticks plus 15 per level; the bomb is ready again after
  1350 ticks less 150 per level. One cooldown for the colony.
- **What autobuy does with it.** Level 1.7 by minute 10, 2.1 by minute 20, 2.9
  by minute 40. It competes with tar for energy: tar is at level 3.1 at minute
  40 against 4.1 before.
- **Result.** 26% fewer workers lost by minute 40, a third fewer in the first
  20 minutes. Fewer knockouts means more mining: units mined is 6% up and core
  upgrades at minute 40 are 24.6, a little over the 22 to 24 target. Left as
  is: the alternative is to make the bomb worse or dearer, and its price is in
  energy, which the core upgrades do not use. If the early game needs slowing
  again, do it with the worker slot or drill costs from 4.8.0, not here.
- **Not measured: a player on the button.** The sim only runs Auto. Auto
  spends the bomb on the first hit that would land, whoever it is on. A player
  can hold it for a worker with a full pack or a pile of enemies, which should
  do at least as well, but there is no number for it.
- In `WORKER_DEFENSE_KEYS`, so it stays out of the director score.

**8.3 hour check** (seeds 1 / 7, autobuy All, Auto on; the bomb is at level 5 by hour 1.5 on both):

| metric                          | 4.15.0 (1 / 7)                           | 4.16.0 (1 / 7)                            |
| ------------------------------- | ---------------------------------------- | ----------------------------------------- |
| core upgrades @ 1 / 2 / 4 / 8 h | 33 / 92 / 166 / 217, 30 / 92 / 158 / 212 | 28 / 87 / 160 / 216, 33 / 100 / 168 / 221 |
| lowest colony hp, any step      | 56 / 88                                  | 100 / 78                                  |
| first prestige                  | just before 5 h / just before 5 h        | just before 5 h / 4.5 h                   |
| prestige count @ 8 h            | 68 / 62                                  | 63 / 68                                   |
| workers lost @ 8 h              | 33 / 36                                  | 30 / 20                                   |

No stall: upgrades climb at every half hour checkpoint on both seeds. Core
upgrades at 8 hours are level on seed 1 and 4% ahead on seed 7, the same
spread between seeds as in earlier releases. Two seeds are not a loss
measurement (see 4.15.0); the 16 seed table above is.

## 4.17.0: Shock Prod

Fifth worker-defense upgrade and the first that does damage
([workers.md](workers.md), Worker Defense Upgrades). Every enemy in contact
with a worker takes a jolt each combat tick, and turrets favour a jolted enemy
for 5 seconds. Passive, so the sim needs no auto mode. Same 16 seeds, 40
minutes, autobuy on All, against 4.16.0.

**What it costs.** Gems only. In the 4.16.0 runs gems are the one bank that
keeps growing through the stretch where workers are being lost (107 at minute
20, 223 at minute 30, 318 at minute 40), while ore and energy are already
spent on the other four.

| cut    | workers lost by 20 min | by 40 min | paired difference @ 40 (standard error) | seeds better | core upgrades @ 40 min | units mined | colony hp @ 40 min (worst seed) | gems banked @ 20 / 30 / 40 min | enemies killed by 20 / 30 / 40 min |
| ------ | ---------------------- | --------- | --------------------------------------- | ------------ | ---------------------- | ----------- | ------------------------------- | ------------------------------ | ---------------------------------- |
| 4.16.0 | 8.9                    | 13.4      |                                         |              | 24.6                   | 9,305       | 99.7 (98)                       | 107 / 223 / 318                | 0 / 4 / 22                         |
| 4.17.0 | 8.5                    | 9.2       | 4.2 fewer (0.8)                         | 14 of 16     | 24.8                   | 9,019       | 99.6 (96)                       | 28 / 44 / 74                   | 3 / 12 / 28                        |

- **Shipped values.** 60 gems, growth 1.35, 8 levels, Tier 1. A jolt does 3
  damage at level 1 and 1.5 more per level (13.5 at level 8), once per combat
  tick (12 ticks) to each enemy in contact. For scale: a base turret shot does
  13 every 21 ticks to one enemy, and a mite has 40 hp plus 6 per wave. These
  were the first values tried; nothing was tuned after the first run.
- **What autobuy does with it.** Level 2.1 by minute 20, 3.0 by minute 30, 3.8
  by minute 40. It competes with Dodge Jets for gems: dodge is at level 4.5 at
  minute 40 against 5.1 before.
- **Result.** 31% fewer workers lost by minute 40, and nearly all of that after
  minute 20: from minute 20 to 40 the colony loses 0.7 workers against 4.5
  before. The first 20 minutes do not move because the prod opens at Tier 1.
  Core upgrades at minute 40 are level (24.8 against 24.6). Units mined is 3%
  down, between the 4.15.0 figure (8,738) and the 4.16.0 one.
- **Kills pay.** A killed enemy pays gold and energy (`resolveEnemyDeaths`), so
  the prod is also a small income: 6 more kills by minute 40. That did not
  move the pace.
- **The call-out is a late game effect.** Turrets are at level 0.4 at minute
  40, so in these runs the jolt damage does the work. The 8.3 hour check below
  is where turrets and the call-out meet.
- In `WORKER_DEFENSE_KEYS`, so it stays out of the director score.

**8.3 hour check** (seeds 1 / 7, autobuy All; the prod is at level 8 by hour 8 on both):

| metric                          | 4.16.0 (1 / 7)                            | 4.17.0 (1 / 7)                           |
| ------------------------------- | ----------------------------------------- | ---------------------------------------- |
| core upgrades @ 1 / 2 / 4 / 8 h | 28 / 87 / 160 / 216, 33 / 100 / 168 / 221 | 30 / 92 / 161 / 219, 26 / 89 / 164 / 215 |
| lowest colony hp, any step      | 100 / 78                                  | 95 / 76                                  |
| first prestige                  | just before 5 h / 4.5 h                   | just before 5 h / just before 5 h        |
| prestige count @ 8 h            | 63 / 68                                   | 63 / 71                                  |
| workers lost @ 8 h              | 30 / 20                                   | 25 / 17                                  |

No stall: upgrades climb at every half hour checkpoint on both seeds. Core
upgrades at 8 hours are 1% ahead on seed 1 and 3% behind on seed 7, the same
spread between seeds as in earlier releases, so the gem price does not hold
back the reactor, arsenal or missile launcher over a long run. Two seeds are
not a loss measurement (see 4.15.0); the 16 seed table above is.

## 4.19.0: Trade Post

A sink for the late game pile ([economy.md](economy.md), Trade Post). In the
4.18.0 runs, from hour 3 to the first prestige at hour 5, every upgrade waits
on gold while ore, energy and gems grow untouched: about 125,000 ore, 50,000
energy and 22,000 gems are banked at hour 4.5 with a few hundred gold. The
post sells the spare for gold. Auto is on by default, so the headless sim uses
it. Autobuy on All throughout.

**Shipped values.** 600 ore + 120 energy, growth 1.45, 8 levels, Tier 2. A
shipment sells 25% of each surplus every 600 ticks, at 0.08 gold per ore, 0.4
per gem and 0.2 per energy, 8% better per level above the first. Surplus is
the bank above the next level of every open upgrade plus the prestige gem
gate. These were the first values tried; nothing was tuned after the first
run.

**8.3 hour check** (seeds 1 / 7):

| metric                                    | 4.18.0 (1 / 7)                           | 4.19.0 (1 / 7)                           |
| ----------------------------------------- | ---------------------------------------- | ---------------------------------------- |
| core upgrades @ 1 / 2 / 4 / 8 h, no trade | 30 / 92 / 161 / 219, 26 / 89 / 164 / 215 | 30 / 98 / 167 / 229, 27 / 87 / 162 / 225 |
| trade level @ 1 / 2 / 3 / 4 h             |                                          | 1 / 4 / 7 / 8 on both                    |
| lowest colony hp, any step                | 95 / 76                                  | 94 / 76                                  |
| first prestige                            | just before 5 h / just before 5 h        | just before 4.5 h / just before 5 h      |
| prestige count @ 8 h                      | 63 / 71                                  | 74 / 75                                  |
| workers lost @ 8 h                        | 25 / 17                                  | 27 / 16                                  |
| ore banked @ 4 h                          | 63,800 / 76,600                          | 23,900 / 22,900                          |
| energy banked @ 4 h                       | 34,300 / 38,300                          | 800 / 400                                |
| gems banked @ 4 h                         | 15,400 / 15,600                          | 1,300 / 1,100                            |
| gold from trade by 4.5 h / 8 h            |                                          | 41,100 / 320,000, 36,000 / 322,400       |

- **Result.** Core upgrades at 8 hours are 4.6% ahead on both seeds, not
  counting the post's own 8 levels. The first prestige moves up half an hour
  on seed 1 and stays put on seed 7. Prestiges by hour 8 go from 63 / 71 to
  74 / 75. No stall: upgrades climb at every half hour checkpoint.
- **The pile is gone.** Energy and gems at hour 4 are down to the reserve.
  Ore still builds between prestiges because it is the cheapest to sell.
- **Defense holds.** Trade levels count toward the director score (the post is
  not in `WORKER_DEFENSE_KEYS`), so the colony faces a slightly harder field.
  Lowest colony hp and workers lost are level with 4.18.0.

**First 40 minutes** (16 seeds, against 4.18.0): workers lost 9.2 against 9.2,
core upgrades 24.9 against 24.8, units mined 9,037 against 9,019, colony hp
99.6 on both. The post opens at Tier 2, around minute 40, so the early game
does not move.

Next lever if the late game runs too fast: the prices, then the share. Leave
`HAULING.loadShare` alone.

## 4.20.1: jolt kill fix

A bug fix with a small balance effect. An enemy killed by a Shock Prod jolt
used to land its hit on the same combat tick (or use up the worker's dodge or
shield charge). It no longer does. No values changed. Same 16 seeds, 40
minutes, autobuy on All, against 4.19.0.

| cut    | workers lost by 40 min | paired difference (standard error) | core upgrades @ 40 min | units mined | colony hp @ 40 min (worst seed) |
| ------ | ---------------------- | ---------------------------------- | ---------------------- | ----------- | ------------------------------- |
| 4.19.0 | 9.2                    |                                    | 24.9                   | 9,037       | 99.6 (96)                       |
| 4.20.1 | 8.9                    | 0.3 fewer (0.2)                    | 26.2                   | 9,458       | 98.6 (87)                       |

- Workers lost is inside the noise. Core upgrades at minute 40 are 1.2 ahead
  (standard error 0.5, ahead on 11 of 16 seeds): a worker that is not hit does
  not panic and keeps mining.
- The colony reaches Tier 2 slightly sooner (mean tier 2.0 against 1.8), and
  two seeds show colony hp dip to 90 and 87 at minute 40. Both recover.

**8.3 hour check** (seeds 1 / 7, core upgrades include the Trade Post's levels):

| metric                          | 4.19.0 (1 / 7)                            | 4.20.1 (1 / 7)                            |
| ------------------------------- | ----------------------------------------- | ----------------------------------------- |
| core upgrades @ 1 / 2 / 4 / 8 h | 31 / 102 / 175 / 237, 28 / 91 / 170 / 233 | 34 / 103 / 182 / 243, 34 / 98 / 172 / 235 |
| lowest colony hp, any step      | 94 / 76                                   | 84 / 96                                   |
| first prestige                  | just before 4.5 h / just before 5 h       | just before 4.5 h / just before 5 h       |
| prestige count @ 8 h            | 74 / 75                                   | 82 / 72                                   |
| workers lost @ 8 h              | 27 / 16                                   | 23 / 19                                   |

No stall, and the long run is within the spread between seeds.

## 4.21.0: second worker at sector 6

`WORKER_SLOTS_BY_LEVEL` opens the second slot at sector level 6 instead of 10.
The third slot stays at 22. The upgrade gate (level 3 / 6) is unchanged.

Why: autobuy takes the miner upgrade to level 3 at about minute 3 and level 6
at about minute 10, but sector 10 lands near minute 60 and sector 22 near
minute 115. A second worker that was paid for waited about 55 minutes. The 4.1
note promised it "in the first ~30-40 min". Sector 6 lands near minute 30.

Same 16 seeds, 40 minutes, autobuy on All, against 4.20.1.

| cut    | active workers @ 30 min | workers lost by 40 min | core upgrades @ 40 min | units mined | colony hp @ 40 min (worst seed) |
| ------ | ----------------------- | ---------------------- | ---------------------- | ----------- | ------------------------------- |
| 4.20.1 | 3                       | 8.9                    | 26.2                   | 9,458       | 98.6 (87)                       |
| 4.21.0 | 5                       | 8.9                    | 25.8                   | 9,234       | 100.0 (100)                     |

- The second miner and runner are out at minute 30. Income and upgrade pace
  are inside the noise between seeds.
- Workers lost is level, so the extra workers are not extra casualties.

**8.3 hour check** (seeds 1 / 7):

| metric                          | 4.20.1 (1 / 7)                            | 4.21.0 (1 / 7)                            |
| ------------------------------- | ----------------------------------------- | ----------------------------------------- |
| core upgrades @ 1 / 2 / 4 / 8 h | 34 / 103 / 182 / 243, 34 / 98 / 172 / 235 | 38 / 98 / 179 / 242, 40 / 101 / 172 / 234 |
| lowest colony hp, any step      | 84 / 96                                   | 91 / 91                                   |
| first prestige                  | just before 4.5 h / just before 5 h       | just before 4.5 h / just before 5 h       |
| prestige count @ 8 h            | 82 / 72                                   | 79 / 69                                   |
| workers lost @ 8 h              | 23 / 19                                   | 23 / 24                                   |

No stall. A feel change for the first hour, neutral for the economy.

## 4.25.0: Nexus Pulse

A sink for the cores and flux pile ([workers.md](workers.md), Nexus Pulse). Over
8.3 hours cores reach 645 to 709 by hour 4 to 4.5 and are then wiped by the first
prestige, and flux sits at its soft cap (200) from hour 1. The pulse is a Tier 4
ability paid only in cores and flux: 30 cores + 30 flux at level 1 (growth 1.4,
5 levels, 115 of each at level 5), then 15 cores + 30 flux per use on a 30 s
cooldown. Each pulse takes a share of every combat enemy's full health (12% at
level 1, 4% more per level, 28% at level 5) and knocks 20 corruption off every
node (+10 per level). Auto fires at 8 or more combat enemies when the bank still
covers its reserve after paying.

Five things found while tuning, each from an 8.3 hour pair (seeds 1 / 7):

1. **A summed reserve never fires.** The first cut reserved the sum of every
   open upgrade's next cores and flux cost (what the Trade Post does for its
   three resources). That reaches 800 flux against a bank that tops out near
   250: 0 uses on both seeds.
2. **Flat damage stops mattering.** 40 damage (+25 per level) was about 4% of a
   median enemy by hour 8, because enemy health grows about tenfold after the
   unlock. Damage is now a share of full health.
3. **The first costs stalled it at level 1 to 2.** At 40 cores + 60 flux with
   growth 1.5, level 5 cost 304 flux, more than the bank holds, and Auto spent
   the bank on uses before a level was affordable. Costs are now 30 + 30 with
   growth 1.4, and while the pulse has levels left the flux reserve is its own
   next level. It reaches level 5 by hour 3.5 on both seeds.
4. **A maxed pulse parked itself on flux.** The cheapest open flux cost was a
   late Foundry or Archive level at 236 to 256, above the cap: 6 uses in the
   3.5 hours after the first prestige. Flux costs above the soft cap are now
   left out of the reserve.
5. **A cheapest-cost cores reserve starved Focused Beam.** Sentinel idles at
   level 2 (5 cores), so Auto kept 5 cores back and burned the rest: 74 pulses
   on both seeds, but Focused Beam ended at level 8 / 9 against 13 / 12 without
   the pulse. Cores have no cap, so the reserve is now the dearest open cores
   cost and the Beam is back to 13 / 14.

The key is in `WORKER_DEFENSE_KEYS` and not in `DEFENSE.score`, so it does not
move the director score or the defense ratio.

**8.3 hour check** (seeds 1 / 7; 4.24.0 is the same code with the pulse hidden,
so the two columns share everything else; core upgrades exclude worker gear and
the pulse; snapshots every 30 min, so first prestige is a 30 min bin):

| metric                          | 4.24.0 (1 / 7)                            | 4.25.0 (1 / 7)                            |
| ------------------------------- | ----------------------------------------- | ----------------------------------------- |
| core upgrades @ 1 / 2 / 4 / 8 h | 38 / 98 / 179 / 242, 40 / 101 / 172 / 234 | 38 / 98 / 174 / 238, 40 / 100 / 176 / 239 |
| lowest colony hp, any step      | 91 / 91                                   | 91 / 99                                   |
| first prestige                  | just before 4.5 h / just before 5 h       | just before 4.5 h / just before 4.5 h     |
| prestige count @ 8 h            | 79 / 69                                   | 78 / 75                                   |
| workers lost @ 8 h              | 23 / 24                                   | 31 / 20                                   |
| most cores banked, any step     | 645 / 709                                 | 54 / 50                                   |
| pulse level 5 reached           | n/a                                       | by 3.5 h / by 3.5 h                       |
| pulses by 4.5 h / by 8 h        | 0 / 0                                     | 27 then 28 / 25 then 26                   |
| Focused Beam level @ 8 h        | 13 / 12                                   | 13 / 14                                   |

- **The pile is gone.** Cores never pass 54; before the first prestige flux
  swings between about 40 and 190 instead of sitting at the cap.
- **Nothing else moved.** First prestige, prestige count and core upgrades are
  inside the spread between seeds. Workers lost is 47 against 51 over the two
  seeds; seed 1's extra losses all land after hour 6.5 and its last pulse was
  before hour 5, so they are a different roll of the same late game and not
  the pulse.
- **Auto goes quiet after the first prestige** (one more pulse on each seed in
  3.5 hours). Each prestige wipes cores, the runs prestige every few minutes,
  and the next Focused Beam level (54 to 99 cores) takes what comes in. That is
  the reserve doing its job: there is no surplus left to spend. The button
  still fires on what is in the bank.

The 16 seed, 40 minute set ends before the pulse opens (Tier 4, about 1.5 h
in): 8.9 workers lost and 25.8 core upgrades, against 8.9 and 26.2 on 4.21.0.

---

## 4.26.0 - Tar Sprayer: no tar for cloaked threats, longer cooldown

**Finding (operator report).** Workers dropped tar for a cloaked warden. `stepWorkers` builds its evade threats from every combat enemy in range, cloaked or not, and sprayed for any of them.

**Change.** A worker only sprays when at least one threat it is fleeing is not cloaked (`isCloaked`). `WORKER_DEFENSE.tar.cooldownBase` 360 -> 420 ticks (about 12 s -> 14 s at level 1); the per-level step is unchanged.

**Measurement.** 16 seeds, 40 minutes (72728 ticks), autobuy all.

| build  | workers lost | core levels | mined | colony health |
| ------ | ------------ | ----------- | ----- | ------------- |
| before | 8.9          | 25.8        | 9234  | 100.0         |
| after  | 8.9          | 25.6        | 9183  | 99.2          |

Paired workers-lost difference -0.1 (se 0.3): no measurable cost.

---

## 4.28.0 - Worker panic sign fix, breakout when surrounded

**Finding 1 (ticket #3845).** Calm states never lowered panic. The working, recovering and traversing branches of `stepWorkers` did `agent.panic - WORKER.panicDelta.x`, and those deltas are already negative, so calm work raised panic. Every worker sat at 100: evade speed at its cap, runners sprinting at any threat, the regroup bias always on.

**Finding 2 (operator report).** A worker with enemies on most sides weaved in circles. The evade vector is re-blended every tick (0.7 old, 0.3 new), and with threats all around the push vector keeps flipping.

**Change.** The calm branches add the signed delta, like the evading branch already did. New breakout (`WORKER_AI.breakout*`): with at least 3 threats in range (field edges within 60 px count) and no gap between them wider than 160 degrees, the worker picks the middle of the widest gap and holds that heading for 36 ticks, taking hits on the way out. The lock clears on reboot.

**Measurement.** 16 seeds, 40 minutes (72728 ticks), autobuy all. "panic fix" has the breakout switched off (`breakoutMinThreats` 99).

| build                | workers lost | core levels | mined | colony health (min) |
| -------------------- | ------------ | ----------- | ----- | ------------------- |
| before (4.26.0)      | 8.9          | 25.6        | 9183  | 99.2 (91)           |
| panic fix            | 7.5          | 26.5        | 9392  | 99.2 (94)           |
| panic fix + breakout | 7.9          | 26.1        | 9432  | 99.8 (97)           |

Paired workers-lost difference against before: -1.4 (se 1.0) for the panic fix, -1.0 (se 1.0) with the breakout. Fewer losses, slightly more mined, no retune needed. The breakout costs back a little of the panic fix's gain (pushing through means eating a hit) and reads far better on the field.

---

## 4.29.0 - Sappers dash under turret fire, armor plating, no shots on wrecks

**Finding 1 (operator report).** Turrets made sappers irrelevant. On the late-game preset about 4% of sappers reached a worker; in a normal 8.3 h run about 11%.

**Finding 2 (cloak audit).** Turrets could pick an enemy that died earlier in the same tick, and scouts chased dead corruptors, so shots went into wrecks for up to 18 ticks.

**Change.** Turret and scout targeting skip enemies with `hp <= 0`. A sapper inside the range of a working turret (`ENEMY_SPECIAL.sapper.dashUnderFire`) starts the normal ambusher dash instead of creeping, and takes only `ENEMY_SPECIAL.sapper.turretDamageTaken` of each turret shot.

**Speed alone does nothing.** Late-game preset, 6 seeds, 40 minutes: an under-fire speed scale of 1.0, 1.8, 2.6 or 3.5 left sapper detonations at 38-51 of about 1200 (base 46 of 1144). Late turrets one-shot a sapper, so only damage taken moves it.

**Measurement, late-game preset** (6 seeds, 40 minutes, sapper detonations / spawned):

| turretDamageTaken | detonations    | turret hp lost | prestige |
| ----------------- | -------------- | -------------- | -------- |
| 1 (before)        | 46/1144 (4%)   | 13             | 6.7      |
| 0.25              | 108/1251 (9%)  | 6              | 8.2      |
| 0.15              | 124/1185 (10%) | 96             | 6.8      |
| 0.08              | 114/1138 (10%) | 469            | 5.8      |

It tops out near 10% because scouts and sentinels kill the rest.

**Measurement, normal run** (seeds 1 and 7, 900000 ticks = 8.3 h, all with the dash):

| turretDamageTaken   | detonations    | turrets broken | workers lost | prestige | first prestige |
| ------------------- | -------------- | -------------- | ------------ | -------- | -------------- |
| 1, no dash (before) | 357/3211 (11%) | 47.5           | 23.0         | 113      | 4.2 h          |
| 0.35                | 511/3083 (17%) | 41.0           | 23.5         | 91       | 4.6 h          |
| 0.25                | 489/3254 (15%) | 61.0           | 26.5         | 94       | 4.2 h          |
| 0.15                | 597/3034 (20%) | 67.0           | 24.0         | 79       | 4.5 h          |

**Early game** (16 seeds, 40 minutes, value 0.15): workers lost 7.8 vs 7.9 on 4.28.0 (paired -0.1, se 0.3), core levels 25.6 vs 26.1, mined 9259 vs 9432. Sappers arrive from tier 4, so the opening barely moves.

**Chosen:** 0.25 (operator pick). About 1 in 7 sappers get through in a long game, first prestige unchanged, prestige earned about 17% lower over 8.3 h. 0.15 hit 1 in 5 but cost about 30% of prestige and 20 minutes to the first one. The early-game check above ran at 0.15, the harder value, so 0.25 is no worse there.

## 4.30.0 - Phantoms pick their moment

**Change.** The phantom no longer blinks on a fixed 90 / 30 tick loop. It stays visible for at least `ENEMY_SPECIAL.phantom.readyTicks` (150) and closes in head on, then holds until it is hit or comes within `nearTargetRange` (56 px) of the worker it hunts. It then fades out over `fadeOutTicks` (18) and is hidden for `cloakedTicks` (60, 2 s), repositioning behind the worker, before the wait starts over. `ENEMY_AI.ghostRepositionPhaseStart` / `End` are gone: it now repositions only while fading or hidden.

**Measurement, normal run** (seeds 1, 7, 3, 5, 900000 ticks = 8.3 h):

| version             | workers lost | phantoms killed | prestige | first prestige (h)     |
| ------------------- | ------------ | --------------- | -------- | ---------------------- |
| 4.29.0 (fixed loop) | 30.0         | 777             | 100.3    | 4.5 / 4.5 / 4.5 / 4.5  |
| readyTicks 150      | 24.8         | 818             | 97.5     | 4.5 / 4.5 / 5.0 / 4.0  |
| readyTicks 105      | 24.5         | 682             | 77.8     | 4.0 / 4.0 / 4.5 / none |

**Chosen:** 150. Close to the old loop, a little easier on workers (it spends longer in sight, so defenses kill a few more). 105 stalled seed 5 completely (level 85, no prestige in 8.3 h) and was not worth the risk. Phantoms arrive from tier 6, so the first 40 minutes do not change.
