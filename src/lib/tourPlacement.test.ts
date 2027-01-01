import { describe, expect, it } from "vitest";
import { placeCoach, unionBox } from "@/lib/tourPlacement";

const card = { width: 300, height: 150 };
const viewport = { width: 1440, height: 900 };

describe("placeCoach", () => {
  it("sits below the target when there is room", () => {
    const pos = placeCoach({ left: 100, top: 100, width: 400, height: 60 }, card, viewport);
    expect(pos).toEqual({ left: 150, top: 172 });
  });

  it("flips above a target near the bottom edge", () => {
    const pos = placeCoach({ left: 100, top: 800, width: 400, height: 60 }, card, viewport);
    expect(pos.top).toBe(800 - 150 - 12);
  });

  it("goes inside a target that fills the screen, and never leaves the viewport", () => {
    const pos = placeCoach({ left: 0, top: 230, width: 900, height: 660 }, card, viewport);
    expect(pos.top).toBe(254);
    const phone = placeCoach({ left: 300, top: 0, width: 80, height: 40 }, card, { width: 320, height: 600 });
    expect(phone.left).toBe(12);
    expect(phone.left + card.width).toBeLessThanOrEqual(320 - 8);
  });

  it("sits beside a tall target it would mostly hide, when a side has room", () => {
    const sideways = { width: 844, height: 390 };
    const field = { left: 8, top: 86, width: 470, height: 296 };
    const pos = placeCoach(field, { width: 300, height: 196 }, sideways);
    expect(pos.left).toBe(8 + 470 + 12);
    // No room on either side: stays inside, centered.
    const wide = placeCoach({ ...field, width: 828 }, { width: 300, height: 196 }, sideways);
    expect(wide.left).toBe(8 + 828 / 2 - 150);
  });
});

describe("unionBox", () => {
  it("wraps every box, and is null for none", () => {
    const pills = [
      { left: 24, top: 150, width: 220, height: 60 },
      { left: 256, top: 150, width: 220, height: 60 },
      { left: 24, top: 222, width: 220, height: 64 },
    ];
    expect(unionBox(pills)).toEqual({ left: 24, top: 150, width: 452, height: 136 });
    expect(unionBox([])).toBeNull();
  });
});
