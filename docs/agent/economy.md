# Economy

**Source files:** `src/game/subsystems/economy.ts`, `src/game/subsystems/mining.ts`, `src/game/subsystems/autobuy.ts`, `src/game/purchases.ts`, `src/game/selectors.ts`, `src/game/balance.ts` (`ECONOMY`, `CORRUPTION`, `CITY*`)
**Tests:** `src/game/__tests__/advanceGame.test.ts`
**Key invariants:** `xpForLevel(level)` is the single XP threshold source; `ResourceNode.hp` only decreases through mining; idle nodes do not regenerate; city damage routes through `damageCity`.

## Resources

**Gold, Ore, Gems, Energy, Cores, Flux.**

- Gold anchors the early economy.
- Cores come from elite combat kills (brutes, phantoms).
- Flux comes from anti-corruption play (purges, corruptor kills). It sits at its soft cap from the first tier on; since 4.14.0 the Pack Shield is the upgrade that spends it (`FLUX_UPGRADE_COST`, 40 at level 1, growth 1.3, 6 levels).
- Gems fund a few mid/late upgrades (see Gem upgrade sinks below).
- Upgrade costs can consume multiple resource types.

## Operator actions are FREE (4.5.1 — action-energy economy removed)

Operator commands cost **nothing**. The 4.4.0 action-energy economy (a flat energy cost on nudge / mark / send-home plus a per-tick drain on the drag-to-lead hold) was removed in 4.5.1: it fought hands-on play because the action-energy _was_ the mined `energy` resource, refilled only by mining energy nodes / purging enemies (no passive regen), so dragging workers around — which pulls them off mining — starved the very resource it spent, and at zero the drag-lead marker flickered (the drain cleared `state.leadPoint` every tick while the held pointer re-stamped it).

- **No per-action cost** — the UI-called helpers in `interactions.ts` (`suggestWorkerToNode`, `suggestDefensePriority`, `suggestWorkerHome`, `setLeadPoint`) spend no energy. They fail **only** for their real reasons (no eligible worker, no live enemy, a fleeing/rebooting worker), never for an empty reserve. The "Not enough energy …" cues in `App.tsx` are gone; the genuine "No free worker …" / "Target lost …" / "can't be recalled" cues stay.
- **No drag-to-lead drain** — the old `stepLeadDrain` function and its `advanceGame` call were deleted. A held lead never bleeds energy and is **never auto-released** — the lead clears only on the real pointer-up (`clearLeadPoint`). This dissolves the flicker at the source: nothing floors energy, so nothing auto-clears `leadPoint`.
- **`OPERATOR_ACTIONS` removed** — the whole constant object (`nudgeWorkerCost` / `markThreatCost` / `sendHomeCost` / `leadDrainPerTick` / `startingEnergy`) was deleted from `balance.ts`. The fresh-colony energy seed (25) is now an inline literal in `createInitialGameState` alongside the other mined-resource seeds; existing saves keep their stored energy (no migration / schema bump).

**Energy is now a sink-less-for-the-player mined resource.** It is still one of the four mineable resources (nodes, mining, HUD display, city-integrity-modulated production all intact) and is still **drained by the leech enemy special** (`ENEMY_SPECIAL.leech.energyDrainPerTick`, `combat.ts`) and valued in the income score / autobuy reactor weighting. But nothing **player-controlled** spends it anymore, so absent a leech it just accumulates — acceptable by operator decision (like gems pre-4.4.0). Since 4.12.0 the Tar Sprayer upgrade costs energy (`ENERGY_UPGRADE_COST`, `balance.ts`), the first thing a player could spend it on. Since 4.16.0 the Smoke Bomb costs energy only (`UPGRADES.smoke`, 50 at level 1, growth 1.5, 5 levels) and is open from the start, so energy has a use in the early game too; past both caps it accumulates again. Since 4.19.0 the Trade Post sells the spare for gold (see Trade Post below), so the pile no longer sits idle in the late game.

**Trace-neutrality (invariant):** all removed logic was UI-path only (`interactions.ts` helpers / the UI-only `state.leadPoint`), never on the headless/replay path, so this is a strict no-op there. `trace.test.ts` and `runHeadless` stay byte-identical; no rng is added.

### Gem upgrade sinks (4.4.0)

Gems previously piled up unused. `GEM_UPGRADE_COST` (`balance.ts`) adds a gem component to three high-value mid/late upgrades in `data.ts` — **reactor, arsenal, missileLauncher** — scaled by each upgrade's growth factor like any other cost key. Modest by design: a healthy colony's gem bank (hundreds→thousands) easily covers them, so gems become a real recurring spend without re-gating progression or the Tier-0 deadlock fix. Since 4.13.0 Dodge Jets also costs gems (40 at level 1, growth 1.3, 8 levels), and since 4.17.0 the Shock Prod costs gems only (`UPGRADES.shock`, 60 at level 1, growth 1.35, 8 levels).

## Sector Level XP Curve

The sector-level XP threshold is `xpForLevel(level)` in `balance.ts` — the single source of truth used by both `stepEconomy` (level-up gate) and `computeDerived` (HUD `targetXp`). **Do not re-inline the formula in either place.**

Current curve: `floor(30 + L * 15 + L^1.7 * 1.4)`.

Sample thresholds: L0 30, L1 46, L2 64, L5 127, L10 250, L21 600. The first level-up arrives in ~2 minutes; the curve converges with the old linear curve around L~21 (the slot-2 unlock), so late-game pacing is unchanged.

## Starting Economy

Starting `gold` = 60, starting `ore` = 20 in `createInitialGameState`. Miner upgrade `baseCost` = 22. Drill upgrade base cost = 110 gold + 120 ore (4.8.0; was 170 gold; the ore share is `ORE_UPGRADE_COST.drill` and scales by the drill's growth like the gold share). Growth factors (1.24, 1.27) are untouched. `ECONOMY.rates.goldBase` = 0.45 (4.8.0; was 0.18), a flat add that mostly matters in the opening. See [balance-log.md](balance-log.md) for the 4.8.0 measurements.

The first miner upgrade is affordable on tick 1 by design, so a fresh run has a clickable decision immediately.

## Mining

Workers harvest assigned nodes with kind-specific behavior and crit chances.

Since 4.11.0 income has two halves. `ECONOMY.passiveShare` (0.5) of the nominal gold, ore, gems and energy rates arrives on its own (`derived.rates`); the rest has to be mined and hauled home ([workers.md](workers.md), Hauling). `derived.totalIncome` stays nominal, so score, city growth and autobuy do not swing with the haulers. Away progress pays only the passive half.

- One mining tick loads `hauledTargetRates(rates)[kind] * tickSeconds / (crew * HAULING.loadShare[kind])` into each working worker's pack. `loadShare` is the measured share of crew time spent loading that resource, so a crew at that pace hauls the missing half. Hauled income therefore follows upgrades, prestige and threat or corruption penalties exactly like the passive half. There is no per-node yield (`MINING.yield` is gone), and miner and drill damage only decide how fast a node breaks.
- Corrupted nodes yield less (the load is scaled by the node's corruption).
- Foundry upgrades add 5% load per level (respawn timing is unchanged: nodes respawn immediately on exhaustion). Event yield multipliers scale the load too.
- The combo multiplies the critical haul bonus only. Before 4.11.0 it multiplied every node payout, which was about 2% of income.
- `stats.mined` counts units loaded, so the 1,000 and 10,000 mining achievements land at about 8 minutes and 50 minutes.
- Temporary cache nodes disappear on exhaustion instead of respawning.

### Node visuals must stay presentation-only

Recently worked, partially mined nodes use `workTicks` to render a fading mined-progress ghost segment and deterministic particles over the missing health-bar span. This is **presentation only** and must never restore `ResourceNode.hp` or regenerate resources.

Partially mined resource nodes may show fading recent-work visuals in `FieldSvg.tsx` based on `ResourceNode.workTicks`, but **idle nodes must not regenerate mined HP**. `ResourceNode.hp` only decreases through mining and resets through exhaustion/respawn (or temporary-node removal). If you add more progress or deterioration presentation, keep it visual-only.

## Purchase path (`src/game/purchases.ts`)

`purchaseUpgrade(state, key, opts?)` is the single shared buy path for **both** manual (the 4.0 UI) and automatic (`stepAutobuy`) purchases: cost-check → `deductUpgradeCost` → `state.upgrades[key] += 1` → `state.stats.spent +=` → `appendLog(..., "upgrade")`. Returns `{ ok: true }` or `{ ok: false, reason }` where reason is `"insufficient"` (can't afford), `"locked"` (below `minTier`), or `"maxed"` (hard cap — Sentinel by deployed slots, any other upgrade by `UpgradeDef.maxLevel`, 4.12.0). Reuses the helpers in `utils.ts` (`nextUpgradeCost` / `canAffordUpgrade` / `deductUpgradeCost` / `getUpgradeCostTotal`); it does not reimplement them.

`opts.enforceGates` (default `true`) toggles the tier/max gates; **autobuy passes `false`** because it applies its own candidate gating upstream and deliberately fast-tracks some emergency picks below their `minTier` — affordability is always checked regardless. `opts.log` overrides the default `Purchased <label> v<level>` line (the emergency path uses it for `Ops bot fast-tracked …`; the manual UI uses it for `Operator purchased …`).

`purchaseFailReason(state, key, opts?)` is the **read-only** twin of `purchaseUpgrade` — same gate order (`locked` → `maxed` → `insufficient`), returns the reason or `undefined` if the buy would succeed, mutates nothing. `purchaseUpgrade` is now defined in terms of it, and the manual-purchase UI uses it to decide whether an `UpgradeTile` is a live buy button or a disabled tile with a tone/tooltip reason (single source of truth so button state and the actual buy never disagree).

**Manual purchase UI (4.0 phase 1b).** `UpgradeTile` (`HudPrimitives.tsx`) is a clickable Buy button when `purchaseFailReason` is `undefined`, else disabled showing the reason in the existing tone vocabulary (emerald `ready` = buyable, amber `warn` = locked, cyan `calm` = maxed, muted white = insufficient; 4.7.0: that label is the wait until passive income covers the cost, from `secondsUntilAffordable` + `formatWait` in `purchases.ts`, e.g. "45 sec" / "3 min", else "Save up"). Each tile also carries an always-settable per-upgrade **Auto** chip wired to `upgradeAutoFlags[key]` via `setUpgradeAutoFlag`, and the Sidebar upgrade-panel header has an **All / None / Custom** master switch wired to `upgradeAutoMaster` via `setUpgradeAutoMaster`. All three clicks route through App's `mutateGame` store closure (`onPurchase` / `onToggleAuto` / `onSetAutoMaster`) — the same dispatch the field interactions use; no parallel state system.

## Autobuy

Weighted upgrade prioritization with emergency paths (e.g. buy sentinel if 2+ brutes alive). Reads final resource totals after income and combat rewards. Multi-resource cost shapes are supported. Purchases execute through `purchaseUpgrade` (above).

**4.0 flag gating.** Before selecting a candidate, `stepAutobuy` filters upgrades through `isAutoEligible(state, key)`: `upgradeAutoMaster === "all"` → always auto (byte-identical to pre-4.0), `"none"` → never, `"custom"` → only when `upgradeAutoFlags[key] === true`. The filter runs **before** the trace emit so the traced `candidates`/`chosenKey` reflect only what was auto-eligible. The emergency path respects the same flags: an opted-out emergency pick falls through to the (also-filtered) ranking.

## Trade Post (4.19.0)

`src/game/subsystems/trade.ts`, constants in `TRADE` (`balance.ts`). The `trade` upgrade (Tier 2, 600 ore + 120 energy, growth 1.45, 8 levels) sells ore, gems and energy for gold. It exists because from about hour 3 every upgrade waits on gold while the other three banks grow.

- **Surplus.** `tradeReserve` adds up the next level of every open upgrade (not capped, not tier-locked) per resource, plus `PRESTIGE.gemsGate` gems. Surplus is the bank minus that reserve. A shipment can never delay an upgrade or a prestige.
- **A shipment** (`sellSurplus`) sells `TRADE.share` (25%) of each surplus at `TRADE.prices` (ore 0.08, gems 0.4, energy 0.2 gold per unit), times `tradePriceAtLevel` (+8% per level above the first, so x1.56 at level 8). Then `state.tradeCooldown` is set to `TRADE.cooldownTicks` (600, about 20 s at 1x). A shipment worth less than `TRADE.minGold` (5) stays home and does not start the cooldown.
- **Button and Auto share the cooldown**, like the Smoke Bomb. `stepTrade` runs every tick after `stepAutobuy`: it counts the cooldown down, and with `state.tradeAuto` on it sends the shipment on the autobuy beat (`timers.auto === 0`). The button calls `sellSurplusByHand`, which also writes a log line. Auto shipments are silent.
- **Readouts.** `state.tradeLastGold` (the "last +N G" text in the row) and `stats.tradeGold` (run total).
- **Director score.** Trade levels count toward the director score like any economy upgrade; `trade` is not in `WORKER_DEFENSE_KEYS`.
- **UI.** A row at the bottom of the Economy card in `Sidebar.tsx`, shown once the post is bought: `TradeControl`, built on the shared `AbilityControl` (use button with countdown + Auto switch) that `SmokeControl` also uses.

Not built: selling cores, buying flux. Numbers and sim runs: [balance-log.md](balance-log.md), "4.19.0: Trade Post".

## Prestige

Auto-triggers when the colony is rich, stable, and clear enough — but **not when `upgradeAutoMaster === "none"`** (prestige is an autobuy behavior; a fully-manual player shouldn't have their run reset for them). Under `"all"` this guard is always true, so the pre-4.0 path is unchanged. Combo bonus stacks with Archive upgrades.

**4.1 prestige gates (`PRESTIGE` in `balance.ts`):** `goldGate = 10000` (was 60000; the 60k predated the 4.0 income cuts and put first prestige ~83 h out), `gemsGate = 380` (unchanged — gems accrue fast), `maxEnemies = 12` (was 3). The `enemies.length < maxEnemies` "clear enough" lull was the true blocker: at Tier 5 the field never falls below ~4 enemies, so at 3 auto-prestige could never fire regardless of gold. 12 (under half the Tier-5 enemyCap) makes it a genuine dominance lull that's actually reachable — first prestige ~5.5 h in the harness. The trigger code in `autobuy.ts` is unchanged; only the gate constants moved. See [balance-log.md](balance-log.md) for the BEFORE/AFTER measurements.

## City / Home District

The home district skyline evolves with progression and upgrade investment. Mature colonies attract a wandering tourist drone after 15+ real-time minutes at city stage 5.

The tourist tracks `passId`, `lastClickedPassId`, and `squishTicks` so repeated clicks can count toward separate-pass and total-click secrets without letting one pass spam the pass counter. Its click feedback is intentionally just the squish animation — the oversized white click/focus outline is suppressed in `FieldSvg.tsx`.

### City HP

`state.city` has a real HP pool: `hp`, `maxHp`, `damageTicks`, `lastHostileTick`. `CityState` starts at `CITY_HP.hpBase` (1000).

- Damage routes through `damageCity(state, amount)` in `combat.ts`; each damage call stamps `lastHostileTick`.
- `stepCity` (in `economy.ts`, wired into `advanceGame` right after `stepEconomy`) ticks the damage flash down, refreshes `lastHostileTick` whenever any combat enemy sits within `CITY_HP.hostileRadius` of the home center (500, 540), and heals `regenPerTick` per tick once it has been quiet for at least `regenIdleTicks` (180 ticks ≈ 6 s) — so ongoing sieges cannot heal through themselves.
- Selectors expose `cityIntegrity = hp / maxHp` and use it to modulate energy production: `rates.energy *= energyMinRatio + (1 - energyMinRatio) * cityIntegrity`. At full HP energy runs at 100%; at 0 HP it floors at `energyMinRatio` (0.25).
- Renderer draws a red flash wash over the home band while `damageTicks > 0` and a slim HP bar above the district whenever HP is below max.

Enemy→city contact damage funnels through `damageCity` as part of the non-worker contact loop in `stepCombat`, gated on `enemy.targetKind === "city"` and `ENEMY_CONTACT_RADIUS.city` proximity, scaled by `TARGET_ARMOR.cityArmor` (0.35).
