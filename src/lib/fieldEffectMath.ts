/** Pure maths for the field effects: seeded shapes and shot timing. */
export const n = (value: number) => Math.round(value * 10) / 10;
export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Same value in, same value out: a seeded 0..1 so a shape never changes between frames. */
export function rand(seed: number, i: number) {
  let h = Math.imul(seed | 0, 0x9e3779b1) ^ Math.imul(i + 1, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;

/** The slug leaves the barrel and arrives by this share of the shot's life; the spark takes the rest. */
export const MUZZLE = 20;
export const ARRIVE = 0.7;
export const FLASH_END = 0.25;

/** How far along its path the slug is, 0 at the gun and 1 at the target: fast out, then it settles in. */
export function slugAt(progress: number) {
  return easeOut(progress / ARRIVE);
}

const smooth = (u: number) => {
  const x = clamp01(u);
  return x * x * (3 - 2 * x);
};
const TAU = 2 * Math.PI;
const JOINTS = 9;
/** Share of a bolt's life its tip takes to reach the target; the strike and the drain take the rest. */
export const BOLT_REACH = 0.78;
const BOLT_DRAIN = 0.86;

type Spot = readonly [number, number];
const line = (pts: Spot[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${n(x)},${n(y)}`).join("");

/**
 * A zapper bolt at `age` ticks of `maxLife`, in world coordinates. Nothing in
 * it jumps from frame to frame: every joint sways on two slow waves of its
 * own, the tip creeps out of the zapper, speeds up and settles on the target
 * (`reach`), a fork sprouts and pulls back in as the tip passes it, the whole
 * channel swells once when it lands (`surge`) and then drains into the target
 * tail first. `tip` is the leading end.
 */
export function boltShape(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  id: number,
  age: number,
  maxLife: number
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const u = clamp01(age / maxLife);
  const reach = smooth(u / BOLT_REACH);
  const drain = smooth((u - BOLT_DRAIN) / (1 - BOLT_DRAIN));
  const rise = smooth((u - BOLT_REACH + 0.04) / 0.07);
  const surge = rise * (1 - smooth((u - BOLT_REACH - 0.05) / 0.14));
  const amp = Math.min(9, 3 + len * 0.05);
  const sway = (i: number) =>
    0.62 * Math.sin(age * (0.5 + rand(id, i) * 0.35) + rand(id, i + 50) * TAU) +
    0.38 * Math.sin(age * (1.05 + rand(id, i + 9) * 0.5) + rand(id, i + 70) * TAU);
  const joint = (i: number): Spot => {
    const pin = Math.sin((Math.PI * i) / JOINTS) ** 0.6;
    const along = i === 0 || i === JOINTS ? i / JOINTS : (i + (rand(id, i + 30) - 0.5) * 0.5) / JOINTS;
    const off = amp * pin * ((i % 2 ? 1 : -1) * (0.45 + rand(id, i + 20) * 0.5) + sway(i) * 0.55);
    return [x1 + dx * along - uy * off, y1 + dy * along + ux * off];
  };
  const joints = Array.from({ length: JOINTS + 1 }, (_, i) => joint(i));
  const at = (k: number): Spot => {
    const i = Math.min(JOINTS - 1, Math.floor(k));
    const f = k - i;
    return [
      joints[i][0] + (joints[i + 1][0] - joints[i][0]) * f,
      joints[i][1] + (joints[i + 1][1] - joints[i][1]) * f,
    ];
  };
  const from = drain * JOINTS;
  const to = reach * JOINTS;
  const tip = at(to);
  const shown: Spot[] = [];
  if (to - from > 0.01) {
    shown.push(at(from));
    for (let i = Math.floor(from) + 1; i < to; i++) shown.push(joints[i]);
    shown.push(tip);
  }
  // Two forks, each rooted on a joint: it shoots out as the tip goes by, wavers, and is drawn back in.
  const forks: string[] = [];
  [0, 1].forEach((k) => {
    const root = 2 + k * 3 + (rand(id, 40 + k) < 0.5 ? 0 : 1);
    const past = to - root;
    const out = smooth(past / 1.1) * (1 - smooth((past - 1.6) / 2.2));
    if (out < 0.02 || root < from) return;
    const side = rand(id, 44 + k) < 0.5 ? -1 : 1;
    const reachOut = Math.min(24, len * 0.24) * out;
    const [rx, ry] = joints[root];
    const turn = side * (0.75 + 0.2 * sway(20 + k));
    const fx = ux * Math.cos(turn) - uy * Math.sin(turn);
    const fy = ux * Math.sin(turn) + uy * Math.cos(turn);
    const kink = side * reachOut * 0.22 * (1 + 0.5 * sway(24 + k));
    forks.push(
      line([
        [rx, ry],
        [rx + fx * reachOut * 0.45 - fy * kink, ry + fy * reachOut * 0.45 + fx * kink],
        [rx + fx * reachOut * 0.7 + fy * kink * 0.6, ry + fy * reachOut * 0.7 - fx * kink * 0.6],
        [rx + fx * reachOut, ry + fy * reachOut],
      ])
    );
  });
  return { main: shown.length > 1 ? line(shown) : "", forks, tip, reach, surge, drain };
}
