import type { GameState } from "@/game/types";

/**
 * 4.1.0 — the sidebar "Idle Mode" control. When the autobuy master is "all" the
 * colony is in the classic hands-off idle sim, so the control reads as a lit
 * status label ("mode: idle / hands-off") rather than a plain button; when it
 * is not "all" it renders as a normal button. It always stays a toggle.
 *
 * Pure helpers (no React) so the active-state logic is unit-testable in the
 * node test env without rendering the component. `active` is the single source of
 * truth and equals `game.upgradeAutoMaster === "all"`.
 */
export function isIdleModeActive(master: GameState["upgradeAutoMaster"]): boolean {
  return master === "all";
}

/** Tailwind classes for the Idle Mode button. Active = emerald text (the
 *  existing `ready` tone), inactive = muted text. No box, no glow. */
export function idleModeButtonClass(active: boolean): string {
  const base =
    "inline-flex min-h-[36px] items-center gap-1.5 coarse:min-h-[44px] whitespace-nowrap px-1 text-[10px] font-medium uppercase tracking-[0.18em] transition-colors";
  const state = active ? "text-emerald-200" : "text-white/45 hover:text-white/75";
  return `${base} ${state}`;
}

/** Classes for the small leading status dot: a filled emerald square when lit,
 *  a dim outline otherwise. */
export function idleModeDotClass(active: boolean): string {
  return active
    ? "pop-in h-1.5 w-1.5 shrink-0 bg-emerald-300"
    : "h-1.5 w-1.5 shrink-0 border border-white/35";
}
