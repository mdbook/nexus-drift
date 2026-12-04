import { Cloud } from "lucide-react";
import { TICK_MS } from "@/game/constants";
import { cn } from "@/lib/cn";

/** Whole seconds left on the bomb at 1x speed, 0 when it is ready. */
function smokeSecondsLeft(cooldownTicks: number): number {
  return Math.max(0, Math.ceil((cooldownTicks * TICK_MS) / 1000));
}

/**
 * 4.16 - the Smoke Bomb on the field: the throw button, which counts down while the bomb recharges,
 * and the Auto switch beside it. Both run off the same cooldown.
 */
export function SmokeControl({
  cooldownTicks,
  auto,
  inDanger,
  onThrow,
  onToggleAuto,
  className,
}: {
  cooldownTicks: number;
  auto: boolean;
  /** A worker has an enemy close enough for the button to have a target. */
  inDanger: boolean;
  onThrow: () => void;
  onToggleAuto: () => void;
  className?: string;
}) {
  const seconds = smokeSecondsLeft(cooldownTicks);
  const ready = seconds === 0;
  const usable = ready && inDanger;
  const title = !ready
    ? `Smoke Bomb ready in ${seconds} sec`
    : inDanger
      ? "Drop smoke on the worker in the most trouble"
      : "Smoke Bomb ready. No worker is in danger";

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <button
        type="button"
        onClick={onThrow}
        disabled={!usable}
        title={title}
        aria-label={ready ? "Throw Smoke Bomb" : `Smoke Bomb ready in ${seconds} seconds`}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-2xl border px-3 text-[11px] font-medium uppercase tracking-[0.16em] transition",
          usable
            ? "border-slate-200/40 bg-slate-200/20 text-white hover:bg-slate-200/30"
            : "cursor-not-allowed border-white/10 bg-black/30 text-white/45"
        )}
      >
        <Cloud className="h-4 w-4" />
        <span>Smoke</span>
        {!ready && <span className="tabular-nums text-white/70">{seconds}s</span>}
      </button>
      <button
        type="button"
        onClick={onToggleAuto}
        aria-pressed={auto}
        aria-label="Throw the Smoke Bomb automatically"
        title={auto ? "Auto on: thrown when a worker is about to be hit" : "Auto off: you throw it"}
        className={cn(
          "inline-flex h-9 items-center justify-center rounded-2xl border px-3 text-[9px] font-medium uppercase tracking-[0.18em] transition-colors",
          auto
            ? "border-emerald-300/30 bg-emerald-300/15 text-emerald-100"
            : "border-white/10 bg-black/30 text-white/40 hover:text-white/70"
        )}
      >
        Auto
      </button>
    </div>
  );
}
