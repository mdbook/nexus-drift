import type { ComponentType } from "react";
import { Bot, Radar, ScrollText, TrendingUp } from "lucide-react";
import { cn } from "@/lib/cn";
import type { MobileTab } from "@/lib/mobileTabs";

const TABS: readonly {
  key: MobileTab;
  label: string;
  /** Sideways the field never leaves the screen, so its tab holds the field's status readouts. */
  landscapeLabel?: string;
  icon: ComponentType<{ className?: string }>;
}[] = [
  { key: "field", label: "Field", landscapeLabel: "Status", icon: Radar },
  { key: "upgrades", label: "Upgrades", icon: Bot },
  { key: "colony", label: "Colony", icon: TrendingUp },
  { key: "log", label: "Log", icon: ScrollText },
];

/** Tab bar for phones: along the bottom when upright, down the right edge when sideways. Phones only. */
export function MobileTabBar({
  tab,
  onChange,
  readyUpgrades,
  landscape,
}: {
  tab: MobileTab;
  onChange: (tab: MobileTab) => void;
  /** How many upgrades can be bought right now, shown on the Upgrades tab. */
  readyUpgrades: number;
  landscape: boolean;
}) {
  return (
    <nav
      aria-label="Sections"
      className="hidden shrink-0 gap-1 border-t border-white/10 phone:flex land:flex-col land:justify-around land:border-l land:border-t-0"
    >
      {TABS.map(({ key, label, landscapeLabel, icon: Icon }) => {
        const active = tab === key;
        const text = (landscape && landscapeLabel) || label;
        const ready = key === "upgrades" ? readyUpgrades : 0;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            aria-pressed={active}
            aria-label={ready > 0 ? `${text}, ${ready} ready to buy` : text}
            className={cn(
              "flex min-h-[48px] flex-1 flex-col items-center justify-center gap-1 border-t-2 text-[10px] uppercase tracking-[0.18em] transition-colors land:w-[58px] land:flex-none land:text-[9px] land:tracking-[0.06em]",
              active
                ? "border-cyan-200/70 text-white land:border-l-2 land:border-t-0"
                : "border-transparent text-white/45 land:border-l-2 land:border-t-0"
            )}
          >
            <span className="relative">
              <Icon className="h-4 w-4" />
              {ready > 0 && (
                <span className="absolute -right-3.5 -top-1.5 min-w-[16px] rounded-full bg-emerald-300 px-1 text-center text-[9px] font-semibold leading-4 tracking-normal text-emerald-950">
                  {ready}
                </span>
              )}
            </span>
            {text}
          </button>
        );
      })}
    </nav>
  );
}
