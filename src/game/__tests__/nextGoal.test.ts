import { describe, expect, it } from "vitest";
import { PRESTIGE, PROGRESSION } from "@/game/balance";
import { upgradeDefs } from "@/game/data";
import { createInitialGameState } from "@/game/factories";
import { nextGoal } from "@/game/nextGoal";
import { computeDerived } from "@/game/selectors";
import type { DerivedState } from "@/game/types";

/** Derived state for a fresh colony with the director pinned at a given tier and score. */
function at(tier: number, score: number): DerivedState {
  const derived = computeDerived(createInitialGameState(1));
  return { ...derived, progression: { ...derived.progression, tier, rawTier: tier, score } };
}

describe("nextGoal", () => {
  it("points a fresh colony at Tier 1 and names what it unlocks", () => {
    const goal = nextGoal(createInitialGameState(1), at(0, PROGRESSION.tiersPerScore / 2));
    expect(goal.title).toBe("Tier 1 Probe");
    expect(goal.pct).toBeCloseTo(50);
    const tierOne = upgradeDefs.filter((def) => def.minTier === 1).map((def) => def.label);
    expect(goal.detail).toBe(`unlocks ${tierOne.slice(0, 2).join(", ")} +${tierOne.length - 2} more`);
    for (const name of tierOne) expect(goal.full).toContain(name);
  });

  it("names every unlock when there are only one or two", () => {
    const goal = nextGoal(createInitialGameState(1), at(1, PROGRESSION.tiersPerScore));
    const tierTwo = upgradeDefs.filter((def) => def.minTier === 2).map((def) => def.label);
    expect(tierTwo.length).toBeLessThanOrEqual(2);
    expect(goal.title).toBe("Tier 2 Skirmish");
    expect(goal.detail).toBe(`unlocks ${tierTwo.join(", ")}`);
    expect(goal.pct).toBe(0);
  });

  it("skips a tier that unlocks no upgrade and measures the whole way there", () => {
    const tiers = new Set(upgradeDefs.map((def) => def.minTier ?? 0));
    const gap = [1, 2, 3, 4].find((tier) => !tiers.has(tier + 1) && tiers.has(tier + 2));
    if (gap === undefined) return; // every tier unlocks something today
    const goal = nextGoal(createInitialGameState(1), at(gap, (gap + 1) * PROGRESSION.tiersPerScore));
    expect(goal.title).toContain(`Tier ${gap + 2}`);
    expect(goal.pct).toBeCloseTo(50);
  });

  it("switches to prestige once every tier gate is open, tracking the scarcer resource", () => {
    const top = Math.max(...upgradeDefs.map((def) => def.minTier ?? 0));
    const state = createInitialGameState(1);
    state.upgradeAutoMaster = "all";
    state.resources.gold = PRESTIGE.goldGate / 4;
    state.resources.gems = PRESTIGE.gemsGate * 10;
    const goal = nextGoal(state, at(top, top * PROGRESSION.tiersPerScore));
    expect(goal.title).toBe("Prestige");
    expect(goal.pct).toBeCloseTo(25);
    expect(goal.detail).toContain("gold");
  });

  it("says prestige needs Autobuy when the master switch is off", () => {
    const top = Math.max(...upgradeDefs.map((def) => def.minTier ?? 0));
    const state = createInitialGameState(1);
    state.upgradeAutoMaster = "none";
    expect(nextGoal(state, at(top, 999)).detail).toBe("needs Autobuy on");
  });

  it("names what still blocks a prestige whose bank is full", () => {
    const top = Math.max(...upgradeDefs.map((def) => def.minTier ?? 0));
    const state = createInitialGameState(1);
    state.upgradeAutoMaster = "all";
    state.resources.gold = PRESTIGE.goldGate * 2;
    state.resources.gems = PRESTIGE.gemsGate * 2;
    const derived = at(top, 999);
    expect(nextGoal(state, { ...derived, corruptedNodes: 1 }).detail).toBe(
      "waits for corrupted nodes to clear"
    );
    const enemy = createInitialGameState(1).enemies[0] ?? ({} as (typeof state.enemies)[number]);
    state.enemies = Array.from({ length: PRESTIGE.maxEnemies }, () => enemy);
    const crowded = nextGoal(state, derived);
    expect(crowded.detail).toBe(`waits for under ${PRESTIGE.maxEnemies} hostiles`);
    expect(crowded.pct).toBe(100);
  });

  it("never leaves the 0 to 100 range", () => {
    expect(nextGoal(createInitialGameState(1), at(0, -5)).pct).toBe(0);
    expect(nextGoal(createInitialGameState(1), at(0, 9999)).pct).toBe(100);
  });
});
