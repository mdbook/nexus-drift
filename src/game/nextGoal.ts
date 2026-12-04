import { PRESTIGE, PROGRESSION } from "@/game/balance";
import { upgradeDefs } from "@/game/data";
import { THREAT_LABELS } from "@/game/progression";
import type { DerivedState, GameState } from "@/game/types";
import { clamp, fmt } from "@/game/utils";

export type NextGoal = {
  /** Short name of the goal, e.g. "Tier 2 Skirmish". */
  title: string;
  /** The rest of the sentence after the title, short enough for one line. */
  detail: string;
  /** The same thing in full, for the hover text. */
  full: string;
  /** How far along, 0 to 100. */
  pct: number;
};

const SHOWN_UNLOCKS = 2;

/**
 * The one thing the colony is working toward: the next threat tier that opens
 * new upgrades, and prestige once every tier gate is behind it.
 */
export function nextGoal(game: GameState, derived: DerivedState): NextGoal {
  const { tier, score } = derived.progression;
  const gated = upgradeDefs.filter((def) => (def.minTier ?? 0) > tier);
  if (gated.length) {
    const target = Math.min(...gated.map((def) => def.minTier ?? 0));
    const names = gated.filter((def) => def.minTier === target).map((def) => def.label);
    const extra = names.length - SHOWN_UNLOCKS;
    const from = tier * PROGRESSION.tiersPerScore;
    const to = target * PROGRESSION.tiersPerScore;
    return {
      title: `Tier ${target} ${THREAT_LABELS[target]}`,
      detail: `unlocks ${names.slice(0, SHOWN_UNLOCKS).join(", ")}${extra > 0 ? ` +${extra} more` : ""}`,
      full: `Unlocks ${names.join(", ")}. The tier climbs as you buy upgrades, gain sector levels and grow income.`,
      pct: clamp((score - from) / (to - from), 0, 1) * 100,
    };
  }

  const gates = `${fmt(PRESTIGE.goldGate)} gold and ${PRESTIGE.gemsGate} gems`;
  const banked = clamp(
    Math.min(game.resources.gold / PRESTIGE.goldGate, game.resources.gems / PRESTIGE.gemsGate),
    0,
    1
  );
  // Name whatever is still in the way, in the order the player can act on it.
  const detail =
    game.upgradeAutoMaster === "none"
      ? "needs Autobuy on"
      : banked < 1
        ? `at ${gates}`
        : game.enemies.length >= PRESTIGE.maxEnemies
          ? `waits for under ${PRESTIGE.maxEnemies} hostiles`
          : derived.corruptedNodes > 0
            ? "waits for corrupted nodes to clear"
            : "any moment now";
  return {
    title: "Prestige",
    detail,
    full: `The colony resets for a permanent bonus once it banks ${gates} with fewer than ${PRESTIGE.maxEnemies} hostiles on the field and no corrupted nodes. Autobuy has to be on (All or Custom).`,
    pct: banked * 100,
  };
}
