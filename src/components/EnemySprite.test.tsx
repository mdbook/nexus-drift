import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { EnemyBody, EnemyWreck } from "@/components/EnemySprite";
import { ENEMY_STYLE } from "@/game/data";
import { createInitialGameState, spawnEnemy } from "@/game/factories";
import type { EnemyKind } from "@/game/types";

const KINDS = Object.keys(ENEMY_STYLE) as EnemyKind[];

describe("EnemyBody", () => {
  it("draws every kind in every state without a broken number in the markup", () => {
    const game = createInitialGameState(5);
    for (const kind of KINDS) {
      const enemy = spawnEnemy(game.rng, game.nextEnemyId++, 30, kind, 0);
      const states = [
        {},
        { flash: 3 },
        { corruptTicks: 40, dashTicks: 4, fireCooldown: 88, cloakTicks: 2, latchedWorkerId: 1 },
        { fireCooldown: 0, cloakTicks: 100 },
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
                  cloaked={state.cloakTicks === 100}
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
