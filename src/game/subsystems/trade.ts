import { PRESTIGE, TRADE } from "@/game/balance";
import { upgradeDefs } from "@/game/data";
import { computeDerived } from "@/game/selectors";
import type { GameState, ResourceKey } from "@/game/types";
import { appendLog, fmt, nextUpgradeCost } from "@/game/utils";

export const TRADE_KEYS = ["ore", "gems", "energy"] as const;
export type TradeKey = (typeof TRADE_KEYS)[number];

export type TradeOffer = {
  /** Units of each resource the next shipment would carry. */
  sold: Record<TradeKey, number>;
  /** Gold it would bring in. */
  gold: number;
};

/** Price multiplier at an upgrade level: level 1 pays the base price. */
export function tradePriceAtLevel(level: number): number {
  return 1 + Math.max(0, Math.min(level, TRADE.maxLevel) - 1) * TRADE.priceBonusPerLevel;
}

/**
 * What the colony keeps back: the next level of every open upgrade, plus the
 * gems a prestige needs. `tier` is the capped threat tier that gates upgrades.
 */
export function tradeReserve(state: GameState, tier: number): Record<TradeKey, number> {
  const open = openUpgradeCosts(state, tier);
  return { ore: open.ore, gems: PRESTIGE.gemsGate + open.gems, energy: open.energy };
}

/** The next level of every open upgrade (not maxed, tier gate passed). */
export function openUpgradeCostList(state: GameState, tier: number): Partial<Record<ResourceKey, number>>[] {
  const costs: Partial<Record<ResourceKey, number>>[] = [];
  for (const def of upgradeDefs) {
    const level = state.upgrades[def.key];
    if (def.maxLevel !== undefined && level >= def.maxLevel) continue;
    if (level === 0 && (def.minTier ?? 0) > tier) continue;
    costs.push(nextUpgradeCost(def, level));
  }
  return costs;
}

/** The costs above summed per resource. */
export function openUpgradeCosts(state: GameState, tier: number): Record<ResourceKey, number> {
  const total: Record<ResourceKey, number> = { gold: 0, ore: 0, gems: 0, energy: 0, cores: 0, flux: 0 };
  for (const cost of openUpgradeCostList(state, tier)) {
    for (const key of Object.keys(total) as ResourceKey[]) total[key] += cost[key] ?? 0;
  }
  return total;
}

/** The shipment the post would send right now, whether or not it is ready. */
export function tradeOffer(state: GameState, tier: number): TradeOffer {
  const sold: Record<TradeKey, number> = { ore: 0, gems: 0, energy: 0 };
  const level = state.upgrades.trade;
  if (level <= 0) return { sold, gold: 0 };
  const reserve = tradeReserve(state, tier);
  let gold = 0;
  for (const key of TRADE_KEYS) {
    sold[key] = Math.max(0, state.resources[key] - reserve[key]) * TRADE.share;
    gold += sold[key] * TRADE.prices[key];
  }
  return { sold, gold: gold * tradePriceAtLevel(level) };
}

/**
 * Sends one shipment: the button and Auto both land here. False when the post
 * is not built, still recharging, or the surplus is too thin to be worth a trip.
 */
export function sellSurplus(
  state: GameState,
  tier: number = computeDerived(state).progression.tier
): boolean {
  if (state.upgrades.trade <= 0 || state.tradeCooldown > 0) return false;
  const offer = tradeOffer(state, tier);
  if (offer.gold < TRADE.minGold) return false;
  for (const key of TRADE_KEYS) state.resources[key] -= offer.sold[key];
  state.resources.gold += offer.gold;
  state.stats.tradeGold += offer.gold;
  state.tradeLastGold = offer.gold;
  state.tradeCooldown = TRADE.cooldownTicks;
  return true;
}

/** The button: a shipment the player asked for is worth a log line. */
export function sellSurplusByHand(state: GameState): boolean {
  if (!sellSurplus(state)) return false;
  appendLog(state, `Trade shipment sold for ${fmt(state.tradeLastGold)} gold.`, "system");
  return true;
}

/** Runs the cooldown and, with Auto on, sends the shipment the moment it is ready. Once per tick. */
export function stepTrade(state: GameState) {
  if (state.upgrades.trade <= 0) return;
  if (state.tradeCooldown > 0) {
    state.tradeCooldown -= 1;
    return;
  }
  // A thin surplus is retried on the autobuy beat, not every tick: the check reads the whole upgrade list.
  if (state.tradeAuto && state.timers.auto === 0) sellSurplus(state);
}
