import type { WorkerKind } from "@/game/types";
import { ease } from "@/lib/enemyMotion";
import { frac, grabAt } from "@/lib/workerMotion";
import type { WorkerPose } from "@/lib/workerHeading";

const DARK = "#0b0f17";
/** Fixed parts that sit under the hull: outriggers, pads. */
const PAD = "#0f2740";
const GROOVE = "#7a5a00";

const n = (value: number) => Math.round(value * 10) / 10;
const n2 = (value: number) => Math.round(value * 100) / 100;
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const TAU = 2 * Math.PI;
const circlePath = (cx: number, cy: number, r: number) =>
  `M${n(cx - r)},${n(cy)}a${n(r)},${n(r)} 0 1,0 ${n(2 * r)},0a${n(r)},${n(r)} 0 1,0 ${n(-2 * r)},0`;
const ring = (count: number, r: number, turn = 0) =>
  Array.from({ length: count }, (_, i) => {
    const a = turn + (i * TAU) / count;
    return `${n(r * Math.cos(a))},${n(r * Math.sin(a))}`;
  }).join(" ");

const RIG_HEX = ring(6, 12);
/** Where a drill chip flies: sideways and back from the tip. */
const RIG_CHIPS = [
  [-0.86, 0.5],
  [0.9, 0.42],
  [-0.35, 0.94],
  [0.5, 0.87],
] as const;

/** Quad thruster pods: one at each end of the two booms, nozzle at the back. */
const QUAD_PODS = [-1, 1].flatMap((side) => [-8, 8].map((y) => [side * 9.5, y] as const));
const QUAD_BOOMS = "M4,-9H10.5V-7H4ZM-10.5,-9H-4V-7H-10.5ZM4,7H10.5V9H4ZM-10.5,7H-4V9H-10.5Z";
const QUAD_HULL = "M-3.5,-10H3.5L5.5,-8V8L3.5,11H-3.5L-5.5,8V-8Z";
/** Side nozzles on the front pods that puff to hold it steady at a node: x, y, which way they push. */
const QUAD_RCS = [
  [-11.7, -8, -1],
  [11.7, -8, 1],
] as const;
const FLAME_TIP = "#c9fbff";

/** A flat flame trailing back (+y) from 0,0, `len` long and `w` wide at the mouth. Empty when too short to see. */
function flamePoints(len: number, w: number) {
  return len < 0.4
    ? null
    : [
        `${n(-w / 2)},0 ${n(w / 2)},0 0,${n(len)}`,
        `${n(-w / 4)},${n(len / 2)} ${n(w / 4)},${n(len / 2)} 0,${n(len)}`,
      ];
}

const SAUCER_LIGHTS = Array.from({ length: 6 }, (_, i) => {
  const a = Math.PI / 6 + (i * TAU) / 6;
  return [10.4 * Math.cos(a), 10.4 * Math.sin(a), a] as const;
});

export type WorkerBodyProps = {
  kind: WorkerKind;
  hull: string;
  outline: string;
  /** The job colour: drill, visor, lens. */
  accent: string;
  pose: WorkerPose;
  /** Animation clock in ticks, already offset so workers do not move in step. */
  t: number;
  /** Where the worker is in its 24 tick work cycle, with the frame's fraction. */
  swing: number;
  /** How full its pack is, 0 to 1, and the colour of what it mostly carries. */
  load: number;
  loadColor?: string;
  /** Hold the rest pose (reduced motion). */
  still: boolean;
};

/**
 * One worker, drawn around 0,0 and facing up. The caller moves and turns it.
 * Like `EnemyBody`, every frame is read off values the caller passes in, so
 * this keeps no state. Flat fills and strokes only.
 */
export function WorkerBody({
  kind,
  hull,
  outline,
  accent,
  pose,
  t,
  swing,
  load,
  loadColor,
  still,
}: WorkerBodyProps) {
  const work = ease(pose.work);
  const rush = ease(pose.rush);
  const cycle = frac(swing / 24);
  /** Two waves that never line up, for motion that should look alive and not like a clock. */
  const drift = (speed: number, phase = 0) =>
    still ? 0 : (Math.sin(t * speed + phase) + 0.5 * Math.sin(t * speed * 2.3 + phase * 1.7)) / 1.5;
  const body = { fill: hull, stroke: outline, strokeLinejoin: "round" as const };

  if (kind === "miner") {
    // Drill rig. Travelling, the outriggers sit tucked and their treads roll. At a node they
    // plant wide, the drill spins up and leans into the rock once per work cycle.
    const bite = still ? 0 : work * (0.5 - 0.5 * Math.cos(TAU * cycle)) ** 0.8;
    const push = 3 * bite + (still ? 0 : 0.35 * bite * Math.sin(t * 2.3));
    const recoil = 0.7 * bite;
    const out = 10.5 + 3 * work;
    const tread = frac(pose.travel / 5);
    const treadY = -2.6 + 5.2 * tread;
    const treadW = 1.5 * Math.sin(Math.PI * tread);
    const grooves = [0, 1, 2]
      .map((i) => {
        const u = frac(pose.spin + i / 3);
        const half = 5.5 * (1 - u) - 0.7;
        const y = -10 - 12 * u;
        return half > 0.7 ? `M${n(-half)},${n(y + 1.1)}L${n(half)},${n(y - 1.1)}` : "";
      })
      .join("");
    // Chips fly off the tip as the drill bites, then fade.
    const fly = clamp01((cycle - 0.38) / 0.5);
    const thrown = 1 - (1 - fly) ** 2;
    const chips =
      work > 0.5 && fly > 0 && fly < 1 && !still
        ? RIG_CHIPS.map(
            ([dx, dy]) =>
              `M${n(dx * (2 + 7 * thrown))},${n(-22 - push + dy * (2 + 7 * thrown))}l${n(dx * 1.8)},${n(dy * 1.8)}`
          ).join("")
        : "";
    return (
      <>
        <path d={`M-8,0H${n(-out - 1)}M8,0H${n(out + 1)}`} stroke={outline} strokeWidth="1.6" />
        <rect
          x={n(-out - 4.5)}
          y="-3.5"
          width="4.5"
          height="7"
          rx="1.5"
          fill={PAD}
          stroke={outline}
          strokeWidth="1.2"
        />
        <rect
          x={n(out)}
          y="-3.5"
          width="4.5"
          height="7"
          rx="1.5"
          fill={PAD}
          stroke={outline}
          strokeWidth="1.2"
        />
        {treadW > 0.3 && (
          <path
            d={`M${n(-out - 2.25 - treadW)},${n(treadY)}h${n(2 * treadW)}M${n(out + 2.25 - treadW)},${n(treadY)}h${n(2 * treadW)}`}
            stroke={outline}
            strokeWidth="1"
            opacity="0.6"
          />
        )}
        <g transform={push ? `translate(0 ${n2(-push)})` : undefined}>
          <rect x="-3" y="-10" width="6" height="5" fill={GROOVE} stroke={outline} strokeWidth="1" />
          <path
            d="M-5.5,-10 L0,-22 L5.5,-10 Z"
            fill={accent}
            stroke="#fff3c4"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {grooves && <path d={grooves} stroke={GROOVE} strokeWidth="1.2" strokeLinecap="round" />}
        </g>
        <g transform={recoil ? `translate(0 ${n2(recoil)})` : undefined}>
          <polygon points={RIG_HEX} {...body} strokeWidth="1.5" />
          <rect x="-6.6" y="-11.6" width="13.2" height="2.6" rx="1" fill={outline} />
          <circle r="4.4" fill={DARK} opacity="0.7" />
          <circle r={n(2.3 + 1.4 * clamp01(load))} fill={load > 0 && loadColor ? loadColor : accent} />
        </g>
        {chips && (
          <path d={chips} stroke={accent} strokeWidth="1.3" strokeLinecap="round" opacity={n2(1 - fly)} />
        )}
      </>
    );
  }

  if (kind === "runner") {
    // Quad: a plate chassis flying on four thruster pods. It faces where it flies, rolls into
    // turns (the hull narrows and the pods on the outside of the turn burn harder) and drifts a
    // little as it hovers. At a node the burn drops to a pilot flicker, the front nozzles puff
    // to hold it steady, and a telescoping boom reaches out, clamps a piece and draws it in.
    const roll = still ? 0 : pose.bank;
    const thrust = (1 - work) * (0.7 + 0.6 * rush) + 0.18 * work;
    const flames = QUAD_PODS.map(([x, y], i) => {
      const outside = -Math.sign(x) * roll;
      const flicker = 1 + 0.12 * drift(0.9, i * 2.1);
      return {
        x,
        y: y + 3.5,
        pts: flamePoints(3.6 * thrust * flicker * (1 + 0.45 * outside), 3 * (0.85 + 0.15 * thrust)),
      };
    });
    const puffs =
      work > 0.6 && !still
        ? QUAD_RCS.map(([x, y, push], i) => {
            const p = frac(t / 40 + i * 0.5);
            const on = p < 0.18 ? Math.sin((Math.PI * p) / 0.18) : 0;
            return { x, y, push, pts: flamePoints(3 * on * work, 1.8) };
          })
        : [];
    const grab = still ? { out: 0, shut: 0 } : grabAt(cycle);
    const tipY = -12.5 - 2 * work - 11 * grab.out * work;
    // The boom is two stages: the outer sleeve stops partway and the inner rod carries on.
    const sleeveY = Math.max(tipY, -12.5 - 6 * work);
    const gape = 1.1 + (1.5 - 1.5 * grab.shut) * work;
    const jaws = [-1, 1]
      .map((s) => `M${n(s * 0.6)},${n(tipY)}h${n(s * gape)}v-3h${n(-s * Math.min(gape, 1.1))}`)
      .join("");
    const holding = work > 0.9 && grab.shut > 0.5 && cycle < 0.9;
    const filled = clamp01(load);
    const sway = 0.5 * drift(0.05, 0.7) * (0.4 + 0.6 * work);
    const squash = 1 - 0.14 * Math.abs(roll);
    const flame = (x: number, y: number, pts: string[] | null, key: number, turnDeg = 0) =>
      pts && (
        <g key={key} transform={`translate(${n(x)} ${n(y)})${turnDeg ? ` rotate(${turnDeg})` : ""}`}>
          <polygon points={pts[0]} fill={accent} />
          <polygon points={pts[1]} fill={FLAME_TIP} />
        </g>
      );
    return (
      <g transform={sway || squash !== 1 ? `translate(${n2(sway)} 0) scale(${n2(squash)} 1)` : undefined}>
        {flames.map((f, i) => flame(f.x, f.y, f.pts, i))}
        {puffs.map((f, i) => flame(f.x, f.y, f.pts, 10 + i, f.push > 0 ? -90 : 90))}
        <path d={`M0,-10V${n(tipY)}`} stroke={outline} strokeWidth="1.2" />
        <path d={`M0,-10V${n(sleeveY)}`} stroke={outline} strokeWidth="2.6" />
        <path d={jaws} fill="none" stroke={accent} strokeWidth="1.4" strokeLinejoin="miter" />
        {holding && <rect x="-1.3" y={n(tipY - 2.9)} width="2.6" height="2.6" fill={loadColor ?? accent} />}
        <path d={QUAD_BOOMS} fill={PAD} stroke={outline} strokeWidth="1" strokeLinejoin="round" />
        {QUAD_PODS.map(([x, y], i) => (
          <rect
            key={i}
            x={n(x - 2.2)}
            y={y - 3.5}
            width="4.4"
            height="7"
            fill={PAD}
            stroke={outline}
            strokeWidth="1"
          />
        ))}
        {QUAD_PODS.map(([x, y], i) => (
          <rect key={i} x={n(x - 1.3)} y={n(y + 0.4)} width="2.6" height="2.6" fill={accent} />
        ))}
        <path d={QUAD_HULL} {...body} strokeWidth="1.3" />
        <rect x="-3" y="-7.5" width="6" height="2.2" fill={accent} />
        <rect x="-3" y="-3.4" width="6" height="11" fill={DARK} opacity="0.65" />
        {filled > 0 && (
          <rect
            x="-3"
            y={n2(7.6 - 11 * filled)}
            width="6"
            height={n2(11 * filled)}
            fill={loadColor ?? accent}
          />
        )}
        <rect x="-3" y="-3.4" width="6" height="11" fill="none" stroke={accent} strokeWidth="0.8" />
      </g>
    );
  }

  // Saucer. Its rim lights chase round and its scanner ring turns as it drifts. At a node the
  // lights all come on, the ring spins up and a beam draws pieces in through the nose.
  const reach = 17 * work;
  const motes = [0, 1, 2]
    .map((i) => {
      const p = frac(cycle + i / 3);
      const far = 1 - p * p;
      const size = 1.4 * Math.min(1, p * 5) * Math.min(1, (1 - p) * 7);
      return size > 0.2 ? circlePath(Math.sin(i * 2.1 + 1) * 3.6 * far, -12.5 - reach * far, size) : "";
    })
    .join("");
  const marker = pose.spin * 2.2;
  const pupil = 1.7 - 0.6 * rush;
  return (
    <>
      {work > 0.02 && (
        <>
          <path
            d={`M-1.8,-12.5L${n(-1.8 - 3.8 * work)},${n(-12.5 - reach)}H${n(1.8 + 3.8 * work)}L1.8,-12.5Z`}
            fill={accent}
            stroke={accent}
            strokeOpacity="0.45"
            strokeWidth="0.8"
            fillOpacity={n2(0.16 * work)}
          />
          {!still && motes && <path d={motes} fill={loadColor ?? accent} />}
        </>
      )}
      <path d="M-2.6,-12.5 L0,-17.5 L2.6,-12.5 Z" fill={outline} />
      <circle r="13" {...body} strokeWidth="1.5" />
      <circle
        r="7.6"
        fill="none"
        stroke={outline}
        strokeWidth="1"
        strokeDasharray="5 2.96"
        opacity="0.5"
        transform={still ? undefined : `rotate(${n(pose.spin * 40)})`}
      />
      {SAUCER_LIGHTS.map(([x, y, a], i) => (
        <circle
          key={i}
          cx={n(x)}
          cy={n(y)}
          r="1.3"
          fill={accent}
          opacity={n2(still ? 1 : Math.max(work, rush, 0.3 + 0.7 * Math.max(0, Math.cos(a - marker)) ** 3))}
        />
      ))}
      <circle r="4.2" fill={accent} />
      <circle cx={n(0.9 * drift(0.07, 1.3))} cy={n(-1 + 0.5 * drift(0.05))} r={n(pupil)} fill={DARK} />
    </>
  );
}
