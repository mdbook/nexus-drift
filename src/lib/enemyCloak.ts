import { ENEMY_SPECIAL } from "@/game/balance";
import { isCloaked } from "@/game/enemyUtils";
import type { Enemy } from "@/game/types";

/** How solid a fully cloaked enemy still draws, so the player can just make it out. */
const CLOAKED_ALPHA = 0.2;
/** A cloaked phantom is only a few small dots, so they draw stronger than a cloaked outline would. */
const PHANTOM_DUST_ALPHA = 0.5;
/** Ticks a phantom takes to melt out before its cloak closes (the sim's own fade), and to return after. */
const FADE_OUT_TICKS = ENEMY_SPECIAL.phantom.fadeOutTicks;
const FADE_IN_TICKS = 10;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/**
 * A phantom's shape, 1 whole to 0 fully broken up. It does not blink between
 * the two: it comes apart over the last moments it is visible and gathers
 * again when it reappears. Drawing only, the sim's `isCloaked` still flips on
 * a single tick. `lag` is how many ticks the drawn frame trails `cloakTicks`.
 */
export function phantomSolid(enemy: Enemy, lag = 0): number {
  if (enemy.cloakTicks === undefined) return 1;
  const { visibleTicks } = ENEMY_SPECIAL.phantom;
  const shown = enemy.cloakTicks - lag;
  if (shown >= visibleTicks) return 0;
  return Math.min(clamp01(shown / FADE_IN_TICKS), clamp01((visibleTicks - shown) / FADE_OUT_TICKS));
}

/**
 * How solid an enemy draws: 1 in plain sight, less when hidden. A warden
 * drops straight to `CLOAKED_ALPHA`. A phantom eases down to
 * `PHANTOM_DUST_ALPHA` in step with `phantomSolid`, because what is left of it
 * by then is a thin cloud of dots (see `EnemyBody`).
 */
export function cloakAlpha(enemy: Enemy, lag = 0): number {
  if (enemy.kind !== "phantom" || enemy.cloakTicks === undefined) return isCloaked(enemy) ? CLOAKED_ALPHA : 1;
  return PHANTOM_DUST_ALPHA + (1 - PHANTOM_DUST_ALPHA) * phantomSolid(enemy, lag);
}
