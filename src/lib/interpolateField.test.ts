import { describe, expect, it } from "vitest";
import { advanceGame } from "@/game/advanceGame";
import { cloneGameState, createInitialGameState } from "@/game/factories";
import { interpolateField } from "@/lib/interpolateField";

describe("interpolateField", () => {
  it("blends a moving unit's position and leaves everything else as the newer tick", () => {
    const prev = createInitialGameState(5);
    const next = cloneGameState(prev);
    next.agents[0].x = prev.agents[0].x + 4;
    next.agents[0].y = prev.agents[0].y - 2;
    next.resources.gold = prev.resources.gold + 10;

    const mid = interpolateField(prev, next, 0.25);
    expect(mid.agents[0].x).toBeCloseTo(prev.agents[0].x + 1, 6);
    expect(mid.agents[0].y).toBeCloseTo(prev.agents[0].y - 0.5, 6);
    expect(mid.agents[0].id).toBe(next.agents[0].id);
    expect(mid.resources).toBe(next.resources);
    expect(mid.nodes).toBe(next.nodes);
    // Units that did not move keep their identity, so memoized children skip work.
    expect(mid.agents[1]).toBe(next.agents[1]);
  });

  it("stamps the blended frame's instant as a fractional tick, on its copy only", () => {
    const prev = createInitialGameState(5);
    const next = advanceGame(prev);
    const mid = interpolateField(prev, next, 0.25);
    expect(mid.timers.frame).toBeCloseTo(next.timers.tick - 0.75, 6);
    expect(mid.timers.tick).toBe(next.timers.tick);
    expect(next.timers.frame).toBeUndefined();
  });

  it("returns the newer tick untouched at alpha 1 or for the same state", () => {
    const prev = createInitialGameState(5);
    const next = advanceGame(prev);
    expect(interpolateField(prev, next, 1)).toBe(next);
    expect(interpolateField(next, next, 0.5)).toBe(next);
  });

  it("snaps a teleport and a unit that did not exist last tick", () => {
    const prev = createInitialGameState(5);
    const next = cloneGameState(prev);
    next.agents[0].x = prev.agents[0].x + 300;
    next.agents = [...next.agents, { ...next.agents[0], id: 9999, x: 10, y: 10 }];

    const mid = interpolateField(prev, next, 0.5);
    expect(mid.agents[0].x).toBe(next.agents[0].x);
    expect(mid.agents[mid.agents.length - 1]).toBe(next.agents[next.agents.length - 1]);
  });

  it("never mutates either tick", () => {
    const prev = createInitialGameState(5);
    const next = cloneGameState(prev);
    next.agents[0].x += 3;
    const x0 = prev.agents[0].x;
    const x1 = next.agents[0].x;
    interpolateField(prev, next, 0.5);
    expect(prev.agents[0].x).toBe(x0);
    expect(next.agents[0].x).toBe(x1);
  });

  it("blends a homing missile's head and leaves fixed-line projectiles alone", () => {
    const prev = createInitialGameState(5);
    const beam = { id: 1, x1: 0, y1: 0, x2: 50, y2: 50, life: 4, maxLife: 6, color: "#fff", width: 1 };
    const missile = { ...beam, id: 2, tag: "turret-missile" as const, x1: 100, y1: 200 };
    prev.projectiles = [beam, missile];
    const next = cloneGameState(prev);
    next.projectiles[0].x1 = 10;
    next.projectiles[1].x1 = 104;
    next.projectiles[1].y1 = 198;

    const mid = interpolateField(prev, next, 0.5);
    expect(mid.projectiles[0]).toBe(next.projectiles[0]);
    expect(mid.projectiles[1].x1).toBeCloseTo(102, 6);
    expect(mid.projectiles[1].y1).toBeCloseTo(199, 6);
    expect(mid.projectiles[1].x2).toBe(next.projectiles[1].x2);
  });
});
