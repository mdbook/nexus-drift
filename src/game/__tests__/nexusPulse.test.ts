import { describe, expect, it } from "vitest";
import { advanceGame } from "@/game/advanceGame";
import { FLUX, NEXUS_PULSE } from "@/game/balance";
import { getUpgradeDef } from "@/game/data";
import { cloneGameState, createInitialGameState, migrateGameState, spawnEnemy } from "@/game/factories";
import { purchaseFailReason } from "@/game/purchases";
import { computeDerived } from "@/game/selectors";
import {
  firePulse,
  firePulseByHand,
  pulseCorruptionAtLevel,
  pulseDamageShareAtLevel,
  pulseReserve,
  stepNexusPulse,
} from "@/game/subsystems/nexusPulse";
import type { EnemyKind, GameState } from "@/game/types";
import { nextUpgradeCost } from "@/game/utils";

/** A colony with the Pulse at `level`, a full bank and `crowd` enemies on the field. */
function pulsing(level = 1, crowd = 3): GameState {
  const state = createInitialGameState(5);
  state.upgrades.nexusPulse = level;
  state.resources.cores = 5000;
  state.resources.flux = 5000;
  state.enemies = [];
  for (let i = 0; i < crowd; i++) addEnemy(state, "mite");
  return state;
}

function addEnemy(state: GameState, kind: EnemyKind) {
  const enemy = spawnEnemy(state.rng, state.nextEnemyId++, 0, kind, state.timers.tick);
  state.enemies.push(enemy);
  return enemy;
}

describe("Nexus Pulse", () => {
  it("does nothing until it is built", () => {
    const state = pulsing(0);
    expect(firePulse(state)).toBe(false);
    expect(state.resources.cores).toBe(5000);
    expect(state.stats.pulseUses).toBe(0);
  });

  it("is paid in cores and flux only, never gold", () => {
    const cost = Object.keys(NEXUS_PULSE.useCost).sort();
    expect(cost).toEqual(["cores", "flux"]);
    const base = getUpgradeDef("nexusPulse").baseCost;
    expect(Object.keys(base).sort()).toEqual(["cores", "flux"]);
    const state = pulsing(1);
    state.resources.gold = 0;
    expect(firePulse(state)).toBe(true);
    expect(state.resources.gold).toBe(0);
  });

  it("charges the use cost and starts the cooldown, which blocks a second use", () => {
    const state = pulsing();
    expect(firePulse(state)).toBe(true);
    expect(state.resources.cores).toBe(5000 - NEXUS_PULSE.useCost.cores);
    expect(state.resources.flux).toBe(5000 - NEXUS_PULSE.useCost.flux);
    expect(state.pulseCooldown).toBe(NEXUS_PULSE.cooldownTicks);
    expect(state.stats.pulseUses).toBe(1);
    expect(firePulse(state)).toBe(false);
    expect(state.resources.cores).toBe(5000 - NEXUS_PULSE.useCost.cores);
    stepNexusPulse(state);
    expect(state.pulseCooldown).toBe(NEXUS_PULSE.cooldownTicks - 1);
  });

  it("will not fire without the cores or flux to pay", () => {
    const state = pulsing();
    state.resources.flux = NEXUS_PULSE.useCost.flux - 1;
    expect(firePulse(state)).toBe(false);
    expect(state.pulseCooldown).toBe(0);
  });

  it("hits combat enemies and leaves corruptors alone", () => {
    const state = pulsing(2, 2);
    const corruptor = addEnemy(state, "corruptor");
    const hp = state.enemies.map((e) => e.hp);
    expect(firePulse(state)).toBe(true);
    state.enemies.forEach((enemy, i) => {
      if (enemy === corruptor) expect(enemy.hp).toBe(hp[i]);
      else expect(enemy.hp).toBe(hp[i] - Math.ceil(enemy.maxHp * pulseDamageShareAtLevel(2)));
    });
  });

  it("hits harder per level, up to the cap", () => {
    expect(pulseDamageShareAtLevel(2)).toBeGreaterThan(pulseDamageShareAtLevel(1));
    expect(pulseCorruptionAtLevel(2)).toBeGreaterThan(pulseCorruptionAtLevel(1));
    expect(pulseDamageShareAtLevel(NEXUS_PULSE.maxLevel + 3)).toBe(
      pulseDamageShareAtLevel(NEXUS_PULSE.maxLevel)
    );
    expect(pulseDamageShareAtLevel(NEXUS_PULSE.maxLevel)).toBeLessThan(0.5);
    expect(getUpgradeDef("nexusPulse").maxLevel).toBe(NEXUS_PULSE.maxLevel);
  });

  it("knocks corruption back, and clears a node that drops to the threshold", () => {
    const state = pulsing(1, 0);
    const [a, b] = state.nodes;
    a.corruption = 80;
    a.corrupted = true;
    b.corruption = 10;
    b.corrupted = true;
    expect(firePulse(state)).toBe(true);
    expect(a.corruption).toBe(80 - pulseCorruptionAtLevel(1));
    expect(a.corrupted).toBe(true);
    expect(b.corruption).toBe(0);
    expect(b.corrupted).toBe(false);
  });

  it("with nothing to hit the button keeps the pulse and the bank", () => {
    const state = pulsing(1, 0);
    state.nodes.forEach((node) => (node.corruption = 0));
    expect(firePulse(state)).toBe(false);
    expect(state.resources.cores).toBe(5000);
    expect(state.pulseCooldown).toBe(0);
  });

  it("the button logs a line", () => {
    const state = pulsing();
    expect(firePulseByHand(state)).toBe(true);
    expect(state.log[0]?.message ?? "").toContain("Nexus Pulse");
  });

  it("Auto waits for a crowd, and Auto off leaves it to the button", () => {
    const few = pulsing(1, NEXUS_PULSE.autoMinEnemies - 1);
    stepNexusPulse(few);
    expect(few.stats.pulseUses).toBe(0);

    const crowd = pulsing(1, NEXUS_PULSE.autoMinEnemies);
    stepNexusPulse(crowd);
    expect(crowd.stats.pulseUses).toBe(1);

    const manual = pulsing(1, NEXUS_PULSE.autoMinEnemies);
    manual.pulseAuto = false;
    stepNexusPulse(manual);
    expect(manual.stats.pulseUses).toBe(0);
    expect(firePulse(manual)).toBe(true);
  });

  it("Auto keeps the bank above the reserve after paying", () => {
    const state = pulsing(1, NEXUS_PULSE.autoMinEnemies);
    const tier = computeDerived(state).progression.tier;
    const reserve = pulseReserve(state, tier);
    expect(reserve.cores).toBeGreaterThan(0);
    // One use short of clearing the reserve on cores: Auto holds, the button still fires.
    state.resources.cores = reserve.cores + NEXUS_PULSE.useCost.cores - 1;
    stepNexusPulse(state);
    expect(state.stats.pulseUses).toBe(0);
    state.resources.cores += 1;
    stepNexusPulse(state);
    expect(state.stats.pulseUses).toBe(1);

    const flux = pulsing(1, NEXUS_PULSE.autoMinEnemies);
    flux.resources.flux = pulseReserve(flux, tier).flux + NEXUS_PULSE.useCost.flux - 1;
    stepNexusPulse(flux);
    expect(flux.stats.pulseUses).toBe(0);
    expect(firePulse(flux)).toBe(true);
  });

  it("Auto saves for the next pulse level, and every level fits under the flux cap", () => {
    const state = pulsing(2, NEXUS_PULSE.autoMinEnemies);
    const def = getUpgradeDef("nexusPulse");
    const next = nextUpgradeCost(def, 2);
    expect(pulseReserve(state, 5).cores).toBe(next.cores);
    expect(pulseReserve(state, 5).flux).toBe(next.flux);
    for (let level = 0; level < NEXUS_PULSE.maxLevel; level++) {
      expect(nextUpgradeCost(def, level).flux).toBeLessThanOrEqual(FLUX.softCap - NEXUS_PULSE.useCost.flux);
    }
    // Maxed: back to what the other open upgrades need.
    state.upgrades.nexusPulse = NEXUS_PULSE.maxLevel;
    expect(pulseReserve(state, 5).cores).toBeLessThan(next.cores ?? 0);
  });

  it("Auto does not save for a flux cost the bank can never hold", () => {
    const state = pulsing(NEXUS_PULSE.maxLevel, NEXUS_PULSE.autoMinEnemies);
    // Late Foundry and Archive levels cost more flux than the soft cap; Pack Shield is maxed.
    state.upgrades.foundry = 20;
    state.upgrades.archive = 20;
    state.upgrades.packShield = getUpgradeDef("packShield").maxLevel ?? 0;
    expect(nextUpgradeCost(getUpgradeDef("foundry"), 20).flux).toBeGreaterThan(FLUX.softCap);
    expect(nextUpgradeCost(getUpgradeDef("archive"), 20).flux).toBeGreaterThan(FLUX.softCap);
    expect(pulseReserve(state, 5).flux).toBe(0);
    state.resources.flux = NEXUS_PULSE.useCost.flux;
    stepNexusPulse(state);
    expect(state.stats.pulseUses).toBe(1);
  });

  it("Auto keeps the cores the dearest open upgrade needs", () => {
    const state = pulsing(NEXUS_PULSE.maxLevel, NEXUS_PULSE.autoMinEnemies);
    // Sentinel sits cheap while Focused Beam climbs: the reserve follows the dear one.
    state.upgrades.focusedBeam = 10;
    const beam = nextUpgradeCost(getUpgradeDef("focusedBeam"), 10).cores ?? 0;
    expect(nextUpgradeCost(getUpgradeDef("sentinel"), state.upgrades.sentinel).cores).toBeLessThan(beam);
    expect(pulseReserve(state, 5).cores).toBe(beam);
    state.resources.cores = beam + NEXUS_PULSE.useCost.cores - 1;
    stepNexusPulse(state);
    expect(state.stats.pulseUses).toBe(0);
    state.resources.cores = beam + NEXUS_PULSE.useCost.cores;
    stepNexusPulse(state);
    expect(state.stats.pulseUses).toBe(1);
  });

  it("Auto never holds back more flux than the cap less one use", () => {
    const state = pulsing(NEXUS_PULSE.maxLevel, NEXUS_PULSE.autoMinEnemies);
    expect(pulseReserve(state, 5).flux).toBeLessThanOrEqual(FLUX.softCap - NEXUS_PULSE.useCost.flux);
  });

  it("is a Tier 4 upgrade that costs no gold", () => {
    const state = createInitialGameState(5);
    state.resources.cores = 9999;
    state.resources.flux = 9999;
    expect(purchaseFailReason(state, "nexusPulse")).not.toBeNull();
    expect(getUpgradeDef("nexusPulse").minTier).toBe(NEXUS_PULSE.minTier);
  });

  it("runs inside the game loop and the ring counts down", () => {
    let state = pulsing(1, NEXUS_PULSE.autoMinEnemies);
    state.enemies.forEach((e) => (e.hp = 1e6));
    state = advanceGame(state);
    expect(state.stats.pulseUses).toBe(1);
    expect(state.pulseRingTicks).toBeLessThanOrEqual(NEXUS_PULSE.ringTicks);
    for (let i = 0; i < NEXUS_PULSE.ringTicks; i++) state = advanceGame(state);
    expect(state.pulseRingTicks).toBe(0);
  });

  it("survives a clone and loads a save from before the pulse as level 0", () => {
    const state = pulsing();
    firePulse(state);
    const copy = cloneGameState(state);
    expect(copy.pulseCooldown).toBe(state.pulseCooldown);
    expect(copy.stats.pulseUses).toBe(1);

    const old = JSON.parse(JSON.stringify(createInitialGameState(1)));
    delete old.pulseCooldown;
    delete old.pulseAuto;
    delete old.pulseRingTicks;
    delete old.upgrades.nexusPulse;
    delete old.stats.pulseUses;
    const loaded = migrateGameState(old as never);
    expect(loaded.upgrades.nexusPulse).toBe(0);
    expect(loaded.pulseCooldown).toBe(0);
    expect(loaded.pulseAuto).toBe(true);
    expect(loaded.stats.pulseUses).toBe(0);
  });
});
