import { afterEach, describe, expect, it, vi } from "vitest";
import {
  canPlay,
  createSoundPlayer,
  loadSoundPref,
  MASTER_GAIN,
  SOUND_GAP_MS,
  SOUND_STALE_MS,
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

describe("sound before the first click", () => {
  // The browser keeps audio asleep until a click or key press. Its clock stands still
  // meanwhile, so anything queued then would all sound at the same instant on waking.
  function sleepingAudio() {
    const wake: (() => void)[] = [];
    let oscillators = 0;
    const param = () => ({
      setValueAtTime: () => {},
      linearRampToValueAtTime: () => {},
      exponentialRampToValueAtTime: () => {},
    });
    const node = { connect: () => node };
    class FakeAudioContext {
      state = "suspended";
      currentTime = 0;
      destination = {};
      resume() {
        return new Promise<void>((resolve) =>
          wake.push(() => {
            this.state = "running";
            resolve();
          })
        );
      }
      createOscillator() {
        oscillators += 1;
        return { type: "sine", frequency: param(), connect: () => node, start: () => {}, stop: () => {} };
      }
      createGain() {
        return { gain: param(), connect: () => node };
      }
    }
    vi.stubGlobal("window", { AudioContext: FakeAudioContext });
    const clock = vi.spyOn(performance, "now").mockReturnValue(0);
    return {
      at: (ms: number) => clock.mockReturnValue(ms),
      wakeUp: async () => {
        for (const fn of wake.splice(0)) fn();
        await Promise.resolve();
        await Promise.resolve();
      },
      count: () => oscillators,
    };
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("drops the cues that piled up while audio was asleep", async () => {
    const audio = sleepingAudio();
    const player = createSoundPlayer();
    for (const ms of [0, 1000, 2000]) {
      audio.at(ms);
      player.play("lost");
    }
    expect(audio.count()).toBe(0);
    audio.at(60_000);
    await audio.wakeUp();
    expect(audio.count()).toBe(0);

    // Awake now: the next cue plays as usual.
    player.play("lost");
    expect(audio.count()).toBe(SOUNDS.lost.length);
  });

  it("still plays the cue for the click that wakes audio up", async () => {
    const audio = sleepingAudio();
    const player = createSoundPlayer();
    player.play("buy");
    audio.at(SOUND_STALE_MS / 2);
    await audio.wakeUp();
    expect(audio.count()).toBe(SOUNDS.buy.length);
  });
});
