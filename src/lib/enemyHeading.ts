import { ENEMY_SPECIAL, ZAPPER } from "@/game/balance";
import type { Enemy, GameState } from "@/game/types";

/** Where an enemy is looking this frame, and how far it is from what it is after. */
export type EnemyPose = {
  /** Rotation in degrees for a shape drawn facing up. */
  deg: number;
  /** Distance to the edge of its target, or Infinity with no target. */
  dist: number;
  /** Close enough to act on the target: bite, fire, drain or rot. */
  near: boolean;
  /**
   * Leech only: where its head and each body segment sit, as x,y pairs in the
   * body's own turned space (0,0 is the enemy, up is forward).
   */
  spine?: number[];
};

type Entry = EnemyPose & {
  x: number;
  y: number;
  want: number;
  t: number;
  seen: number;
  /** Leech: last drawn position, distance crawled, and the chain in world space. */
  lastX: number;
  lastY: number;
  travel: number;
  chain?: number[];
};

// movement.ts steers leeches and city attackers at this fixed home anchor.
const HOME = { x: 500, y: 490, r: 0 };
/** A unit must travel this far before its direction of travel is trusted. */
export const MOVE_EPSILON = 1;
/** Same snap rule as interpolateField: a jump this large is a teleport. */
export const SNAP_DISTANCE = 40;
/** Time constant of a turn, in ticks. */
export const TURN_TICKS = 4;
const CONTACT_REACH = 16;
/** Leech body: gap from each segment to the one in front, head first. */
const LEECH_LINKS = [9, 8, 7, 6, 5];
/** The leech head swings this far to each side, once per this much ground. */
const LEECH_WEAVE = { reach: 3, every: 30 };

function targetOf(enemy: Enemy, game: GameState): { x: number; y: number; r: number } | null {
  if (enemy.role === "corruptor") {
    const node = game.nodes.find((entry) => entry.id === enemy.targetNodeId);
    return node ? { x: node.x, y: node.y, r: node.size } : null;
  }
  if (enemy.kind === "leech" || enemy.targetKind === "city") return HOME;
  if (enemy.targetId === null) return null;
  const pool =
    enemy.targetKind === "turret"
      ? game.turrets
      : enemy.targetKind === "sentinel"
        ? game.sentinels
        : enemy.targetKind === "scout"
          ? game.scouts
          : game.agents;
  const hit = pool.find((entry) => entry.id === enemy.targetId);
  return hit ? { x: hit.x, y: hit.y, r: 0 } : null;
}

function reachOf(enemy: Enemy): number {
  if (enemy.kind === "zapper") return ZAPPER.firingRange + 10;
  if (enemy.kind === "leech") return ENEMY_SPECIAL.leech.drainRadius;
  if (enemy.role === "corruptor") return 10;
  return CONTACT_REACH;
}

export const toDeg = (dx: number, dy: number) => (Math.atan2(dy, dx) * 180) / Math.PI + 90;
/** Shortest signed turn from `from` to `to`, in degrees. */
export const turn = (from: number, to: number) => ((((to - from + 180) % 360) + 360) % 360) - 180;

/**
 * Moves a leech's body like a snake. The head weaves from side to side as it
 * covers ground, and every segment is dragged on a fixed-length link behind
 * the one in front, so the body runs through wherever the head has been and
 * bends through turns. Standing still it holds its shape.
 */
function crawl(entry: Entry, x: number, y: number, flat: boolean) {
  const step = Math.hypot(x - entry.lastX, y - entry.lastY);
  const jumped = step > SNAP_DISTANCE;
  if (!jumped) entry.travel += step;
  entry.lastX = x;
  entry.lastY = y;

  const rad = (entry.deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const side = flat ? 0 : LEECH_WEAVE.reach * Math.sin((entry.travel * 2 * Math.PI) / LEECH_WEAVE.every);
  // Forward is (sin, -cos) and the enemy's right is (cos, sin) for a shape drawn facing up.
  let px = x + cos * side;
  let py = y + sin * side;
  const chain = entry.chain && !jumped ? entry.chain : [];
  const laid = chain.length > 0;
  chain[0] = px;
  chain[1] = py;
  LEECH_LINKS.forEach((link, i) => {
    const at = 2 * (i + 1);
    // A new body starts out straight behind the head.
    const dx = laid ? chain[at] - px : -sin;
    const dy = laid ? chain[at + 1] - py : cos;
    const gap = Math.hypot(dx, dy) || 1;
    px = chain[at] = px + (dx / gap) * link;
    py = chain[at + 1] = py + (dy / gap) * link;
  });
  entry.chain = chain;

  const spine = (entry.spine ??= []);
  for (let i = 0; i < chain.length; i += 2) {
    const ox = chain[i] - x;
    const oy = chain[i + 1] - y;
    spine[i] = ox * cos + oy * sin;
    spine[i + 1] = -ox * sin + oy * cos;
  }
}

/**
 * Gives every enemy a facing. The sim stores no heading, so this reads it off
 * the drawn positions: an enemy looks along its direction of travel, and at its
 * target once it is in reach or standing still. Turns are eased so nothing
 * snaps. Render-only state: it never touches the game, and calling it twice for
 * the same frame changes nothing.
 */
export class HeadingTracker {
  private entries = new Map<number, Entry>();
  private stamp = 0;

  /** `t` is the frame clock in ticks. `snap` skips the easing (reduced motion). */
  update(game: GameState, t: number, snap = false): ReadonlyMap<number, EnemyPose> {
    const { entries } = this;
    const stamp = ++this.stamp;
    for (const enemy of game.enemies) {
      const target = targetOf(enemy, game);
      const tdx = target ? target.x - enemy.x : 0;
      const tdy = target ? target.y - enemy.y : 0;
      const dist = target ? Math.max(0, Math.hypot(tdx, tdy) - target.r) : Infinity;
      const near = dist <= reachOf(enemy);
      const facesTarget = target !== null && (tdx !== 0 || tdy !== 0);

      let entry = entries.get(enemy.id);
      if (!entry) {
        const want = facesTarget ? toDeg(tdx, tdy) : toDeg(HOME.x - enemy.x, HOME.y - enemy.y);
        entry = { x: enemy.x, y: enemy.y, want, deg: want, dist, near, t, seen: stamp } as Entry;
        Object.assign(entry, { lastX: enemy.x, lastY: enemy.y, travel: 0 });
        if (enemy.kind === "leech") crawl(entry, enemy.x, enemy.y, snap);
        entries.set(enemy.id, entry);
        continue;
      }
      entry.seen = stamp;
      entry.dist = dist;
      entry.near = near;
      // A wreck keeps the facing it died with; a latched warden rides its host.
      if (enemy.hp <= 0 || enemy.latchedWorkerId != null) {
        entry.t = t;
        continue;
      }

      const mx = enemy.x - entry.x;
      const my = enemy.y - entry.y;
      const moved = mx * mx + my * my;
      if (moved > SNAP_DISTANCE * SNAP_DISTANCE) {
        entry.x = enemy.x;
        entry.y = enemy.y;
      } else if (moved >= MOVE_EPSILON * MOVE_EPSILON) {
        entry.want = toDeg(mx, my);
        entry.x = enemy.x;
        entry.y = enemy.y;
      }
      if (near && facesTarget) entry.want = toDeg(tdx, tdy);

      const dt = t - entry.t;
      entry.t = t;
      // A negative or huge step is the tick counter wrapping, or a loaded save.
      const ease = snap || dt < 0 || dt > 30 ? 1 : 1 - Math.exp(-dt / TURN_TICKS);
      entry.deg += turn(entry.deg, entry.want) * ease;
      if (enemy.kind === "leech") crawl(entry, enemy.x, enemy.y, snap);
    }
    if (entries.size > game.enemies.length + 32) {
      for (const [id, entry] of entries) if (entry.seen !== stamp) entries.delete(id);
    }
    return entries;
  }
}
