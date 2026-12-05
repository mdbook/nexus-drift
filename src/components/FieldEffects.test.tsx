import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { LostDroneBody, TarSplat, TouristBody, TurretShot, ZapperBolt } from "@/components/FieldEffects";
import { boltPath, slugAt } from "@/lib/fieldEffectMath";

const svg = (node: React.ReactNode) => renderToStaticMarkup(<svg>{node}</svg>);
const shot = (progress: number) => svg(<TurretShot x1={0} y1={0} x2={100} y2={0} progress={progress} />);
const bolt = (id: number, life: number, still = false) =>
  svg(<ZapperBolt x1={0} y1={0} x2={80} y2={40} id={id} life={life} maxLife={22} still={still} />);

describe("field effects", () => {
  it("draws the zapper bolt the same for one id and differently for another", () => {
    expect(bolt(7, 20)).toBe(bolt(7, 20));
    expect(bolt(7, 20)).not.toBe(bolt(8, 20));
  });

  it("re-jitters the bolt over its life, but not when still", () => {
    expect(boltPath(0, 0, 80, 40, 7, 0).main).not.toBe(boltPath(0, 0, 80, 40, 7, 2).main);
    expect(bolt(7, 20, true)).toBe(bolt(7, 4, true).replace(/opacity="[\d.]+"/, 'opacity="1"'));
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
      bolt(3, 22),
      bolt(3, 0),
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
