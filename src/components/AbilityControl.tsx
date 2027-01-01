import { useState, type ComponentType, type ReactNode } from "react";
import { AutoMark } from "@/components/HudPrimitives";
import { cooldownSeconds } from "@/game/utils";
import { cn } from "@/lib/cn";

/**
 * An ability the player can fire by hand or leave on Auto: the use button, which counts down while
 * the ability recharges, and the Auto switch beside it. Both run off the same cooldown.
 */
export function AbilityControl({
  icon: Icon,
  label,
  detail,
  cooldownTicks,
  usable,
  title,
  ariaLabel,
  auto,
  autoAriaLabel,
  autoTitle,
  onUse,
  onToggleAuto,
  className,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  /** Shown after the label while the ability is ready, e.g. what using it would bring. */
  detail?: ReactNode;
  cooldownTicks: number;
  /** Ready and worth using right now. */
  usable: boolean;
  title: string;
  ariaLabel: string;
  auto: boolean;
  autoAriaLabel: string;
  autoTitle: string;
  onUse: () => void;
  onToggleAuto: () => void;
  className?: string;
}) {
  const seconds = cooldownSeconds(cooldownTicks);
  // Counts uses, so each one restarts the quick flash on the button.
  const [fired, setFired] = useState(0);

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <button
        type="button"
        onClick={() => {
          setFired((n) => n + 1);
          onUse();
        }}
        disabled={!usable}
        title={title}
        aria-label={ariaLabel}
        className={cn(
          "relative inline-flex h-9 coarse:h-11 items-center gap-1.5 whitespace-nowrap rounded border px-3 text-[11px] font-medium uppercase tracking-[0.16em] transition",
          usable
            ? "border-slate-200/40 bg-slate-700 text-white hover:bg-slate-600"
            : "cursor-not-allowed border-white/10 bg-slate-950 text-white/45"
        )}
      >
        {fired > 0 && (
          <span
            key={fired}
            aria-hidden
            className="fire-flash pointer-events-none absolute inset-0 rounded-2xl"
          />
        )}
        <Icon className="h-4 w-4" />
        <span>{label}</span>
        {seconds > 0 ? (
          <span className="tabular-nums text-white/70">{seconds}s</span>
        ) : (
          detail && <span className="tabular-nums normal-case tracking-normal">{detail}</span>
        )}
      </button>
      <button
        type="button"
        onClick={onToggleAuto}
        aria-pressed={auto}
        aria-label={autoAriaLabel}
        title={autoTitle}
        className={cn(
          // Solid backing: these sit over the field, and a node behind bare text runs into it.
          "inline-flex h-9 coarse:h-11 items-center gap-1.5 rounded bg-slate-950 px-2 text-[9px] font-medium uppercase tracking-[0.18em] transition-colors",
          auto ? "pop-in text-emerald-200" : "text-white/40 hover:text-white/70"
        )}
      >
        <AutoMark on={auto} />
        Auto
      </button>
    </div>
  );
}
