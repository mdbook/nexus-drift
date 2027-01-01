import { describe, expect, it } from "vitest";
import { createInitialGameState, spawnEnemy } from "@/game/factories";
import { nextGoal } from "@/game/nextGoal";
import { computeDerived } from "@/game/selectors";
import { pulseHasTarget } from "@/game/subsystems/nexusPulse";
import { smokeTarget } from "@/game/subsystems/workerDefense";
import type { GameState } from "@/game/types";

/** A roaming (cloaked) warden sitting on the first active worker. */
function hiddenWardenOnWorker(): GameState {
  const state = createInitialGameState(4242);
  const worker = state.agents.find((a) => a.active)!;
  worker.x = 480;
  worker.y = 300;
  const warden = spawnEnemy(state.rng, state.nextEnemyId++, 0, "warden", state.timers.tick);
  warden.x = worker.x + 10;
  warden.y = worker.y;
  warden.permanentCloak = true;
  warden.latchedWorkerId = null;
  state.enemies = [warden];
  state.nodes.forEach((node) => (node.corruption = 0));
  return state;
}

describe("cloaked enemies stay off the HUD and buttons (4.28)", () => {
  it("the Combat counter skips a roaming warden but the sim still counts it", () => {
    const derived = computeDerived(hiddenWardenOnWorker());
    expect(derived.visibleCombatThreats).toBe(0);
    expect(derived.combatThreats).toBe(1);
  });

  it("a hidden warden does not light up Smoke or Nexus Pulse", () => {
    const state = hiddenWardenOnWorker();
    expect(smokeTarget(state)).toBeNull();
    expect(pulseHasTarget(state)).toBe(false);
    state.enemies[0].latchedWorkerId = state.agents.find((a) => a.active)!.id;
    expect(smokeTarget(state)).not.toBeNull();
    expect(pulseHasTarget(state)).toBe(true);
  });

  it("wrecks still fading out do not hold the prestige line back", () => {
    const state = createInitialGameState(7);
    state.upgradeAutoMaster = "all";
    state.resources.gold = 1e9;
    state.resources.gems = 1e9;
    state.enemies = Array.from({ length: 14 }, () => {
      const e = spawnEnemy(state.rng, state.nextEnemyId++, 0, "mite", state.timers.tick);
      e.hp = 0;
      return e;
    });
    const goal = nextGoal(state, computeDerived(state));
    console.log("GOAL", JSON.stringify(goal));
    expect(JSON.stringify(goal)).not.toContain("hostiles");
  });
});
