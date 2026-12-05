import { describe, expect, it } from "vitest";
import { WORKER_DEFENSE } from "@/game/balance";
import { createInitialGameState, migrateGameState, spawnEnemy } from "@/game/factories";
import { getUpgradeDef } from "@/game/data";
import { purchaseFailReason } from "@/game/purchases";
import { computeDerived } from "@/game/selectors";
import { stepCombat } from "@/game/subsystems/combat";
import { getTurretTargetScore } from "@/game/subsystems/turrets";
import { isCalledOut, shockDamageAtLevel } from "@/game/subsystems/workerDefense";

const SHOCK = WORKER_DEFENSE.shock;

/** The first miner out in the open with one raider in contact, Shock Prod at `level`. */
function attackedMiner(level: number) {
  const state = createInitialGameState(2024);
  state.upgrades.shock = level;
  const miner = state.agents.find((agent) => agent.kind === "miner" && agent.active)!;
  miner.x = 480;
  miner.y = 300;
  const raider = spawnEnemy(state.rng, state.nextEnemyId++, 0, "raider", state.timers.tick);
  raider.x = miner.x + 6;
  raider.y = miner.y;
  state.enemies = [raider];
  return { state, miner, raider };
}

describe("shock prod", () => {
  it("jolts an enemy in contact for the level's damage, on top of the base counter-hit", () => {
    const plain = attackedMiner(0);
    stepCombat(plain.state);
    const baseLoss = plain.raider.maxHp - plain.raider.hp;
    expect(plain.raider.calledOutAt).toBeUndefined();

    const { state, raider } = attackedMiner(3);
    stepCombat(state);
    expect(raider.maxHp - raider.hp).toBeCloseTo(baseLoss + shockDamageAtLevel(3));
    expect(raider.calledOutAt).toBe(state.timers.tick);
  });

  it("still jolts when the worker's dodge makes the hit miss", () => {
    const { state, miner, raider } = attackedMiner(1);
    state.upgrades.dodge = 1;
    stepCombat(state);
    expect(miner.hp).toBe(miner.maxHp);
    expect(raider.maxHp - raider.hp).toBeCloseTo(shockDamageAtLevel(1));
  });

  it("an enemy the jolt kills does not land its hit or use up the dodge", () => {
    const { state, miner, raider } = attackedMiner(1);
    state.upgrades.dodge = 1;
    raider.hp = shockDamageAtLevel(1) / 2;
    stepCombat(state);
    expect(raider.hp).toBeLessThanOrEqual(0);
    expect(miner.hp).toBe(miner.maxHp);
    expect(miner.dodgeCooldown).toBe(0);

    // Without the dodge the worker would have been hit: the dead raider still does nothing.
    const bare = attackedMiner(1);
    bare.raider.hp = shockDamageAtLevel(1) / 2;
    stepCombat(bare.state);
    expect(bare.miner.hp).toBe(bare.miner.maxHp);
  });

  it("leaves enemies out of reach alone, and a disabled worker cannot fire", () => {
    const { state, miner, raider } = attackedMiner(2);
    const far = spawnEnemy(state.rng, state.nextEnemyId++, 0, "mite", state.timers.tick);
    far.x = miner.x - 200;
    far.y = miner.y;
    state.enemies.push(far);
    miner.disabledTicks = 30;
    stepCombat(state);
    expect(far.hp).toBe(far.maxHp);
    expect(raider.hp).toBe(raider.maxHp);
    expect(raider.calledOutAt).toBeUndefined();
  });

  it("calls the jolted enemy out to the turrets until the call-out runs out", () => {
    const { state, raider } = attackedMiner(1);
    const turret = state.turrets[0];
    const before = getTurretTargetScore(state, turret, raider);
    stepCombat(state);
    expect(isCalledOut(state, raider)).toBe(true);
    const hpTerm = (raider.maxHp - raider.hp) * 0.1; // the score also reads hp, which the jolt lowered
    expect(getTurretTargetScore(state, turret, raider)).toBeCloseTo(before - SHOCK.turretScoreBonus - hpTerm);
    state.timers.tick += SHOCK.callOutTicks;
    expect(isCalledOut(state, raider)).toBe(false);
  });

  it("damage scales with level up to the cap, and the upgrade maxes out", () => {
    expect(shockDamageAtLevel(1)).toBe(SHOCK.damageBase);
    expect(shockDamageAtLevel(4)).toBe(SHOCK.damageBase + 3 * SHOCK.damagePerLevel);
    expect(shockDamageAtLevel(SHOCK.maxLevel + 4)).toBe(shockDamageAtLevel(SHOCK.maxLevel));
    const state = createInitialGameState(5);
    state.upgrades.shock = SHOCK.maxLevel;
    state.resources.gems = 1e9;
    const base = computeDerived(state);
    const derived = { ...base, progression: { ...base.progression, tier: 3 } };
    expect(getUpgradeDef("shock").maxLevel).toBe(SHOCK.maxLevel);
    expect(purchaseFailReason(state, "shock", { derived })).toBe("maxed");
    state.upgrades.shock = SHOCK.maxLevel - 1;
    expect(purchaseFailReason(state, "shock", { derived })).toBeUndefined();
  });

  it("shock levels do not raise the director score", () => {
    const state = createInitialGameState(3);
    const before = computeDerived(state);
    state.upgrades.shock = SHOCK.maxLevel;
    const after = computeDerived(state);
    expect(after.progression.score).toBe(before.progression.score);
    expect(after.defenseScore).toBeGreaterThan(before.defenseScore);
  });

  it("a save from before the prod loads with the upgrade at 0", () => {
    const old = JSON.parse(JSON.stringify(createInitialGameState(9))) as Record<string, unknown>;
    delete (old.upgrades as Record<string, unknown>).shock;
    expect(migrateGameState(old as never).upgrades.shock).toBe(0);
  });
});
