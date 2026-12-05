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
    state.enemies = Array.from({ length: PRESTIGE.maxEnemies }, () => ({ ...enemy, hp: 10 }));
    const crowded = nextGoal(state, derived);
    expect(crowded.detail).toBe(`waits for under ${PRESTIGE.maxEnemies} hostiles`);
    expect(crowded.pct).toBe(100);
  });

  it("shows a paid-for worker that is waiting on the sector level", () => {
    const state = createInitialGameState(1);
    state.upgrades.miner = 3;
    state.level = 3;
    const derived = at(0, 0);
    state.xp = derived.targetXp / 2;
    const goal = nextGoal(state, derived);
    expect(goal.title).toBe("Sector 6");
    expect(goal.detail).toBe("sends out your second miner");
    expect(goal.full).toContain("is paid for and deploys at sector level 6");
    expect(goal.pct).toBeCloseTo((3.5 / 6) * 100);
  });

  it("names every waiting kind, and the third worker once the second is out", () => {
    const state = createInitialGameState(1);
    state.upgrades.miner = 3;
    state.upgrades.bot = 3;
    state.level = 1;
    expect(nextGoal(state, at(0, 0)).detail).toBe("sends out your second miner and runner");
    state.upgrades.drill = 3;
    expect(nextGoal(state, at(0, 0)).detail).toBe("sends out your second crew");

    state.upgrades.miner = 6;
    state.level = 14;
    state.xp = 0;
    const third = nextGoal(state, at(0, 0));
    expect(third.title).toBe("Sector 22");
    expect(third.detail).toBe("sends out your third miner");
    expect(third.pct).toBeCloseTo(50);
  });

  it("keeps the tier goal while it is closer, and when no worker is waiting", () => {
    const state = createInitialGameState(1);
    state.upgrades.miner = 3;
    state.level = 2;
    expect(nextGoal(state, at(0, PROGRESSION.tiersPerScore * 0.9)).title).toBe("Tier 1 Probe");
    state.level = 10; // the second miner is out, the third is not bought
    expect(nextGoal(state, at(0, 0)).title).toBe("Tier 1 Probe");
    state.upgrades.miner = 9;
    state.level = 99; // past every slot gate
    expect(nextGoal(state, at(0, 0)).title).toBe("Tier 1 Probe");
  });

  it("never leaves the 0 to 100 range", () => {
    expect(nextGoal(createInitialGameState(1), at(0, -5)).pct).toBe(0);
    expect(nextGoal(createInitialGameState(1), at(0, 9999)).pct).toBe(100);
  });
});
