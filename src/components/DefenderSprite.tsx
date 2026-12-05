import { ease } from "@/lib/enemyMotion";
import { gemFacet, recoilAt, slamAt } from "@/lib/defenderMotion";

const DARK = "#0b0f17";
/** Fixed parts that sit on the ground: pads, feet. */
const PAD = "#0f2740";

const n = (value: number) => Math.round(value * 10) / 10;
const n2 = (value: number) => Math.round(value * 100) / 100;
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const frac = (value: number) => value - Math.floor(value);
const TAU = 2 * Math.PI;
const ring = (count: number, r: number, turn = 0) =>
  Array.from({ length: count }, (_, i) => {
    const a = turn + (i * TAU) / count;
    return `${n(r * Math.cos(a))},${n(r * Math.sin(a))}`;
  }).join(" ");

const TURRET_PAD = ring(8, 15, Math.PI / 8);

/** The scout's dish: a short arc just outside its pods. */
const SCOUT_DISH = `M${n(-13 * Math.sin(0.5))},${n(-13 * Math.cos(0.5))}A13,13 0 0 1 ${n(13 * Math.sin(0.5))},${n(-13 * Math.cos(0.5))}`;

type Paint = { hull: string; outline: string; accent: string };

export type TurretBodyProps = Paint & {
  /** Where the guns point, in degrees, 0 being up. */
  aim: number;
  /** Ticks since it last fired. Pass a big number when it has not. */
  sinceShot: number;
  t: number;
  still: boolean;
};

/**
 * Twin gun turret, drawn around 0,0. The pad stays put and the head turns to
 * `aim`. Each shot kicks the two barrels back one after the other and rocks
 * the head. Flat fills and strokes only.
 */
export function TurretBody({ hull, outline, accent, aim, sinceShot, t, still }: TurretBodyProps) {
  const kicks = [still ? 0 : recoilAt(sinceShot), still ? 0 : recoilAt(sinceShot - 2.5)];
  const rock = 0.9 * Math.max(kicks[0], kicks[1]);
  const sweep = still ? -Math.PI / 2 : t * 0.035;
  return (
    <>
      <polygon points={TURRET_PAD} fill={PAD} stroke={outline} strokeWidth="1.5" strokeLinejoin="round" />
      <path
        d={`M${n(10.6 * Math.cos(sweep))},${n(10.6 * Math.sin(sweep))}L${n(13 * Math.cos(sweep))},${n(13 * Math.sin(sweep))}`}
        stroke={accent}
        strokeWidth="1.6"
        opacity="0.8"
      />
      <g transform={`rotate(${n(aim)})`}>
        {[-1, 1].map((side, i) => {
          const since = sinceShot - i * 2.5;
          const flash = !still && since >= 0 && since < 3 ? 1 - since / 3 : 0;
          return (
            <g key={side}>
              <rect
                x={n(3 * side - 1.3)}
                y={n2(-21 + 3.4 * kicks[i])}
                width="2.6"
                height="15"
                rx="1"
                fill={accent}
              />
              {flash > 0 && (
                <path
                  d={`M${n(3 * side - 1.7)},-21.6L${3 * side},${n(-22 - 4.5 * flash)}L${n(3 * side + 1.7)},-21.6Z`}
                  fill="#ffffff"
                  opacity={n2(flash)}
                />
              )}
            </g>
          );
        })}
        <g transform={rock ? `translate(0 ${n2(rock)})` : undefined}>
          <rect x="-5.4" y="-10.4" width="10.8" height="3" rx="1" fill={outline} />
          <circle r="8" fill={hull} stroke={outline} strokeWidth="1.5" />
          <circle r="2.6" fill={accent} />
        </g>
      </g>
    </>
  );
}

export type ScoutBodyProps = Paint & {
  /** 0 patrolling to 1 locked onto something. Ease it before passing it in. */
  alert: number;
  t: number;
  still: boolean;
};

/**
 * Lantern scout, drawn around 0,0 and facing up. Its search cone swings from
 * side to side and sonar arcs travel out along it, while a dish circles its
 * rim like a radar. Locked on, the cone narrows, the pings speed up and the
 * dish swings round to the front.
 */
export function ScoutBody({ hull, outline, accent, alert, t, still }: ScoutBodyProps) {
  const loose = 1 - alert;
  // Two waves that never line up, so the sweep does not read as a metronome.
  const wander = still ? 0 : (Math.sin(t * 0.045) + 0.45 * Math.sin(t * 0.103 + 1.3)) / 1.45;
  const sweep = 24 * wander * loose;
  const half = 9.5 - 4.5 * alert;
  const far = 22 + 6 * alert;
  const spread = Math.atan2(half, far);
  const period = 46 - 26 * alert;
  const pings = still
    ? ""
    : [0, 1, 2]
        .map((i) => {
          const u = frac(t / period + i / 3);
          const r = 9 + (far - 10) * u;
          return `M${n(-r * Math.sin(spread))},${n(-r * Math.cos(spread))}A${n(r)},${n(r)} 0 0 1 ${n(r * Math.sin(spread))},${n(-r * Math.cos(spread))}`;
        })
        .join("");
  // The dish rides round the rim like a radar. Locked on, it swings to the front and holds there.
  const orbit = still ? 180 : (t * 3.1 + 14 * Math.sin(t * 0.05)) % 360;
  const dish = orbit + (((540 - orbit) % 360) - 180) * alert;
  return (
    <>
      <g transform={sweep ? `rotate(${n(sweep)})` : undefined}>
        <path d={`M0,-3L${n(-half)},${n(-far)}H${n(half)}Z`} fill={accent} opacity={n2(0.14 + 0.1 * alert)} />
        {pings && (
          <path d={pings} fill="none" stroke={accent} strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
        )}
      </g>
      <g transform={`rotate(${n(dish)})`}>
        <path d="M0,-7.5V-12.2" stroke={outline} strokeWidth="1.4" />
        <path d={SCOUT_DISH} fill="none" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
      </g>
      {[-1, 1].map((side) => (
        <rect
          key={side}
          x={side < 0 ? -10.6 : 7.4}
          y="-2"
          width="3.2"
          height="6"
          rx="1.2"
          fill={PAD}
          stroke={outline}
          strokeWidth="1"
        />
      ))}
      <circle r="8" fill={hull} stroke={outline} strokeWidth="1.5" />
      <circle cy="-1" r="4.2" fill={accent} />
      <circle
        cx={n2(1.5 * Math.sin((sweep * Math.PI) / 180) * 2.2)}
        cy="-2"
        r={n2(1.7 - 0.6 * alert)}
        fill={DARK}
      />
    </>
  );
}

/** The four colours a sentinel is cut from. */
export type GemPaint = { lite: string; mid: string; shade: string; edge: string };
export const SENTINEL_PAINT: GemPaint = {
  lite: "#fde68a",
  mid: "#fbbf24",
  shade: "#b45309",
  edge: "#f59e0b",
};

const GEM = { hh: 13, hw: 9.5 };
/** Each facet: its two outer corners, and which way it faces. */
const GEM_FACETS = [
  { points: `0,${-GEM.hh} ${-GEM.hw},0 0,0`, nx: -GEM.hh, ny: -GEM.hw },
  { points: `0,${-GEM.hh} ${GEM.hw},0 0,0`, nx: GEM.hh, ny: -GEM.hw },
  { points: `0,${GEM.hh} ${-GEM.hw},0 0,0`, nx: -GEM.hh, ny: GEM.hw },
  { points: `0,${GEM.hh} ${GEM.hw},0 0,0`, nx: GEM.hh, ny: GEM.hw },
] as const;

export type SentinelBodyProps = {
  paint: GemPaint;
  /** The rotation the caller draws it at, so the facets can keep catching the same light. */
  deg: number;
  /** Ticks since it last struck. Pass a big number when it has not. */
  sinceStrike: number;
  /** 0 holding position to 1 charging at something. Ease it before passing it in. */
  rush: number;
  t: number;
  still: boolean;
};

/**
 * Sentinel: one heavy cut gem, drawn around 0,0 and facing up. The light stays
 * where it is, so its facets change as it turns. A strike is a pull back, a
 * slam forward and a settle, with the leading edges lit for a moment.
 */
export function SentinelBody({ paint, deg, sinceStrike, rush, t, still }: SentinelBodyProps) {
  const slam = still ? 0 : slamAt(sinceStrike);
  const lit = !still && sinceStrike >= 4 && sinceStrike < 12 ? 1 - (sinceStrike - 4) / 8 : 0;
  const core = still ? 0 : (t * 1.1) % 360;
  return (
    <>
      {rush > 0.02 && (
        <path
          d={`M-4.2,9v${n(7 * rush)}M4.2,9v${n(7 * rush)}M0,13.5v${n(9 * rush)}`}
          stroke={paint.mid}
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity={n2(0.6 * rush)}
        />
      )}
      <g transform={slam ? `translate(0 ${n2(-slam)})` : undefined}>
        {GEM_FACETS.map((facet) => (
          <polygon key={facet.points} points={facet.points} fill={gemFacet(facet.nx, facet.ny, deg, paint)} />
        ))}
        <polygon
          points={`0,${-GEM.hh} ${GEM.hw},0 0,${GEM.hh} ${-GEM.hw},0`}
          fill="none"
          stroke={paint.edge}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <polygon
          points="0,-5 3.6,0 0,5 -3.6,0"
          fill={paint.lite}
          stroke={paint.edge}
          strokeWidth="0.8"
          transform={core ? `rotate(${n(core)})` : undefined}
        />
        {lit > 0 && (
          <path
            d={`M${-GEM.hw},0L0,${-GEM.hh}L${GEM.hw},0`}
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity={n2(0.9 * lit)}
          />
        )}
      </g>
    </>
  );
}

export type SiloBodyProps = Paint & {
  /** Where its target is, in degrees, 0 being up. */
  aim: number;
  /** Ticks until it can fire again, and what that counts down from. */
  cooldown: number;
  interval: number;
  still: boolean;
};

/** Ticks before it is ready that a silo spends opening up, and ticks after a launch it spends closing. */
const SILO = { arm: 60, settle: 40 };
const DOOR_R = 7.2;

/**
 * Missile silo, drawn around 0,0. Everything is read off its cooldown: just
 * after a launch it vents and closes up, then it reloads (its marks light one
 * by one), and for the last stretch it opens and shows the next missile.
 */
export function SiloBody({ hull, outline, accent, aim, cooldown, interval, still }: SiloBodyProps) {
  const since = interval - cooldown;
  const arm = ease(1 - cooldown / SILO.arm);
  const reload = clamp01((since - SILO.settle) / Math.max(1, interval - SILO.settle - SILO.arm));
  const vent = !still && since < 14 ? since / 14 : -1;
  const lit = (i: number) => (reload >= (i + 1) / 4 ? 1 : 0.22);

  // Doors stay open a beat after the launch, then shut and settle.
  const shutting = ease((since - 14) / 16);
  const bounce = since > 30 && since < 38 ? 0.06 * Math.sin((Math.PI * (since - 30)) / 8) : 0;
  const open = cooldown <= SILO.arm ? ease(arm / 0.55) : since < SILO.settle ? 1 - shutting + bounce : 0;
  const off = Math.min(DOOR_R - 0.3, open * DOOR_R);
  const h = Math.sqrt(DOOR_R * DOOR_R - off * off);
  const nose = cooldown <= SILO.arm ? ease((arm - 0.35) / 0.65) : 0;
  return (
    <>
      <rect x="-13" y="-13" width="26" height="26" rx="3" fill={PAD} stroke={outline} strokeWidth="1.5" />
      {[
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([x, y], i) => (
        <path
          key={i}
          d={`M${9.5 * x},${5.5 * y}V${9.5 * y}H${5.5 * x}`}
          fill="none"
          stroke={accent}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={lit(i)}
        />
      ))}
      <g transform={`rotate(${n(aim)})`}>
        <circle r="8" fill={DARK} stroke={outline} strokeWidth="1.5" />
        {nose > 0 && <circle r={n2(1.2 + 2.6 * nose)} fill={accent} stroke="#ffd2a0" strokeWidth="0.8" />}
        {[-1, 1].map((side) => (
          <path
            key={side}
            d={`M${n2(side * off)},${n2(-h)}A${DOOR_R},${DOOR_R} 0 0 ${side > 0 ? 1 : 0} ${n2(side * off)},${n2(h)}Z`}
            fill={hull}
            stroke={outline}
            strokeWidth="1"
            strokeLinejoin="round"
          />
        ))}
        {vent >= 0 && (
          <circle
            r={n(8 + 9 * ease(vent))}
            fill="none"
            stroke={accent}
            strokeWidth="1.2"
            opacity={n2(0.6 * (1 - vent))}
          />
        )}
      </g>
    </>
  );
}

export type MissilePaint = { body: string; nose: string; fin: string; edge: string; flame: string };
export const MISSILE_PAINT: MissilePaint = {
  body: "#e8eef5",
  nose: "#ff9a3c",
  fin: "#1b446e",
  edge: "#9fe3ff",
  flame: "#ffb347",
};
/** The one the player caught: all gold. */
export const MISSILE_GOLD: MissilePaint = {
  body: "#ffd700",
  nose: "#ffec6e",
  fin: "#d9a400",
  edge: "#fff3b0",
  flame: "#ffe650",
};

/** Drawn at this fraction of the shape's own size, so it does not crowd the enemies it chases. */
const MISSILE_SCALE = 0.82;

export type MissileBodyProps = {
  paint: MissilePaint;
  /** Ticks since it left the silo. It comes up out of the hatch, so it starts small. */
  age: number;
  t: number;
  still: boolean;
};

/**
 * A silo missile, drawn around 0,0 and facing up. The flame changes length,
 * never brightness, puffs stream back along its wake, and a mark sliding
 * across the band shows it rolling.
 */
export function MissileBody({ paint, age, t, still }: MissileBodyProps) {
  const rise = MISSILE_SCALE * (still ? 1 : 0.55 + 0.45 * ease(age / 9));
  const burn = still ? 0.5 : (Math.sin(t * 1.9) + 0.6 * Math.sin(t * 4.3 + 1)) / 1.6;
  const flame = 6.5 + 2.6 * burn;
  const roll = still ? 0 : 1.5 * Math.sin(t * 0.45);
  const wake = still ? 0 : ease(age / 6);
  return (
    <g transform={`scale(${n2(rise)})`}>
      {wake > 0 && (
        <path
          d={`M0,${n(8 + flame)}V${n(8 + flame + 16 * wake)}`}
          stroke={paint.body}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray="0.1 4.2"
          strokeDashoffset={n(-t * 1.4)}
          opacity="0.45"
        />
      )}
      <path d={`M-1.9,6.8L0,${n(6.8 + flame)}L1.9,6.8Z`} fill={paint.flame} />
      <path d={`M-0.9,6.8L0,${n(6.8 + 0.5 * flame)}L0.9,6.8Z`} fill="#fff3d6" />
      {[-1, 1].map((side) => (
        <path
          key={side}
          d={`M${2 * side},1.6L${5.2 * side},7.4L${2 * side},6Z`}
          fill={paint.fin}
          stroke={paint.edge}
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
      ))}
      <rect x="-1.5" y="5.6" width="3" height="1.8" fill={DARK} />
      <path d="M-2.3,-4.6V6H2.3V-4.6Z" fill={paint.body} />
      <rect x="-2.3" y="-1.2" width="4.6" height="2.2" fill={paint.nose} />
      <path d={`M${n2(roll - 0.5)},-1.2v2.2`} stroke={DARK} strokeWidth="0.9" opacity="0.55" />
      <path
        d="M-2.3,-4.6Q-2.2,-8.6 0,-10.4Q2.2,-8.6 2.3,-4.6Z"
        fill={paint.nose}
        stroke="#ffd2a0"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
    </g>
  );
}
