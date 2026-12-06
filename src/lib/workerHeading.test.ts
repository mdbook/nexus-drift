import { describe, expect, it } from "vitest";
import { createInitialGameState } from "@/game/factories";
import type { Agent, GameState } from "@/game/types";
import { WorkerHeadingTracker } from "@/lib/workerHeading";

function fieldWith(task: Agent["task"], x: number, y: number): GameState {
  const game = createInitialGameState(5);
  const worker = game.agents[0];
  Object.assign(worker, { x, y, tx: x, ty: y, task, sprintTicks: 0, active: true });
  game.agents = [worker];
  return game;
}

const pose = (tracker: WorkerHeadingTracker, game: GameState, t: number, snap = false) =>
  tracker.update(game.agents, t, snap).get(game.agents[0].id)!;

describe("WorkerHeadingTracker", () => {
  it("turns a worker to face the way it travels", () => {
    const game = fieldWith("Hauling", 100, 100);
    const tracker = new WorkerHeadingTracker();
    pose(tracker, game, 0);
    let deg = 0;
    for (let t = 1; t <= 60; t++) {
      game.agents[0].x += 2;
      deg = pose(tracker, game, t).deg;
    }
    // Moving right, a shape drawn facing up needs +90 degrees.
    expect(deg).toBeCloseTo(90, 0);
  });

  it("faces its node while it works there, whatever its last step was", () => {
    const game = fieldWith("Mining", 100, 100);
    const worker = game.agents[0];
    Object.assign(worker, { tx: 100, ty: 60 });
    const tracker = new WorkerHeadingTracker();
    pose(tracker, game, 0);
    let deg = 90;
    for (let t = 1; t <= 60; t++) {
      worker.x = 100 + (t % 2 ? 0.5 : 0);
      deg = pose(tracker, game, t).deg;
    }
    // The node is straight above: facing up is 0 degrees.
    expect(Math.abs(deg)).toBeLessThan(1);
  });

  it("ramps work and rush up, and snaps them when asked", () => {
    const game = fieldWith("Hauling", 100, 100);
    const worker = game.agents[0];
    const tracker = new WorkerHeadingTracker();
    expect(pose(tracker, game, 0)).toMatchObject({ work: 0, rush: 0 });
    worker.task = "Mining";
    worker.sprintTicks = 5;
    const first = pose(tracker, game, 1);
    expect(first.work).toBeGreaterThan(0);
    expect(first.work).toBeLessThan(1);
    expect(first.rush).toBeGreaterThan(0);
    expect(first.rush).toBeLessThan(1);
    for (let t = 2; t <= 40; t++) pose(tracker, game, t);
    expect(pose(tracker, game, 41)).toMatchObject({ work: 1, rush: 1 });

    const fresh = new WorkerHeadingTracker();
    const other = fieldWith("Hauling", 100, 100);
    pose(fresh, other, 0, true);
    other.agents[0].task = "Mining";
    expect(pose(fresh, other, 1, true).work).toBe(1);
  });

  it("adds up the ground covered, and ignores a huge jump", () => {
    const game = fieldWith("Hauling", 100, 100);
    const tracker = new WorkerHeadingTracker();
    pose(tracker, game, 0);
    for (let t = 1; t <= 10; t++) {
      game.agents[0].x += 2;
      pose(tracker, game, t);
    }
    const covered = pose(tracker, game, 10).travel;
    expect(covered).toBeCloseTo(20, 5);
    game.agents[0].x += 400;
    expect(pose(tracker, game, 11).travel).toBe(covered);
  });

  it("banks into a turn, then levels out as it lines up", () => {
    const game = fieldWith("Hauling", 100, 100);
    const tracker = new WorkerHeadingTracker();
    pose(tracker, game, 0);
    for (let t = 1; t <= 40; t++) {
      game.agents[0].y -= 2;
      pose(tracker, game, t);
    }
    expect(pose(tracker, game, 40).bank).toBeCloseTo(0, 2);
    // Now heading right: a right turn banks positive.
    game.agents[0].x += 2;
    const into = pose(tracker, game, 41).bank;
    expect(into).toBeGreaterThan(0.5);
    for (let t = 42; t <= 100; t++) {
      game.agents[0].x += 2;
      pose(tracker, game, t);
    }
    expect(Math.abs(pose(tracker, game, 100).bank)).toBeLessThan(0.02);
  });
});
