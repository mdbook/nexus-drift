import { describe, expect, it } from "vitest";
import { gemFacet, recoilAt, slamAt } from "@/lib/defenderMotion";

const PAINT = { lite: "#ffffcc", mid: "#888844", shade: "#222200" };
const lum = (rgb: string) => {
  const [r, g, b] = rgb.match(/\d+/g)!.map(Number);
  return r + g + b;
};

describe("recoilAt", () => {
  it("is 0 before the shot, then peaks and returns to 0", () => {
    expect(recoilAt(-1)).toBe(0);
    expect(recoilAt(0)).toBe(0);
    expect(recoilAt(1.5)).toBeCloseTo(1, 5);
    expect(recoilAt(10)).toBeLessThan(recoilAt(3));
    expect(recoilAt(31)).toBe(0);
    expect(recoilAt(NaN)).toBe(0);
  });

  it("never jumps between neighbouring steps", () => {
    let last = recoilAt(0);
    for (let since = 0.1; since <= 31; since += 0.1) {
      const now = recoilAt(since);
      expect(Math.abs(now - last), `since ${since}`).toBeLessThan(0.45);
      last = now;
    }
    expect(recoilAt(30)).toBeLessThan(0.01);
  });
});

describe("slamAt", () => {
  it("pulls back, slams forward, then settles at 0", () => {
    expect(slamAt(0)).toBeCloseTo(0, 5);
    expect(slamAt(4)).toBeLessThan(-2);
    expect(slamAt(6.5)).toBeGreaterThan(5);
    expect(slamAt(41)).toBe(0);
    expect(Math.abs(slamAt(40))).toBeLessThan(0.1);
  });

  it("moves in small steps all the way", () => {
    let last = slamAt(0);
    for (let since = 0.1; since <= 41; since += 0.1) {
      const now = slamAt(since);
      expect(Math.abs(now - last), `since ${since}`).toBeLessThan(1.5);
      last = now;
    }
  });
});

describe("gemFacet", () => {
  it("is lighter facing the light than away from it", () => {
    // Light comes from the upper left, so the upper-left facet is lit and the lower-right one is not.
    const lit = lum(gemFacet(-13, -9.5, 0, PAINT));
    const dark = lum(gemFacet(13, 9.5, 0, PAINT));
    expect(lit).toBeGreaterThan(dark);
  });

  it("changes as the gem turns", () => {
    const seen = new Set([0, 90, 180, 270].map((deg) => gemFacet(-13, -9.5, deg, PAINT)));
    expect(seen.size).toBeGreaterThan(1);
    expect(gemFacet(-13, -9.5, 0, PAINT)).toBe(gemFacet(-13, -9.5, 360, PAINT));
  });
});
