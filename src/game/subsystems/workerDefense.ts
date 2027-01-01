import { COMBAT, HAULING, WORKER_DEFENSE } from "@/game/balance";
import { damageEnemy, isCloaked } from "@/game/enemyUtils";
import type { Agent, Enemy, GameState } from "@/game/types";
import { elapsedTicks } from "@/game/utils";

const TAR = WORKER_DEFENSE.tar;
const DODGE = WORKER_DEFENSE.dodge;
const PACK_SHIELD = WORKER_DEFENSE.packShield;
const SMOKE = WORKER_DEFENSE.smoke;
const SHOCK = WORKER_DEFENSE.shock;

/** Enemy speed multiplier inside a patch dropped at this Tar Sprayer level. */
export function tarSlowAtLevel(level: number): number {
  return TAR.slowBase - (Math.min(level, TAR.maxLevel) - 1) * TAR.slowPerLevel;
}

/** Ticks a worker waits between drops at this Tar Sprayer level. */
export function tarCooldownAtLevel(level: number): number {
  return TAR.cooldownBase - (Math.min(level, TAR.maxLevel) - 1) * TAR.cooldownPerLevel;
}

/** Called while a worker is running from a threat: drops a patch if the upgrade is owned and off cooldown. */
export function tryDropTar(state: GameState, agent: Agent): boolean {
  const level = state.upgrades.tar;
  if (level <= 0 || agent.tarCooldown > 0) return false;
  state.tarPatches.push({
    // One drop per worker per tick, so tick + worker id is unique.
    id: state.timers.tick * 100 + agent.id,
    x: agent.x,
    y: agent.y,
    ticks: TAR.durationTicks,
    slow: tarSlowAtLevel(level),
  });
  agent.tarCooldown = tarCooldownAtLevel(level);
  return true;
}

/** Speed multiplier for an enemy at (x, y): the stickiest patch it stands in, or 1. */
export function tarSpeedFactor(state: GameState, x: number, y: number): number {
  let factor = 1;
  for (const patch of state.tarPatches) {
    if (patch.slow < factor && Math.hypot(patch.x - x, patch.y - y) <= TAR.radius) factor = patch.slow;
  }
  return factor;
}

/** Dries patches up. Runs once per tick. */
export function stepTarPatches(state: GameState) {
  if (state.tarPatches.length === 0) return;
  for (const patch of state.tarPatches) patch.ticks -= 1;
  state.tarPatches = state.tarPatches.filter((patch) => patch.ticks > 0);
}

/** Ticks of no damage one dodge buys at this Dodge Jets level. */
export function dodgeWindowAtLevel(level: number): number {
  return DODGE.windowBase + (Math.min(level, DODGE.maxLevel) - 1) * DODGE.windowPerLevel;
}

/** Ticks between dodges at this Dodge Jets level, for a worker with a light pack. */
export function dodgeCooldownAtLevel(level: number): number {
  return DODGE.cooldownBase - (Math.min(level, DODGE.maxLevel) - 1) * DODGE.cooldownPerLevel;
}

/**
 * Called when a worker is about to take damage. True means the hit misses:
 * the worker is already mid-dodge, or its dodge was ready and starts now.
 */
export function tryDodge(state: GameState, agent: Agent): boolean {
  if (agent.dodgeTicks > 0) return true;
  const level = state.upgrades.dodge;
  if (level <= 0 || agent.dodgeCooldown > 0) return false;
  const loaded = agent.cargoLoad >= HAULING.capacity[agent.kind] * HAULING.fleeHomeFill;
  agent.dodgeTicks = dodgeWindowAtLevel(level);
  agent.dodgeCooldown = Math.round(dodgeCooldownAtLevel(level) * (loaded ? DODGE.loadedCooldownScale : 1));
  return true;
}

/** Hits the bubble soaks per trip at this Pack Shield level. */
export function shieldChargesAtLevel(level: number): number {
  return Math.max(0, Math.min(level, PACK_SHIELD.maxLevel)) * PACK_SHIELD.chargesPerLevel;
}

/** Refill the bubble: called when a worker unloads at its pad or redeploys. */
export function rechargeShield(state: GameState, agent: Agent) {
  agent.shieldCharges = shieldChargesAtLevel(state.upgrades.packShield);
}

/** Called when a hit is about to land (after the dodge check). True means the bubble soaked it and popped. */
export function trySoakHit(state: GameState, agent: Agent): boolean {
  if (agent.shieldCharges <= 0) return false;
  agent.shieldCharges -= 1;
  agent.shieldHitTicks = PACK_SHIELD.hitTicks;
  // The shove below can put the enemy outside the range that starts a flee; the worker runs anyway.
  agent.evadeTicks = Math.max(agent.evadeTicks, PACK_SHIELD.hitTicks);
  // The pop shoves everything that was in reach out to arm's length. Without the shove a touching
  // enemy keeps the worker slower than itself, so soaking the hit only delayed the next one.
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0 || enemy.role === "corruptor") continue;
    const dx = enemy.x - agent.x;
    const dy = enemy.y - agent.y;
    const d = Math.hypot(dx, dy);
    if (d >= COMBAT.detectionRadius) continue;
    const ux = d > 0.001 ? dx / d : 1;
    const uy = d > 0.001 ? dy / d : 0;
    enemy.x = agent.x + ux * PACK_SHIELD.knockback;
    enemy.y = agent.y + uy * PACK_SHIELD.knockback;
  }
  return true;
}

/** Ticks a cloud lasts at this Smoke Bomb level. */
export function smokeDurationAtLevel(level: number): number {
  return SMOKE.durationBase + (Math.min(level, SMOKE.maxLevel) - 1) * SMOKE.durationPerLevel;
}

/** Ticks between bombs at this Smoke Bomb level. */
export function smokeCooldownAtLevel(level: number): number {
  return SMOKE.cooldownBase - (Math.min(level, SMOKE.maxLevel) - 1) * SMOKE.cooldownPerLevel;
}

/** True when (x, y) is inside a live cloud. An enemy standing there cannot see workers. */
export function inSmoke(state: GameState, x: number, y: number): boolean {
  for (const cloud of state.smokeClouds) {
    if (Math.hypot(cloud.x - x, cloud.y - y) <= SMOKE.radius) return true;
  }
  return false;
}

/** The Smoke Bomb is owned and off cooldown. */
export function smokeReady(state: GameState): boolean {
  return state.upgrades.smoke > 0 && state.smokeCooldown <= 0;
}

function canBeHit(agent: Agent): boolean {
  return agent.active && agent.hp > 0 && !agent.corrupted && agent.rebootTicks <= 0;
}

/**
 * The worker the button drops the cloud on: the one with the most enemies that can still see it
 * within `dangerRadius`, the most hurt one on a tie. Null when no worker has an enemy that close.
 */
export function smokeTarget(state: GameState): Agent | null {
  const hunters = state.enemies.filter(
    (enemy) =>
      enemy.hp > 0 && enemy.role !== "corruptor" && !isCloaked(enemy) && !inSmoke(state, enemy.x, enemy.y)
  );
  let best: Agent | null = null;
  let bestCount = 0;
  for (const agent of state.agents) {
    if (!canBeHit(agent)) continue;
    let count = 0;
    for (const enemy of hunters) {
      if (Math.hypot(enemy.x - agent.x, enemy.y - agent.y) < SMOKE.dangerRadius) count += 1;
    }
    if (count === 0) continue;
    if (count > bestCount || (count === bestCount && best && agent.hp / agent.maxHp < best.hp / best.maxHp)) {
      best = agent;
      bestCount = count;
    }
  }
  return best;
}

/** Drops a cloud on this worker and starts the shared cooldown. False when the bomb is not ready. */
export function dropSmoke(state: GameState, agent: Agent): boolean {
  if (!smokeReady(state)) return false;
  const level = state.upgrades.smoke;
  state.smokeClouds.push({
    // The cooldown allows one bomb per tick at most, so the tick is unique.
    id: state.timers.tick,
    x: agent.x,
    y: agent.y,
    ticks: smokeDurationAtLevel(level),
  });
  state.smokeCooldown = smokeCooldownAtLevel(level);
  return true;
}

/** The button: a cloud on the worker in the most trouble. False when not ready or nobody is in danger. */
export function throwSmoke(state: GameState): boolean {
  if (!smokeReady(state)) return false;
  const agent = smokeTarget(state);
  return agent ? dropSmoke(state, agent) : false;
}

/** Auto: called when a hit is about to land on this worker. True means a cloud went down and the hit misses. */
export function tryAutoSmoke(state: GameState, agent: Agent): boolean {
  return state.smokeAuto && dropSmoke(state, agent);
}

/** Clears clouds and runs the cooldown. Once per tick. */
export function stepSmoke(state: GameState) {
  if (state.smokeCooldown > 0) state.smokeCooldown -= 1;
  if (state.smokeClouds.length === 0) return;
  for (const cloud of state.smokeClouds) cloud.ticks -= 1;
  state.smokeClouds = state.smokeClouds.filter((cloud) => cloud.ticks > 0);
}

/** Damage one jolt does to each touching enemy at this Shock Prod level. */
export function shockDamageAtLevel(level: number): number {
  return SHOCK.damageBase + (Math.min(level, SHOCK.maxLevel) - 1) * SHOCK.damagePerLevel;
}

/** True while turrets should favour this enemy: a Shock Prod jolted it a moment ago. */
export function isCalledOut(state: GameState, enemy: Enemy): boolean {
  return (
    enemy.calledOutAt !== undefined && elapsedTicks(state.timers.tick, enemy.calledOutAt) < SHOCK.callOutTicks
  );
}

/**
 * Called once per combat tick with the enemies in contact with this worker.
 * Each one takes a jolt and is called out to the turrets. A disabled worker
 * (zapper bolt) cannot fire its prod.
 */
export function shockAttackers(state: GameState, agent: Agent, attackers: Enemy[]): boolean {
  const level = state.upgrades.shock;
  if (level <= 0 || agent.disabledTicks > 0) return false;
  const damage = shockDamageAtLevel(level);
  for (const enemy of attackers) {
    damageEnemy(enemy, damage);
    enemy.calledOutAt = state.timers.tick;
  }
  return true;
}

/**
 * The one question the damage paths ask: does this hit miss the worker?
 * Dodge first (it costs nothing but its cooldown), then the bubble, then the
 * colony's one Smoke Bomb if Auto is on.
 */
export function avoidsHit(state: GameState, agent: Agent): boolean {
  return tryDodge(state, agent) || trySoakHit(state, agent) || tryAutoSmoke(state, agent);
}
