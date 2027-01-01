import { EnemyBody } from "@/components/EnemySprite";
import { ScoutBody, SentinelBody, SiloBody, TurretBody } from "@/components/DefenderSprite";
import { NodeBody, NodeFx } from "@/components/NodeSprite";
import { WorkerBody } from "@/components/WorkerSprite";
import { ENEMY_SPECIAL } from "@/game/balance";
import { AGENT_STYLE, ENEMY_STYLE } from "@/game/data";
import { spawnEnemy } from "@/game/factories";
import { Rng } from "@/game/rng";
import type { EnemyKind, VisibleResourceKey, WorkerKind } from "@/game/types";
import { NODE_PIECES } from "@/lib/nodeMotion";
import { SCOUT_PAINT, SENTINEL_PAINT, SILO_PAINT, TURRET_PAINT } from "@/lib/defenderMotion";
import { REST_POSE, WORKER_HULL, WORKER_OUTLINE } from "@/lib/workerMotion";

export type DefenderKind = "turret" | "scout" | "sentinel" | "silo";
export type PortraitUnit =
  | { type: "worker"; kind: WorkerKind }
  | { type: "enemy"; kind: EnemyKind }
  | { type: "defender"; kind: DefenderKind }
  | { type: "resource"; kind: VisibleResourceKey };

/** The box every portrait is drawn in, and the half-width a unit should fill inside it. */
const BOX = 80;
const FILL = 33;
/**
 * How far each body reaches from its centre, in its own units, so they all fill
 * the box alike. `dy` slides one that is not centred on its origin back into the middle.
 */
type Frame = { reach: number; dy?: number };
const WORKER_FRAME: Record<WorkerKind, Frame> = {
  miner: { reach: 18, dy: 3 },
  runner: { reach: 16 },
  drone: { reach: 15 },
};
const DEFENDER_FRAME: Record<DefenderKind, Frame> = {
  turret: { reach: 18, dy: 2 },
  scout: { reach: 15 },
  sentinel: { reach: 14 },
  silo: { reach: 15 },
};
const ENEMY_FRAME: Record<EnemyKind, Frame> = {
  mite: { reach: 14 },
  raider: { reach: 24, dy: 2 },
  wisp: { reach: 15 },
  rusher: { reach: 15 },
  brute: { reach: 24 },
  sapper: { reach: 11 },
  blight: { reach: 17 },
  leech: { reach: 22, dy: -12 },
  phantom: { reach: 17 },
  zapper: { reach: 16 },
  warden: { reach: 18 },
  corruptor: { reach: 18, dy: 2 },
};

/** Resource nodes are drawn whole at this field radius; the frame scales them like the units. */
const NODE_SIZE = 22;
const RESOURCE_FRAME: Frame = { reach: 26 };

function body(unit: PortraitUnit) {
  if (unit.type === "resource") {
    const pieces = NODE_PIECES[unit.kind];
    return (
      <>
        <NodeBody kind={unit.kind} size={NODE_SIZE} seed={3} pieces={pieces} blighted={false} />
        <NodeFx kind={unit.kind} size={NODE_SIZE} seed={3} pieces={pieces} blighted={false} t={0} still />
      </>
    );
  }
  if (unit.type === "worker") {
    return (
      <WorkerBody
        kind={unit.kind}
        hull={WORKER_HULL}
        outline={WORKER_OUTLINE}
        accent={AGENT_STYLE[unit.kind]}
        pose={REST_POSE}
        t={0}
        swing={0}
        load={0}
        still
      />
    );
  }
  if (unit.type === "enemy") {
    const style = ENEMY_STYLE[unit.kind];
    const enemy = spawnEnemy(new Rng(1), 0, 0, unit.kind);
    // A phantom is only whole in the middle of the stretch it shows itself for.
    if (unit.kind === "phantom") enemy.cloakTicks = ENEMY_SPECIAL.phantom.visibleTicks / 2;
    return (
      <EnemyBody
        enemy={enemy}
        fill={style.fill}
        stroke={style.stroke}
        t={0}
        near={false}
        cloaked={false}
        still
        lag={0}
      />
    );
  }
  if (unit.kind === "turret") return <TurretBody {...TURRET_PAINT} aim={0} sinceShot={1000} t={0} still />;
  if (unit.kind === "scout") return <ScoutBody {...SCOUT_PAINT} alert={0} t={0} still />;
  if (unit.kind === "sentinel")
    return <SentinelBody paint={SENTINEL_PAINT} deg={0} sinceStrike={1000} rush={0} t={0} still />;
  return <SiloBody {...SILO_PAINT} aim={0} cooldown={0} interval={1} still />;
}

function frame(unit: PortraitUnit): Frame {
  if (unit.type === "worker") return WORKER_FRAME[unit.kind];
  if (unit.type === "defender") return DEFENDER_FRAME[unit.kind];
  if (unit.type === "resource") return RESOURCE_FRAME;
  return ENEMY_FRAME[unit.kind];
}

/**
 * A unit's portrait for the Field Archive: the same sprite the field draws, at
 * rest and facing up, scaled to fill the frame. Drawing the real sprite keeps
 * the archive in step with the field whenever the art changes.
 */
export function ArchivePortrait({ unit, size = 88 }: { unit: PortraitUnit; size?: number }) {
  const { reach, dy = 0 } = frame(unit);
  const scale = Math.round((FILL / reach) * 100) / 100;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${BOX} ${BOX}`} xmlns="http://www.w3.org/2000/svg">
      <g transform={`translate(${BOX / 2} ${BOX / 2}) scale(${scale}) translate(0 ${dy})`}>{body(unit)}</g>
    </svg>
  );
}
