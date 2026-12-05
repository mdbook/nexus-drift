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

/** Strider legs, right side: hip mount, resting foot, and the two strut lengths. `bend` picks the knee's side. */
const STRIDER_LEGS = [
  { hip: [5.6, -4.6], foot: [13.2, -12.8], upper: 7.4, lower: 7.8, bend: 1, tuck: 3 },
  { hip: [5.6, 4.6], foot: [13.6, 12.8], upper: 7.4, lower: 8.2, bend: -1, tuck: -3 },
] as const;
const STRIDER_CHASSIS = "M-4,-9.8H4L6,-6.6V6.6L3.6,9.8H-3.6L-6,6.6V-6.6Z";
/** Ground one full step cycle covers, and how far a foot reaches either side of rest. */
const STRIDE = { length: 11, reach: 3, planted: 0.6 };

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
    // Strider: a walking machine. Four jointed strut legs step off the ground it covers, in
    // diagonal pairs. At a node it squats, and a telescoping boom reaches out, clamps a piece
    // and draws it back into the cargo bay.
    const phase = pose.travel / STRIDE.length;
    const sway = still ? 0 : 0.35 * Math.sin(TAU * phase) * (1 - work);
    const reach = STRIDE.reach * (1 + 0.35 * rush);
    let upper = "";
    let lower = "";
    let knees = "";
    let feet = "";
    for (const side of [1, -1]) {
      STRIDER_LEGS.forEach((leg, i) => {
        // Front right steps with back left.
        const u = phase + (side * leg.bend > 0 ? 0 : 0.5) + i * 0.04;
        const step = still ? 0 : stepAt(u);
        const lifted =
          !still && frac(u) > STRIDE.planted
            ? Math.sin((Math.PI * (frac(u) - STRIDE.planted)) / (1 - STRIDE.planted))
            : 0;
        const hx = leg.hip[0] + sway * side;
        const fx = leg.foot[0] + 1.5 * work - 1.2 * lifted;
        const fy = leg.foot[1] + leg.tuck * work + reach * step;
        const [kx, ky] = joint(hx, leg.hip[1], fx, fy, leg.upper, leg.lower, leg.bend);
        upper += `M${n(side * hx)},${leg.hip[1]}L${n(side * kx)},${n(ky)}`;
        lower += `M${n(side * kx)},${n(ky)}L${n(side * fx)},${n(fy)}`;
        knees += circlePath(side * kx, ky, 1.5);
        // A lifted foot pad is drawn a touch smaller: it is off the ground.
        const pad = 1.9 - 0.4 * lifted;
        feet += `M${n(side * fx - pad)},${n(fy - pad)}h${n(2 * pad)}v${n(2 * pad)}h${n(-2 * pad)}Z`;
      });
    }
    const grab = still ? { out: 0, shut: 0 } : grabAt(cycle);
    const tipY = -9.5 - 1.5 * work - 13 * grab.out * work;
    // The boom is two stages: the outer sleeve stops halfway and the inner rod carries on.
    const sleeveY = Math.max(tipY, -9.5 - 7.5 * work);
    const gape = (2.6 - 2 * grab.shut) * work;
    const jaws = [-1, 1]
      .map((s) => `M0,${n(tipY)}h${n(s * gape)}v${n(-3.2 * work)}h${n(-s * Math.min(gape, 1.1))}`)
      .join("");
    const holding = work > 0.9 && grab.shut > 0.5 && cycle < 0.9;
    const filled = clamp01(load);
    return (
      <>
        <path d={lower} fill="none" stroke={outline} strokeWidth="1.4" />
        <path d={upper} fill="none" stroke={outline} strokeWidth="2.6" />
        <path d={knees} fill={PAD} stroke={outline} strokeWidth="1" />
        <path d={feet} fill={accent} />
        {rush > 0.02 && (
          <path
            d={`M-2.6,10.5v${n(7 * rush)}M2.6,10.5v${n(5 * rush)}`}
            stroke={accent}
            strokeWidth="1.2"
            opacity={n2(0.7 * rush)}
          />
        )}
        {work > 0.02 && (
          <>
            <path d={`M0,-8.5V${n(tipY)}`} stroke={outline} strokeWidth="1.2" />
            <path d={`M0,-8.5V${n(sleeveY)}`} stroke={outline} strokeWidth="2.8" />
            <path d={jaws} fill="none" stroke={accent} strokeWidth="1.5" strokeLinejoin="miter" />
            {holding && (
              <rect x="-1.3" y={n(tipY - 2.9)} width="2.6" height="2.6" fill={loadColor ?? accent} />
            )}
          </>
        )}
        <g transform={sway ? `translate(${n2(sway)} 0)` : undefined}>
          <path d={STRIDER_CHASSIS} {...body} strokeLinejoin="miter" strokeWidth="1.5" />
          <rect x="-3.8" y="-7.6" width="7.6" height="2.4" fill={accent} />
          <path d="M-6,-2.4H6" stroke={outline} strokeWidth="0.9" opacity="0.5" />
          <rect x="-3.4" y="0.2" width="6.8" height="6.8" fill={DARK} opacity="0.65" />
          {filled > 0 && (
            <rect
              x="-3.4"
              y={n2(7 - 6.8 * filled)}
              width="6.8"
              height={n2(6.8 * filled)}
              fill={loadColor ?? accent}
            />
          )}
          <rect x="-3.4" y="0.2" width="6.8" height="6.8" fill="none" stroke={accent} strokeWidth="0.9" />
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
