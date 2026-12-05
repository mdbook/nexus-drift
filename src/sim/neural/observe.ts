import { HAULING, WORKER_ABILITIES } from "@/game/balance";
import { WORLD_H, WORLD_W } from "@/game/constants";
import type {
  Agent,
  Enemy,
  EnemyKind,
  GameState,
  ResourceNode,
  VisibleResourceKey,
  WorkerKind,
} from "@/game/types";

/**
 * Egocentric observation for one worker: its own status, then the K nearest live
 * enemies and K nearest nodes, each as positions relative to the worker. Every
 * value is roughly in [-1, 1] so the net needs no input scaling beyond what the
 * trainer's running normalizer adds. Pure arithmetic, no rng: safe to call on
 * the sim path without changing a run.
 */

export const OBS_ENEMIES = 8;
export const OBS_NODES = 6;
/** Relative positions are divided by this and clipped, so far things saturate at ±1. */
export const OBS_RANGE = 400;

const WORKER_KINDS: WorkerKind[] = ["miner", "runner", "drone"];
const NODE_KINDS: VisibleResourceKey[] = ["gold", "ore", "gems", "energy"];
/** Enemy kinds grouped by how a worker should treat them. Unlisted kinds fall in "other". */
const ENEMY_GROUPS: EnemyKind[][] = [
  ["mite", "rusher", "phantom"], // fast chasers
  ["raider", "brute", "sapper", "blight", "leech"], // heavy hitters
  ["wisp", "zapper"], // ranged / disablers
  ["corruptor", "warden"], // corruptors
];

export const SELF_FEATURES = 17;
export const ENEMY_FEATURES = 9 + ENEMY_GROUPS.length;
export const NODE_FEATURES = 7 + NODE_KINDS.length;
export const OBS_DIM = SELF_FEATURES + OBS_ENEMIES * ENEMY_FEATURES + OBS_NODES * NODE_FEATURES;

/** Last-seen enemy positions, so the observation can carry a velocity. Owned by the caller. */
export type EnemyMemory = Map<number, { x: number; y: number }>;

const rel = (v: number) => Math.max(-1, Math.min(1, v / OBS_RANGE));

export function observeWorker(state: GameState, agent: Agent, memory: EnemyMemory): number[] {
  const obs: number[] = [];
  const capacity = HAULING.capacity[agent.kind];

  // Self (SELF_FEATURES)
  obs.push(
    agent.hp / agent.maxHp,
    agent.cargoLoad / capacity,
    rel(agent.homeX - agent.x),
    rel(agent.homeY - agent.y),
    (agent.x / WORLD_W) * 2 - 1,
    (agent.y / WORLD_H) * 2 - 1,
    agent.panic / 100,
    agent.dodgeTicks > 0 ? 1 : 0,
    agent.dodgeCooldown > 0 ? 1 : 0,
    Math.min(1, agent.shieldCharges / 4),
    agent.overclockTicks / WORKER_ABILITIES.overclockThresholdTicks,
    agent.rebootTicks > 0 ? 1 : 0,
    agent.damageTicks > 0 ? 1 : 0,
    Math.min(1, agent.threatMemory),
    ...WORKER_KINDS.map((kind) => (agent.kind === kind ? 1 : 0))
  );

  // Enemies (OBS_ENEMIES × ENEMY_FEATURES)
  const live = state.enemies.filter((enemy) => enemy.hp > 0 && enemy.dyingTicks <= 0);
  const enemies = nearest(live, agent, OBS_ENEMIES);
  for (let i = 0; i < OBS_ENEMIES; i++) {
    const enemy = enemies[i];
    if (!enemy) {
      for (let k = 0; k < ENEMY_FEATURES; k++) obs.push(0);
      continue;
    }
    const prev = memory.get(enemy.id);
    const dx = enemy.x - agent.x;
    const dy = enemy.y - agent.y;
    obs.push(
      1,
      rel(dx),
      rel(dy),
      Math.min(1, Math.hypot(dx, dy) / OBS_RANGE),
      prev ? Math.max(-1, Math.min(1, (enemy.x - prev.x) / 4)) : 0,
      prev ? Math.max(-1, Math.min(1, (enemy.y - prev.y) / 4)) : 0,
      enemy.hp / enemy.maxHp,
      enemy.targetKind === "agent" && enemy.targetId === agent.id ? 1 : 0,
      enemy.cloakTicks && enemy.cloakTicks > 0 ? 1 : 0,
      ...ENEMY_GROUPS.map((group) => (group.includes(enemy.kind) ? 1 : 0))
    );
  }
  memory.clear();
  for (const enemy of live) memory.set(enemy.id, { x: enemy.x, y: enemy.y });

  // Nodes (OBS_NODES × NODE_FEATURES)
  const nodes = nearest(state.nodes, agent, OBS_NODES);
  for (let i = 0; i < OBS_NODES; i++) {
    const node = nodes[i];
    if (!node) {
      for (let k = 0; k < NODE_FEATURES; k++) obs.push(0);
      continue;
    }
    const dx = node.x - agent.x;
    const dy = node.y - agent.y;
    obs.push(
      1,
      rel(dx),
      rel(dy),
      Math.min(1, Math.hypot(dx, dy) / OBS_RANGE),
      node.hp / node.maxHp,
      Math.min(1, node.corruption / 100),
      Math.min(1, crewOn(state, node, agent) / 3),
      ...NODE_KINDS.map((kind) => (node.kind === kind ? 1 : 0))
    );
  }

  return obs;
}

function nearest<T extends Enemy | ResourceNode>(items: T[], agent: Agent, k: number): T[] {
  return items
    .map((item) => ({ item, d: (item.x - agent.x) ** 2 + (item.y - agent.y) ** 2 }))
    .sort((a, b) => a.d - b.d || a.item.id - b.item.id)
    .slice(0, k)
    .map((entry) => entry.item);
}

/** Other active workers targeting this node. */
function crewOn(state: GameState, node: ResourceNode, self: Agent): number {
  let n = 0;
  for (const agent of state.agents) if (agent.active && agent !== self && agent.target === node.id) n++;
  return n;
}
