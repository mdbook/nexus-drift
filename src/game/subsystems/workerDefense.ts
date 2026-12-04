import { HAULING, WORKER_DEFENSE } from "@/game/balance";
import type { Agent, GameState } from "@/game/types";

const TAR = WORKER_DEFENSE.tar;
const DODGE = WORKER_DEFENSE.dodge;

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
