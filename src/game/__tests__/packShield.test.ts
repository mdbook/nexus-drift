import { describe, expect, it } from "vitest";
import { COMBAT, WORKER_DEFENSE } from "@/game/balance";
import { createInitialGameState, migrateGameState, spawnEnemy } from "@/game/factories";
import { getUpgradeDef } from "@/game/data";
import { purchaseFailReason } from "@/game/purchases";
import { computeDerived } from "@/game/selectors";
import { stepCombat } from "@/game/subsystems/combat";
import { stepWorkers } from "@/game/subsystems/movement";
import { rechargeShield, shieldChargesAtLevel } from "@/game/subsystems/workerDefense";

const SHIELD = WORKER_DEFENSE.packShield;

/** The first miner out in the open with one raider in contact and its bubble filled for `level`. */
function attackedMiner(level: number) {
  const state = createInitialGameState(2024);
  state.upgrades.packShield = level;
  const miner = state.agents.find((agent) => agent.kind === "miner" && agent.active)!;
  miner.x = 480;
  miner.y = 300;
  rechargeShield(state, miner);
  const raider = spawnEnemy(state.rng, state.nextEnemyId++, 0, "raider", state.timers.tick);
  raider.x = miner.x + 6;
  raider.y = miner.y;
  state.enemies = [raider];
  return { state, miner, raider };
}

describe("pack shield", () => {
  it("without the upgrade there is no bubble and the hit lands", () => {
    const { state, miner } = attackedMiner(0);
    expect(miner.shieldCharges).toBe(0);
    stepCombat(state);
    expect(miner.hp).toBeLessThan(miner.maxHp);
  });

  it("soaks one hit per level, then hits land", () => {
    const { state, miner, raider } = attackedMiner(2);
    expect(miner.shieldCharges).toBe(2);
    stepCombat(state);
    raider.x = miner.x + 6; // walk it back in after the shove
    stepCombat(state);
    expect(miner.hp).toBe(miner.maxHp);
    expect(miner.shieldCharges).toBe(0);
    expect(miner.shieldHitTicks).toBe(SHIELD.hitTicks);
    raider.x = miner.x + 6;
    stepCombat(state);
    expect(miner.hp).toBeLessThan(miner.maxHp);
  });

  it("a pop shoves the attackers out of reach and leaves the rest of the field alone", () => {
    const { state, miner, raider } = attackedMiner(1);
    const far = spawnEnemy(state.rng, state.nextEnemyId++, 0, "mite", state.timers.tick);
    far.x = miner.x - 200;
    far.y = miner.y;
    state.enemies.push(far);
    stepCombat(state);
    expect(Math.hypot(raider.x - miner.x, raider.y - miner.y)).toBeCloseTo(SHIELD.knockback);
    expect(raider.x).toBeGreaterThan(miner.x); // pushed straight out, the way it came
    expect(SHIELD.knockback).toBeGreaterThan(COMBAT.detectionRadius);
    expect(far.x).toBe(miner.x - 200);
    stepCombat(state);
    expect(miner.hp).toBe(miner.maxHp); // nothing left in reach, so the next combat tick is quiet
    expect(miner.shieldCharges).toBe(0);
  });

  it("a ready dodge is used before a charge", () => {
    const { state, miner } = attackedMiner(1);
    state.upgrades.dodge = 1;
    stepCombat(state);
    expect(miner.dodgeTicks).toBeGreaterThan(0);
    expect(miner.shieldCharges).toBe(1);
  });

  it("a buy in the field does not fill the bubble; unloading at the pad does", () => {
    const { state, miner } = attackedMiner(0);
    state.enemies = [];
    state.upgrades.packShield = 3;
    stepWorkers(state);
    expect(miner.shieldCharges).toBe(0);

    miner.x = miner.homeX;
    miner.y = miner.homeY;
    miner.cargo.ore = 5;
    miner.cargoLoad = 999; // a full pack heads home, and it is already there
    stepWorkers(state);
    expect(miner.cargoLoad).toBe(0);
    expect(miner.shieldCharges).toBe(3);
  });

  it("a worker whose bubble is hit at its node bolts instead of holding it", () => {
    const { state, miner, raider } = attackedMiner(1);
    raider.x = -500; // out of sight while the miner picks its node
    stepWorkers(state);
    state.timers.tick = 12; // a combat tick; tick 0 would re-pick a target every step
    const node = state.nodes.find((candidate) => candidate.id === miner.target)!;
    miner.x = node.x;
    miner.y = node.y;
    raider.x = node.x + 6;
    raider.y = node.y;

    stepWorkers(state);
    expect(miner.evadeTicks).toBe(0); // untouched: holds the node

    stepCombat(state);
    expect(miner.hp).toBe(miner.maxHp);
    stepWorkers(state);
    expect(miner.evadeTicks).toBeGreaterThan(0);
  });

  it("a redeployed worker comes back with a full bubble", () => {
    const { state, miner } = attackedMiner(2);
    state.enemies = [];
    miner.shieldCharges = 0;
    miner.rebootTicks = 1;
    stepWorkers(state);
    expect(miner.rebootTicks).toBe(0);
    expect(miner.shieldCharges).toBe(2);
  });

  it("charges scale with level up to the cap, and the upgrade maxes out", () => {
    expect(shieldChargesAtLevel(0)).toBe(0);
    expect(shieldChargesAtLevel(3)).toBe(3 * SHIELD.chargesPerLevel);
    expect(shieldChargesAtLevel(SHIELD.maxLevel + 4)).toBe(shieldChargesAtLevel(SHIELD.maxLevel));
    const state = createInitialGameState(5);
    state.upgrades.packShield = SHIELD.maxLevel;
    state.resources.ore = 1e9;
    state.resources.flux = 1e9;
    const base = computeDerived(state);
    const derived = { ...base, progression: { ...base.progression, tier: 3 } };
    expect(getUpgradeDef("packShield").maxLevel).toBe(SHIELD.maxLevel);
    expect(purchaseFailReason(state, "packShield", { derived })).toBe("maxed");
    state.upgrades.packShield = SHIELD.maxLevel - 1;
    expect(purchaseFailReason(state, "packShield", { derived })).toBeUndefined();
  });

  it("shield levels do not raise the director score", () => {
    const state = createInitialGameState(3);
    const before = computeDerived(state);
    state.upgrades.packShield = SHIELD.maxLevel;
    const after = computeDerived(state);
    expect(after.progression.score).toBe(before.progression.score);
    expect(after.defenseScore).toBeGreaterThan(before.defenseScore);
  });

  it("a save from before the shield loads with the upgrade at 0 and no bubble", () => {
    const old = JSON.parse(JSON.stringify(createInitialGameState(9))) as Record<string, unknown>;
    delete (old.upgrades as Record<string, unknown>).packShield;
    for (const agent of old.agents as Array<Record<string, unknown>>) {
      delete agent.shieldCharges;
      delete agent.shieldHitTicks;
    }
    const loaded = migrateGameState(old as never);
    expect(loaded.upgrades.packShield).toBe(0);
    expect(loaded.agents.every((agent) => agent.shieldCharges === 0 && agent.shieldHitTicks === 0)).toBe(
      true
    );
  });
});
