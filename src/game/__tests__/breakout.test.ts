import { describe, expect, it } from "vitest";
import { WORKER_AI } from "@/game/balance";
import { createInitialGameState, migrateGameState, spawnEnemy } from "@/game/factories";
import { breakoutHeading, stepWorkers } from "@/game/subsystems/movement";

const ring = (cx: number, cy: number, r: number, degs: number[]) =>
  degs.map((d) => ({ x: cx + Math.cos((d * Math.PI) / 180) * r, y: cy + Math.sin((d * Math.PI) / 180) * r }));

describe("surrounded worker breakout (4.28)", () => {
  it("heads through the widest gap when boxed in", () => {
    // Threats at 0, 90, 180 and 230 degrees: the widest gap runs 230 -> 360, centred on 295.
    const h = breakoutHeading(480, 300, ring(480, 300, 30, [0, 90, 180, 230]))!;
    expect(h).not.toBeNull();
    expect(Math.atan2(h.y, h.x)).toBeCloseTo((-65 * Math.PI) / 180, 5);
  });

  it("does nothing when the threats leave a wide opening", () => {
    expect(breakoutHeading(480, 300, ring(480, 300, 30, [0, 30, 60]))).toBeNull();
    expect(breakoutHeading(480, 300, ring(480, 300, 30, [0, 180]))).toBeNull();
  });

  it("treats a nearby field edge as a threat", () => {
    const x = 20 + WORKER_AI.breakoutEdgeReach / 2;
    const h = breakoutHeading(x, 300, ring(x, 300, 30, [-60, 60]));
    expect(h).toBeNull(); // only 2 real threats: below the minimum
    const h3 = breakoutHeading(x, 300, ring(x, 300, 30, [-60, 60, 0]));
    // 180 (wall), -60, 0, 60: widest gap is 60 -> 180 or 180 -> 300, both 120 deg, so boxed in.
    expect(h3).not.toBeNull();
    // Never straight into the wall (bearing 180 deg).
    expect(Math.abs(Math.atan2(h3!.y, h3!.x))).toBeLessThan((Math.PI * 3) / 4);
  });

  it("a surrounded worker holds one heading instead of weaving", () => {
    const state = createInitialGameState(4242);
    const miner = state.agents.find((a) => a.kind === "miner" && a.active)!;
    miner.x = 480;
    miner.y = 300;
    miner.damageTicks = 1;
    state.enemies = ring(480, 300, 28, [0, 90, 180, 250]).map((p) => {
      const e = spawnEnemy(state.rng, state.nextEnemyId++, 0, "mite", state.timers.tick);
      e.x = p.x;
      e.y = p.y;
      e.speed = 0;
      return e;
    });
    stepWorkers(state);
    expect(miner.breakoutTicks).toBeGreaterThan(0);
    const heading = Math.atan2(miner.evadeDy, miner.evadeDx);
    for (let i = 0; i < 10; i += 1) {
      stepWorkers(state);
      expect(Math.atan2(miner.evadeDy, miner.evadeDx)).toBeCloseTo(heading, 6);
    }
  });

  it("old saves load with no breakout in progress", () => {
    const state = createInitialGameState(7);
    const raw = JSON.parse(JSON.stringify(state));
    for (const a of raw.agents) {
      delete a.breakoutTicks;
      delete a.breakoutDx;
      delete a.breakoutDy;
    }
    const restored = migrateGameState(raw);
    expect(restored.agents.every((a) => a.breakoutTicks === 0 && a.breakoutDx === 0)).toBe(true);
  });
});
