import type { Agent, TaskState } from "@/game/types";
import { MOVE_EPSILON, SNAP_DISTANCE, TURN_TICKS, toDeg, turn } from "@/lib/enemyHeading";

/** How a worker is standing this frame. Everything here is for drawing only. */
export type WorkerPose = {
  /** Rotation in degrees for a shape drawn facing up. */
  deg: number;
  /** Ground covered so far, in px: legs step and treads roll off this, so feet never slide. */
  travel: number;
  /** 0 travelling to 1 set up at its node. Ramps over `SETTLE_TICKS`; ease it before use. */
  work: number;
  /** 0 to 1 while a runner sprints or any worker runs from a threat. Ramps like `work`. */
  rush: number;
  /** A phase that only ever runs forward, faster while working: drill grooves, rim lights. */
  spin: number;
  /** How hard it is turning, -1 left to 1 right. Biggest as a turn starts, settles to 0 as it lines up. */
  bank: number;
};

type Entry = WorkerPose & { x: number; y: number; want: number; t: number; seen: number };

/** Tasks a worker does standing at its node (`WORK_TASKS`, plus the two shared ones). */
const AT_NODE: ReadonlySet<TaskState> = new Set<TaskState>([
  "Mining",
  "Collecting",
  "Syncing",
  "Working",
  "Purging residue",
]);
/** Degrees still to turn that count as a full bank. */
const BANK_DEG = 60;
/** Ticks to set up at a node or pack up again. */
const SETTLE_TICKS = 14;
const RUSH_TICKS = 10;
/** `spin` per tick: idling, and what working adds on top. */
const SPIN = { idle: 0.012, work: 0.075 };

export const isAtNode = (agent: Agent) => AT_NODE.has(agent.task);

const toward = (value: number, goal: number, step: number) =>
  value < goal ? Math.min(goal, value + step) : Math.max(goal, value - step);

/**
 * Gives every worker a facing and the slow-changing values its body animates
 * from. The sim stores none of them, so this reads them off the drawn
 * positions: a worker looks along its direction of travel, and at its node
 * while it works there. Render-only state: it never touches the game.
 */
export class WorkerHeadingTracker {
  private entries = new Map<number, Entry>();
  private stamp = 0;

  /** `t` is the frame clock in ticks. `snap` skips the easing (reduced motion). */
  update(agents: readonly Agent[], t: number, snap = false): ReadonlyMap<number, WorkerPose> {
    const { entries } = this;
    const stamp = ++this.stamp;
    for (const agent of agents) {
      if (!agent.active) continue;
      const working = isAtNode(agent);
      const rushing = agent.sprintTicks > 0 || agent.task === "Evading";
      const tdx = agent.tx - agent.x;
      const tdy = agent.ty - agent.y;

      let entry = entries.get(agent.id);
      if (!entry) {
        const want = tdx !== 0 || tdy !== 0 ? toDeg(tdx, tdy) : 0;
        entry = {
          x: agent.x,
          y: agent.y,
          want,
          deg: want,
          t,
          seen: stamp,
          travel: 0,
          spin: 0,
          bank: 0,
        } as Entry;
        entry.work = working ? 1 : 0;
        entry.rush = rushing ? 1 : 0;
        entries.set(agent.id, entry);
        continue;
      }
      entry.seen = stamp;

      const mx = agent.x - entry.x;
      const my = agent.y - entry.y;
      const moved = mx * mx + my * my;
      if (moved > SNAP_DISTANCE * SNAP_DISTANCE) {
        entry.x = agent.x;
        entry.y = agent.y;
      } else if (moved >= MOVE_EPSILON * MOVE_EPSILON) {
        entry.want = toDeg(mx, my);
        entry.travel += Math.sqrt(moved);
        entry.x = agent.x;
        entry.y = agent.y;
      }
      if (working && (tdx !== 0 || tdy !== 0)) entry.want = toDeg(tdx, tdy);

      const raw = t - entry.t;
      entry.t = t;
      // A negative or huge step is the tick counter wrapping, or a loaded save.
      const jumped = raw < 0 || raw > 30;
      const dt = jumped ? 0 : raw;
      entry.deg += turn(entry.deg, entry.want) * (snap || jumped ? 1 : 1 - Math.exp(-dt / TURN_TICKS));
      entry.work = snap || jumped ? Number(working) : toward(entry.work, Number(working), dt / SETTLE_TICKS);
      entry.rush = snap || jumped ? Number(rushing) : toward(entry.rush, Number(rushing), dt / RUSH_TICKS);
      entry.spin += dt * (SPIN.idle + SPIN.work * entry.work);
      entry.bank = snap ? 0 : Math.max(-1, Math.min(1, turn(entry.deg, entry.want) / BANK_DEG));
    }
    if (entries.size > agents.length + 8) {
      for (const [id, entry] of entries) if (entry.seen !== stamp) entries.delete(id);
    }
    return entries;
  }
}
