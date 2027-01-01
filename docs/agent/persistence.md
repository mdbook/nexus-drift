# Persistence & Save Migration

**Source files:** `src/game/factories.ts`, `src/game/persistence.ts`, `src/game/awayProgress.ts`, `src/game/types.ts`
**Tests:** `src/game/__tests__/persistence.test.ts`, `src/game/__tests__/awayProgress.test.ts`, save-migration assertions in `advanceGame.test.ts`
**Key invariants:** any GameState field change touches three places; migration always stamps `SCHEMA_VERSION`; RNG state restored from `rng.state`, not just `citySeed`; `spawnTick` / `dyingTicks` are renderer-only.

## Save Slot

Autosaves to `localStorage["nexusDriftSave"]` every 30 seconds, plus a flush whenever the tab is hidden or closed (`visibilitychange` → hidden and `pagehide` in `useGameLoop`). New Game goes through `clearSavedState()`, which removes the save and drops any later save on that page so the close-flush during the reload cannot write the wiped run back. Saves carry a `schemaVersion` field (currently `13`). The sound switch (4.20.0) is its own key, `localStorage["nexusDriftSound"]` (`"on"` / `"off"`, missing means off), so wiping the save does not touch it.

`persistence.ts` guards the save in three ways. Each one sets `saveNoticeStore`, which `App.tsx` puts at the head of the notification stack; it is page state, not part of `GameState`.

- **Another tab changed it.** The module remembers the raw save this tab last read or wrote. If storage holds anything else (or nothing, after a New Game elsewhere), `saveGameState` refuses and the tab stops saving for good. A tab must call `loadSavedState()` before it can write over an existing save.
- **It cannot be loaded.** The raw text moves to `nexusDriftSave:backup:<time>` before the new game starts. If that copy fails, the save stays put and the page does not save.
- **It is from a newer version.** A save whose `schemaVersion` is above `SCHEMA_VERSION` is never overwritten, and New Game does not remove it.

`migrateGameState()` in `factories.ts` always stamps `SCHEMA_VERSION` on the returned state and handles older saves gracefully via defensive `?? defaultValue` fallbacks for every backfillable field.

Save migration must restore the serialized RNG state from `rng.state`, not just `citySeed`, or long-run determinism breaks after reload.

Hidden tabs pause the accumulator: no catch-up burst on refocus. Instead, away time is paid as a flat credit (see below).

## Away Progress (4.6.0)

`saveGameState(state, savedAt)` also writes `localStorage["nexusDriftSave:savedAt"]`, the wall-clock time the state was last live. It sits beside the save, not in `GameState`, so there is no schema change and the sim never sees it. A hidden tab does not tick, so every save made while hidden is stamped with the hide time, not the current time.

`applyAwayProgress(state, awayMs)` in `src/game/awayProgress.ts` credits `computeDerived(state).rates` (since 4.11.0 the passive half of income; hauled income needs workers) for gold, ore, gems and energy over the away time, clamped by `AWAY` in `balance.ts` (`minMs` 1 minute, `capMs` 8 hours), and queues an `away` notification. Nothing else advances: no mining, combat, events, XP or `stats.runtimeMs`. It has two callers, both UI path: the `App.tsx` load initializer (`Date.now() - loadSavedAt()`) and the `useGameLoop` tab-return handler, which saves right after crediting so a quick close cannot pay the same stretch twice. The headless sim never calls it. Saves from before 4.6.0 have no stamp and get no credit on their first load.

## Save State And Migration (Check On Every Feature)

Any change that adds, removes, or renames a field on `GameState` (or any nested type) requires updates in **three** places. Before finishing a feature, explicitly ask: _does this change the shape of what gets saved to localStorage?_ If yes:

1. **`src/game/types.ts`** — add the new field to `GameState` (or the relevant nested type).
2. **`src/game/factories.ts` → `createInitialGameState()`** — set a default value so fresh runs always have the field. Then add a defensive fallback in **`migrateGameState()`** so existing saves without the field load cleanly (e.g. `raw.newField ?? defaultValue`). If the schema change is significant, bump `SCHEMA_VERSION`.
3. **`src/game/factories.ts` → `cloneGameState()`** — if the new field is an object or array, add an explicit spread or map so it gets deep-copied. Primitive fields are handled by `...prev` automatically.

Do this even for fields that seem cosmetic or optional. A missing field on a loaded save produces `undefined` where the sim expects a number, which causes silent NaN propagation that is hard to diagnose.

## Schema History (Current = v13)

- **v5** — AI fields: `ResourceNode.workTicks`, `Agent.threatMemory`, `Enemy.archetype`, `Enemy.squadId`, optional `Enemy.dashTicks`. Backfilled with `?? default`.
- **v6** — existed only during 3.0.0 branch testing; uses the same field-presence fallback path as older saves.
- **v7** — Balancing & Behavior update: new `warden` enemy kind and `missileLauncher` upgrade in the unions; per-worker `speedMod` / `fearMod` / `harvestBias` variance plus class-ability ticks (`overclockTicks`, `sprintTicks`, `sprintCooldown`) and corruption fields (`corrupted`, `corruptionTicks`, `corruptingTicks`, `spottedTicks`, `rebootTicks`); turret HP fields (`hp`, `maxHp`, `damageTicks`, `brokenTicks`); scout/sentinel HP + retreat fields (`hp`, `maxHp`, `damageTicks`, `retreating`, `rebootTicks`); new top-level `missileSilos: MissileSilo[]`, `city: CityState`, `nextSiloId` fields; stats counters `wardensKilled`, `corruptedPurified`, `turretsBroken`.
- **v8** — `Enemy.permanentCloak?` (warden ghost rework — backfills `true` for wardens on load).
- **v9** — `Scout.disabledTicks` and `Sentinel.disabledTicks` so zapper bolts can disrupt mobile defenders the same way they already do workers and turrets.
- **v10** — `Enemy.latchedWorkerId?` (warden parasite latch — persists mid-latch saves; pre-v10 saves default to `null` so the warden resumes roaming).
- **v11** — adds four fields together: `state.archiveLog` (long-form 200-entry mirror for upgrade/event/achievement categories), `Agent.spookedTicks` (post-flee threat-aversion memory), and the (now-legacy) `state.achievementToastQueue` + `state.enemyDiscoveryQueue` parallel toast queues plus `state.discoveredEnemies`.
- **v12** — collapses the two parallel queues into a single `state.notifications: Notification[]` (discriminated union of `achievement` / `enemy-discovered`). The migration translates legacy v11 `achievementToastQueue` and `enemyDiscoveryQueue` entries via `buildAchievementNotification` / `buildEnemyDiscoveredNotification` and preserves stable ids for idempotent re-pushes. `state.discoveredEnemies` is unchanged.
- **v13** (4.0) — adds `state.upgradeAutoMaster: "all" | "none" | "custom"` and `state.upgradeAutoFlags: Partial<Record<UpgradeKey, boolean>>` for the manual/auto purchase split. **Asymmetric default (identity preservation):** fresh 4.0 saves default `upgradeAutoMaster: "none"` + `{}` (players buy manually — the 4.0 identity), but loaded pre-13 saves migrate to `upgradeAutoMaster ?? "all"` + `upgradeAutoFlags ?? {}` so returning players keep the autobuy-everything idle experience. `upgradeAutoFlags` is an object → deep-copied in `cloneGameState`; `upgradeAutoMaster` is a primitive (handled by `...prev`).
  - 4.0 Phase 2 also adds `state.priorityMarks: { enemyId; createdAt }[]` and the optional `Agent.suggestedTarget?: { kind; id?; createdAt }`. Both are short-lived, transient interaction nudges (see [workers.md](workers.md) / [defenses.md](defenses.md)) and are **additive within v13 — no SCHEMA_VERSION bump.** **They are CLEARED on save-load** (4.0.1): `migrateGameState` sets `priorityMarks: []` and each agent's `suggestedTarget: undefined`, since these nudges never need to survive a reload — this also sidesteps any conversion of the 4.0.0 absolute-`expiresAt` field shape to the 4.0.1 `createdAt` shape (see the tick-wrap note below). `cloneGameState` still deep-copies `priorityMarks` (`.map((mark) => ({ ...mark }))`) and rides `suggestedTarget` through the `...agent` shallow spread for the per-tick clone. `createdAt` is the stamp tick; expiry is `elapsedTicks(now, createdAt) >= duration` (wrap-safe, `WORKER_AI.suggestionExpiryTicks` / `PRIORITY_MARK.expiryTicks`).
  - 4.0 Phase 3 adds two more **additive-within-v13** fields (no bump): `stats.autobuyOffTicks` (continuous master-autobuy-off tick counter for `autobuy_off_milestone`; backfills `?? 0`) and `state.meta: { v4OnboardingSeen: boolean }` (deep-copied `{ ...prev.meta }` in `cloneGameState`). `meta` uses the **same asymmetric default as `upgradeAutoMaster`**: fresh 4.0 runs default `v4OnboardingSeen: false` (show the onboarding overlay once), but a loaded save with NO `meta` is a pre-4.0 returning player and migrates to `true` (skip the overlay). A 4.0-era save carrying `meta` keeps its stored flag.

  - 4.11.0 hauling adds three more **additive-within-v13** fields (no bump): `Agent.cargo` (per-resource record, deep-copied in `cloneGameState`, backfilled with `emptyCargo()`), `Agent.cargoLoad` (`?? 0`) and `state.haulRate` (hauled-income readout, deep-copied, backfilled with `emptyCargo()`). A pre-4.11 save loads with empty packs.
  - 4.12.0 Tar Sprayer adds, again **additive within v13**: the `tar` key in `upgrades` (the `{ ...base.upgrades, ...raw.upgrades }` merge backfills 0), `Agent.tarCooldown` (`?? 0`) and `state.tarPatches` (deep-copied in `cloneGameState`, `[]` when missing).
  - 4.13.0 Dodge Jets adds, **additive within v13**: the `dodge` key in `upgrades` (same merge backfill), `Agent.dodgeTicks` and `Agent.dodgeCooldown` (`?? 0`), and `stats.workersLost` (`?? 0`).
  - 4.14.0 Pack Shield adds, **additive within v13**: the `packShield` key in `upgrades` (same merge backfill), `Agent.shieldCharges` and `Agent.shieldHitTicks` (`?? 0`). A pre-4.14 save loads with no bubbles; they fill on each worker's next unload.
  - 4.16.0 Smoke Bomb adds, **additive within v13**: the `smoke` key in `upgrades` (same merge backfill), `state.smokeClouds` (deep-copied in `cloneGameState`, `[]` when missing), `state.smokeCooldown` (`?? 0`) and `state.smokeAuto` (`?? true`: an older save loads with the bomb ready and Auto on).
  - 4.17.0 Shock Prod adds, **additive within v13**: the `shock` key in `upgrades` (same merge backfill) and the optional `Enemy.calledOutAt` tick, absent on enemies from an older save (they are simply not called out).
  - 4.19.0 Trade Post adds, **additive within v13**: the `trade` key in `upgrades` (same merge backfill), `state.tradeCooldown` (`?? 0`), `state.tradeAuto` (`?? true`: an older save loads with Auto on, and nothing sells until the post is bought), `state.tradeLastGold` (`?? 0`) and `stats.tradeGold` (`?? 0`).
  - 4.25.0 Nexus Pulse adds, **additive within v13**: the `nexusPulse` key in `upgrades` (same merge backfill: an older save loads at level 0, no button), `state.pulseCooldown` (`?? 0`), `state.pulseAuto` (`?? true`), `state.pulseRingTicks` (renderer-only ring countdown, always loads as 0) and `stats.pulseUses` (`?? 0`).
  - 4.28.0 adds, **additive within v13**: `Agent.breakoutTicks`, `Agent.breakoutDx` and `Agent.breakoutDy` (`?? 0`): an older save loads with no breakout in progress.

All new fields carry `?? []` / `?? {}` / `?? 0` migration fallbacks.

## Other Migration Backfills

`migrateGameState()` also backfills the newer interaction fields with defensive defaults:

- `stats.eventTagsInspected`, `stats.touristClicks`, `stats.touristPassesClicked`
- `touristWorker.passId`, `touristWorker.lastClickedPassId`, `touristWorker.squishTicks`
- `lostDrone`
- `activeEvents[].revertOnExpire`
- `Enemy.targetKind` defaults to `"agent"`
- Existing saves with 3 agents still get `agent.active: true` defaulted on migration
- Legacy `string[]` log entries → `{ tick: 0, category: "system", message: entry }`

## Entity Spawn / Death Animation Fields

`ResourceNode`, `Enemy`, and `Agent` each carry a `spawnTick: number` field (set to `timers.tick` at creation/respawn/reboot). `Enemy` also carries `dyingTicks: number` (counts down from `DEATH_FADE_TICKS` after hp hits 0). Both fields are used **only in the renderer** (`FieldSvg.tsx`).

Rules for these fields:

- Always pass `state.timers.tick` when calling `makeNode`, `respawnNode`, `makeWorker`, or `spawnEnemy` at runtime. The initial-state factory (`createInitialGameState`) passes `0`, which the renderer treats as "no fade".
- Set `spawnTick` in `movement.ts` when a worker's reboot countdown reaches 0 (not in `combat.ts`).
- Migration must add `?? 0` fallbacks for both `spawnTick` and `dyingTicks` on all three entity types so loaded saves do not flash-in.
- **Do not use `dyingTicks` for any sim logic.** Movement, targeting, and combat all guard on `enemy.hp > 0`. Dying enemies linger in `state.enemies` for visual purposes only — they must not participate in gameplay.
- If you add a new entity type that spawns/despawns at runtime, follow the same pattern: `spawnTick` on the entity, set at construction, used only in the renderer.

### dyingTicks lifecycle

`resolveEnemyDeaths` (in `combat.ts`) owns the `dyingTicks` lifecycle: it sets the countdown on newly killed enemies, ticks it down for already-dying ones, and filters the array. **Order matters** — the countdown is set _before_ the filter runs so newly killed enemies are not immediately removed.

`Enemy.dyingTicks` counts from `DEATH_FADE_TICKS` (18) down to 0 after `hp` hits 0. While `dyingTicks > 0`, the enemy stays in `state.enemies` but is skipped by movement, targeting, and combat (all those paths already guarded on `hp > 0`). Removed from state once `dyingTicks` reaches 0.

### Temporary node fade-out

Temporary nodes use their existing `despawnAt` field for a fade-out warning: `despawnAlpha` begins fading 60 ticks before the deadline.

### Renderer helpers

In `FieldSvg.tsx`: `spawnAlpha(tick, spawnTick)`, `deathAlpha(dyingTicks)`, `despawnAlpha(tick, despawnAt)`. Each entity wraps its render in a `<g opacity={...}>` combining whichever alphas apply.

## App-Shell Version Banner

The app shell separately polls `/version` about every 5 minutes (and when the tab regains focus), extracts a flat semver from the response body, and compares it to `CURRENT_VERSION`. When the live version is newer, `App.tsx` shows a banner with `Refresh`, `Close`, and session-only `Don't Show Again`. The ignore state is intentionally **ephemeral** and is not part of save data or localStorage migration. The hidden admin panel also has a `Show Update Banner` action that forces the same banner path open using a preview patch version, so QA can exercise the refresh/dismiss controls without waiting for a deploy.
