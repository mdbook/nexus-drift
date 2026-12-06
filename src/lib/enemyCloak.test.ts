import { describe, expect, it } from "vitest";
import { ENEMY_SPECIAL } from "@/game/balance";
import { createInitialGameState, spawnEnemy } from "@/game/factories";
import { cloakAlpha, phantomSolid } from "@/lib/enemyCloak";
import type { EnemyKind } from "@/game/types";

function make(kind: EnemyKind, fields: object = {}) {
  const game = createInitialGameState(5);
  return { ...spawnEnemy(game.rng, game.nextEnemyId++, 1, kind, 0), ...fields };
}

describe("phantomSolid", () => {
  const { visibleTicks, cycleTicks } = ENEMY_SPECIAL.phantom;

  it("is whole mid-cycle and fully apart for the whole cloak", () => {
    expect(phantomSolid(make("phantom", { cloakTicks: visibleTicks / 2 }))).toBe(1);
    for (let ticks = visibleTicks; ticks < cycleTicks; ticks++) {
      expect(phantomSolid(make("phantom", { cloakTicks: ticks }))).toBe(0);
    }
  });

  it("comes apart and gathers again in steps, never in one jump", () => {
    let last = 0;
    for (let ticks = 0; ticks <= visibleTicks / 2; ticks++) {
      const solid = phantomSolid(make("phantom", { cloakTicks: ticks }));
      expect(solid).toBeGreaterThanOrEqual(last);
      expect(solid - last).toBeLessThan(0.2);
      last = solid;
    }
    for (let ticks = visibleTicks / 2; ticks <= visibleTicks; ticks++) {
      const solid = phantomSolid(make("phantom", { cloakTicks: ticks }));
      expect(solid).toBeLessThanOrEqual(last);
      expect(last - solid).toBeLessThan(0.2);
      last = solid;
    }
    expect(last).toBe(0);
  });

  it("draws the frame it is on, not the tick ahead of it", () => {
    const enemy = make("phantom", { cloakTicks: visibleTicks });
    expect(phantomSolid(enemy)).toBe(0);
    expect(phantomSolid(enemy, 0.5)).toBeGreaterThan(0);
  });
});

describe("cloakAlpha", () => {
  it("keeps a cloaked phantom's dots readable and a visible one solid", () => {
    expect(cloakAlpha(make("phantom", { cloakTicks: ENEMY_SPECIAL.phantom.visibleTicks + 10 }))).toBe(0.5);
    expect(cloakAlpha(make("phantom", { cloakTicks: 45 }))).toBe(1);
  });

  it("hides a roaming warden and shows it once it has latched", () => {
    const warden = make("warden", { permanentCloak: true, latchedWorkerId: null });
    expect(cloakAlpha(warden)).toBe(0.2);
    expect(cloakAlpha({ ...warden, latchedWorkerId: 3 })).toBe(1);
  });

  it("leaves every other enemy solid", () => {
    expect(cloakAlpha(make("mite"))).toBe(1);
  });
});
