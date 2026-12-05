import { ENEMY_SPECIAL } from "@/game/balance";
import { isCloaked } from "@/game/enemyUtils";
import type { Enemy } from "@/game/types";

/** How solid a fully cloaked enemy still draws, so the player can just make it out. */
const CLOAKED_ALPHA = 0.2;
/** Ticks a phantom takes to melt out before its cloak closes, and to return after. */
const FADE_OUT_TICKS = 18;
const FADE_IN_TICKS = 10;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/**
 * How solid an enemy draws: 1 in plain sight, `CLOAKED_ALPHA` when hidden. A
 * phantom does not blink between the two: it fades out over the last moments it
 * is visible and fades back in when it reappears. Drawing only, the sim's
 * `isCloaked` still flips on a single tick. `lag` is how many ticks the drawn
 * frame trails `cloakTicks`.
 */
export function cloakAlpha(enemy: Enemy, lag = 0): number {
  if (enemy.kind !== "phantom" || enemy.cloakTicks === undefined) return isCloaked(enemy) ? CLOAKED_ALPHA : 1;
  const { visibleTicks } = ENEMY_SPECIAL.phantom;
  const shown = enemy.cloakTicks - lag;
  if (shown >= visibleTicks) return CLOAKED_ALPHA;
  const solid = Math.min(clamp01(shown / FADE_IN_TICKS), clamp01((visibleTicks - shown) / FADE_OUT_TICKS));
  return CLOAKED_ALPHA + (1 - CLOAKED_ALPHA) * solid;
}
