import { ease } from "@/lib/enemyMotion";

/**
 * A gun's kick, `since` ticks after the shot, 0 to 1: it snaps back over a
 * tick and a half, then eases home. Never jumps, so a barrel never teleports.
 */
export function recoilAt(since: number): number {
  if (!(since >= 0) || since > 30) return 0;
  return since < 1.5 ? ease(since / 1.5) : Math.exp(-(since - 1.5) / 3.2);
}

/**
 * A sentinel's strike, `since` ticks after it lands, in px forward: a short
 * pull back, a slam forward, then a spring settle home.
 */
export function slamAt(since: number): number {
  if (!(since >= 0) || since > 40) return 0;
  if (since < 4) return -2.2 * ease(since / 4);
  if (since < 6.5) return -2.2 + 8.2 * ease((since - 4) / 2.5);
  const ticks = since - 6.5;
  return 6 * Math.exp(-0.22 * ticks) * Math.cos(0.42 * ticks);
}

const hex = (value: string) => [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));

/**
 * The colour of one gem facet. `nx, ny` is the way the facet faces before the
 * gem is turned by `deg`; the light sits up and to the left of the screen and
 * does not move, so a facet brightens as it turns toward it.
 */
export function gemFacet(
  nx: number,
  ny: number,
  deg: number,
  paint: { lite: string; mid: string; shade: string }
): string {
  const a = (deg * Math.PI) / 180;
  const wx = nx * Math.cos(a) - ny * Math.sin(a);
  const wy = nx * Math.sin(a) + ny * Math.cos(a);
  const facing = (wx * -0.6 + wy * -0.8) / Math.hypot(nx, ny);
  const from = hex(paint.mid);
  const to = hex(facing >= 0 ? paint.lite : paint.shade);
  const mix = Math.min(1, Math.abs(facing));
  return `rgb(${from.map((value, i) => Math.round(value + (to[i] - value) * mix)).join(",")})`;
}
