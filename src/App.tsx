import { memo, type ComponentType } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Bot,
  Cpu,
  Crosshair,
  Droplets,
  ExternalLink,
  Hammer,
  Handshake,
  Orbit,
  Maximize2,
  Minimize2,
  Pickaxe,
  PlugZap,
  Radar,
  Rocket,
  Shield,
  Swords,
  ShieldHalf,
  Cloud,
  Wind,
  Vibrate,
  VibrateOff,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { Background } from "@/components/Background";
import { RESOURCE_VISUALS } from "@/components/resourceVisuals";
import { useCoarsePointer } from "@/hooks/useCoarsePointer";
import { useHaptics } from "@/hooks/useHaptics";
import { haptic, hapticsSupported } from "@/lib/haptics";
import { useTooltip } from "@/hooks/useTooltip";
import { TooltipPanel } from "@/components/Tooltip";
import { useVersionCheck } from "@/hooks/useVersionCheck";
import { EventBackdrop } from "@/components/EventBackdrop";
import { EventChip } from "@/components/EventChip";
import { FieldStatsStrip } from "@/components/FieldStatsStrip";
import { FieldSvg } from "@/components/FieldSvg";
import { FpsOverlay } from "@/components/FpsOverlay";
import { AdminPanel } from "@/components/AdminPanel";
import { ResourcePill, StatusBadge } from "@/components/HudPrimitives";
import { Sidebar } from "@/components/Sidebar";
import { PulseControl } from "@/components/PulseControl";
import { SmokeControl } from "@/components/SmokeControl";
import { MobileTabBar } from "@/components/MobileTabs";
import { onTabs, type MobileTab } from "@/lib/mobileTabs";
import { useLandscapePhone } from "@/hooks/useLandscapePhone";
import { UpgradeIndicatorRail } from "@/components/UpgradeIndicatorRail";
import { AchievementsModal } from "@/components/AchievementsModal";
import { useFieldFullscreen } from "@/hooks/useFieldFullscreen";
import { NotificationStack, type NotificationAction } from "@/components/NotificationStack";
import { Tour } from "@/components/Tour";
import { dismissNotification } from "@/game/notifications";
import { WikiOverlay } from "@/components/WikiOverlay";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CHANGELOG, CURRENT_VERSION } from "@/changelog";
import { PANEL_CLASS } from "@/theme";
import {
  ACHIEVEMENT_DEFS,
  clickDyingEnemy,
  clickProjectile,
  completeManualOverride,
  inspectEventTag,
  recordAchievementsOpen,
  recordChangelogOpen,
  recordManualPurchase,
  recoverLostDrone,
  spotTourist,
  unlockSecretAchievement,
  witnessAnomaly,
} from "@/game/achievements";
import type { AchievementId, AchievementRarity } from "@/game/achievements";
import { resourceDefs } from "@/game/data";
import { computeUnlockedLore } from "@/game/lore";
import { getEventDef } from "@/game/events/eventDefs";
import {
  cancelWorkerOrder,
  cancelWorkerOrderToNode,
  clearLeadPoint,
  setLeadPoint,
  suggestDefensePriority,
  suggestWorkerHome,
  suggestWorkerToNode,
} from "@/game/interactions";
import { FieldPopover, type PopoverTarget } from "@/components/FieldPopover";
import { V4OnboardingCard } from "@/components/V4OnboardingCard";
import { applyAwayProgress } from "@/game/awayProgress";
import { clearSavedState, loadSavedAt, loadSavedState } from "@/game/persistence";
import {
  purchaseFailReason,
  purchaseUpgrade,
  setUpgradeAutoFlag,
  setUpgradeAutoMaster,
  visibleUpgradeDefs,
} from "@/game/purchases";
import type { GameState, UpgradeKey } from "@/game/types";
import { clamp, dayFactor, fmt, appendLog } from "@/game/utils";
import { cn } from "@/lib/cn";
import { isBetaBuild } from "@/lib/isBetaBuild";
import { ADMIN_SPEED_PRESETS } from "@/game/adminCommands";
import { useGameLoop } from "@/hooks/useGameLoop";
import { firePulseByHand, pulseHasTarget, pulseReady } from "@/game/subsystems/nexusPulse";
import { sellSurplusByHand } from "@/game/subsystems/trade";
import { smokeTarget, throwSmoke } from "@/game/subsystems/workerDefense";
import { useLowFxMode } from "@/hooks/useLowFxMode";
import { useSound } from "@/hooks/useSound";
import { INITIAL_MANUAL_OVERRIDE_SEQUENCE, recordManualOverrideClick } from "@/lib/manualOverride";

function useAdminPanel() {
  const [open, setOpen] = useState(false);
  const timestamps = useRef<number[]>([]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "Space" || event.target !== document.body) return;
      event.preventDefault();
      const now = Date.now();
      timestamps.current = [...timestamps.current.filter((timestamp) => now - timestamp < 1500), now];
      if (timestamps.current.length >= 5) {
        timestamps.current = [];
        setOpen((value) => !value);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return { open, setOpen };
}

const upgradeIcons: Record<UpgradeKey, ComponentType<{ className?: string }>> = {
  miner: Pickaxe,
  drill: Hammer,
  reactor: Cpu,
  bot: Bot,
  turret: Crosshair,
  shield: Shield,
  scout: Radar,
  arsenal: Swords,
  foundry: Cpu,
  sentinel: Crosshair,
  archive: Bot,
  focusedBeam: Zap,
  missileLauncher: Rocket,
  tar: Droplets,
  dodge: Wind,
  packShield: ShieldHalf,
  smoke: Cloud,
  shock: PlugZap,
  trade: Handshake,
  nexusPulse: Orbit,
};

const PUBLIC_SPEEDS = [1, 2, 4] as const;
const SOURCE_URL = "https://github.com/mdbook/nexus-drift";
const SPEED_TOOLTIP: Record<number, string> = {
  1: "Normal speed — standard simulation rate.",
  2: "2× speed — double tick rate, useful for mid-game grinding.",
  4: "4× speed — fast-forward through long upgrade waits.",
  10: "10× speed — admin fast-forward for setup checks.",
  20: "20× speed — admin stress speed; watch active wave pressure.",
  100: "100× speed — admin burst mode with catch-up capped to protect frame time.",
};

function isPublicSpeed(value: number): value is (typeof PUBLIC_SPEEDS)[number] {
  return PUBLIC_SPEEDS.includes(value as (typeof PUBLIC_SPEEDS)[number]);
}

function SpeedButton({ value, active, onClick }: { value: number; active: boolean; onClick: () => void }) {
  const id = `speed-btn-${value}`;
  const { open, triggerRef, triggerProps, anchor } = useTooltip(id, 200);
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={onClick}
        aria-pressed={active}
        aria-label={`${value}× game speed`}
        className={`rounded-lg border px-2.5 py-1 text-xs transition-colors ${
          active
            ? "pop-in border-cyan-200/30 bg-white/12 text-white"
            : "border-transparent text-white/45 hover:text-white"
        }`}
        {...triggerProps}
      >
        {value}x
      </button>
      <TooltipPanel id={id} open={open} anchor={anchor} width={200}>
        <p className="text-xs leading-5 text-white/75">{SPEED_TOOLTIP[value]}</p>
      </TooltipPanel>
    </>
  );
}

const NEW_GAME_CONFIRM_MS = 4000;

function NewGameButton({ onClick }: { onClick: () => void }) {
  const id = "new-game-btn";
  const { open, triggerRef, triggerProps, anchor } = useTooltip(id, 200);
  // Wiping the save takes two clicks: the first arms the button for a few seconds.
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(false), NEW_GAME_CONFIRM_MS);
    return () => window.clearTimeout(timer);
  }, [armed]);
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={cn(
          "text-xs transition-colors",
          armed ? "text-rose-300 hover:text-rose-200" : "text-white/40 hover:text-white/75"
        )}
        onClick={() => (armed ? onClick() : setArmed(true))}
        {...triggerProps}
      >
        {armed ? "Wipe save? Click again" : "New Game"}
      </button>
      <TooltipPanel id={id} open={open} anchor={anchor} width={200} borderClass="border-rose-500/30">
        <p className="text-xs leading-5 text-white/75">Wipes your save and starts a fresh run.</p>
      </TooltipPanel>
    </>
  );
}

function HeaderControls({
  speed,
  setSpeed,
  speedOptions,
  onNewGame,
  onTour,
  soundOn,
  onToggleSound,
  hapticsOn,
  onToggleHaptics,
}: {
  speed: number;
  setSpeed: (value: number) => void;
  speedOptions: readonly number[];
  onNewGame: () => void;
  onTour: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  hapticsOn: boolean;
  onToggleHaptics: () => void;
}) {
  const coarse = useCoarsePointer();
  const HapticsIcon = hapticsOn ? Vibrate : VibrateOff;
  const SoundIcon = soundOn ? Volume2 : VolumeX;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-3 phone:order-3 phone:mt-0 phone:gap-2">
      <div className="flex items-center gap-1 rounded-2xl border border-white/10 bg-black/25 px-2 py-1 phone:px-1 phone:py-0.5">
        {speedOptions.map((value) => (
          <SpeedButton key={value} value={value} active={speed === value} onClick={() => setSpeed(value)} />
        ))}
      </div>
      <NewGameButton onClick={onNewGame} />
      <button
        type="button"
        className="text-xs text-white/40 transition-colors hover:text-white/75"
        onClick={onTour}
      >
        Tour
      </button>
      <button
        type="button"
        aria-pressed={soundOn}
        aria-label="Sound"
        title={soundOn ? "Sound is on. Click to turn it off" : "Quiet sound cues. Off by default"}
        className={cn(
          "text-xs transition-colors",
          soundOn ? "text-white/75 hover:text-white" : "text-white/40 hover:text-white/75"
        )}
        onClick={onToggleSound}
      >
        <span className="phone:hidden">{soundOn ? "Sound on" : "Sound off"}</span>
        {/* Phones have no room for the words beside the Source link. */}
        <SoundIcon className="hidden h-4 w-4 phone:block" />
      </button>
      {/* Only where a touch screen can vibrate: on a desktop or an iPhone the switch would do nothing. */}
      {coarse && hapticsSupported() && (
        <button
          type="button"
          aria-pressed={hapticsOn}
          aria-label="Haptics"
          title={hapticsOn ? "Haptics are on. Tap to turn them off" : "Tiny vibrations on taps"}
          className={cn(
            "text-xs transition-colors",
            hapticsOn ? "text-white/75 hover:text-white" : "text-white/40 hover:text-white/75"
          )}
          onClick={onToggleHaptics}
        >
          <span className="phone:hidden">{hapticsOn ? "Haptics on" : "Haptics off"}</span>
          <HapticsIcon className="hidden h-4 w-4 phone:block" />
        </button>
      )}
    </div>
  );
}

const SectorStatusCard = memo(function SectorStatusCard({
  game,
  derived,
  xpPct,
  inPanel = false,
  className,
}: {
  game: ReturnType<typeof useGameLoop>["uiGame"];
  derived: ReturnType<typeof useGameLoop>["uiDerived"];
  xpPct: number;
  /** Rendered inside the side panel (phone held sideways) instead of on the page. */
  inPanel?: boolean;
  className?: string;
}) {
  return (
    <Card
      className={cn(
        PANEL_CLASS,
        "p-3",
        // The smallest upright phones give this row to the field: the combo also shows in the stats row.
        inPanel
          ? "shrink-0"
          : "order-1 mb-3 lg:absolute lg:top-4 lg:right-4 lg:order-none lg:mb-0 lg:min-w-[380px] phone:order-2 phone:mb-1.5 phone:px-3 phone:py-1.5 [@media(orientation:portrait)_and_(max-height:600px)]:hidden",
        className
      )}
    >
      <div className="hidden lg:flex lg:items-center lg:justify-between lg:gap-4">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold text-white">x{game.combo.toFixed(1)}</span>
          {/* Small laptops (lg up to xl): shorter, so the card clears the version, beta and source pills. */}
          <span className="text-xs uppercase tracking-[0.2em] text-white/40">
            <span className="hidden xl:inline">combo · </span>lv {game.level}
          </span>
        </div>
        <Progress value={xpPct} className="hidden h-1.5 w-24 bg-white/10 xl:block" />
        <div className="flex gap-2">
          <StatusBadge tone={derived.hostilePressure ? "danger" : "calm"}>
            {derived.hostilePressure ? "Perimeter Hot" : "Stable"}
          </StatusBadge>
          <StatusBadge tone={derived.corruptionPressure ? "toxic" : "ready"}>
            {derived.corruptionPressure ? "Purge Wing Live" : "Corruption Low"}
          </StatusBadge>
        </div>
      </div>
      {/* Upright phone: one slim row. The field toolbar right under it already carries the two status badges. */}
      {!inPanel && (
        <div className="hidden items-center gap-3 phone:flex">
          <div className="flex shrink-0 items-baseline gap-2">
            <span className="text-lg font-semibold text-white">x{game.combo.toFixed(1)}</span>
            <span className="text-[10px] uppercase tracking-[0.2em] text-white/45">
              combo · lv {game.level}
            </span>
          </div>
          <Progress value={xpPct} className="h-1.5 min-w-0 flex-1 bg-white/10" />
          <span className="shrink-0 text-[10px] text-white/40">
            XP {fmt(game.xp)} / {fmt(derived.targetXp)}
          </span>
        </div>
      )}
      <div className={cn("lg:hidden", !inPanel && "phone:hidden")}>
        <div className="flex items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-white">x{game.combo.toFixed(1)}</span>
            <span className="text-[10px] uppercase tracking-[0.24em] text-white/45">
              combo · lv {game.level}
            </span>
          </div>
          <span className="text-[10px] text-white/40">
            XP {fmt(game.xp)} / {fmt(derived.targetXp)}
          </span>
        </div>
        <Progress value={xpPct} className="mt-2 h-1.5 bg-white/10" />
        <div className="mt-2 flex flex-wrap gap-1.5">
          <StatusBadge tone={derived.hostilePressure ? "danger" : "calm"}>
            {derived.hostilePressure ? "Perimeter Hot" : "Perimeter Stable"}
          </StatusBadge>
          <StatusBadge tone={derived.corruptionPressure ? "toxic" : "ready"}>
            {derived.corruptionPressure ? "Purge Wing Live" : "Corruption Low"}
          </StatusBadge>
        </div>
      </div>
    </Card>
  );
});

const PHONE_RESOURCE_COLUMNS: Record<number, string> = {
  4: "phone:grid-cols-4",
  // Five pills: three over two wide ones, so the second row has no empty slot.
  5: "phone:grid-cols-6 phone:[&>*]:col-span-2 phone:[&>*:nth-child(n+4)]:col-span-3 land:grid-cols-5 land:[&>*]:!col-span-1",
  6: "phone:grid-cols-3 land:grid-cols-6",
};

/** Which phone tab holds each tour target, so a step can bring its element on screen. */
const TOUR_TAB: Record<string, MobileTab | undefined> = {
  field: "field",
  upgrades: "upgrades",
  autobuy: "upgrades",
};

const RARITY_BADGE: Record<AchievementRarity, string> = {
  common: "border-white/15 bg-white/8 text-white/60",
  uncommon: "border-cyan-400/25 bg-cyan-900/30 text-cyan-200/90",
  rare: "border-violet-400/30 bg-violet-900/30 text-violet-200/90",
  legendary: "border-amber-400/35 bg-amber-900/30 text-amber-200/90",
};

/** The row of unlocked achievement badges, newest first. Each badge jumps to its entry in the achievements list. */
function AchievementRibbon({
  ids,
  onOpen,
  className,
}: {
  ids: readonly AchievementId[];
  onOpen: (id?: AchievementId) => void;
  className?: string;
}) {
  if (ids.length === 0) return null;
  return (
    <div className={cn("flex shrink-0 items-center gap-2 border-b border-white/5 px-4 py-1.5", className)}>
      <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto [scrollbar-width:none]">
        {ids.map((id) => {
          const def = ACHIEVEMENT_DEFS.find((entry) => entry.id === id);
          const rarity: AchievementRarity = def?.rarity ?? "common";
          return (
            <button
              key={id}
              type="button"
              className={`shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] transition hover:bg-white/12 hover:text-white ${RARITY_BADGE[rarity]}`}
              onClick={() => onOpen(id)}
              title={`Jump to ${def?.label ?? id} in achievements`}
              aria-label={`Open achievements and focus ${def?.label ?? id}`}
            >
              {def?.label ?? id}
            </button>
          );
        })}
      </div>
      <AchievementCount unlocked={ids.length} onOpen={onOpen} />
    </div>
  );
}

function AchievementCount({
  unlocked,
  onOpen,
  className,
}: {
  unlocked: number;
  onOpen: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={cn(
        "shrink-0 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-white/35 transition hover:bg-white/10 hover:text-white/70",
        className
      )}
      onClick={() => onOpen()}
      title="View achievements"
      aria-label={`Open achievements (${unlocked} of ${ACHIEVEMENT_DEFS.length} unlocked)`}
    >
      {unlocked}/{ACHIEVEMENT_DEFS.length}
    </button>
  );
}

const ResourceBar = memo(function ResourceBar({
  game,
  derived,
  floating = false,
}: {
  game: ReturnType<typeof useGameLoop>["uiGame"];
  derived: ReturnType<typeof useGameLoop>["uiDerived"];
  /** Full screen field: the bar leaves the hidden page and floats along the top of the screen. */
  floating?: boolean;
}) {
  const showFlux = game.upgrades.scout >= 1;
  const showCores = derived.progression.tier >= 4;
  // Phones: one row while there are four resources, two rows of three after that; one row when sideways.
  const phoneColumns = PHONE_RESOURCE_COLUMNS[resourceDefs.length + Number(showFlux) + Number(showCores)];
  return (
    <div
      data-tour="resources"
      data-tour-fit=""
      className={
        floating
          ? "pointer-events-none visible fixed left-[max(0.5rem,env(safe-area-inset-left))] right-[calc(max(0.5rem,env(safe-area-inset-right))+2.75rem)] top-[max(0.5rem,env(safe-area-inset-top))] z-[31] flex flex-wrap items-center gap-1.5"
          : cn(
              "order-4 mb-2 grid grid-cols-2 gap-2 md:order-1 md:grid-cols-3 lg:order-3 lg:grid-cols-6 phone:order-1 phone:mb-1.5 phone:gap-1.5",
              phoneColumns ?? "phone:grid-cols-3"
            )
      }
    >
      {resourceDefs.map((resource) => {
        const Icon = RESOURCE_VISUALS[resource.key].icon;
        return (
          <ResourcePill
            key={resource.key}
            label={resource.label}
            value={derived.resources[resource.key]}
            rate={derived.rates[resource.key] + derived.haulRates[resource.key]}
            icon={Icon}
            tint={resource.tint}
            compact={floating}
          />
        );
      })}
      {showFlux && (
        <ResourcePill
          label="Flux"
          value={derived.resources.flux}
          rate={derived.fluxRate}
          icon={RESOURCE_VISUALS.flux.icon}
          tint={RESOURCE_VISUALS.flux.tint}
          compact={floating}
        />
      )}
      {showCores && (
        <ResourcePill
          label="Cores"
          value={derived.resources.cores}
          rate={0}
          icon={RESOURCE_VISUALS.cores.icon}
          tint={RESOURCE_VISUALS.cores.tint}
          compact={floating}
        />
      )}
    </div>
  );
});
const KONAMI = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
];

export default function App() {
  const [speed, setSpeed] = useState(1);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [wikiOpen, setWikiOpen] = useState(false);
  const [wikiInitialEntryId, setWikiInitialEntryId] = useState<string | undefined>(undefined);
  const [achievementFocusId, setAchievementFocusId] = useState<AchievementId | null>(null);
  const [synthwave, setSynthwave] = useState(false);
  // 4.0 Phase 3 — the single open inspect popover (one at a time). null = closed.
  const [popover, setPopover] = useState<{ target: PopoverTarget; anchor: { x: number; y: number } } | null>(
    null
  );
  // Pick-then-send: the worker chosen in its popover; the next node tap sends it.
  // The ref mirrors the state so the memoized field handlers stay stable.
  const [pickedWorkerId, setPickedWorkerId] = useState<number | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const closeTour = useCallback(() => setTourOpen(false), []);
  // Phones split the page into tabs; a phone held sideways also moves the field's readouts into the side panel.
  const [mobileTab, setMobileTab] = useState<MobileTab>("field");
  const landscapePhone = useLandscapePhone();
  const fieldFull = useFieldFullscreen();
  const exitFieldFull = fieldFull.exit;
  const openTour = useCallback(() => {
    exitFieldFull();
    setMobileTab("field");
    setTourOpen(true);
  }, [exitFieldFull]);
  const onTourTarget = useCallback((target: string) => {
    const tab = TOUR_TAB[target];
    if (tab) setMobileTab(tab);
  }, []);
  const pickedWorkerRef = useRef<number | null>(null);
  const pickWorker = useCallback((id: number | null) => {
    pickedWorkerRef.current = id;
    setPickedWorkerId(id);
  }, []);
  const [initialGame] = useState(() => {
    const loaded = loadSavedState();
    const savedAt = loadSavedAt();
    if (savedAt !== null) applyAwayProgress(loaded, Date.now() - savedAt);
    return loaded;
  });
  const { open: adminOpen, setOpen: setAdminOpen } = useAdminPanel();
  // Coarse-pointer desktop layouts (iPad) keep the tick-rate field to stay inside their render budget.
  const lowFxMode = useLowFxMode();
  const { game, fieldStore, derived, uiGame, uiDerived, mutateGame } = useGameLoop(
    initialGame,
    speed,
    !lowFxMode
  );
  const {
    liveVersion,
    updateAvailable,
    dismissForSession,
    ignoreVersion,
    showPreviewBanner,
    refreshForUpdate,
  } = useVersionCheck(CURRENT_VERSION);
  const sound = useSound(uiGame, uiDerived);
  const haptics = useHaptics();
  const playSound = sound.play;
  const konamiRef = useRef<string[]>([]);
  const driftRef = useRef("");
  const versionTapTimestamps = useRef<number[]>([]);
  const manualOverrideRef = useRef(INITIAL_MANUAL_OVERRIDE_SEQUENCE);
  const synthwaveRef = useRef(synthwave);
  useEffect(() => {
    synthwaveRef.current = synthwave;
  }, [synthwave]);
  const uiXpPct = clamp((uiGame.xp / Math.max(1, uiDerived.targetXp)) * 100, 0, 100);
  const uiStabilityPct = clamp(
    (uiDerived.defenseScore / Math.max(2, uiDerived.threatScore + 2)) * 100,
    0,
    100
  );
  const activeEventBackdropKey = derived.activeEvents.map((event) => event.id).join("|");
  const hasActiveEvents = derived.activeEvents.length > 0;
  const unlockedAchievementIds = (Object.keys(game.achievements) as AchievementId[]).reverse();
  // Sideways on a phone the footer readouts live in the side panel, so the field keeps its full height.
  const fieldFooterInsetClass =
    landscapePhone || fieldFull.full ? "" : "mb-[124px] short:mb-[84px] lg:mb-[83px]";
  const readyUpgrades = useMemo(
    () =>
      visibleUpgradeDefs(uiGame, uiDerived).filter(
        (def) => purchaseFailReason(uiGame, def.key, { derived: uiDerived }) === undefined
      ).length,
    [uiGame, uiDerived]
  );
  // The field has no sky of its own: its panel is the sky. Night is the plain panel tone, noon a touch lighter.
  const daylight = Math.round(dayFactor(uiGame.stats.runtimeMs) * 16);
  const fieldPanelTone = `rgba(${2 + daylight}, ${6 + daylight}, ${23 + Math.round(daylight * 0.45)}, 0.6)`;
  const pickedWorker =
    pickedWorkerId === null ? undefined : game.agents.find((a) => a.id === pickedWorkerId && a.active);
  useEffect(() => {
    if (pickedWorkerId === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") pickWorker(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pickedWorkerId, pickWorker]);
  const speedOptions = adminOpen || !isPublicSpeed(speed) ? ADMIN_SPEED_PRESETS : PUBLIC_SPEEDS;

  useEffect(() => {
    if (!changelogOpen && !achievementsOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Escape") return;
      setChangelogOpen(false);
      setAchievementsOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [achievementsOpen, changelogOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      konamiRef.current = [...konamiRef.current, event.key].slice(-KONAMI.length);
      driftRef.current = (driftRef.current + event.key).slice(-5).toLowerCase();

      if (driftRef.current === "drift") {
        mutateGame((next) => {
          appendLog(next, "The drift remembers.", "system");
          unlockSecretAchievement(next, "drift");
        });
        driftRef.current = "";
      }

      if (konamiRef.current.join(",") === KONAMI.join(",")) {
        const nextSynthwave = !synthwaveRef.current;
        setSynthwave(nextSynthwave);
        mutateGame((next) => {
          appendLog(
            next,
            nextSynthwave ? "Synthwave protocol engaged." : "Synthwave protocol disengaged.",
            "system"
          );
          unlockSecretAchievement(next, "synthwave");
        });
        konamiRef.current = [];
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mutateGame]);

  const handleSpeedSelect = (value: number) => {
    const { sequence, unlocked } = recordManualOverrideClick(
      manualOverrideRef.current,
      speed,
      value,
      performance.now()
    );
    manualOverrideRef.current = sequence;
    setSpeed(value);
    haptic("toggle");

    if (!unlocked) return;

    mutateGame((next) => {
      completeManualOverride(next);
    });
  };

  const openChangelog = () => {
    mutateGame((next) => {
      recordChangelogOpen(next);
    });
    setChangelogOpen(true);
  };

  const openAchievements = (achievementId?: AchievementId) => {
    mutateGame((next) => {
      recordAchievementsOpen(next);
    });
    setAchievementFocusId(achievementId ?? null);
    setAchievementsOpen(true);
  };

  // 4.3.0 — coalesce the lead-drag pointermove stream. A raw pointermove fires
  // ~60×/s, and each mutateGame is a full cloneGameState + computeDerived +
  // setSnapshot — cloning the whole game per move event janks the drag on a large
  // colony / iPad. rAF-throttle so at most ONE mutate lands per frame with the
  // latest point; the pull stays responsive (rAF ≈ display refresh) without the
  // per-event clone storm.
  const leadPendingRef = useRef<{ x: number; y: number } | null>(null);
  const leadRafRef = useRef<number | null>(null);
  const cancelLeadRaf = useCallback(() => {
    if (leadRafRef.current !== null) {
      cancelAnimationFrame(leadRafRef.current);
      leadRafRef.current = null;
    }
    leadPendingRef.current = null;
  }, []);

  // 3.1.0 — stable FieldSvg interactions prop so the memoized FieldSvg doesn't
  // re-render on unrelated App-level state changes. mutateGame identity is
  // stable from useGameLoop, so the only real dep here is mutateGame itself.
  const fieldInteractions = useMemo(
    () => ({
      onTouristClick: () => {
        mutateGame((next) => {
          spotTourist(next);
        });
      },
      onLostDroneClick: () => {
        mutateGame((next) => {
          recoverLostDrone(next);
        });
      },
      onAnomalyClick: () => {
        mutateGame((next) => {
          witnessAnomaly(next);
        });
      },
      onProjectileClick: (projectileId: number) => {
        mutateGame((next) => {
          clickProjectile(next, projectileId);
        });
      },
      onEnemyClick: (enemyId: number) => {
        mutateGame((next) => {
          clickDyingEnemy(next, enemyId);
        });
      },
      // 4.0 Phase 2 — node click stays a DIRECT soft nudge (no popover for nodes).
      onNodeClick: (nodeId: number) => {
        const picked = pickedWorkerRef.current;
        if (picked !== null) {
          pickWorker(null);
          mutateGame((next) => {
            if (!suggestWorkerToNode(next, nodeId, undefined, picked)) {
              appendLog(next, "That worker can't go there right now.", "system");
            }
          });
          return;
        }
        mutateGame((next) => {
          // 4.5.0 — order toggle: clicking a node a worker is already committed to
          // CANCELS that order (returns it to normal AI) instead of re-stamping it.
          // Checked first, so a re-click undoes.
          if (cancelWorkerOrderToNode(next, nodeId)) {
            appendLog(next, "Order cancelled — worker back on normal duty.", "system");
            return;
          }
          // 4.x — feed the returned boolean back to the player: a failed nudge
          // (no eligible worker — all fleeing / rebooting / corrupted) now logs a
          // cue instead of silently no-op'ing, so "nothing happened" reads as
          // "no worker free", not "the button is broken".
          if (!suggestWorkerToNode(next, nodeId)) {
            appendLog(next, "No free worker to reroute there.", "system");
          }
        });
      },
      // 4.0 Phase 3 — enemy / worker / city clicks OPEN a popover (one at a time).
      // The enemy popover's "Mark priority" button is the only caller of
      // suggestDefensePriority now — the Phase 2 direct-mark wiring is gone.
      onEnemyInspect: (enemyId: number, anchor: { x: number; y: number }) => {
        setPopover({ target: { kind: "enemy", id: enemyId }, anchor });
      },
      onWorkerInspect: (agentId: number, anchor: { x: number; y: number }) => {
        setPopover({ target: { kind: "worker", id: agentId }, anchor });
      },
      onCityInspect: (anchor: { x: number; y: number }) => {
        setPopover({ target: { kind: "city" }, anchor });
      },
      // 4.3.0 — press-and-hold drag-to-lead. Start/move stamp the transient lead
      // point (world coords) via the UI-only setter; end clears it and hands the
      // workers back to normal AI. These are the only callers of setLeadPoint /
      // clearLeadPoint, keeping the sim/headless path free of state.leadPoint.
      onLeadStart: (x: number, y: number) => {
        cancelLeadRaf(); // drop any stale coalesced move from a prior gesture
        mutateGame((next) => {
          setLeadPoint(next, x, y);
        });
      },
      onLeadMove: (x: number, y: number) => {
        // Store the latest point; flush at most once per frame.
        leadPendingRef.current = { x, y };
        if (leadRafRef.current !== null) return;
        leadRafRef.current = requestAnimationFrame(() => {
          leadRafRef.current = null;
          const point = leadPendingRef.current;
          leadPendingRef.current = null;
          if (!point) return;
          mutateGame((next) => {
            setLeadPoint(next, point.x, point.y);
          });
        });
      },
      onLeadEnd: () => {
        cancelLeadRaf(); // discard any pending move so the release wins
        mutateGame((next) => {
          clearLeadPoint(next);
        });
      },
    }),
    [mutateGame, cancelLeadRaf, pickWorker]
  );

  // 4.0 — manual purchase + autobuy-flag controls, wired through the same
  // mutateGame store the field interactions use. Stable identities keep the
  // memoized Sidebar from re-rendering on unrelated state churn.
  const onPurchase = useCallback(
    (key: UpgradeKey) => {
      let bought = false;
      mutateGame((next) => {
        const result = purchaseUpgrade(next, key, {
          log: (label, level) => `Operator purchased ${label} v${level}.`,
        });
        // 4.0 — first-manual-purchase signal. Clean origin flag (only manual
        // buys reach here); autobuy's byte-identical path never calls this.
        if (result.ok) recordManualPurchase(next);
        bought = result.ok;
      });
      if (bought) {
        playSound("buy");
        haptic("buy");
      } else haptic("refused");
    },
    [mutateGame, playSound]
  );

  const onToggleAuto = useCallback(
    (key: UpgradeKey) => {
      mutateGame((next) => {
        setUpgradeAutoFlag(next, key, !(next.upgradeAutoFlags[key] ?? false));
      });
      haptic("toggle");
    },
    [mutateGame]
  );

  const onSetAutoMaster = useCallback(
    (master: GameState["upgradeAutoMaster"]) => {
      mutateGame((next) => {
        setUpgradeAutoMaster(next, master);
      });
      haptic("toggle");
    },
    [mutateGame]
  );

  // 4.16 - Smoke Bomb: the field button and its Auto switch.
  const onThrowSmoke = useCallback(() => {
    let thrown = false;
    mutateGame((next) => {
      thrown = throwSmoke(next);
    });
    if (thrown) {
      playSound("smoke");
      haptic("ability");
    }
  }, [mutateGame, playSound]);
  const onToggleSmokeAuto = useCallback(() => {
    mutateGame((next) => {
      next.smokeAuto = !next.smokeAuto;
    });
    haptic("toggle");
  }, [mutateGame]);
  const smokeInDanger = useMemo(() => smokeTarget(uiGame) !== null, [uiGame]);

  // 4.19 - Trade Post: the sell button in the economy card and its Auto switch.
  const onSellSurplus = useCallback(() => {
    let sold = false;
    mutateGame((next) => {
      sold = sellSurplusByHand(next);
    });
    if (sold) {
      playSound("sell");
      haptic("ability");
    }
  }, [mutateGame, playSound]);
  const onToggleTradeAuto = useCallback(() => {
    mutateGame((next) => {
      next.tradeAuto = !next.tradeAuto;
    });
    haptic("toggle");
  }, [mutateGame]);

  // 4.25 - Nexus Pulse: the field button and its Auto switch.
  const onFirePulse = useCallback(() => {
    let fired = false;
    mutateGame((next) => {
      fired = firePulseByHand(next);
    });
    if (fired) {
      playSound("pulse");
      haptic("ability");
    }
  }, [mutateGame, playSound]);
  const onTogglePulseAuto = useCallback(() => {
    mutateGame((next) => {
      next.pulseAuto = !next.pulseAuto;
    });
    haptic("toggle");
  }, [mutateGame]);
  const pulseUsable = useMemo(() => pulseReady(uiGame) && pulseHasTarget(uiGame), [uiGame]);

  // 4.0 Phase 3 — popover action buttons route through the same store.
  const onPopoverSendHome = useCallback(
    (agentId: number) => {
      mutateGame((next) => {
        // 4.x — a failed recall (worker fleeing / rebooting / corrupted) logs a
        // cue rather than doing nothing silently.
        if (!suggestWorkerHome(next, agentId)) {
          appendLog(next, "That worker can't be recalled right now.", "system");
        }
      });
    },
    [mutateGame]
  );

  // 4.5.0 — popover "Cancel order": clear a specific worker's node order and
  // return it to normal AI. No energy charged (a cancel, not an action).
  const onPopoverCancelOrder = useCallback(
    (agentId: number) => {
      mutateGame((next) => {
        cancelWorkerOrder(next, agentId);
      });
    },
    [mutateGame]
  );

  const onPopoverMarkPriority = useCallback(
    (enemyId: number) => {
      mutateGame((next) => {
        // 4.x — a failed mark (target already gone) logs a cue. The popover
        // already greys the button out when no live weapon can act on the enemy
        // (canWeaponActOnEnemy), so this covers the die-while-inspected race.
        if (!suggestDefensePriority(next, enemyId)) {
          appendLog(next, "Target lost — nothing to mark.", "system");
        }
      });
    },
    [mutateGame]
  );

  const dismissOnboarding = useCallback(() => {
    mutateGame((next) => {
      next.meta.v4OnboardingSeen = true;
    });
  }, [mutateGame]);

  const handleSynthwaveChange = (enabled: boolean) => {
    setSynthwave(enabled);
    mutateGame((next) => {
      appendLog(next, enabled ? "Admin: synthwave FX enabled." : "Admin: synthwave FX disabled.", "system");
    });
  };

  // Events, status pills and the upgrade rail: the field footer, or the side panel on a phone held sideways.
  const fieldHud = (
    <>
      <div className="border-b border-white/5">
        <div className="flex flex-wrap gap-2 px-4 py-2 lg:flex-nowrap lg:overflow-x-auto lg:[scrollbar-width:none]">
          {hasActiveEvents ? (
            derived.activeEvents.map((event) => (
              <EventChip
                key={event.id}
                event={event}
                def={getEventDef(event.id)}
                inspected={game.stats.eventTagsInspected.includes(event.id)}
                onInspect={(eventId) => {
                  mutateGame((next) => {
                    inspectEventTag(next, eventId);
                  });
                }}
              />
            ))
          ) : (
            <span className="text-xs text-white/25">No ongoing events</span>
          )}
        </div>
      </div>
      {/* Status readouts follow the 8/s UI snapshot like the sidebar: redrawing them on every sim tick costs more than the field between ticks. */}
      <FieldStatsStrip game={uiGame} derived={uiDerived} />
      {/* Short upright phones drop this row: the Upgrades tab shows the same thing. */}
      <div className="lg:hidden short:hidden">
        <UpgradeIndicatorRail game={uiGame} derived={uiDerived} upgradeIcons={upgradeIcons} />
      </div>
    </>
  );

  return (
    <div
      className={`relative min-h-[100dvh] bg-[#050814] text-white lg:h-[100dvh] lg:overflow-hidden phone:h-[100dvh] phone:overflow-hidden ${
        synthwave ? "synthwave" : ""
      }`}
    >
      <Background />
      <EventBackdrop activeEventKey={activeEventBackdropKey} />

      {/* Full screen field: the shell goes invisible and the field card alone opts back in. */}
      <div
        className={cn(
          "relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[1600px] flex-col p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:p-4 md:pb-[max(1rem,env(safe-area-inset-bottom))] lg:h-[100dvh] lg:max-w-[1920px] lg:px-4 lg:pb-[max(1rem,env(safe-area-inset-bottom))] phone:h-[100dvh] phone:p-2 phone:pb-[max(0.5rem,env(safe-area-inset-bottom))] land:pl-[max(0.5rem,env(safe-area-inset-left))] land:pr-[max(0.5rem,env(safe-area-inset-right))]",
          fieldFull.full && "invisible"
        )}
      >
        {/* header chrome — sector card is a separate flex item below on mobile, absolute top-right on lg */}
        {/* Phones: wordmark, version and controls share one or two tight rows (the eyebrow row dissolves into them). */}
        <div className="mb-2 phone:mb-1.5 phone:flex phone:flex-wrap phone:items-center phone:gap-x-2 phone:gap-y-1">
          <div className="mb-2 flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.35em] text-white/40 phone:contents">
            <span className="phone:hidden">Autonomous Colony Sim</span>
            <button
              type="button"
              onClick={() => {
                const now = Date.now();
                versionTapTimestamps.current = [
                  ...versionTapTimestamps.current.filter((ts) => now - ts < 2000),
                  now,
                ];
                if (versionTapTimestamps.current.length >= 5) {
                  versionTapTimestamps.current = [];
                  setAdminOpen((v) => !v);
                  return;
                }
                openChangelog();
              }}
              className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-2.5 py-1 text-[10px] font-medium tracking-[0.28em] text-cyan-100/85 transition hover:border-cyan-200/45 hover:bg-cyan-200/15 hover:text-cyan-50 phone:order-2 phone:ml-auto phone:px-2 phone:tracking-[0.18em]"
              aria-expanded={changelogOpen}
              aria-haspopup="dialog"
              aria-label={`Open changelog for version ${CURRENT_VERSION}`}
            >
              v{CURRENT_VERSION}
            </button>
            {isBetaBuild() && (
              <span
                className="rounded-full border border-amber-300/40 bg-amber-300/15 px-2 py-1 text-[9px] font-bold tracking-[0.3em] text-amber-100 phone:order-2 phone:tracking-[0.18em]"
                aria-label="Development build"
              >
                BETA
              </span>
            )}
            <a
              href={SOURCE_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-medium tracking-[0.24em] text-white/55 transition hover:border-white/20 hover:bg-white/10 hover:text-white/85 phone:order-4 phone:ml-auto phone:px-2 phone:tracking-[0.16em]"
              aria-label="Open Nexus Drift source on GitLab"
            >
              <span className="land:[@media(max-width:739px)]:hidden">Source</span>
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </div>
          <h1 className="flex flex-wrap items-end gap-x-2 text-3xl font-semibold tracking-tight md:text-5xl lg:max-w-[calc(100%-420px)] phone:order-1 phone:items-center phone:text-xl">
            <span>NEXUS DRIFT</span>
            <span className="font-thin text-white/40"> //</span>
            <span className="ml-1 inline-flex flex-col items-start leading-none">
              <button
                type="button"
                onClick={() => setWikiOpen(true)}
                className="mb-1 inline-flex items-center gap-1 rounded-md border border-cyan-300/25 bg-cyan-300/5 px-1.5 py-0.5 text-[9px] font-medium tracking-[0.28em] text-cyan-200/75 uppercase transition hover:border-cyan-200/50 hover:bg-cyan-300/10 hover:text-cyan-100 phone:mb-0"
                aria-label="Open field archive"
                aria-haspopup="dialog"
                aria-expanded={wikiOpen}
              >
                <BookOpen className="h-3 w-3" />
                {/* The narrowest phones keep the book icon only, so the header stays on two rows (one row sideways). */}
                <span className="[@media(max-width:379px)]:hidden land:[@media(max-width:739px)]:hidden">
                  archive
                </span>
              </button>
              <span className="text-sm font-medium tracking-widest text-white/60 uppercase md:text-base phone:hidden">
                purge wing online
              </span>
            </span>
          </h1>
          <p className="mt-3 max-w-3xl text-sm text-white/55 md:text-base lg:hidden phone:hidden">
            Autonomous extraction in a contested sector. Miners work the nodes, corruptors rot the grid,
            raiders push the perimeter. The colony runs itself - your job is to keep it that way.
          </p>
          <HeaderControls
            speed={speed}
            setSpeed={handleSpeedSelect}
            speedOptions={speedOptions}
            onNewGame={() => {
              clearSavedState();
              window.location.reload();
            }}
            onTour={openTour}
            soundOn={sound.enabled}
            onToggleSound={sound.toggle}
            hapticsOn={haptics.enabled}
            onToggleHaptics={haptics.toggle}
          />
        </div>

        {updateAvailable && liveVersion && (
          <Card className="mb-3 border-emerald-300/20 bg-emerald-300/10 px-4 py-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-[0.24em] text-emerald-100/60">
                  Live Update Available
                </div>
                <div className="mt-1 text-sm text-emerald-50/95 md:text-base">
                  Version {liveVersion} is live. You&apos;re currently on {CURRENT_VERSION}.
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={refreshForUpdate}
                  className="rounded-xl border border-emerald-100/25 bg-emerald-100/15 px-3 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-emerald-50 transition hover:bg-emerald-100/20"
                >
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={dismissForSession}
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-white/65 transition hover:bg-white/10 hover:text-white/85"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={ignoreVersion}
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-white/65 transition hover:bg-white/10 hover:text-white/85"
                >
                  Don&apos;t Show Again
                </button>
              </div>
            </div>
          </Card>
        )}

        {/* sector card — order-1 on mobile (directly under header), absolute top-right on lg+ */}
        {!landscapePhone && (
          <SectorStatusCard
            game={uiGame}
            derived={uiDerived}
            xpPct={uiXpPct}
            className={onTabs(mobileTab, "field")}
          />
        )}

        <div className="hidden lg:absolute lg:right-4 lg:top-[80px] lg:z-20 lg:block lg:w-full lg:max-w-[420px]">
          <Card className={`${PANEL_CLASS} overflow-hidden p-0`}>
            <UpgradeIndicatorRail
              game={uiGame}
              derived={uiDerived}
              upgradeIcons={upgradeIcons}
              tooltipPlacement="below"
            />
          </Card>
        </div>

        <ResourceBar game={uiGame} derived={uiDerived} floating={fieldFull.full} />

        {/* Phones: one panel at a time over the tab bar; sideways it is field | panel | tab bar. */}
        <div className="order-2 grid min-h-0 flex-1 grid-cols-1 gap-3 lg:order-4 lg:grid-cols-[1.45fr_0.85fr] lg:overflow-hidden phone:order-3 phone:grid-rows-[minmax(0,1fr)_auto] phone:gap-1.5 land:grid-cols-[minmax(0,1fr)_17rem_auto] land:grid-rows-[minmax(0,1fr)]">
          <Card
            data-tour="field"
            className={cn(
              PANEL_CLASS,
              "relative flex min-w-0 flex-col overflow-hidden p-0 lg:h-full land:flex",
              onTabs(mobileTab, "field"),
              // Full screen: the card becomes the whole window and is the one visible piece of the shell.
              fieldFull.full && "visible !fixed inset-0 z-30 !rounded-none !border-0"
            )}
            style={{ backgroundColor: fieldPanelTone }}
          >
            <div
              className={cn(
                "flex shrink-0 items-center justify-center gap-2 px-3 pb-2 pt-3 md:justify-start phone:pb-1.5 phone:pt-2 land:hidden",
                fieldFull.full && "!hidden"
              )}
            >
              <div className="relative flex shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-black/30 p-2 md:hidden">
                <Shield className="h-4 w-4 text-white/55" />
                <Zap
                  className="absolute h-2 w-2 translate-y-px text-white/90"
                  fill="currentColor"
                  strokeWidth={0}
                />
              </div>
              <div className="hidden flex-1 items-center justify-between rounded-2xl border border-white/10 bg-black/30 px-3 py-2 text-xs uppercase tracking-[0.24em] text-white/55 md:flex">
                <span>active field // perimeter defense + purge wing</span>
                <div className="relative ml-3 shrink-0">
                  <Shield className="h-4 w-4 text-white/55" />
                  <Zap
                    className="absolute inset-0 m-auto h-2 w-2 translate-y-px text-white/90"
                    fill="currentColor"
                    strokeWidth={0}
                  />
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <StatusBadge tone={derived.hostilePressure ? "danger" : "calm"}>
                  Combat {derived.visibleCombatThreats}
                </StatusBadge>
                <StatusBadge tone={derived.corruptionPressure ? "toxic" : "ready"}>
                  Corruption {derived.activeCorruptionNodes}
                </StatusBadge>
              </div>
              {/* Short upright phones: the achievement row is hidden, its count moves up here. */}
              {unlockedAchievementIds.length > 0 && (
                <AchievementCount
                  unlocked={unlockedAchievementIds.length}
                  onOpen={openAchievements}
                  className="hidden short:block"
                />
              )}
            </div>

            {!landscapePhone && !fieldFull.full && (
              <AchievementRibbon
                ids={unlockedAchievementIds}
                onOpen={openAchievements}
                className="short:hidden"
              />
            )}

            {/* Upright phones: the field sits on the bottom of its space, the spare height reads as sky. */}
            <div
              className={cn(
                "relative min-h-0 flex-1 overflow-hidden phone:flex phone:flex-col phone:justify-end land:block",
                fieldFull.full && "flex flex-col justify-end",
                fieldFooterInsetClass
              )}
            >
              {/* The world is wide: upright, full screen can only add sky, so say how to fill it. */}
              {fieldFull.full && (
                <p className="pointer-events-none absolute inset-x-0 top-1/3 hidden text-center text-xs uppercase tracking-[0.24em] text-white/35 portrait:block">
                  Turn the screen sideways to fill it
                </p>
              )}
              <FieldSvg
                fieldStore={fieldStore}
                derived={derived}
                interactions={fieldInteractions}
                pickedWorkerId={pickedWorker ? pickedWorker.id : null}
              />
              {uiGame.upgrades.smoke > 0 && (
                <SmokeControl
                  cooldownTicks={uiGame.smokeCooldown}
                  auto={uiGame.smokeAuto}
                  inDanger={smokeInDanger}
                  onThrow={onThrowSmoke}
                  onToggleAuto={onToggleSmokeAuto}
                  className={cn(
                    "absolute left-[max(0.5rem,env(safe-area-inset-left))] z-20",
                    // Full screen: the resource pills run along the top, so the bomb sits in the bottom corner
                    // (a row higher on upright phones, where the send chip has the bottom edge).
                    fieldFull.full
                      ? "bottom-[max(0.5rem,env(safe-area-inset-bottom))] phone:portrait:bottom-14"
                      : "top-[max(0.5rem,env(safe-area-inset-top))]"
                  )}
                />
              )}
              {uiGame.upgrades.nexusPulse > 0 && (
                <PulseControl
                  cooldownTicks={uiGame.pulseCooldown}
                  auto={uiGame.pulseAuto}
                  usable={pulseUsable}
                  onFire={onFirePulse}
                  onToggleAuto={onTogglePulseAuto}
                  className={cn(
                    "absolute left-[max(0.5rem,env(safe-area-inset-left))] z-20",
                    // Same corner as the Smoke Bomb: a row beyond it when that is built.
                    fieldFull.full
                      ? "bottom-[max(0.5rem,env(safe-area-inset-bottom))] phone:portrait:bottom-14"
                      : "top-[max(0.5rem,env(safe-area-inset-top))]",
                    uiGame.upgrades.smoke > 0 && (fieldFull.full ? "mb-11" : "mt-11")
                  )}
                />
              )}
              <button
                type="button"
                onClick={fieldFull.full ? fieldFull.exit : fieldFull.enter}
                aria-pressed={fieldFull.full}
                aria-label={fieldFull.full ? "Leave full screen" : "Full screen field"}
                title={fieldFull.full ? "Leave full screen (Esc)" : "Full screen"}
                className="absolute right-[max(0.5rem,env(safe-area-inset-right))] top-[max(0.5rem,env(safe-area-inset-top))] z-20 flex h-9 w-9 items-center justify-center rounded-2xl border border-white/10 bg-black/30 text-white/55 transition hover:bg-black/50 hover:text-white"
              >
                {fieldFull.full ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
            </div>
            {pickedWorker && (
              <div
                className={cn(
                  "absolute left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-full border border-cyan-300/30 bg-slate-950/95 py-1.5 pl-4 pr-1.5 text-xs text-cyan-100",
                  // Full screen: resources run along the top and toasts sit under them on the right, so the chip drops a row
                  // and on a phone moves out of the toasts' way.
                  fieldFull.full
                    ? "top-14 land:left-[max(0.75rem,env(safe-area-inset-left))] land:translate-x-0 phone:portrait:bottom-[max(0.75rem,env(safe-area-inset-bottom))] phone:portrait:top-auto"
                    : "top-24 land:top-3"
                )}
                role="status"
              >
                <span>
                  Pick a node to send {pickedWorker.kind} #{pickedWorker.id}
                </span>
                <button
                  type="button"
                  className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-white/65 transition hover:bg-white/10 hover:text-white"
                  onClick={() => pickWorker(null)}
                >
                  Cancel
                </button>
              </div>
            )}

            {!landscapePhone && !fieldFull.full && (
              <div className="absolute bottom-0 left-0 right-0 z-20 rounded-b-[28px] border-t border-white/5">
                {fieldHud}
              </div>
            )}
          </Card>

          <div
            className={cn(
              "min-h-0 min-w-0 lg:h-full phone:h-full",
              mobileTab === "field" && "phone:hidden land:block"
            )}
          >
            {landscapePhone && mobileTab === "field" && (
              <div className="flex h-full flex-col gap-1.5 overflow-y-auto overscroll-contain">
                <SectorStatusCard game={uiGame} derived={uiDerived} xpPct={uiXpPct} inPanel />
                <Card className={`${PANEL_CLASS} shrink-0 overflow-hidden p-0`}>
                  <AchievementRibbon
                    ids={unlockedAchievementIds}
                    onOpen={openAchievements}
                    className="px-3"
                  />
                  {fieldHud}
                </Card>
              </div>
            )}
            <Sidebar
              game={uiGame}
              derived={uiDerived}
              upgradeIcons={upgradeIcons}
              stabilityPct={uiStabilityPct}
              onPurchase={onPurchase}
              onToggleAuto={onToggleAuto}
              onSetAutoMaster={onSetAutoMaster}
              onSellSurplus={onSellSurplus}
              onToggleTradeAuto={onToggleTradeAuto}
              mobileTab={mobileTab}
            />
          </div>

          <MobileTabBar
            tab={mobileTab}
            onChange={setMobileTab}
            readyUpgrades={readyUpgrades}
            landscape={landscapePhone}
          />
        </div>
      </div>

      {adminOpen && <FpsOverlay />}

      {adminOpen && (
        <AdminPanel
          game={game}
          derived={derived}
          speed={speed}
          synthwave={synthwave}
          mutateGame={mutateGame}
          onSpeedSelect={handleSpeedSelect}
          onShowPreviewBanner={showPreviewBanner}
          onSynthwaveChange={handleSynthwaveChange}
          onClose={() => setAdminOpen(false)}
        />
      )}

      {changelogOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#02050f]/75 px-3 py-6 backdrop-blur-sm md:px-6"
          onClick={() => setChangelogOpen(false)}
        >
          <Card
            role="dialog"
            aria-modal="true"
            aria-label="Project changelog"
            className={`${PANEL_CLASS} max-h-[min(720px,92vh)] w-full max-w-3xl overflow-hidden border-cyan-300/15 bg-slate-950/90`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 md:px-6">
              <div>
                <div className="text-[10px] uppercase tracking-[0.28em] text-cyan-100/55">
                  Release History
                </div>
                <div className="mt-2 text-2xl font-semibold text-white md:text-3xl">
                  Nexus Drift // v{CURRENT_VERSION}
                </div>
                <p className="mt-2 max-w-2xl text-sm text-white/55 md:text-base">
                  Release notes rebuilt from the repo history, from the first rough prototype to the current
                  build.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setChangelogOpen(false)}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] uppercase tracking-[0.24em] text-white/55 transition hover:bg-white/10 hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="max-h-[calc(min(720px,92vh)-112px)] space-y-4 overflow-y-auto px-5 py-4 md:px-6 md:py-5">
              {CHANGELOG.map((entry) => (
                <section
                  key={entry.version}
                  className="rounded-[28px] border border-white/10 bg-black/20 p-4 md:p-5"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-xl font-semibold text-white md:text-2xl">v{entry.version}</div>
                    <div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.24em] text-cyan-100/75">
                      {entry.badge}
                    </div>
                  </div>
                  <p className="mt-3 max-w-2xl text-sm text-white/65 md:text-base">{entry.summary}</p>

                  <div className="mt-5 grid gap-3 md:grid-cols-2">
                    {entry.sections.map((section) => (
                      <div key={section.title} className="rounded-3xl border border-white/10 bg-white/5 p-4">
                        <div className="text-[11px] uppercase tracking-[0.24em] text-white/40">
                          {section.title}
                        </div>
                        <div className="mt-3 space-y-2 text-sm text-white/72">
                          {section.items.map((item) => (
                            <p key={item} className="leading-6">
                              {item}
                            </p>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </Card>
        </div>
      )}

      {achievementsOpen && (
        <AchievementsModal
          key={achievementFocusId ?? "all-achievements"}
          achievements={game.achievements}
          targetAchievementId={achievementFocusId}
          onClose={() => {
            setAchievementsOpen(false);
            setAchievementFocusId(null);
          }}
        />
      )}

      <WikiOverlay
        open={wikiOpen}
        onClose={() => {
          setWikiOpen(false);
          setWikiInitialEntryId(undefined);
        }}
        initialEntryId={wikiInitialEntryId}
        // Compute lazily — only while the archive is open — so the unlock scan
        // never runs on the per-tick render path. Derived from live GameState;
        // no persisted unlock field (see game/lore.ts).
        unlockedLore={wikiOpen ? computeUnlockedLore(game) : undefined}
      />

      <NotificationStack
        notifications={uiGame.notifications}
        topRight={fieldFull.full}
        onDismiss={(id) =>
          mutateGame((next) => {
            dismissNotification(next, id);
          })
        }
        onAction={(action: NotificationAction) => {
          if (action.kind === "open-wiki") {
            setWikiInitialEntryId(action.entryId);
            setWikiOpen(true);
          }
        }}
      />

      {popover && (
        <FieldPopover
          target={popover.target}
          anchor={popover.anchor}
          game={game}
          derived={derived}
          onClose={() => setPopover(null)}
          onSendHome={onPopoverSendHome}
          onCancelOrder={onPopoverCancelOrder}
          onPickTarget={pickWorker}
          onMarkPriority={onPopoverMarkPriority}
        />
      )}

      {!game.meta.v4OnboardingSeen && (
        <V4OnboardingCard
          onDismiss={dismissOnboarding}
          onTour={() => {
            dismissOnboarding();
            openTour();
          }}
        />
      )}
      {tourOpen && <Tour onClose={closeTour} onTarget={onTourTarget} />}
    </div>
  );
}
