import { AWAY } from "@/game/balance";
import { buildAwayNotification, pushNotification } from "@/game/notifications";
import { computeDerived } from "@/game/selectors";
import type { GameState, VisibleResourceKey } from "@/game/types";

const AWAY_RESOURCES: readonly VisibleResourceKey[] = ["gold", "ore", "gems", "energy"];

export type AwayReport = {
  awayMs: number;
  creditedMs: number;
  gains: Record<VisibleResourceKey, number>;
};

/**
 * Credit passive income for time the tab was hidden or closed, and queue the
 * "while you were away" toast. Nothing else advances: no mining, combat, events
 * or runtime, so a colony can never be lost while nobody is watching. UI path
 * only (page load + tab return); the headless sim never calls it.
 */
export function applyAwayProgress(state: GameState, awayMs: number): AwayReport | null {
  if (!(awayMs >= AWAY.minMs)) return null;
  const creditedMs = Math.min(awayMs, AWAY.capMs);
  const rates = computeDerived(state).rates;
  const gains = { gold: 0, ore: 0, gems: 0, energy: 0 };
  for (const key of AWAY_RESOURCES) {
    gains[key] = Math.max(0, rates[key]) * (creditedMs / 1000);
    state.resources[key] += gains[key];
  }
  pushNotification(state, buildAwayNotification(state.timers.tick, creditedMs, gains));
  return { awayMs, creditedMs, gains };
}

/** "2h 10m" / "12m" for the away toast. */
export function formatAwayDuration(ms: number): string {
  const minutes = Math.max(1, Math.floor(ms / 60_000));
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}
