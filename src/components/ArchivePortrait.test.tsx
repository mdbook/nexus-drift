import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ArchivePortrait, type PortraitUnit } from "@/components/ArchivePortrait";
import { EnemyBody } from "@/components/EnemySprite";
import { ENEMY_STYLE } from "@/game/data";
import { spawnEnemy } from "@/game/factories";
import { Rng } from "@/game/rng";
import type { EnemyKind } from "@/game/types";

const UNITS: PortraitUnit[] = [
  ...(["miner", "runner", "drone"] as const).map((kind) => ({ type: "worker" as const, kind })),
  ...(["turret", "scout", "sentinel", "silo"] as const).map((kind) => ({ type: "defender" as const, kind })),
  ...(Object.keys(ENEMY_STYLE) as EnemyKind[]).map((kind) => ({ type: "enemy" as const, kind })),
];

describe("ArchivePortrait", () => {
  it("draws every unit the archive lists, each differently, with no broken number in the markup", () => {
    const drawn = UNITS.map((unit) => renderToStaticMarkup(<ArchivePortrait unit={unit} />));
    drawn.forEach((html, i) => {
      expect(html, UNITS[i].kind).not.toMatch(/NaN|undefined|Infinity/);
      expect(html.length, UNITS[i].kind).toBeGreaterThan(200);
    });
    expect(new Set(drawn).size).toBe(UNITS.length);
  });

  it("shows the phantom whole, not as the dust it is at the moment it spawns", () => {
    const style = ENEMY_STYLE.phantom;
    const fresh = renderToStaticMarkup(
      <svg>
        <EnemyBody
          enemy={spawnEnemy(new Rng(1), 0, 0, "phantom")}
          fill={style.fill}
          stroke={style.stroke}
          t={0}
          near={false}
          cloaked={false}
          still
          lag={0}
        />
      </svg>
    );
    const portrait = renderToStaticMarkup(<ArchivePortrait unit={{ type: "enemy", kind: "phantom" }} />);
    expect(portrait).not.toContain(fresh.slice(5, -6));
  });
});
