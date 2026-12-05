import { memo } from "react";
import type { VisibleResourceKey } from "@/game/types";
import { ease } from "@/lib/enemyMotion";

/** Light, body, shadow and outline of one material. */
export type NodeTone = { lite: string; mid: string; shade: string; out: string };
export const NODE_TONE: Record<VisibleResourceKey, NodeTone> = {
  ore: { lite: "#c3ccd6", mid: "#8a95a3", shade: "#566170", out: "#dde4ec" },
  gold: { lite: "#ffe58a", mid: "#f5b72a", shade: "#b3761a", out: "#fff1b8" },
  gems: { lite: "#9df7e4", mid: "#35d3b6", shade: "#0f8572", out: "#ecfffb" },
  energy: { lite: "#c9ffd5", mid: "#57e879", shade: "#1f9a48", out: "#e2ffe8" },
};
/** A node the blight has taken: the same shapes in purple. */
export const NODE_BLIGHT: NodeTone = { lite: "#e6ccff", mid: "#b06cf0", shade: "#6b2fa8", out: "#f3e3ff" };
const ROCK: NodeTone = { lite: "#465468", mid: "#2e394a", shade: "#1c2431", out: "#7f8da3" };
const PIT = "#121924";

/** How many separate pieces each kind is drawn from. They go one by one as the node is mined. */
export const NODE_PIECES: Record<VisibleResourceKey, number> = { ore: 5, gold: 6, gems: 8, energy: 5 };
const MIN_PIECES: Record<VisibleResourceKey, number> = { ore: 1, gold: 1, gems: 2, energy: 1 };
/** Pieces still standing with `left` (0 to 1) of the node unmined. */
export const nodePieces = (kind: VisibleResourceKey, left: number) =>
  Math.min(NODE_PIECES[kind], Math.max(MIN_PIECES[kind], Math.ceil(left * NODE_PIECES[kind] - 1e-6)));

type Pt = readonly [number, number];
const TAU = 2 * Math.PI;
const n = (value: number) => Math.round(value * 10) / 10;
const n2 = (value: number) => Math.round(value * 100) / 100;
const frac = (value: number) => value - Math.floor(value);
const pts = (list: readonly Pt[]) => list.map(([x, y]) => `${n(x)},${n(y)}`).join(" ");
const turn = ([x, y]: Pt, a: number): Pt => [
  x * Math.cos(a) - y * Math.sin(a),
  x * Math.sin(a) + y * Math.cos(a),
];
/** How squarely an outward direction faces the light, which sits top left: 1 is lit, -1 is in shadow. */
const lit = (x: number, y: number) => (-x - y) / (Math.hypot(x, y) * Math.SQRT2 || 1);
const byLight = (tone: NodeTone, d: number) => (d > 0.4 ? tone.lite : d < -0.4 ? tone.shade : tone.mid);

/** Small repeatable random stream, so a node keeps its shape from frame to frame. */
function stream(seed: number) {
  let a = (Math.floor(seed) * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One flat shape of a node. `rank` is the piece it belongs to: it is drawn while rank < pieces left. */
type Op = { points: string; fill: string; stroke?: string; sw?: number; open?: boolean; rank: number };
type Crack = { line: Pt[]; length: number; end: Pt };
type Layout = { ops: Op[]; glints: { x: number; y: number; rank: number }[]; cracks: Crack[] };

function blob(rnd: () => number, cx: number, cy: number, r: number, count = 7, jitter = 0.22): Pt[] {
  const a0 = rnd() * TAU;
  return Array.from({ length: count }, (_, i) => {
    const reach = r * (1 - jitter + rnd() * jitter * 2);
    return [
      cx + Math.cos(a0 + (i * TAU) / count) * reach,
      cy + Math.sin(a0 + (i * TAU) / count) * reach,
    ] as const;
  });
}

/** A faceted boulder seen from above: lit top left, shaded bottom right, outline last. */
function rock(
  ops: Op[],
  rnd: () => number,
  cx: number,
  cy: number,
  r: number,
  tone: NodeTone,
  rank: number,
  sw = 1.3
) {
  const edge = blob(rnd, cx, cy, r);
  const peak: Pt = [cx - r * 0.12, cy - r * 0.15];
  ops.push({ points: pts(edge), fill: tone.mid, rank });
  edge.forEach((a, i) => {
    const b = edge[(i + 1) % edge.length];
    const d = lit((a[0] + b[0]) / 2 - cx, (a[1] + b[1]) / 2 - cy);
    ops.push({ points: pts([a, b, peak]), fill: byLight(tone, d), rank });
  });
  ops.push({ points: pts(edge), fill: "none", stroke: tone.out, sw, rank });
}

/** A gold nugget: a squat diamond with a lit and a shaded corner. */
function nugget(ops: Op[], cx: number, cy: number, r: number, rot: number, tone: NodeTone, rank: number) {
  const edge: Pt[] = [0, 1, 2, 3].map((i) => {
    const reach = r * (i % 2 === 0 ? 1 : 0.72);
    return [cx + Math.cos(rot + (i * TAU) / 4) * reach, cy + Math.sin(rot + (i * TAU) / 4) * reach] as const;
  });
  ops.push({ points: pts(edge), fill: tone.mid, rank });
  [0, 1, 2, 3].forEach((i) => {
    const a = edge[i];
    const b = edge[(i + 1) % 4];
    const d = lit((a[0] + b[0]) / 2 - cx, (a[1] + b[1]) / 2 - cy);
    if (Math.abs(d) > 0.4) ops.push({ points: pts([a, b, [cx, cy]]), fill: byLight(tone, d), rank });
  });
  ops.push({ points: pts(edge), fill: "none", stroke: tone.out, sw: 0.9, rank });
}

/**
 * A crystal lying flat, growing from bx,by along `angle`: a long prism with an
 * off-centre ridge and a pointed end, so it has two long faces and two tip faces.
 */
function crystal(
  ops: Op[],
  bx: number,
  by: number,
  angle: number,
  length: number,
  half: number,
  tone: NodeTone,
  rank: number,
  sw = 1
) {
  const at = (u: number, v: number): Pt => [
    bx + Math.cos(angle) * u - Math.sin(angle) * v,
    by + Math.sin(angle) * u + Math.cos(angle) * v,
  ];
  // The left face looks toward (sin, -cos): it is the wide, lit one when that faces the light.
  const leftLit = lit(Math.sin(angle), -Math.cos(angle)) > 0;
  const ridge = half * (leftLit ? 0.35 : -0.35);
  const shoulder = length * 0.74;
  const baseL = at(0, -half);
  const baseR = at(0, half);
  const shL = at(shoulder, -half);
  const shR = at(shoulder, half);
  const ridge0 = at(0, ridge);
  const ridge1 = at(shoulder, ridge);
  const tip = at(length, ridge * 0.5);
  ops.push({ points: pts([baseL, shL, ridge1, ridge0]), fill: leftLit ? tone.lite : tone.shade, rank });
  ops.push({ points: pts([ridge0, ridge1, shR, baseR]), fill: leftLit ? tone.mid : tone.lite, rank });
  ops.push({ points: pts([shL, tip, ridge1]), fill: leftLit ? tone.out : tone.mid, rank });
  ops.push({ points: pts([ridge1, tip, shR]), fill: leftLit ? tone.shade : tone.out, rank });
  ops.push({ points: pts([baseL, shL, tip, shR, baseR]), fill: "none", stroke: tone.out, sw, rank });
}

const ORE_SPOTS = [
  [-0.42, -0.3, 0.5],
  [0.4, -0.36, 0.44],
  [0.48, 0.34, 0.46],
  [-0.36, 0.42, 0.48],
  [0.02, 0.02, 0.6],
] as const;
const GOLD_SPOTS = [
  [0.04, 0, 0.36, 0.2],
  [-0.4, -0.34, 0.26, 0.3],
  [0.46, 0.22, 0.26, 0.6],
  [-0.3, 0.42, 0.24, 1.3],
  [0.34, -0.4, 0.22, 1.0],
  [-0.62, 0.06, 0.16, 0.8],
] as const;
/**
 * The gem cluster: six crystals fan up out of the rock, tallest in the middle, and two short ones
 * stand in front. Lean from straight up (radians), length and half width (in node radii).
 */
const GEM_FAN = [
  [-1.12, 0.6, 0.1],
  [1.2, 0.5, 0.09],
  [-0.62, 0.92, 0.125],
  [0.72, 0.8, 0.115],
  [0.26, 1.08, 0.14],
  [-0.16, 1.3, 0.155],
] as const;
const GEM_FRONT = [
  [-0.4, 0.46, 0.085, -0.2],
  [0.5, 0.4, 0.08, 0.24],
] as const;

function build(kind: VisibleResourceKey, s: number, seed: number, tone: NodeTone): Layout {
  const rnd = stream(seed * 4 + (kind === "ore" ? 0 : kind === "gold" ? 1 : kind === "gems" ? 2 : 3));
  const ops: Op[] = [];
  const glints: Layout["glints"] = [];
  const cracks: Crack[] = [];
  const spin = rnd() * TAU;

  if (kind === "ore") {
    // The outer boulders go first; the big one in the middle is drawn last and is the last to go.
    ORE_SPOTS.forEach(([x, y, r], i) => {
      const [px, py] = i < 4 ? turn([x * s, y * s], spin) : [x * s, y * s];
      rock(ops, rnd, px, py, r * s, tone, 4 - i);
    });
  } else if (kind === "gold") {
    rock(ops, rnd, 0, 0, s * 0.92, ROCK, -1);
    GOLD_SPOTS.forEach(([x, y, r, rot], rank) => {
      const [px, py] = turn([x * s, y * s], spin);
      nugget(ops, px, py, r * s, rot + spin, tone, rank);
      glints.push({ x: px - r * s * 0.3, y: py - r * s * 0.3, rank });
    });
  } else if (kind === "gems") {
    // Each node leans its own way and may be mirrored, so no two clusters match.
    const lean = (rnd() - 0.5) * 0.5;
    const flip = rnd() < 0.5 ? -1 : 1;
    rock(ops, rnd, 0, s * 0.44, s * 0.52, ROCK, -1);
    // The tallest crystals are worth the most and are mined off first.
    const order = [...GEM_FAN.map((c) => c[1]), ...GEM_FRONT.map((c) => c[1])].sort((a, b) => a - b);
    GEM_FAN.forEach(([tilt, reach, half]) => {
      const angle = -Math.PI / 2 + tilt * flip + lean + (rnd() - 0.5) * 0.12;
      const length = reach * s * (0.94 + rnd() * 0.12);
      const bx = Math.sin(tilt * flip) * s * 0.2;
      const by = s * 0.36;
      const rank = order.indexOf(reach);
      crystal(ops, bx, by, angle, length, half * s, tone, rank);
      if (reach > 0.7)
        glints.push({ x: bx + Math.cos(angle) * length * 0.8, y: by + Math.sin(angle) * length * 0.8, rank });
    });
    GEM_FRONT.forEach(([tilt, reach, half, x]) => {
      const angle = -Math.PI / 2 + tilt * flip + lean;
      crystal(ops, x * flip * s, s * 0.52, angle, reach * s, half * s, tone, order.indexOf(reach), 0.9);
    });
    // A lip of rock in front, so the crystals grow out of it instead of lying on it.
    rock(ops, rnd, 0, s * 0.7, s * 0.3, ROCK, -1, 1.1);
  } else {
    // Energy: a dark shell split into plates by five cracks. The lit core and the charge running
    // down the cracks are drawn by NodeFx; here are the plates, the crack beds and the outline.
    const rim = blob(rnd, 0, 0, s * 0.95, 10, 0.1);
    const lines = [0, 2, 4, 6, 8].map((i) => {
      const [x, y] = rim[i];
      const bend: Pt = [x * 0.52 + (rnd() - 0.5) * s * 0.26, y * 0.52 + (rnd() - 0.5) * s * 0.26];
      return [[0, 0], bend, [x * 0.97, y * 0.97]] as Pt[];
    });
    lines.forEach((line, i) => {
      const next = lines[(i + 1) % 5];
      const plate = [...line, rim[i * 2], rim[i * 2 + 1], rim[(i * 2 + 2) % 10], next[2], next[1]];
      const d = lit(rim[i * 2 + 1][0], rim[i * 2 + 1][1]);
      ops.push({ points: pts(plate), fill: byLight(ROCK, d), rank: -1 });
    });
    const width = Math.max(1.6, s * 0.075);
    lines.forEach((line, rank) => {
      // A live crack shows its charge; once that share of the node is mined it goes dark.
      ops.push({ points: pts(line), fill: "none", stroke: PIT, sw: width + 1.2, open: true, rank: -1 });
      ops.push({ points: pts(line), fill: "none", stroke: tone.shade, sw: width, open: true, rank });
      const length =
        Math.hypot(line[1][0], line[1][1]) + Math.hypot(line[2][0] - line[1][0], line[2][1] - line[1][1]);
      cracks.push({ line, length, end: line[2] });
    });
    ops.push({ points: pts(rim), fill: "none", stroke: ROCK.out, sw: 1.4, rank: -1 });
  }
  return { ops, glints, cracks };
}

const layouts = new Map<string, Layout>();
/** The shapes of one node. Built once per look and kept, as nodes never change shape while they stand. */
function layoutOf(kind: VisibleResourceKey, size: number, seed: number, blighted: boolean): Layout {
  const key = `${kind}/${n(size)}/${seed}/${blighted ? 1 : 0}`;
  let layout = layouts.get(key);
  if (!layout) {
    if (layouts.size > 240) layouts.clear();
    layout = build(kind, size, seed, blighted ? NODE_BLIGHT : NODE_TONE[kind]);
    layouts.set(key, layout);
  }
  return layout;
}

export type NodeBodyProps = {
  kind: VisibleResourceKey;
  /** The node's radius on the field. */
  size: number;
  /** Any whole number that stays with the node: it picks the shape. */
  seed: number;
  /** Pieces still standing, from nodePieces. */
  pieces: number;
  blighted: boolean;
};

/**
 * The part of a node that never moves, drawn around 0,0: an outcrop of the
 * resource itself. Ore is a pile of boulders, gold is nuggets in dark rock,
 * gems are a crystal cluster and energy is a cracked shell. Pieces drop out as
 * it is mined. Flat fills and strokes only, every outline drawn last.
 */
export const NodeBody = memo(function NodeBody({ kind, size, seed, pieces, blighted }: NodeBodyProps) {
  const { ops } = layoutOf(kind, size, seed, blighted);
  return (
    <>
      {ops.map((op, i) =>
        op.rank >= pieces ? null : op.open ? (
          <polyline
            key={i}
            points={op.points}
            fill="none"
            stroke={op.stroke}
            strokeWidth={op.sw}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ) : (
          <polygon
            key={i}
            points={op.points}
            fill={op.fill}
            stroke={op.stroke}
            strokeWidth={op.sw}
            strokeLinejoin="round"
          />
        )
      )}
    </>
  );
});

/** Ticks from one core stroke to the next. */
export const ENERGY_BEAT = 64;
const WIND = 10;
const RUN = 13;
/**
 * The energy core's swell through one beat, 0 at rest: it draws in a little,
 * is let go like a spring and swells past 1, then sinks back to rest. It never
 * turns, it only breathes out with each stroke.
 */
export const corePulse = (at: number) => {
  if (at < WIND) return -0.25 * ease(at / WIND);
  const x = at - WIND;
  const sprung = 1 - 1.25 * Math.exp(-0.45 * x) * (Math.cos(0.6 * x) + 0.75 * Math.sin(0.6 * x));
  return sprung * (1 - ease((x - 5) / 34));
};
/** The loose chips' drift for the same beat, -1 pulled in to 1 thrown out: drawn in on the wind, then swinging to rest. */
export const chipSwing = (at: number) => {
  if (at < WIND) return -ease(at / WIND);
  const x = at - WIND;
  return -Math.exp(-0.11 * x) * (Math.cos(0.42 * x) + 0.262 * Math.sin(0.42 * x));
};

const star = (r: number) => {
  const k = r * 0.24;
  return `M0,${n(-r)}L${n(k)},${n(-k)}L${n(r)},0L${n(k)},${n(k)}L0,${n(r)}L${n(-k)},${n(k)}L${n(-r)},0L${n(-k)},${n(-k)}Z`;
};
const hexagon = (r: number, rot: number) =>
  pts(
    Array.from(
      { length: 6 },
      (_, i) => [Math.cos(rot + (i * TAU) / 6) * r, Math.sin(rot + (i * TAU) / 6) * r] as const
    )
  );

export type NodeFxProps = NodeBodyProps & {
  /** Frame clock in ticks. */
  t: number;
  still: boolean;
};

/**
 * The moving part of a node, drawn over NodeBody around 0,0. Gold and gems
 * catch the light now and then. Energy is alive: the core draws in and swells,
 * that stroke sends a charge racing down each live crack, the
 * charge sparks off the rim, loose chips of shell are drawn in and thrown out,
 * and between strokes a stray arc jumps from crack to crack.
 */
export function NodeFx({ kind, size: s, seed, pieces, blighted, t, still }: NodeFxProps) {
  const tone = blighted ? NODE_BLIGHT : NODE_TONE[kind];
  const { glints, cracks } = layoutOf(kind, s, seed, blighted);

  if (kind !== "energy") {
    if (still || kind === "ore") return null;
    const live = glints.filter((glint) => glint.rank < pieces);
    if (live.length === 0) return null;
    // One glint at a time, each on a different piece, with a long dark gap between.
    const beat = 96 + (seed % 5) * 14;
    const round = Math.floor((t + seed * 37) / beat);
    const at = frac((t + seed * 37) / beat) * beat;
    if (at > 20) return null;
    const spot = live[Math.abs(round * 7 + seed) % live.length];
    const grow = ease(at / 7) * (1 - ease((at - 9) / 11));
    return (
      <path
        d={star(Math.max(3.5, s * 0.2))}
        fill="#ffffff"
        transform={`translate(${n(spot.x)} ${n(spot.y)}) rotate(${n(at * 4.5)}) scale(${n2(grow)})`}
      />
    );
  }

  const coreR = s * (0.15 + 0.034 * pieces);
  const beats = (t + seed * 23) / ENERGY_BEAT;
  const round = Math.floor(beats);
  const at = still ? ENERGY_BEAT - 1 : frac(beats) * ENERGY_BEAT;
  const pulse = still ? 0 : corePulse(at);
  const width = Math.max(1.6, s * 0.075);
  const liveCracks = cracks.slice(0, pieces);
  const swing = still ? 0 : chipSwing(at);
  const rnd = stream(seed * 9 + 5);
  const chipBase = rnd() * TAU;

  return (
    <>
      {!still &&
        liveCracks.map((crack, i) => {
          const since = at - WIND - i * 1.6;
          if (since < 0) return null;
          const along = 1 - Math.pow(1 - Math.min(1, since / RUN), 3);
          const packet = crack.length * 0.34;
          const head = along * (crack.length + packet);
          const after = Math.max(0, 1 - since / 44);
          return (
            <g key={`run-${i}`}>
              {after > 0 && (
                <polyline
                  points={pts(crack.line)}
                  fill="none"
                  stroke={tone.mid}
                  strokeWidth={width}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  opacity={n2(after)}
                />
              )}
              {since < RUN && (
                <polyline
                  points={pts(crack.line)}
                  fill="none"
                  stroke={tone.out}
                  strokeWidth={width}
                  strokeLinejoin="round"
                  strokeDasharray={`${n(packet)} ${n(crack.length * 3)}`}
                  strokeDashoffset={n(packet - head)}
                />
              )}
            </g>
          );
        })}

      {/* The core: a faceted hexagon that swells with each stroke, in a fixed collar. */}
      <polygon points={hexagon(coreR * 1.32, Math.PI / 6)} fill={PIT} stroke={tone.shade} strokeWidth="1.2" />
      <g transform={`scale(${n2(1 + 0.2 * pulse)})`}>
        <polygon points={hexagon(coreR, 0)} fill={tone.mid} />
        {[0, 2, 4].map((i) => (
          <polygon
            key={i}
            points={`0,0 ${hexagon(coreR, 0).split(" ")[i]} ${hexagon(coreR, 0).split(" ")[i + 1]}`}
            fill={tone.lite}
          />
        ))}
        <polygon points={hexagon(coreR * (0.42 + 0.3 * Math.max(0, pulse)), Math.PI / 6)} fill={tone.out} />
        <polygon
          points={hexagon(coreR, 0)}
          fill="none"
          stroke={tone.out}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      </g>

      {/* Sparks where each charge reaches the rim. */}
      {!still &&
        liveCracks.map((crack, i) => {
          const since = at - WIND - i * 1.6 - RUN * 0.8;
          if (since < 0 || since > 12) return null;
          const [ex, ey] = crack.end;
          const out = Math.atan2(ey, ex);
          const grow = ease(since / 3) * (1 - ease((since - 3) / 9));
          const fly = s * 0.42 * (1 - Math.pow(1 - since / 12, 2));
          return (
            <g key={`spark-${i}`}>
              <path
                d={star(Math.max(3, s * 0.2))}
                fill={tone.out}
                transform={`translate(${n(ex)} ${n(ey)}) rotate(${n(since * 7)}) scale(${n2(grow)})`}
              />
              {[-0.55, 0.5].map((off) => {
                const a = out + off;
                const tail = Math.max(0, fly - s * 0.12 * (1 - since / 12));
                return (
                  <path
                    key={off}
                    d={`M${n(ex + Math.cos(a) * tail)},${n(ey + Math.sin(a) * tail)}L${n(ex + Math.cos(a) * fly)},${n(ey + Math.sin(a) * fly)}`}
                    stroke={tone.lite}
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    opacity={n2(1 - since / 12)}
                  />
                );
              })}
            </g>
          );
        })}

      {/* A stray arc between two neighbouring cracks, a few frames long, redrawn as it crackles. */}
      {!still &&
        liveCracks.length > 1 &&
        at > 40 &&
        at < 47 &&
        (() => {
          const i = Math.abs(round * 3 + seed) % liveCracks.length;
          const a = liveCracks[i].end;
          const b = liveCracks[(i + 1) % liveCracks.length].end;
          const jag = stream(seed + round * 31 + Math.floor(at / 2) * 7);
          const mid = [0.14, 0.3, 0.44, 0.58, 0.72, 0.86].map((u, k) => {
            const x = a[0] + (b[0] - a[0]) * u;
            const y = a[1] + (b[1] - a[1]) * u;
            const push = (k % 2 === 0 ? 1.04 : 1.16) + jag() * 0.1;
            const reach = Math.max(Math.hypot(x, y), s * 0.93) * push;
            const ang = Math.atan2(y, x) + (jag() - 0.5) * 0.12;
            return [Math.cos(ang) * reach, Math.sin(ang) * reach] as const;
          });
          return (
            <polyline
              points={pts([a, ...mid, b])}
              fill="none"
              stroke={tone.out}
              strokeWidth="1"
              strokeLinejoin="miter"
              strokeLinecap="round"
            />
          );
        })()}

      {/* Three chips of shell hang off the upper side, held there by the charge. */}
      {[0, 1, 2].map((i) => {
        const a = -Math.PI / 2 + (i - 1) * 1.15 + (frac(chipBase + i * 0.37) - 0.5) * 0.5;
        const reach = s * (1.2 + 0.09 * swing * (1 - i * 0.2)) + i * 1.5;
        const r = Math.max(2.2, s * (0.1 - i * 0.015));
        const roll = still ? i * 40 : i * 40 + t * (0.5 + i * 0.2) + swing * 25;
        return (
          <polygon
            key={`chip-${i}`}
            points={pts([
              [-r, -r * 0.4],
              [r * 0.5, -r],
              [r, r * 0.9],
            ])}
            fill={ROCK.lite}
            stroke={ROCK.out}
            strokeWidth="1"
            strokeLinejoin="round"
            transform={`translate(${n(Math.cos(a) * reach)} ${n(Math.sin(a) * reach)}) rotate(${n(roll)})`}
          />
        );
      })}
    </>
  );
}
