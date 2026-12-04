import { useFps } from "@/hooks/useFps";

/**
 * Admin-only render-framerate readout. Mounted only while admin mode is active
 * (see `App.tsx`), so the underlying `requestAnimationFrame` measurement loop
 * never runs during normal play. Purely presentational: reads no game/sim
 * state and mutates nothing.
 *
 * Sits in the bottom-left corner of the field. `pointer-events-none` guarantees
 * it can never intercept a click on gameplay controls even if something ever
 * overlaps it; `z-40` keeps it under the admin panel (`z-50`).
 */
export function FpsOverlay() {
  const { fps, frameTimeMs } = useFps(true);

  return (
    <div
      className="pointer-events-none fixed bottom-3 left-3 z-40 select-none rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 font-mono text-[11px] leading-tight text-white/70 shadow-hud backdrop-blur-xl"
      aria-hidden="true"
    >
      <div className="text-[9px] uppercase tracking-[0.28em] text-cyan-100/55">FPS</div>
      <div className="mt-0.5 flex items-baseline gap-2">
        <span className="text-base font-semibold tabular-nums text-white">{fps}</span>
        <span className="tabular-nums text-white/45">{frameTimeMs.toFixed(1)} ms</span>
      </div>
    </div>
  );
}
