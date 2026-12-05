import { describe, expect, it } from "vitest";
import {
  canPlay,
  loadSoundPref,
  MASTER_GAIN,
  SOUND_GAP_MS,
  soundCue,
  SOUNDS,
  type SoundName,
  type SoundSnapshot,
} from "@/lib/sound";

const base: SoundSnapshot = { prestige: 0, tier: 1, achievements: 4, enemiesDiscovered: 2, workersLost: 3 };

describe("sound cues", () => {
  it("stays silent when nothing went up", () => {
    expect(soundCue(base, base)).toBeNull();
  });

  it("plays the matching cue for each kind of news", () => {
    expect(soundCue(base, { ...base, prestige: 1 })).toBe("prestige");
    expect(soundCue(base, { ...base, tier: 2 })).toBe("tier");
    expect(soundCue(base, { ...base, achievements: 5 })).toBe("achievement");
    expect(soundCue(base, { ...base, enemiesDiscovered: 3 })).toBe("enemy");
    expect(soundCue(base, { ...base, workersLost: 4 })).toBe("lost");
  });

  it("picks one cue when several things happen at once, biggest news first", () => {
    expect(soundCue(base, { ...base, workersLost: 4, achievements: 5 })).toBe("achievement");
    expect(soundCue(base, { ...base, achievements: 5, tier: 2 })).toBe("tier");
  });

  it("a prestige plays its own cue and the tier falling back is not news", () => {
    const late: SoundSnapshot = { ...base, tier: 5 };
    expect(soundCue(late, { ...late, prestige: 1, tier: 0 })).toBe("prestige");
    expect(soundCue(late, { ...late, tier: 0 })).toBeNull();
  });

  it("is off until the player turns it on", () => {
    expect(loadSoundPref()).toBe(false);
  });
});

describe("sound pacing", () => {
  const never = { at: -Infinity, byName: {} };

  it("plays the first cue", () => {
    expect(canPlay("buy", 0, never)).toBe(true);
  });

  it("drops a cue that lands right on top of another", () => {
    const last = { at: 1000, byName: { buy: 1000 } };
    expect(canPlay("lost", 1000 + SOUND_GAP_MS.any - 1, last)).toBe(false);
    expect(canPlay("lost", 1000 + SOUND_GAP_MS.any, last)).toBe(true);
  });

  it("holds the same cue back longer than a different one", () => {
    const last = { at: 1000, byName: { lost: 1000 } };
    expect(canPlay("lost", 1000 + SOUND_GAP_MS.same - 1, last)).toBe(false);
    expect(canPlay("lost", 1000 + SOUND_GAP_MS.same, last)).toBe(true);
  });
});

describe("sound recipes", () => {
  it("every cue is quiet and short", () => {
    expect(MASTER_GAIN).toBeLessThanOrEqual(0.1);
    for (const name of Object.keys(SOUNDS) as SoundName[]) {
      const notes = SOUNDS[name];
      expect(notes.length).toBeGreaterThan(0);
      for (const note of notes) {
        expect(note.gain ?? 1).toBeLessThanOrEqual(1);
        expect(note.freq).toBeGreaterThan(40);
        expect(note.dur).toBeGreaterThan(0);
      }
      expect(Math.max(...notes.map((note) => note.at + note.dur))).toBeLessThanOrEqual(1);
    }
  });
});
