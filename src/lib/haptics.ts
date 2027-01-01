/**
 * Touch feedback: a few named vibration cues. A browser without `navigator.vibrate` (iPhone Safari) does
 * nothing, silently. The cues respect `prefers-reduced-motion` and the player's on/off switch, and
 * never throw. Like sound, the switch has its own storage key so a new game keeps the choice.
 */

export type HapticCue = "buy" | "toggle" | "refused" | "ability";

/** Vibration patterns in milliseconds (on, off, on...). */
export const HAPTIC_PATTERNS: Record<HapticCue, number | number[]> = {
  buy: 12,
  toggle: 6,
  refused: [10, 45, 10],
  ability: 18,
};

const HAPTICS_PREF_KEY = "nexusDriftHaptics";

/** On unless the player turned it off: it does nothing where the browser cannot vibrate. */
export function loadHapticsPref(): boolean {
  try {
    return localStorage.getItem(HAPTICS_PREF_KEY) !== "off";
  } catch {
    return true;
  }
}

export function saveHapticsPref(on: boolean) {
  try {
    localStorage.setItem(HAPTICS_PREF_KEY, on ? "on" : "off");
  } catch {
    // Storage can be blocked (private mode); the switch still works for this visit.
  }
}

let enabled: boolean | null = null;

export function hapticsEnabled(): boolean {
  enabled ??= loadHapticsPref();
  return enabled;
}

export function setHapticsEnabled(on: boolean) {
  enabled = on;
  saveHapticsPref(on);
}

export function hapticsSupported(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
}

function reducedMotion(): boolean {
  try {
    return (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
    );
  } catch {
    return false;
  }
}

/** Fire a cue. Returns true when a vibration was requested. */
export function haptic(cue: HapticCue): boolean {
  try {
    if (!hapticsEnabled() || !hapticsSupported() || reducedMotion()) return false;
    return navigator.vibrate(HAPTIC_PATTERNS[cue]);
  } catch {
    return false;
  }
}
