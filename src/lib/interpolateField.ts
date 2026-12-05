import type { GameState, Projectile } from "@/game/types";

// Units move a few world units per tick. A jump this large in one tick is a
// teleport (respawn, blink, send-home snap), so it snaps instead of streaking.
const SNAP_DISTANCE = 40;

type Point = { x: number; y: number };

function lerpPoint<T extends Point>(prev: T, next: T, alpha: number): T {
  const dx = next.x - prev.x;
  const dy = next.y - prev.y;
  if ((dx === 0 && dy === 0) || dx * dx + dy * dy > SNAP_DISTANCE * SNAP_DISTANCE) return next;
  return { ...next, x: prev.x + dx * alpha, y: prev.y + dy * alpha };
}

function lerpById<T extends Point & { id: number }>(prev: readonly T[], next: T[], alpha: number): T[] {
  if (prev.length === 0 || next.length === 0) return next;
  const before = new Map(prev.map((entry) => [entry.id, entry]));
  return next.map((entry) => {
    const from = before.get(entry.id);
    return from ? lerpPoint(from, entry, alpha) : entry;
  });
}

// Homing missiles are the only projectiles that travel (their head is x1/y1);
// every other projectile is a fixed line that fades.
function lerpMissiles(prev: readonly Projectile[], next: Projectile[], alpha: number): Projectile[] {
  if (prev.length === 0 || !next.some((entry) => entry.tag === "turret-missile")) return next;
  const before = new Map(prev.map((entry) => [entry.id, entry]));
  return next.map((entry) => {
    const from = entry.tag === "turret-missile" ? before.get(entry.id) : undefined;
    if (!from) return entry;
    const head = lerpPoint({ x: from.x1, y: from.y1 }, { x: entry.x1, y: entry.y1 }, alpha);
    return head.x === entry.x1 && head.y === entry.y1 ? entry : { ...entry, x1: head.x, y1: head.y };
  });
}

/**
 * The field as it looks `alpha` (0..1) of the way from tick `prev` to tick
 * `next`, so the renderer can draw every display frame instead of only on the
 * 33 ms sim tick. Only the positions of moving units are blended; every other
 * field is `next` untouched, plus `timers.frame`, the same instant as a fractional
 * tick for animation. Render-only: never feed the result back into the sim.
 */
export function interpolateField(prev: GameState, next: GameState, alpha: number): GameState {
  if (prev === next || alpha >= 1) return next;
  const t = Math.max(0, alpha);
  return {
    ...next,
    timers: { ...next.timers, frame: next.timers.tick - 1 + t },
    agents: lerpById(prev.agents, next.agents, t),
    enemies: lerpById(prev.enemies, next.enemies, t),
    scouts: lerpById(prev.scouts, next.scouts, t),
    sentinels: lerpById(prev.sentinels, next.sentinels, t),
    projectiles: lerpMissiles(prev.projectiles, next.projectiles, t),
    touristWorker:
      prev.touristWorker && next.touristWorker
        ? lerpPoint(prev.touristWorker, next.touristWorker, t)
        : next.touristWorker,
    lostDrone:
      prev.lostDrone && next.lostDrone ? lerpPoint(prev.lostDrone, next.lostDrone, t) : next.lostDrone,
  };
}
