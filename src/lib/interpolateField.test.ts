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
});
