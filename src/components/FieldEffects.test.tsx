import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { LostDroneBody, TarSplat, TouristBody, TurretShot, ZapperBolt } from "@/components/FieldEffects";
import { boltShape, slugAt } from "@/lib/fieldEffectMath";

const svg = (node: React.ReactNode) => renderToStaticMarkup(<svg>{node}</svg>);
const shot = (progress: number) => svg(<TurretShot x1={0} y1={0} x2={100} y2={0} progress={progress} />);
const bolt = (id: number, life: number, still = false) =>
  svg(<ZapperBolt x1={0} y1={0} x2={80} y2={40} id={id} life={life} maxLife={22} still={still} />);

describe("field effects", () => {
  it("draws the zapper bolt the same for one id and differently for another", () => {
    expect(bolt(7, 20)).toBe(bolt(7, 20));
    expect(bolt(7, 20)).not.toBe(bolt(8, 20));
  });

  it("moves the bolt a little every frame instead of swapping shapes, and holds it when still", () => {
    const tipAt = (age: number) => boltShape(0, 0, 80, 40, 7, age, 22).tip;
    for (let age = 0.25; age <= 22; age += 0.25) {
      const [ax, ay] = tipAt(age - 0.25);
      const [bx, by] = tipAt(age);
      expect(Math.hypot(bx - ax, by - ay), `age ${age}`).toBeLessThan(6);
    }
    expect(bolt(7, 20, true)).toBe(bolt(7, 4, true));
  });

  it("creeps the bolt out of the zapper, lands it on the target and drains it away", () => {
    const start = boltShape(0, 0, 80, 40, 7, 0, 22);
    expect(start.main).toBe("");
    expect(start.tip).toEqual([0, 0]);
    const landed = boltShape(0, 0, 80, 40, 7, 18, 22);
    expect(landed.reach).toBe(1);
    expect(landed.tip[0]).toBeCloseTo(80, 5);
    expect(landed.tip[1]).toBeCloseTo(40, 5);
    expect(landed.surge).toBeGreaterThan(0.5);
    const gone = boltShape(0, 0, 80, 40, 7, 22, 22);
    expect(gone.main).toBe("");
    expect(gone.surge).toBe(0);
  });

  it("starts the slug at the gun and ends it at the target", () => {
    expect(slugAt(0)).toBe(0);
    expect(slugAt(1)).toBe(1);
    expect(slugAt(0.2)).toBeGreaterThan(0.2 / 0.7);
    expect(shot(0)).toContain("translate(20 0)");
    expect(shot(0.69)).toContain("translate(100 0)");
  });

  it("flashes at the gun early and sparks at the target late", () => {
    expect(shot(0.05)).toContain("#ffdf9a");
    expect(shot(0.5)).not.toContain("#ffdf9a");
    expect(shot(0.9)).toContain("translate(100 0) rotate(45)");
  });

  it("uses flat fills only and never breaks a number", () => {
    const all = [
      shot(0),
      shot(0.4),
      shot(1),
      bolt(3, 14),
      bolt(3, 3),
      svg(<TouristBody squished={false} />),
      svg(<TouristBody squished />),
      svg(<LostDroneBody lit />),
      svg(<LostDroneBody lit={false} />),
      svg(<TarSplat id={5} radius={46} />),
    ];
    for (const html of all) {
      expect(html).not.toMatch(/filter=|url\(#|gradient|NaN|undefined|Infinity/i);
      expect(html.length).toBeGreaterThan(60);
    }
  });

  it("gives each tar patch its own fixed blob", () => {
    const tar = (id: number) => svg(<TarSplat id={id} radius={46} />);
    expect(tar(1)).toBe(tar(1));
    expect(tar(1)).not.toBe(tar(2));
  });
});
