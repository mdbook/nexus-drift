import type { WorkerKind } from "@/game/types";
import { ease } from "@/lib/enemyMotion";
import type { WorkerPose } from "@/lib/workerHeading";

const DARK = "#0b0f17";
/** Fixed parts that sit under the hull: outriggers, pads. */
const PAD = "#0f2740";
const GROOVE = "#7a5a00";

const n = (value: number) => Math.round(value * 10) / 10;
const n2 = (value: number) => Math.round(value * 100) / 100;
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const frac = (value: number) => value - Math.floor(value);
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

/** Strider legs, right side: hip, resting foot, and the two bone lengths. `bend` picks the knee's side. */
const STRIDER_LEGS = [
  { hip: [4, -4], foot: [12, -12.5], upper: 7.6, lower: 7.8, bend: 1, tuck: 2.5 },
  { hip: [4, 4], foot: [12.5, 12.5], upper: 7.4, lower: 8.4, bend: -1, tuck: -2.5 },
] as const;
/** Ground one full step cycle covers, and how far a foot reaches either side of rest. */
const STRIDE = { length: 13, reach: 3.6, planted: 0.6 };

const SAUCER_LIGHTS = Array.from({ length: 6 }, (_, i) => {
  const a = Math.PI / 6 + (i * TAU) / 6;
  return [10.4 * Math.cos(a), 10.4 * Math.sin(a), a] as const;
});

/** Where the joint between two bones sits, given both ends. `bend` is which side it folds to. */
function joint(ax: number, ay: number, bx: number, by: number, upper: number, lower: number, bend: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const span = Math.min(upper + lower - 0.01, Math.max(Math.abs(upper - lower) + 0.01, Math.hypot(dx, dy)));
  const open = Math.acos(clamp01((upper * upper + span * span - lower * lower) / (2 * upper * span)));
  const at = Math.atan2(dy, dx) + bend * open;
  return [ax + upper * Math.cos(at), ay + upper * Math.sin(at)] as const;
}

/**
 * Where a foot is in its step, -1 reaching forward to 1 trailing behind. It
 * stays planted for `STRIDE.planted` of the cycle while the body passes over
 * it, then swings forward. Both halves start and end with no speed.
 */
export function stepAt(phase: number): number {
  const u = frac(phase);
  const { planted } = STRIDE;
  return u < planted
    ? -Math.cos((Math.PI * u) / planted)
    : Math.cos((Math.PI * (u - planted)) / (1 - planted));
}

/** The runner's grab, `at` running 0..1 over one work cycle: how far the arm is out, and how shut the claw is. */
export function grabAt(at: number): { out: number; shut: number } {
  const out = at < 0.35 ? ease(at / 0.35) : at < 0.5 ? 1 : at < 0.9 ? 1 - ease((at - 0.5) / 0.4) : 0;
  const shut =
    at < 0.33 ? 0 : at < 0.45 ? ease((at - 0.33) / 0.12) : at < 0.9 ? 1 : 1 - ease((at - 0.9) / 0.1);
  return { out, shut };
}

export const REST_POSE: WorkerPose = { deg: 0, travel: 0, work: 0, rush: 0, spin: 0 };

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
    // Strider. Its legs step off the ground it covers, in diagonal pairs. At a node it
    // crouches and an arm reaches out, pinches a piece off and carries it back to the pod.
    const phase = pose.travel / STRIDE.length;
    const sway = still ? 0 : 0.6 * Math.sin(TAU * phase) + 0.35 * drift(0.05) * (1 - work);
    const reach = STRIDE.reach * (1 + 0.35 * rush);
    let legs = "";
    let feet = "";
    for (const side of [1, -1]) {
      STRIDER_LEGS.forEach((leg, i) => {
        // Front right steps with back left.
        const u = phase + (side * leg.bend > 0 ? 0 : 0.5) + i * 0.04;
        const step = still ? 0 : stepAt(u);
        const lifted =
          frac(u) > STRIDE.planted
            ? Math.sin((Math.PI * (frac(u) - STRIDE.planted)) / (1 - STRIDE.planted))
            : 0;
        const hx = leg.hip[0] + sway * side;
        const fx = leg.foot[0] + 1.5 * work - (still ? 0 : 1.2 * lifted);
        const fy = leg.foot[1] + leg.tuck * work + reach * step;
        const [kx, ky] = joint(hx, leg.hip[1], fx, fy, leg.upper, leg.lower, leg.bend);
        legs += `M${n(side * hx)},${leg.hip[1]}L${n(side * kx)},${n(ky)}L${n(side * fx)},${n(fy)}`;
        feet += circlePath(side * fx, fy, 1.7);
      });
    }
    const grab = still ? { out: 0, shut: 0 } : grabAt(cycle);
    const tipY = -9.5 - 1.5 * work - 13 * grab.out * work;
    // The arm's bones grow with its reach, so the elbow keeps one soft bend and never sticks out folded.
    const bone = 0.54 * (-8.5 - tipY);
    const [ex, ey] = joint(0, -8.5, 0, tipY, bone, bone, 1);
    const spread = 0.75 - 0.6 * grab.shut;
    const claw = [-1, 1]
      .map(
        (s) =>
          `M0,${n(tipY)}l${n(3.4 * Math.sin(s * spread) * work)},${n(-3.4 * Math.cos(s * spread) * work)}`
      )
      .join("");
    const holding = work > 0.9 && grab.shut > 0.5 && cycle < 0.9;
    return (
      <>
        <path
          d={legs}
          fill="none"
          stroke={outline}
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d={feet} fill={accent} />
        {rush > 0.02 && (
          <path
            d={`M-2.6,11v${n(7 * rush)}M2.6,11v${n(5 * rush)}`}
            stroke={accent}
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity={n2(0.7 * rush)}
          />
        )}
        {work > 0.02 && (
          <>
            <path
              d={`M0,-8.5L${n(ex)},${n(ey)}L0,${n(tipY)}`}
              fill="none"
              stroke={outline}
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d={claw} stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
            {holding && (
              <circle cy={n(tipY - 2.4)} r="1.5" fill={loadColor ?? accent} opacity={n2(grab.shut)} />
            )}
          </>
        )}
        <g
          transform={`translate(${n2(sway)} 0)${rush > 0.02 ? ` scale(${n2(1 - 0.04 * rush)} ${n2(1 + 0.06 * rush)})` : ""}`}
        >
          <ellipse rx="6" ry="9.5" {...body} strokeWidth="1.5" />
          <path
            d="M-3.9,-4 Q0,-8.6 3.9,-4"
            fill="none"
            stroke={accent}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cy="3.6" r="2.6" fill={DARK} opacity="0.6" />
          {load > 0 && <circle cy="3.6" r={n(2.2 * Math.sqrt(clamp01(load)))} fill={loadColor ?? accent} />}
        </g>
      </>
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
