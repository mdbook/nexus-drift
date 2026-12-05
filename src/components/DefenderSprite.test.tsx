import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MissileBody, ScoutBody, SentinelBody, SiloBody, TurretBody } from "@/components/DefenderSprite";
import { MISSILE_GOLD, MISSILE_PAINT, SENTINEL_PAINT, SENTINEL_RETREAT } from "@/lib/defenderMotion";

const PAINT = { hull: "#1b446e", outline: "#9fe3ff", accent: "#a0ebff" };
const svg = (node: React.ReactNode) => renderToStaticMarkup(<svg>{node}</svg>);
const CLOCKS = [-0.25, 0, 7.5, 123456.75];
const clean = (html: string, label: string) => {
  expect(html, label).not.toMatch(/NaN|undefined|Infinity/);
  expect(html.length, label).toBeGreaterThan(60);
};

describe("TurretBody", () => {
  it("draws across aims, shots and clocks without a broken number", () => {
    for (const aim of [-180, -90, 0, 33.3, 270])
      for (const sinceShot of [0, 1, 2.5, 4, 12, 31, 1000])
        for (const t of CLOCKS)
          clean(
            svg(<TurretBody {...PAINT} aim={aim} sinceShot={sinceShot} t={t} still={false} />),
            `${aim}/${sinceShot}`
          );
  });

  it("ignores the clock and the shot when still", () => {
    const still = (sinceShot: number, t: number) =>
      svg(<TurretBody {...PAINT} aim={20} sinceShot={sinceShot} t={t} still />);
    expect(still(0, 0)).toBe(still(1000, 999));
  });
});

describe("SiloBody", () => {
  const silo = (cooldown: number, still = false) =>
    svg(<SiloBody {...PAINT} aim={15} cooldown={cooldown} interval={480} still={still} />);

  it("draws across the whole cooldown without a broken number", () => {
    for (const aim of [-90, 0, 200])
      for (let cooldown = 0; cooldown <= 480; cooldown += 7)
        clean(
          svg(
            <SiloBody {...PAINT} aim={aim} cooldown={cooldown} interval={480} still={cooldown % 2 === 0} />
          ),
          `${aim}/${cooldown}`
        );
  });

  it("keeps its doors shut mid reload and opens them as the cooldown nears 0", () => {
    // Door halves are the two arcs drawn with the hull colour; their x offset is 0 when shut.
    const doors = (html: string) =>
      [...html.matchAll(/<path d="M(-?[\d.]+),-?[\d.]+A7\.2,7\.2 [^"]*"/g)].map((m) =>
        Math.abs(Number(m[1]))
      );
    const shut = doors(silo(250));
    const open = doors(silo(0));
    expect(shut.length).toBe(2);
    expect(shut.every((x) => x === 0)).toBe(true);
    expect(open.every((x) => x > 5)).toBe(true);
  });
});

describe("MissileBody", () => {
  it("draws both paints across its age and the clock", () => {
    for (const paint of [MISSILE_PAINT, MISSILE_GOLD])
      for (const age of [0, 1, 4.5, 9, 40, 400])
        for (const t of CLOCKS)
          clean(svg(<MissileBody paint={paint} age={age} t={t} still={false} />), `${age}`);
  });

  it("ignores the clock and its age when still", () => {
    const still = (age: number, t: number) =>
      svg(<MissileBody paint={MISSILE_PAINT} age={age} t={t} still />);
    expect(still(0, 0)).toBe(still(50, 321.5));
  });
});

describe("ScoutBody", () => {
  it("draws across alert and the clock", () => {
    for (const alert of [0, 0.3, 1])
      for (const t of CLOCKS)
        clean(svg(<ScoutBody {...PAINT} accent="#78ffd2" alert={alert} t={t} still={false} />), `${alert}`);
  });

  it("ignores the clock when still", () => {
    const still = (t: number) => svg(<ScoutBody {...PAINT} alert={0.5} t={t} still />);
    expect(still(0)).toBe(still(77.7));
  });
});

describe("SentinelBody", () => {
  it("draws both paints across strikes, rush and turns", () => {
    for (const paint of [SENTINEL_PAINT, SENTINEL_RETREAT])
      for (const deg of [-170, 0, 90, 359])
        for (const sinceStrike of [0, 2, 4, 5.5, 8, 20, 41, 1000])
          for (const rush of [0, 0.5, 1])
            for (const t of CLOCKS)
              clean(
                svg(
                  <SentinelBody
                    paint={paint}
                    deg={deg}
                    sinceStrike={sinceStrike}
                    rush={rush}
                    t={t}
                    still={false}
                  />
                ),
                `${deg}/${sinceStrike}`
              );
  });

  it("ignores the clock and the strike when still", () => {
    const still = (sinceStrike: number, t: number) =>
      svg(<SentinelBody paint={SENTINEL_PAINT} deg={0} sinceStrike={sinceStrike} rush={0} t={t} still />);
    expect(still(0, 0)).toBe(still(5, 99.5));
  });
});
