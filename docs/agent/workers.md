# Workers

**Source files:** `src/game/subsystems/workers.ts`, `src/game/subsystems/movement.ts`, `src/game/subsystems/workerCorruption.ts`, `src/game/ai/workerTargeting.ts`, `src/game/balance.ts` (`WORKER_*`, `WORKER_AI`, `WORKER_ABILITIES`, `WORKER_BLOCKING`, `WARDEN`)
**Tests:** `src/game/__tests__/advanceGame.test.ts`, `src/game/__tests__/aiBehavior.test.ts`
**Key invariants:** 9 slot-backed agents (slot 0 active); only `stepWorkerSlots` activates (never deactivates); guard every iter on `agent.active`; combat death routes through reboot, never instant-teleport.

## Agents

Kinds: `miner`, `runner`, `drone`. Each kind has **3 slots** (9 agents total). Slot 0 starts active. The `active: boolean` field on `Agent` controls deployment — inactive agents are skipped by all sim logic and hidden in the renderer.

`state.agents` always contains exactly 9 slot-backed agents. A recovered lost drone is the one explicit exception: it appends a permanent extra active drone beyond the slot system. Do not try to fold the recovered lost drone back into `WORKER_SLOTS_BY_UPGRADE`.

## Slot Activation

Late-game slots are intentionally gated through two parallel checks: an upgrade-track gate and a sector-level gate.

- `WORKER_SLOTS_BY_UPGRADE[kind][upgradeLevel]` — slot count allowed by that worker track's upgrade level. Level 3 unlocks slot 1; level 6 unlocks slot 2.
- `WORKER_SLOTS_BY_LEVEL[level]` — slot count allowed by colony progression. The second unit deploys at **sector level 6** and the third unit at **sector level 22** (4.1: pulled in from 22 / 42 as part of the Tier-0 deadlock fix, so mining isn't single-worker for hours once the economy is unblocked. 4.21.0: second unit 10 -> 6, because sector 10 lands near minute 60 while the upgrade is bought by minute 10).
- `WORKER_SLOT_UNLOCK_RESOURCE_COSTS[level]` — extra surcharge that `nextUpgradeCost()` applies when a worker-track purchase lands exactly on a slot-unlock level (`gold: 40 / ore: 150` at level 3; `gold: 120 / ore: 900` at level 6; 4.8.0 cut the gold share from 80 / 500). **4.1:** redenominated from the old flux+cores surcharge — flux/cores only drop from `minTier >= 1` enemies, so at Tier 0 the surcharge was unearnable and froze miner/drill at L2 (the economy deadlock). Gold+ore are earnable from tick 1 and give abundant ore a real early sink.
- `stepWorkerSlots()` in `subsystems/workers.ts` runs after `stepEconomy` and reconciles `agent.active` against the **minimum** of the upgrade gate and the level gate. It only ever activates, never deactivates — workers stay in the field once deployed.

All subsystems that iterate `state.agents` must guard on `agent.active` before processing. Check combat, movement, mining, and zapper targeting when touching those subsystems. `FieldSvg.tsx` filters `game.agents` to active-only before rendering. Migration always defaults `agent.active ?? true` so existing 3-agent saves load cleanly.

## Target Selection

`chooseWorkerTarget` / `scoreWorkerNode` in `src/game/ai/workerTargeting.ts` choose nodes via a scored selection function. Factors:

- Distance.
- Kind preference (per-kind `harvestBias` nudges tier-1 vs off-tier).
- Path threat sampled at start / midpoint / destination via `threatAlongPath`.
- Explicit close-enemy count around the node (`nodeThreatRadius` / `nodeThreatCrowdPenalty`).
- Corruption tolerance — non-miners hard-avoid heavily corrupted nodes.
- Node progress (`workTicks` bonus for nodes actively being mined).
- A current-target finish bonus for partially mined nodes.
- A contested-by-evading-workers penalty (quadratic — third worker on a node is a strong deterrent).
- Region-distance penalty biasing each kind toward its preferred field sector.
- Haul need (4.11.0): `haulNeed(state)` scores each resource from -1 to 1 by how far its hauled income (banked over the readout window plus cargo riding in packs) is behind its target (`hauledTargetRates`). The node score is multiplied by `1 - WORKER_AI.haulNeedWeight (0.45) * need`, so workers lean toward the resource the colony is short of and away from one in glut. Which node kinds are on the field is luck; this is what keeps one run from starving of gold while ore piles up.

Target selection filters to **live enemies** before scoring — death-fade enemies stay visual-only and cannot affect path threat, node crowding, or flee-direction retargeting.

The sticky retarget threshold is 0.64 — a candidate must be much better before it unseats the current assignment. Partially mined current nodes also get `currentTargetProgressBonus`.

## Worker Suggestion (4.0 player nudge, 4.1.0 responsive, 4.5.0 firm orders)

`suggestWorkerToNode(state, nodeId, clickXY?)` in `src/game/interactions.ts` stamps the nearest eligible worker (active, alive, not corrupted/rebooting/disabled, **not currently evading**) with `Agent.suggestedTarget = { kind: "node", id, createdAt }`, where `createdAt` is the stamp tick. Expiry is wrap-safe: `elapsedTicks(now, createdAt) >= WORKER_AI.suggestionExpiryTicks` (600 as of 4.1.0 — was 120), matching the house `elapsedTicks` idiom.

**4.1.0 responsiveness (Fix 1).** Two changes make a tap actually feel like it does something:

- **Immediate retarget (movement.ts).** `agent.suggestedTarget?.kind === "node"` is now part of the `needsTarget` condition (`movement.ts` ~L223), so the worker re-decides its target on the very next tick after a nudge instead of waiting out its slow `330 + agent.id * 45` (~330–690t) retarget window. Previously the ~120t expiry lapsed before that window came around, so the nudge felt dead.
- **Persist until acted on (workerTargeting.ts).** `suggestionExpiryTicks` bumped 120 → 600 so a nudge survives until acted on. The order is cleared on: arrival, the node being **gone**, true time-expiry, or (4.5.0) the corruption carve-out below. _(4.5.0 supersedes the old "unsafe path is a transient rejection, retained and retried" behavior — the order is now firm-committed regardless of path threat, so there is nothing to retry; see **4.5.0 FIRM COMMIT** below. `WORKER_AI.suggestionMaxPathThreat` is no longer read by the honor block.)_

`chooseWorkerTarget` applies the node suggestion **after the sticky block**, overriding only the local `chosenId`.

**4.5.0 FIRM COMMIT (rework).** A `kind:"node"` suggestion is now a **hard order**, not a soft preference. When the ordered node still exists, `chooseWorkerTarget` sets `chosenId = suggestedId` **firmly — without the per-tick `pathThreat` eligibility gate** the 4.x soft nudge used. That gate re-litigated the order every tick: a `pathThreat` flip toggled the worker honored↔pending (the flicker), and when it rejected, the worker silently re-scored onto a **different** node — the operator's "clicked gold A → worker went to gold B" bug. Both are gone; the worker commits and stays committed.

- **Safety via the evade branch, not order-refusal.** The firm order does not make a worker suicidal: `movement.ts`'s evade branch runs first and returns early, so a firmly-ordered worker still flees a real threat and the order (target) persists so it **returns** after dodging. `chooseFleeDirectionTarget` is untouched.
- **Corruption carve-out (retained safety gate).** Selection already blocks stamping a non-miner on a heavily-corrupted node, but a node can **become** corrupted after commit (corruption spreads). So in the honor block, if the committed worker is a non-miner AND `suggestedNode.corruption > WORKER_AI.corruptionHardAvoidAbove`, the order is **cancelled** (`suggestedTarget` cleared, normal AI resumes) rather than committed into corruption. This is the only per-tick eligibility check kept; the `pathThreat` check was dropped.
- **Arrival-clear on the MINING radius, not the marker radius (A3 fix).** The order is cleared only once the worker is within the **mining contact radius** for the node — `dist < Math.max(MINING.contactRadiusMin, node.size * MINING.contactRadiusRatio)`, the same expression `stepMining` uses (mining.ts) so the two agree. The old `suggestionArrivalRadius` (26 px) cleared ~2 px before the worker was in mining range (24 px), so it "arrived", the marker dropped, and normal AI walked it back off before it ever mined. (`suggestionArrivalRadius` is still used for the `kind:"home"` arrival check below.)

**4.5.0 single-owner + cancel.**

- **Single owner per node.** Before stamping the chosen worker, `suggestWorkerToNode` clears any **other** worker whose `kind:"node"` suggestion points at the same node id, so a re-click (which can pick a different nearest worker) never leaves two workers cued to one node with a stale line on the loser.
- **Cancel / undo.** `cancelWorkerOrderToNode(state, nodeId)` clears every worker ordered to that node and returns true — `App.tsx onNodeClick` calls it **first**, so clicking a node a worker is already ordered to **toggles the order off** instead of re-stamping. `cancelWorkerOrder(state, agentId)` clears a specific worker's node order and backs the worker inspect popover's **"Cancel order"** action (shown while that worker carries a `kind:"node"` suggestion). (Operator actions are free as of 4.5.1, so neither a cancel nor a fresh order touches energy.)

**4.7.0 pick-then-send.** `suggestWorkerToNode(state, nodeId, clickXY?, agentId?)`: with `agentId` the same eligibility rules run against that one worker only (false when it is fleeing / rebooting / corrupted / corruption-blocked). The worker popover's **"Send to a node"** sets App's `pickedWorkerId`; `FieldSvg` rings that worker, a chip at the top of the field says what the next tap does, and the next `onNodeClick` sends it (Cancel / Escape clears the pick). UI-path only; the plain node click is unchanged.

**4.4.1 corruption-eligibility gate (bug fix).** Candidate selection now mirrors the sim's corruption hard-block so the nudge only lands on a worker that can actually accept the clicked node. In `chooseWorkerTarget`, a non-miner is hard-blocked from a heavily-corrupted suggested node (`corruptionBlocked = agent.kind !== "miner" && node.corruption > WORKER_AI.corruptionHardAvoidAbove`, threshold 20) — and when blocked the nudge is **retained but never applied**. Before 4.4.1, `suggestWorkerToNode` picked the nearest worker of **any** kind, so clicking a corrupted node (gems corrupt most readily — highest `corruptibleKindsBiasWeight`) whose nearest worker was a non-miner (runner/drone) stamped a `suggestedTarget` the sim rejected every tick: `FieldSvg` drew the cyan "tasked" lead line while the worker kept mining its current node. The selection loop now skips a candidate when `node.corruption > WORKER_AI.corruptionHardAvoidAbove && agent.kind !== "miner"`, so `best` is the nearest **eligible** worker (a miner, or — for a non-corrupted node — any kind, unchanged). If no eligible worker exists, `suggestWorkerToNode` returns `false`, so the existing refusal cue fires. `pathThreat` is deliberately **not** mirrored here (transient/enemy-based — the retained-retry path already handles it). Only miners mine corrupted nodes, so this matches what the sim will actually do. (Note: `stepMining` counts all active worker kinds as miners of a node, but that is orthogonal — the corruption hard-block is what rejects the non-miner's _movement_ toward the node.) (4.4.1 originally also framed this as "the nudge energy was spent for nothing"; the action-energy economy was removed in 4.5.1, so the remaining point is the dead cyan line, now fixed.)

**Visible tasking (Fix 1c, honest line hardened in 4.4.2).** While a worker carries an active `kind: "node"` suggestion, `FieldSvg.tsx` surfaces a cue to the tasked node. As of 4.4.2 the cue is **honest** — it distinguishes whether the sim is actually honoring the nudge, derived purely from existing state (no new field):

- **Honored** (`isSuggestionHonored(agent, leadActive?)` in `interactions.ts` — a pure predicate, true iff `agent.suggestedTarget?.kind === "node" && agent.target === Number(agent.suggestedTarget.id) && agent.evadeTicks <= 0 && !leadActive`): the subtle **cyan** lead line from the worker to the node **plus** a solid marker ring. The line draws ONLY in this state, so it always traces a REAL path the worker is on. **4.5.0** added the `evadeTicks <= 0` and `!leadActive` reads: under firm-commit `agent.target` stays pinned to the order even while the worker is dodging (evade) or being lead-dragged, so without these the cyan line would point at a node the worker is actively moving **away** from. `FieldSvg` passes `Boolean(game.leadPoint)` as `leadActive`.
- **Pending / not honored** (stamped but not currently honored — a non-miner still awaiting an eligible commit, or the worker is evading / being lead-dragged): a distinct **amber, dashed** ring on the node and **no lead line**. This is the "not on that path right now" feedback — the click visibly registers without drawing a phantom path. When the worker settles back onto the ordered node (`agent.target` == suggested, not evading, no lead), the cue becomes the cyan line automatically.

Both cues follow the §Coarse-Pointer FX Budget — rings pulse only at full FX (the pending ring at a gentler low frequency), static under `useLowFxMode` / `reduceFx`. The fix is **presentation-only**: `isSuggestionHonored` is a pure read never called on the sim/headless path, `agent.target` vs `agent.suggestedTarget` are both existing state, so decision-trace neutrality and save schema are untouched. The hard-refusal cue in `App.tsx` `onNodeClick` ("No free worker to reroute there.", from `suggestWorkerToNode` returning `false`) is unchanged and covers the different "the nudge was never stamped" case. (The 4.4.0 "Not enough energy" refusal cue was removed in 4.5.1 — operator actions are free, so an energy-refusal can never happen.)

### Forced Send-home (4.1.0, Fix 2)

`suggestWorkerHome(state, agentId)` (worker inspect popover's "Send home") is now a **real command**, not the 4.0/4.0.1 soft stand-down. It stamps a **persistent** `suggestedTarget = { kind: "home", createdAt }` (same fleeing/rebooting/disabled/corrupted skip) and nulls `target`. `"home"` is re-added to the `suggestedTarget.kind` union (`"node" | "enemy" | "home"`).

- **Routing (movement.ts).** When `suggestedTarget.kind === "home"`, the worker's destination is overridden to `homeX/homeY` (reusing the recovering-destination pattern) with arrival radius `WORKER_AI.suggestionArrivalRadius`. The marker **persists — no time expiry** — and is cleared only when the worker reaches home, after which normal AI resumes. Task reads `"Returning"` en route.
- **Flee still wins.** The home override sits **after** the evade branch (which returns early), so a real threat still makes the worker flee first; the return only replaces the normal destination.
- **`chooseWorkerTarget` ignores `"home"`** — it only ever consumes `kind: "node"`, so a home-commanded worker still scores a harmless fall-through node target that the movement-layer home routing overrides.

`suggestWorkerToNode` / `suggestWorkerHome` are the only writers of `suggestedTarget`.

**Trace invariant:** the suggested pick only overrides the local `chosenId` — it draws no rng, adds no candidate, and still flows through the single `ctx.recordWorkerTarget({...})` emit at the end of `chooseWorkerTarget`. Do not add an early `return` for the suggested id. See [sim-harness.md](sim-harness.md) and `src/sim/__tests__/trace.test.ts`.

**Headless neutrality:** `suggestedTarget` (both `node` and `home`) is written ONLY by the UI helpers in `interactions.ts`, never on the headless/replay path. So the new immediate-retarget trigger (`movement.ts`) and the home routing are always inert in a headless run → retarget cadence and destinations there are byte-identical. `chooseFleeDirectionTarget` is untouched, so **flee/evasion behavior always wins** — a nudged worker under active threat still flees per the Flee-Retarget Invariant.

### Press-and-hold Lead (4.3.0, 4.5.0 de-twitch)

`state.leadPoint?: { x, y }` is a transient world-space point the operator holds/drags on the field ("lead your workers"). While it is set, `stepWorkers` (movement.ts) gives every **eligible non-fleeing** worker a strong continuous pull toward it.

- **Placement.** The lead block sits **after the evade branch's early return** and **after the reboot/disabled/corrupted early returns** — so a worker fleeing a real threat (or rebooting/disabled/corrupted) never sees it. **Flee/survival always wins**, exactly like the Send-home routing. It is also gated `!recovering`, so a hurt worker still prioritizes limping home to heal.
- **Steer, not teleport.** Each tick the worker steps toward the point by `min(distanceToPoint, agent.speed × speedMod × WORKER_LEAD.pullSpeedScale × veteranBonus × falloff × blocking.speedScale)` — clamped to world bounds and to never overshoot (settles at the point, no jitter). Task reads `"Following"`.
- **Distance falloff.** `falloff = WORKER_LEAD.falloffRadius / (dist + falloffRadius)` → 1 at the point, 0.5 one `falloffRadius` out, tapering beyond. Nearer crews respond harder; distant crews still drift in slowly. Tuning in `balance.ts` (`WORKER_LEAD`, defaults `falloffRadius: 260`, `pullSpeedScale: 1.5`).
- **Only writers.** `setLeadPoint` / `clearLeadPoint` in `interactions.ts` are the only writers, called only from the UI pointer handlers (App `onLeadStart` / `onLeadMove` / `onLeadEnd`). It clamps into the field.

**4.5.0 de-twitch + stuck-lead safety.**

- **Tap-vs-drag thresholds raised (`LEAD_GESTURE`).** `holdMs` 150 → **350**, `moveThresholdPx` 8 → **14** (`balance.ts`; read by `shouldEnterLeadMode` in `lib/leadGesture.ts`). The old values promoted an ordinary tap — especially on touch, where a fingerpress jitters a few px and lingers past 150 ms — into a lead-drag, swallowing the intended node-order / worker-inspect tap and lurching every worker to the finger. These are UI-gesture constants; gestures never fire on the sim/headless path, so this is inert there.
- **Stuck-lead safety release (`FieldSvg.tsx`).** Pointer capture is acquired only at promotion, so a press released during the pre-promotion window whose `pointerup`/`pointercancel` never reaches the SVG (pointer left the element, a child swallowed it, the hold-timer promoted after the finger lifted, a tab switch, a window blur) could latch the lead gesture with no terminating event — stranding `state.leadPoint` so every worker swarmed a stale point indefinitely. A global `useEffect` installs window `pointerup`/`pointercancel`/`blur` + document `visibilitychange` backstops that force-clear any in-flight gesture (releasing capture + calling `onLeadEnd` when it had promoted). Listeners are removed on unmount (no leaks); the handler is idempotent with the normal `onFieldPointerUp` path.

**Trace/headless neutrality:** `state.leadPoint` is UI-only-set (never headless/replay), so in a headless run it is always `undefined` and the whole lead block is a strict no-op — it does not run before `chooseWorkerTarget`, draws no rng, and touches no trace emit. The physical steer never perturbs the targeting decision or its single `recordWorkerTarget` record. Transient like `suggestedTarget`: defaulted `undefined` on init, cloned per tick, dropped on load (no SCHEMA bump). See `src/game/__tests__/leadPoint.test.ts` and [layout.md](layout.md) for the input gesture + FX marker.

## Hauling (4.11.0)

Mining does not pay the bank. What a worker mines rides in its pack (`Agent.cargo` per resource, `Agent.cargoLoad` in mining ticks) until it walks to its home pad.

- **Loading**: `stepMining` adds one mining tick of load to every worker in contact with its target node. The load is a slice of the income rate, not of the node (see [economy.md](economy.md), Mining). A critical haul on the breaking tick adds `HAULING.critBonusTicks` ticks of load times the combo, without filling the pack.
- **Capacity**: `HAULING.capacity` (miner 24, runner 32, drone 24 mining ticks, about 17 to 22 s of mining). A full worker stops mining, its task reads "Hauling" and `movement.ts` walks it to `homeX/homeY`.
- **Banking**: `bankCargo` in `movement.ts` pays the pack into `state.resources` when any homebound worker comes within `HAULING.depositRadius` of its pad (full, sent home, recovering or fleeing), adds it to the `state.haulRate` readout, and forces a retarget.
- **Risk**: a worker that goes down loses its cargo (`killWorker` logs it) and reboots empty. A fleeing worker with at least `HAULING.fleeHomeFill` of its pack bends its escape toward home.
- **Display**: a bar under the worker shows pack fill in the colour of its main cargo (`FieldSvg.tsx`); the worker popover has a Cargo row; the resource pills and buy waits add `derived.haulRates` to the passive rate.

Pack value must keep following the income rate. Do not tie it back to node yield or mining damage: the first cut did, and hauled gold reached 36 times the passive rate by hour 2 ([balance-log.md](balance-log.md), 4.11.0).

## Per-Agent Variance

Each `Agent` carries three float fields seeded at spawn by a deterministic hash of `agent.id`:

- `speedMod` (±12% from 1.0) — multiplies traversal and evade speed alongside the veteran bonus.
- `fearMod` (±20% from 1.0) — multiplies `pathFearScale * WORKER_AI.pathSafetyPenalty` in `scoreWorkerNode`.
- `harvestBias` (±0.15 additive) — nudges tier-preference score multipliers.

## Class Abilities

Constants in `WORKER_ABILITIES`, `balance.ts`.

- **Miner overclock** (`overclockTicks`): increments each tick the miner is at a node with `damageTicks === 0`; resets on leaving or taking a hit. Once `overclockTicks >= overclockThresholdTicks` (120), `stepMining` adds `overclockCritBonus` (0.10) to the crit roll. The counter clears when the node is mined out.
- **Runner sprint** (`sprintTicks`, `sprintCooldown`): when a runner is evading with `panic > sprintPanicThreshold` (40) and `sprintCooldown === 0`, sprint fires: `sprintTicks = 90`, `sprintCooldown = 600`. While `sprintTicks > 0`, evade and traversal speed are multiplied by `sprintSpeedMult` (1.5).
- **Drone scan** (passive): `chooseWorkerTarget` pre-computes which resource nodes have an active drone within `droneScanRadius` (100 px). For those nodes, the `corruptionSoftMultiplier` (1.9) is reduced by `droneScanCorruptionDiscount` (0.15), making corrupted-but-covered nodes slightly less aversive for non-miner workers.

## Self-Defense Retaliation

At the end of each `stepCombat` worker-damage loop, if the worker is not recovering (`hp >= maxHp * 0.6`), not disabled, and not corrupted, it deals `WORKER_ABILITIES.retaliateBase (0.35) + upgrades.bot * retaliatePerBot (0.05)` damage to each attacker via `damageEnemy`. This routes through the existing `damageEnemy` funnel so shield absorption applies. Retaliation is suppressed for corrupted workers since they cannot self-defend. **Cloak is intentionally not consulted by retaliation** — that's how `warden_killed` kill credit reaches the achievement; do not add a cloak filter there.

## Worker Defense Upgrades (4.12.0 to 4.17.0)

Constants in `WORKER_DEFENSE`, `balance.ts`; logic in `subsystems/workerDefense.ts`. These are upgrades that help workers get away from what is chasing them, and since 4.17.0 hit back at it. Rule for everything in this block: the game has to play itself, so an ability is either passive or it ships with an auto mode next to its button, and the headless sim runs the auto mode.

- **Tar Sprayer** (`tar` upgrade, ore + energy, Tier 1, 8 levels). Passive. While a worker is running from a threat (the same branch of `stepWorkers` that sets `evadeTicks`), `tryDropTar` leaves a patch where it stands and starts that worker's `tarCooldown`. A patch is `{ id, x, y, ticks, slow }` in `state.tarPatches`, radius 46 px, lasts 150 ticks (about 5 s). `stepEnemies` multiplies each enemy's speed by `tarSpeedFactor` (the stickiest patch it stands in, else 1), on top of the event speed modifier, so every movement branch is slowed the same way. A latched warden does not move, so tar does nothing to it.
  - Level 1: enemies move at 0.62 speed, one drop per worker every 420 ticks (about 14 s), and only when something it can see is chasing it (a cloaked warden or phantom does not set it off). Each level: 0.04 stickier and 24 ticks sooner. Level 8: 0.34 speed, every 192 ticks.
  - The slow value is stored on the patch when it is dropped, so a level bought mid-chase only affects new patches.
  - Tar slows enemies; it does not stop them or cut damage. Surround pressure in `stepCombat` is untouched.
- **Dodge Jets** (`dodge` upgrade, ore + gems, Tier 1, 8 levels, 4.13.0). Passive, no dice. When a worker is about to take contact damage or a sapper blast and its `dodgeCooldown` is 0, `tryDodge` opens a window (`Agent.dodgeTicks`) in which every hit misses, and starts the cooldown. While the window is open the worker flees at 1.25x speed and is drawn with a white dashed ring.
  - Level 1: 30 tick window (combat lands every 12 ticks, so 3 hits), ready again after 360 ticks (about 12 s). Each level: 6 ticks longer and 20 ticks sooner. Level 8: 72 ticks, every 220. A worker with a well-filled pack (`HAULING.fleeHomeFill`) is ready again in 0.75 of that, so the full haulers are the hardest to catch.
  - A worker that dodges bolts like one that was hit. `stepWorkers` normally lets an undamaged worker hold its node against one or two enemies (`shouldHoldNodeUnderLightPressure`); a miss leaves no `damageTicks`, so without the `dodgeTicks <= 0` check on `atNode` the worker would stand still and spend the whole window where it was.
  - A missed hit skips the whole damage block, retaliation included, and surround pressure applies again in full once the window closes.
  - `stats.workersLost` (4.13.0) counts workers knocked out, bumped in `killWorker`. It is there to measure worker-defense changes in the sim.
- **Pack Shield** (`packShield` upgrade, ore + flux, Tier 1, 6 levels, 4.14.0). Passive. Each worker carries `Agent.shieldCharges` charges, one per level. `avoidsHit` is the one question both damage paths ask: a ready dodge is spent first (`tryDodge`), then a charge (`trySoakHit`).
  - A soaked hit is a pop. The charge is gone, every live non-corruptor enemy inside `COMBAT.detectionRadius` (32) is moved straight out to `knockback` (64) from the worker, `Agent.shieldHitTicks` runs for `hitTicks` (24), and `evadeTicks` is raised to the same so the worker flees even though the shove put the enemy outside `EVADE_ENTER_RADIUS`.
  - Charges refill in `bankCargo` (any unload at the home pad) and when a rebooted worker redeploys. A level bought while the worker is in the field does not fill until then.
  - Drawn as a thin sky-blue ring while charged and a brighter ring that runs outward on a pop.
- **Smoke Bomb** (`smoke` upgrade, energy only, open from the start, 5 levels, 4.16.0). The one ability with a button, so it ships with Auto. `dropSmoke` puts a cloud (`{ id, x, y, ticks }` in `state.smokeClouds`, radius 64 px) on a worker and starts `state.smokeCooldown`, one cooldown for the whole colony.
  - An enemy standing in a cloud cannot see workers. `inSmoke(state, x, y)` is the one test, positional like tar: `pickEnemyTarget` returns null for it (it may still go for a turret, a scout, a sentinel or the city), a brute's cached worker lock is dropped, `stepCombat` leaves it out of a worker's attackers, a sapper does not trigger, and a zapper does not bolt workers. Corruptors and latched wardens are untouched. Workers still flee from enemies in smoke.
  - **Button:** `throwSmoke` drops the cloud on `smokeTarget`, the worker with the most enemies that can still see it within `dangerRadius` (104 px), the most hurt one on a tie. With nobody in danger it does nothing and the bomb is kept. `SmokeControl` (top left of the field, bottom left in full screen) shows the countdown in seconds and is dimmed while the bomb recharges or there is no target. Since 4.19.0 it is a thin wrapper over `AbilityControl`, the button + Auto pair the Trade Post shares.
  - **Auto** (`state.smokeAuto`, on by default, the switch beside the button): `tryAutoSmoke` is the last step of `avoidsHit`, after the dodge and the bubble, so the cloud lands on a worker at the moment a hit would have landed and that hit misses. The headless sim always runs Auto.
  - Level 1: the cloud lasts 150 ticks (5 s), ready again after 1350 ticks (45 s). Each level: 15 ticks longer and 150 ticks sooner. Level 5: 210 ticks, every 750 (25 s).
  - It has no `minTier`: the other three open at Tier 1, and in the sim most knockouts happen before that ([balance-log.md](balance-log.md), 4.16.0).
- **Shock Prod** (`shock` upgrade, gems only, Tier 1, 8 levels, 4.17.0). Passive, so no button and no auto mode. Once per combat tick `stepCombat` hands `shockAttackers` the enemies in contact with a worker (the same `attackers` list the hit is built from, so enemies in smoke and corruptors are not in it). Each one takes `shockDamageAtLevel` damage: 3 at level 1, 1.5 more per level, 13.5 at level 8.
  - The jolt fires before `avoidsHit`, so it lands whether the enemy's own hit is dodged, soaked, smoked or taken. Since 4.20.1 the `attackers` list is filtered again after the jolt: an enemy the jolt killed lands no hit, and if none are left standing the worker spends no dodge, shield charge or smoke. It is on top of the old base counter-hit (`WORKER_ABILITIES.retaliateBase`), which still needs a landed hit and a worker above the recovery threshold. A worker with `disabledTicks > 0` (zapper bolt) cannot fire.
  - **Call-out:** the jolt stamps `Enemy.calledOutAt` with the tick. For `callOutTicks` (150) after it, `isCalledOut` is true and `getTurretTargetScore` cuts that enemy's score by `turretScoreBonus` (60), so turrets in range shoot it first. Like the player's priority mark this only reorders enemies a turret could already shoot; it is a separate field because `state.priorityMarks` is written by the UI only.
  - `FieldSvg` draws four yellow sparks on a jolted enemy for `sparkTicks` (9).
- **Nexus Pulse** (`nexusPulse` upgrade, cores + flux only, Tier 4, 5 levels, 4.25.0). Not worker gear: it is a colony ability from the city, listed here because it shares the button + Auto pattern and `WORKER_DEFENSE_KEYS`. `src/game/subsystems/nexusPulse.ts`, constants in `NEXUS_PULSE` (`balance.ts`). It exists to spend the cores and flux that pile up (cores until the first prestige wipes them, flux at its soft cap).
  - **Cost.** Upgrade: 30 cores + 30 flux at level 1 (`UPGRADES.nexusPulse`, `FLUX_UPGRADE_COST.nexusPulse`), growth 1.4, no gold, so level 5 costs 115 of each and every level fits under the flux cap. Each use: `NEXUS_PULSE.useCost` (15 cores + 30 flux). Autobuy buys it like any other upgrade.
  - **Effect.** `firePulse` damages every live combat enemy through `damageEnemy` (shields first) for a share of its `maxHp`: `pulseDamageShareAtLevel`, 12% at level 1 and 4% more per level, 28% at level 5. It is a share because enemy health grows about tenfold between the unlock and hour 8, and a flat number stops mattering. Corruptors are left to the scouts. It also knocks `pulseCorruptionAtLevel` (20, plus 10 per level) off every node with corruption, releasing a node that falls to `CORRUPTION.purgeThreshold` the same way `stepCorruption` does. With no combat enemy and no corrupted node it does nothing and keeps the bank.
  - **Button and Auto share one cooldown** (`state.pulseCooldown`, 900 ticks, 30 s at 1x). `firePulseByHand` (button) logs a line; Auto is silent. `state.pulseAuto` defaults on. `stepNexusPulse` runs every tick after `stepTrade`.
  - **Auto** fires when at least `autoMinEnemies` (8) combat enemies are on the field and, after paying, the bank still covers `pulseReserve`, which reads the next level of every open upgrade (the pulse's own next level included). **Cores** have no cap, so the reserve is the dearest of those cores costs: no purchase ever waits on cores the pulse spent. Keeping only the cheapest (Sentinel idles at 5 cores) left Focused Beam at level 8 to 9 by hour 8 against 12 to 13 without the pulse. **Flux** is capped. While the pulse has levels left the reserve is its own next level, so Auto saves for a stronger pulse before it spends on more of them (without that the bank hovers under one level's cost and the pulse stays at level 1). Once maxed it is the cheapest open flux cost; the dearest, or the sum that `tradeReserve` uses (800 flux against a 250 cap), would never let Auto fire. A flux cost above `FLUX.softCap` is left out: late Foundry and Archive levels cost 236 to 256 flux against a bank that sits at 200 or less, and saving for them parked the pulse after the first prestige (6 uses in 3.5 h). What is left is held to the soft cap minus one use (170).
  - **Director score.** The key is in `WORKER_DEFENSE_KEYS` and not in `DEFENSE.score`: its levels are bought with surplus, so they must not move the tier curve or the defense ratio (`defenseScore` feeds the director in `progression.ts`).
  - **Draw.** `FieldSvg` draws one flat ring from the city (500, 540) for `ringTicks` (30), driven by `state.pulseRingTicks` (renderer-only, loads as 0) plus `frameLag` so it moves between sim ticks. It snaps out and settles (ease-out), and holds before it fades. No glow, blur or gradient. Under `reduceFx` it is one static ring that only fades. `PulseControl` (field, same corner as the Smoke Bomb) is a thin wrapper over `AbilityControl`.
- **Dodging and popping workers ignore body blocking (4.14.0).** While `dodgeTicks > 0` or `shieldHitTicks > 0`, `stepWorkers` uses a blocking speed scale of 1. `WORKER_BLOCKING` cuts a worker to 0.69 speed with one enemy touching and 0.38 with two; a drone then moves at about 0.68 px per tick against a mite's 0.62 to 0.67, so a touched worker never got clear and avoiding a hit only moved the next one back. This applies to Dodge Jets too.
  - Chase logs for this release showed about 60% of knocked out workers going down within 30 px of a map edge, pinned there. That was fixed in 4.15.0: see Edge push under Evasion.

`UpgradeDef.maxLevel` (new in 4.12.0) is the generic level cap: `purchaseFailReason` returns `"maxed"` at the cap and autobuy drops the upgrade from its candidates. Sentinel keeps its own slot-based cap.

## Personalities and Territories

`WORKER_PERSONALITY`, `WORKER_REGIONS` in `balance.ts`.

- **Miner** — left sector (cx 200, cy 250), brave (`pathFearScale 0.60`), pushes through moderate threats.
- **Runner** — mid-field (cx 500, cy 280), moderate courage, loose territory.
- **Drone** — right sector (cx 780, cy 240), cautious (`pathFearScale 1.30`), takes safer routes.

Each kind has a `groupRepelRadius` and `groupRepelMinCount`. When that many same-kind peers are nearby, a centroid-repulsion force (scaled with crowd size) disperses the cluster. Applied after the per-frame separation pass in `movement.ts`.

When `hp < maxHp * 0.5` (hurt but not yet in full recovery), workers nudge toward their region center each tick (`lowHpPull`) instead of all converging on the home pad.

## Evasion

Workers proactively avoid threats but not too aggressively. Tuning:

- Enter radius: 62 px. Exit radius: 104 px. Persistence: 52 ticks.
- `WORKER_AI.pathSafetyPenalty`: 34.
- Workers at their node use a tighter `harvestingEvasionRadius` (42 px) so they finish a harvest under mild pressure.
- Direction blends 70% old heading / 30% new signal for smooth curves.

**Edge push (4.15.0)**: `edgePush(x, y)` in `movement.ts` adds a force pointing in from each of the four edges a worker is clamped to (x 20 to `WORLD_W - 20`, y 50 to `WORLD_H - 32`). It is `WORKER_AI.edgePush * (1 / gap - 1 / WORKER_AI.edgeBuffer)` with the gap floored at 6 px, and zero once the worker is `edgeBuffer` (140 px) from that edge, so evasion in the middle of the field is unchanged. It is summed with the threat terms before the direction is normalized, which is what turns a worker along a wall instead of into it. Before this, evasion steered away from the enemy and nothing else, and a chased worker ended up pinned against an edge. A flat pull toward the home pad was tried for the same job and made losses worse; do not bring it back without a new sim grid ([balance-log.md](balance-log.md), 4.15.0).

**Harvesting stubbornness** (worker stays put under light pressure): harvesting workers ignore one or two nearby enemies until `damageTicks` shows actual damage. Three or more nearby enemies still force early evasion. This rule is scoped to active node work — workers that are already recovering, disabled, or away from a node use the normal evasion logic.

**Surround pressure**: close-combat damage scales up when multiple attackers are already in contact, and `COMBAT.detectionRadius` is intentionally a bit wider to reduce slip-through cases. If you touch worker combat, keep the multi-attacker pressure behavior intact so surrounded workers do not escape trivially.

**Panic cascade**: evade persistence scales super-linearly with attacker count — `(Math.pow(n, 1.5) - 1) * EVADE_BONUS_PER_THREAT`. A single pursuer barely extends evasion; a real three-enemy surround compounds hard.

**Panic decays when calm** (4.28): `WORKER.panicDelta` holds signed per-tick changes (evading raises it, working / recovering / traversing lower it) and every branch ADDS its delta. Before 4.28 the calm branches subtracted their (already negative) deltas, so panic only ever climbed and every worker sat at 100 all game: evade speed at its cap, runner sprint on any threat, regroup bias always on. Do not flip a sign back.

**Breakout** (4.28): when a worker is boxed in, `breakoutHeading()` in `movement.ts` treats each threat in `evadeThreats` and every field edge within `WORKER_AI.breakoutEdgeReach` (60 px) as a bearing. With at least `breakoutMinThreats` (3) threats and no gap between bearings wider than `breakoutMaxGap` (160 degrees), the worker takes the middle of the widest gap and holds it for `breakoutTicks` (36) in `Agent.breakoutTicks / breakoutDx / breakoutDy`, skipping the 0.7 / 0.3 re-blend that made it circle. It takes a hit or two on the way out. The lock ends early when evasion ends and is cleared on reboot. Old saves load with 0.

**Flee-direction retargeting**: workers in persistent evasion with no immediate threat periodically call `chooseFleeDirectionTarget()` to look for a safe node ahead along `evadeDx/evadeDy`. Candidates behind the worker, outside the flee lane, too far ahead, or behind a high-threat path are rejected. Keep flee retargeting opportunistic — do not let it override active panic survival or recovery behavior.

**Spook memory**: the moment `agent.evadeTicks` decays to 0 in `stepMovement`, set `agent.spookedTicks = WORKER_AI.spookedDuration` (240) and force an immediate `chooseWorkerTarget(state, agent)` call (do not let sticky retarget keep the worker on its old target). While `spookedTicks > 0`, `scoreWorkerNode` multiplies both `pathSafetyPenalty` and `nodeThreatCrowdPenalty` by `WORKER_AI.spookedThreatMultiplier` (×2.5). Decays one tick per frame outside of evasion; re-armed every time evasion ends. Reset to 0 when the worker dies or reboots.

Each worker carries `threatMemory` (EMA of local enemy threat) to drive regroup behavior.

## Speed Tiers

Tightened so flee/work/damaged/traversing don't read as gear shifts. Maxed-panic evade multiplier caps at 1.06× base work speed. `WORKER.recoverySpeed` 0.78, `damagedSpeed` 0.82, `traversingSpeed` 0.88. Sprint cooldown (`WORKER_ABILITIES.sprintSpeedMult = 1.5`) and per-worker `speedMod` variance are intentional bursts / spawn-time flavour.

## Worker Hitbox Blocking

`stepWorkers()` treats live enemy bodies as physical obstacles. `WORKER_BLOCKING` radii in `balance.ts` slow workers in crowded hostile lanes.

- The layer is **slowdown-only** — it must not apply a hidden knockback force that shoves workers away from nearby enemies.
- Use live enemies only. Dying enemies (`hp <= 0`) still fade out visually, but must not block movement.
- Keep blocking radii aligned with the rendered body sizes in `FieldSvg.tsx` if you tune worker or enemy visuals.

`Agent.tx` / `Agent.ty` are destination/render anchors, not authoritative velocity. If resources or a future moving-node type ever move during the sim tick, update node positions before worker movement/blocking and derive velocity-sensitive behavior from actual `x/y` deltas.

## Worker Death And Reboot

When a worker's HP reaches 0 in `stepCombat`, the combat-death path sets `rebootTicks = WORKER.respawn.rebootDuration` (180 ticks ≈ 6 s), emits `state.workerDeathFlash`, and returns without teleporting. `movement.ts` parks the worker at home, linearly regens HP over the reboot window, and on expiry sets `spawnTick` and logs "worker redeployed". Its cargo is lost (4.11.0).

**Do not write the old instant-teleport-and-55%-HP path back.**

`workerDeathFlash` is a transient `GameState` field (`{ x, y, ticks, maxTicks } | null`). It is always `null` in `createInitialGameState` and `migrateGameState`. Its tick-down lives inside `stepCombat` before the cadence guard so it runs every frame, not just on combat ticks. A charging SVG ring in `FieldSvg.tsx` shows reboot progress.

Veteran ranks: kills nearby → speed bonus + visual chevron.

## Worker Corruption (Warden System)

Late-game (tier ≥ 4) subsystem `stepWorkerCorruption` (in `subsystems/workerCorruption.ts`) runs three phases each tick after `stepCorruption`:

### 1. Warden attach (`stepWardenAttach`)

Each live warden seeks the closest non-corrupted, non-rebooting active worker within `WARDEN.attachRadius` (18 px) and increments `agent.corruptingTicks`. When `corruptingTicks >= WARDEN.attachTicks` (210), the worker converts:

- `corrupted = true`
- `corruptionTicks = 0`
- `maxHp = round(WARDEN.workerBaseHp * WARDEN.corruptToughnessMult)` (150) — sentinels need more cleanse shots to down a corrupted worker
- The warden is **spliced directly from `state.enemies`** without going through `resolveEnemyDeaths` — no gold reward, and `wardensKilled` is not incremented.

Stale partial attach progress decays by 0.5/tick even if a different worker has become the nearest warden candidate.

Wardens that successfully corrupt a worker are removed without death rewards. Wardens killed by combat units _before_ attach completes do count toward `wardensKilled` and trigger the `warden_killed` achievement.

### 2. Corrupted worker tick (`stepCorruptedWorkers`)

Each corrupted worker sets `task = "Corrupted"`, increments `corruptionTicks`, ticks down `spottedTicks`, and drains nearby resource nodes at rate `WARDEN.drainRatePerTick * (1 + corruptionTicks / WARDEN.drainRampDivisor)`. Nodes at 0 hp are respawned immediately (non-gold) or removed (temporary) without awarding resources.

Corrupted workers skip all normal pathfinding (`movement.ts` returns early on `agent.corrupted`) and are immune to enemy contact damage (`stepCombat` guards on `agent.corrupted`).

### 3. Worker reporting (`stepWorkerReporting`)

"Healthy" reporters — active workers that are not corrupted and not in the reboot window — within `WARDEN.workerReportRadius` (120 px, ×1.4 for drones) of a corrupted worker set that agent's `spottedTicks = WARDEN.workerReportDuration` (600). Rebooting cleanse survivors do not report. Any sentinel treats a corrupted worker as visible while `spottedTicks > 0`, regardless of distance. The scan does not short-circuit on `spottedTicks > 0`, so a reporter standing next to a corrupted agent pins the timer at max instead of letting it decay out.

## Warden Spawning

`stepWardenSpawn` in `spawns.ts`, wired in `advanceGame` after `stepSpawns`. Gates on `tier >= WARDEN.wardenSpawnTierThreshold` (4).

`state.timers.warden` increments only while the field is eligible for a new infestation. If a live warden is already on the field **or** the fleet has ≤ 1 healthy worker remaining (`active && !corrupted && rebootTicks === 0`), the timer resets to 0. This "always keep one healthy worker" invariant scales with the player's fleet — early-game (3 workers) blocks the second warden once two are corrupted; late-game (9 workers) allows up to 8 simultaneous corruptions. Two simultaneous corruptions are reachable; the `void_outbreak` (3+) achievement stays hard but legitimate. When the eligible timer reaches `WARDEN.wardenSpawnIntervalTicks` (3600 ≈ 2 min), a warden spawns and the timer resets.

## Sentinel Cleanse

Sentinels check for visible corrupted workers (`dist <= WARDEN.corruptionVisionRadius (140)` OR `spottedTicks > 0`) before regular enemy targeting. On finding one, the sentinel moves toward it and fires a purple cleanse beam (projectile color `rgba(192,132,252,0.9)`) using its normal cooldown and damage.

On the shot that drops the worker's HP to ≤ 0:

- Corruption cleared (`corrupted = false`, resets `corruptionTicks` / `corruptingTicks`).
- `maxHp` reset to `WARDEN.workerBaseHp` (100 — undoing the attach-time toughness buff).
- HP restored to the new maxHp.
- `rebootTicks = WARDEN.corruptionRebootTicks` (1800 ≈ 60 s).
- `WARDEN.cleanseFluxReward` (6) flux and `WARDEN.cleanseCoreReward` (2) cores awarded.
- `state.stats.corruptedPurified` increments.

Worker reboot parks the agent at homeX/homeY, skips all sim logic, and restores HP to maxHp when the counter hits 0. The admin `clearCorruptedWorkers` command uses the same maxHp restoration path.

## Worker Sprites

**Source files:** `src/components/WorkerSprite.tsx` (`WorkerBody`), `src/lib/workerHeading.ts` (`WorkerHeadingTracker`, `WorkerPose`), `src/lib/workerMotion.ts` (`grabAt`, `REST_POSE`), the agents block in `src/components/FieldSvg.tsx`, accent colours in `AGENT_STYLE` (`src/game/data.ts`).
**Tests:** `src/components/WorkerSprite.test.tsx`, `src/lib/workerHeading.test.ts`.

Each kind has its own body, drawn around 0,0 facing up (about 13 px radius; the quad's pods reach about 12 px to the side). `FieldSvg` places it with `translate(x y) rotate(deg)`; rings, bars, labels, veteran marks and click targets stay outside that group so they never turn. Only the drone bobs vertically. Hull is `#1b446e` with a `#9fe3ff` outline, and the corrupted, rebooting and damaged states swap in their own colours. The accent (`AGENT_STYLE`) is the job colour: drill, visor, lens.

- **Miner (rig):** a hex hull on two outrigger pads with a drill nose. At a node the pads spread, the rig sets up and the drill pushes in and recoils on the 24 tick `swing` cycle, throwing chips as it bites. Tread marks roll with ground covered, and the drill grooves turn with `spin`.
- **Runner (quad, 4.30.0):** a plate chassis flying on four thruster pods at the ends of two booms, cargo bay in the middle. It rolls into turns off `bank`: the hull narrows a little and the pods on the outside of the turn burn harder. Rush lengthens every flame, and it drifts a little as it hovers. At a node the burn drops to a pilot flicker, the front nozzles puff in turn to hold it steady, and a telescoping boom reaches out, clamps a piece and draws it into the bay (`grabAt`).
- **Drone (saucer):** a round hull with a scanner ring and rim lights that chase round as it drifts. At a node all the lights come on, the ring spins up and a beam draws pieces in through the nose.

`WorkerHeadingTracker.update(agents, t, snap)` runs once per render and returns a `WorkerPose` per active worker: `deg` (looks along its travel, and at its node while it works there), `travel` (ground covered; a jump over `SNAP_DISTANCE` adds nothing), `work` (0 to 1 over 14 ticks when the task is done at a node), `rush` (0 to 1 over 10 ticks while sprinting or evading) `spin` (only runs forward, faster while working) and `bank` (-1 to 1, the turn still to make over 60 degrees: biggest as a turn starts, 0 once lined up; 0 with `snap`). `snap` skips the easing for reduced motion. The sprite also reads `swing` (minus the frame lag), pack `load` with the colour of its main cargo, and a per-worker clock offset so workers do not move in step. With reduced motion every body holds its rest pose. The pack-fill bar under each worker is still drawn by `FieldSvg`.

## Corruption Visual

In `FieldSvg.tsx`, corrupted workers render with a purple hull fill (`rgba(120,40,180,0.55)`) and a pulsing void-purple outer ring. Shake amplitude scales with `corruptionTicks` (up to 3 px). While a warden is mid-attach (`corruptingTicks > 0`), a dashed amber warning ring scales with attach progress. Rebooting workers render at 45% opacity.

## Related Stats

New stat fields: `corruptedWorkerOutbreakTicks` (running ticks with 3+ simultaneous corrupted workers — drives the `void_outbreak` achievement; resets to 0 when count drops below 3).
