import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { EnemyBody, EnemyWreck, WardenGrip } from "@/components/EnemySprite";
import { RUSHER_CHOP_TICKS, rusherChop } from "@/lib/enemyMotion";
import { ENEMY_SPECIAL } from "@/game/balance";
import { ENEMY_STYLE } from "@/game/data";
import { createInitialGameState, spawnEnemy } from "@/game/factories";
import type { EnemyKind } from "@/game/types";

const KINDS = Object.keys(ENEMY_STYLE) as EnemyKind[];
const HIDDEN = ENEMY_SPECIAL.phantom.visibleTicks + 10;

describe("EnemyBody", () => {
  it("draws every kind in every state without a broken number in the markup", () => {
    const game = createInitialGameState(5);
    for (const kind of KINDS) {
      const enemy = spawnEnemy(game.rng, game.nextEnemyId++, 30, kind, 0);
      const states = [
        {},
        { flash: 3 },
        { corruptTicks: 40, dashTicks: 4, fireCooldown: 88, cloakTicks: 2, latchedWorkerId: 1 },
        { fireCooldown: 0, cloakTicks: HIDDEN },
      ];
      for (const state of states) {
        for (const t of [-0.25, 0, 7.5, 123456.75]) {
          for (const still of [false, true]) {
            const html = renderToStaticMarkup(
              <svg>
                <EnemyBody
                  enemy={{ ...enemy, ...state }}
                  fill={ENEMY_STYLE[kind].fill}
                  stroke={ENEMY_STYLE[kind].stroke}
                  t={t}
                  near={t > 0}
                  cloaked={state.cloakTicks === HIDDEN}
                  still={still}
                  lag={0.5}
                />
              </svg>
            );
            expect(html, `${kind} t=${t}`).not.toMatch(/NaN|undefined|Infinity/);
            expect(html.length, kind).toBeGreaterThan(60);
          }
        }
      }
    }
  });

  it("holds one rest pose when motion is off, whatever the clock says", () => {
    const game = createInitialGameState(5);
    for (const kind of KINDS) {
      const enemy = spawnEnemy(game.rng, game.nextEnemyId++, 1, kind, 0);
      const draw = (t: number) =>
        renderToStaticMarkup(
          <svg>
            <EnemyBody
              enemy={enemy}
              fill="red"
              stroke="white"
              t={t}
              near={false}
              cloaked={false}
              still
              lag={0}
            />
          </svg>
        );
      expect(draw(3), kind).toBe(draw(250.5));
    }
  });
});

describe("phantom cloak", () => {
  const draw = (cloakTicks: number) => {
    const game = createInitialGameState(5);
    const enemy = { ...spawnEnemy(game.rng, game.nextEnemyId++, 1, "phantom", 0), cloakTicks };
    return renderToStaticMarkup(
      <svg>
        <EnemyBody
          enemy={enemy}
          fill="red"
          stroke="white"
          t={12}
          near={false}
          cloaked={false}
          still={false}
          lag={0}
        />
      </svg>
    );
  };
  const dots = (html: string) => (html.match(/a[\d.]+,[\d.]+ 0 1,0/g) ?? []).length / 2;

  it("is one whole arrow in plain sight and nothing but dots while cloaked", () => {
    const whole = draw(45);
    expect(dots(whole)).toBe(0);
    expect(whole).toContain("M0,-15");

    const hidden = draw(HIDDEN);
    expect(dots(hidden)).toBe(16);
    expect(hidden).not.toContain("M0,-15");
  });

  it("shows both for a moment as it comes apart", () => {
    const breaking = draw(ENEMY_SPECIAL.phantom.visibleTicks - 10);
    expect(dots(breaking)).toBe(16);
    expect(breaking).toContain("M0,-15");
  });
});

describe("rusherChop", () => {
  it("winds back, slams shut a touch past closed, and ends where it began", () => {
    expect(rusherChop(0)).toBeCloseTo(0, 6);
    expect(rusherChop(0.42)).toBeCloseTo(-1, 6);
    expect(rusherChop(0.999999)).toBeCloseTo(0, 3);
    let peak = -Infinity;
    for (let i = 0; i <= 1000; i++) peak = Math.max(peak, rusherChop(i / 1000));
    expect(peak).toBeGreaterThan(1);
    expect(peak).toBeLessThan(1.15);
  });

  it("never changes speed in a jump, including where one cycle meets the next", () => {
    const steps = 2800;
    const perTick = steps / RUSHER_CHOP_TICKS;
    const speed = (i: number) =>
      (rusherChop(((i + 1) % steps) / steps) - rusherChop((i % steps) / steps)) * perTick;
    for (let i = 0; i < steps; i++) {
      // The wrap itself is a step from ~0 back to 0, so skip the one sample that straddles it.
      if (i === steps - 1 || i === steps - 2) continue;
      expect(Math.abs(speed(i + 1) - speed(i)), `at ${i / steps}`).toBeLessThan(0.05);
    }
    expect(Math.abs(speed(0))).toBeLessThan(0.01);
    expect(Math.abs(speed(steps - 3))).toBeLessThan(0.01);
  });
});

describe("WardenGrip", () => {
  const grip = (t: number, still: boolean) =>
    renderToStaticMarkup(
      <svg>
        <WardenGrip fill="purple" stroke="white" t={t} still={still} />
      </svg>
    );
  /** Start and end of each tentacle: the `M` and the last `L` of its run in the second path. */
  const ends = (html: string) => {
    const arms = html.match(/<path d="(M[^Z"]+)" fill="none"/)![1];
    return arms
      .split("M")
      .filter(Boolean)
      .map((arm) => {
        const points = arm.split("L");
        return [points[0], points[points.length - 1]];
      });
  };

  it("draws three claws and three tentacles, and holds still when motion is off", () => {
    const live = grip(7.5, false);
    expect(live).not.toMatch(/NaN|undefined|Infinity/);
    expect(live.match(/Z/g)).toHaveLength(3);
    expect(ends(live)).toHaveLength(3);
    expect(grip(3, true)).toBe(grip(250.5, true));
  });

  it("keeps every tentacle fixed to the ring and to the host while the rest of it moves", () => {
    const early = grip(4, false);
    const late = grip(61.5, false);
    expect(ends(late)).toEqual(ends(early));
    expect(late).not.toBe(early);
    for (const [, tip] of ends(early)) {
      const [x, y] = tip.split(",").map(Number);
      // On the host: well inside the ring (21) and outside its centre dot (5).
      expect(Math.hypot(x, y)).toBeGreaterThan(8);
      expect(Math.hypot(x, y)).toBeLessThan(13);
    }
  });
});

describe("EnemyWreck", () => {
  it("draws the body twice, one half each, and moves the halves apart as it dies", () => {
    const wreck = (progress: number) =>
      renderToStaticMarkup(
        <svg>
          <EnemyWreck progress={progress} radius={12} seed={3} stroke="white">
            <circle r="5" />
          </EnemyWreck>
        </svg>
      );
    const start = wreck(0);
    expect(start.match(/<circle/g)).toHaveLength(2);
    expect(start).toContain("url(#enemy-half-l)");
    expect(start).toContain("url(#enemy-half-r)");
    expect(wreck(0.8)).not.toBe(start);
  });
});
