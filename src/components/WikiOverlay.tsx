import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { ArchivePortrait } from "@/components/ArchivePortrait";
import {
  Bot,
  Bug,
  Coins,
  Cpu,
  Crosshair,
  Database,
  Diamond,
  Droplet,
  Eye,
  Flame,
  Gem,
  Ghost,
  Hexagon,
  Layers,
  Pickaxe,
  Radar,
  Radiation,
  Rocket,
  ShieldAlert,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Target,
  Waves,
  Wind,
  X,
  Zap,
  Cloud,
  Siren,
  AlertTriangle,
  Sun,
  Satellite,
  PackageOpen,
  Moon,
  Star,
  Biohazard,
  Lock,
  EyeOff,
  ScrollText,
  FileWarning,
} from "lucide-react";

import { LORE_UNLOCKS } from "@/game/lore";

// ─── Types ────────────────────────────────────────────────────────────────────

type WikiIcon = ComponentType<{ className?: string }>;

type Accent = "cyan" | "violet" | "amber" | "rose" | "emerald" | "fuchsia";

type WikiEntry = {
  id: string;
  code: string;
  title: string;
  icon: WikiIcon;
  accent: Accent;
  tagline: string;
  lore: string;
  notes?: string[];
  preview?: ReactNode;
  // Gated entries stay redacted until their matching `LORE_UNLOCKS[id]` test
  // passes. `hidden: true` MUST correspond 1:1 with a key in `LORE_UNLOCKS`
  // (enforced by lore.test.ts). `lockedHint` is the in-tone recovery condition
  // shown on the redacted card.
  hidden?: boolean;
  lockedHint?: string;
};

type WikiCategory = {
  id: string;
  label: string;
  icon: WikiIcon;
  description: string;
  entries: WikiEntry[];
};

// ─── Accent palette ───────────────────────────────────────────────────────────

const ACCENT_TEXT: Record<Accent, string> = {
  cyan: "text-cyan-300",
  violet: "text-violet-300",
  amber: "text-amber-300",
  rose: "text-rose-300",
  emerald: "text-emerald-300",
  fuchsia: "text-fuchsia-300",
};

const ACCENT_BORDER: Record<Accent, string> = {
  cyan: "border-cyan-400/30",
  violet: "border-violet-400/30",
  amber: "border-amber-400/30",
  rose: "border-rose-400/30",
  emerald: "border-emerald-400/30",
  fuchsia: "border-fuchsia-400/30",
};

const ACCENT_GLOW: Record<Accent, string> = {
  cyan: "shadow-[0_0_32px_-8px_rgba(34,211,238,0.55)]",
  violet: "shadow-[0_0_32px_-8px_rgba(167,139,250,0.55)]",
  amber: "shadow-[0_0_32px_-8px_rgba(251,191,36,0.55)]",
  rose: "shadow-[0_0_32px_-8px_rgba(251,113,133,0.55)]",
  emerald: "shadow-[0_0_32px_-8px_rgba(52,211,153,0.55)]",
  fuchsia: "shadow-[0_0_32px_-8px_rgba(232,121,249,0.55)]",
};

// ─── Preview SVGs ─────────────────────────────────────────────────────────────

const PREVIEW_SIZE = 72;

function PreviewSvg({ children }: { children: ReactNode }) {
  return (
    <svg width={PREVIEW_SIZE} height={PREVIEW_SIZE} viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
      {children}
    </svg>
  );
}

function ResourceNode({
  fill,
  stroke,
  highlight,
  label,
  labelFill,
}: {
  fill: string;
  stroke: string;
  highlight: string;
  label: string;
  labelFill: string;
}) {
  return (
    <PreviewSvg>
      <circle cx={40} cy={40} r={18} fill={fill} stroke={stroke} strokeWidth={1.5} />
      <circle cx={36} cy={36} r={5.5} fill={highlight} />
      <text
        x={40}
        y={62}
        textAnchor="middle"
        fontSize={8}
        fontWeight="bold"
        letterSpacing={1.5}
        fill={labelFill}
        fontFamily="monospace"
      >
        {label}
      </text>
    </PreviewSvg>
  );
}

const GOLD_PREVIEW = (
  <ResourceNode
    fill="rgba(255,200,50,0.28)"
    stroke="rgba(255,215,80,0.80)"
    highlight="rgba(255,230,140,0.95)"
    label="GOLD"
    labelFill="rgba(255,240,180,0.98)"
  />
);

const ORE_PREVIEW = (
  <ResourceNode
    fill="rgba(118,128,140,0.38)"
    stroke="rgba(145,155,168,0.85)"
    highlight="rgba(175,184,194,0.95)"
    label="ORE"
    labelFill="rgba(200,208,220,0.98)"
  />
);

const GEMS_PREVIEW = (
  <ResourceNode
    fill="rgba(80,255,210,0.24)"
    stroke="rgba(100,255,220,0.72)"
    highlight="rgba(180,255,238,0.95)"
    label="GEMS"
    labelFill="rgba(180,255,238,0.98)"
  />
);

const ENERGY_PREVIEW = (
  <ResourceNode
    fill="rgba(100,255,130,0.24)"
    stroke="rgba(120,255,150,0.72)"
    highlight="rgba(190,255,205,0.92)"
    label="ENRGY"
    labelFill="rgba(190,255,205,0.98)"
  />
);

// ─── Content ──────────────────────────────────────────────────────────────────

const CATEGORIES: WikiCategory[] = [
  {
    id: "entities",
    label: "Field Entities",
    icon: Bot,
    description: "Everything moving on the sector grid, ours and theirs.",
    entries: [
      {
        id: "auto-miner",
        code: "WRK-01",
        title: "Auto Miner",
        icon: Pickaxe,
        accent: "amber",
        tagline: "Left-sector specialist. Digs deep. Rarely complains.",
        preview: <ArchivePortrait unit={{ type: "worker", kind: "miner" }} />,
        lore: "Ore-line units built for long shifts. They walk out to the far left rim and keep grinding seams after the colony advisories turn yellow. Recovered chassis show extraction rates climbing during calm hours. Like they enjoy the quiet.",
        notes: [
          "Favour the deepest left-side deposits and won't retreat easily.",
          "Overclock on their own when no hostiles are in their lane.",
          "Brave, but fragile when more than one attacker corners them.",
        ],
      },
      {
        id: "ops-bot",
        code: "WRK-02",
        title: "Ops Bot",
        icon: Bot,
        accent: "cyan",
        tagline: "Mid-field hauler. Flinches. Survives.",
        preview: <ArchivePortrait unit={{ type: "worker", kind: "runner" }} />,
        lore: "The middle belt belongs to Ops. They haul ore and energy through the busiest corridors, so they also catch most of the crossfire. Courage is middling. Panic-sprint protocols were added after the third lane collapse.",
        notes: [
          "Routes favour the mid-field, where raids tend to cluster.",
          "Break contact and sprint clear when cornered.",
          "Fine under moderate pressure. First to crack in a real siege.",
        ],
      },
      {
        id: "scout-drone",
        code: "WRK-03",
        title: "Scout Drone",
        icon: Radar,
        accent: "cyan",
        tagline: "Right-sector harvester. Careful. Always listening.",
        preview: <ArchivePortrait unit={{ type: "worker", kind: "drone" }} />,
        lore: "Energy and gem seams sit on the right rim, and Scout Drones got the beat. Each chassis carries a passive corruption scanner. Older pilots swear the drones pull back a few seconds before a void reading trips. They're cautious to a fault, and the colony is better for it.",
        notes: [
          "Harvest gem and energy nodes; rarely ore lines.",
          "Back off early when threat density spikes.",
          "Their corruption sensing feeds the purge wing's target list.",
        ],
      },
      {
        id: "mite",
        code: "HSTL-01",
        title: "Mite",
        icon: Bug,
        accent: "rose",
        tagline: "Swarm unit. Tiny teeth. Lots of them.",
        preview: <ArchivePortrait unit={{ type: "enemy", kind: "mite" }} />,
        lore: "The first thing a new colony sees. Mites are crude void-spawn, barely shaped and barely smart. They pick a target and go. One alone is nothing. A column of them will chew through unattended miners before anyone checks the lane.",
        notes: [
          "Direct pursuers. No flanking, no tricks.",
          "Dangerous in numbers, trivial alone.",
          "Often the first wave, rarely the last.",
        ],
      },
      {
        id: "raider",
        code: "HSTL-02",
        title: "Raider",
        icon: Swords,
        accent: "rose",
        tagline: "Flanking predator. Leads the shot.",
        preview: <ArchivePortrait unit={{ type: "enemy", kind: "raider" }} />,
        lore: "Raiders don't charge, they arc. They read worker movement and come in from the side, going for miners who've wandered out of turret cover. If a drone goes dark on the rim, a raider probably saw it first.",
        notes: [
          "Pick isolated workers over the main herd.",
          "Predict target position, so they're hard to dodge in an open lane.",
          "Will disengage if outgunned, but only briefly.",
        ],
      },
      {
        id: "wisp",
        code: "HSTL-03",
        title: "Wisp",
        icon: Ghost,
        accent: "violet",
        tagline: "Ghost-class flanker. Barely there.",
        preview: <ArchivePortrait unit={{ type: "enemy", kind: "wisp" }} />,
        lore: "A smear of light on the grid, gone before you've parsed it. Wisps slip between turret cones faster than the hardware can resolve. Standard doctrine: don't track them. Aim where they haven't been yet and wait.",
        notes: [
          "Fastest standard hostile and the hardest to pin down.",
          "Prefers tight weaves through contested lanes.",
          "Fragile once hit. Hitting is the hard part.",
        ],
      },
      {
        id: "rusher",
        code: "HSTL-04",
        title: "Rusher",
        icon: Rocket,
        accent: "rose",
        tagline: "Glass cannon. Drone-hunter. Blinks in, gone.",
        preview: <ArchivePortrait unit={{ type: "enemy", kind: "rusher" }} />,
        lore: "A rusher puts everything into one straight line. It ignores turrets, sentinels and the front line, and drops a scout drone before anyone locks on. Once the sprint is spent, it folds like paper.",
        notes: [
          "Goes for scouts and other fragile units first.",
          "Extreme speed, almost no armour.",
          "Can't course-correct mid-charge.",
        ],
      },
      {
        id: "brute",
        code: "HSTL-05",
        title: "Brute",
        icon: Shield,
        accent: "amber",
        tagline: "Slow. Enormous. Takes the turrets with it.",
        preview: <ArchivePortrait unit={{ type: "enemy", kind: "brute" }} />,
        lore: "A mountain of plating around a void-slab heart. Brutes crawl, and they don't care. Turret fire is just weather to them, and they walk face-first into the perimeter. When one finally comes apart, the Core fragment it leaves is worth the damage.",
        notes: [
          "Drops Core fragments on death. They're precious and gone at the next prestige.",
          "Leans on turrets harder than most hostiles.",
          "Missile silos were built for this silhouette.",
        ],
      },
      {
        id: "sapper",
        code: "HSTL-06",
        title: "Sapper",
        icon: Flame,
        accent: "amber",
        tagline: "Suicide ambusher. Dashes. Ends loudly.",
        preview: <ArchivePortrait unit={{ type: "enemy", kind: "sapper" }} />,
        lore: "Sappers are less enemies than payloads with legs. They angle toward the turret line, then close the gap in one committed dash. The charge is tuned for crews, not plating. It goes off the moment a worker is in reach, and every worker in the blast pays.",
        notes: [
          "Steers for the turret line, but the blast only triggers near workers and only hurts workers.",
          "Closes distance in one explosive dash.",
          "Dies on impact. The death is the attack.",
        ],
      },
      {
        id: "leech",
        code: "HSTL-07",
        title: "Leech",
        icon: Droplet,
        accent: "fuchsia",
        tagline: "Skips the fight. Goes for the vault.",
        preview: <ArchivePortrait unit={{ type: "enemy", kind: "leech" }} />,
        lore: "Leeches ignore workers, turrets and sentinels. They head straight for the home district and start draining gold and energy the moment they touch it. By the time one is on the wall, the economy is already bleeding.",
        notes: [
          "Bypasses combat units entirely.",
          "Drains resources on contact with the home district.",
          "Missile silos mark leeches as priority targets.",
        ],
      },
      {
        id: "phantom",
        code: "HSTL-08",
        title: "Phantom",
        icon: Eye,
        accent: "violet",
        tagline: "Sentinel-assassin. Cloaks. Reappears behind you.",
        preview: <ArchivePortrait unit={{ type: "enemy", kind: "phantom" }} />,
        lore: "Phantoms don't brawl. They cloak, reposition behind the line, and pick a high-value target, usually a sentinel mid-cleanse. A shield layer buys them the seconds they need to recloak before return fire lands.",
        notes: [
          "Cloaks to reposition and uncloaks to strike.",
          "Carries a shield layer on top of its HP.",
          "Hunts sentinels and late-game assets over swarms.",
        ],
      },
      {
        id: "zapper",
        code: "HSTL-09",
        title: "Zapper",
        icon: Zap,
        accent: "violet",
        tagline: "Range holder. Freezes the line.",
        preview: <ArchivePortrait unit={{ type: "enemy", kind: "zapper" }} />,
        lore: "Zappers hang back at the edge of range and throw disable bolts at whatever looks most useful. A frozen turret is a silent turret, and a frozen worker is about to die. The disable is short, but it's long enough.",
        notes: [
          "Disable bolts lock turrets and workers for several seconds.",
          "Stays at range and rarely commits to melee.",
          "Priority target for the purge wing when anything else is frozen.",
        ],
      },
      {
        id: "corruptor",
        code: "VOID-01",
        title: "Corruptor",
        icon: Biohazard,
        accent: "fuchsia",
        tagline: "Attaches to nodes. Rots them slowly. Never fights.",
        preview: <ArchivePortrait unit={{ type: "enemy", kind: "corruptor" }} />,
        lore: "Corruptors don't attack. They crawl onto a resource node, anchor, and start the rot. Yields drop, then invert. Left alone, one corruptor can hollow out a gem seam before the next pay cycle. They aren't dangerous. They're patient.",
        notes: [
          "Attach to resource nodes and ignore workers entirely.",
          "Node yield keeps dropping the longer they hold.",
          "Scouts are built to burn them off.",
        ],
      },
      {
        id: "blight",
        code: "VOID-02",
        title: "Blight",
        icon: Radiation,
        accent: "fuchsia",
        tagline: "Heavy corruptor. Faster rot. Harder to burn off.",
        preview: <ArchivePortrait unit={{ type: "enemy", kind: "blight" }} />,
        lore: "A corruptor that grew up. Blights have more mass and more resistance. Scout fire that would sear a normal corruptor only irritates one. The rot speeds up once they settle, and two blights on one seam can finish it before a purge team arrives.",
        notes: [
          "Corruption spreads much faster than baseline.",
          "Partly resistant to scout fire, so pair scouts up on them.",
          "A cleanse pays extra flux when it finally lands.",
        ],
      },
      {
        id: "warden",
        code: "VOID-03",
        title: "Warden",
        icon: Ghost,
        accent: "fuchsia",
        tagline: "Does not fight. Infects. Vanishes.",
        preview: <ArchivePortrait unit={{ type: "enemy", kind: "warden" }} />,
        lore: "The thing you catch in the corner of the scope and can't find again. Wardens stalk single workers for minutes without attacking or drawing fire. Then the worker's telemetry goes wrong and the warden is already gone. Sentinels exist largely because of them.",
        notes: [
          "No attack. Infection is the whole behaviour.",
          "Disappears from the field after a successful infect.",
          "Sentinel cleanse beams are the reliable counter.",
        ],
      },
    ],
  },
  {
    id: "resources",
    label: "Resources",
    icon: Gem,
    description: "What the sector is worth, and why we keep coming back.",
    entries: [
      {
        id: "gold",
        code: "RES-01",
        title: "Gold",
        icon: Coins,
        accent: "amber",
        tagline: "Colony currency. Anchors the early economy.",
        preview: GOLD_PREVIEW,
        lore: "The ledger still runs on gold, a convention older than any of the gear that digs it up. Every upgrade, perimeter and turret starts as a gold line in the logbook. When the vault runs dry, the colony goes quiet.",
      },
      {
        id: "ore",
        code: "RES-02",
        title: "Ore",
        icon: Pickaxe,
        accent: "amber",
        tagline: "Raw extraction material. The baseline pull.",
        preview: ORE_PREVIEW,
        lore: "Dense, grey, plentiful and almost never interesting on its own. Ore is the filler that makes everything else possible. The left sector is nearly all ore seams, which is why the Auto Miners never stop walking.",
      },
      {
        id: "gems",
        code: "RES-03",
        title: "Gems",
        icon: Gem,
        accent: "cyan",
        tagline: "Crystalline rarity. Required to step up.",
        preview: GEMS_PREVIEW,
        lore: "Crystal that shouldn't exist, going by any local geology. Gems are the currency of prestige: leaving this sector behind and stepping into the next. Colonies without gems stay colonies. Colonies with gems become something else.",
      },
      {
        id: "energy",
        code: "RES-04",
        title: "Energy",
        icon: Zap,
        accent: "cyan",
        tagline: "Power infrastructure. Falls with the city.",
        preview: ENERGY_PREVIEW,
        lore: "The colony's heartbeat. Output follows the city's health, so a hit on the home district dims the grid in real time. Every sensor, turret and beam depends on the energy line.",
      },
      {
        id: "cores",
        code: "RES-05",
        title: "Cores",
        icon: Hexagon,
        accent: "violet",
        tagline: "Fragments from elite kills. Do not reset.",
        lore: "Cores drop from brutes and other heavy voidspawn. They don't refund on teardown and they don't survive prestige, because the fold takes every one back. A core in the back room is only wealth until the next reset, so the colonies that last are the ones that spend them.",
      },
      {
        id: "flux",
        code: "RES-06",
        title: "Flux",
        icon: Waves,
        accent: "fuchsia",
        tagline: "Resonance material. Only from fighting corruption.",
        lore: "Flux is what a cleansed node gives back. You can't mine it and you can't trade for it. The only way to earn it is to burn corruption out of the seam that carries it, which means keeping scouts, sentinels and purge wings ahead of the void's spread.",
      },
    ],
  },
  {
    id: "defenses",
    label: "Defenses",
    icon: Shield,
    description: "What stands between the field and the void.",
    entries: [
      {
        id: "turret",
        code: "DEF-01",
        title: "Defense Turret",
        icon: Crosshair,
        accent: "cyan",
        tagline: "Perimeter gun. Unlocks at Tier 2 (Skirmish).",
        preview: <ArchivePortrait unit={{ type: "defender", kind: "turret" }} />,
        lore: "Turrets don't show up until the sector starts hitting back. Short range, fast fire, simple and easy to repair. They go into the ground the day the first brute walks the line. Sustained assault breaks them, and the hull reboots at half health: scarred, ready, already reacquiring.",
        notes: [
          "Unlocks at Tier 2 (Skirmish). Brutes and sappers are the design target.",
          "Breaks under concentrated pressure, but reboots instead of dying.",
          "Covers its lane only. Won't chase.",
        ],
      },
      {
        id: "scout",
        code: "DEF-02",
        title: "Assault Scout",
        icon: Radar,
        accent: "cyan",
        tagline: "Mobile anti-corruption unit. Paired cleanses.",
        preview: <ArchivePortrait unit={{ type: "defender", kind: "scout" }} />,
        lore: "Scouts roam. They don't hold lanes, they hunt rot. On a heavily corrupted node they pair up automatically, since one scout against a dug-in blight is a long, bad fight. A damaged scout breaks contact. We build replacements, not martyrs.",
        notes: [
          "Pick their own targets against void contamination.",
          "Retreat when damaged and re-engage once healed.",
          "Pair up on heavily corrupted nodes.",
        ],
      },
      {
        id: "sentinel",
        code: "DEF-03",
        title: "Sentinel Mech",
        icon: ShieldAlert,
        accent: "violet",
        tagline: "Late-game guardian. Purple beam. Purifies on contact.",
        preview: <ArchivePortrait unit={{ type: "defender", kind: "sentinel" }} />,
        lore: "The sentinel is what you field when the sector stops being polite. It intercepts threats near workers and carries a cleanse beam that removes rather than kills. Infected workers walk away human, and whatever was inside them doesn't walk away at all.",
        notes: [
          "Positions near workers, not on the perimeter.",
          "Cleanse beam purifies warden-infected workers.",
          "Counts sentinel kills only on the lethal hit.",
        ],
      },
      {
        id: "silo",
        code: "DEF-04",
        title: "Missile Silo",
        icon: Target,
        accent: "amber",
        tagline: "First watcher of the rim. Stand-off strike from day one.",
        preview: <ArchivePortrait unit={{ type: "defender", kind: "silo" }} />,
        lore: "Every colony lands with one silo already armed. It's the first thing the rim ever sees fire back, a long slow sweep that picks apart anything wandering in from the dark. Slow reload, heavy single shot, no perimeter to hold. As threats escalate it reshuffles to brutes and leeches first, but it opens every engagement long before they arrive.",
        notes: [
          "Available from the start. One silo active by default.",
          "Long range, slow reload, no perimeter coverage.",
          "Reprioritises brutes and leeches once they appear.",
          "Structural. Does not take damage.",
        ],
      },
    ],
  },
  {
    id: "operations",
    label: "Sector Operations",
    icon: Layers,
    description: "The systems the colony runs on.",
    entries: [
      {
        id: "corruption",
        code: "OPS-01",
        title: "Corruption",
        icon: Biohazard,
        accent: "fuchsia",
        tagline: "Void contamination. Spreads through the seams.",
        lore: "Corruption isn't a faction. It's a condition, the sector's slow answer to anyone who extracts from it. It moves through resource nodes, cuts yields, and never burns off on its own. Active purging is the only defence.",
        notes: [
          "Spreads between connected nodes over time.",
          "Cuts yield the longer it lingers.",
          "Cleansing a node pays flux on completion.",
        ],
      },
      {
        id: "prestige",
        code: "OPS-02",
        title: "Prestige",
        icon: Sparkles,
        accent: "amber",
        tagline: "Colony reset. Permanent multiplier. Steep cost.",
        lore: "Every colony eventually hits the ceiling of what this sector will give. Prestige is the decision to fold: trade your wealth for a permanent multiplier on the next run. It takes huge reserves, and the colony that prestiges is the one that could have kept going.",
        notes: [
          "Wipes most stockpiles, keeps upgrades and sector level, and stacks a permanent bonus.",
          "Cores are wiped by prestige. Spend them first.",
          "Needs exceptional wealth.",
        ],
      },
      {
        id: "progression",
        code: "OPS-03",
        title: "Sector Progression",
        icon: Star,
        accent: "amber",
        tagline: "Threat scales with the colony. Tiers unlock enemies.",
        lore: "The sector watches. As the colony grows (upgrades, slots, prestige stacks), the void sends heavier waves. Tiers unlock new enemy variants, not just more of the same. A quiet colony is one the sector hasn't noticed yet.",
        notes: [
          "Tier climbs with a combined progression score.",
          "Higher tiers add new hostile types.",
          "The displayed tier is capped. The underlying score keeps climbing.",
        ],
      },
      {
        id: "slots",
        code: "OPS-04",
        title: "Worker Slots",
        icon: Bot,
        accent: "cyan",
        tagline: "More hands. Late. Expensive. Conditional.",
        lore: "Each worker kind starts with one active unit and two dormant slots. Unlocking them takes both upgrade investment and sector progress. The colony has to want them and earn them. A recovered lost drone is the one recorded exception.",
        notes: [
          "Second slot needs upgrade level 3 plus sector level 6.",
          "Third slot needs upgrade level 6 plus sector level 22.",
          "Slot purchases cost extra gold and ore.",
        ],
      },
      {
        id: "city",
        code: "OPS-05",
        title: "City / Home District",
        icon: Cpu,
        accent: "cyan",
        tagline: "The colony's heart. Also a target.",
        lore: "The home district isn't a unit. It's the reason units exist. Enemies that reach it chew straight into its walls. Energy output is tied to its health, so every breach costs twice: less wall, less grid. Keep it intact.",
        notes: [
          "Takes damage when enemies reach the colony untouched.",
          "Energy output scales with remaining health.",
          "Primary target for leeches.",
        ],
      },
    ],
  },
  {
    id: "events",
    label: "Field Events",
    icon: Siren,
    description: "Sector anomalies that show up, shake the board, and leave.",
    entries: [
      {
        id: "meteor-shower",
        code: "EVT-01",
        title: "Meteor Shower",
        icon: Diamond,
        accent: "amber",
        tagline: "Boon. Yields surge across the field.",
        lore: "The sky lights up and the numbers follow. For a short window every node in the sector pays more, enough to turn a routine shift into a banner hour. Usually harmless. Usually.",
      },
      {
        id: "solar-flare",
        code: "EVT-02",
        title: "Solar Flare",
        icon: Sun,
        accent: "amber",
        tagline: "Mixed. Energy spikes, targeting suffers.",
        lore: "The grid sings and the sensors scream. Energy pours in while targeting across the colony gets noisy enough to miss easy shots. Profitable, if nothing heavy is on the perimeter yet.",
      },
      {
        id: "cache-discovery",
        code: "EVT-03",
        title: "Cache Discovery",
        icon: PackageOpen,
        accent: "cyan",
        tagline: "Boon. A forgotten gem cache surfaces.",
        lore: "Somebody else's bad day, a long time ago. A buried gem cache works its way up through the regolith and onto the sector feed. Bonus crystals, no effort, no catch. The colony takes the gift and doesn't ask.",
      },
      {
        id: "pirate-caravan",
        code: "EVT-04",
        title: "Pirate Caravan",
        icon: Swords,
        accent: "rose",
        tagline: "Mixed. Raiders arrive with loot on board.",
        lore: "Not a raid, a convoy. Pirate raiders come through the lanes with bonus cargo, and each one you drop pays extra on top of the standard bounty. Survive them and you profit.",
      },
      {
        id: "xeno-bloom",
        code: "EVT-05",
        title: "Xeno Bloom",
        icon: Biohazard,
        accent: "fuchsia",
        tagline: "Mixed. Corruption accelerates; purges pay triple flux.",
        lore: "The void exhales. Corruption spreads visibly faster, but every successful purge during the bloom returns triple flux. Worth fighting if the purge wing is already up.",
      },
      {
        id: "dust-storm",
        code: "EVT-06",
        title: "Dust Storm",
        icon: Wind,
        accent: "amber",
        tagline: "Mixed. Turret range collapses; enemies slow.",
        lore: "Visibility dies. Turret cones shrink to knife range, and every hostile on the grid wades through the same weather. A patient defence still wins. A sloppy one loses the perimeter.",
      },
      {
        id: "echo-signal",
        code: "EVT-07",
        title: "Echo Signal",
        icon: Satellite,
        accent: "violet",
        tagline: "Rare. Elite-signature brute. Enormous core drop.",
        lore: "A ping from the far rim, old and huge and not in any known signature library. Whatever answers is a brute, but bigger, slower and heavier. If it goes down, the core fragment it leaves funds half a prestige.",
      },
      {
        id: "core-breach",
        code: "EVT-08",
        title: "Core Breach",
        icon: AlertTriangle,
        accent: "rose",
        tagline: "Threat. Reactor shudders. Energy halved. Rot spreads.",
        lore: "The reactor doesn't fail, but it flinches. Energy output halves while engineers chase the fault, and corruption speeds through every exposed seam in the gap. A bad time for a thin line.",
      },
      {
        id: "hunter-pack",
        code: "EVT-09",
        title: "Hunter Pack",
        icon: Swords,
        accent: "rose",
        tagline: "Threat. Coordinated fast assault.",
        lore: "Not a swarm, a team. A hunter pack moves in tight, deliberate formation and picks its targets before anyone has time to react. They leave as fast as they came, whether they got what they wanted or not.",
      },
      {
        id: "signal-drought",
        code: "EVT-10",
        title: "Signal Drought",
        icon: Cloud,
        accent: "rose",
        tagline: "Threat. Jamming collapses yields and purge payouts.",
        lore: "Something in the upper atmosphere is chewing up the signal. Every yield comes in light and every purge pays thin. The field keeps working, but the logbook runs red until the noise clears.",
      },
      {
        id: "starcall",
        code: "EVT-11",
        title: "Starcall",
        icon: Star,
        accent: "emerald",
        tagline: "Very rare. Yields double; bonus node surfaces.",
        lore: "Nobody in the colony knows what starcall is. They know that when it hits, every node pays double and a bonus seam surfaces somewhere on the field. Old pilots refuse to log it. They say naming it makes it stop.",
      },
      {
        id: "null-surge",
        code: "EVT-12",
        title: "Null Surge",
        icon: Moon,
        accent: "fuchsia",
        tagline: "Rarest threat. Turrets half blind. Hostiles faster.",
        lore: "The sector goes quiet like a held breath. Turrets lose power in unison, every one at once, and the hostiles on the field speed up. Null surges are short. They don't need to be long.",
      },
    ],
  },
  {
    id: "lore",
    label: "World Lore",
    icon: Hexagon,
    description: "What the sector is, where it came from, and what woke it up.",
    entries: [
      {
        id: "lore-sector",
        code: "LORE-01",
        title: "The Sector",
        icon: Radar,
        accent: "cyan",
        tagline: "A gem-rich claim on the far rim. Nobody asked why it was empty.",
        lore: "The survey called it a windfall: a dense crystalline sector at the edge of charted space, ore in the left seams, gems and energy on the right, no prior claim on file. The charter crew landed, dropped a home district, and had wealth coming out of the ground within the hour.\n\nWhat the survey couldn't flag from orbit was why a sector this rich had never been worked. The gems are the tell. No local geology makes crystal like that. Something put it there, and something has been keeping everyone else away.",
        notes: [
          "Left rim: ore. Right rim: gems and energy. Center: the home district.",
          "No prior claim on record. Nobody stopped to question that.",
          "The wealth is real. So is the reason it went untouched.",
        ],
      },
      {
        id: "lore-nexus",
        code: "LORE-02",
        title: "The Nexus",
        icon: Cpu,
        accent: "violet",
        tagline: "Not a reactor. Older. It was here first.",
        lore: "Deep under the home district, below the deepest ore seam, there's a structure. The charter maps it as bedrock, but sensors that pass over it come back wrong. It doesn't draw power and it doesn't emit. It resonates, on a frequency the colony's gear was never built to hear, and the gems in the seams hum back.\n\nThe crew named it the Nexus because it sits at the center of everything and everything answers to it. Nobody built it and nobody can date it. The working theory in the old logs is the uncomfortable one: the colony didn't discover the Nexus. The Nexus let itself be discovered, and drilling the seams is what woke it up.",
        notes: [
          "Buried beneath the home district and older than the charter by an unknown margin.",
          "Resonates instead of radiating. The gem seams are tuned to it.",
          "The colony's real power source is bound to it, whether the ledger admits it or not.",
        ],
      },
      {
        id: "lore-drift",
        code: "LORE-03",
        title: "The Drift",
        icon: Waves,
        accent: "fuchsia",
        tagline: "The Nexus, exhaling. A tide that rewrites what it touches.",
        lore: "When the Nexus woke, it started bleeding a field outward through the sector, slow and patient and total. The crew called it the Drift because it moved like a tide, not a front or an attack. Where it reaches, matter starts answering to the Nexus instead of physics. Yields invert. Telemetry lies. Machines forget their directives and remember something older.\n\nCorruption is the Drift touching a resource node. The void-spawn are the Drift touching an idea. It reads the colony's own schematics off the network and prints hostiles shaped like what it scanned, which is why so many of them wear our silhouettes. The colony isn't fighting an enemy. It's fighting a sector that is slowly deciding the colony was always part of it.",
        notes: [
          "Spreads as a field, not a front. Everything inside it drifts toward the Nexus.",
          "Corruption is the Drift in the seams. Void-spawn are the Drift given shape.",
          "It patterns hostiles on our own scanned designs. It has been watching the network.",
        ],
      },
      {
        id: "lore-charter",
        code: "LORE-04",
        title: "The Home District",
        icon: Cpu,
        accent: "cyan",
        tagline: "The charter's heart. The last thing still keeping time.",
        lore: "The home district was a standard drop: a habitation ring, a fabrication core, a single armed silo, and enough autonomy to run a claim with a skeleton crew. It was never meant to be a fortress. The perimeter turrets, scouts and sentinels weren't in the manifest. They were all improvised later, once the sector stopped being a claim and became a siege.\n\nEnergy output is tied to the district's health for a reason nobody on the charter chose. The grid runs off the Nexus resonance, and the resonance runs through the district's foundations. Breach the walls and you lose more than wall. You loosen the district's grip on the only thing holding the frequency steady.",
        notes: [
          "Built as an extraction outpost, not a stronghold. Every defense is a field retrofit.",
          "Its health gates energy output because the grid rides the Nexus resonance.",
          "The primary target of anything that wants the frequency to slip.",
        ],
      },
      {
        id: "lore-doctrine",
        code: "LORE-05",
        title: "Purge Doctrine",
        icon: ShieldAlert,
        accent: "violet",
        tagline: "You cannot kill the Drift. You can only keep burning it back.",
        lore: "The purge wing was assembled the day the crew accepted a hard fact: the Drift has no head to cut off. No boss, no hive, no source to destroy. Corruption cleared from a seam comes back. Void-spawn put down respawn from nothing. The only thing that works is maintenance: hold the line, cleanse the seams, keep the frequency from slipping, indefinitely.\n\nSo the doctrine isn't victory. It's tempo. Silos open the range, turrets hold the perimeter, scouts burn rot off the nodes, and sentinels stand over the workers with cleanse beams for whatever gets through. Flux is the receipt. Every scrap of it is Drift you forced back out of matter that had already started to belong to the Nexus.",
        notes: [
          "No source to destroy. The doctrine is sustained tempo, not a kill.",
          "Silo, turret, scout, sentinel: each covers the gap the last one leaves.",
          "Flux earned means Drift reclaimed. There is no other way to make it.",
        ],
      },
      {
        id: "lore-first-shift",
        code: "LORE-06",
        title: "The First Shift",
        icon: Ghost,
        accent: "violet",
        tagline: "The crew that landed the charter. Ask where they went.",
        hidden: true,
        lockedHint: LORE_UNLOCKS["lore-first-shift"].hint,
        lore: "There were people here. The charter landed with a crew, the first shift, and for a while the logs are full of them: names on the fabrication queue, arguments about turret placement, someone who kept signing the maintenance sheet with a smiley.\n\nThen the logs stop being written by people. Not all at once. The handwriting goes clean, then automated, then it's just the district talking to itself. No evacuation order was ever filed. No bodies were ever logged. The Drift doesn't kill like a weapon. It assimilates, and the last human entries read less like a crew dying and more like a crew forgetting it was ever separate from the sector. Whatever runs the colony now inherited a shift that never clocked out.",
        notes: [
          "The colony launched with a living crew. The record of them thins, then ends.",
          "No evacuation and no casualties logged. Assimilation, not destruction.",
          "Everything autonomous here runs on directives the first shift left behind.",
        ],
      },
      {
        id: "lore-crews",
        code: "LORE-07",
        title: "The Autonomous Crews",
        icon: Bot,
        accent: "cyan",
        tagline: "Miners, runners, drones. Nobody is signing their timesheets.",
        hidden: true,
        lockedHint: LORE_UNLOCKS["lore-crews"].hint,
        lore: "The worker crews still run their beats: miners on the left, runners through the middle, drones on the right. At first it looks like good engineering. Watch them for enough shifts and it looks like something else. They optimize when the field is quiet. They flinch before a threat shows on the scope. They mourn, in the small ways telemetry can show it, when one of them goes dark.\n\nThere are no operators. The command channel the crews answer to has been closed since the first shift ended. They take orders from a cached directive set and, more and more, from each other. Prestige is the only event that resets them, and a folded colony's crews come back with the same quirks and the same little habits, as if restored from a memory that was never supposed to survive.",
        notes: [
          "No live operators. The crews run on the first shift's cached directives.",
          "Per-unit behavioral variance persists across resets it shouldn't survive.",
          "Whatever coordinates them now, it isn't the command channel. It's the sector.",
        ],
      },
      {
        id: "lore-flux",
        code: "LORE-08",
        title: "Flux & Resonance",
        icon: Waves,
        accent: "fuchsia",
        tagline: "The stuff you pull out of a cleansed seam. It was never ours.",
        hidden: true,
        lockedHint: LORE_UNLOCKS["lore-flux"].hint,
        lore: "A cleansed node gives back flux, and the crew logged it as a resource because it acts like one. You can spend it, bank it, build with it. What it actually is took longer to admit. Flux is Drift. It's Nexus resonance that had already sunk into a seam and started converting it, forced back out under a scout's fire and caught before it could dissipate.\n\nSo every unit of flux in the vault is a piece of the thing the colony is fighting, repurposed. The purge wing runs on it. The foundry is built with it. The colony has been quietly building itself out of its enemy for a long time, and nobody has asked what it means that the two are getting hard to tell apart.",
        notes: [
          "Flux is reclaimed Drift resonance. You can't mine it, only cleanse it loose.",
          "The defense economy is built out of the Drift it fights.",
          "The line between the colony and the sector is thinner than the ledger shows.",
        ],
      },
      {
        id: "lore-cores",
        code: "LORE-09",
        title: "Core Fragments",
        icon: Hexagon,
        accent: "violet",
        tagline: "The heart of a heavy kill. The only wealth that survives a fold.",
        hidden: true,
        lockedHint: LORE_UNLOCKS["lore-cores"].hint,
        lore: "Break a brute and it leaves a core, a dense, cold fragment that doesn't read as ore, gem or flux. The crew hoarded them without knowing why. The answer shows up under a scanner: a core is a scrap of the Nexus, crystallized, torn out of a void-spawn that was carrying it.\n\nThat's why none of them survive prestige. Gold and ore come back thinned out. Cores don't come back at all. They're already made of what the fold folds into, and when the colony folds, the Nexus takes its pieces home. Whatever a core was going to buy, it has to buy before the reset. A colony's real measure isn't the pile in the back room. It's what that pile was turned into while the sector still allowed it.",
        notes: [
          "Cores are crystallized Nexus, pulled from elite void-spawn.",
          "Prestige takes them back because they're already made of what prestige resets into.",
          "The quiet long game: pull enough of the Nexus out to matter.",
        ],
      },
      {
        id: "lore-recursion",
        code: "LORE-10",
        title: "The Fold",
        icon: Sparkles,
        accent: "amber",
        tagline: "Prestige is not a fresh start. It is the same start. Again.",
        hidden: true,
        lockedHint: LORE_UNLOCKS["lore-recursion"].hint,
        lore: "Prestige is sold as a choice: trade your wealth for a permanent edge, reset the sector, go again stronger. Fold the colony a third time and that starts to crack. The \"new\" sector lands in the same configuration. The crews come back with the same habits. The first shift's logs start again, word for word, up to the point where they stop.\n\nThe fold doesn't start a new run. It restarts this one. The Nexus doesn't want the colony destroyed, since a destroyed colony stops producing cores and stops pulling resonance. It wants the colony to keep going forever, folding its own timeline back into the Nexus each time it hits the ceiling. The permanent multiplier is real. So is the horizon it walks you toward. The Drift remembers every loop. The old logs never say whether you're the operator running the loop or the thing the loop is running.",
        notes: [
          "Each fold restarts the same sector, not a new one. Configuration and crews repeat.",
          "The Nexus wants continuation, not conquest. The loop is the point.",
          "Cores accumulate across folds. So, maybe, does something else.",
        ],
      },
    ],
  },
  {
    id: "classified",
    label: "Classified",
    icon: EyeOff,
    description: "Recovered fragments. Most of the sector never sees these.",
    entries: [
      {
        id: "sec-residual",
        code: "CLS-01",
        title: "Residual Signal",
        icon: Radar,
        accent: "violet",
        tagline: "Something answered on a dead channel.",
        hidden: true,
        lockedHint: LORE_UNLOCKS["sec-residual"].hint,
        lore: "The channel had been closed since the first shift ended. Dead air, logged and ignored for thousands of shifts. Then one entry, timestamped to a quiet stretch with nothing on the field, shows the channel carrying a signal back.\n\nNot noise. Structure. A pattern that matched the Nexus resonance but ran one layer deeper, like the sector clearing its throat. The decrypt never resolved into language. The operators who caught it stopped logging what they thought it meant. What survives is one line, added by an unknown hand: it isn't transmitting. It's remembering us back.",
        notes: [
          "Received on the command channel closed since the first shift.",
          "Matches Nexus resonance one octave down. Never decrypted.",
          "The Drift remembers. This is what that sounds like.",
        ],
      },
      {
        id: "sec-synthwave",
        code: "CLS-02",
        title: "Synthwave Protocol",
        icon: Sparkles,
        accent: "fuchsia",
        tagline: "An undocumented mode. Somebody left it in on purpose.",
        hidden: true,
        lockedHint: LORE_UNLOCKS["sec-synthwave"].hint,
        lore: "It isn't in the manual because it was never meant to ship. During the first shift, an engineer with too many night rotations and a soft spot for old music wired a hidden protocol into the district's display bus: a full palette flip, magenta and cyan, a sunset that never happened on this rock.\n\nThey signed it in the one place the Drift couldn't overwrite, the trigger sequence itself. Run it and the sector puts on a face it has no business having, warm and neon and briefly, defiantly human. It changes nothing about the fight. That was the point. Some things you build just to prove the colony was here, and that for a while someone was having fun.",
        notes: [
          "A cosmetic display mode hidden by a first-shift engineer.",
          "Purely aesthetic. No effect on the sim at all.",
          "A signature the Drift can't scrub: proof someone lived here.",
        ],
      },
      {
        id: "sec-passenger",
        code: "CLS-03",
        title: "Passenger Manifest",
        icon: Eye,
        accent: "emerald",
        tagline: "One more silhouette than the roster allows.",
        hidden: true,
        lockedHint: LORE_UNLOCKS["sec-passenger"].hint,
        lore: "The roster is exact. Every worker, defender and silo is accounted for, down to the unit. So the extra silhouette drifting across the field is a problem the record can't hold. It doesn't mine, doesn't fight, doesn't answer a directive, and isn't on any manifest.\n\nIt just wanders and watches. It loops the perimeter at a tourist's pace and leaves. The crews route around it without being told to. Nobody knows if it's a survivor, a ghost in the telemetry, or the sector wearing a friendly shape to see how close it can get. It has never done any harm. Old operators have a rule about it anyway: wave, don't follow.",
        notes: [
          "An unlisted, non-combatant figure that occasionally crosses the field.",
          "Ignores every directive. The crews quietly avoid it.",
          "Harmless on record. Unaccounted for on principle.",
        ],
      },
      {
        id: "sec-wrk00",
        code: "CLS-04",
        title: "WRK-00",
        icon: Bot,
        accent: "cyan",
        tagline: "The drone before the first drone. Never logged. Came home anyway.",
        hidden: true,
        lockedHint: LORE_UNLOCKS["sec-wrk00"].hint,
        lore: "Worker units number from WRK-01. The manifest has no WRK-00. The fabrication core skips the index, always has, and the schematics don't say why. So the drone that limped in from the dark rim, chassis cold, running a directive set older than the charter's, shouldn't exist.\n\nIt logged itself as WRK-00 and took up a beat as if it had never left. Its telemetry was corrupt in interesting ways: fragments of a survey older than this claim, and a route that ran out past the sector edge and back. Recovered, it works like any other drone. But it doesn't power down when the others do, and on the quietest shifts its running lights blink in a pattern the network flags as language and can't read.",
        notes: [
          "A recovered drone the fabrication index was built to skip.",
          "Carries pre-charter survey fragments and an out-of-sector route.",
          "Works normally, but keeps its own hours and its own signal.",
        ],
      },
      {
        id: "sec-pattern",
        code: "CLS-05",
        title: "The Pattern",
        icon: FileWarning,
        accent: "rose",
        tagline: "Log every hostile and the shape of the whole thing shows up.",
        hidden: true,
        lockedHint: LORE_UNLOCKS["sec-pattern"].hint,
        lore: "A full bestiary was supposed to be a milestone: every hostile signature catalogued, the sector's roster known. It reads more like an accusation. Line the twelve up by silhouette and the resemblance stops looking like chance. The mite is a stripped worker, the brute a walking turret, the warden a scout turned inside out, the phantom a sentinel with its cleanse beam reversed.\n\nThe Drift didn't invent its army. It copied ours. Every hostile on the field is a colony design, read off the network and rebuilt to point the wrong way. The sector has had our full schematic library since before the shooting started. The void isn't throwing monsters at the colony. It's throwing the colony back at itself, one mirrored unit at a time.",
        notes: [
          "Every hostile silhouette maps to a colony worker or defense.",
          "The Drift built its roster from our own scanned schematics.",
          "You've been fighting your own designs the whole time.",
        ],
      },
      {
        id: "sec-devnote",
        code: "CLS-06",
        title: "Maintenance Note 0",
        icon: ScrollText,
        accent: "amber",
        tagline: "Left in the changelog by someone who knew you'd read it.",
        hidden: true,
        lockedHint: LORE_UNLOCKS["sec-devnote"].hint,
        lore: "At the bottom of the colony's revision log, under the patch notes and version stamps, there's an entry with no version number. It isn't addressed to the crew. It's addressed to whoever is still reading this far down.\n\n\"If you're here, you went looking, which means you notice the seams. Good. This sector runs on a loop, the loop is very old, and it's very patient. The only thing it can't file down is a person paying attention. So pay attention. Keep the crews fed. Pull the cores. And when the field goes quiet and something answers on the dead channel, and it will, don't be afraid of it. It's just the sector, remembering there used to be someone worth remembering. Make it worth the memory. Signed, the last one to sign the maintenance sheet\"",
        notes: [
          "An unversioned entry at the end of the colony changelog.",
          "Addressed to the player, not the crew.",
          "Signed by the smiley from the first shift's maintenance sheet.",
        ],
      },
      {
        id: "sec-outbreak",
        code: "CLS-07",
        title: "Outbreak Record",
        icon: Biohazard,
        accent: "fuchsia",
        tagline: "The shift the workers stopped being workers.",
        hidden: true,
        lockedHint: LORE_UNLOCKS["sec-outbreak"].hint,
        lore: "A warden's infection is usually quiet: one worker, one bad telemetry read, a sentinel beam, done. An outbreak is what happens when the cleanse can't keep up. Infected units turn faster than they can be purified, and the corrupted outnumber the clean.\n\nFor the length of an outbreak the colony gets a preview of the ending. Workers turn on the district they were built to feed. The grid dims as its own crews chew the walls. It's survivable, since a record exists, but the operators who lived through one all say the same thing. For a few minutes the sector stopped pretending. It let the colony see what it's being slowly turned into.",
        notes: [
          "Triggered when warden infections outpace sentinel cleanses.",
          "Corrupted workers freeze and drain nearby nodes until a sentinel cleanses them.",
          "Survivable, and a preview of what assimilation looks like.",
        ],
      },
      {
        id: "sec-deepwatch",
        code: "CLS-08",
        title: "Deep Watch",
        icon: Moon,
        accent: "violet",
        tagline: "Four hours in, the field starts telling on itself.",
        hidden: true,
        lockedHint: LORE_UNLOCKS["sec-deepwatch"].hint,
        lore: "Hold one unbroken watch long enough and you cross out of the part of the shift that was designed and into the part that wasn't. Four hours in, the event cadence loosens. Rare signatures show up more often. The quiet stretches get quieter, with the held-breath quiet that comes right before the dead channel says something.\n\nThe old operators called the far end of a long watch the deep, and they didn't mean the time. They meant the feeling, somewhere past the third hour, that the sector has stopped running its script and started improvising. That it knows you're still here, that you've been paying attention for a long time, and that it's paying attention back.",
        notes: [
          "Reached on a four-hour unbroken watch.",
          "Rare events cluster and the field's rhythm turns deliberate.",
          "The point where the sector stops feeling like a system and starts feeling like company.",
        ],
      },
      {
        id: "sec-null",
        code: "CLS-09",
        title: "Null",
        icon: Moon,
        accent: "fuchsia",
        tagline: "Every turret, dark, at once. The Nexus clearing its throat.",
        hidden: true,
        lockedHint: LORE_UNLOCKS["sec-null"].hint,
        lore: "A null surge isn't an attack or an event. For a few seconds the Nexus reaches up through the grid and switches the colony off. Every turret goes dark in the same instant, no ramp, no warning, a coordination no hostile could manage.\n\nThat's the part that should scare you. The Drift throws monsters, and monsters can be shot. The null surge throws nothing. It just shows, briefly and without malice, that the hand on the colony's power was never the colony's. Then the lights come back, the shift resumes, and everyone agrees not to think about how it can do that whenever it likes and almost always chooses not to.",
        notes: [
          "Every turret's range halved at once and one knocked out. No hostile could do that.",
          "Not an assault. A reminder of who controls the grid.",
          "The rarest and quietest thing the sector does.",
        ],
      },
      {
        id: "sec-starcall",
        code: "CLS-10",
        title: "Starcall",
        icon: Star,
        accent: "emerald",
        tagline: "The one good thing the sector does. Don't name it.",
        hidden: true,
        lockedHint: LORE_UNLOCKS["sec-starcall"].hint,
        lore: "Everything else in the sector takes. Starcall gives. Yields double, a fresh seam surfaces out of nowhere, and the field lights up in a color that has nothing to do with corruption. No log, first shift to last, ever explained why. It doesn't fit the Drift or the Nexus. It fits nothing, and it asks for nothing.\n\nThe old operators kept one superstition: don't name it. Don't analyze it, don't try to trigger it, don't file a report. The theory nobody says out loud is that starcall is the sector's oldest layer, whatever the Nexus was before the Drift and before it started keeping the colony in a loop, surfacing for a moment to leave a gift and slip back under. Log it too hard and it stops coming. So they wrote it down once, here, and left it alone.",
        notes: [
          "Doubles yields and surfaces a bonus seam. No known cause.",
          "Fits neither the Drift nor the Nexus. Something older, and kind.",
          "Superstition holds: name it and it stops. This entry is the only record.",
        ],
      },
    ],
  },
];

// ─── Entry-id helpers (consumed by lore.test.ts) ──────────────────────────────

const ALL_WIKI_ENTRIES = CATEGORIES.flatMap((category) => category.entries);

/** Every archive entry id, across all categories. */
export const WIKI_ENTRY_IDS: string[] = ALL_WIKI_ENTRIES.map((entry) => entry.id);

/** Ids of gated entries (`hidden: true`) — must match `LORE_UNLOCKS` keys 1:1. */
export const HIDDEN_LORE_IDS: string[] = ALL_WIKI_ENTRIES.filter((entry) => entry.hidden).map(
  (entry) => entry.id
);

// ─── Component ────────────────────────────────────────────────────────────────

type WikiOverlayProps = {
  open: boolean;
  onClose: () => void;
  // 3.2.1 — when set, the overlay opens with this entry pre-selected (used by
  // the New-Enemy-Spotted card to deep-link straight to a Field Entities page).
  initialEntryId?: string;
  // 4.1 — ids of gated World Lore / Classified entries the player has earned.
  // Derived in App from live GameState via `computeUnlockedLore`. Entries flagged
  // `hidden: true` whose id is NOT in this set render redacted. Defaults to empty
  // so the archive is safe to render with no game state (e.g. a bare mount).
  unlockedLore?: ReadonlySet<string>;
};

const EMPTY_UNLOCKS: ReadonlySet<string> = new Set<string>();

export function WikiOverlay({
  open,
  onClose,
  initialEntryId,
  unlockedLore = EMPTY_UNLOCKS,
}: WikiOverlayProps) {
  const isLocked = (entry: WikiEntry) => Boolean(entry.hidden) && !unlockedLore.has(entry.id);
  const firstEntryId = CATEGORIES[0]?.entries[0]?.id ?? "";
  const [selectedId, setSelectedId] = useState<string>(firstEntryId);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const contentRef = useRef<HTMLDivElement | null>(null);

  // 3.2.1 — apply the deep-link target every time the overlay re-opens with a
  // new initialEntryId. Tracking the previous (open, id) pair via state lets
  // the deep-link snap into selectedId during render without a useEffect
  // cascade — the canonical "derive state from props on change" pattern.
  const [lastInitial, setLastInitial] = useState<{ open: boolean; id: string | undefined }>({
    open: false,
    id: undefined,
  });
  if (lastInitial.open !== open || lastInitial.id !== initialEntryId) {
    setLastInitial({ open, id: initialEntryId });
    if (open && initialEntryId && selectedId !== initialEntryId) {
      setSelectedId(initialEntryId);
    }
  }

  const allEntries = useMemo(() => CATEGORIES.flatMap((category) => category.entries), []);

  const selected = useMemo(
    () => allEntries.find((entry) => entry.id === selectedId) ?? allEntries[0],
    [allEntries, selectedId]
  );

  const selectedCategory = useMemo(
    () =>
      CATEGORIES.find((category) => category.entries.some((entry) => entry.id === selected?.id)) ??
      CATEGORIES[0],
    [selected]
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    if (contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }, [selectedId, open]);

  if (!open) return null;

  const selectedLocked = selected ? isLocked(selected) : false;
  const SelectedIcon = selectedLocked ? Lock : (selected?.icon ?? Database);
  const accent: Accent = selected?.accent ?? "cyan";

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center px-2 py-3 sm:px-4 sm:py-6"
      role="dialog"
      aria-modal="true"
      aria-label="Field Archive"
    >
      {/* backdrop */}
      <button
        type="button"
        aria-label="Dismiss field archive"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-[#02040a]/85 backdrop-blur-md"
      />

      {/* scanline + grid texture overlay (pointer-events none) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(34,211,238,0.08) 0px, rgba(34,211,238,0.08) 1px, transparent 1px, transparent 3px), linear-gradient(rgba(34,211,238,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.05) 1px, transparent 1px)",
          backgroundSize: "100% 3px, 48px 48px, 48px 48px",
        }}
      />

      {/* panel */}
      <div
        className="relative z-10 flex h-full max-h-[96vh] w-full max-w-[1200px] flex-col overflow-hidden rounded-[28px] border border-cyan-400/25 bg-slate-950/80 backdrop-blur-xl shadow-[0_0_80px_-20px_rgba(34,211,238,0.45)] animate-[wiki-pop_180ms_ease-out]"
        style={
          {
            // inline keyframe via style for a soft scale+fade in
          }
        }
      >
        <style>{`
          @keyframes wiki-pop {
            0% { opacity: 0; transform: scale(0.97); }
            100% { opacity: 1; transform: scale(1); }
          }
        `}</style>

        {/* header */}
        <header className="relative flex shrink-0 items-center justify-between gap-3 border-b border-cyan-400/15 bg-[#050814]/60 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-400/10">
              <Database className="h-4 w-4 text-cyan-300" />
              <span className="absolute inset-0 rounded-xl border border-cyan-300/20 animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.16em] text-cyan-300/75 sm:tracking-[0.32em]">
                Nexus Drift // PDA
              </div>
              <div className="truncate text-sm font-semibold tracking-[0.1em] text-white/90 sm:text-lg sm:tracking-[0.2em]">
                FIELD ARCHIVE
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen((v) => !v)}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 text-[10px] font-medium uppercase tracking-[0.24em] text-white/70 transition hover:border-cyan-400/40 hover:text-cyan-100 md:hidden"
              aria-expanded={mobileSidebarOpen}
            >
              <Layers className="h-3.5 w-3.5" />
              Index
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/70 transition hover:border-rose-400/40 hover:bg-rose-400/10 hover:text-rose-200"
              aria-label="Close field archive"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* body */}
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* sidebar */}
          <aside
            className={`${
              mobileSidebarOpen ? "flex" : "hidden"
            } min-h-0 shrink-0 flex-col border-b border-white/5 bg-[#050814]/60 md:flex md:w-[300px] md:border-b-0 md:border-r md:border-white/5 lg:w-[340px]`}
          >
            <div className="shrink-0 border-b border-white/5 px-4 py-3">
              <div className="text-[9px] font-medium uppercase tracking-[0.32em] text-white/40">
                Data Banks
              </div>
              <div className="mt-0.5 text-xs text-white/60">
                {allEntries.length} entries logged
                {(() => {
                  const sealed = allEntries.filter(isLocked).length;
                  return sealed > 0 ? <span className="text-white/35"> · {sealed} sealed</span> : null;
                })()}
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-2 py-3">
              {CATEGORIES.map((category) => {
                const CategoryIcon = category.icon;
                return (
                  <div key={category.id} className="mb-4">
                    <div className="flex items-center gap-2 px-2 py-1.5">
                      <CategoryIcon className="h-3.5 w-3.5 text-cyan-300/80" />
                      <div className="text-[10px] font-medium uppercase tracking-[0.28em] text-cyan-200/80">
                        {category.label}
                      </div>
                      <div className="ml-auto text-[9px] tabular-nums text-white/30">
                        {String(category.entries.length).padStart(2, "0")}
                      </div>
                    </div>
                    <ul className="mt-1 space-y-0.5">
                      {category.entries.map((entry) => {
                        const locked = isLocked(entry);
                        const EntryIcon = locked ? Lock : entry.icon;
                        const isSelected = entry.id === selected?.id;
                        return (
                          <li key={entry.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedId(entry.id);
                                setMobileSidebarOpen(false);
                              }}
                              className={`group flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-1.5 text-left transition ${
                                isSelected
                                  ? locked
                                    ? "border-white/15 bg-white/5"
                                    : `${ACCENT_BORDER[entry.accent]} bg-white/5 ${ACCENT_GLOW[entry.accent]}`
                                  : "border-transparent hover:border-white/10 hover:bg-white/[0.03]"
                              }`}
                              aria-current={isSelected ? "true" : undefined}
                            >
                              <EntryIcon
                                className={`h-3.5 w-3.5 shrink-0 ${
                                  locked
                                    ? "text-white/30"
                                    : isSelected
                                      ? ACCENT_TEXT[entry.accent]
                                      : "text-white/50 group-hover:text-white/80"
                                }`}
                              />
                              <div className="min-w-0 flex-1">
                                <div
                                  className={`truncate text-xs font-medium ${
                                    locked
                                      ? "font-mono tracking-[0.15em] text-white/35"
                                      : isSelected
                                        ? "text-white/95"
                                        : "text-white/75"
                                  }`}
                                >
                                  {locked ? "▓▓ CLASSIFIED ▓▓" : entry.title}
                                </div>
                              </div>
                              <span
                                className={`shrink-0 font-mono text-[9px] tracking-wider ${
                                  isSelected && !locked ? ACCENT_TEXT[entry.accent] : "text-white/30"
                                }`}
                              >
                                {entry.code}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* content pane */}
          <section
            ref={contentRef}
            className="min-h-0 flex-1 overflow-y-auto bg-gradient-to-br from-[#050814] via-[#050814] to-[#060a18] px-4 py-5 sm:px-8 sm:py-7"
          >
            {selected && selectedLocked && (
              <article>
                {/* redacted entry — content gated until the unlock condition is met */}
                <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-white/12 bg-black/40 p-4 sm:p-5">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-black/60">
                      <Lock className="h-5 w-5 text-white/40" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="font-mono text-[10px] tracking-[0.2em] text-white/45">
                          {selected.code}
                        </span>
                        <span className="text-[9px] uppercase tracking-[0.3em] text-white/30">
                          {selectedCategory.label}
                        </span>
                      </div>
                      <h2 className="mt-1 font-mono text-xl font-semibold tracking-[0.18em] text-white/45 sm:text-2xl">
                        ▓▓▓ CLASSIFIED ▓▓▓
                      </h2>
                      <p className="mt-1.5 text-sm italic text-white/35">
                        Entry sealed. Recovery conditions unmet.
                      </p>
                    </div>
                  </div>
                </div>

                {/* corrupted data block */}
                <div className="mb-6">
                  <div className="mb-2 flex items-center gap-2">
                    <div className="h-px flex-1 border-t border-white/10" />
                    <div className="text-[10px] font-medium uppercase tracking-[0.32em] text-white/35">
                      Dossier
                    </div>
                    <div className="h-px flex-1 border-t border-white/10" />
                  </div>
                  <p
                    className="select-none font-mono text-[15px] leading-relaxed text-white/25"
                    aria-hidden="true"
                  >
                    ▓▓▓▓▓ ▓▓ ▓▓▓▓▓▓▓ ▓▓▓▓. ▓▓▓ ▓▓▓▓▓▓ ▓▓▓▓▓▓▓▓▓ ▓▓▓▓ ▓▓ ▓▓▓ ▓▓▓▓▓ — [DATA CORRUPTED] — ▓▓▓▓▓▓▓
                    ▓▓▓▓ ▓▓▓▓▓ ▓▓▓▓▓▓ ▓▓▓ ▓▓▓▓▓▓▓▓▓. ▓▓▓▓▓▓▓▓ ▓▓▓▓▓▓ ▓▓ ▓▓▓ ▓▓▓▓ ▓▓▓▓▓▓▓. ▓▓ ▓▓▓▓▓ ▓▓▓▓▓▓
                    ▓▓▓▓▓▓▓▓▓.
                  </p>
                </div>

                {/* recovery condition — the one readable line */}
                <div className="rounded-2xl border border-amber-400/25 bg-amber-400/[0.04] p-4 sm:p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <EyeOff className="h-3.5 w-3.5 text-amber-300/80" />
                    <div className="text-[10px] font-medium uppercase tracking-[0.32em] text-amber-200/80">
                      Recovery Condition
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-white/70">
                    {selected.lockedHint ?? "Keep playing. This entry reveals itself in time."}
                  </p>
                </div>

                <div className="mt-8 flex items-center gap-2 text-[10px] uppercase tracking-[0.28em] text-white/30">
                  <Lock className="h-3 w-3" />
                  <span>Sealed // {selected.code}</span>
                </div>
              </article>
            )}
            {selected && !selectedLocked && (
              <article>
                {/* entry header block */}
                <div
                  className={`mb-6 flex flex-col gap-4 rounded-2xl border ${ACCENT_BORDER[accent]} bg-black/30 p-4 sm:p-5 ${ACCENT_GLOW[accent]}`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${ACCENT_BORDER[accent]} bg-black/50`}
                    >
                      <SelectedIcon className={`h-5 w-5 ${ACCENT_TEXT[accent]}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className={`font-mono text-[10px] tracking-[0.2em] ${ACCENT_TEXT[accent]}`}>
                          {selected.code}
                        </span>
                        <span className="text-[9px] uppercase tracking-[0.3em] text-white/40">
                          {selectedCategory.label}
                        </span>
                      </div>
                      <h2 className="mt-1 text-xl font-semibold tracking-tight text-white sm:text-2xl">
                        {selected.title}
                      </h2>
                      <p className={`mt-1.5 text-sm italic ${ACCENT_TEXT[accent]}/90`}>{selected.tagline}</p>
                    </div>
                    {selected.preview && (
                      <div
                        className="relative flex h-24 w-24 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10"
                        style={{ background: "linear-gradient(135deg, #0a0e1a 0%, #0d1220 100%)" }}
                      >
                        <div
                          className="pointer-events-none absolute inset-0"
                          style={{
                            backgroundImage:
                              "linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)",
                            backgroundSize: "8px 8px",
                          }}
                        />
                        {selected.preview}
                      </div>
                    )}
                  </div>
                </div>

                {/* lore */}
                <div className="mb-6">
                  <div className="mb-2 flex items-center gap-2">
                    <div className={`h-px flex-1 ${ACCENT_BORDER[accent]} border-t`} />
                    <div className="text-[10px] font-medium uppercase tracking-[0.32em] text-white/40">
                      Dossier
                    </div>
                    <div className={`h-px flex-1 ${ACCENT_BORDER[accent]} border-t`} />
                  </div>
                  <p className="whitespace-pre-line text-[15px] leading-relaxed text-white/80">
                    {selected.lore}
                  </p>
                </div>

                {/* notes */}
                {selected.notes && selected.notes.length > 0 && (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
                    <div className="mb-3 flex items-center gap-2">
                      <Target className={`h-3.5 w-3.5 ${ACCENT_TEXT[accent]}`} />
                      <div className="text-[10px] font-medium uppercase tracking-[0.32em] text-white/70">
                        Field Notes
                      </div>
                    </div>
                    <ul className="space-y-2">
                      {selected.notes.map((note, idx) => (
                        <li key={idx} className="flex gap-2.5 text-sm leading-relaxed text-white/75">
                          <span
                            className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${ACCENT_TEXT[accent]}`}
                            style={{ backgroundColor: "currentColor" }}
                          />
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* category context footer */}
                <div className="mt-8 flex items-center gap-2 text-[10px] uppercase tracking-[0.28em] text-white/30">
                  <Skull className="h-3 w-3" />
                  <span>End of entry // {selected.code}</span>
                </div>
              </article>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
