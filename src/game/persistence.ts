import { createInitialGameState, migrateGameState } from "@/game/factories";
import type { GameState } from "@/game/types";

export const SAVE_KEY = "nexusDriftSave";
// Wall-clock time the saved state was last live, kept beside the save (not in
// GameState) so away progress never touches the sim state or the schema.
const SAVED_AT_KEY = `${SAVE_KEY}:savedAt`;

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

/** `savedAt` = when this state was last live; pass the hide time when saving a tab that is already hidden. */
export function saveGameState(state: GameState, savedAt = Date.now()) {
  if (savesSuppressed) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    localStorage.setItem(SAVED_AT_KEY, String(savedAt));
  } catch {
    // Ignore storage failures in quota-limited/private environments.
  }
}

/** Wipe the save for a fresh run. Later saves on this page are dropped; the caller reloads next. */
export function clearSavedState() {
  savesSuppressed = true;
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(SAVED_AT_KEY);
  } catch {
    // Ignore storage failures in quota-limited/private environments.
  }
}

/** When the loaded save was last live, or null for a fresh run / a save from before away progress. */
export function loadSavedAt(): number | null {
  try {
    const at = Number(localStorage.getItem(SAVED_AT_KEY));
    return Number.isFinite(at) && at > 0 ? at : null;
  } catch {
    return null;
  }
}
