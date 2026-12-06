/**
 * 4.20 - sound. A handful of short synthesized cues, quiet and off by default.
 * No audio files: every cue is a few oscillator notes, so the bundle does not grow.
 *
 * The parts that decide what plays and when are pure (`soundCue`, `canPlay`, `SOUNDS`)
 * and unit-tested. `createSoundPlayer` is the thin Web Audio layer on top.
 */

export type SoundName =
  | "buy"
  | "sell"
  | "smoke"
  | "pulse"
  | "achievement"
  | "enemy"
  | "tier"
  | "prestige"
  | "lost";

export type SoundNote = {
  /** Pitch in Hz. */
  freq: number;
  /** Glide to this pitch over the note. */
  to?: number;
  /** Start, seconds after the cue begins. */
  at: number;
  /** Length in seconds. */
  dur: number;
  wave?: OscillatorType;
  /** Loudness relative to the other notes, 0 to 1. */
  gain?: number;
};

/** Peak output level. Everything plays under this, so the game never startles. */
export const MASTER_GAIN = 0.06;

export const SOUNDS: Record<SoundName, SoundNote[]> = {
  buy: [
    { freq: 660, at: 0, dur: 0.07, wave: "triangle" },
    { freq: 880, at: 0.05, dur: 0.1, wave: "triangle" },
  ],
  sell: [
    { freq: 988, at: 0, dur: 0.08 },
    { freq: 1319, at: 0.07, dur: 0.16 },
  ],
  smoke: [{ freq: 240, to: 110, at: 0, dur: 0.22, wave: "triangle" }],
  pulse: [{ freq: 120, to: 300, at: 0, dur: 0.3, wave: "triangle" }],
  achievement: [
    { freq: 523, at: 0, dur: 0.14 },
    { freq: 659, at: 0.1, dur: 0.14 },
    { freq: 784, at: 0.2, dur: 0.28 },
  ],
  enemy: [
    { freq: 196, at: 0, dur: 0.2, wave: "triangle" },
    { freq: 147, at: 0.16, dur: 0.3, wave: "triangle" },
  ],
  tier: [
    { freq: 392, at: 0, dur: 0.12 },
    { freq: 523, at: 0.1, dur: 0.12 },
    { freq: 659, at: 0.2, dur: 0.12 },
    { freq: 784, at: 0.3, dur: 0.32 },
  ],
  prestige: [
    { freq: 262, at: 0, dur: 0.5, gain: 0.8 },
    { freq: 330, at: 0.08, dur: 0.5, gain: 0.8 },
    { freq: 392, at: 0.16, dur: 0.5, gain: 0.8 },
    { freq: 523, at: 0.24, dur: 0.7 },
  ],
  lost: [{ freq: 150, to: 70, at: 0, dur: 0.26 }],
};

/** The numbers the game is watched by. A cue plays when one of them goes up. */
export type SoundSnapshot = {
  prestige: number;
  tier: number;
  achievements: number;
  enemiesDiscovered: number;
  workersLost: number;
};

/**
 * The one cue for the step from `prev` to `next`, loudest news first. Only a rise counts:
 * a prestige drops the tier back down, and that is not news.
 */
export function soundCue(prev: SoundSnapshot, next: SoundSnapshot): SoundName | null {
  if (next.prestige > prev.prestige) return "prestige";
  if (next.tier > prev.tier) return "tier";
  if (next.achievements > prev.achievements) return "achievement";
  if (next.enemiesDiscovered > prev.enemiesDiscovered) return "enemy";
  if (next.workersLost > prev.workersLost) return "lost";
  return null;
}

/** Shortest gap between any two cues, and between two of the same cue. */
export const SOUND_GAP_MS = { any: 90, same: 300 } as const;

/** Keeps a burst of events (a fast speed setting, a wave of losses) from turning into a buzz. */
export function canPlay(
  name: SoundName,
  now: number,
  last: { at: number; byName: Partial<Record<SoundName, number>> }
): boolean {
  if (now - last.at < SOUND_GAP_MS.any) return false;
  const same = last.byName[name];
  return same === undefined || now - same >= SOUND_GAP_MS.same;
}

/** A cue asked for while audio was still asleep is dropped once it is this old. */
export const SOUND_STALE_MS = 400;

const SOUND_PREF_KEY = "nexusDriftSound";

/** Off unless the player turned it on. Its own key, so a new game keeps the choice. */
export function loadSoundPref(): boolean {
  try {
    return localStorage.getItem(SOUND_PREF_KEY) === "on";
  } catch {
    return false;
  }
}

export function saveSoundPref(on: boolean) {
  try {
    localStorage.setItem(SOUND_PREF_KEY, on ? "on" : "off");
  } catch {
    // Storage can be blocked (private mode); the switch still works for this visit.
  }
}

export type SoundPlayer = {
  play: (name: SoundName) => void;
  /** Browsers only start audio after a click or key press; call this from one. */
  unlock: () => void;
};

export function createSoundPlayer(): SoundPlayer {
  let context: AudioContext | null = null;
  const last = { at: -Infinity, byName: {} as Partial<Record<SoundName, number>> };

  const ensure = () => {
    if (context) return context;
    if (typeof window === "undefined" || typeof window.AudioContext !== "function") return null;
    context = new window.AudioContext();
    return context;
  };

  const unlock = () => {
    const ctx = ensure();
    if (ctx && ctx.state === "suspended") void ctx.resume().catch(() => {});
  };

  const play = (name: SoundName) => {
    const ctx = ensure();
    if (!ctx) return;
    if (ctx.state !== "running") {
      // A context that is not running keeps its clock still, so every cue queued now would
      // sound together at the first click. Wake it, and play only if it wakes while the cue is news.
      const asked = performance.now();
      void ctx
        .resume()
        .then(() => {
          if (performance.now() - asked <= SOUND_STALE_MS) schedule(ctx, name);
        })
        .catch(() => {});
      return;
    }
    schedule(ctx, name);
  };

  const schedule = (ctx: AudioContext, name: SoundName) => {
    const now = performance.now();
    if (!canPlay(name, now, last)) return;
    last.at = now;
    last.byName[name] = now;

    for (const note of SOUNDS[name]) {
      const start = ctx.currentTime + note.at;
      const end = start + note.dur;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = note.wave ?? "sine";
      osc.frequency.setValueAtTime(note.freq, start);
      if (note.to !== undefined) osc.frequency.exponentialRampToValueAtTime(note.to, end);
      // A short ramp in and a decay out: no clicks at either end.
      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.linearRampToValueAtTime(MASTER_GAIN * (note.gain ?? 1), start + 0.008);
      amp.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(amp).connect(ctx.destination);
      osc.start(start);
      osc.stop(end + 0.02);
    }
  };

  return { play, unlock };
}
