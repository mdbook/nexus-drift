import { describe, expect, it } from "vitest";
import { createInitialGameState } from "@/game/factories";
import type { GameState } from "@/game/types";
import { DefenderPoseTracker, angleToDeg } from "@/lib/defenderPose";

function field(): GameState {
  const game = createInitialGameState(5);
  game.turrets = game.turrets.slice(0, 1);
  game.missileSilos = game.missileSilos.slice(0, 1);
  game.scouts = game.scouts.slice(0, 1);
  game.sentinels = game.sentinels.slice(0, 1);
  Object.assign(game.turrets[0], { angle: 0, cooldown: 3 });
  Object.assign(game.missileSilos[0], { angle: 0 });
  Object.assign(game.scouts[0], { angle: 0, targetId: null });
  Object.assign(game.sentinels[0], { angle: 0, cooldown: 3, task: "Patrolling" });
  return game;
}

describe("DefenderPoseTracker", () => {
  it("starts a turret far from its last shot and resets it when the cooldown goes up", () => {
    const game = field();
    const tracker = new DefenderPoseTracker();
    const get = (t: number) => tracker.update(game, t).turrets.get(game.turrets[0].id)!;
    expect(get(0).sinceShot).toBeGreaterThan(500);
    game.turrets[0].cooldown = 2;
    expect(get(1).sinceShot).toBeGreaterThan(500);
    game.turrets[0].cooldown = 20;
    expect(get(2).sinceShot).toBe(0);
    game.turrets[0].cooldown = 19;
    expect(get(3.5).sinceShot).toBeCloseTo(1.5, 5);
  });

  it("does the same for a sentinel strike", () => {
    const game = field();
    const tracker = new DefenderPoseTracker();
    const get = (t: number) => tracker.update(game, t).sentinels.get(game.sentinels[0].id)!;
    expect(get(0).sinceStrike).toBeGreaterThan(500);
    game.sentinels[0].cooldown = 30;
    expect(get(1).sinceStrike).toBe(0);
    expect(get(4).sinceStrike).toBe(3);
  });

  it("eases a turret and a silo the short way round", () => {
    const game = field();
    const tracker = new DefenderPoseTracker();
    tracker.update(game, 0);
    // From facing right (90) to just past straight up (-10 + 360), the short way is back through 0, not up through 180.
    game.turrets[0].angle = -Math.PI / 2 - 0.2;
    game.missileSilos[0].angle = -Math.PI / 2 - 0.2;
    let poses = tracker.update(game, 1);
    expect(poses.turrets.get(game.turrets[0].id)!.aim).toBeLessThan(90);
    expect(poses.turrets.get(game.turrets[0].id)!.aim).toBeGreaterThan(0);
    for (let t = 2; t <= 60; t++) poses = tracker.update(game, t);
    expect(poses.turrets.get(game.turrets[0].id)!.aim).toBeCloseTo(angleToDeg(-Math.PI / 2 - 0.2), 0);
    expect(poses.silos.get(game.missileSilos[0].id)!.aim).toBeCloseTo(angleToDeg(-Math.PI / 2 - 0.2), 0);
  });

  it("wraps across the seam without spinning the long way", () => {
    const game = field();
    game.turrets[0].angle = Math.PI / 2 - 0.1; // 170 degrees
    const tracker = new DefenderPoseTracker();
    tracker.update(game, 0);
    game.turrets[0].angle = Math.PI / 2 + 0.1; // 190 degrees
    const aim = tracker.update(game, 1).turrets.get(game.turrets[0].id)!.aim;
    expect(aim).toBeGreaterThan(170);
    expect(aim).toBeLessThan(190);
  });

  it("ramps scout alert and sentinel rush, and snaps them when asked", () => {
    const game = field();
    const tracker = new DefenderPoseTracker();
    const scout = () => tracker.update(game, clock).scouts.get(game.scouts[0].id)!;
    const sentinel = () => tracker.update(game, clock).sentinels.get(game.sentinels[0].id)!;
    let clock = 0;
    expect(scout().alert).toBe(0);
    game.scouts[0].targetId = 4;
    game.sentinels[0].task = "Intercepting";
    clock = 1;
    expect(scout().alert).toBeGreaterThan(0);
    expect(scout().alert).toBeLessThan(1);
    expect(sentinel().rush).toBeGreaterThan(0);
    expect(sentinel().rush).toBeLessThan(1);
    for (clock = 2; clock <= 30; clock++) tracker.update(game, clock);
    expect(scout().alert).toBe(1);
    expect(sentinel().rush).toBe(1);
    game.scouts[0].targetId = null;
    game.sentinels[0].task = "Patrolling";
    const snapped = tracker.update(game, 31, true);
    expect(snapped.scouts.get(game.scouts[0].id)!.alert).toBe(0);
    expect(snapped.sentinels.get(game.sentinels[0].id)!.rush).toBe(0);
  });

  it("treats a backwards or huge time step as a jump", () => {
    const game = field();
    const tracker = new DefenderPoseTracker();
    tracker.update(game, 100);
    game.scouts[0].targetId = 4;
    game.scouts[0].angle = Math.PI;
    for (const t of [5, 5000]) {
      const pose = tracker.update(game, t).scouts.get(game.scouts[0].id)!;
      expect(pose.alert).toBe(1);
      expect(((pose.deg % 360) + 360) % 360).toBeCloseTo(270, 5);
      game.scouts[0].targetId = null;
      game.scouts[0].angle = 0;
      tracker.update(game, t + 0.5);
      game.scouts[0].targetId = 4;
      game.scouts[0].angle = Math.PI;
    }
  });

  it("forgets defenders that left", () => {
    const game = field();
    const tracker = new DefenderPoseTracker();
    tracker.update(game, 0);
    game.turrets = [];
    game.missileSilos = [];
    game.scouts = [];
    game.sentinels = [];
    const poses = tracker.update(game, 1);
    expect(poses.turrets.size + poses.silos.size + poses.scouts.size + poses.sentinels.size).toBe(0);
  });
});
