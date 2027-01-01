import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HAPTIC_PATTERNS, haptic, hapticsSupported, setHapticsEnabled } from "@/lib/haptics";

describe("haptics", () => {
  const vibrate = vi.fn(() => true);

  beforeEach(() => {
    vibrate.mockClear();
    vi.stubGlobal("navigator", { vibrate });
    setHapticsEnabled(true);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("sends each cue's pattern to navigator.vibrate", () => {
    for (const cue of Object.keys(HAPTIC_PATTERNS) as Array<keyof typeof HAPTIC_PATTERNS>) {
      expect(haptic(cue)).toBe(true);
      expect(vibrate).toHaveBeenLastCalledWith(HAPTIC_PATTERNS[cue]);
    }
  });

  it("keeps a refusal distinct: two ticks against one", () => {
    expect(HAPTIC_PATTERNS.refused).toHaveLength(3);
    expect(typeof HAPTIC_PATTERNS.buy).toBe("number");
    expect(HAPTIC_PATTERNS.toggle).toBeLessThan(HAPTIC_PATTERNS.buy as number);
  });

  it("does nothing when the player switched it off", () => {
    setHapticsEnabled(false);
    expect(haptic("buy")).toBe(false);
    expect(vibrate).not.toHaveBeenCalled();
  });

  it("does nothing under reduced motion", () => {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: true }) });
    expect(haptic("buy")).toBe(false);
    expect(vibrate).not.toHaveBeenCalled();
  });

  it("is a silent no-op where the browser has no vibrate (iPhone Safari)", () => {
    vi.stubGlobal("navigator", {});
    expect(hapticsSupported()).toBe(false);
    expect(haptic("buy")).toBe(false);
  });

  it("never throws, even when vibrate does", () => {
    vi.stubGlobal("navigator", {
      vibrate: () => {
        throw new Error("blocked");
      },
    });
    expect(haptic("refused")).toBe(false);
  });
});
