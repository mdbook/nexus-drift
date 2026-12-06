import { describe, expect, it } from "vitest";
import { WORKER_DEFENSE } from "@/game/balance";
import { getUpgradeDef } from "@/game/data";
import { isCloaked } from "@/game/enemyUtils";
import { cloneGameState, createInitialGameState, migrateGameState, spawnEnemy } from "@/game/factories";
import { purchaseFailReason } from "@/game/purchases";
import { computeDerived } from "@/game/selectors";
import { stepEnemies, stepWorkers } from "@/game/subsystems/movement";
import {
  stepTarPatches,
  tarCooldownAtLevel,
  tarSlowAtLevel,
  tarSpeedFactor,
} from "@/game/subsystems/workerDefense";
import type { GameState } from "@/game/types";

const TAR = WORKER_DEFENSE.tar;

/** The first miner out in the open with one mite right on top of it. */
function chasedMiner(tarLevel: number) {
  const state = createInitialGameState(4242);
  state.upgrades.tar = tarLevel;
  const miner = state.agents.find((agent) => agent.kind === "miner" && agent.active)!;
  miner.x = 480;
  miner.y = 300;
  miner.damageTicks = 1;
  const mite = spawnEnemy(state.rng, state.nextEnemyId++, 0, "mite", state.timers.tick);
  mite.x = miner.x + 20;
  mite.y = miner.y;
  state.enemies = [mite];
  return { state, miner, mite };
}

function moved(state: GameState, from: { x: number; y: number }) {
  const enemy = state.enemies[0];
  return Math.hypot(enemy.x - from.x, enemy.y - from.y);
}

describe("tar sprayer", () => {
  it("does nothing until the upgrade is bought", () => {
    const { state, miner } = chasedMiner(0);
    stepWorkers(state);
    expect(miner.evadeTicks).toBeGreaterThan(0);
    expect(state.tarPatches).toHaveLength(0);
  });

  it("a fleeing worker drops one patch, then waits out its cooldown", () => {
    const { state, miner } = chasedMiner(1);
    const at = { x: miner.x, y: miner.y };
    stepWorkers(state);
    expect(state.tarPatches).toHaveLength(1);
    expect(state.tarPatches[0]).toMatchObject({ x: at.x, y: at.y, ticks: TAR.durationTicks });
    expect(miner.tarCooldown).toBe(tarCooldownAtLevel(1));

    stepWorkers(state);
    expect(state.tarPatches).toHaveLength(1);
    expect(miner.tarCooldown).toBe(tarCooldownAtLevel(1) - 1);
  });

  it("a worker does not spray at a threat it cannot see", () => {
    const { state, miner } = chasedMiner(1);
    const warden = spawnEnemy(state.rng, state.nextEnemyId++, 0, "warden", state.timers.tick);
    warden.x = miner.x + 20;
    warden.y = miner.y;
    state.enemies = [warden];
    expect(isCloaked(warden)).toBe(true);
    stepWorkers(state);
    expect(miner.evadeTicks).toBeGreaterThan(0);
    expect(state.tarPatches).toHaveLength(0);
    expect(miner.tarCooldown).toBe(0);

    // A mite in plain sight beside the cloaked warden does set it off.
    const mite = spawnEnemy(state.rng, state.nextEnemyId++, 0, "mite", state.timers.tick);
    mite.x = miner.x - 20;
    mite.y = miner.y;
    state.enemies.push(mite);
    stepWorkers(state);
    expect(state.tarPatches).toHaveLength(1);
  });

  it("an enemy standing in tar covers less ground than one on clean dirt", () => {
    const clean = createInitialGameState(77);
    const mite = spawnEnemy(clean.rng, clean.nextEnemyId++, 0, "mite", 0);
    mite.x = 120;
    mite.y = 300;
    clean.enemies = [mite];
    const tarred = cloneGameState(clean);
    tarred.tarPatches = [{ id: 1, x: 120, y: 300, ticks: TAR.durationTicks, slow: tarSlowAtLevel(1) }];

    stepEnemies(clean);
    stepEnemies(tarred);

    const cleanDist = moved(clean, { x: 120, y: 300 });
    expect(cleanDist).toBeGreaterThan(0);
    expect(moved(tarred, { x: 120, y: 300 })).toBeCloseTo(cleanDist * tarSlowAtLevel(1), 6);
  });

  it("only slows what is inside the patch, and the stickiest patch wins", () => {
    const state = createInitialGameState(1);
    state.tarPatches = [
      { id: 1, x: 100, y: 100, ticks: 10, slow: 0.6 },
      { id: 2, x: 110, y: 100, ticks: 10, slow: 0.4 },
    ];
    expect(tarSpeedFactor(state, 105, 100)).toBe(0.4);
    expect(tarSpeedFactor(state, 100 - TAR.radius, 100)).toBe(0.6);
    expect(tarSpeedFactor(state, 100, 100 + TAR.radius * 3)).toBe(1);
  });

  it("patches dry up", () => {
    const state = createInitialGameState(1);
    state.tarPatches = [{ id: 1, x: 0, y: 0, ticks: 2, slow: 0.6 }];
    stepTarPatches(state);
    expect(state.tarPatches).toHaveLength(1);
    stepTarPatches(state);
    expect(state.tarPatches).toHaveLength(0);
  });

  it("levels make tar stickier and more frequent, and the upgrade caps out", () => {
    expect(tarSlowAtLevel(TAR.maxLevel)).toBeLessThan(tarSlowAtLevel(1));
    expect(tarSlowAtLevel(TAR.maxLevel)).toBeGreaterThan(0.25);
    expect(tarCooldownAtLevel(TAR.maxLevel)).toBeLessThan(tarCooldownAtLevel(1));
    expect(tarCooldownAtLevel(TAR.maxLevel)).toBeGreaterThan(TAR.durationTicks);
    expect(tarSlowAtLevel(TAR.maxLevel + 5)).toBe(tarSlowAtLevel(TAR.maxLevel));

    const state = createInitialGameState(1);
    state.upgrades.tar = TAR.maxLevel;
    state.resources.ore = 1e9;
    state.resources.energy = 1e9;
    const base = computeDerived(state);
    const derived = { ...base, progression: { ...base.progression, tier: 3 } };
    expect(getUpgradeDef("tar").maxLevel).toBe(TAR.maxLevel);
    expect(purchaseFailReason(state, "tar", { derived })).toBe("maxed");
    state.upgrades.tar = TAR.maxLevel - 1;
    expect(purchaseFailReason(state, "tar", { derived })).toBeUndefined();
    // Tier 0: the tile is still locked.
    expect(purchaseFailReason(state, "tar")).toBe("locked");
  });

  it("tar levels do not raise the director score", () => {
    const state = createInitialGameState(3);
    const before = computeDerived(state);
    state.upgrades.tar = TAR.maxLevel;
    const after = computeDerived(state);
    expect(after.progression.score).toBe(before.progression.score);
    expect(after.defenseScore).toBeGreaterThan(before.defenseScore);
  });

  it("a save from before tar loads with the upgrade at 0 and no patches", () => {
    const old = JSON.parse(JSON.stringify(createInitialGameState(9))) as Record<string, unknown>;
    delete old.tarPatches;
    delete (old.upgrades as Record<string, unknown>).tar;
    for (const agent of old.agents as Array<Record<string, unknown>>) delete agent.tarCooldown;

    const loaded = migrateGameState(old as never);
    expect(loaded.upgrades.tar).toBe(0);
    expect(loaded.tarPatches).toEqual([]);
    expect(loaded.agents.every((agent) => agent.tarCooldown === 0)).toBe(true);
  });
});
