import { createInitialGameState, migrateGameState } from "@/game/factories";
import type { GameState } from "@/game/types";

export const SAVE_KEY = "nexusDriftSave";

export function loadSavedState(): GameState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialGameState();

    const parsed = JSON.parse(raw) as Partial<GameState> & { rng?: { state?: number } };
    if (!parsed.resources || !parsed.upgrades) return createInitialGameState();
    return migrateGameState(parsed);
  } catch {
    return createInitialGameState();
  }
}

// Set by clearSavedState so the save-on-hide flush during the reload can't write the wiped run back.
let savesSuppressed = false;

export function saveGameState(state: GameState) {
  if (savesSuppressed) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage failures in quota-limited/private environments.
  }
}

/** Wipe the save for a fresh run. Later saves on this page are dropped; the caller reloads next. */
export function clearSavedState() {
  savesSuppressed = true;
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore storage failures in quota-limited/private environments.
  }
}
