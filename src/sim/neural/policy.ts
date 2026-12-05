import type { WorkerController } from "@/game/control";
import type { Agent } from "@/game/types";
import { type EnemyMemory, observeWorker } from "@/sim/neural/observe";

/**
 * A trained steering policy as plain JSON (written by `train/export.py`): a ReLU MLP with
 * the trainer's observation normalizer baked in. `layers[i].w` is [out][in]. The last layer
 * outputs the mean action [dx, dy, throttle] (or, with `actions`, one logit per entry); play uses the mean or argmax (no sampling), so a run
 * stays deterministic. Plain multiply-adds and max(): no Math.exp/tanh, which can differ
 * between JS engines.
 */
export type PolicyWeights = {
  obsMean: number[];
  obsStd: number[];
  layers: { w: number[][]; b: number[] }[];
  /** Discrete policies: the last layer outputs one logit per entry and play takes the argmax. */
  actions?: [number, number, number][];
};

export function mlpAct(weights: PolicyWeights, obs: number[]): [number, number, number] {
  let x = obs.map((v, i) => Math.max(-5, Math.min(5, (v - weights.obsMean[i]) / weights.obsStd[i])));
  weights.layers.forEach((layer, li) => {
    const last = li === weights.layers.length - 1;
    x = layer.w.map((row, o) => {
      let sum = layer.b[o];
      for (let i = 0; i < row.length; i++) sum += row[i] * x[i];
      return last ? sum : Math.max(0, sum);
    });
  });
  if (weights.actions) {
    let best = 0;
    for (let i = 1; i < x.length; i++) if (x[i] > x[best]) best = i;
    return weights.actions[best];
  }
  return [x[0], x[1], x[2]];
}

/**
 * Build a `WorkerController` that steers the workers `pick` selects with a trained policy,
 * re-deciding every `actionRepeat` ticks like the training env does.
 */
export function policyController(
  weights: PolicyWeights,
  pick: (agent: Agent) => boolean,
  actionRepeat = 4
): WorkerController {
  const memory = new Map<number, EnemyMemory>();
  const held = new Map<number, { dx: number; dy: number; throttle: number; until: number }>();
  let ticks = 0;
  let lastTick = -1;
  return (state, agent) => {
    if (!pick(agent)) return null;
    if (state.timers.tick !== lastTick) {
      lastTick = state.timers.tick;
      ticks++;
    }
    const current = held.get(agent.id);
    if (current && ticks < current.until) return current;
    let mem = memory.get(agent.id);
    if (!mem) memory.set(agent.id, (mem = new Map()));
    const [dx, dy, throttle] = mlpAct(weights, observeWorker(state, agent, mem));
    const next = { dx, dy, throttle, until: ticks + actionRepeat };
    held.set(agent.id, next);
    return next;
  };
}
