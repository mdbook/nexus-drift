import { getUpgradeDef, upgradeDefs } from "@/game/data";
import { computeDerived } from "@/game/selectors";
import type { DerivedState, GameState, ResourceKey, ResourceMap, UpgradeKey } from "@/game/types";
import {
  appendLog,
  canAffordUpgrade,
  deductUpgradeCost,
  getUpgradeCostTotal,
  nextUpgradeCost,
} from "@/game/utils";

/**
 * Why a purchase was refused. `undefined` on success.
 * - `"locked"` — the upgrade's `minTier` gate is above the current tier.
 * - `"maxed"` — the upgrade is at its hard cap (Sentinel: deployed slots; others: `UpgradeDef.maxLevel`).
 * - `"insufficient"` — the player cannot afford the next level.
 */
export type PurchaseFailReason = "locked" | "maxed" | "insufficient";

export type PurchaseResult = { ok: boolean; reason?: PurchaseFailReason };

export type PurchaseOptions = {
  /**
   * Precomputed derived state, to avoid a redundant `computeDerived` call.
   * Only consulted when gates are enforced.
   */
  derived?: DerivedState;
  /**
   * When true (default), enforce the tier and max-level gates before buying.
   * The autobuy paths pass `false` because they apply their own candidate
   * gating upstream — and deliberately fast-track some emergency picks below
   * their `minTier` — so re-gating here would alter existing autobuy behavior.
   * Affordability is always checked regardless of this flag.
   */
  enforceGates?: boolean;
  /**
   * Custom activity-log message builder, given the upgrade label and its new
   * level. Defaults to the standard `Purchased <label> v<level>` line that the
   * autobuy ranking path has always emitted.
   */
  log?: (label: string, level: number) => string;
};

/**
 * The reason (if any) `purchaseUpgrade` would refuse this buy right now, without
 * mutating anything. `undefined` means the buy would succeed. Shared by the UI
 * (to disable an unpurchasable tile and show the tone/tooltip reason) and by
 * `purchaseUpgrade` itself, so the manual button and the actual buy agree on the
 * gate/affordability check exactly. Gate order matches `purchaseUpgrade`:
 * `locked` → `maxed` → `insufficient`.
 */
export function purchaseFailReason(
  state: GameState,
  key: UpgradeKey,
  opts: Pick<PurchaseOptions, "derived" | "enforceGates"> = {}
): PurchaseFailReason | undefined {
  const { enforceGates = true } = opts;
  const def = getUpgradeDef(key);

  if (enforceGates) {
    const derived = opts.derived ?? computeDerived(state);
    if (def.minTier !== undefined && derived.progression.tier < def.minTier) {
      return "locked";
    }
    // Sentinel caps at one level per deployed slot; other caps come from `maxLevel`.
    if (key === "sentinel" && state.upgrades.sentinel >= state.sentinels.length) {
      return "maxed";
    }
    if (def.maxLevel !== undefined && state.upgrades[key] >= def.maxLevel) {
      return "maxed";
    }
  }

  if (!canAffordUpgrade(state.resources, nextUpgradeCost(def, state.upgrades[key]))) {
    return "insufficient";
  }

  return undefined;
}

/**
 * Seconds until `cost` is affordable from passive income alone. `0` when it is
 * already affordable, `Infinity` when a missing resource has no income.
 */
export function secondsUntilAffordable(
  cost: Partial<Record<ResourceKey, number>>,
  resources: ResourceMap,
  rates: ResourceMap
): number {
  let wait = 0;
  for (const [key, price] of Object.entries(cost) as Array<[ResourceKey, number | undefined]>) {
    const missing = (price ?? 0) - resources[key];
    if (missing <= 0) continue;
    wait = Math.max(wait, rates[key] > 0 ? missing / rates[key] : Infinity);
  }
  return wait;
}

/**
 * How much of the slowest-to-arrive part of a price is already saved, 0 to 1. This is the resource
 * that sets the wait, so the bar fills at the same pace as the countdown. 0 when nothing arrives.
 */
export function savedShare(
  cost: Partial<Record<ResourceKey, number>>,
  resources: ResourceMap,
  rates: ResourceMap
): number {
  let wait = 0;
  let share = 1;
  for (const [key, price] of Object.entries(cost) as Array<[ResourceKey, number | undefined]>) {
    const missing = (price ?? 0) - resources[key];
    if (missing <= 0) continue;
    const need = rates[key] > 0 ? missing / rates[key] : Infinity;
    if (need >= wait) {
      wait = need;
      share = resources[key] / (price ?? 1);
    }
  }
  return Math.min(1, Math.max(0, share));
}

/** Short wait label for a buy button: "45 sec", "3 min", "2 hr" (the button uppercases it, so a bare "m" would read as millions). Empty when there is no finite wait. */
export function formatWait(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "";
  if (seconds < 60) return `${Math.ceil(seconds)} sec`;
  if (seconds < 3600) return `${Math.ceil(seconds / 60)} min`;
  return `${Math.ceil(seconds / 3600)} hr`;
}

/**
 * Single shared purchase path for BOTH manual (UI) and automatic (`stepAutobuy`)
 * upgrade buys. Performs the cost-check, `deductUpgradeCost`, level increment,
 * `stats.spent` accounting, and activity-log append — in one place so manual and
 * auto stay in lockstep.
 */
export function purchaseUpgrade(
  state: GameState,
  key: UpgradeKey,
  opts: PurchaseOptions = {}
): PurchaseResult {
  const reason = purchaseFailReason(state, key, opts);
  if (reason) return { ok: false, reason };

  const def = getUpgradeDef(key);
  const cost = nextUpgradeCost(def, state.upgrades[key]);
  deductUpgradeCost(state.resources, cost);
  state.upgrades[key] += 1;
  state.stats.spent += getUpgradeCostTotal(cost);
  appendLog(
    state,
    opts.log ? opts.log(def.label, state.upgrades[key]) : `Purchased ${def.label} v${state.upgrades[key]}`,
    "upgrade"
  );

  return { ok: true };
}

/**
 * Set a single upgrade's autobuy opt-in flag. Only consulted when
 * `upgradeAutoMaster` is `"custom"`, but the per-tile chip is always settable
 * (4.0 plan §2.1). The manual-purchase UI wires its Auto chips through here.
 */
export function setUpgradeAutoFlag(state: GameState, key: UpgradeKey, enabled: boolean): void {
  state.upgradeAutoFlags[key] = enabled;
}

/** Set the master autobuy switch (All / None / Custom). */
export function setUpgradeAutoMaster(state: GameState, master: GameState["upgradeAutoMaster"]): void {
  state.upgradeAutoMaster = master;
}

/** The upgrades the player can see right now: tier-gated ones stay hidden until earned or already owned. */
export function visibleUpgradeDefs(game: GameState, derived: DerivedState) {
  return upgradeDefs.filter((def) => {
    // Always show upgrades the player has already invested in, even if their
    // tier later drops below the gate (or an admin preset jumped them past it).
    const alreadyPurchased = (game.upgrades[def.key] ?? 0) > 0;
    if (!alreadyPurchased && def.minTier !== undefined && derived.progression.tier < def.minTier)
      return false;
    if (def.key === "sentinel" && !alreadyPurchased && game.stats.brutesKilled === 0) return false;
    return true;
  });
}
