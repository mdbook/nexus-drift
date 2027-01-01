import { useCallback, useEffect, useRef, useState } from "react";
import type { DerivedState, GameState } from "@/game/types";
import {
  createSoundPlayer,
  loadSoundPref,
  saveSoundPref,
  soundCue,
  type SoundName,
  type SoundPlayer,
  type SoundSnapshot,
} from "@/lib/sound";

function snapshot(game: GameState, derived: DerivedState): SoundSnapshot {
  return {
    prestige: game.prestige,
    tier: derived.progression.tier,
    achievements: Object.keys(game.achievements).length,
    enemiesDiscovered: Object.keys(game.discoveredEnemies).length,
    workersLost: game.stats.workersLost,
  };
}

/**
 * 4.20 - the sound switch and the cues. Off by default. Game events are heard by comparing
 * the UI snapshot with the one before it; things the player does by hand call `play` directly.
 */
export function useSound(game: GameState, derived: DerivedState) {
  const [enabled, setEnabled] = useState(loadSoundPref);
  const playerRef = useRef<SoundPlayer | null>(null);
  const prevRef = useRef<SoundSnapshot | null>(null);

  const play = useCallback(
    (name: SoundName) => {
      if (!enabled) return;
      playerRef.current ??= createSoundPlayer();
      playerRef.current.play(name);
    },
    [enabled]
  );

  const toggle = useCallback(() => {
    const next = !enabled;
    setEnabled(next);
    saveSoundPref(next);
    if (next) {
      // The click that turns sound on is the gesture the browser needs, and the cue confirms it works.
      playerRef.current ??= createSoundPlayer();
      playerRef.current.unlock();
      playerRef.current.play("buy");
    }
  }, [enabled]);

  // Sound left on from an earlier visit: the first click or key press of this one unlocks audio.
  useEffect(() => {
    if (!enabled) return;
    const unlock = () => {
      playerRef.current ??= createSoundPlayer();
      playerRef.current.unlock();
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [enabled]);

  useEffect(() => {
    const next = snapshot(game, derived);
    const prev = prevRef.current;
    prevRef.current = next;
    if (!prev) return;
    const cue = soundCue(prev, next);
    if (cue) play(cue);
  }, [game, derived, play]);

  return { enabled, toggle, play };
}
