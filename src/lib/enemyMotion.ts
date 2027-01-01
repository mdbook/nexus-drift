/** 0 to 1 with no speed at either end, so a move built from it never starts or stops with a jolt. */
export const ease = (value: number) => {
  const x = Math.min(1, Math.max(0, value));
  return x * x * (3 - 2 * x);
};

export const RUSHER_CHOP_TICKS = 28;
/**
 * One rusher chop, `at` running 0..1: -1 is wound back with the blades spread,
 * 1 is slammed shut. The speed never jumps: an eased wind-up, then the blades
 * are let go like a spring (they speed up into the bite, overshoot a touch and
 * settle), then an eased release.
 */
export const rusherChop = (at: number) => {
  const wound = 0.42;
  if (at < wound) return -ease(at / wound);
  const ticks = (at - wound) * RUSHER_CHOP_TICKS;
  const spring = 1 - 2 * Math.exp(-0.7 * ticks) * (Math.cos(0.714 * ticks) + 0.98 * Math.sin(0.714 * ticks));
  return spring * (1 - ease((at - 0.72) / 0.28));
};
