import {
  HAULING,
  MINING,
  WORKER_ABILITIES,
  WORKER_AI,
  WORKER_PERSONALITY,
  WORKER_REGIONS,
} from "@/game/balance";
import { CARGO_KEYS } from "@/game/factories";
import { computeDerived, hauledTargetRates } from "@/game/selectors";
import { countThreats, threatAlongPath } from "@/game/subsystems/threatField";
import type { SimTraceCtx, WorkerTargetTraceCandidate } from "@/game/trace";
import type { Agent, Enemy, GameState, ResourceNode, VisibleResourceKey } from "@/game/types";
import { dist, elapsedTicks } from "@/game/utils";

/** The "why" fields a caller can ask `scoreWorkerNode` to surface (trace-only). */
type WorkerNodeScoreWhy = Omit<WorkerTargetTraceCandidate, "nodeId" | "score">;

// Tier 1 = strongly preferred, Tier 2 = acceptable, anything else = avoided
const WORKER_TIER1: Record<Agent["kind"], string[]> = {
  miner: ["gold"],
  runner: ["ore", "energy"],
  drone: ["gems", "energy"],
};
const WORKER_TIER2: Record<Agent["kind"], string[]> = {
  miner: ["ore"],
  runner: ["gold"],
  drone: [],
};

type ContestEntry = { count: number; evading: number };

function buildContestedMap(state: GameState, agent: Agent): Map<number, ContestEntry> {
  const contestedMap = new Map<number, ContestEntry>();
  for (const other of state.agents) {
    if (!other.active || other.id === agent.id || other.target == null) continue;
    const entry = contestedMap.get(other.target) ?? { count: 0, evading: 0 };
    entry.count += 1;
    if (other.evadeTicks > 0) entry.evading += 1;
    contestedMap.set(other.target, entry);
  }
  return contestedMap;
}

function buildDroneCoveredNodes(agents: Agent[], nodes: ResourceNode[]): Set<number> {
  const covered = new Set<number>();
  for (const agent of agents) {
    if (!agent.active || agent.kind !== "drone") continue;
    for (const node of nodes) {
      if (dist(agent.x, agent.y, node.x, node.y) <= WORKER_ABILITIES.droneScanRadius) {
        covered.add(node.id);
      }
    }
  }
  return covered;
}

/**
 * 4.11 — how far each hauled resource runs behind (+) or ahead (-) of its share of
 * income, in [-1, 1]. Hauled income is what was banked over the readout window plus
 * what is riding in packs right now, so one big deposit does not flip the answer.
 * Which node kinds are on the field is luck; this is what keeps a colony with no
 * gold nearby from starving of gold while ore piles up.
 */
export function haulNeed(state: GameState): Record<VisibleResourceKey, number> {
  const targets = hauledTargetRates(computeDerived(state).rates);
  const need = {} as Record<VisibleResourceKey, number>;
  for (const key of CARGO_KEYS) {
    const target = targets[key];
    let hauled = state.haulRate[key];
    for (const agent of state.agents) {
      if (agent.active) hauled += agent.cargo[key] / HAULING.rateWindowSeconds;
    }
    need[key] = target > 0 ? Math.max(-1, Math.min(1, (target - hauled) / target)) : 0;
  }
  return need;
}

function scoreWorkerNode(
  agent: Agent,
  node: ResourceNode,
  enemies: Enemy[],
  contestedMap: Map<number, ContestEntry>,
  isCurrentTarget = false,
  droneCoveredNodes: Set<number> = new Set(),
  // ponytail: trace-only sink. When present it is filled with the already-computed
  // "why" locals (never recomputed); when undefined this fn behaves exactly as before.
  why?: WorkerNodeScoreWhy,
  need?: Record<VisibleResourceKey, number>
): number {
  const d = dist(agent.x, agent.y, node.x, node.y);
  const hpFactor = node.hp / node.maxHp;

  // Base: distance + hp urgency (nodes with less remaining hp score lower = better,
  // but we still slightly prefer fresh nodes over mostly-depleted ones that will
  // respawn on us mid-trip).
  let score = d * 0.55 + hpFactor * 70;

  // Type preference — aggressive tiers with per-agent harvestBias nudge.
  // harvestBias ∈ [-0.15, 0.15]: positive values make tier-1 nodes more
  // attractive (lower score) and off-tier nodes less (higher score).
  if (WORKER_TIER1[agent.kind].includes(node.kind)) {
    score *= 0.45;
    score -= 20 * agent.harvestBias;
  } else if (WORKER_TIER2[agent.kind].includes(node.kind)) {
    score *= 0.78;
    score -= 8 * agent.harvestBias;
  } else {
    score *= 1.6;
    score += 15 * agent.harvestBias;
  }

  // 4.11 — pull toward the resource the haulers are behind on, away from the one in glut.
  if (need) score *= 1 - WORKER_AI.haulNeedWeight * need[node.kind];

  // Contested penalty + evading-worker penalty (a node attracting panic is bad).
  // Quadratic contested penalty — a second worker on the same node is fine,
  // but a third is a strong deterrent so workers spread across nodes.
  const { count: contested, evading: evadingContested } = contestedMap.get(node.id) ?? {
    count: 0,
    evading: 0,
  };
  score += contested * 90 + contested * contested * 55 + evadingContested * WORKER_AI.evadingContestedPenalty;

  // Corruption. Miners tolerate; others hard-avoid above threshold.
  // Drone scan reduces the hard-avoid multiplier when a drone covers this node.
  if (node.corruption > WORKER_AI.corruptionHardAvoidAbove && agent.kind !== "miner") {
    const scanDiscount = droneCoveredNodes.has(node.id) ? WORKER_ABILITIES.droneScanCorruptionDiscount : 0;
    score *= Math.max(1, WORKER_AI.corruptionSoftMultiplier - scanDiscount);
  } else if (node.corruption > 12) {
    score *= agent.kind === "miner" ? 1.05 : 0.88;
  }

  // Path safety — penalize routes that cross heavy threat. Miners are braver,
  // drones are more cautious, per WORKER_PERSONALITY.pathFearScale.
  // Per-agent fearMod further multiplies the penalty: >1 = more cautious, <1 = braver.
  // 3.2.1 — recently-spooked workers (just exited evasion) treat threat as
  // costlier, so they don't immediately path back through the same lane they
  // just fled from. See WORKER_AI.spookedDuration / spookedThreatMultiplier.
  // ponytail: hoisted so the trace can surface it below without recomputing. Stays 0
  // when there are no enemies — the same value the scoring math would have used.
  let pathThreat = 0;
  if (enemies.length > 0) {
    const spookMultiplier = agent.spookedTicks > 0 ? WORKER_AI.spookedThreatMultiplier : 1;
    pathThreat = threatAlongPath(agent.x, agent.y, node.x, node.y, enemies);
    score +=
      pathThreat *
      WORKER_AI.pathSafetyPenalty *
      WORKER_PERSONALITY[agent.kind].pathFearScale *
      agent.fearMod *
      spookMultiplier;

    const nodeThreats = countThreats(node.x, node.y, WORKER_AI.nodeThreatRadius, enemies);
    score +=
      (nodeThreats * WORKER_AI.nodeThreatCrowdPenalty +
        nodeThreats * nodeThreats * WORKER_AI.nodeThreatCrowdPenalty * 0.25) *
      spookMultiplier;
  }

  // Region bias — prefer nodes inside this worker kind's home territory.
  const region = WORKER_REGIONS[agent.kind];
  const regionDist = dist(node.x, node.y, region.cx, region.cy);
  score += regionDist * WORKER_PERSONALITY[agent.kind].regionBias;

  // Progress bias: only a tiny nudge for partially-mined nodes when they are
  // also uncontested — avoid encouraging pile-on.
  if (node.workTicks > WORKER_AI.progressActiveThreshold && contested === 0) {
    score += WORKER_AI.progressActiveBonus;
  }
  if (isCurrentTarget && hpFactor < 0.95) {
    score += WORKER_AI.currentTargetProgressBonus * (1 - hpFactor);
  }
  if (hpFactor > 0.95) {
    score += WORKER_AI.progressFreshBonus;
  }

  // Deterministic jitter to break ties.
  score += (agent.id * 41 + node.id * 17) % 20;

  // ponytail: surface the decision inputs for the trace only when a sink asked.
  if (why) {
    why.harvestBias = agent.harvestBias;
    why.fearMod = agent.fearMod;
    why.spookedTicks = agent.spookedTicks;
    why.pathThreat = pathThreat;
    why.corruption = node.corruption;
  }
  return score;
}

export function chooseWorkerTarget(state: GameState, agent: Agent, ctx?: SimTraceCtx): number | null {
  if (!state.nodes.length) return null;
  const liveEnemies = state.enemies.filter((enemy) => enemy.hp > 0);

  // Precompute per-node contest counts once so scoreWorkerNode doesn't
  // iterate all agents for every node × every caller.
  const contestedMap = buildContestedMap(state, agent);

  // Precompute which nodes are within drone scan radius for the scan ability.
  const droneCoveredNodes = buildDroneCoveredNodes(state.agents, state.nodes);
  const need = haulNeed(state);

  const ranked = state.nodes
    .map((node) => {
      // ponytail: only allocate the per-candidate "why" record when tracing is on.
      const why = ctx ? ({} as WorkerNodeScoreWhy) : undefined;
      const score = scoreWorkerNode(
        agent,
        node,
        liveEnemies,
        contestedMap,
        node.id === agent.target,
        droneCoveredNodes,
        why,
        need
      );
      return { id: node.id, score, why };
    })
    .sort((a, b) => a.score - b.score);

  const best = ranked[0];
  if (!best) return state.nodes[0].id;

  // Sticky retargeting — stay on current node unless a candidate is materially better.
  let chosenId = best.id;
  let stickyHeld = false;
  const current = agent.target != null ? state.nodes.find((n) => n.id === agent.target) : null;
  if (current) {
    const currentScore = scoreWorkerNode(
      agent,
      current,
      liveEnemies,
      contestedMap,
      true,
      droneCoveredNodes,
      undefined,
      need
    );
    if (best.score >= currentScore * WORKER_AI.stickyThreshold) {
      chosenId = current.id;
      stickyHeld = true;
    }
  }

  // 4.0/4.1.0/4.5.0 — player order. Applied AFTER sticky so a live click outranks
  // sticky retarget. Crucially this only overrides `chosenId` — it draws no rng,
  // adds no candidate, and still flows through the single emit below.
  //
  // 4.5.0 FIRM COMMIT: a `kind:"node"` suggestion is now a HARD ORDER, not a soft
  // suggestion. When the suggested node still exists we set `chosenId` to it
  // FIRMLY — WITHOUT the per-tick pathThreat eligibility gate the 4.x soft nudge
  // used. That gate re-litigated the order every tick: a pathThreat flip toggled
  // the worker honored↔pending (the "flicker"), and when it rejected, the worker
  // silently re-scored to a DIFFERENT node ("clicked gold A → worker went to gold
  // B"). Both are gone: the worker COMMITS and stays committed.
  //
  // Safety is preserved NOT by refusing the order but by the EVADE branch in
  // movement.ts, which runs independently on proximity/threat and pulls the worker
  // off to dodge lethal danger; the order (target) persists so it RETURNS after
  // dodging. The ONE retained safety carve-out is corruption: a node can BECOME
  // heavily corrupted after commit (corruption spreads), and a non-miner must
  // never be walked into it — so we CANCEL the order in that case and fall back to
  // normal AI. `chooseWorkerTarget` only ever consumes `kind:"node"`; a `"home"`
  // command is handled in movement.ts, so it falls through to normal node scoring.
  const suggestion = agent.suggestedTarget;
  if (suggestion && suggestion.kind === "node" && suggestion.id != null) {
    if (elapsedTicks(state.timers.tick, suggestion.createdAt) >= WORKER_AI.suggestionExpiryTicks) {
      agent.suggestedTarget = undefined; // expired — fall back to normal scoring
    } else {
      const suggestedId = Number(suggestion.id);
      const suggestedNode = state.nodes.find((n) => n.id === suggestedId);
      if (suggestedNode == null) {
        agent.suggestedTarget = undefined; // node gone — clear
      } else if (agent.kind !== "miner" && suggestedNode.corruption > WORKER_AI.corruptionHardAvoidAbove) {
        // Corruption carve-out: the committed node became heavily corrupted and
        // this worker isn't a miner — cancel the order rather than commit into it.
        agent.suggestedTarget = undefined;
      } else {
        // Firm commit — no pathThreat re-litigation. Evade (movement.ts) keeps the
        // worker alive; the order persists so it returns to the node after dodging.
        chosenId = suggestedId;
        stickyHeld = false;
        // Clear the order only once the worker is within the MINING contact radius
        // for THIS node (i.e. "arrived" ⇒ "is actually mining it"), computed the
        // same way stepMining does (mining.ts) so the two agree. The old
        // `suggestionArrivalRadius=26` cleared ~2px before mining range, so the
        // marker dropped, normal AI re-picked, and the worker walked off (A3).
        const contactRadius = Math.max(
          MINING.contactRadiusMin,
          suggestedNode.size * MINING.contactRadiusRatio
        );
        if (dist(agent.x, agent.y, suggestedNode.x, suggestedNode.y) < contactRadius) {
          agent.suggestedTarget = undefined; // arrived & mining — order fulfilled
        }
      }
    }
  }

  // ponytail: assemble + emit the trace record only when a sink is attached.
  // The suggested pick reaches this emit through `chosenId` above — there is no
  // early return that would skip the trace when a suggestion is honored.
  if (ctx) {
    ctx.recordWorkerTarget({
      tick: state.timers.tick,
      agentId: agent.id,
      candidates: ranked.map((r) => ({ nodeId: r.id, score: r.score, ...r.why! })),
      chosenId,
      stickyHeld,
    });
  }

  return chosenId;
}

export function chooseFleeDirectionTarget(state: GameState, agent: Agent, ctx?: SimTraceCtx): number | null {
  if (!state.nodes.length) return null;
  const mag = Math.hypot(agent.evadeDx, agent.evadeDy);
  if (mag < 0.001) return null;

  const dirX = agent.evadeDx / mag;
  const dirY = agent.evadeDy / mag;
  const contestedMap = buildContestedMap(state, agent);
  const liveEnemies = state.enemies.filter((enemy) => enemy.hp > 0);
  const droneCoveredNodes = buildDroneCoveredNodes(state.agents, state.nodes);

  let bestId: number | null = null;
  let bestScore = Infinity;
  // ponytail: only buffer flee candidates when a trace sink is attached.
  const traced: WorkerTargetTraceCandidate[] | undefined = ctx ? [] : undefined;

  for (const node of state.nodes) {
    const dx = node.x - agent.x;
    const dy = node.y - agent.y;
    const forward = dx * dirX + dy * dirY;
    if (forward < WORKER_AI.fleeTargetMinForward || forward > WORKER_AI.fleeTargetLookahead) continue;

    const lateral = Math.abs(dx * dirY - dy * dirX);
    if (lateral > WORKER_AI.fleeTargetLateralLimit) continue;

    const pathThreat =
      liveEnemies.length > 0 ? threatAlongPath(agent.x, agent.y, node.x, node.y, liveEnemies) : 0;
    if (pathThreat > WORKER_AI.fleeTargetMaxPathThreat) continue;

    const current = node.id === agent.target;
    const why = ctx ? ({} as WorkerNodeScoreWhy) : undefined;
    const baseScore = scoreWorkerNode(
      agent,
      node,
      liveEnemies,
      contestedMap,
      current,
      droneCoveredNodes,
      why
    );
    const alignmentScore = forward * 0.2 + lateral * 1.15 + pathThreat * WORKER_AI.pathSafetyPenalty * 3;
    const score = baseScore + alignmentScore;
    if (traced) traced.push({ nodeId: node.id, score, ...why! });
    if (score < bestScore) {
      bestScore = score;
      bestId = node.id;
    }
  }

  // ponytail: emit the flee retarget decision only when a sink is attached.
  if (traced) {
    ctx?.recordWorkerTarget({
      tick: state.timers.tick,
      agentId: agent.id,
      candidates: traced,
      chosenId: bestId,
      stickyHeld: false,
    });
  }

  return bestId;
}
