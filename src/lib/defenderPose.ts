import type { GameState } from "@/game/types";
import { TURN_TICKS, turn } from "@/lib/enemyHeading";

/** How a turret is standing this frame. Everything here is for drawing only. */
export type TurretPose = {
  /** Where the guns point, in degrees, 0 being up. */
  aim: number;
  /** Ticks since its cooldown last went up, which is exactly when it fired. */
  sinceShot: number;
};
export type SiloPose = { aim: number };
export type ScoutPose = {
  /** Rotation in degrees for a shape drawn facing up. */
  deg: number;
  /** 0 patrolling to 1 locked onto a target. */
  alert: number;
};
export type SentinelPose = {
  deg: number;
  /** 0 holding position to 1 charging at something. */
  rush: number;
  /** Ticks since its cooldown last went up, which is when it struck. */
  sinceStrike: number;
};

export type DefenderPoses = {
  turrets: ReadonlyMap<number, TurretPose>;
  silos: ReadonlyMap<number, SiloPose>;
  scouts: ReadonlyMap<number, ScoutPose>;
  sentinels: ReadonlyMap<number, SentinelPose>;
};

type Seen = { seen: number; t: number };
type TurretEntry = TurretPose & Seen & { cooldown: number };
type SiloEntry = SiloPose & Seen;
type ScoutEntry = ScoutPose & Seen;
type SentinelEntry = SentinelPose & Seen & { cooldown: number };

/** Ticks for the alert and rush ramps to run their full 0 to 1. */
const ALERT_TICKS = 12;
const RUSH_TICKS = 10;
/** Stands in for "never": far past every animation that reads it. */
const LONG_AGO = 1000;

/** Game angle (radians, 0 = right) to sprite degrees (0 = up). */
export const angleToDeg = (angle: number) => (angle * 180) / Math.PI + 90;

const toward = (value: number, goal: number, step: number) =>
  value < goal ? Math.min(goal, value + step) : Math.max(goal, value - step);

/** One sweep over a kind: creates, steps and forgets entries. `step` gets the entry, the item and the clock step. */
function sweep<Item extends { id: number }, Entry extends Seen>(
  entries: Map<number, Entry>,
  items: readonly Item[],
  stamp: number,
  t: number,
  snap: boolean,
  create: (item: Item) => Omit<Entry, keyof Seen>,
  step: (entry: Entry, item: Item, dt: number, jump: boolean) => void
) {
  for (const item of items) {
    let entry = entries.get(item.id);
    if (!entry) {
      entry = { ...create(item), seen: stamp, t } as Entry;
      entries.set(item.id, entry);
      continue;
    }
    entry.seen = stamp;
    const raw = t - entry.t;
    entry.t = t;
    // A negative or huge step is the tick counter wrapping, or a loaded save.
    const jumped = raw < 0 || raw > 30;
    step(entry, item, jumped ? 0 : raw, snap || jumped);
  }
  if (entries.size > items.length) {
    for (const [id, entry] of entries) if (entry.seen !== stamp) entries.delete(id);
  }
}

const ease = (from: number, to: number, dt: number, snap: boolean) =>
  from + turn(from, to) * (snap ? 1 : 1 - Math.exp(-dt / TURN_TICKS));

/**
 * Gives every turret, silo, scout and sentinel the slow-changing values its
 * body animates from: a facing that eases toward the game angle, ticks since
 * the last shot, and the alert and rush ramps. The sim stores none of them.
 * Render-only state: it never touches the game.
 */
export class DefenderPoseTracker {
  private turrets = new Map<number, TurretEntry>();
  private silos = new Map<number, SiloEntry>();
  private scouts = new Map<number, ScoutEntry>();
  private sentinels = new Map<number, SentinelEntry>();
  private stamp = 0;

  /** `t` is the frame clock in ticks. `snap` skips the easing (reduced motion). */
  update(
    game: Pick<GameState, "turrets" | "missileSilos" | "scouts" | "sentinels">,
    t: number,
    snap = false
  ): DefenderPoses {
    const stamp = ++this.stamp;
    sweep(
      this.turrets,
      game.turrets,
      stamp,
      t,
      snap,
      (turret) => ({ aim: angleToDeg(turret.angle), sinceShot: LONG_AGO, cooldown: turret.cooldown }),
      (entry, turret, dt, jump) => {
        entry.aim = ease(entry.aim, angleToDeg(turret.angle), dt, jump);
        entry.sinceShot = turret.cooldown > entry.cooldown ? 0 : entry.sinceShot + dt;
        entry.cooldown = turret.cooldown;
      }
    );
    sweep(
      this.silos,
      game.missileSilos,
      stamp,
      t,
      snap,
      (silo) => ({ aim: angleToDeg(silo.angle) }),
      (entry, silo, dt, jump) => {
        entry.aim = ease(entry.aim, angleToDeg(silo.angle), dt, jump);
      }
    );
    sweep(
      this.scouts,
      game.scouts,
      stamp,
      t,
      snap,
      (scout) => ({ deg: angleToDeg(scout.angle), alert: scout.targetId !== null ? 1 : 0 }),
      (entry, scout, dt, jump) => {
        entry.deg = ease(entry.deg, angleToDeg(scout.angle), dt, jump);
        const goal = Number(scout.targetId !== null);
        entry.alert = jump ? goal : toward(entry.alert, goal, dt / ALERT_TICKS);
      }
    );
    sweep(
      this.sentinels,
      game.sentinels,
      stamp,
      t,
      snap,
      (sentinel) => ({
        deg: angleToDeg(sentinel.angle),
        rush: sentinel.task === "Intercepting" ? 1 : 0,
        sinceStrike: LONG_AGO,
        cooldown: sentinel.cooldown,
      }),
      (entry, sentinel, dt, jump) => {
        entry.deg = ease(entry.deg, angleToDeg(sentinel.angle), dt, jump);
        const goal = Number(sentinel.task === "Intercepting");
        entry.rush = jump ? goal : toward(entry.rush, goal, dt / RUSH_TICKS);
        entry.sinceStrike = sentinel.cooldown > entry.cooldown ? 0 : entry.sinceStrike + dt;
        entry.cooldown = sentinel.cooldown;
      }
    );
    return { turrets: this.turrets, silos: this.silos, scouts: this.scouts, sentinels: this.sentinels };
  }
}
