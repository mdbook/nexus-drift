import { describe, expect, it } from "vitest";
import { WORKER_DEFENSE } from "@/game/balance";
import { getUpgradeDef } from "@/game/data";
import { cloneGameState, createInitialGameState, migrateGameState, spawnEnemy } from "@/game/factories";
import { purchaseFailReason } from "@/game/purchases";
import { computeDerived } from "@/game/selectors";
import { stepCombat } from "@/game/subsystems/combat";
import {
  inSmoke,
  smokeCooldownAtLevel,
  smokeDurationAtLevel,
  smokeTarget,
  stepSmoke,
  throwSmoke,
} from "@/game/subsystems/workerDefense";
import { pickEnemyTarget } from "@/game/targeting";

const SMOKE = WORKER_DEFENSE.smoke;

/** The first miner out in the open with one raider in contact, the Smoke Bomb at `level`. */
function attackedMiner(level: number) {
  const state = createInitialGameState(2024);
  state.upgrades.smoke = level;
  const miner = state.agents.find((agent) => agent.kind === "miner" && agent.active)!;
  miner.x = 480;
  miner.y = 300;
  const raider = spawnEnemy(state.rng, state.nextEnemyId++, 0, "raider", state.timers.tick);
  raider.x = miner.x + 6;
  raider.y = miner.y;
  state.enemies = [raider];
  return { state, miner, raider };
}

describe("smoke bomb", () => {
  it("without the upgrade nothing is thrown and the hit lands", () => {
    const { state, miner } = attackedMiner(0);
    stepCombat(state);
    expect(state.smokeClouds).toHaveLength(0);
    expect(throwSmoke(state)).toBe(false);
    expect(miner.hp).toBeLessThan(miner.maxHp);
  });

  it("Auto drops a cloud on a worker about to be hit, and enemies in it cannot land a hit", () => {
    const { state, miner } = attackedMiner(1);
    expect(state.smokeAuto).toBe(true);
    stepCombat(state);
    expect(miner.hp).toBe(miner.maxHp);
    expect(state.smokeClouds).toHaveLength(1);
    expect(state.smokeClouds[0]).toMatchObject({ x: miner.x, y: miner.y, ticks: smokeDurationAtLevel(1) });
    expect(state.smokeCooldown).toBe(smokeCooldownAtLevel(1));
    // The bomb is spent, the raider is still on the worker, and its hits keep missing while the cloud is up.
    stepCombat(state);
    expect(miner.hp).toBe(miner.maxHp);
    state.smokeClouds = [];
    stepCombat(state);
    expect(miner.hp).toBeLessThan(miner.maxHp);
  });

  it("with Auto off the button throws it, and both share the one cooldown", () => {
    const { state, miner } = attackedMiner(1);
    state.smokeAuto = false;
    stepCombat(state);
    expect(state.smokeClouds).toHaveLength(0);
    expect(miner.hp).toBeLessThan(miner.maxHp);

    expect(throwSmoke(state)).toBe(true);
    expect(state.smokeClouds).toHaveLength(1);
    expect(state.smokeCooldown).toBe(smokeCooldownAtLevel(1));
    expect(throwSmoke(state)).toBe(false);

    // Auto finds the bomb on cooldown as well.
    state.smokeAuto = true;
    state.smokeClouds = [];
    const hp = miner.hp;
    stepCombat(state);
    expect(state.smokeClouds).toHaveLength(0);
    expect(miner.hp).toBeLessThan(hp);
  });

  it("an enemy in smoke sees no workers; one outside still does", () => {
    const { state, miner, raider } = attackedMiner(1);
    expect(pickEnemyTarget(raider, state)?.id).toBe(miner.id);
    expect(throwSmoke(state)).toBe(true);
    expect(inSmoke(state, raider.x, raider.y)).toBe(true);
    expect(pickEnemyTarget(raider, state)).toBeNull();
    raider.x = miner.x + SMOKE.radius + 10;
    expect(inSmoke(state, raider.x, raider.y)).toBe(false);
    expect(pickEnemyTarget(raider, state)).not.toBeNull();
  });

  it("the button picks the worker with the most enemies on it, and holds the bomb when nobody is in danger", () => {
    const { state, miner, raider } = attackedMiner(1);
    const other = state.agents.find((agent) => agent.active && agent.id !== miner.id)!;
    other.x = 800;
    other.y = 300;
    for (const dx of [10, -10]) {
      const mite = spawnEnemy(state.rng, state.nextEnemyId++, 0, "mite", state.timers.tick);
      mite.x = other.x + dx;
      mite.y = other.y;
      state.enemies.push(mite);
    }
    expect(smokeTarget(state)?.id).toBe(other.id);
    state.enemies = [raider];
    expect(smokeTarget(state)?.id).toBe(miner.id);

    raider.x = miner.x + SMOKE.dangerRadius + 400;
    raider.y = 60;
    const near = state.agents.some(
      (agent) => agent.active && Math.hypot(agent.x - raider.x, agent.y - raider.y) < SMOKE.dangerRadius
    );
    expect(near).toBe(false);
    expect(smokeTarget(state)).toBeNull();
    expect(throwSmoke(state)).toBe(false);
    expect(state.smokeCooldown).toBe(0);
  });

  it("clouds clear and the cooldown runs down", () => {
    const { state } = attackedMiner(1);
    throwSmoke(state);
    for (let tick = 0; tick < smokeDurationAtLevel(1) - 1; tick += 1) stepSmoke(state);
    expect(state.smokeClouds).toHaveLength(1);
    stepSmoke(state);
    expect(state.smokeClouds).toHaveLength(0);
    expect(state.smokeCooldown).toBe(smokeCooldownAtLevel(1) - smokeDurationAtLevel(1));
    for (let tick = 0; tick < smokeCooldownAtLevel(1); tick += 1) stepSmoke(state);
    expect(state.smokeCooldown).toBe(0);
    expect(throwSmoke(state)).toBe(true);
  });

  it("a ready dodge and a charged bubble are spent before the bomb", () => {
    const { state, miner, raider } = attackedMiner(1);
    state.upgrades.dodge = 1;
    miner.shieldCharges = 1;
    stepCombat(state);
    expect(miner.dodgeTicks).toBeGreaterThan(0);
    expect(state.smokeClouds).toHaveLength(0);
    miner.dodgeTicks = 0;
    stepCombat(state);
    expect(miner.shieldCharges).toBe(0);
    expect(state.smokeClouds).toHaveLength(0);
    raider.x = miner.x + 6; // walk it back in after the shove
    stepCombat(state);
    expect(state.smokeClouds).toHaveLength(1);
    expect(miner.hp).toBe(miner.maxHp);
  });

  it("each level lasts longer and recharges sooner, up to the cap", () => {
    expect(smokeDurationAtLevel(2)).toBeGreaterThan(smokeDurationAtLevel(1));
    expect(smokeCooldownAtLevel(2)).toBeLessThan(smokeCooldownAtLevel(1));
    expect(smokeDurationAtLevel(SMOKE.maxLevel + 3)).toBe(smokeDurationAtLevel(SMOKE.maxLevel));
    expect(smokeCooldownAtLevel(SMOKE.maxLevel + 3)).toBe(smokeCooldownAtLevel(SMOKE.maxLevel));
    // The bomb is never back before its own cloud has cleared.
    expect(smokeCooldownAtLevel(SMOKE.maxLevel)).toBeGreaterThan(smokeDurationAtLevel(SMOKE.maxLevel));

    const def = getUpgradeDef("smoke");
    expect(def.maxLevel).toBe(SMOKE.maxLevel);
    expect(def.minTier).toBeUndefined(); // open from the start
    expect(Object.keys(def.baseCost)).toEqual(["energy"]);
    const state = createInitialGameState(5);
    state.resources.energy = 1e9;
    expect(purchaseFailReason(state, "smoke")).toBeUndefined();
    state.upgrades.smoke = SMOKE.maxLevel;
    expect(purchaseFailReason(state, "smoke")).toBe("maxed");
  });

  it("smoke levels do not raise the director score", () => {
    const state = createInitialGameState(3);
    const before = computeDerived(state);
    state.upgrades.smoke = SMOKE.maxLevel;
    const after = computeDerived(state);
    expect(after.progression.score).toBe(before.progression.score);
    expect(after.defenseScore).toBeGreaterThan(before.defenseScore);
  });

  it("clouds survive a clone, and a save from before the bomb loads ready with Auto on", () => {
    const { state } = attackedMiner(1);
    throwSmoke(state);
    const copy = cloneGameState(state);
    expect(copy.smokeClouds).toEqual(state.smokeClouds);
    expect(copy.smokeClouds[0]).not.toBe(state.smokeClouds[0]);
    expect(copy.smokeCooldown).toBe(state.smokeCooldown);

    const old = JSON.parse(JSON.stringify(createInitialGameState(9))) as Record<string, unknown>;
    delete (old.upgrades as Record<string, unknown>).smoke;
    delete old.smokeClouds;
    delete old.smokeCooldown;
    delete old.smokeAuto;
    const loaded = migrateGameState(old as never);
    expect(loaded.upgrades.smoke).toBe(0);
    expect(loaded.smokeClouds).toEqual([]);
    expect(loaded.smokeCooldown).toBe(0);
    expect(loaded.smokeAuto).toBe(true);
  });
});
