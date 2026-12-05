import type { ReactNode } from "react";
import { ZAPPER } from "@/game/balance";
import type { Enemy } from "@/game/types";
import { phantomSolid } from "@/lib/enemyCloak";

const DARK = "#0b0f17";
const FLASH = "rgba(255,255,255,0.9)";

const n = (value: number) => Math.round(value * 10) / 10;
/** Two decimals, for scales where a tenth is a visible jump. */
const n2 = (value: number) => Math.round(value * 100) / 100;
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
/** 0 to 1 with no speed at either end, so a move built from it never starts or stops with a jolt. */
const ease = (value: number) => {
  const x = clamp01(value);
  return x * x * (3 - 2 * x);
};
/** Repeatable 0..1 noise, so a spark keeps its shape for the frames it is held. */
const noise = (a: number, b: number) => {
  const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
const circlePath = (cx: number, cy: number, r: number) =>
  `M${n(cx - r)},${n(cy)}a${n(r)},${n(r)} 0 1,0 ${n(2 * r)},0a${n(r)},${n(r)} 0 1,0 ${n(-2 * r)},0`;
const ring = (count: number, r: number, turn = 0) =>
  Array.from({ length: count }, (_, i) => {
    const a = turn + (i * 2 * Math.PI) / count;
    return `${n(r * Math.cos(a))},${n(r * Math.sin(a))}`;
  }).join(" ");

const HEX_OUTER = ring(6, 22, Math.PI / 6);
const HEX_INNER = ring(6, 12, Math.PI / 6);
const RIVETS = Array.from({ length: 6 }, (_, i) =>
  circlePath(16.5 * Math.cos((i * Math.PI) / 3), 16.5 * Math.sin((i * Math.PI) / 3), 1.6)
).join("");
const LEECH_TEETH = Array.from({ length: 6 }, (_, i) =>
  circlePath(3.1 * Math.cos((i * Math.PI) / 3), 3.1 * Math.sin((i * Math.PI) / 3), 0.9)
).join("");
/** Head first. The gaps between them live with the chain in `enemyHeading.ts`. */
const LEECH_RADII = [8.6, 7.4, 6.4, 5.4, 4.4, 3.4];
/** Without a live chain (previews, tests) the body lies straight behind the head. */
const LEECH_STRAIGHT = [0, 0, 0, 9, 0, 17, 0, 24, 0, 30, 0, 35];
const BLIGHT_PODS = [
  [0, -13],
  [13, 0],
  [0, 13],
  [-13, 0],
] as const;
const BLIGHT_STAR = "M0,-7 Q1.6,-1.6 7,0 Q1.6,1.6 0,7 Q-1.6,1.6 -7,0 Q-1.6,-1.6 0,-7 Z";
const RUSHER_BLADE = "M2.5,2 Q13,0 5.5,-15 Q7.5,-5 1.5,-3 Z";
export const RUSHER_CHOP_TICKS = 28;
/**
 * One rusher chop, `at` running 0..1: -1 is wound back with the blades spread,
 * 1 is slammed shut. The speed never jumps: an eased wind-up, then the blades
 * are let go like a spring (they speed up into the bite, overshoot a touch and
 * settle), then an eased release.
 */
export const rusherChop = (at: number) => {
  const wound = 0.42;
  if (at < wound) return -ease(at / wound);
  const ticks = (at - wound) * RUSHER_CHOP_TICKS;
  const spring = 1 - 2 * Math.exp(-0.7 * ticks) * (Math.cos(0.714 * ticks) + 0.98 * Math.sin(0.714 * ticks));
  return spring * (1 - ease((at - 0.72) / 0.28));
};
/** How wide a latched warden opens: its ring has to clear the worker it is wrapped around. */
const WARDEN_GRIP_R = 21;
/** A point turned to the warden's `i`th third of a circle (plus `shift` thirds), as "x,y". */
const spun = (x: number, y: number, i: number, shift = 0) => {
  const by = ((i + shift) * 2 * Math.PI) / 3;
  return `${n(x * Math.cos(by) - y * Math.sin(by))},${n(x * Math.sin(by) + y * Math.cos(by))}`;
};
const RAIDER_HULL = "M0,-18 L15,-10 L17,6 L9,18 L-9,18 L-17,6 L-15,-10 Z";
/** Where the raider's three back plates rest, front to back. */
const RAIDER_PLATES = [-4, 4, 11];
/** Half the width of the raider's hull at a given height, to seat the plates inside it. */
const raiderHalf = (y: number) => (y < 6 ? 15 + (y + 10) / 8 : 17 - ((y - 6) * 2) / 3);
/**
 * The phantom as loose dots: where each sits on the whole shape (x, y), which
 * way it floats off (x, y), and how far. Sixteen of them, on the outline and
 * a few inside.
 */
const PHANTOM_DUST = [
  [0, -15],
  [3, -8.5],
  [6, -2],
  [9, 4.5],
  [12, 11],
  [6, 8],
  [0, 5],
  [-6, 8],
  [-12, 11],
  [-9, 4.5],
  [-6, -2],
  [-3, -8.5],
  [0, -6],
  [3.5, 2],
  [-3.5, 2],
  [0, -1],
].map(([x, y], i) => {
  const a = Math.atan2(y + 1, x) + (noise(i, 3) - 0.5) * 1.4;
  return [x, y, Math.cos(a), Math.sin(a), 5 + noise(i, 7) * 9] as const;
});

export type EnemyBodyProps = {
  enemy: Enemy;
  fill: string;
  stroke: string;
  /** Animation clock in ticks, already offset so enemies do not move in step. */
  t: number;
  /** In reach of its target: bites, fires, drains or rots instead of travelling. */
  near: boolean;
  cloaked: boolean;
  /** Hold the rest pose (reduced motion, wrecks). */
  still: boolean;
  /** How many ticks (0..1) the drawn frame is behind the enemy's countdown fields. */
  lag: number;
  /** Leech: head and body segment positions from `HeadingTracker`, x,y pairs in this space. */
  spine?: readonly number[];
};

/**
 * One enemy, drawn around 0,0 and facing up. The caller moves and turns it.
 * Every pose is read off fields the sim already keeps, so this adds no state:
 * the same enemy at the same clock always draws the same frame. Flat fills and
 * strokes only, and a handful of nodes each, because the whole swarm is redrawn
 * every display frame.
 */
export function EnemyBody({
  enemy,
  fill: baseFill,
  stroke,
  t,
  near,
  cloaked,
  still,
  lag,
  spine = LEECH_STRAIGHT,
}: EnemyBodyProps) {
  const fill = enemy.flash ? FLASH : baseFill;
  const wave = (speed: number, phase = 0) => (still ? 0 : Math.sin(t * speed + phase));
  /** A pulse that rests at 0 half the time: bites, jabs, throbs. */
  const beat = (speed: number) => (still ? 0 : Math.max(0, Math.sin(t * speed)));
  /** Two waves that never line up, for motion that should look alive and not like a clock. */
  const drift = (speed: number, phase = 0) =>
    still ? 0 : (Math.sin(t * speed + phase) + 0.5 * Math.sin(t * speed * 2.3 + phase * 1.7)) / 1.5;
  /** Mostly 0 with a short sharp spike now and then: a twitch. */
  const twitch = (speed: number, phase = 0) => (still ? 0 : Math.max(0, Math.sin(t * speed + phase)) ** 8);
  /** A heartbeat: a strong thump and a softer echo, once per `period` ticks. */
  const thump = (period: number) => {
    if (still) return 0;
    const at = (((t / period) % 1) + 1) % 1;
    return Math.exp(-(((at - 0.12) / 0.06) ** 2)) + 0.6 * Math.exp(-(((at - 0.34) / 0.07) ** 2));
  };

  switch (enemy.kind) {
    case "mite": {
      // Wing tips beat as it scuttles; it jabs forward once it reaches something.
      const flap = wave(0.9);
      const tipX = n(9.5 - flap * 1.3);
      const tipY = n(9 + flap * 1.6);
      return (
        <g transform={`rotate(${n(wave(0.45) * 6)}) translate(0 ${n(near ? -beat(0.55) * 3.5 : 0)})`}>
          <path
            d={`M0,-12 L${tipX},${tipY} L0,${n(4 + flap)} L${-tipX},${tipY} Z`}
            fill={fill}
            stroke={stroke}
            strokeWidth="1.4"
          />
          <circle cy="-1" r={near ? 2.5 : 2} fill={DARK} />
        </g>
      );
    }

    case "raider": {
      // Horns flex slowly on the march and snap shut like pincers in a fight.
      // Three armour plates overlap down its back. They slide over each other
      // as it walks, and on every snap they bunch forward and their edges arch
      // and brighten. Each plate runs right up to the shell and the outline is
      // drawn over its ends, so they meet it cleanly and never poke past it.
      const bite = near ? beat(0.6) : 0;
      let plateEdges = "";
      let plateShade = "";
      RAIDER_PLATES.forEach((rest, i) => {
        const y = rest + (near ? -bite * (i + 1) * 0.9 : wave(0.22, -i * 1.1) * 1.3);
        const edge = n(raiderHalf(y));
        const arch = n(y + 7 + bite * 2.5);
        const under = n(raiderHalf(y + 3));
        plateEdges += `M${-edge},${n(y)} Q0,${arch} ${edge},${n(y)}`;
        plateShade += `M${-edge},${n(y)} Q0,${arch} ${edge},${n(y)} L${under},${n(y + 3)} Q0,${n(arch + 3)} ${-under},${n(y + 3)} Z`;
      });
      const shut = near ? bite : 0.5 + wave(0.1) * 0.5;
      const tip = n(8 - shut * (near ? 6 : 2));
      const bend = n(17 - shut * (near ? 5 : 1.5));
      return (
        <g transform={`rotate(${n(wave(0.22) * 3)}) translate(0 ${n(-bite * 2)})`}>
          <path
            d={`M9,-14 Q${bend},-22 ${tip},-27 M-9,-14 Q${-bend},-22 ${-tip},-27`}
            fill="none"
            stroke={stroke}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path d={RAIDER_HULL} fill={fill} />
          <path d={plateShade} fill="rgba(0,0,0,0.22)" />
          <path
            d={plateEdges}
            fill="none"
            stroke={stroke}
            strokeWidth={n(1.4 + bite * 0.6)}
            opacity={n(0.7 + bite * 0.3)}
          />
          <path d={RAIDER_HULL} fill="none" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <path d="M3,-12 L9,-11 L8,-8 Z M-3,-12 L-9,-11 L-8,-8 Z" fill={near ? "#ffffff" : "#ffe1e5"} />
        </g>
      );
    }

    case "wisp": {
      // Side fins flutter fast; the sensor slit blinks. The fins are rooted on
      // the hull's edge and drawn under it, so its outline closes the join.
      const flap = wave(1.1);
      const tip = n(11 + flap * 2.2);
      const drop = n(4 - flap);
      return (
        <g transform={`translate(0 ${n(near ? -beat(0.7) * 3 : 0)})`}>
          <path
            d={`M3.2,-5 L${tip},${drop} L1.9,9 Z M-3.2,-5 L${-tip},${drop} L-1.9,9 Z`}
            fill={fill}
            stroke={stroke}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path d="M0,-15 L5.5,0 L0,15 L-5.5,0 Z" fill={fill} stroke={stroke} strokeWidth="1.3" />
          <rect x="-1" y="-6" width="2" height={n(8 - beat(0.3) * 1.2)} fill={DARK} />
        </g>
      );
    }

    case "rusher": {
      // Twin blades work open and shut as it hunts. On contact it hits hard:
      // it draws back with the blades spread wide, they slam shut as it lunges,
      // and it eases off. `rusherChop` keeps that one smooth motion.
      const chop = still || !near ? 0 : rusherChop((((t / RUSHER_CHOP_TICKS) % 1) + 1) % 1);
      const swing = near ? n(14 - 21 * chop - 11 * chop * chop) : n(14 - (0.5 + wave(0.35) * 0.5) * 22);
      const lunge = near ? -(4.25 * chop + 1.75 * chop * chop) : -(0.5 + wave(0.5) * 0.5) * 1.5;
      return (
        <g transform={`translate(0 ${n(lunge)})`}>
          <path
            d={RUSHER_BLADE}
            transform={`rotate(${swing} 2 0)`}
            fill={fill}
            stroke={stroke}
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <path
            d={RUSHER_BLADE}
            transform={`scale(-1 1) rotate(${swing} 2 0)`}
            fill={fill}
            stroke={stroke}
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <path d="M0,-7 L3.4,0 L0,13 L-3.4,0 Z" fill={fill} stroke={stroke} strokeWidth="1.2" />
          <circle cy="-1" r="1.4" fill={DARK} />
        </g>
      );
    }

    case "brute": {
      // Each footfall dips the hull and throws a ring; the visor sweeps for targets.
      const step = still ? 1 : (((t % 24) + 24) % 24) / 24;
      const dip = Math.max(0, 1 - step * 5);
      return (
        <>
          {!still && step < 0.6 && (
            <circle
              r={n(22 + step * 22)}
              fill="none"
              stroke={stroke}
              strokeWidth="1.2"
              opacity={n((0.6 - step) * 0.5)}
            />
          )}
          <g transform={`scale(${1 + dip * 0.05})`}>
            <polygon points={HEX_OUTER} fill={fill} stroke={stroke} strokeWidth="2.2" />
            <polygon
              points={HEX_INNER}
              transform={`rotate(${n(still ? 0 : t * 1.5)})`}
              fill="rgba(0,0,0,0.25)"
              stroke={stroke}
              strokeOpacity="0.55"
              strokeWidth="1.3"
            />
            <path d={RIVETS} fill={stroke} />
            <rect
              x={n(-5 + wave(0.12) * 5)}
              y="-3"
              width="10"
              height="3"
              fill={near ? "#ff6b6b" : "#ffb4b4"}
            />
          </g>
        </>
      );
    }

    case "sapper": {
      // A spinning mine. The fuse light blinks faster as it closes in, and the
      // spikes fan out and strobe during the final dash.
      const dashing = (enemy.dashTicks ?? 0) > 0;
      const spin = still ? 0 : t * (dashing ? 0.45 : 0.1);
      const reach = dashing ? 13 + beat(1.5) * 1.5 : 11;
      let spikes = "";
      for (let i = 0; i < 8; i++) {
        const cos = Math.cos(spin + (i * Math.PI) / 4);
        const sin = Math.sin(spin + (i * Math.PI) / 4);
        spikes += `M${n(6 * cos)},${n(6 * sin)}L${n(reach * cos)},${n(reach * sin)}`;
      }
      const period = dashing ? 4 : near ? 8 : 24;
      const lit = still || (((t % period) + period) % period) * 2 < period;
      return (
        <>
          <path d={spikes} fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          <circle r={n(6.5 + (dashing ? beat(1.5) : 0))} fill={fill} stroke={stroke} strokeWidth="1.3" />
          <circle r="2.6" fill={lit ? "#fff0c0" : "#7a1730"} />
        </>
      );
    }

    case "blight": {
      // Four pods swell in turn around a turning star. On a node the star spins
      // up, the whole frame heaves, and it spits spores forward into the rock.
      const rotting = near && enemy.corruptTicks > 0;
      const pods = BLIGHT_PODS.map(([x, y], i) =>
        circlePath(x, y, 3.8 + wave(rotting ? 0.5 : 0.18, i * 1.57) * (rotting ? 1.3 : 0.7))
      ).join("");
      let spores = "";
      if (rotting && !still) {
        for (let i = 0; i < 3; i++) {
          const flown = (((t / 18 + i / 3) % 1) + 1) % 1;
          spores += circlePath(Math.sin(flown * 6 + i * 2) * 3, -17 - flown * 22, 2.2 * (1 - flown));
        }
      }
      return (
        <g transform={rotting ? `scale(${n2(1 + beat(0.5) * 0.08)})` : undefined}>
          {spores && <path d={spores} fill={baseFill} opacity="0.85" />}
          <polygon
            points="13,0 0,13 -13,0 0,-13"
            fill="rgba(155,240,185,0.18)"
            stroke={stroke}
            strokeWidth="1.5"
          />
          <path d={pods} fill={fill} stroke={stroke} strokeWidth="1.1" />
          <path
            d={BLIGHT_STAR}
            fill={fill}
            stroke={stroke}
            strokeWidth="1"
            strokeLinejoin="round"
            transform={`rotate(${n(still ? 0 : t * (rotting ? 9 : 2))}) scale(${n2(1 + (rotting ? beat(0.5) * 0.3 : wave(0.2) * 0.08))})`}
          />
          <circle r="1.6" fill="#123b24" />
        </g>
      );
    }

    case "leech": {
      // A chain of segments, tail drawn first so the head sits on top. Where
      // they are comes from the tracker, which drags each one behind the next.
      // While it drains the city the mouth gapes and each gulp travels down
      // the body.
      const draining = near && !still;
      const segments = [];
      for (let i = LEECH_RADII.length - 1; i >= 0; i--) {
        const gulp = draining ? Math.max(0, Math.sin(t * 0.4 - i * 1.1)) * 0.16 : 0;
        segments.push(
          <circle
            key={i}
            cx={n(spine[i * 2])}
            cy={n(spine[i * 2 + 1])}
            r={n(LEECH_RADII[i] * (1 + gulp))}
            fill={fill}
            stroke={stroke}
            strokeWidth="1.3"
          />
        );
      }
      const mouthX = n(spine[0]);
      const mouthY = n(spine[1] - 2.5);
      return (
        <>
          {segments}
          <circle
            cx={mouthX}
            cy={mouthY}
            r={n(4.6 + (draining ? beat(0.4) * 1.2 : 0))}
            fill="#1e1b4b"
            stroke={stroke}
            strokeWidth="1"
          />
          <path
            d={LEECH_TEETH}
            fill="#e0e4ff"
            transform={`translate(${mouthX} ${mouthY}) rotate(${n(still ? 0 : t * 4)})`}
          />
        </>
      );
    }

    case "phantom": {
      // Glides with no pulse at all: it only banks, one wing dipping as the
      // other lifts, and slashes from side to side when it strikes. To cloak it
      // comes apart into dots, tail first, that float off and thin out; they
      // gather back into the arrow when it shows itself again.
      const bank = drift(0.12) * 1.6;
      const loose = 1 - phantomSolid(enemy, lag);
      let dust = "";
      if (loose > 0) {
        PHANTOM_DUST.forEach(([x, y, dx, dy, far], i) => {
          const gone = ease((loose - (11 - y) * 0.012) / 0.68);
          const out = gone * far;
          dust += circlePath(
            x + dx * out + gone * wave(0.07, i * 2.4) * 1.3,
            y + dy * out + gone * wave(0.06, i * 3.1 + 1) * 1.3,
            1.7 - gone * 0.7
          );
        });
      }
      const whole = 1 - ease(loose * 1.5);
      return (
        <g transform={near ? `rotate(${n(wave(0.6) * 14)})` : undefined}>
          {whole > 0 && (
            <g opacity={whole < 1 ? n2(whole) : undefined}>
              <path
                d={`M0,-15 L${n(12 + bank)},${n(11 - bank)} L0,5 L${n(-12 + bank)},${n(11 + bank)} Z`}
                fill={enemy.flash ? FLASH : "rgba(226,232,240,0.22)"}
                stroke={stroke}
                strokeWidth="1.6"
              />
              <path
                d="M-2.5,-3 L0,-8 L2.5,-3"
                fill="none"
                stroke={stroke}
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
            </g>
          )}
          {dust && <path d={dust} fill={stroke} opacity={n2(clamp01(loose * 3))} />}
        </g>
      );
    }

    case "zapper": {
      // Two slim crescents joined by a live arc that runs from one's tip,
      // through the orb, to the other's. As the bolt charges they pull apart,
      // the arc thickens and the orb swells. On the shot
      // they clap shut and the orb is gone.
      const cooldown = (enemy.fireCooldown ?? 0) + lag;
      const charge = still ? 0.6 : clamp01(1 - cooldown / ZAPPER.fireIntervalTicks);
      const fired = !still && cooldown > ZAPPER.fireIntervalTicks - 8;
      const gap = 3.5 + (fired ? -1 : charge * 2.5);
      const crescent = (side: number) => {
        const tip = n(side * gap);
        const back = n(side * (gap + 9));
        const belly = n(side * (gap + 3.5));
        return `M${tip},-12 C${back},-8 ${back},8 ${tip},12 C${belly},5 ${belly},-5 ${tip},-12 Z`;
      };
      const seed = Math.floor(t / 2);
      const kink = (i: number) =>
        still ? (i === 1 ? -2.4 : 2.4) : (noise(seed, i) - 0.5) * (3 + charge * 4);
      return (
        <>
          <path
            d={crescent(1) + crescent(-1)}
            fill={fill}
            stroke={stroke}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          {!fired && (
            <>
              <polyline
                points={`${n(-gap)},-11.5 ${n(kink(0) - gap / 2)},-5.5 0,0 ${n(kink(2) + gap / 2)},5.5 ${n(gap)},11.5`}
                fill="none"
                stroke="#fdf4ff"
                strokeWidth={n(0.8 + charge)}
                strokeLinejoin="round"
                strokeLinecap="round"
                opacity={n(0.35 + charge * 0.65)}
              />
              <circle r={n(0.8 + charge * 2.4)} fill={charge > 0.85 ? "#ffffff" : "#f6e3ff"} />
            </>
          )}
        </>
      );
    }

    case "warden": {
      // Three claws circle the ring while it prowls. Latched on a worker it
      // stops dead and opens wide: the ring stretches around its host. The
      // claws and tentacles that hold the host, and the energy it draws off,
      // are `WardenGrip`, which the field draws over the worker.
      if (enemy.latchedWorkerId != null) {
        return <circle r={WARDEN_GRIP_R} fill="rgba(96,40,150,0.35)" stroke={stroke} strokeWidth="2.6" />;
      }
      const clench = near ? beat(0.4) * 0.5 : 0;
      const tip = 18 - clench * 7;
      const base = 9 - clench * 2;
      let claws = "";
      for (let i = 0; i < 3; i++)
        claws += `M${spun(0, -tip, i)}L${spun(4.5, -base, i)}L${spun(-4.5, -base, i)}Z`;
      return (
        <>
          <circle
            r="11"
            fill="rgba(96,40,150,0.35)"
            stroke={stroke}
            strokeWidth="2.6"
            strokeDasharray={cloaked ? "4 3" : undefined}
            strokeDashoffset={cloaked ? n(t * 0.5) : undefined}
          />
          <path
            d={claws}
            fill={fill}
            stroke={stroke}
            strokeWidth="1.2"
            transform={still ? undefined : `rotate(${n(t * 2.5)})`}
          />
          <circle r={n(3.4 + wave(0.15) * 0.5)} fill="#f3e8ff" />
        </>
      );
    }

    case "corruptor": {
      // A barbed seed that is alive. It inches along in stretches, rolls off the
      // beat, and every thorn and hook keeps its own time, with the odd twitch.
      // On a node the hooks bite down, the body heaves, the core beats like a
      // heart and three roots creep out into the rock.
      const rotting = near && enemy.corruptTicks > 0;
      const pulse = thump(rotting ? 26 : 44);
      const stretch = rotting ? pulse * 0.06 : drift(0.16) * 0.07;
      const thorn = (i: number, rest: number) =>
        n(rest + drift(0.21, i * 1.9) * 1.6 + pulse * (rotting ? 2 : 0.8) + twitch(0.09, i * 2.4) * 1.5);
      const lift = (i: number) => n(drift(0.17, i * 2.7));
      const hook = (side: number, phase: number) => {
        const grip = clamp01(
          rotting ? 0.75 + pulse * 0.25 : 0.5 + drift(0.23, phase) * 0.4 + twitch(0.11, phase) * 0.5
        );
        return `M${2 * side},-12 Q${n(side * (8 - grip * 3))},-17 ${n(side * (4.5 - grip * 3.5))},${n(-21 + grip * 1.5)}`;
      };
      const root = (from: number, lean: number, phase: number) => {
        const reach = still ? 6 : Math.min(13, enemy.corruptTicks / (4 + phase));
        return `M${from},-14 q${n(lean + drift(0.27, phase) * 2.5)},${n(-reach / 2)} ${n(lean * 0.6 + drift(0.19, phase + 1) * 2)},${n(-reach)}`;
      };
      return (
        <g transform={`rotate(${n(drift(0.1) * (rotting ? 2 : 7))})`}>
          {rotting && (
            <path
              d={root(0, 0, 0) + root(-2, -3.5, 1.3) + root(2, 3.5, 2.6)}
              fill="none"
              stroke={stroke}
              strokeWidth="1.1"
              strokeLinecap="round"
              opacity="0.8"
            />
          )}
          <path
            d={`M6.5,-4 L${thorn(0, 13)},${n(-7 - lift(0))} L8,0 Z M7.6,3 L${thorn(1, 14)},${n(4 + lift(1))} L7,8 Z M-6.5,-4 L${-thorn(2, 13)},${n(-7 - lift(2))} L-8,0 Z M-7.6,3 L${-thorn(3, 14)},${n(4 + lift(3))} L-7,8 Z`}
            fill={fill}
            stroke={stroke}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path
            d={hook(1, 0.4) + hook(-1, 2.6)}
            fill="none"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <g transform={`scale(${n2(1 - stretch * 0.8)} ${n2(1 + stretch)})`}>
            <path
              d="M0,-15 C8,-9 10,2 6.5,9 C3.5,14 -3.5,14 -6.5,9 C-10,2 -8,-9 0,-15 Z"
              fill={fill}
              stroke={stroke}
              strokeWidth="1.4"
            />
            <path
              d="M0,-9 C3,-4 3,4 0,9 C-3,4 -3,-4 0,-9 Z"
              fill="#2e1065"
              transform={`scale(${n2(1 + pulse * 0.22)})`}
            />
            <circle cx={n(drift(0.13, 3) * 1.1)} cy={n(drift(0.11, 5) * 2.2)} r="1.5" fill="#f8e1ff" />
          </g>
        </g>
      );
    }
  }
}

type WardenGripProps = {
  fill: string;
  stroke: string;
  /** The same clock the warden's body is drawn with. */
  t: number;
  still: boolean;
};

/** How far round the host each tentacle curls, in radians, and where its tip holds on. */
const WARDEN_ARM = { sweep: 1.5, tip: 9, points: 12 };

/**
 * A point `along` (0 at the ring, 1 at the tip stuck to the host) the warden's
 * `i`th tentacle. Both ends are pinned, so only the slack in between moves: two
 * ripples of different length and speed run down it, which never quite repeat.
 */
function wardenArm(i: number, along: number, t: number, still: boolean): [number, number] {
  const slack = Math.sin(along * Math.PI);
  const ripple = still
    ? 0
    : 0.2 * Math.sin(t * 0.19 - along * 4.5 + i * 2.1) + 0.11 * Math.sin(t * 0.43 - along * 8 + i * 1.3);
  const swell = still ? 0 : 1.4 * Math.sin(t * 0.13 + along * 3 + i * 4.2);
  const angle = ((i + 0.5) * 2 * Math.PI) / 3 + WARDEN_ARM.sweep * along + slack * ripple;
  const r = WARDEN_GRIP_R - (WARDEN_GRIP_R - WARDEN_ARM.tip) * along + slack * swell;
  return [r * Math.sin(angle), -r * Math.cos(angle)];
}

/**
 * The part of a latched warden that lies over its host. Three short claws bite
 * in from the ring, and between them three tentacles curl round the host and
 * hold on to it, rippling along their length. Motes of energy run up each
 * tentacle from the host to the ring, and the eye, which has moved out onto the
 * ring, swells as it feeds. Drawn around 0,0 like `EnemyBody`, in a layer above
 * the workers.
 */
export function WardenGrip({ fill, stroke, t, still }: WardenGripProps) {
  const squeeze = still ? 0.5 : 0.5 - 0.5 * Math.cos(t * 0.3);
  const tip = 16.5 - squeeze * 2;
  let claws = "";
  let arms = "";
  let dots = "";
  for (let i = 0; i < 3; i++) {
    claws += `M${spun(0, -tip, i)}L${spun(4.5, -WARDEN_GRIP_R, i)}L${spun(-4.5, -WARDEN_GRIP_R, i)}Z`;
    for (let k = 0; k <= WARDEN_ARM.points; k++) {
      const [x, y] = wardenArm(i, k / WARDEN_ARM.points, t, still);
      arms += `${k ? "L" : "M"}${n(x)},${n(y)}`;
    }
    // The sucker on the host, then the motes it is drawing off.
    dots += circlePath(...wardenArm(i, 1, t, still), 1.7);
    if (still) continue;
    for (let k = 0; k < 2; k++) {
      const drawn = (((t / 24 + k / 2 + i / 3) % 1) + 1) % 1;
      dots += circlePath(...wardenArm(i, 1 - drawn, t, still), 0.4 + 1.1 * Math.sin(drawn * Math.PI));
    }
  }
  return (
    <g data-warden-grip="">
      <path d={claws} fill={fill} stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
      <path
        d={arms}
        fill="none"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d={dots} fill="#f3e8ff" />
      <circle cy={-WARDEN_GRIP_R} r={n(3.2 + squeeze * 1.2)} fill="#ffffff" stroke={stroke} strokeWidth="1" />
    </g>
  );
}

type EnemyWreckProps = {
  /** 0 at the killing blow, 1 when the wreck is gone. */
  progress: number;
  radius: number;
  /** Any number that differs per enemy, so the shards do not all fly the same way. */
  seed: number;
  stroke: string;
  children: ReactNode;
};

/**
 * A dying enemy breaks in two: the body is drawn twice, each copy cut to one
 * half by the shared `enemy-half-*` clip paths in the field's defs, and the
 * halves tumble apart while shards fly out. The caller fades the whole group.
 */
export function EnemyWreck({ progress, radius, seed, stroke, children }: EnemyWreckProps) {
  const out = 1 - (1 - progress) ** 2;
  const drift = n(out * radius * 0.55);
  const tumble = n(out * 40);
  let shards = "";
  for (let i = 0; i < 5; i++) {
    const a = seed * 1.7 + (i * 2 * Math.PI) / 5;
    const from = radius * 0.4 + out * radius * 1.5;
    shards += `M${n(from * Math.cos(a))},${n(from * Math.sin(a))}L${n((from + 3) * Math.cos(a))},${n((from + 3) * Math.sin(a))}`;
  }
  return (
    <>
      <g
        transform={`translate(${-drift} ${n(drift * 0.3)}) rotate(${-tumble})`}
        clipPath="url(#enemy-half-l)"
      >
        {children}
      </g>
      <g transform={`translate(${drift} ${n(-drift * 0.2)}) rotate(${tumble})`} clipPath="url(#enemy-half-r)">
        {children}
      </g>
      <path d={shards} fill="none" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
    </>
  );
}
