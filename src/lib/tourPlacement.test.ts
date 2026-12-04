import { describe, expect, it } from "vitest";
import { placeCoach } from "@/lib/tourPlacement";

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
});
