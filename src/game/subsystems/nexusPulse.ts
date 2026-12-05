import { CORRUPTION, NEXUS_PULSE } from "@/game/balance";
import { damageEnemy } from "@/game/enemyUtils";
import { computeDerived } from "@/game/selectors";
import { openUpgradeCosts } from "@/game/subsystems/trade";
import type { Enemy, GameState } from "@/game/types";
import { appendLog, canAffordUpgrade } from "@/game/utils";

/** Damage the pulse deals to each enemy at an upgrade level. */
export function pulseDamageAtLevel(level: number): number {
  return NEXUS_PULSE.damageBase + (Math.min(level, NEXUS_PULSE.maxLevel) - 1) * NEXUS_PULSE.damagePerLevel;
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
  for (const enemy of targets) damageEnemy(enemy, pulseDamageAtLevel(level));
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
 * Auto's test: enough enemies on the field, and after paying the bank still
 * covers the next cores and flux cost of every upgrade the player could buy.
 */
function autoWants(state: GameState): boolean {
  if (pulseTargets(state).length < NEXUS_PULSE.autoMinEnemies) return false;
  const reserve = openUpgradeCosts(state, computeDerived(state).progression.tier);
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
