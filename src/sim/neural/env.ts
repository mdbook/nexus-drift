import { advanceGame } from "@/game/advanceGame";
import { HAULING, WORKER } from "@/game/balance";
import type { SteerCommand, WorkerController } from "@/game/control";
import { createInitialGameState, migrateGameState } from "@/game/factories";
import type { Agent, GameState, WorkerKind } from "@/game/types";
import { type EnemyMemory, OBS_RANGE, observeWorker } from "@/sim/neural/observe";

/**
 * A reinforcement-learning environment around the real sim: one worker is steered by
 * the caller, every other worker stays on the scripted AI. One `step` = `actionRepeat`
 * ticks with the same command held. Deterministic for a given start state and actions.
 */

export type EnvOpts = {
  /** Start from this saved state (a snapshot JSON). Omit to start a fresh colony from `seed`. */
  start?: unknown;
  seed?: number;
  /** Which worker to steer. Defaults to the lowest-id active miner. */
  kind?: WorkerKind;
  /** Ticks per decision. */
  actionRepeat?: number;
  /** Episode length in ticks (a time limit: `truncated`, not `terminated`). */
  episodeTicks?: number;
  /** Curriculum switch: false wipes every enemy each tick, so the worker can learn to mine and haul first. */
  enemies?: boolean;
  /** Override some `REWARD` weights for this episode (reward-shaping experiments). */
  reward?: Partial<Record<keyof typeof REWARD, number>>;
};

export type Action = [dx: number, dy: number, throttle: number];

export type StepInfo = {
  banked: number;
  picked: number;
  damage: number;
  deaths: number;
  corrupted: number;
  /** Distance closed on the current goal (nearest node while the pack has room, else home), in `OBS_RANGE` units. */
  progress: number;
};

export type StepResult = {
  obs: number[];
  reward: number;
  terminated: boolean;
  truncated: boolean;
  info: StepInfo;
};

/** Reward weights. Banking a full pack is worth 1. */
export const REWARD = {
  bankPerPack: 1,
  pickupPerPack: 0.1,
  damagePerMaxHp: 1,
  death: 2,
  corrupted: 3,
  /**
   * Shaping: per `OBS_RANGE` of distance closed on the goal. Banking alone is too sparse a
   * signal (the first PPO run learned to stand still); this points the way to the next pack.
   */
  progress: 0.5,
  /** Per step, scaled by 1 - cos(turn angle): discourages twitchy steering. */
  turn: 0.002,
} as const;

export class NeuralWorkerEnv {
  state!: GameState;
  agentId = -1;
  private repeat = 4;
  private episodeTicks = 6000;
  private enemies = true;
  private weights: Record<keyof typeof REWARD, number> = { ...REWARD };
  private ticks = 0;
  private command: SteerCommand = { dx: 0, dy: 0, throttle: 0 };
  private memory: EnemyMemory = new Map();
  /** Goal distance on the last live tick; a reboot's teleport home is charged against it. */
  private aliveDist: number | null = null;
  private readonly control: WorkerController = (_state, agent) =>
    agent.id === this.agentId ? this.command : null;

  reset(opts: EnvOpts = {}): number[] {
    this.repeat = opts.actionRepeat ?? 4;
    this.episodeTicks = opts.episodeTicks ?? 6000;
    this.weights = { ...REWARD, ...opts.reward };
    this.enemies = opts.enemies ?? true;
    this.ticks = 0;
    this.command = { dx: 0, dy: 0, throttle: 0 };
    this.memory = new Map();
    this.aliveDist = null;
    if (opts.start !== undefined) {
      this.state = migrateGameState(opts.start as Parameters<typeof migrateGameState>[0]);
    } else {
      this.state = createInitialGameState(opts.seed ?? 1);
      this.state.upgradeAutoMaster = "all";
    }
    const kind = opts.kind ?? "miner";
    const pick = this.state.agents.filter((a) => a.active && a.kind === kind).sort((a, b) => a.id - b.id)[0];
    if (!pick) throw new Error(`no active ${kind} to steer`);
    this.agentId = pick.id;
    if (!this.enemies) this.state.enemies = [];
    return observeWorker(this.state, this.agent, this.memory);
  }

  get agent(): Agent {
    const agent = this.state.agents.find((a) => a.id === this.agentId);
    if (!agent) throw new Error("steered worker vanished");
    return agent;
  }

  /** Steer the worker for `actionRepeat` ticks. */
  step(action: Action): StepResult {
    const prev = this.command;
    this.command = { dx: action[0], dy: action[1], throttle: action[2] };
    const info = this.advance(this.control);
    return this.finish(info, turnCost(prev, this.command));
  }

  /**
   * Let the scripted AI drive the worker for `actionRepeat` ticks and report what it did
   * as an action (heading + throttle), for imitation learning. Returns the observation
   * the scripted AI acted on, then the action label.
   */
  stepScripted(): StepResult & { action: Action; actedOn: number[] } {
    const actedOn = observeWorker(this.state, this.agent, new Map(this.memory));
    const before = this.agent;
    const x0 = before.x;
    const y0 = before.y;
    // Same top speed the steering hook uses at throttle 1, so labels and commands share a scale.
    const maxStep =
      before.speed * before.speedMod * WORKER.traversingSpeed * (1 + before.veteranRank * 0.05) * this.repeat;
    const info = this.advance(undefined);
    const after = this.agent;
    const dx = after.x - x0;
    const dy = after.y - y0;
    const moved = Math.hypot(dx, dy);
    const action: Action = moved > 1e-6 ? [dx / moved, dy / moved, Math.min(1, moved / maxStep)] : [0, 0, 0];
    return { ...this.finish(info, 0), action, actedOn };
  }

  private advance(control: WorkerController | undefined): StepInfo {
    const info: StepInfo = { banked: 0, picked: 0, damage: 0, deaths: 0, corrupted: 0, progress: 0 };
    const capacity = HAULING.capacity[this.agent.kind];
    for (let i = 0; i < this.repeat; i++) {
      const before = this.agent;
      const load0 = before.cargoLoad;
      const hp0 = before.hp;
      const rebooting0 = before.rebootTicks > 0;
      const corrupted0 = before.corrupted;
      const goal0 = goalOf(this.state, before);
      this.state = advanceGame(this.state, undefined, control);
      if (!this.enemies) this.state.enemies = [];
      this.ticks++;
      const after = this.agent;
      if (!rebooting0 && after.rebootTicks > 0 && !after.corrupted) info.deaths++;
      if (!corrupted0 && after.corrupted) info.corrupted++;
      if (after.cargoLoad > load0) info.picked += (after.cargoLoad - load0) / capacity;
      else if (after.cargoLoad < load0 && after.rebootTicks === 0 && !after.corrupted)
        info.banked += (load0 - after.cargoLoad) / capacity;
      if (!rebooting0 && after.hp < hp0) info.damage += (hp0 - after.hp) / after.maxHp;
      // Only while the goal holds still: a goal switch (pack filled, banked, a nearer node) is not progress.
      const goal1 = goalOf(this.state, after);
      if (goal0.key === goal1.key && !rebooting0 && after.rebootTicks === 0 && !after.corrupted)
        info.progress += (goal0.dist - goal1.dist) / OBS_RANGE;
      // A reboot sends the worker home: charge back the ground it lost, or dying and walking out again farms the shaping.
      if (rebooting0 && after.rebootTicks === 0 && this.aliveDist !== null)
        info.progress += (this.aliveDist - goal1.dist) / OBS_RANGE;
      if (after.rebootTicks === 0 && !after.corrupted) this.aliveDist = goal1.dist;
    }
    return info;
  }

  private finish(info: StepInfo, turn: number): StepResult {
    const reward =
      info.banked * this.weights.bankPerPack +
      info.picked * this.weights.pickupPerPack -
      info.damage * this.weights.damagePerMaxHp -
      info.deaths * this.weights.death -
      info.corrupted * this.weights.corrupted +
      info.progress * this.weights.progress -
      turn * this.weights.turn;
    return {
      obs: observeWorker(this.state, this.agent, this.memory),
      reward,
      terminated: false,
      truncated: this.ticks >= this.episodeTicks,
      info,
    };
  }
}

/** 0 for the same heading, 2 for a full reversal; 0 when either command stands still. */
function turnCost(a: SteerCommand, b: SteerCommand): number {
  const ma = Math.hypot(a.dx, a.dy);
  const mb = Math.hypot(b.dx, b.dy);
  if (ma < 1e-6 || mb < 1e-6 || a.throttle <= 0 || b.throttle <= 0) return 0;
  return 1 - (a.dx * b.dx + a.dy * b.dy) / (ma * mb);
}

/** Where the worker should be heading: home with a full pack, otherwise the nearest node. */
function goalOf(state: GameState, agent: Agent): { key: number; dist: number } {
  if (agent.cargoLoad >= HAULING.capacity[agent.kind])
    return { key: -1, dist: Math.hypot(agent.homeX - agent.x, agent.homeY - agent.y) };
  let key = -2;
  let best = Infinity;
  for (const node of state.nodes) {
    const d = Math.hypot(node.x - agent.x, node.y - agent.y);
    if (d < best) {
      best = d;
      key = node.id;
    }
  }
  return { key, dist: Number.isFinite(best) ? best : 0 };
}
