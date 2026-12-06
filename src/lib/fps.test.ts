import { describe, expect, it } from "vitest";
import { computeFps, computeFrameTimeMs } from "@/lib/fps";

describe("computeFps (rolling-window frame smoothing)", () => {
  it("falls back to 0 with no samples or a single sample", () => {
    expect(computeFps([])).toBe(0);
    expect(computeFps([16.7])).toBe(0);
  });

  it("returns 0 for a degenerate (non-advancing) window", () => {
    expect(computeFps([100, 100])).toBe(0);
    expect(computeFps([100, 100, 100])).toBe(0);
  });

  it("computes 60fps from even ~16.67ms deltas", () => {
    const step = 1000 / 60;
    const stamps = Array.from({ length: 31 }, (_, i) => i * step); // 30 deltas
    expect(computeFps(stamps)).toBe(60);
  });

  it("averages a known window to the expected fps", () => {
    // 3 deltas of 20ms each → 50fps
    expect(computeFps([0, 20, 40, 60])).toBe(50);
  });

  it("uses the average delta across an uneven window", () => {
    // deltas 10ms + 20ms over 2 frames → 30ms span, 2 frames → 66.67 → 67
    expect(computeFps([0, 10, 30])).toBe(67);
  });
});

describe("computeFrameTimeMs (average frame time)", () => {
  it("falls back to 0 without enough samples", () => {
    expect(computeFrameTimeMs([])).toBe(0);
    expect(computeFrameTimeMs([5])).toBe(0);
  });

  it("returns the average inter-frame delta in ms", () => {
    expect(computeFrameTimeMs([0, 20, 40, 60])).toBe(20);
    expect(computeFrameTimeMs([0, 10, 30])).toBe(15);
  });
});
