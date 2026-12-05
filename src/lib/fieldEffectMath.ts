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

const JAGS = 6;
/** How many times a bolt re-jitters over its life. */
export const JITTERS = 3;

/** The main path and the fork of a bolt, in world coordinates. `shape` picks which jitter it is. */
export function boltPath(x1: number, y1: number, x2: number, y2: number, id: number, shape: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const amp = Math.min(7, 2 + len * 0.06);
  const seed = id * 7 + shape;
  const pts: (readonly [number, number])[] = [[x1, y1]];
  for (let i = 1; i < JAGS; i++) {
    const along = (i + (rand(seed, i) - 0.5) * 0.5) / JAGS;
    const off = (i % 2 ? 1 : -1) * amp * (0.5 + rand(seed, i + 20));
    pts.push([x1 + dx * along - uy * off, y1 + dy * along + ux * off]);
  }
  pts.push([x2, y2]);
  const main = pts.map(([x, y], i) => `${i ? "L" : "M"}${n(x)},${n(y)}`).join("");
  const [fx, fy] = pts[2 + (rand(seed, 40) < 0.5 ? 0 : 1)];
  const side = rand(seed, 41) < 0.5 ? -1 : 1;
  const fl = Math.min(26, len * 0.25);
  const fork =
    `M${n(fx)},${n(fy)}L${n(fx + ux * fl * 0.5 - uy * side * fl * 0.5)},${n(fy + uy * fl * 0.5 + ux * side * fl * 0.5)}` +
    `L${n(fx + ux * fl * 0.45 - uy * side * fl * 0.3)},${n(fy + uy * fl * 0.45 + ux * side * fl * 0.3)}` +
    `L${n(fx + ux * fl - uy * side * fl * 0.6)},${n(fy + uy * fl + ux * side * fl * 0.6)}`;
  return { main, fork };
}
