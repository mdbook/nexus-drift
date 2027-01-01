import { describe, expect, it } from "vitest";
import { advanceGame } from "@/game/advanceGame";
import { PRESTIGE, TRADE } from "@/game/balance";
import { getUpgradeDef } from "@/game/data";
import { cloneGameState, createInitialGameState, migrateGameState } from "@/game/factories";
import {
  sellSurplus,
  sellSurplusByHand,
  stepTrade,
  tradeOffer,
  tradePriceAtLevel,
  tradeReserve,
} from "@/game/subsystems/trade";
import type { GameState } from "@/game/types";
import { nextUpgradeCost } from "@/game/utils";

const TIER = 5;

/** A colony with a Trade Post and a big pile of everything it sells. */
function rich(level = 1): GameState {
  const state = createInitialGameState(1);
  state.upgrades.trade = level;
  state.resources.gold = 0;
  state.resources.ore = 200_000;
  state.resources.gems = 50_000;
  state.resources.energy = 80_000;
  return state;
}

describe("Trade Post", () => {
  it("sells nothing until the post is built", () => {
    const state = rich(0);
    expect(tradeOffer(state, TIER).gold).toBe(0);
    expect(sellSurplus(state, TIER)).toBe(false);
    expect(state.resources.gold).toBe(0);
  });

  it("keeps back the next level of every open upgrade and the prestige gems", () => {
    const state = rich();
    const reserve = tradeReserve(state, TIER);
    const drillOre = nextUpgradeCost(getUpgradeDef("drill"), state.upgrades.drill).ore ?? 0;
    expect(reserve.ore).toBeGreaterThanOrEqual(drillOre);
    expect(reserve.gems).toBeGreaterThanOrEqual(PRESTIGE.gemsGate);
    // An upgrade whose tier is still closed is not saved for; a maxed one is done.
    expect(tradeReserve(state, 0).ore).toBeLessThan(reserve.ore);
    state.upgrades.tar = getUpgradeDef("tar").maxLevel ?? 0;
    expect(tradeReserve(state, TIER).ore).toBeLessThan(reserve.ore);
  });

  it("a shipment sells a share of the surplus for gold and starts the cooldown", () => {
    const state = rich();
    const reserve = tradeReserve(state, TIER);
    const offer = tradeOffer(state, TIER);
    expect(offer.sold.ore).toBeCloseTo((200_000 - reserve.ore) * TRADE.share);
    expect(offer.gold).toBeCloseTo(
      offer.sold.ore * TRADE.prices.ore +
        offer.sold.gems * TRADE.prices.gems +
        offer.sold.energy * TRADE.prices.energy
    );
    expect(sellSurplus(state, TIER)).toBe(true);
    expect(state.resources.gold).toBeCloseTo(offer.gold);
    expect(state.resources.ore).toBeCloseTo(200_000 - offer.sold.ore);
    expect(state.stats.tradeGold).toBeCloseTo(offer.gold);
    expect(state.tradeLastGold).toBeCloseTo(offer.gold);
    expect(state.tradeCooldown).toBe(TRADE.cooldownTicks);
    // The button and Auto share the cooldown: nothing more leaves until it runs out.
    expect(sellSurplus(state, TIER)).toBe(false);
  });

  it("never sells into the reserve, and a thin surplus stays home without starting the cooldown", () => {
    const state = rich();
    const reserve = tradeReserve(state, TIER);
    state.resources.ore = reserve.ore - 1;
    state.resources.gems = reserve.gems;
    state.resources.energy = reserve.energy + 1;
    expect(tradeOffer(state, TIER).sold.ore).toBe(0);
    expect(sellSurplus(state, TIER)).toBe(false);
    expect(state.tradeCooldown).toBe(0);
    expect(state.resources.ore).toBe(reserve.ore - 1);
  });

  it("pays more per level, up to the cap", () => {
    expect(tradePriceAtLevel(1)).toBe(1);
    expect(tradePriceAtLevel(2)).toBeCloseTo(1 + TRADE.priceBonusPerLevel);
    expect(tradePriceAtLevel(TRADE.maxLevel + 5)).toBe(tradePriceAtLevel(TRADE.maxLevel));
    expect(tradeOffer(rich(4), TIER).gold).toBeGreaterThan(tradeOffer(rich(1), TIER).gold);
    expect(getUpgradeDef("trade").maxLevel).toBe(TRADE.maxLevel);
    expect(nextUpgradeCost(getUpgradeDef("trade"), 0).gold).toBeUndefined();
  });

  it("Auto sends the shipment on the autobuy beat, and Auto off leaves it to the button", () => {
    const auto = rich();
    auto.timers.auto = 0;
    stepTrade(auto);
    expect(auto.resources.gold).toBeGreaterThan(0);
    expect(auto.tradeCooldown).toBe(TRADE.cooldownTicks);
    stepTrade(auto);
    expect(auto.tradeCooldown).toBe(TRADE.cooldownTicks - 1);

    const manual = rich();
    manual.tradeAuto = false;
    manual.timers.auto = 0;
    stepTrade(manual);
    expect(manual.resources.gold).toBe(0);
    expect(sellSurplusByHand(manual)).toBe(true);
    expect(manual.resources.gold).toBeGreaterThan(0);
    expect(manual.log[0]?.message ?? "").toContain("Trade shipment");
  });

  it("runs inside the game loop", () => {
    let state = rich();
    for (let i = 0; i < 120; i++) state = advanceGame(state);
    expect(state.stats.tradeGold).toBeGreaterThan(0);
  });

  it("survives a clone and loads a save from before the post", () => {
    const state = rich();
    sellSurplus(state, TIER);
    const copy = cloneGameState(state);
    expect(copy.tradeCooldown).toBe(state.tradeCooldown);
    expect(copy.stats.tradeGold).toBe(state.stats.tradeGold);

    const old = JSON.parse(JSON.stringify(createInitialGameState(1)));
    delete old.tradeCooldown;
    delete old.tradeAuto;
    delete old.tradeLastGold;
    delete old.upgrades.trade;
    delete old.stats.tradeGold;
    const loaded = migrateGameState(old as never);
    expect(loaded.upgrades.trade).toBe(0);
    expect(loaded.tradeCooldown).toBe(0);
    expect(loaded.tradeAuto).toBe(true);
    expect(loaded.stats.tradeGold).toBe(0);
  });
});
