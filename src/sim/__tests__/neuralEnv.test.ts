import { describe, expect, it } from "vitest";
import { advanceGame } from "@/game/advanceGame";
import { killWorker } from "@/game/subsystems/combat";
import { createInitialGameState, spawnEnemy } from "@/game/factories";
import type { GameState } from "@/game/types";
import { NeuralWorkerEnv } from "@/sim/neural/env";
import { OBS_DIM } from "@/sim/neural/observe";
import { mlpAct, type PolicyWeights } from "@/sim/neural/policy";

function run(ticks: number, control?: Parameters<typeof advanceGame>[2]): GameState {
  let state = createInitialGameState(424242);
  state.upgradeAutoMaster = "all";
  for (let i = 0; i < ticks; i++) state = advanceGame(state, undefined, control);
  return state;
}

describe("worker controller hook neutrality", () => {
  it("a controller that always returns null is byte-identical to no controller", () => {
    let calls = 0;
    const passive = run(600, () => {
      calls++;
      return null;
    });
    expect(calls).toBeGreaterThan(0);
    expect(JSON.stringify(passive)).toBe(JSON.stringify(run(600)));
  });
});

describe("steered worker pace", () => {
  // One tick of a steered miner heading west, optionally with a mite just east of it.
  const westStep = (withMite: boolean) => {
    const state = createInitialGameState(7);
    const miner = state.agents.find((a) => a.active && a.kind === "miner")!;
    miner.x = 600;
    miner.y = 400;
    if (withMite) {
      const mite = spawnEnemy(state.rng, state.nextEnemyId++, 0, "mite", state.timers.tick);
      mite.x = miner.x + 45;
      mite.y = miner.y;
      state.enemies.push(mite);
    }
    const next = advanceGame(state, undefined, (_s, a) =>
      a.id === miner.id ? { dx: -1, dy: 0, throttle: 1 } : null
    );
    return 600 - next.agents.find((a) => a.id === miner.id)!.x;
  };

  it("flees at the scripted evade speed, not travel speed", () => {
    const calm = westStep(false);
    expect(calm).toBeGreaterThan(0);
    expect(westStep(true)).toBeGreaterThan(calm * 1.1);
  });
});

describe("NeuralWorkerEnv", () => {
  it("emits fixed-size observations and is deterministic for the same actions", () => {
    const roll = () => {
      const env = new NeuralWorkerEnv();
      const out: number[] = [];
      const obs = env.reset({ seed: 9, episodeTicks: 400 });
      expect(obs).toHaveLength(OBS_DIM);
      for (let i = 0; i < 100; i++) {
        const r = env.step([Math.cos(i / 7), Math.sin(i / 5), 0.8]);
        expect(r.obs).toHaveLength(OBS_DIM);
        expect(r.obs.every(Number.isFinite)).toBe(true);
        out.push(r.reward, ...r.obs);
      }
      return out;
    };
    expect(roll()).toEqual(roll());
  });

  it("steers the chosen worker along the commanded heading", () => {
    const env = new NeuralWorkerEnv();
    env.reset({ seed: 3, enemies: false });
    const x0 = env.agent.x;
    const y0 = env.agent.y;
    env.step([1, 0, 1]);
    expect(env.agent.x).toBeGreaterThan(x0);
    expect(Math.abs(env.agent.y - y0)).toBeLessThan(Math.abs(env.agent.x - x0));
    env.step([0, 0, 0]);
    const x1 = env.agent.x;
    env.step([0, 0, 0]);
    // Standing still: only the separation pass can nudge it, never a full step.
    expect(Math.abs(env.agent.x - x1)).toBeLessThan(1);
  });

  it("mines by proximity and banks at the pad for reward", () => {
    const env = new NeuralWorkerEnv();
    env.reset({ seed: 5, enemies: false, episodeTicks: 6000 });
    let banked = 0;
    let picked = 0;
    for (let i = 0; i < 1500; i++) {
      const a = env.agent;
      const node = env.state.nodes.reduce((best, n) =>
        Math.hypot(n.x - a.homeX, n.y - a.homeY) < Math.hypot(best.x - a.homeX, best.y - a.homeY) ? n : best
      );
      const full = a.cargoLoad >= 24;
      const tx = full ? a.homeX : node.x;
      const ty = full ? a.homeY : node.y;
      const r = env.step([tx - a.x, ty - a.y, Math.min(1, Math.hypot(tx - a.x, ty - a.y) / 4)]);
      banked += r.info.banked;
      picked += r.info.picked;
      if (r.truncated) break;
    }
    expect(picked).toBeGreaterThan(1);
    expect(banked).toBeGreaterThan(1);
  });

  it("pays shaping for closing on the nearest node and charges it for backing off", () => {
    const env = new NeuralWorkerEnv();
    env.reset({ seed: 5, enemies: false });
    const toward = () => {
      const a = env.agent;
      const node = env.state.nodes.reduce((best, n) =>
        Math.hypot(n.x - a.x, n.y - a.y) < Math.hypot(best.x - a.x, best.y - a.y) ? n : best
      );
      return [node.x - a.x, node.y - a.y] as const;
    };
    const [tx, ty] = toward();
    const closer = env.step([tx, ty, 1]);
    expect(closer.info.progress).toBeGreaterThan(0);
    expect(closer.reward).toBeGreaterThan(0);
    const [bx, by] = toward();
    const away = env.step([-bx, -by, 1]);
    expect(away.info.progress).toBeLessThan(0);
    expect(env.step([0, 0, 0]).info.progress).toBeCloseTo(0, 1);
  });

  it("charges the shaping back when a death sends the worker home", () => {
    const env = new NeuralWorkerEnv();
    env.reset({ seed: 5, enemies: false });
    let out = 0;
    for (let i = 0; i < 5; i++) {
      const a = env.agent;
      const node = env.state.nodes.reduce((best, n) =>
        Math.hypot(n.x - a.x, n.y - a.y) < Math.hypot(best.x - a.x, best.y - a.y) ? n : best
      );
      out += env.step([node.x - a.x, node.y - a.y, 1]).info.progress;
    }
    expect(out).toBeGreaterThan(0.03);
    expect(env.agent.cargoLoad).toBe(0);
    killWorker(env.state, env.agent);
    let back = 0;
    for (let i = 0; i < 500 && env.agent.rebootTicks > 0; i++) back += env.step([0, 0, 0]).info.progress;
    expect(env.agent.rebootTicks).toBe(0);
    expect(out + back).toBeCloseTo(0, 2);
  });

  it("labels scripted moves as unit headings with throttle in [0, 1]", () => {
    const env = new NeuralWorkerEnv();
    env.reset({ seed: 11, episodeTicks: 800 });
    for (let i = 0; i < 50; i++) {
      const { action, actedOn } = env.stepScripted();
      expect(actedOn).toHaveLength(OBS_DIM);
      const mag = Math.hypot(action[0], action[1]);
      expect(mag === 0 || Math.abs(mag - 1) < 1e-9).toBe(true);
      expect(action[2]).toBeGreaterThanOrEqual(0);
      expect(action[2]).toBeLessThanOrEqual(1);
    }
  });
});

describe("mlpAct", () => {
  it("runs a ReLU MLP with input normalization and returns the mean action", () => {
    const weights: PolicyWeights = {
      obsMean: [1, 0],
      obsStd: [2, 1],
      layers: [
        {
          w: [
            [1, 0],
            [0, 1],
          ],
          b: [0, 0],
        },
        {
          w: [
            [1, -1],
            [0, 1],
            [0, 0],
          ],
          b: [0, 0, 0.5],
        },
      ],
    };
    // normalized = [(3-1)/2, -1] = [1, -1]; relu → [1, 0]; out = [1, 0, 0.5]
    expect(mlpAct(weights, [3, -1])).toEqual([1, 0, 0.5]);
  });

  it("takes the argmax logit's entry for a discrete policy", () => {
    const weights: PolicyWeights = {
      obsMean: [0],
      obsStd: [1],
      layers: [{ w: [[0], [1], [-1]], b: [0.1, 0, 0] }],
      actions: [
        [0, 0, 0],
        [1, 0, 1],
        [-1, 0, 1],
      ],
    };
    expect(mlpAct(weights, [2])).toEqual([1, 0, 1]);
    expect(mlpAct(weights, [-2])).toEqual([-1, 0, 1]);
    expect(mlpAct(weights, [0])).toEqual([0, 0, 0]);
  });
});
