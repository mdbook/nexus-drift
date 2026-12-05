/**
 * Small field effects: the tourist and lost drones, turret and zapper shots, tar splats.
 * Like `DefenderSprite`, every frame is read off the numbers passed in: no hooks, no state.
 * Flat fills and strokes only, fills first and the outline last.
 */

import { ARRIVE, FLASH_END, MUZZLE, boltShape, easeOut, n, rand, slugAt } from "@/lib/fieldEffectMath";

const TAU = 2 * Math.PI;

// ---- tourist drone -------------------------------------------------------------------------

const TOURIST = {
  body: "#f5b72a",
  rim: "#fff1b8",
  fin: "#c98a12",
  glass: "#0f2740",
  pane: "#ffdf9a",
  cam: "#27313f",
};

export type TouristBodyProps = {
  /** Mid squish (just spotted): the camera lens flashes white. */
  squished: boolean;
};

/** A sightseeing pod facing +x, with a row of windows and a camera on its nose. */
export function TouristBody({ squished }: TouristBodyProps) {
  const { body, rim, fin, glass, pane, cam } = TOURIST;
  return (
    <>
      <path
        d="M-9,-2.2L-12.5,-5.5L-12.5,5.5L-9,2.2Z"
        fill={fin}
        stroke={rim}
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <rect x="9" y="-2.6" width="5" height="5.2" rx="0.8" fill={cam} />
      <ellipse rx="9.5" ry="6.6" fill={body} />
      <path d="M-5.5,-4.2H3.5A4.4,4.2 0 0 1 3.5,4.2H-5.5A3,4.2 0 0 1 -5.5,-4.2Z" fill={glass} />
      {[-4.6, -1.4, 1.8].map((x) => (
        <rect key={x} x={x} y="-1.3" width="2.2" height="2.6" fill={pane} />
      ))}
      <ellipse rx="9.5" ry="6.6" fill="none" stroke={rim} strokeWidth="1.2" />
      <rect x="9" y="-2.6" width="5" height="5.2" rx="0.8" fill="none" stroke={rim} strokeWidth="0.9" />
      <circle
        cx="14.4"
        cy="0"
        r="1.9"
        fill={squished ? "#ffffff" : "#22f0ff"}
        stroke={glass}
        strokeWidth="0.7"
      />
    </>
  );
}

// ---- lost drone ----------------------------------------------------------------------------

const LOST = { hull: "#56616f", rim: "#b7c1cd", dark: "#1c2431" };
/** The saucer with a bite out of its rim at lower right. */
const LOST_HULL = "M0,-13A13,13 0 0 1 12.2,4.4L7.4,5.6L8.6,9.7A13,13 0 1 1 0,-13Z";
const LOST_LIGHTS = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4 + 0.39;
  return [n(Math.sin(a) * 10.4), n(-Math.cos(a) * 10.4)] as const;
});

export type LostDroneBodyProps = {
  /** The red light is on this frame (the field blinks it by tick). */
  lit: boolean;
};

/** A dented grey saucer with a dangling cable and a blinking red light. */
export function LostDroneBody({ lit }: LostDroneBodyProps) {
  const { hull, rim, dark } = LOST;
  return (
    <g transform="rotate(-24)">
      <path d="M-2.6,-12.5L0,-17.5L2.6,-12.5Z" fill={rim} />
      <path d={LOST_HULL} fill={hull} />
      {LOST_LIGHTS.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r="1.3" fill={dark} />
      ))}
      <circle r="4.2" fill={dark} />
      <path d="M-2.2,-2.2L2.2,2.2M2.2,-2.2L-2.2,2.2" stroke={rim} strokeWidth="1" strokeLinecap="round" />
      <path
        d="M-9.5,-6L-4.5,-3.5L-7,0.5"
        fill="none"
        stroke={dark}
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d={LOST_HULL} fill="none" stroke={rim} strokeWidth="1.5" strokeLinejoin="round" />
      <path
        d="M9.6,6.4Q14,9 13,13.5Q12.4,16 15.5,17.5"
        fill="none"
        stroke={rim}
        strokeWidth="1"
        strokeLinecap="round"
      />
      <rect
        x="-6.2"
        y="-11.8"
        width="4.4"
        height="4.4"
        fill={lit ? "#ff5a5a" : "#5a2b32"}
        stroke={dark}
        strokeWidth="0.7"
      />
    </g>
  );
}

// ---- turret shot ---------------------------------------------------------------------------

const STAR4 = (r: number, waist: number) =>
  `M0,${n(-r)}L${n(waist)},${n(-waist)}L${n(r)},0L${n(waist)},${n(waist)}L0,${n(r)}L${n(-waist)},${n(waist)}L${n(-r)},0L${n(-waist)},${n(-waist)}Z`;

export type TurretShotProps = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** 0 as it leaves the gun, 1 as the shot ends. */
  progress: number;
};

/** A turret slug with a short tail, a muzzle flash at the gun and a hit spark at the target. */
export function TurretShot({ x1, y1, x2, y2, progress }: TurretShotProps) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const deg = n((Math.atan2(dy, dx) * 180) / Math.PI);
  const start = Math.min(MUZZLE, len * 0.4);
  const run = Math.max(0, len - start);
  const at = slugAt(progress);
  const dist = start + run * at;
  const tail = Math.min(14, dist - start + 4 * at);
  const flash = progress < FLASH_END ? 1 - progress / FLASH_END : 0;
  const hit = progress >= ARRIVE ? (progress - ARRIVE) / (1 - ARRIVE) : -1;
  return (
    <g>
      {flash > 0 && (
        <g transform={`translate(${n(x1 + ux * start)} ${n(y1 + uy * start)}) rotate(${deg})`}>
          <path
            d={STAR4(n(3 + 6 * (1 - flash * flash)), 1.4)}
            fill="#ffdf9a"
            transform={`scale(${n(0.5 + 0.5 * flash)})`}
          />
        </g>
      )}
      {hit < 0 && (
        <g transform={`translate(${n(x1 + ux * dist)} ${n(y1 + uy * dist)}) rotate(${deg})`}>
          {tail > 1 && <path d={`M${n(-tail - 4)},0L-4,-1.4L-4,1.4Z`} fill="#6aa8c8" />}
          <rect x="-4" y="-1.9" width="8" height="3.8" rx="1.9" fill="#ffffff" />
        </g>
      )}
      {hit >= 0 && (
        <g transform={`translate(${n(x2)} ${n(y2)}) rotate(${deg + 45})`} opacity={n(1 - hit * hit)}>
          <path d={STAR4(n(5 + 6 * easeOut(hit * 2)), 2.2)} fill="#ffdf9a" />
        </g>
      )}
    </g>
  );
}

// ---- zapper bolt ---------------------------------------------------------------------------

const BOLT = { core: "#fde047", edge: "#7a5b00", hot: "#fffbe0" };
export type ZapperBoltProps = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  id: number;
  /** Ticks left and the full life. Fractions are fine, and make it smoother. */
  life: number;
  maxLife: number;
  /** Hold one shape (reduced motion). */
  still: boolean;
};

/**
 * A zapper's bolt: a jagged yellow channel that creeps out of the zapper,
 * writhes its way across, lands with one bright swell and drains into what it
 * hit. It moves a little on every frame and never swaps one shape for another.
 */
export function ZapperBolt({ x1, y1, x2, y2, id, life, maxLife, still }: ZapperBoltProps) {
  const age = still ? maxLife * 0.8 : Math.max(0, maxLife - life);
  const { main, forks, tip, reach, surge, drain } = boltShape(x1, y1, x2, y2, id, age, maxLife);
  const stroke = { fill: "none", strokeLinejoin: "miter" as const, strokeLinecap: "round" as const };
  const landed = reach >= 1;
  const star = landed ? Math.max(surge, 1 - drain) * (0.75 + 0.6 * surge) : 0.55 + 0.25 * Math.sin(age * 1.3);
  return (
    <g>
      {main && <path d={main} stroke={BOLT.edge} strokeWidth={n(3.8 + 2.6 * surge)} {...stroke} />}
      {forks.map((fork, i) => (
        <path key={i} d={fork} stroke={BOLT.core} strokeWidth="1.3" {...stroke} />
      ))}
      {main && <path d={main} stroke={BOLT.core} strokeWidth={n(2 + 1.8 * surge)} {...stroke} />}
      {main && <path d={main} stroke={BOLT.hot} strokeWidth={n(0.7 + 1.1 * surge)} {...stroke} />}
      {(main || landed) && star > 0.02 && (
        <path
          d={STAR4(6, 1.9)}
          fill={BOLT.hot}
          stroke={BOLT.core}
          strokeWidth="0.8"
          strokeLinejoin="round"
          transform={`translate(${n(tip[0])} ${n(tip[1])}) rotate(${n(age * 14)}) scale(${n(star * 100) / 100})`}
        />
      )}
    </g>
  );
}

// ---- tar patch -----------------------------------------------------------------------------

const TAR = { fill: "#3a2409", edge: "#c98a3a", sheen: "#6b4517" };
const LOBES = 12;

export type TarSplatProps = {
  id: number;
  /** The slow zone's radius; the splat covers it. */
  radius: number;
};

/** One flat brown splat with drips and a thin edge, the same for a given patch every frame. */
export function TarSplat({ id, radius }: TarSplatProps) {
  const pts = Array.from({ length: LOBES }, (_, i) => {
    const k = i % 2 ? 0.62 + 0.2 * rand(id, i) : 0.88 + 0.12 * rand(id, i);
    const a = (i * TAU) / LOBES + (rand(id, i + 30) - 0.5) * 0.2;
    return [Math.cos(a) * radius * k, Math.sin(a) * radius * k] as const;
  });
  const mid = (a: readonly [number, number], b: readonly [number, number]) =>
    `${n((a[0] + b[0]) / 2)},${n((a[1] + b[1]) / 2)}`;
  let d = `M${mid(pts[LOBES - 1], pts[0])}`;
  pts.forEach((p, i) => (d += `Q${n(p[0])},${n(p[1])} ${mid(p, pts[(i + 1) % LOBES])}`));
  const drips = [0, 1].map((j) => {
    const a = rand(id, 50 + j) * TAU;
    return [Math.cos(a) * radius * 1.1, Math.sin(a) * radius * 1.1, 2.2 + 1.4 * rand(id, 60 + j)] as const;
  });
  const r = radius;
  return (
    <>
      {drips.map(([x, y, rr]) => (
        <circle
          key={`${x}`}
          cx={n(x)}
          cy={n(y)}
          r={n(rr)}
          fill={TAR.fill}
          stroke={TAR.edge}
          strokeWidth="1.1"
        />
      ))}
      <path d={`${d}Z`} fill={TAR.fill} />
      <path
        d={`M${n(-r * 0.42)},${n(-r * 0.24)}Q${n(-r * 0.16)},${n(-r * 0.45)} ${n(r * 0.16)},${n(-r * 0.32)}`}
        fill="none"
        stroke={TAR.sheen}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d={`M${n(r * 0.2)},${n(r * 0.26)}Q${n(r * 0.4)},${n(r * 0.21)} ${n(r * 0.5)},${n(r * 0.05)}`}
        fill="none"
        stroke={TAR.sheen}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path d={`${d}Z`} fill="none" stroke={TAR.edge} strokeWidth="1.4" strokeLinejoin="round" />
    </>
  );
}
