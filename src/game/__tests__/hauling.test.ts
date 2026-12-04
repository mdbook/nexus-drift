import { describe, expect, it } from "vitest";
import { chooseWorkerTarget, haulNeed } from "@/game/ai/workerTargeting";
import { ECONOMY, HAULING, WORKER_REGIONS } from "@/game/balance";
import { cloneGameState, createInitialGameState, migrateGameState } from "@/game/factories";
import { MINING_TICK, TICK_MS } from "@/game/constants";
import { computeDerived, hauledTargetRates } from "@/game/selectors";
import { killWorker } from "@/game/subsystems/combat";
import { stepMining } from "@/game/subsystems/mining";
import { stepWorkers } from "@/game/subsystems/movement";
import type { GameState } from "@/game/types";

/** A quiet field with the first miner standing on the first node. */
function minerOnNode() {
  const state = createInitialGameState(12345);
  state.enemies = [];
  const miner = state.agents.find((agent) => agent.kind === "miner" && agent.active)!;
  const node = state.nodes[0];
  miner.x = node.x;
  miner.y = node.y;
  miner.target = node.id;
  // Nobody else is in contact, so the miner is the only loader.
  for (const other of state.agents) if (other !== miner) other.active = false;
  return { state, miner, node };
}

function banked(state: GameState) {
  return state.resources.gold + state.resources.ore + state.resources.gems + state.resources.energy;
}

describe("hauling", () => {
  it("mining loads the worker's pack instead of paying the bank", () => {
    const { state, miner, node } = minerOnNode();
    const before = banked(state);
    const hpBefore = node.hp;

    stepMining(state);

    expect(node.hp).toBeLessThan(hpBefore);
    expect(banked(state)).toBe(before);
    expect(miner.cargo[node.kind]).toBeGreaterThan(0);
    expect(miner.cargoLoad).toBe(1);
  });

  it("a mining tick loads a slice of the income rate, so drill damage does not inflate packs", () => {
    const { state, miner, node } = minerOnNode();
    const tickLoad = () => {
      miner.cargo[node.kind] = 0;
      node.hp = node.maxHp;
      stepMining(state);
      return miner.cargo[node.kind];
    };
    const expected = () =>
      (hauledTargetRates(computeDerived(state).rates)[node.kind] * MINING_TICK * TICK_MS) /
      1000 /
      HAULING.loadShare[node.kind];

    // One active worker, clean node, no foundry: exactly the hauled rate over its share of crew time.
    node.corruption = 0;
    expect(tickLoad()).toBeCloseTo(expected(), 6);

    // More drill: the node breaks faster and the rate goes up, and the load follows the rate only.
    state.upgrades.drill += 10;
    expect(tickLoad()).toBeCloseTo(expected(), 6);

    // Foundry still adds 5% per level on top.
    const before = tickLoad();
    state.upgrades.foundry = 2;
    expect(tickLoad()).toBeCloseTo(before * 1.1, 6);
  });

  it("a full worker stops mining and walks home", () => {
    const { state, miner, node } = minerOnNode();
    miner.cargoLoad = HAULING.capacity.miner;
    miner.cargo.ore = 40;
    const hpBefore = node.hp;

    stepMining(state);
    expect(node.hp).toBe(hpBefore);

    const startDistance = Math.hypot(miner.homeX - miner.x, miner.homeY - miner.y);
    stepWorkers(state);
    expect(miner.task).toBe("Hauling");
    expect(Math.hypot(miner.homeX - miner.x, miner.homeY - miner.y)).toBeLessThan(startDistance);
    expect(miner.cargo.ore).toBe(40);
  });

  it("reaching the home pad banks the cargo and feeds the hauled-income readout", () => {
    const { state, miner } = minerOnNode();
    miner.x = miner.homeX;
    miner.y = miner.homeY;
    miner.cargoLoad = HAULING.capacity.miner;
    miner.cargo.gold = 30;
    miner.cargo.ore = 12;
    const gold = state.resources.gold;
    const ore = state.resources.ore;

    stepWorkers(state);

    expect(state.resources.gold).toBeCloseTo(gold + 30, 6);
    expect(state.resources.ore).toBeCloseTo(ore + 12, 6);
    expect(miner.cargo).toEqual({ gold: 0, ore: 0, gems: 0, energy: 0 });
    expect(miner.cargoLoad).toBe(0);
    expect(state.haulRate.gold).toBeCloseTo(30 / HAULING.rateWindowSeconds, 6);
    expect(computeDerived(state).haulRates.ore).toBeCloseTo(12 / HAULING.rateWindowSeconds, 6);
  });

  it("a Send-home order banks a half-full pack on arrival", () => {
    const { state, miner } = minerOnNode();
    miner.x = miner.homeX;
    miner.y = miner.homeY;
    miner.cargoLoad = 3;
    miner.cargo.gems = 5;
    miner.suggestedTarget = { kind: "home", createdAt: state.timers.tick };
    const gems = state.resources.gems;

    stepWorkers(state);

    expect(state.resources.gems).toBeCloseTo(gems + 5, 6);
    expect(miner.cargoLoad).toBe(0);
  });

  it("a worker that goes down loses its cargo", () => {
    const { state, miner } = minerOnNode();
    miner.cargoLoad = 10;
    miner.cargo.gold = 25;
    const before = banked(state);

    killWorker(state, miner);

    expect(miner.cargo.gold).toBe(0);
    expect(miner.cargoLoad).toBe(0);
    expect(banked(state)).toBe(before);
    expect(state.log.some((entry) => entry.message.includes("went down with its cargo"))).toBe(true);
  });

  it("only the passive share of the nominal rate arrives on its own", () => {
    const state = createInitialGameState(1);
    state.enemies = [];
    const derived = computeDerived(state);
    expect(derived.rates.gold).toBeCloseTo(ECONOMY.rates.goldBase * ECONOMY.passiveShare, 6);
    // Score and city growth keep reading the full rate.
    expect(derived.totalIncome).toBeGreaterThan(derived.rates.gold + derived.rates.ore * 2);
  });

  it("a clone gets its own cargo, and a pre-hauling save loads with empty packs", () => {
    const { state, miner } = minerOnNode();
    miner.cargo.gold = 7;
    const clone = cloneGameState(state);
    clone.agents.find((agent) => agent.id === miner.id)!.cargo.gold = 99;
    expect(miner.cargo.gold).toBe(7);

    const raw = JSON.parse(JSON.stringify(state));
    delete raw.haulRate;
    for (const agent of raw.agents) {
      delete agent.cargo;
      delete agent.cargoLoad;
    }
    const loaded = migrateGameState(raw);
    expect(loaded.agents[0].cargo).toEqual({ gold: 0, ore: 0, gems: 0, energy: 0 });
    expect(loaded.agents[0].cargoLoad).toBe(0);
    expect(loaded.haulRate).toEqual({ gold: 0, ore: 0, gems: 0, energy: 0 });
  });

  it("workers lean toward the resource hauling is behind on", () => {
    const { state, miner } = minerOnNode();
    // The miner stands in the middle of its region with a gold node and an ore node the same distance away.
    const region = WORKER_REGIONS.miner;
    miner.x = region.cx;
    miner.y = region.cy;
    miner.target = null;
    const [gold, ore] = state.nodes.slice(0, 2);
    Object.assign(gold, { kind: "gold", x: region.cx - 150, y: region.cy, hp: gold.maxHp, corruption: 0 });
    Object.assign(ore, { kind: "ore", x: region.cx + 150, y: region.cy, hp: ore.maxHp, corruption: 0 });
    state.nodes = [gold, ore];
    const rates = computeDerived(state).rates;

    // Nothing hauled yet: everything is behind, so the miner keeps its usual taste for gold.
    expect(haulNeed(state).gold).toBe(1);
    expect(chooseWorkerTarget(state, miner)).toBe(gold.id);

    // Gold far ahead of its share (some of it still in the pack), ore untouched: the miner takes the ore.
    state.haulRate.gold = rates.gold * 2;
    miner.cargo.gold = rates.gold * HAULING.rateWindowSeconds;
    expect(haulNeed(state)).toMatchObject({ gold: -1, ore: 1 });
    expect(chooseWorkerTarget(state, miner)).toBe(ore.id);
  });
});
