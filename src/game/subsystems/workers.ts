import { WORKER_SLOTS_BY_LEVEL, WORKER_SLOTS_BY_UPGRADE, WORKERS_AT_HOME } from "@/game/balance";
import type { GameState, UpgradeKey, WorkerKind } from "@/game/types";

export const WORKER_KINDS = ["miner", "runner", "drone"] as const;

/** The upgrade track that pays for each worker kind's extra slots. */
export const WORKER_SLOT_UPGRADE: Record<WorkerKind, UpgradeKey> = {
  miner: "miner",
  runner: "bot",
  drone: "drill",
};

export function stepWorkerSlots(state: GameState) {
  for (const kind of WORKER_KINDS) {
    const upgradeLevel = state.upgrades[WORKER_SLOT_UPGRADE[kind]];
    const slots = WORKER_SLOTS_BY_UPGRADE[kind];
    const upgradeActiveCount = slots[Math.min(upgradeLevel, slots.length - 1)];
    const levelActiveCount = WORKER_SLOTS_BY_LEVEL[Math.min(state.level, WORKER_SLOTS_BY_LEVEL.length - 1)];
    const activeCount = Math.min(upgradeActiveCount, levelActiveCount);

    const kindAgents = state.agents.filter((a) => a.kind === kind);
    kindAgents.forEach((agent, slotIdx) => {
      const shouldBeActive = slotIdx < activeCount;
      if (!agent.active && shouldBeActive) {
        const home = WORKERS_AT_HOME[kind];
        const xOffset = (slotIdx - 1) * 28;
        agent.active = true;
        agent.x = home.x + xOffset;
        agent.y = home.y;
        agent.homeX = home.x + xOffset;
        agent.homeY = home.y;
        agent.tx = home.x + xOffset;
        agent.ty = home.y;
        agent.hp = agent.maxHp;
        agent.panic = 0;
        agent.evadeTicks = 0;
        agent.damageTicks = 0;
        agent.disabledTicks = 0;
        agent.target = null;
        agent.spawnTick = state.timers.tick;
        agent.task = "Deploying";
      }
    });
  }
}
