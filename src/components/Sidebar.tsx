import { memo, type ComponentType } from "react";
import { AlertTriangle, Bot, TrendingUp } from "lucide-react";
import { ActivityLog } from "@/components/ActivityLog";
import { onTabs, type MobileTab } from "@/lib/mobileTabs";
import { Cost } from "@/components/Cost";
import { StatTile, UpgradeTile } from "@/components/HudPrimitives";
import { TradeControl } from "@/components/TradeControl";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/cn";
import { idleModeButtonClass, idleModeDotClass, isIdleModeActive } from "@/components/idleModeButton";
import { TICK_MS } from "@/game/constants";
import { nextGoal } from "@/game/nextGoal";
import { tradeOffer } from "@/game/subsystems/trade";
import {
  formatWait,
  purchaseFailReason,
  savedShare,
  secondsUntilAffordable,
  visibleUpgradeDefs,
} from "@/game/purchases";
import type { DerivedState, GameState, UpgradeKey } from "@/game/types";
import { lackingKeys, nextUpgradeCost, fmt, stateSafe } from "@/game/utils";
import { PANEL_CLASS } from "@/theme";

type AutoMaster = GameState["upgradeAutoMaster"];

const MASTER_OPTIONS: { value: AutoMaster; label: string }[] = [
  { value: "all", label: "All" },
  { value: "none", label: "None" },
  { value: "custom", label: "Custom" },
];

type SidebarProps = {
  game: GameState;
  derived: DerivedState;
  upgradeIcons: Record<UpgradeKey, ComponentType<{ className?: string }>>;
  stabilityPct: number;
  onPurchase: (key: UpgradeKey) => void;
  onToggleAuto: (key: UpgradeKey) => void;
  onSetAutoMaster: (master: AutoMaster) => void;
  onSellSurplus: () => void;
  onToggleTradeAuto: () => void;
  /** Which panel shows on phones, where the sidebar is split across tabs. */
  mobileTab: MobileTab;
};

export const Sidebar = memo(function Sidebar({
  game,
  derived,
  upgradeIcons,
  stabilityPct,
  onPurchase,
  onToggleAuto,
  onSetAutoMaster,
  onSellSurplus,
  onToggleTradeAuto,
  mobileTab,
}: SidebarProps) {
  const spawnCadenceSeconds = (derived.progression.spawnIntervalTicks * TICK_MS) / 1000;
  // Buy waits count what the haulers bring in as well as the automatic trickle.
  const rates = {
    ...derived.rates,
    gold: derived.rates.gold + derived.haulRates.gold,
    ore: derived.rates.ore + derived.haulRates.ore,
    gems: derived.rates.gems + derived.haulRates.gems,
    energy: derived.rates.energy + derived.haulRates.energy,
    flux: derived.fluxRate,
  };
  const visibleUpgrades = visibleUpgradeDefs(game, derived);
  const goal = nextGoal(game, derived);

  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-2 lg:h-full lg:overflow-y-auto phone:h-full phone:gap-1.5 phone:overflow-y-auto phone:overscroll-contain",
        onTabs(mobileTab, "upgrades", "colony", "log")
      )}
    >
      <Card className={cn(PANEL_CLASS, "shrink-0 p-3", onTabs(mobileTab, "colony"))}>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-[0.24em] text-white/40">Economy</div>
            <div className="mt-0.5 text-base font-semibold text-white">Autonomous throughput</div>
          </div>
          <div className="rounded-2xl bg-white/10 p-2">
            <TrendingUp className="h-4 w-4 text-white/80" />
          </div>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2 xl:grid-cols-4">
          <StatTile label="Income" value={`${fmt(derived.totalIncome)}/s`} tint="rgba(130,255,210,0.95)" />
          <StatTile
            label="Health"
            value={`${Math.round(derived.colonyHealth)}%`}
            tint={derived.colonyHealth < 72 ? "rgba(255,170,170,0.95)" : "rgba(180,230,255,0.95)"}
          />
          <StatTile label="Prestige" value={`+${game.prestige}`} tint="rgba(255,220,150,0.95)" />
          <StatTile label="Stability" value={`${Math.round(stabilityPct)}%`} tint="rgba(160,235,255,0.95)" />
        </div>

        <div className="mt-2">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-white/40">
            <span>Threat / Defense Balance</span>
            <span>
              {derived.defenseScore.toFixed(1)} : {derived.threatScore.toFixed(1)}
            </span>
          </div>
          <Progress value={stabilityPct} className="mt-1.5 h-2 bg-white/10" />
        </div>

        {game.upgrades.trade > 0 && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="whitespace-nowrap text-[11px] uppercase tracking-[0.2em] text-white/40">
              Trade
              {game.tradeLastGold > 0 && (
                <span className="ml-2 normal-case tracking-normal text-white/60">
                  last <Cost cost={{ gold: game.tradeLastGold }} className="ml-0.5 align-middle" />
                </span>
              )}
            </span>
            <TradeControl
              cooldownTicks={game.tradeCooldown}
              auto={game.tradeAuto}
              offer={tradeOffer(game, derived.progression.tier)}
              onSell={onSellSurplus}
              onToggleAuto={onToggleTradeAuto}
            />
          </div>
        )}
      </Card>

      <Card data-tour="upgrades" className={cn(PANEL_CLASS, "shrink-0 p-3", onTabs(mobileTab, "upgrades"))}>
        <div className="flex items-center justify-between land:hidden">
          <div>
            <div className="text-[10px] uppercase tracking-[0.24em] text-white/40">Automation</div>
            <div className="mt-0.5 text-base font-semibold text-white">Colony brain upgrade queue</div>
          </div>
          <div className="rounded-2xl bg-white/10 p-2">
            <Bot className="h-4 w-4 text-white/80" />
          </div>
        </div>

        <div
          data-tour="autobuy"
          className="mt-2 flex flex-wrap items-center justify-between gap-2 land:mt-0 land:gap-1.5"
        >
          <span className="text-[10px] uppercase tracking-[0.22em] text-white/40">Autobuy</span>
          <div className="flex items-center gap-2.5 phone:w-full phone:flex-wrap phone:gap-1.5 land:contents">
            {/* 4.0 — Idle Mode quick-toggle: one tap flips master to All (the old
                hands-off idle sim); tapping again while on returns to manual.
                4.1.0 — when active it reads as a LIT status indicator (glowing
                emerald + status pip), not just a button. Still toggles. */}
            {(() => {
              const idleActive = isIdleModeActive(game.upgradeAutoMaster);
              return (
                <button
                  type="button"
                  onClick={() => onSetAutoMaster(idleActive ? "none" : "all")}
                  aria-pressed={idleActive}
                  title="Idle Mode: autobuy everything (the classic hands-off sim)"
                  className={idleModeButtonClass(idleActive)}
                >
                  <span className={idleModeDotClass(idleActive)} aria-hidden="true" />
                  Idle Mode
                </button>
              );
            })()}
            <div
              role="group"
              aria-label="Autobuy master switch"
              className="relative grid grid-cols-3 items-center rounded-full border border-white/10 bg-white/5 p-0.5 phone:flex-1"
            >
              {/* The selected fill slides to the chosen segment. */}
              <span
                aria-hidden
                className="seg-thumb pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-full bg-emerald-300/15"
                style={{
                  transform: `translateX(${
                    Math.max(
                      0,
                      MASTER_OPTIONS.findIndex((o) => o.value === game.upgradeAutoMaster)
                    ) * 100
                  }%)`,
                }}
              />
              {MASTER_OPTIONS.map((option) => {
                const active = game.upgradeAutoMaster === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => onSetAutoMaster(option.value)}
                    aria-pressed={active}
                    className={cn(
                      "relative inline-flex min-h-[36px] items-center justify-center rounded-full px-3 text-[10px] font-medium uppercase tracking-[0.18em] transition-colors coarse:min-h-[44px]",
                      active ? "text-emerald-100" : "text-white/45 hover:text-white/75"
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 phone:grid-cols-3 phone:gap-1.5 land:hidden">
          <StatTile label="Active Turrets" value={derived.activeTurrets} tint="rgba(255,255,255,0.95)" />
          <StatTile label="Active Scouts" value={derived.activeScouts} tint="rgba(220,180,255,0.95)" />
          <StatTile label="Sentinels" value={derived.activeSentinels} tint="rgba(251,191,36,0.95)" />
        </div>

        <div className="mt-2 land:mt-1.5" title={goal.full}>
          <div className="flex items-baseline gap-2 text-[11px] uppercase tracking-[0.2em] text-white/40">
            <span className="shrink-0">Next</span>
            <span className="min-w-0 flex-1 truncate normal-case tracking-normal text-white/60">
              <span className="font-semibold text-white/90">{goal.title}</span> {goal.detail}
            </span>
            <span className="shrink-0 tabular-nums">{Math.floor(goal.pct)}%</span>
          </div>
          <Progress
            value={goal.pct}
            label={`Progress to ${goal.title}`}
            className="mt-1.5 h-1.5 bg-white/10"
          />
        </div>

        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 land:grid-cols-1">
          {visibleUpgrades.map((def) => {
            const Icon = upgradeIcons[def.key];
            const cost = nextUpgradeCost(def, game.upgrades[def.key]);
            return (
              <UpgradeTile
                key={def.key}
                def={def}
                level={game.upgrades[def.key]}
                lacking={lackingKeys(cost, game.resources)}
                progress={Math.round(savedShare(cost, game.resources, rates) * 100)}
                reason={purchaseFailReason(game, def.key, { derived })}
                wait={formatWait(secondsUntilAffordable(cost, game.resources, rates))}
                autoOn={game.upgradeAutoFlags[def.key] ?? false}
                onBuy={onPurchase}
                onToggleAuto={onToggleAuto}
                icon={Icon}
              />
            );
          })}
        </div>
      </Card>

      <Card
        className={cn(
          PANEL_CLASS,
          "shrink-0 p-3",
          onTabs(mobileTab, "colony", "log"),
          // The log tab is this card with only the log in it, filling the screen.
          mobileTab === "log" && "phone:flex phone:min-h-0 phone:flex-1 phone:flex-col land:p-1.5"
        )}
      >
        <div className={cn("flex items-center justify-between", onTabs(mobileTab, "colony"))}>
          <div>
            <div className="text-[10px] uppercase tracking-[0.24em] text-white/40">Threat / Activity</div>
            <div className="mt-0.5 text-base font-semibold text-white">Perimeter pressure and logs</div>
          </div>
          <div className="rounded-2xl bg-white/10 p-2">
            <AlertTriangle className="h-4 w-4 text-white/80" />
          </div>
        </div>

        <div className={cn("mt-2 grid grid-cols-2 gap-2", onTabs(mobileTab, "colony"))}>
          <StatTile
            label="Combat Contacts"
            value={derived.visibleCombatThreats}
            tint="rgba(255,170,170,0.95)"
          />
          <StatTile label="Corruptors" value={derived.corruptorCount} tint="rgba(220,170,255,0.95)" />
          <StatTile label="Corrupted Nodes" value={derived.corruptedNodes} tint="rgba(220,170,255,0.95)" />
          <StatTile
            label="Blocked Damage"
            value={fmt(stateSafe(game.stats.blocked))}
            tint="rgba(170,220,255,0.95)"
          />
          <StatTile label="Hostiles Cleared" value={game.stats.hostileKills} tint="rgba(255,220,180,0.95)" />
          <StatTile label="Purges" value={game.stats.purges} tint="rgba(220,190,255,0.95)" />
        </div>

        <div className={cn("mt-2 grid grid-cols-2 gap-2", onTabs(mobileTab, "colony"))}>
          <StatTile
            label="Threat Tier"
            value={`T${derived.progression.rawTier} ${derived.progression.label}`}
            tint="rgba(255,235,185,0.95)"
          />
          <StatTile
            label="Spawn Cadence"
            value={`${spawnCadenceSeconds.toFixed(1)}s`}
            tint={derived.progression.recoveryMode ? "rgba(255,205,205,0.95)" : "rgba(180,235,255,0.95)"}
          />
          <StatTile
            label="Wave Budget"
            value={derived.progression.waveBudget.toFixed(1)}
            tint="rgba(255,190,150,0.95)"
          />
          <StatTile label="Enemy Cap" value={derived.progression.enemyCap} tint="rgba(210,220,255,0.95)" />
        </div>

        {derived.progression.recoveryMode && (
          <div
            className={cn(
              "mt-3 rounded-2xl border border-rose-300/15 bg-rose-300/10 px-3 py-2 text-xs text-rose-100/85",
              onTabs(mobileTab, "colony")
            )}
          >
            Threat director is slowing wave pacing while the colony absorbs pressure.
          </div>
        )}

        <div className={cn("mt-2 grid grid-cols-3 gap-2", onTabs(mobileTab, "colony"))}>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
            <div className="text-[10px] uppercase tracking-[0.2em] text-white/38">Ore Rot</div>
            <div className="mt-1 text-sm font-medium text-white/80">{derived.corruptedByType.ore}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
            <div className="text-[10px] uppercase tracking-[0.2em] text-white/38">Gem Rot</div>
            <div className="mt-1 text-sm font-medium text-white/80">{derived.corruptedByType.gems}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
            <div className="text-[10px] uppercase tracking-[0.2em] text-white/38">Energy Rot</div>
            <div className="mt-1 text-sm font-medium text-white/80">{derived.corruptedByType.energy}</div>
          </div>
        </div>

        <div className={cn("phone:flex phone:min-h-0 phone:flex-1 phone:flex-col", onTabs(mobileTab, "log"))}>
          <ActivityLog log={game.log} archiveLog={game.archiveLog} currentTick={game.timers.tick} />
        </div>
      </Card>
    </div>
  );
});
