import { describe, expect, it } from "vitest";
import { applyAwayProgress, formatAwayDuration } from "@/game/awayProgress";
import { AWAY } from "@/game/balance";
import { createInitialGameState } from "@/game/factories";
import { computeDerived } from "@/game/selectors";

describe("away progress", () => {
  it("credits nothing for a short absence", () => {
    const state = createInitialGameState(11);
    const before = { ...state.resources };
    expect(applyAwayProgress(state, AWAY.minMs - 1)).toBeNull();
    expect(applyAwayProgress(state, Number.NaN)).toBeNull();
    expect(applyAwayProgress(state, -5_000)).toBeNull();
    expect(state.resources).toEqual(before);
    expect(state.notifications).toHaveLength(0);
  });

  it("credits passive rates for the time away and queues one toast", () => {
    const state = createInitialGameState(11);
    const before = { ...state.resources };
    const rates = computeDerived(state).rates;
    const report = applyAwayProgress(state, 10 * 60_000)!;

    expect(rates.gold).toBeGreaterThan(0);
    expect(report.creditedMs).toBe(10 * 60_000);
    expect(state.resources.gold).toBeCloseTo(before.gold + rates.gold * 600, 6);
    expect(state.resources.ore).toBeCloseTo(before.ore + rates.ore * 600, 6);
    // Only the four mined resources are credited; nothing else moves.
    expect(state.resources.flux).toBe(before.flux);
    expect(state.resources.cores).toBe(before.cores);
    expect(state.stats.runtimeMs).toBe(0);
    expect(state.notifications).toHaveLength(1);
    expect(state.notifications[0]).toMatchObject({ kind: "away", creditedMs: 10 * 60_000 });
  });

  it("caps the credit at AWAY.capMs", () => {
    const state = createInitialGameState(11);
    const before = state.resources.gold;
    const rate = computeDerived(state).rates.gold;
    const report = applyAwayProgress(state, AWAY.capMs * 5)!;
    expect(report.creditedMs).toBe(AWAY.capMs);
    expect(state.resources.gold).toBeCloseTo(before + rate * (AWAY.capMs / 1000), 6);
  });

  it("formats the away duration", () => {
    expect(formatAwayDuration(90_000)).toBe("1m");
    expect(formatAwayDuration(59 * 60_000)).toBe("59m");
    expect(formatAwayDuration(130 * 60_000)).toBe("2h 10m");
  });
});
