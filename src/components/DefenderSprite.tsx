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

export type SiloLook = "hatch" | "rack" | "tower";

export type SiloBodyProps = Paint & {
  look: SiloLook;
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
export function SiloBody({ look, hull, outline, accent, aim, cooldown, interval, still }: SiloBodyProps) {
  const since = interval - cooldown;
  const arm = ease(1 - cooldown / SILO.arm);
  const reload = clamp01((since - SILO.settle) / Math.max(1, interval - SILO.settle - SILO.arm));
  const kick = still ? 0 : recoilAt(since);
  const vent = !still && since < 14 ? since / 14 : -1;
  const body = { fill: hull, stroke: outline, strokeLinejoin: "round" as const };
  const lit = (i: number, of: number) => (reload >= (i + 1) / of ? 1 : 0.22);

  if (look === "hatch") {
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
            opacity={lit(i, 4)}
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

  if (look === "rack") {
    return (
      <>
        <rect x="-12" y="-6" width="24" height="18" rx="3" fill={PAD} stroke={outline} strokeWidth="1.5" />
        <path d="M-8.5,7V10.5M8.5,7V10.5" stroke={outline} strokeWidth="1.1" opacity="0.5" />
        <g transform={`rotate(${n(aim)} 0 -4.5)${kick ? ` translate(0 ${n2(3 * kick)})` : ""}`}>
          {vent >= 0 && (
            <path
              d={[-3.3, 3.3].map((x) => `M${x},4.5v${n(3 + 7 * ease(vent))}`).join("")}
              stroke={accent}
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity={n2(0.8 * (1 - vent))}
            />
          )}
          <rect x="-7.6" y="-13" width="15.2" height="17" rx="2" {...body} strokeWidth="1.5" />
          {[0, 1, 2, 3].map((i) => {
            const cx = i % 2 ? 3.3 : -3.3;
            const cy = i < 2 ? -0.4 : -7.6;
            const fill = ease(reload * 4 - i);
            return (
              <g key={i}>
                <circle cx={cx} cy={cy} r="2.3" fill={DARK} />
                {fill > 0.05 && <circle cx={cx} cy={cy} r={n2(2.3 * fill)} fill={accent} />}
              </g>
            );
          })}
          {[-1, 1].map((side) => (
            <rect
              key={side}
              x={n2(side < 0 ? -5.6 - 2.4 * arm : 0.4 + 2.4 * arm)}
              y="-14.6"
              width="5.2"
              height="2"
              rx="0.8"
              fill={outline}
            />
          ))}
        </g>
      </>
    );
  }

  // Tower: the cap is the missile. It climbs out of the tube as it arms and leaves with the launch.
  const capY = cooldown <= SILO.arm ? -5 * arm : 9.5 * (1 - ease(reload));
  const loaded = since >= SILO.settle || still;
  return (
    <g transform={`translate(0 ${n2(9 + 1.3 * kick)})`}>
      {vent >= 0 && (
        <path
          d={`M-7,1.4h${n(-3 - 8 * ease(vent))}M7,1.4h${n(3 + 8 * ease(vent))}`}
          stroke={accent}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity={n2(0.8 * (1 - vent))}
        />
      )}
      {[-1, 1].map((side) => (
        <path
          key={side}
          d={`M${5 * side},-4L${n((10.5 + 2.4 * arm) * side)},2H${5 * side}Z`}
          fill={PAD}
          stroke={outline}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      ))}
      {loaded && (
        <g transform={`translate(0 ${n2(capY)})`}>
          <rect x="-4" y="-18.5" width="8" height="6" fill="#ffd2a0" />
          <path
            d="M-6,-18Q0,-27 6,-18Z"
            fill={accent}
            stroke="#ffd2a0"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </g>
      )}
      <rect x="-6" y="-20" width="12" height="22" rx="2" {...body} strokeWidth="1.5" />
      <rect x="-4.6" y="-19.2" width="9.2" height="1.8" rx="0.6" fill={DARK} opacity="0.8" />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M-3,${-4 - 4.5 * i}H3`}
          stroke={accent}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity={lit(i, 3)}
        />
      ))}
    </g>
  );
}
