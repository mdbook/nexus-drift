import { createInitialGameState, migrateGameState, SCHEMA_VERSION } from "@/game/factories";
import type { GameState } from "@/game/types";
import { createValueStore } from "@/lib/valueStore";

export const SAVE_KEY = "nexusDriftSave";
// Wall-clock time the saved state was last live, kept beside the save (not in
// GameState) so away progress never touches the sim state or the schema.
const SAVED_AT_KEY = `${SAVE_KEY}:savedAt`;

// Saves that could not be loaded are copied to `<prefix><time>`, so a later one never replaces an earlier one.
export const BACKUP_KEY_PREFIX = `${SAVE_KEY}:backup:`;

export type SaveNoticeReason = "changed-elsewhere" | "newer-save" | "broken-save" | "backup-failed";

/** A save problem the player has to know about. Page state, never part of GameState. */
export type SaveNotice = { kind: "save-notice"; id: string; reason: SaveNoticeReason };

export const saveNoticeStore = createValueStore<SaveNotice | null>(null);

function notify(reason: SaveNoticeReason) {
  saveNoticeStore.set({ kind: "save-notice", id: `save:${reason}`, reason });
}

// The raw save as this tab last read or wrote it. Anything else in storage came from another tab.
let lastSeenSave: string | null = null;

// Once true, this page never writes the save again.
let savesStopped = false;

function stopSaving(reason: SaveNoticeReason) {
  savesStopped = true;
  notify(reason);
}

function isNewerSave(raw: string | null): boolean {
  if (!raw) return false;
  try {
    const version = (JSON.parse(raw) as { schemaVersion?: unknown } | null)?.schemaVersion;
    return typeof version === "number" && version > SCHEMA_VERSION;
  } catch {
    return false;
  }
}

/** Move an unloadable save to a backup key. If the copy fails, the save stays put and this page never writes. */
function backUpBrokenSave(raw: string) {
  try {
    localStorage.setItem(`${BACKUP_KEY_PREFIX}${Date.now()}`, raw);
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(SAVED_AT_KEY);
    lastSeenSave = null;
    notify("broken-save");
  } catch {
    stopSaving("backup-failed");
  }
}

export function loadSavedState(): GameState {
  let raw: string | null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
  } catch {
    return createInitialGameState();
  }
  lastSeenSave = raw;
  if (!raw) return createInitialGameState();
  if (isNewerSave(raw)) {
    stopSaving("newer-save");
    return createInitialGameState();
  }

  try {
    const parsed = JSON.parse(raw) as Partial<GameState> & { rng?: { state?: number } };
    if (parsed.resources && parsed.upgrades) return migrateGameState(parsed);
  } catch {
    // Falls through to the backup below.
  }
  backUpBrokenSave(raw);
  return createInitialGameState();
}

/**
 * `savedAt` = when this state was last live; pass the hide time when saving a tab that is already hidden.
 * If another tab changed or wiped the save since this one last touched it, this tab stops saving for good.
 */
export function saveGameState(state: GameState, savedAt = Date.now()) {
  if (savesStopped) return;
  try {
    if (localStorage.getItem(SAVE_KEY) !== lastSeenSave) {
      stopSaving("changed-elsewhere");
      return;
    }
    const raw = JSON.stringify(state);
    localStorage.setItem(SAVE_KEY, raw);
    lastSeenSave = raw;
    localStorage.setItem(SAVED_AT_KEY, String(savedAt));
  } catch {
    // Ignore storage failures in quota-limited/private environments.
  }
}

/**
 * Wipe the save for a fresh run. Later saves on this page are dropped, so the save-on-hide flush during
 * the caller's reload can't write the wiped run back. A save from a newer version is left in place.
 */
export function clearSavedState() {
  savesStopped = true;
  try {
    if (isNewerSave(localStorage.getItem(SAVE_KEY))) return;
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(SAVED_AT_KEY);
  } catch {
    // Ignore storage failures in quota-limited/private environments.
  }
}

/** When the loaded save was last live, or null for a fresh run / a save from before away progress. */
export function loadSavedAt(): number | null {
  // The stored save was not loaded, so its time says nothing about the run on this page.
  if (savesStopped) return null;
  try {
    const at = Number(localStorage.getItem(SAVED_AT_KEY));
    return Number.isFinite(at) && at > 0 ? at : null;
  } catch {
    return null;
  }
}
