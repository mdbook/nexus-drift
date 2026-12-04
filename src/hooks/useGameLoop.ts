import { useCallback, useEffect, useRef, useState } from "react";
import { advanceGame } from "@/game/advanceGame";
import { applyAwayProgress } from "@/game/awayProgress";
import { TICK_MS } from "@/game/constants";
import { cloneGameState } from "@/game/factories";
import { saveGameState } from "@/game/persistence";
import { computeDerived } from "@/game/selectors";
import { interpolateField } from "@/lib/interpolateField";
import { createValueStore, type ValueStore } from "@/lib/valueStore";
import type { DerivedState, GameState } from "@/game/types";

type Snapshot = {
  game: GameState;
  derived: DerivedState;
  uiGame: GameState;
  uiDerived: DerivedState;
  mutateGame: (updater: (draft: GameState) => void) => void;
};

type GameLoop = Snapshot & {
  /**
   * What the field draws: the current tick, or a per-frame blend of the last two
   * ticks when smoothing is on. Render-only. A store and not snapshot state, so a
   * frame between ticks redraws the field alone instead of the whole app.
   */
  fieldStore: ValueStore<GameState>;
};

function snapshotFrom(game: GameState): Snapshot {
  return {
    game,
    derived: computeDerived(game),
    uiGame: game,
    uiDerived: computeDerived(game),
    mutateGame: () => {},
  };
}

const SAVE_INTERVAL_MS = 30_000;
const UI_REFRESH_MS = 125;
const MAX_TICKS_PER_FRAME = 180;

/**
 * `smoothField` redraws the field every display frame with unit positions
 * blended between the last two sim ticks (see `interpolateField`), so motion
 * runs at the screen's refresh rate instead of the 30/s tick rate. The blend is
 * published through `fieldStore`; `game` always stays the real tick.
 */
export function useGameLoop(initialGameState: GameState, speedMultiplier = 1, smoothField = true): GameLoop {
  const [snapshot, setSnapshot] = useState<Snapshot>(() => snapshotFrom(cloneGameState(initialGameState)));
  const [fieldStore] = useState(() => createValueStore(snapshot.game));
  const gameRef = useRef<GameState>(snapshot.game);
  const prevTickRef = useRef<GameState>(snapshot.game);
  const smoothRef = useRef(smoothField);
  const speedRef = useRef(speedMultiplier);
  const animFrameRef = useRef(0);
  const accumulatorRef = useRef(0);
  const lastTimeRef = useRef(0);
  const hiddenAtRef = useRef<number | null>(null);
  const lastSaveRef = useRef(0);
  const lastUiRefreshRef = useRef(0);
  const runtimeCarryRef = useRef(0);
  useEffect(() => {
    speedRef.current = speedMultiplier;
    smoothRef.current = smoothField;
  }, [speedMultiplier, smoothField]);

  const mutateGame = useCallback(
    (updater: (draft: GameState) => void) => {
      const next = cloneGameState(gameRef.current);
      updater(next);
      const nextDerived = computeDerived(next);
      gameRef.current = next;
      prevTickRef.current = next;
      fieldStore.set(next);
      setSnapshot((prev) => ({
        ...prev,
        game: next,
        derived: nextDerived,
        uiGame: next,
        uiDerived: nextDerived,
      }));
    },
    [fieldStore]
  );

  useEffect(() => {
    lastTimeRef.current = performance.now();
    lastSaveRef.current = lastTimeRef.current;
    lastUiRefreshRef.current = lastTimeRef.current;

    const frame = (now: number) => {
      if (document.hidden) {
        animFrameRef.current = requestAnimationFrame(frame);
        return;
      }

      const elapsed = now - lastTimeRef.current;
      lastTimeRef.current = now;
      runtimeCarryRef.current += elapsed;
      const maxCatchUp = TICK_MS * Math.min(6 * speedRef.current, MAX_TICKS_PER_FRAME);
      accumulatorRef.current = Math.min(accumulatorRef.current + elapsed * speedRef.current, maxCatchUp);

      let current = gameRef.current;
      let ticked = false;
      while (accumulatorRef.current >= TICK_MS) {
        prevTickRef.current = current;
        current = advanceGame(current);
        accumulatorRef.current -= TICK_MS;
        ticked = true;
      }

      if (ticked) {
        current.stats.runtimeMs += runtimeCarryRef.current;
        runtimeCarryRef.current = 0;
        gameRef.current = current;
      }
      fieldStore.set(
        smoothRef.current
          ? interpolateField(prevTickRef.current, current, accumulatorRef.current / TICK_MS)
          : current
      );

      if (ticked) {
        const nextDerived = computeDerived(current);
        const refreshUi = now - lastUiRefreshRef.current >= UI_REFRESH_MS;
        if (refreshUi) {
          lastUiRefreshRef.current = now;
        }
        setSnapshot((prev) => ({
          ...prev,
          game: current,
          derived: nextDerived,
          uiGame: refreshUi ? current : prev.uiGame,
          uiDerived: refreshUi ? nextDerived : prev.uiDerived,
        }));

        if (now - lastSaveRef.current > SAVE_INTERVAL_MS) {
          lastSaveRef.current = now;
          saveGameState(current);
        }
      }

      animFrameRef.current = requestAnimationFrame(frame);
    };

    animFrameRef.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [fieldStore]);

  useEffect(() => {
    // The 30s autosave alone loses whatever happened since the last one when the
    // tab closes, so flush on hide too (pagehide covers closes Safari reports late).
    // A hidden tab does not tick, so its state was last live at the hide time:
    // stamp saves with that, or closing a hidden tab would forget the hidden stretch.
    const flushSave = () => saveGameState(gameRef.current, hiddenAtRef.current ?? Date.now());
    const onVisibility = () => {
      if (document.hidden) {
        hiddenAtRef.current = Date.now();
        flushSave();
      } else if (hiddenAtRef.current !== null) {
        const awayMs = Date.now() - hiddenAtRef.current;
        lastTimeRef.current = performance.now();
        accumulatorRef.current = 0;
        hiddenAtRef.current = null;
        const next = cloneGameState(gameRef.current);
        if (applyAwayProgress(next, awayMs)) {
          const nextDerived = computeDerived(next);
          gameRef.current = next;
          prevTickRef.current = next;
          fieldStore.set(next);
          setSnapshot((prev) => ({
            ...prev,
            game: next,
            derived: nextDerived,
            uiGame: next,
            uiDerived: nextDerived,
          }));
          // Save the credit now so a quick close cannot credit the same stretch again on load.
          flushSave();
        }
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flushSave);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flushSave);
    };
  }, [fieldStore]);

  return { ...snapshot, mutateGame, fieldStore };
}
