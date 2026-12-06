import { describe, expect, it } from "vitest";
import { WORKER_AI } from "@/game/balance";
import { WORLD_H, WORLD_W } from "@/game/constants";
import { createInitialGameState, spawnEnemy } from "@/game/factories";
import { edgePush, stepWorkers } from "@/game/subsystems/movement";

/** The first miner at (x, y) with one mite `dx, dy` away from it. */
function chasedMiner(x: number, y: number, dx: number, dy: number) {
  const state = createInitialGameState(2024);
  const miner = state.agents.find((agent) => agent.kind === "miner" && agent.active)!;
  miner.x = x;
  miner.y = y;
  const mite = spawnEnemy(state.rng, state.nextEnemyId++, 0, "mite", state.timers.tick);
  mite.x = x + dx;
  mite.y = y + dy;
  state.enemies = [mite];
  return { state, miner, mite };
}

describe("edge push", () => {
  it("is zero beyond the buffer, so mid-field evasion is untouched", () => {
    expect(edgePush(WORLD_W / 2, WORLD_H / 2)).toEqual({ x: 0, y: 0 });
    expect(edgePush(20 + WORKER_AI.edgeBuffer, 50 + WORKER_AI.edgeBuffer)).toEqual({ x: 0, y: 0 });
  });

  it("points inward at every edge and grows as the worker gets closer", () => {
    const midX = WORLD_W / 2;
    const midY = WORLD_H / 2;
    expect(edgePush(50, midY).x).toBeGreaterThan(0);
    expect(edgePush(WORLD_W - 50, midY).x).toBeLessThan(0);
    expect(edgePush(midX, 80).y).toBeGreaterThan(0);
    expect(edgePush(midX, WORLD_H - 62).y).toBeLessThan(0);
    expect(edgePush(30, midY).x).toBeGreaterThan(edgePush(90, midY).x);
    // Capped right at the wall: no blow-up when the worker is clamped onto it.
    expect(edgePush(20, midY).x).toBe(edgePush(24, midY).x);
  });

  it("a worker chased toward the left edge slides along it instead of pinning itself", () => {
    const { state, miner, mite } = chasedMiner(50, WORLD_H / 2, 40, 12);
    for (let tick = 0; tick < 90; tick += 1) {
      // The mite keeps its station inland of the worker, herding it at the wall.
      mite.x = miner.x + 40;
      mite.y = miner.y + 12;
      stepWorkers(state);
    }
    expect(miner.evadeTicks).toBeGreaterThan(0);
    expect(miner.x).toBeGreaterThan(20); // not clamped onto the edge
    expect(miner.y).toBeLessThan(WORLD_H / 2 - 20); // ran along the wall, away from the mite
  });

  it("a worker fleeing mid-field runs straight away from the threat", () => {
    const { state, miner } = chasedMiner(WORLD_W / 2, WORLD_H / 2, 30, 0);
    for (let tick = 0; tick < 20; tick += 1) stepWorkers(state);
    expect(miner.evadeDx).toBeLessThan(-0.95);
  });
});
