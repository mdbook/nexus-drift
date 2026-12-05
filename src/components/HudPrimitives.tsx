import { memo, useMemo, useState, type ComponentType, type CSSProperties, type ReactNode } from "react";
import { Clock } from "lucide-react";
import { Cost } from "@/components/Cost";
import type { PurchaseFailReason } from "@/game/purchases";
import type { StatusTone, UpgradeDef, UpgradeKey } from "@/game/types";
import { costWords, fmt, nextUpgradeCost } from "@/game/utils";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/cn";

export function StatusBadge({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  // A readout, not a button: coloured text and a dot, no pill behind it.
  const [textClass, dotClass] =
    tone === "danger"
      ? ["text-rose-200", "bg-rose-300"]
      : tone === "toxic"
        ? ["text-fuchsia-200", "bg-fuchsia-300"]
        : tone === "ready"
          ? ["text-emerald-200", "bg-emerald-300"]
          : ["text-cyan-200", "bg-cyan-300"];

  return (
    <div
      className={cn(
        "flex items-center gap-1.5 whitespace-nowrap px-1 py-2 text-[11px] uppercase tracking-[0.22em]",
        textClass
      )}
    >
      <span aria-hidden className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotClass)} />
      {children}
    </div>
  );
}

export function ResourcePill({
  label,
  value,
  rate,
  icon: Icon,
  tint,
  compact = false,
}: {
  label: string;
  value: number;
  rate: number;
  icon: ComponentType<{ className?: string; style?: CSSProperties }>;
  tint: string;
  /** Full screen field: a small pill that floats over the sky. Phones drop the rate to fit one row sideways. */
  compact?: boolean;
}) {
  const rateText = `${rate >= 0 ? "+" : ""}${rate.toFixed(2)}/s`;
  if (compact) {
    return (
      <div
        aria-label={label}
        title={label}
        className="flex items-center gap-1.5 rounded-md border border-white/10 bg-slate-950/85 py-1 pl-2 pr-2.5"
      >
        <Icon className="h-3.5 w-3.5" style={{ color: tint }} />
        <span className="text-sm font-semibold leading-5 text-white">{fmt(value)}</span>
        <span className="text-[11px] font-medium phone:hidden" style={{ color: tint }}>
          {rateText}
        </span>
      </div>
    );
  }
  return (
    // Phones: the icon stands in for the label and the rate sits under the amount (beside it when sideways).
    <div
      aria-label={label}
      className="flex items-center gap-2.5 px-3 py-1.5 lg:border-l lg:border-white/10 lg:first:border-l-0 lg:first:pl-1 phone:grid phone:grid-cols-[auto_minmax(0,1fr)] phone:gap-x-1.5 phone:gap-y-0 phone:px-2 phone:py-1 land:grid-cols-[auto_auto_minmax(0,1fr)]"
    >
      <div className="phone:row-span-2 land:row-span-1">
        <Icon className="h-5 w-5 phone:h-4 phone:w-4" style={{ color: tint }} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[10px] uppercase tracking-[0.22em] text-white/45 phone:hidden">{label}</div>
        <div className="text-lg font-semibold leading-6 text-white phone:text-sm phone:leading-4">
          {fmt(value)}
        </div>
      </div>
      <div className="text-right phone:text-left land:text-right">
        <div className="text-[10px] uppercase tracking-[0.2em] text-white/35 phone:hidden">rate</div>
        <div className="text-sm font-medium phone:text-[10px] phone:leading-3" style={{ color: tint }}>
          {rateText}
        </div>
      </div>
    </div>
  );
}

/** The on/off mark of an Auto switch: a filled square when on, an empty one when off. */
export function AutoMark({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={cn("h-1.5 w-1.5 shrink-0", on ? "bg-emerald-300" : "border border-white/35")}
    />
  );
}

export function StatTile({ label, value, tint }: { label: string; value: string | number; tint?: string }) {
  return (
    <div className="border-l border-white/10 py-0.5 pl-3">
      <div className="text-[10px] uppercase tracking-[0.22em] text-white/40">{label}</div>
      <div className="text-lg font-semibold leading-6" style={{ color: tint ?? "rgba(255,255,255,0.95)" }}>
        {value}
      </div>
    </div>
  );
}

/**
 * What the buy slot says for each unpurchasable reason. Tones stay inside the existing HUD
 * vocabulary (§Indicator Conventions): emerald `ready` for a live buy, amber `warn` for a tier
 * gate, cyan `calm` for a hard cap, and the muted white wash for the ordinary "save up" state,
 * which shows the wait until the upgrade is affordable when passive income will get there.
 * Only a live buy is a button; every other state is plain status text.
 */
function buyState(reason: PurchaseFailReason | undefined, minTier?: number, wait = "") {
  switch (reason) {
    case undefined:
      return { label: "Buy", title: "Purchase next level", tone: "text-emerald-100" };
    case "locked":
      return {
        label: "Locked",
        title: minTier !== undefined ? `Requires threat tier ${minTier}` : "Locked",
        tone: "text-amber-100/80",
      };
    case "maxed":
      return { label: "Maxed", title: "Fully upgraded", tone: "text-cyan-100/70" };
    case "insufficient":
      return wait
        ? { label: wait, title: `Affordable in about ${wait}`, tone: "text-white/60" }
        : { label: "Save up", title: "Not enough resources yet", tone: "text-white/40" };
  }
}

/** Row height shared by the buy button and the status that replaces it, so a tile does not jump when it flips. */
const BUY_SLOT = "min-h-[40px] lg:min-h-[32px] coarse:min-h-[44px]";

/** Memoized: every prop is a primitive or a stable reference, so a tile redraws only when its own readout changes. */
export const UpgradeTile = memo(function UpgradeTile({
  def,
  level,
  lacking,
  progress,
  reason,
  wait,
  autoOn,
  onBuy,
  onToggleAuto,
  icon: Icon,
}: {
  def: UpgradeDef;
  level: number;
  /** Comma list of the resources the next level's price still needs ("gold,ore"); empty when affordable. */
  lacking: string;
  /** How much of the slowest part of the price is saved, 0 to 100. Drawn only while a wait is shown. */
  progress: number;
  /** Why this tile can't be bought right now; `undefined` means purchasable. */
  reason: PurchaseFailReason | undefined;
  /** Short "time until affordable" label ("45 sec", "3 min"); empty when unknown. */
  wait?: string;
  /** Current per-upgrade autobuy opt-in (`upgradeAutoFlags[key] ?? false`). */
  autoOn: boolean;
  onBuy: (key: UpgradeKey) => void;
  onToggleAuto: (key: UpgradeKey) => void;
  icon: ComponentType<{ className?: string }>;
}) {
  const purchasable = reason === undefined;
  const buy = buyState(reason, def.minTier, wait);
  const cost = useMemo(() => nextUpgradeCost(def, level), [def, level]);
  // The level flashes when it changes under the player, not when the tile first appears.
  const [firstLevel] = useState(level);
  const landed = level !== firstLevel;
  // Bumped by a tap on the flat slot: restarts the shake and the red flash on the missing prices.
  const [refuse, setRefuse] = useState(0);

  return (
    <div
      className={cn(
        // A column, so the buy row can sit on the bottom edge and line up with its neighbours in the grid row.
        "relative flex flex-col border-t px-1 pb-1 pt-2.5 transition-colors",
        purchasable ? "border-emerald-300/40" : "border-white/10"
      )}
    >
      {landed && (
        <span
          key={level}
          aria-hidden
          className="tile-flash pointer-events-none absolute inset-0"
        />
      )}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Icon className="h-4 w-4 shrink-0 text-white/85" />
          <div className="min-w-0 text-sm font-medium leading-tight text-white">{def.label}</div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleAuto(def.key)}
            aria-pressed={autoOn}
            aria-label={`Toggle autobuy for ${def.label}`}
            title={autoOn ? "Autobuy on (when master is Custom)" : "Autobuy off"}
            className={cn(
              "inline-flex min-h-[36px] items-center gap-1.5 px-1 text-[9px] font-medium uppercase tracking-[0.18em] transition-colors lg:min-h-[28px] coarse:min-h-[44px] coarse:min-w-[44px]",
              autoOn ? "pop-in text-emerald-200" : "text-white/40 hover:text-white/70"
            )}
          >
            <AutoMark on={autoOn} />
            Auto
          </button>
          <div
            key={level}
            className={cn(
              "min-w-[3ch] text-right text-[11px] tabular-nums text-white/50",
              landed && "level-flash"
            )}
          >
            Lv {level}
          </div>
        </div>
      </div>
      <div className="mt-1.5 text-[11px] leading-snug text-white/45">{def.effectText}</div>
      <div
        key={`row-${refuse}`}
        onAnimationEnd={(event) =>
          (event.animationName === "rowShake" || event.animationName === "costRefuse") && setRefuse(0)
        }
        className={cn(
          "mt-auto flex items-center justify-between gap-2 pt-1.5 text-[11px] uppercase tracking-[0.18em]",
          refuse > 0 && "row-shake"
        )}
      >
        {purchasable ? (
          <button
            key={`buy-${level}`}
            type="button"
            onClick={() => onBuy(def.key)}
            title={buy.title}
            aria-label={`Buy ${def.label} for ${costWords(cost)}`}
            className={cn(
              BUY_SLOT,
              "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded border border-emerald-200/60 bg-emerald-400 px-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-950 transition-colors hover:bg-emerald-300 active:bg-emerald-200",
              landed && "buy-land"
            )}
          >
            {buy.label}
          </button>
        ) : (
          // Not a button: no border, no fill. A tap that lands here is refused: the row shakes and
          // the missing prices flash red (and the phone ticks twice).
          <div
            role="status"
            title={buy.title}
            onClick={() => {
              setRefuse((n) => n + 1);
              haptic("refused");
            }}
            className={cn(BUY_SLOT, "relative flex shrink-0 items-center font-medium", buy.tone)}
          >
            <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums">
              {wait && <Clock aria-hidden className="h-3 w-3" />}
              {buy.label}
            </span>
            {wait && (
              <span
                aria-hidden
                className="absolute inset-x-0 bottom-0.5 h-[3px] overflow-hidden bg-white/10"
              >
                <span
                  className="block h-full bg-sky-300/70 transition-[width] duration-500"
                  style={{ width: `${Math.round(progress)}%` }}
                />
              </span>
            )}
          </div>
        )}
        {reason !== "maxed" && (
          <Cost
            key={level}
            cost={cost}
            lacking={lacking}
            refuse={refuse > 0}
            className={cn("text-[12px] normal-case tracking-normal", landed && "cost-in")}
          />
        )}
      </div>
    </div>
  );
});
