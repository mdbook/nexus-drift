import { describe, expect, it } from "vitest";
import { HAULING, WORKER_DEFENSE } from "@/game/balance";
import { createInitialGameState, migrateGameState, spawnEnemy } from "@/game/factories";
import { computeDerived } from "@/game/selectors";
import { stepCombat } from "@/game/subsystems/combat";
import { stepWorkers } from "@/game/subsystems/movement";
import { dodgeCooldownAtLevel, dodgeWindowAtLevel, tryDodge } from "@/game/subsystems/workerDefense";

const DODGE = WORKER_DEFENSE.dodge;

/** The first miner out in the open with one raider in contact. */
function attackedMiner(dodgeLevel: number) {
  const state = createInitialGameState(2024);
  state.upgrades.dodge = dodgeLevel;
  const miner = state.agents.find((agent) => agent.kind === "miner" && agent.active)!;
  miner.x = 480;
  miner.y = 300;
  const raider = spawnEnemy(state.rng, state.nextEnemyId++, 0, "raider", state.timers.tick);
  raider.x = miner.x + 6;
  raider.y = miner.y;
  state.enemies = [raider];
  return { state, miner };
}

describe("dodge jets", () => {
  it("without the upgrade the hit lands", () => {
    const { state, miner } = attackedMiner(0);
    stepCombat(state);
    expect(miner.hp).toBeLessThan(miner.maxHp);
    expect(miner.dodgeTicks).toBe(0);
  });

  it("the first hit misses and opens a window, then the cooldown runs", () => {
    const { state, miner } = attackedMiner(1);
    stepCombat(state);
    expect(miner.hp).toBe(miner.maxHp);
    expect(miner.dodgeTicks).toBe(dodgeWindowAtLevel(1));
    expect(miner.dodgeCooldown).toBe(dodgeCooldownAtLevel(1));

    // Still inside the window: the next hit misses too.
    stepCombat(state);
    expect(miner.hp).toBe(miner.maxHp);

    // Window closed, dodge not ready yet: the hit lands.
    miner.dodgeTicks = 0;
    stepCombat(state);
    expect(miner.hp).toBeLessThan(miner.maxHp);
  });

  it("the window and the cooldown tick down as the worker moves", () => {
    const { state, miner } = attackedMiner(1);
    stepCombat(state);
    stepWorkers(state);
    expect(miner.dodgeTicks).toBe(dodgeWindowAtLevel(1) - 1);
    expect(miner.dodgeCooldown).toBe(dodgeCooldownAtLevel(1) - 1);
  });

  it("a worker that dodges at its node bolts instead of holding it", () => {
    const atNode = (dodgeLevel: number) => {
      const { state, miner } = attackedMiner(dodgeLevel);
      state.enemies[0].x = -500; // out of sight while the miner picks its node
      stepWorkers(state);
      state.timers.tick = 12; // a combat tick; tick 0 would re-pick a target every step
      const node = state.nodes.find((candidate) => candidate.id === miner.target)!;
      miner.x = node.x;
      miner.y = node.y;
      state.enemies[0].x = node.x + 6;
      state.enemies[0].y = node.y;
      return { state, miner };
    };

    // Not hit yet and only one enemy: an undamaged worker holds its node.
    const calm = atNode(0);
    stepWorkers(calm.state);
    expect(calm.miner.evadeTicks).toBe(0);

    // The dodge fires on the first hit, and the worker runs.
    const dodging = atNode(1);
    stepCombat(dodging.state);
    expect(dodging.miner.dodgeTicks).toBeGreaterThan(0);
    stepWorkers(dodging.state);
    expect(dodging.miner.evadeTicks).toBeGreaterThan(0);
  });

  it("a worker with a full pack is ready again sooner", () => {
    const { state, miner } = attackedMiner(1);
    miner.cargoLoad = HAULING.capacity.miner;
    expect(tryDodge(state, miner)).toBe(true);
    expect(miner.dodgeCooldown).toBe(Math.round(dodgeCooldownAtLevel(1) * DODGE.loadedCooldownScale));
  });

  it("levels lengthen the window and shorten the cooldown, and a worker is exposed at least half the time", () => {
    expect(dodgeWindowAtLevel(DODGE.maxLevel)).toBeGreaterThan(dodgeWindowAtLevel(1));
    expect(dodgeCooldownAtLevel(DODGE.maxLevel)).toBeLessThan(dodgeCooldownAtLevel(1));
    expect(dodgeWindowAtLevel(DODGE.maxLevel + 3)).toBe(dodgeWindowAtLevel(DODGE.maxLevel));
    expect(dodgeCooldownAtLevel(DODGE.maxLevel) * DODGE.loadedCooldownScale).toBeGreaterThan(
      dodgeWindowAtLevel(DODGE.maxLevel) * 2
    );
  });

  it("dodge levels do not raise the director score", () => {
    const state = createInitialGameState(3);
    const before = computeDerived(state);
    state.upgrades.dodge = DODGE.maxLevel;
    const after = computeDerived(state);
    expect(after.progression.score).toBe(before.progression.score);
    expect(after.defenseScore).toBeGreaterThan(before.defenseScore);
  });

  it("a save from before dodge loads with the upgrade at 0 and no dodge running", () => {
    const old = JSON.parse(JSON.stringify(createInitialGameState(9))) as Record<string, unknown>;
    delete (old.upgrades as Record<string, unknown>).dodge;
    for (const agent of old.agents as Array<Record<string, unknown>>) {
      delete agent.dodgeTicks;
      delete agent.dodgeCooldown;
    }
    const loaded = migrateGameState(old as never);
    expect(loaded.upgrades.dodge).toBe(0);
    expect(loaded.agents.every((agent) => agent.dodgeTicks === 0 && agent.dodgeCooldown === 0)).toBe(true);
  });
});
