import { describe, expect, it } from "vitest";
import { createInitialGameState, spawnEnemy } from "@/game/factories";
import { HeadingTracker } from "@/lib/enemyHeading";
import type { EnemyKind, GameState } from "@/game/types";

function fieldWith(kind: EnemyKind, x: number, y: number): GameState {
  const game = createInitialGameState(5);
  const enemy = spawnEnemy(game.rng, game.nextEnemyId++, 1, kind, 0);
  Object.assign(enemy, { x, y, targetId: null, targetKind: "agent" });
  game.enemies = [enemy];
  return game;
}

describe("HeadingTracker", () => {
  it("turns an enemy to face the way it travels, easing into the turn", () => {
    const game = fieldWith("mite", 100, 100);
    const tracker = new HeadingTracker();
    const start = tracker.update(game, 0).get(game.enemies[0].id)!.deg;

    // Travel straight right: a shape drawn facing up needs +90 degrees.
    let deg = start;
    for (let t = 1; t <= 40; t++) {
      game.enemies[0].x += 2;
      const next = tracker.update(game, t).get(game.enemies[0].id)!.deg;
      expect(Math.abs(next - 90)).toBeLessThanOrEqual(Math.abs(deg - 90) + 1e-9);
      deg = next;
    }
    expect(deg).toBeCloseTo(90, 1);
    // One tick into the turn it had not snapped there.
    const fresh = new HeadingTracker();
    const again = fieldWith("mite", 100, 100);
    const from = fresh.update(again, 0).get(again.enemies[0].id)!.deg;
    again.enemies[0].x += 2;
    const afterOne = fresh.update(again, 1).get(again.enemies[0].id)!.deg;
    expect(Math.abs(afterOne - 90)).toBeGreaterThan(1);
    expect(Math.abs(afterOne - 90)).toBeLessThan(Math.abs(from - 90));
  });

  it("changes nothing when the same frame is drawn twice", () => {
    const game = fieldWith("raider", 300, 200);
    const tracker = new HeadingTracker();
    tracker.update(game, 0);
    game.enemies[0].y += 3;
    const once = tracker.update(game, 1).get(game.enemies[0].id)!.deg;
    const twice = tracker.update(game, 1).get(game.enemies[0].id)!.deg;
    expect(twice).toBe(once);
  });

  it("faces its target, not its last step, once it is in reach", () => {
    const game = fieldWith("mite", 0, 0);
    const worker = game.agents[0];
    const enemy = game.enemies[0];
    Object.assign(enemy, { x: worker.x, y: worker.y + 10, targetId: worker.id });
    const tracker = new HeadingTracker();
    tracker.update(game, 0);
    // It sidesteps right, but the worker is straight above it.
    for (let t = 1; t <= 40; t++) {
      enemy.x = worker.x + (t % 2 ? 1.5 : 0);
      tracker.update(game, t);
    }
    const pose = tracker.update(game, 41).get(enemy.id)!;
    expect(pose.near).toBe(true);
    expect(Math.abs(pose.deg)).toBeLessThan(15);
  });

  it("snaps with no easing for reduced motion and forgets enemies that left", () => {
    const game = fieldWith("wisp", 100, 100);
    const tracker = new HeadingTracker();
    tracker.update(game, 0, true);
    game.enemies[0].y += 5;
    expect(tracker.update(game, 1, true).get(game.enemies[0].id)!.deg).toBeCloseTo(180, 6);

    const gone = game.enemies[0].id;
    game.enemies = [];
    for (let i = 0; i < 40; i++) {
      const extra = spawnEnemy(game.rng, game.nextEnemyId++, 1, "mite", 0);
      game.enemies = [extra];
      tracker.update(game, 2 + i);
    }
    expect(tracker.update(game, 50).has(gone)).toBe(false);
  });
});
