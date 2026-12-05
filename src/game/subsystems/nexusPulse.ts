import { CORRUPTION, FLUX, NEXUS_PULSE } from "@/game/balance";
import { getUpgradeDef } from "@/game/data";
import { damageEnemy } from "@/game/enemyUtils";
import { computeDerived } from "@/game/selectors";
import { openUpgradeCostList } from "@/game/subsystems/trade";
import type { Enemy, GameState } from "@/game/types";
import { appendLog, canAffordUpgrade, nextUpgradeCost } from "@/game/utils";

/** Share of its full health the pulse takes off each enemy at an upgrade level. */
export function pulseDamageShareAtLevel(level: number): number {
  return (
    NEXUS_PULSE.damageShare + (Math.min(level, NEXUS_PULSE.maxLevel) - 1) * NEXUS_PULSE.damageSharePerLevel
  );
}

/** Corruption the pulse knocks off each node at an upgrade level. */
export function pulseCorruptionAtLevel(level: number): number {
  return (
    NEXUS_PULSE.corruptionBase + (Math.min(level, NEXUS_PULSE.maxLevel) - 1) * NEXUS_PULSE.corruptionPerLevel
  );
}

/** Enemies the pulse hits: the live combat ones. Corruptors are the scouts' job. */
function pulseTargets(state: GameState): Enemy[] {
  return state.enemies.filter((e) => e.role === "combat" && e.hp > 0 && e.dyingTicks === 0);
}

/** Something for the pulse to hit: a combat enemy or a node with corruption on it. */
export function pulseHasTarget(state: GameState): boolean {
  return pulseTargets(state).length > 0 || state.nodes.some((node) => node.corruption > 0);
}

export function pulseReady(state: GameState): boolean {
  return (
    state.upgrades.nexusPulse > 0 &&
    state.pulseCooldown <= 0 &&
    canAffordUpgrade(state.resources, NEXUS_PULSE.useCost)
  );
}

/**
 * Fires the pulse: the button and Auto both land here. False when it is not
 * built, still recharging, unaffordable, or there is nothing to hit.
 */
export function firePulse(state: GameState): boolean {
  if (!pulseReady(state)) return false;
  if (!pulseHasTarget(state)) return false;
  const targets = pulseTargets(state);
  const corrupted = state.nodes.filter((node) => node.corruption > 0);
  const level = state.upgrades.nexusPulse;
  const share = pulseDamageShareAtLevel(level);
  for (const enemy of targets) damageEnemy(enemy, Math.ceil(enemy.maxHp * share));
  const knock = pulseCorruptionAtLevel(level);
  for (const node of corrupted) {
    node.corruption = Math.max(0, node.corruption - knock);
    // Same release rule as the slow purge in stepCorruption.
    if (node.corruption <= CORRUPTION.purgeThreshold) {
      node.corrupted = false;
      node.corruptedBy = null;
    }
  }
  state.resources.cores -= NEXUS_PULSE.useCost.cores;
  state.resources.flux -= NEXUS_PULSE.useCost.flux;
  state.pulseCooldown = NEXUS_PULSE.cooldownTicks;
  state.pulseRingTicks = NEXUS_PULSE.ringTicks;
  state.stats.pulseUses += 1;
  return true;
}

/** The button: a pulse the player asked for is worth a log line. */
export function firePulseByHand(state: GameState): boolean {
  if (!firePulse(state)) return false;
  appendLog(state, "Nexus Pulse released.", "system");
  return true;
}

/**
 * What Auto keeps back. While the pulse has levels left, its own next level:
 * Auto saves up for a stronger pulse before it spends on more of them, or the
 * bank would never get there. Once maxed, per resource the cheapest next level
 * among the open upgrades that cost it, i.e. the very next thing the player
 * could buy. (The sum of all of them runs past the flux cap, so Auto would
 * never fire.) Flux is held to the soft cap less one use: a Pack Shield level
 * can cost more flux than the bank can ever hold, and a full bank earns
 * nothing, so it is spare.
 */
export function pulseReserve(state: GameState, tier: number): { cores: number; flux: number } {
  const reserve = { cores: 0, flux: 0 };
  const level = state.upgrades.nexusPulse;
  const own =
    level > 0 && level < NEXUS_PULSE.maxLevel ? nextUpgradeCost(getUpgradeDef("nexusPulse"), level) : null;
  for (const key of ["cores", "flux"] as const) {
    if (own) {
      reserve[key] = own[key] ?? 0;
      continue;
    }
    const costs = openUpgradeCostList(state, tier)
      .map((cost) => cost[key] ?? 0)
      .filter((value) => value > 0);
    reserve[key] = costs.length ? Math.min(...costs) : 0;
  }
  reserve.flux = Math.min(reserve.flux, FLUX.softCap - NEXUS_PULSE.useCost.flux);
  return reserve;
}

/**
 * Auto's test: enough enemies on the field, and after paying the bank still
 * covers the next cores and flux cost of the upgrade the player could buy next.
 */
function autoWants(state: GameState): boolean {
  if (pulseTargets(state).length < NEXUS_PULSE.autoMinEnemies) return false;
  const reserve = pulseReserve(state, computeDerived(state).progression.tier);
  return (
    state.resources.cores - NEXUS_PULSE.useCost.cores >= reserve.cores &&
    state.resources.flux - NEXUS_PULSE.useCost.flux >= reserve.flux
  );
}

/** Runs the cooldown and the ring, and with Auto on fires the moment it is ready and wanted. Once per tick. */
export function stepNexusPulse(state: GameState) {
  if (state.pulseRingTicks > 0) state.pulseRingTicks -= 1;
  if (state.upgrades.nexusPulse <= 0) return;
  if (state.pulseCooldown > 0) {
    state.pulseCooldown -= 1;
    return;
  }
  // Cheap checks first: the reserve reads the whole upgrade list and the derived state.
  if (state.pulseAuto && pulseReady(state) && autoWants(state)) firePulse(state);
}
