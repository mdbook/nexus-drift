import type { VisibleResourceKey } from "@/game/types";
import { ease } from "@/lib/enemyMotion";

/** Light, body, shadow and outline of one material. */
export type NodeTone = { lite: string; mid: string; shade: string; out: string };
export const NODE_TONE: Record<VisibleResourceKey, NodeTone> = {
  ore: { lite: "#c3ccd6", mid: "#8a95a3", shade: "#566170", out: "#dde4ec" },
  gold: { lite: "#ffe58a", mid: "#f5b72a", shade: "#b3761a", out: "#fff1b8" },
  gems: { lite: "#9df7e4", mid: "#35d3b6", shade: "#0f8572", out: "#ecfffb" },
  energy: { lite: "#c9ffd5", mid: "#57e879", shade: "#1f9a48", out: "#e2ffe8" },
};
/** A node the blight has taken: the same shapes in purple. */
export const NODE_BLIGHT: NodeTone = { lite: "#e6ccff", mid: "#b06cf0", shade: "#6b2fa8", out: "#f3e3ff" };
/** How many separate pieces each kind is drawn from. They go one by one as the node is mined. */
export const NODE_PIECES: Record<VisibleResourceKey, number> = { ore: 5, gold: 6, gems: 8, energy: 5 };
const MIN_PIECES: Record<VisibleResourceKey, number> = { ore: 1, gold: 1, gems: 2, energy: 1 };
/** Pieces still standing with `left` (0 to 1) of the node unmined. */
export const nodePieces = (kind: VisibleResourceKey, left: number) =>
  Math.min(NODE_PIECES[kind], Math.max(MIN_PIECES[kind], Math.ceil(left * NODE_PIECES[kind] - 1e-6)));

/** Ticks from one core stroke to the next. */
export const ENERGY_BEAT = 64;
/** Ticks the core spends drawing in before it lets go. */
export const ENERGY_WIND = 10;
const WIND = ENERGY_WIND;
/**
 * The energy core's swell through one beat, 0 at rest: it draws in a little,
 * is let go like a spring and swells past 1, then sinks back to rest. It never
 * turns, it only breathes out with each stroke.
 */
export const corePulse = (at: number) => {
  if (at < WIND) return -0.25 * ease(at / WIND);
  const x = at - WIND;
  const sprung = 1 - 1.25 * Math.exp(-0.45 * x) * (Math.cos(0.6 * x) + 0.75 * Math.sin(0.6 * x));
  return sprung * (1 - ease((x - 5) / 34));
};
/** The loose chips' drift for the same beat, -1 pulled in to 1 thrown out: drawn in on the wind, then swinging to rest. */
export const chipSwing = (at: number) => {
  if (at < WIND) return -ease(at / WIND);
  const x = at - WIND;
  return -Math.exp(-0.11 * x) * (Math.cos(0.42 * x) + 0.262 * Math.sin(0.42 * x));
};
