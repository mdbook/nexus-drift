import type {
  EnemyArchetype,
  EnemyKind,
  ResourceKey,
  TaskState,
  UpgradeKey,
  VisibleResourceKey,
  WorkerKind,
} from "@/game/types";

// 3.0.0: base costs stretched so 3rd turret / multi-worker slots take 1+ hr
// each, and full-doctrine runs land in the multi-session wallpaper range
// (see plan file "let-s-get-ready-for-playful-snowflake.md" Section A).
export const UPGRADES: Record<UpgradeKey, { baseCost: number; growth: number }> = {
  miner: { baseCost: 22, growth: 1.24 },
  // 4.8.0: 170 → 110 gold, plus ORE_UPGRADE_COST.drill in ore (see balance-log.md).
  drill: { baseCost: 110, growth: 1.27 },
  reactor: { baseCost: 520, growth: 1.3 },
  bot: { baseCost: 1100, growth: 1.32 },
  turret: { baseCost: 520, growth: 1.3 },
  shield: { baseCost: 420, growth: 1.28 },
  scout: { baseCost: 280, growth: 1.26 },
  arsenal: { baseCost: 540, growth: 1.29 },
  foundry: { baseCost: 200, growth: 1.26 },
  sentinel: { baseCost: 800, growth: 1.35 },
  archive: { baseCost: 0, growth: 1.3 },
  focusedBeam: { baseCost: 600, growth: 1.35 },
  missileLauncher: { baseCost: 600, growth: 1.3 },
  // 4.12.0: no gold. baseCost is ore; the energy share is ENERGY_UPGRADE_COST.tar.
  tar: { baseCost: 400, growth: 1.3 },
  // 4.13.0: baseCost is ore; the gem share is GEM_UPGRADE_COST.dodge.
  dodge: { baseCost: 500, growth: 1.3 },
  // 4.14.0: baseCost is ore; the flux share is FLUX_UPGRADE_COST.packShield.
  packShield: { baseCost: 200, growth: 1.3 },
  // 4.16.0: baseCost is energy, the whole price. Open from the start, when energy has no other use.
  smoke: { baseCost: 50, growth: 1.5 },
  // 4.17.0: baseCost is gems, the whole price. Gems pile up from the second tier on.
  shock: { baseCost: 60, growth: 1.35 },
  // 4.19.0: no gold. baseCost is ore; the energy share is ENERGY_UPGRADE_COST.trade.
  trade: { baseCost: 600, growth: 1.45 },
  // 4.25.0: no gold. baseCost is cores; the flux share is FLUX_UPGRADE_COST.nexusPulse.
  nexusPulse: { baseCost: 30, growth: 1.4 },
};

export const WORKER = {
  // 3.1.3: tighter spread between work / evade / damaged / traversing so
  // baseline state changes don't feel like gear shifts. Sprint cooldown
  // (WORKER_ABILITIES.sprintSpeedMult) intentionally untouched — it stacks on
  // top of these multipliers as a deliberate burst.
  evadeSpeedBase: 1.0,
  evadeSpeedPanicCap: 0.06,
  evadePanicDivisor: 400,
  panicDelta: {
    evadingWithThreat: 1.8,
    evadingPassive: 0.75,
    working: -2.1,
    recovering: -3.2,
    traversing: -1.2,
    traversingRecovering: -1.8,
    damagedBurst: 6,
  },
  healRate: {
    evading: 0.006,
    evadingShield: 0.004,
    working: 0.028,
    workingShield: 0.01,
    recovering: 0.08,
    recoveringShield: 0.015,
    traversing: 0.014,
    traversingShield: 0.006,
  },
  recoveryHpThreshold: 0.6,
  recoverySpeed: 0.78,
  damagedSpeed: 0.82,
  traversingSpeed: 0.88,
  separationMinDist: 28,
  respawn: {
    hpMin: 25,
    hpBase: 0.55,
    hpShieldBonus: 0.04,
    panic: 40,
    evadeTicks: 36,
    damageTicks: 30,
    rebootDuration: 180,
  },
  combatDamageTicks: 24,
  heavyFireThreshold: 24,
} as const;

/**
 * Per-class worker ability tuning and worker self-defense.
 *
 * 3.0.0 Step 6 — individual variance + abilities + retaliation.
 */
export const WORKER_ABILITIES = {
  // Miner overclock — sustained-harvest crit bonus.
  // A miner that stays at a node for overclockThresholdTicks without taking
  // damage earns overclockCritBonus added to the mining crit-chance roll.
  overclockThresholdTicks: 120,
  overclockCritBonus: 0.1,

  // Runner sprint — panic-triggered speed burst.
  // Fires once per sprintCooldownTicks when panic exceeds the threshold.
  sprintPanicThreshold: 40,
  sprintDurationTicks: 90,
  sprintCooldownTicks: 600,
  sprintSpeedMult: 1.5,

  // Drone scan — per-node corruption-avoidance discount.
  // Any resource node within droneScanRadius of an active drone has its
  // corruptionSoftMultiplier reduced by droneScanCorruptionDiscount, making
  // the node look slightly less scary to non-miner workers.
  droneScanRadius: 100,
  droneScanCorruptionDiscount: 0.15,

  // Worker self-defense — small retaliation hit on each attacker when the
  // worker is not recovering, disabled, or corrupted.
  retaliateBase: 0.35,
  retaliatePerBot: 0.05,
} as const;

/**
 * Worker-vs-enemy collision tuning used by movement.ts.
 * Radii intentionally track the rendered bodies rather than the larger panic
 * / threat radii so blocking feels physical without inflating fear range.
 */
export const WORKER_BLOCKING = {
  workerRadius: {
    miner: 14,
    runner: 15,
    drone: 14,
  } satisfies Record<WorkerKind, number>,
  enemyRadius: {
    mite: 15,
    raider: 24,
    wisp: 13,
    corruptor: 16,
    rusher: 12,
    brute: 27,
    sapper: 10,
    blight: 18,
    leech: 16,
    phantom: 17,
    zapper: 14,
    warden: 18,
  } satisfies Record<EnemyKind, number>,
  softBuffer: 10,
  speedPenaltyPerEnemy: 0.13,
  speedPenaltyCap: 0.55,
  touchingPenaltyPerEnemy: 0.18,
  touchingPenaltyCap: 0.42,
} as const;

export const ENEMY_STATS: Record<
  EnemyKind,
  { hpBase: number; hpWave: number; speedBase: number; speedWave: number }
> = {
  mite: { hpBase: 40, hpWave: 6, speedBase: 1.1, speedWave: 0.02 },
  raider: { hpBase: 65, hpWave: 5, speedBase: 0.9, speedWave: 0.02 },
  wisp: { hpBase: 30, hpWave: 6, speedBase: 1.45, speedWave: 0.02 },
  corruptor: { hpBase: 52, hpWave: 5, speedBase: 1, speedWave: 0.015 },
  rusher: { hpBase: 24, hpWave: 4, speedBase: 1.85, speedWave: 0.025 },
  brute: { hpBase: 160, hpWave: 8, speedBase: 0.55, speedWave: 0.01 },
  sapper: { hpBase: 35, hpWave: 5, speedBase: 1.1, speedWave: 0.02 },
  blight: { hpBase: 95, hpWave: 7, speedBase: 0.8, speedWave: 0.012 },
  // Leech: 40 HP replaced by 50-HP shield; remaining 30 base HP.
  leech: { hpBase: 30, hpWave: 6, speedBase: 0.85, speedWave: 0.015 },
  // Phantom: gains 10-HP shield on top of existing 55 HP.
  phantom: { hpBase: 55, hpWave: 5, speedBase: 1.3, speedWave: 0.018 },
  // Zapper: 10 HP replaced by 20-HP shield; remaining 35 base HP.
  zapper: { hpBase: 35, hpWave: 4, speedBase: 0.75, speedWave: 0.01 },
  // Warden: late-game void infester. Parasite that latches onto workers and
  // must uncloak to feed (3.1.5). HP is huge because the cloaked roaming
  // phase is invulnerable — the only real damage window is the latch, where
  // the warden is pinned and visible to turrets/sentinels/scouts for
  // WARDEN.attachTicks. Speed stays slow so isolated workers still feel
  // threatened but a tight defense can reclaim a latched worker.
  warden: { hpBase: 500, hpWave: 25, speedBase: 0.82, speedWave: 0.012 },
};

export const ENEMY_BUDGET_COST: Record<EnemyKind, number> = {
  mite: 1,
  wisp: 1.25,
  raider: 2.35,
  corruptor: 2.7,
  rusher: 0.9,
  brute: 3.5,
  sapper: 1.6,
  blight: 3.2,
  leech: 2.8,
  phantom: 2.6,
  zapper: 2.4,
  warden: 4.5,
};

export const ENEMY_CONTACT_DAMAGE: Record<EnemyKind, number> = {
  mite: 3.4,
  wisp: 2.6,
  raider: 6.8,
  corruptor: 0,
  rusher: 4,
  brute: 12,
  sapper: 0,
  blight: 0,
  leech: 2,
  phantom: 5,
  zapper: 0,
  warden: 0,
};

/**
 * 3.0.0 — per-enemy-kind priority weights for each target class. Weights are
 * combined with inverse distance in the target picker (pickEnemyTargetMulti):
 * higher weight + closer distance wins. A class with priority 0 is ineligible.
 *
 * Most kinds keep workers (1.0) as the primary target with small secondary
 * weights on defence infrastructure. Specialists pivot harder:
 *  - brute: pushes for turrets (0.85) / city (0.4) on the charge
 *  - sapper: steers for turrets (1.2, higher than workers) so we see it arc
 *    toward the line rather than always running past; its blast still only
 *    triggers near workers and only hurts workers (subsystems/combat.ts)
 *  - rusher: chases scouts (0.9) since they're the softest roamers
 *  - raider / wisp: pick off scouts (0.7); city: 0 so early-game enemies don't camp city when no workers are nearby
 *  - phantom: assassinates sentinels (0.6), the only mobile tank line
 *  - zapper: bolts scouts (0.8) at range
 *  - warden: balanced attach pressure — still mostly workers but willing to
 *    pivot to sentinels when they're the only thing nearby
 *
 * Corruptor / blight / leech have zeroed priorities because they pilot the
 * existing corruption / home-drain flows, not the generic targeting pipeline.
 */
export const ENEMY_TARGET_PRIORITY: Record<
  EnemyKind,
  { worker: number; turret: number; sentinel: number; scout: number; city: number }
> = {
  mite: { worker: 1.0, turret: 0.15, sentinel: 0.1, scout: 0.2, city: 0 },
  raider: { worker: 1.0, turret: 0.25, sentinel: 0.1, scout: 0.7, city: 0 },
  wisp: { worker: 1.0, turret: 0.2, sentinel: 0.1, scout: 0.7, city: 0 },
  corruptor: { worker: 0, turret: 0, sentinel: 0, scout: 0, city: 0 },
  rusher: { worker: 1.0, turret: 0.2, sentinel: 0.1, scout: 0.9, city: 0.2 },
  brute: { worker: 1.0, turret: 0.85, sentinel: 0.3, scout: 0.15, city: 0.4 },
  sapper: { worker: 1.0, turret: 1.2, sentinel: 0.2, scout: 0.2, city: 0.3 },
  blight: { worker: 0, turret: 0, sentinel: 0, scout: 0, city: 0 },
  leech: { worker: 0, turret: 0, sentinel: 0, scout: 0, city: 0 },
  phantom: { worker: 1.0, turret: 0.2, sentinel: 0.6, scout: 0.3, city: 0.2 },
  zapper: { worker: 1.0, turret: 0.4, sentinel: 0.15, scout: 0.8, city: 0.15 },
  warden: { worker: 1.0, turret: 0.15, sentinel: 0.25, scout: 0.15, city: 0.15 },
};

/**
 * 3.0.0 — target-class mitigation constants for enemy contact damage against
 * non-worker targets. Raw ENEMY_CONTACT_DAMAGE is multiplied by the class
 * armor when applied to a turret/scout/sentinel/city so we tune armor per
 * class once rather than per (enemy × target) pair.
 *
 * Workers still use the shield/turret/reactor mitigation pipeline in
 * stepCombat — they're not affected by these constants.
 */
export const TARGET_ARMOR = {
  turretArmor: 0.55,
  sentinelArmor: 0.25,
  scoutArmor: 0.8,
  cityArmor: 0.35,
} as const;

/**
 * Contact radius (px) at which an enemy is considered "touching" a
 * non-worker target class for contact-damage purposes. Values chosen to
 * roughly match the rendered hull sizes; city is larger because the home
 * district covers a wide band of the field.
 */
export const ENEMY_CONTACT_RADIUS = {
  turret: 30,
  scout: 22,
  sentinel: 30,
  city: 70,
} as const;

/**
 * Enemy shield system — leech, phantom, and zapper carry a shield layer that
 * absorbs damage before their HP pool. Shields don't regen while the enemy is
 * being shot; once REGEN_DELAY_TICKS have passed without incoming damage, the
 * shield recovers at REGEN_RATE_PER_TICK per tick.
 */
export const ENEMY_SHIELD: {
  shieldMax: Partial<Record<import("@/game/types").EnemyKind, number>>;
  regenDelayTicks: number;
  regenRatePerTick: number;
} = {
  shieldMax: {
    leech: 50,
    phantom: 10,
    zapper: 20,
  },
  regenDelayTicks: 90, // ~3 seconds at 30 ticks/s
  regenRatePerTick: 0.25,
} as const;

export const ZAPPER = {
  holdDistance: 140,
  firingRange: 170,
  fireIntervalTicks: 90,
  boltLifeTicks: 22,
  boltColor: "rgba(180, 80, 255, 0.9)",
  boltWidth: 2.4,
  disableDurationTicks: 210,
} as const;

const PHANTOM_READY_TICKS = 150;
const PHANTOM_FADE_OUT_TICKS = 18;
const PHANTOM_CLOAKED_TICKS = 60;

export const ENEMY_SPECIAL = {
  sapper: {
    explosionRadius: 60,
    explosionDamage: 18,
    triggerRadius: 22,
    /** Share of turret damage a sapper takes: armor plating, so roughly 1 in 7 gets past the turrets in a long game. */
    turretDamageTaken: 0.25,
    /** Inside a working turret's range the sapper drops its creep and dashes (ENEMY_AI.ambusherDash*). */
    dashUnderFire: true,
  },
  corruptor: {
    corruptionRatePerTick: 0.12,
  },
  blight: {
    corruptionRatePerTick: 0.95,
    scoutDamageResistance: 0.6,
    arsenalResistThreshold: 3,
  },
  leech: {
    drainRadius: 100,
    goldDrainPerTick: 0.4,
    energyDrainPerTick: 0.02,
  },
  // 4.30: the phantom picks its moment. It stays visible for at least `readyTicks`, then holds
  // there until a hit lands or it closes within `nearTargetRange` px of the worker it hunts; it
  // then melts out over `fadeOutTicks` and is hidden for `cloakedTicks` (repositioning behind the
  // worker) before it gathers again at 0. `cloakTicks` counts along that path.
  phantom: {
    readyTicks: PHANTOM_READY_TICKS,
    fadeOutTicks: PHANTOM_FADE_OUT_TICKS,
    visibleTicks: PHANTOM_READY_TICKS + PHANTOM_FADE_OUT_TICKS,
    cloakedTicks: PHANTOM_CLOAKED_TICKS,
    cycleTicks: PHANTOM_READY_TICKS + PHANTOM_FADE_OUT_TICKS + PHANTOM_CLOAKED_TICKS,
    nearTargetRange: 56,
  },
  brute: {
    coreDropAmount: 1,
  },
} as const;

export const ENEMY_SEPARATION = {
  minDist: 42,
  resolutionPasses: 2,
} as const;

export const ENEMY_MOVEMENT = {
  combatSpeedScale: 0.561,
  corruptorApproachScale: 0.56,
  strafeAmplitude: 0.18,
  approachMinDistance: 18,
  personalSpaceRadius: 55,
  crowdingThreshold: 2,
  orbitBlend: 0.4,
} as const;

/**
 * 3.0.0 — turret structural HP + break state.
 *
 * Turrets now have a health pool that enemies can damage (wiring lives in
 * stepCombat / damageTurret). When HP reaches 0 the turret enters a
 * `brokenTicks` downtime window (~80s at 30 ticks/s), during which it skips
 * all targeting and firing. On recovery the turret is restored to
 * `maxHp * brokenRecoverRatio` rather than full so chained breaks stay
 * punishing without becoming unrecoverable.
 */
export const TURRET_HP = {
  hpBase: 120,
  hpPerTurretUpgrade: 20,
  hpPerShieldUpgrade: 10,
  brokenDurationTicks: 2400,
  brokenRecoverRatio: 0.5,
  damageFlashTicks: 12,
} as const;

// 3.1.3: turret range cut hard so turrets become a tight perimeter weapon
// rather than reaching halfway across the map at high upgrade levels. The
// `rangeMax` ceiling (270 px on a 1000 px field) guarantees turrets can NEVER
// out-range missile silos, regardless of event modifiers or upgrade stacking.
// Damage and cooldown are nudged up to compensate for the smaller footprint.
export const TURRET = {
  rangeBase: 110,
  rangePerUpgrade: 5,
  rangePerReactor: 2,
  rangeMax: 270,
  damageBase: 13,
  damagePerTurret: 5,
  damagePerReactor: 3,
  damageWispBonusBase: 4,
  damageWispBonusPerTurret: 2,
  damageRaiderBonusBase: 5,
  damageRaiderBonusPerReactor: 4,
  cooldownBase: 21,
  cooldownPerTurret: 1.7,
  cooldownPerReactor: 0.45,
  cooldownPerTierPair: 0.3,
  cooldownFloor: 7,
  projectileLife: 7,
  missileSpeed: 3.5,
  missileSteering: 0.18,
  missileMaxLife: 90,
  missileHitRadius: 16,
  missileGraceRadius: 28,
  missileCorpseGraceRadius: 24,
  missileDamageBonus: 1.15,
} as const;

// 3.1.3: focused-beam range bonus reduced in line with the new turret range
// budget. Even fully invested it cannot push a turret past `TURRET.rangeMax`.
export const FOCUSED_BEAM = {
  rangePerLevel: 6,
} as const;

/**
 * 3.0.0 Step 5 — missile silo system.
 *
 * Missiles move entirely out of the turret loop. Silos are separate entities
 * deployed per `missileLauncher` upgrade level (see `silosByLevel`). They fire
 * at much longer range and with much higher single-shot damage on a slow
 * cadence (~16s); `missileSpeed` and `missileSteering` differ from turret
 * constants so silo shots curve in more slowly but are harder to dodge.
 *
 * Base turrets lose the missile fallback and always fire instant-hit beams
 * within their (shorter) acquisition range. The `focusedBeam` upgrade now
 * extends that range instead of switching fire modes.
 */
export const MISSILE_SILO = {
  rangeBase: 400,
  // 3.1.3: silos gain a small per-level range bump so the gap above turrets
  // (capped at TURRET.rangeMax = 270) widens as the player invests further.
  rangePerLevel: 6,
  fireIntervalTicks: 480, // ~16s at 30 ticks/s — big cooldown, big hit
  damageBase: 48,
  damagePerLevel: 12,
  missileSpeed: 4.0,
  missileSteering: 0.12, // committed arc — slower to correct than turret (0.18)
  missileMaxLife: 180,
  missileHitRadius: 18,
  missileGraceRadius: 30,
  missileCorpseGraceRadius: 26,
  /** Active silo count indexed by missileLauncher upgrade level. */
  silosByLevel: [1, 1, 1, 2, 2, 3, 3, 3, 3, 4, 4] as const,
} as const;

/**
 * 3.0.0 — scout HP, retreat, and heal tuning.
 *
 * Scouts now take contact damage from combat enemies (routed through
 * damageScout in combat.ts). When hp drops below `retreatHpRatio` the scout
 * abandons its current target and moves toward its home pad; while within
 * `homeHealRadius` of home pad it heals `healRatePerTick` per tick until
 * `exitRetreatHpRatio` is reached. On hp ≤ 0 the scout is destroyed and
 * rebooted in `rebootDurationTicks`, respawning at home with full HP.
 */
export const SCOUT_HP = {
  hpBase: 45,
  hpPerScoutUpgrade: 5,
  hpPerArsenalUpgrade: 5,
  retreatHpRatio: 0.5,
  exitRetreatHpRatio: 0.9,
  homeHealRadius: 40,
  healRatePerTick: 0.25,
  rebootDurationTicks: 600,
  damageFlashTicks: 12,
  retreatSpeedScale: 1.3,
} as const;

export const SCOUT = {
  damageBase: 6,
  damagePerScout: 2.0,
  damagePerArsenal: 7,
  cooldownBase: 24,
  cooldownPerScout: 0.5,
  cooldownPerArsenal: 2,
  cooldownFloor: 8,
  preferredRangeBase: 56,
  preferredRangePerScout: 4,
  preferredRangePerArsenal: 8,
  speedPerScout: 0.05,
  speedPerArsenal: 0.1,
  cleanseRateBase: 0.1,
  cleanseRatePerArsenal: 0.08,
  avoidRadius: 90,
  capBase: 2,
  capBoostThreshold: 10,
  capBoostAmount: 1,
  cleanseSynergyPerExtra: 0.6,
} as const;

/**
 * Away progress: passive income credited for time the tab was hidden or closed.
 * Only the passive rates count (nobody mines or fights while away), so this is
 * always well under active play. Shorter than `minMs` credits nothing; longer
 * than `capMs` credits the cap.
 */
export const AWAY = {
  minMs: 60_000,
  capMs: 8 * 60 * 60_000,
} as const;

export const FLUX = {
  softCap: 200,
  overCapBuffer: 50,
  cleanseTickReward: 0.5,
  cleanseCompletionBonus: 3.0,
  corruptorKillReward: 1.0,
  blightKillReward: 2.5,
  arsenalTickBonus: 0.1,
  prestigeResetMultiplier: 0.25,
} as const;

/**
 * 3.0.0 — sentinel HP, retreat, and heal tuning.
 *
 * Sentinels are the heaviest mobile unit, so they tank longer than scouts
 * before retreating (threshold 35% instead of 50%), heal faster at home
 * (0.6/tick vs 0.25), and take a proportionally longer reboot. Mitigation
 * against generic contact damage is heavy — Step 4's target-class armor
 * constants apply the `sentinelArmor` multiplier on the stepCombat side.
 */
export const SENTINEL_HP = {
  hpBase: 220,
  hpPerSentinelUpgrade: 40,
  hpPerShieldUpgrade: 10,
  retreatHpRatio: 0.35,
  exitRetreatHpRatio: 0.9,
  homeHealRadius: 40,
  healRatePerTick: 0.6,
  rebootDurationTicks: 1200,
  damageFlashTicks: 12,
  retreatSpeedScale: 1.2,
} as const;

/**
 * 3.0.0 — city structural HP, regen, and energy modulation.
 *
 * The home district now takes damage when hostile units reach the central
 * blocks (wiring is Step 4). Reaching very low HP throttles energy output
 * down to `energyMinRatio` of normal; at full HP energy runs at 100%. Regen
 * gates on `regenIdleTicks` of no damage so ongoing sieges don't just
 * heal through themselves. The damage flash + bar overlay is cosmetic.
 */
export const CITY_HP = {
  hpBase: 1000,
  regenPerTick: 0.35,
  regenIdleTicks: 180,
  hostileRadius: 180,
  energyMinRatio: 0.25,
  damageFlashTicks: 30,
} as const;

export const SENTINEL = {
  damageBase: 22,
  damagePerSentinel: 5,
  cooldownBase: 28,
  cooldownFloor: 14,
  rangeBase: 140,
  speedBase: 0.7,
  projectileColor: "rgba(251, 191, 36, 0.9)",
  projectileWidth: 3.2,
  projectileLife: 9,
  capPerUpgrade: 1,
  patrolRadius: 120,
  patrolY: 350,
} as const;

export const CORRUPTION = {
  ratePerTick: 0.65,
  ratePerLevel: 0.01,
  purgeBase: 0.12,
  purgePerArsenal: 0.025,
  purgePerShield: 0.01,
  purgeThreshold: 3,
  nodeActiveThreshold: 3,
  yieldFloor: 0.45,
  yieldDivisor: 170,
  attachRadius: 10,
  corruptibleKindsBiasWeight: { ore: 0.18, gems: 0.22, energy: 0.2 } as Record<
    "ore" | "gems" | "energy",
    number
  >,
} as const;

/**
 * Warden enemy and worker-corruption tuning — 3.0.0 Step 7.
 *
 * Wardens are rare, tanky void infesters that sneak up to isolated workers and
 * attach for attachTicks, then the worker converts to a corrupted state and the
 * warden despawns (not killed — it depletes itself on attach). Corrupted workers
 * freeze pathfinding, drain nearby resource nodes, and can only be cleansed by
 * sentinels. Healthy workers (especially drones) within workerReportRadius spot
 * a corrupted worker and set spottedTicks, making the sentinel treat it as
 * visible across the map. Cleansing rewards flux + cores and puts the worker
 * slot into a long reboot.
 */
export const WARDEN = {
  // Attach mechanics
  attachRadius: 18,
  attachTicks: 210,

  // Node drain — corrupted worker bleeds nearby nodes over time
  drainRatePerTick: 0.08,
  drainRampDivisor: 1200,
  drainRadius: 80,

  // Cleanse rewards (given when sentinel kills a corrupted worker)
  cleanseFluxReward: 6,
  cleanseCoreReward: 2,

  // Post-cleanse reboot (longer than normal respawn to reflect lasting damage)
  corruptionRebootTicks: 1800,

  // Sentinel vision radius for corrupted workers; outside this = invisible
  corruptionVisionRadius: 140,

  // Worker reporting — any healthy worker within this radius spots a corrupted one
  workerReportRadius: 120,
  workerDroneReportMult: 1.4,
  workerReportDuration: 600,

  // Warden spawn gate — separate from the normal wave system
  wardenSpawnIntervalTicks: 3600,
  wardenSpawnTierThreshold: 4,

  // Corrupted worker toughness — corruption boosts maxHp to make cleansing harder
  corruptToughnessMult: 1.5,
  workerBaseHp: 100, // matches makeWorker default; used to restore maxHp on cleanse
} as const;

export const COMBAT = {
  detectionRadius: 32,
  minPerAttackerDamage: 0.6,
  surroundBonusPerAttacker: 0.32,
  mitigation: {
    baselineShield: 0.95,
    baselineTurret: 0.12,
    miteShield: 0.55,
    wispTurret: 0.45,
    wispShield: 0.15,
    raiderReactor: 0.55,
    raiderShield: 0.22,
  },
} as const;

// 3.0.0: passive gold income and XP accumulation are dramatically slowed so
// base progression keys off mining output rather than timer-style drip, and
// sector level takes hours to climb. (The per-node mining yields that were cut
// alongside are gone since 4.11: see HAULING.)
export const ECONOMY = {
  prestigeMultiplier: 0.12,
  threatPenaltyFloor: 0.6,
  /**
   * 4.11 — share of the gold/ore/gems/energy rates that still arrives on its own.
   * The rest has to be mined and hauled home (`HAULING.loadShare` sizes the packs to replace it).
   * Score, city growth and autobuy keep reading the full nominal rates.
   */
  passiveShare: 0.5,
  threatPenaltyPerEnemy: 0.025,
  threatPenaltyPerShield: 0.015,
  rates: {
    // 4.8.0: 0.18 → 0.45. A flat add, so it lifts the opening and fades as
    // miners and drills take over the gold curve (see balance-log.md).
    goldBase: 0.45,
    goldPerMiner: 0.16,
    goldPerDrill: 0.1,
    oreBase: 0.32,
    orePerMiner: 0.3,
    orePerDrill: 1.0,
    gemsBase: 0.02,
    gemsPerDrill: 0.08,
    gemsPerReactor: 0.02,
    // 4.4.0: 0.03 → 0.15. The operator-action energy economy makes manual
    // nudges/marks/send-homes cost energy; at the old 0.03/s (~1.8/min, and a
    // fresh colony started at 0 energy) even light manual play would starve.
    // Bumped so baseline passive income alone (~9/min, before reactors/kills)
    // comfortably covers a normal action cadence — GENEROUS by directive; only
    // spam-clicking outruns it. Energy has no upgrade/progression gate, so this
    // does not affect the deadlock fix or prestige pacing. See balance-log.md.
    energyBase: 0.15,
    energyPerReactor: 0.25,
    energyPerShield: 0.04,
  },
  xpRate: {
    base: 0.12,
    perReactor: 0.08,
    perPrestige: 0.05,
    perTurret: 0.015,
    perScout: 0.018,
    scale: 2.0,
  },
  levelComboBonus: 0.15,
  comboMax: 9.9,
} as const;

// Sector-level XP threshold curve. Single source of truth — both the
// economy step (which actually advances the level) and the HUD selector
// (which renders the progress bar) must call this so they cannot drift.
//
// 3.2.3 — re-shaped from the old `80 + L*25` linear curve. The linear
// coefficient was lowered (it dominated early thresholds and made the
// first few level-ups slow) and the exponent term picks up so late-game
// thresholds converge with the old curve around L=21. Result: levels
// 0–5 are ~40–60% cheaper, parity returns by slot-2 unlock.
export function xpForLevel(level: number): number {
  return Math.floor(30 + level * 15 + level ** 1.7 * 1.4);
}

export const REWARDS = {
  goldPerKillBase: 10,
  goldPerKillPerTurret: 2,
  goldPerPurgeBase: 8,
  goldPerPurgePerScout: 3,
  energyPerKillBase: 0.5,
  energyPerKillPerShield: 0.05,
  energyPerPurgeBase: 0.9,
  energyPerPurgePerArsenal: 0.08,
} as const;

export const MINING = {
  workerActiveHpThreshold: 30,
  damageBase: 1,
  damagePerMiner: 0.08,
  damagePerDrill: 0.04,
  corruptedDamagePenalty: 0.78,
  critChanceBase: 0.18,
  critChancePerBot: 0.01,
  contactRadiusMin: 24,
  contactRadiusRatio: 0.52,
} as const;

// 3.0.0: prestige gates raised ~6× so auto-prestige lands in the 6-10 hour
// range instead of the ~45 min current target.
export const PRESTIGE = {
  // 4.1: 60000 → 10000. The 60k gate predates the 4.0 income cuts and put
  // auto-prestige ~83 h out of reach for a healthy colony. gemsGate (380) is
  // fine — gems accrue fast, so gold stays the binding *resource* gate; left
  // unchanged.
  goldGate: 10000,
  gemsGate: 380,
  // 4.1: 3 → 12. Harness measurement over 8.3 h/seed showed goldGate alone did
  // NOT make prestige reachable: even with gold at 20k+ and gems at 60k+,
  // auto-prestige never fired, because at Tier 5 the field never falls below 4
  // enemies — so the "clear enough" lull (`enemies.length < maxEnemies`) was
  // unsatisfiable and maxEnemies=3, not goldGate, was the true blocker. The
  // Tier-5 enemyCap runs ~24; requiring the field to drop below 12 keeps
  // prestige a genuine dominance lull (colony has cleared the field to under
  // half cap) rather than a constant reset, while making it actually attainable
  // in a multi-hour run. Verified to fire in the harness after this change.
  maxEnemies: 12,
  resetMultipliers: { gold: 0.18, ore: 0.15, gems: 0.2, energy: 0.2, cores: 0, flux: 0 },
  comboBonus: 0.6,
} as const;

// 3.0.0: director score and spawn tuning both decouple from level-driven
// drift — tier now climbs via real colony weight (upgrades, prestige, income)
// over a much longer curve, and wave cadence stays calmer so the early
// colony can actually finish its first turrets before real pressure lands.
export const PROGRESSION = {
  scoreCoeffs: {
    level: 0.22,
    prestige: 8,
    totalUpgrades: 0.95,
    weightedUpgrade: 0.9,
    cityStage: 3.5,
    totalIncome: 0.035,
  },
  // 4.1: 60 → 28. At 60 a fresh colony's score topped out ~41 and NEVER
  // reached Tier 1, so corruptor/turret/scout gating (all minTier >= 1) never
  // opened — part of the deadlock. 28 lands Tier 1 at ~35-40 min on the
  // unblocked curve, opening corruptors (flux/cores drops) and the tier roster.
  // Harness note: a more aggressive 20 hit Tier 1 at ~23 min but escalated the
  // higher tiers fast enough that autobuy's defense lagged the wave curve and
  // one seed income-collapse-stalled late-game — 28 keeps progression flowing
  // for every seed measured, so the anti-stall value wins over the faster gate.
  tiersPerScore: 28,
  powerBalance: {
    threatWeight: 1.08,
    corruptionNodeWeight: 0.75,
    corruptorWeight: 0.4,
  },
  spawn: {
    baselineInterval: 280,
    intervalPerScore: 0.35,
    // 3.1.3: turret/scout interval drag eased so a healthy defense doesn't
    // crater spawn cadence. Field-fill feedback (intervalFillFactor) takes
    // over for "field is already full, ease off" pacing.
    intervalPerTurret: 1.5,
    intervalPerScout: 1.0,
    intervalPerPrestige: 4,
    // 3.1.3: when the field is fully occupied (live enemies / enemyCap = 1),
    // the spawn interval lengthens by up to this multiplier and decays smoothly
    // back as kills clear the field.
    intervalFillFactor: 0.85,
    intervalMin: 72,
    intervalMax: 260,
    recoveryPressureMultiplier: 5.5,
    recoveryColonyHealthRef: 74,
    recoveryColonyHealthMultiplier: 1.1,
    recoveryThreatSurplusMultiplier: 11,
    recoveryCorruptionSurplusMultiplier: 9,
    momentumDominanceBonus: 6,
    momentumHealthBonus: 0.65,
    momentumHealthRef: 88,
    recoveryThreshold: 16,
  },
  wave: {
    budgetBase: 1.15,
    budgetPerScore: 0.008,
    budgetPerTier: 0.09,
    budgetPerDominance: 0.11,
    budgetPerPressure: -0.07,
    budgetPerExtraDefender: 0.08,
    budgetMin: 1.1,
    budgetMax: 7.2,
    capBase: 6,
    capPerTier: 2.1,
    capPerLevel: 0.16,
    capMin: 6,
    capMax: 24,
  },
  wavePower: {
    perLevel: 1 / 3,
    perPrestige: 1.5,
    perTier: 0.65,
    perDominance: 0.18,
  },
  corruptor: {
    minTier: 1,
    capLowTier: 2,
    capHighTier: 3,
    highTierThreshold: 4,
    chanceBase: 0.05,
    chancePerTier: 0.07,
    chancePerActiveNode: 0.06,
    chancePerDominance: 0.02,
    chancePerPressure: -0.03,
    chanceMin: 0.04,
    chanceMax: 0.6,
  },
  combatWeights: {
    mite: { base: 2.2, tier: -0.26, pressure: 0.08, min: 0.45, max: 2.4 },
    wisp: { base: 0.6, tier: 0.32, dominance: 0.08, pressure: -0.02, min: 0.35, max: 3.2 },
    raider: { base: 0.28, tier: 0.36, dominance: 0.12, pressure: -0.1, min: 0.15, max: 2.8, minTier: 1 },
    // 3.1.3: minTier gates lowered so unlocked variety lines up with the
    // slowed-down score curve; mid-game players see the proper enemy roster
    // for their actual power instead of staying stuck on the early lineup.
    rusher: { base: 0, tier: 0.28, pressure: 0.12, min: 0.2, max: 2.6, minTier: 2 },
    brute: { base: 0, tier: 0.22, dominance: 0.15, pressure: -0.15, min: 0.1, max: 1.8, minTier: 3 },
    sapper: { base: 0, tier: 0.18, pressure: 0.08, min: 0.1, max: 1.6, minTier: 4 },
    leech: { base: 0, tier: 0.14, dominance: 0.1, min: 0.1, max: 1.4, minTier: 5 },
    phantom: { base: 0, tier: 0.12, min: 0.08, max: 1.2, minTier: 6 },
    zapper: { base: 0, tier: 0.1, min: 0.06, max: 1.0, minTier: 6 },
  },
} as const;

export const CITY = {
  growthStart: 8,
  growthSpan: 118,
  stageThresholds: [0.14, 0.32, 0.54, 0.78, 1],
  developmentWeights: {
    level: 1.05,
    totalUpgrades: 1.45,
    weightedUpgrade: 1.1,
    activeTurrets: 2.1,
    activeScouts: 1.3,
    prestige: 6.8,
    totalIncome: 0.16,
  },
} as const;

export const DEFENSE = {
  score: {
    turret: 1.4,
    shield: 1.9,
    scout: 1.6,
    arsenal: 1.2,
    sentinel: 2.1,
    // 3.1.3 audit follow-up: late-game turret/silo investments were invisible
    // to `defenseScore`. focusedBeam extends turret beam range; missileLauncher
    // adds standalone silos. Without these the defense/threat ratio HUD stalls
    // mid-game even as the player pours cores/flux into the late-game kit.
    focusedBeam: 1.3,
    missileLauncher: 2.2,
    // 4.12.0: worker self-defense counts for less than a gun.
    tar: 0.6,
    dodge: 0.6,
    packShield: 0.6,
    smoke: 0.6,
    shock: 0.6,
  },
  threat: {
    corruptorMultiplier: 1.3,
  },
  weightedUpgrade: {
    miner: 0.9,
    drill: 1.15,
    reactor: 1.3,
    bot: 0.7,
    turret: 1.8,
    shield: 1.25,
    scout: 1.35,
    arsenal: 1.45,
    foundry: 1.15,
    sentinel: 1.9,
    archive: 1.2,
    // 3.1.3 audit follow-up: keep `weightedUpgradeScore` in sync with the
    // defense-score additions above. Drives director pressure and city
    // build progression; omitting these understated player investment.
    focusedBeam: 1.35,
    missileLauncher: 2.0,
  },
  hostilePressureEnemyThreshold: 4,
  hostilePressureColonyHealth: 72,
} as const;

export const WORKER_SLOTS_BY_UPGRADE: Record<WorkerKind, number[]> = {
  miner: [1, 1, 1, 2, 2, 2, 3],
  runner: [1, 1, 1, 2, 2, 2, 3],
  drone: [1, 1, 1, 2, 2, 2, 3],
};

// 3.0.0: second worker slot now gates behind sector level 22 (was 12); third
// slot gates behind level 42 (was 24). These align with the stretched XP
// curve so multi-worker deployment lands on a multi-hour, multi-session
// cadence instead of an hour-long run.
// 4.1: 2nd crew slot 22 → 10, 3rd crew slot 42 → 22. The old L22/L42 gates
// (paired with the flux/cores upgrade freeze) meant mining stayed single-worker
// for hours even after the deadlock is unblocked. Pulling them in lets a second
// miner/runner/drone land in the first ~30-40 min and a third by the first
// prestige window. (Still AND-gated by WORKER_SLOTS_BY_UPGRADE: upgrade L3 / L6.)
// 4.21.0: 2nd crew slot 10 -> 6. Sector 10 lands near minute 60, not the 30-40
// promised above, while the upgrade is bought by minute 3-10. Sector 6 lands
// near minute 30. The 3rd slot stays at 22.
export const WORKER_SLOTS_BY_LEVEL = [
  1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3,
] as const;

// 4.1 economy-deadlock fix: the slot-unlock surcharge on the miner/drill/bot
// level-3 and level-6 purchases was denominated in flux + cores — resources
// that only drop from `minTier >= 1` enemies. Since a fresh colony is pinned at
// Tier 0 (score never reaches the old `tiersPerScore=60`), those enemies never
// spawn, flux/cores stay at 0 forever, and miner/drill freeze at L2 / bot at
// L0 — the self-reinforcing income starvation that defined the Tier-0 deadlock.
// Redenominated to gold + ore (ore was piling up unused, so this also gives it
// a real early sink). Still a deliberate, weighty spend at the two slot-unlock
// rungs — just one payable from the resources a Tier-0 colony actually earns.
export const WORKER_SLOT_UNLOCK_RESOURCE_COSTS: Partial<
  Record<number, Partial<Record<ResourceKey, number>>>
> = {
  // 4.8.0: gold 80 → 40 and 500 → 120. Gold was the early bottleneck while ore
  // sat unused, and the 564 G step parked autobuy at miner L5 for half an hour.
  3: { gold: 40, ore: 150 },
  6: { gold: 120, ore: 900 },
};

/**
 * Turret slot gate.
 *
 * 3.1.5 defense flip: the always-on first turret is gone — turrets are tier-3
 * gated and `selectors.ts` returns `activeTurrets = 0` until
 * `state.upgrades.turret >= 1`. This array still gates additional slots
 * beyond the first: index = sector level (clamped to last entry); values =
 * number of additional turret slots on top of slot 0. The 2nd turret unlocks
 * at sector level 2, the 3rd at level 8 — both still requiring the upgrade
 * level to match.
 */
export const TURRET_SLOTS_BY_LEVEL = [0, 0, 1, 1, 1, 1, 1, 1, 2] as const;

/**
 * AI — shared threat field. Per-kind weight is the pressure that kind exerts
 * on nearby space. Corruptors and blights deliberately carry zero weight
 * because they don't attack workers. Falloff is inverse-quadratic with a
 * distance floor so enemies close in don't produce infinities.
 */
export const AI_THREAT = {
  weight: {
    mite: 1,
    raider: 2.2,
    wisp: 1.2,
    rusher: 2,
    brute: 4,
    sapper: 2.5,
    leech: 0.4,
    phantom: 2,
    zapper: 3,
    corruptor: 0,
    blight: 0,
    warden: 3.5,
  } as Record<EnemyKind, number>,
  falloffFloor: 900, // px² — distance² is max()-clamped to this before division
  highThreat: 0.045, // above this threat sample, a point is considered "dangerous"
  cornerSampleDistance: 60, // px probed outward in each of 4 directions for the corner-check
  cornerWallBuffer: 60, // px from a world edge considered "near a wall"
  cornerLookaheadTicks: 14,
} as const;

/**
 * AI — enemy archetype and per-archetype behavior params.
 * tangentBlend: fraction of tangential component mixed into pursuit (flankers).
 * leadTicks: how far ahead to aim when predicting worker position.
 * squadBearingBuckets: how many bearing slices squadmates spread across.
 */
export const ENEMY_ARCHETYPE: Record<EnemyKind, EnemyArchetype> = {
  mite: "direct",
  rusher: "direct",
  brute: "direct",
  raider: "flanker",
  wisp: "flanker",
  sapper: "ambusher",
  phantom: "ghost",
  zapper: "skirmisher",
  leech: "driver",
  corruptor: "infester",
  blight: "infester",
  warden: "ghost",
};

export const ENEMY_AI = {
  flankerTangentBlend: 0.55,
  flankerLeadTicks: 18,
  ambusherApproachScale: 0.55,
  ambusherDashTrigger: 90, // px — enter burst dash once inside this range
  ambusherDashDuration: 18,
  ambusherDashSpeedScale: 1.8,
  ghostRepositionOffset: 120, // px behind worker's movement direction
  ghostRepositionLead: 24,
  squadBearingBuckets: 6,
  squadBucketTicks: 45, // spawn-tick / this = squadId bucket size
  tankTargetRefreshTicks: 36,
  isolatedRadius: 120, // "alone" means no other active worker within this radius
  woundedHpRatio: 0.6,
} as const;

/**
 * Preferred field regions for each worker kind. Workers score nodes inside
 * their region higher and drift back when hurt. These are soft attractors —
 * workers still leave their zone for a clearly better node, they just need
 * a good reason to do so.
 *
 * Field is 1000 × 620 (y starts at 50 below the header bar).
 * Miner  — left sector, deep field gold deposits.
 * Runner — mid-field corridor, traverses wide gaps.
 * Drone  — right sector, energy-gem clusters.
 */
export const WORKER_REGIONS: Record<WorkerKind, { cx: number; cy: number; radius: number }> = {
  miner: { cx: 200, cy: 250, radius: 280 },
  runner: { cx: 500, cy: 280, radius: 300 },
  drone: { cx: 780, cy: 240, radius: 260 },
} as const;

/**
 * Per-kind personality tuning.
 * pathFearScale   — multiplier on pathSafetyPenalty; <1 = braver, >1 = more cautious.
 * regionBias      — weight of region-distance penalty added to node score.
 * groupRepelRadius — sense same-kind peers within this distance.
 * groupRepelMinCount — minimum nearby same-kind peers before dispersal kicks in.
 * lowHpPull       — speed at which a hurt worker nudges toward their region center.
 */
export const WORKER_PERSONALITY: Record<
  WorkerKind,
  {
    pathFearScale: number;
    regionBias: number;
    groupRepelRadius: number;
    groupRepelMinCount: number;
    lowHpPull: number;
  }
> = {
  miner: {
    pathFearScale: 0.6,
    regionBias: 0.28,
    groupRepelRadius: 130,
    groupRepelMinCount: 2,
    lowHpPull: 0.55,
  },
  runner: {
    pathFearScale: 0.9,
    regionBias: 0.16,
    groupRepelRadius: 110,
    groupRepelMinCount: 2,
    lowHpPull: 0.4,
  },
  drone: {
    pathFearScale: 1.3,
    regionBias: 0.32,
    groupRepelRadius: 150,
    groupRepelMinCount: 2,
    lowHpPull: 0.6,
  },
} as const;

/**
 * AI — worker target scoring and evasion tuning.
 */
export const WORKER_AI = {
  // 3.2.1 — bumped from 34 → 48 so even non-spooked workers prefer safer
  // lanes; the spook window multiplies this further (see `spookedThreatMultiplier`).
  pathSafetyPenalty: 48, // score penalty per threat-sample unit along the path
  harvestingEvasionRadius: 42, // while at the node, only bolt when an enemy closes within this distance
  corruptionHardAvoidAbove: 20, // non-miners hard-penalize nodes beyond this
  corruptionSoftMultiplier: 1.9, // multiplier applied when hard-avoid triggers
  evadingContestedPenalty: 140, // extra score cost per evading worker currently targeting node
  progressFreshBonus: -12, // score bonus for freshly respawned nodes (small)
  progressActiveBonus: -34, // score bonus for nodes with recent worker contact (workTicks > threshold)
  currentTargetProgressBonus: -28, // extra stickiness for finishing the current partially-mined node
  progressActiveThreshold: 30,
  nodeThreatRadius: 82,
  // 3.2.1 — bumped from 44 → 60 (paired with pathSafetyPenalty bump above).
  nodeThreatCrowdPenalty: 60,
  // 3.2.1 — "spook" memory window: ticks of post-flee threat aversion.
  // When evadeTicks decays to 0, set spookedTicks = spookedDuration so the
  // worker treats the threat field as costlier (×spookedThreatMultiplier on
  // pathSafetyPenalty + nodeThreatCrowdPenalty) for ~4s after fleeing.
  spookedDuration: 240,
  spookedThreatMultiplier: 2.5,
  harvestingStubbornEnemyLimit: 2,
  fleeTargetLookahead: 290, // max forward distance considered while persistent evasion is coasting
  fleeTargetMinForward: 48,
  fleeTargetLateralLimit: 125,
  fleeTargetMaxPathThreat: 0.038,
  fleeTargetScanTicks: 12,
  // 4.0 — soft player suggestion (suggestWorkerToNode). A stamped suggestion is
  // honored only while the path to it stays at/under this threat ceiling (reuses
  // the same threatAlongPath scale as flee retargeting, a touch more permissive
  // since the player asked for it). Cleared on arrival (within
  // `suggestionArrivalRadius`), when the node is gone, or on time-expiry.
  suggestionMaxPathThreat: 0.05,
  // 4.1.0 Fix 1(b): bumped 120 → 600. The old ~4s expiry lapsed BEFORE a worker's
  // slow ~330–690t retarget window came around, so the nudge felt dead. With the
  // immediate-retarget trigger (movement.ts Fix 1(a)) the worker consults it at
  // once; this longer ceiling lets a nudge survive a brief unsafe-path patch and
  // keep retrying until the worker actually arrives, instead of silently expiring.
  suggestionExpiryTicks: 600,
  suggestionArrivalRadius: 26,
  regroupPanicThreshold: 70,
  regroupWeight: 0.05,
  stickyThreshold: 0.64, // only switch target if candidate score is < this * current — lower = stickier
  // 4.11 — how hard node choice leans toward the resource hauling is behind on (0 = off).
  haulNeedWeight: 0.45,
  // 4.15 - fleeing workers are pushed off the field edges: strength, and how far in (px) it reaches.
  // Sim grid in docs/agent/balance-log.md "4.15.0: Edge push".
  edgePush: 2.5,
  edgeBuffer: 140,
  // 4.28 - a worker boxed in on most sides stops weaving: it picks the widest gap between the
  // threats (field edges count as threats) and commits to it for `breakoutTicks`, taking hits
  // on the way out instead of circling. Surrounded = at least `breakoutMinThreats` threats and
  // no gap wider than `breakoutMaxGap` radians.
  breakoutMinThreats: 3,
  breakoutMaxGap: (Math.PI * 8) / 9,
  breakoutTicks: 36,
  breakoutEdgeReach: 60,
  threatMemoryDecay: 0.92,
  threatMemoryGain: 0.18,
  cornerRotationCandidates: [
    Math.PI / 4,
    -Math.PI / 4,
    Math.PI / 2,
    -Math.PI / 2,
    Math.PI * 0.75,
    -Math.PI * 0.75,
  ],
} as const;

/**
 * 4.0 — player "mark priority" defense nudge (suggestDefensePriority).
 * `expiryTicks` ≈ 5 s at the sim's ~30 ticks/s. `turretScoreBonus` is a flat
 * score REDUCTION applied in `getTurretTargetScore` (lower score = higher
 * priority) — strong enough to reorder targeting but only among enemies that
 * already passed the cloak/range/role eligibility filter, so it can never make
 * a cloaked enemy targetable. See §Enemy Target Eligibility.
 */
export const PRIORITY_MARK = {
  expiryTicks: 150,
  turretScoreBonus: 90,
  // 4.x — the mark now also biases missile silos and sentinels (previously
  // turret-only). Same additive-bias pattern: it never bypasses cloak / range /
  // role eligibility, it only reorders the already-eligible candidate set.
  // siloTierBonus is added to a marked enemy's threat TIER; the max unmarked
  // tier is 2 (brute), so any value > 2 makes a marked enemy outrank every
  // unmarked one while wounded-first ordering still breaks ties within the mark.
  siloTierBonus: 5,
  // sentinelScoreBonus is SUBTRACTED from a marked enemy's sentinel score (lower
  // = higher priority); it exceeds the largest kind PRIORITY_BONUS (leech 240)
  // so a marked enemy outranks even a leech.
  sentinelScoreBonus: 260,
} as const;

/**
 * 4.3.0 — press-and-hold "lead your workers" tuning.
 *
 * Movement side: while `state.leadPoint` is set (only ever by the UI pointer
 * handlers), each eligible non-fleeing worker steps toward the held point at
 * `pullSpeedScale × agent.speed`, scaled by a distance falloff so nearer crews
 * respond harder. `falloff = falloffRadius / (dist + falloffRadius)` → 1 at the
 * point, 0.5 at one `falloffRadius` out, tapering (never quite 0) beyond. The
 * step is clamped so it never overshoots the point (settle, don't jitter). This
 * is a movement STEER layered AFTER the flee/evade branch, so a worker fleeing a
 * real threat ignores the pull — survival always wins.
 */
export const WORKER_LEAD = {
  falloffRadius: 260,
  pullSpeedScale: 1.5,
} as const;

/**
 * 4.4.0 — gem sinks on a few high-value mid/late upgrades. Gems previously
 * piled up unused (income outruns their only sink, prestige's gemsGate=380), so
 * these base gem amounts are added to each upgrade's cost in `data.ts` and scale
 * by that upgrade's existing growth factor like any other cost key. Modest by
 * design: a healthy colony's gem bank (hundreds→thousands) easily covers them,
 * so gems become a meaningful recurring SPEND without re-gating progression.
 */
/**
 * 4.8.0: ore share of an upgrade's base cost, scaled by that upgrade's growth
 * like GEM_UPGRADE_COST below. Moves part of the Deep Drill price off gold (the
 * early bottleneck) onto ore, which piled up unused through the first hour.
 */
export const ORE_UPGRADE_COST = {
  drill: 120,
} as const;

/**
 * 4.12.0: energy share of an upgrade's base cost, scaled by growth like the two
 * blocks around it. Energy had nothing to spend it on; worker gear runs on it.
 */
export const ENERGY_UPGRADE_COST = {
  tar: 60,
  trade: 120,
} as const;

export const GEM_UPGRADE_COST = {
  reactor: 15,
  arsenal: 12,
  missileLauncher: 18,
  // 4.13.0
  dodge: 40,
} as const;

/**
 * 4.14.0: flux share of an upgrade's base cost, scaled by growth like the
 * others. Flux sits at its soft cap (`FLUX.softCap`) from the first tier on,
 * so the Pack Shield is paid mostly in it.
 */
export const FLUX_UPGRADE_COST = {
  packShield: 40,
  nexusPulse: 30,
} as const;

/**
 * 4.3.0 — tap-vs-hold disambiguation for the lead gesture (screen-space). A
 * pointer press promotes to a lead DRAG once it is held `holdMs` OR the pointer
 * has moved `moveThresholdPx` from where it went down. Below both thresholds the
 * press stays a plain TAP and routes to the existing node-suggest / inspect
 * click handlers unchanged. See `shouldEnterLeadMode` in `lib/leadGesture.ts`.
 */
export const LEAD_GESTURE = {
  // 4.5.0 — de-twitch. The 4.3.0 values (150ms / 8px) promoted ordinary taps —
  // especially on touch, where a fingerpress jitters several px and lingers past
  // 150ms — into lead-drags, swallowing the intended node-order / worker-inspect
  // tap and lurching every worker to the finger. Raised so a deliberate hold or a
  // real drag is required to enter lead mode; a normal tap stays a tap.
  holdMs: 350,
  moveThresholdPx: 14,
} as const;

/**
 * 4.0 — tunables for the operator-model achievements (see
 * §Achievement System Invariants). `autobuyOffMilestoneTicks` is the number of
 * CONTINUOUS ticks the player must run with master autobuy off to earn
 * `autobuy_off_milestone` — ~5 min at the sim's ~30 ticks/s. The counter
 * (`stats.autobuyOffTicks`) resets the moment autobuy is re-enabled, so this is
 * a sustained-manual-play milestone, not a lifetime accumulator.
 */
export const ACHIEVEMENTS = {
  autobuyOffMilestoneTicks: 9000,
} as const;

/**
 * AI — sentinel intercept bodyguard tuning.
 */
export const SENTINEL_AI = {
  interceptLerp: 0.55, // 0 = move to enemy, 1 = move to defended worker; mid intercepts between them
  interceptLeadTicks: 12, // predict worker forward by this many ticks when placing intercept point
  threatWorkerRadiusBias: 280, // closer-to-worker bonus scale
  workerCentroidPatrolWeight: 0.7, // blend between fixed patrolY and active-worker centroid Y
} as const;

/**
 * AI — scout coordinated decorruption tuning.
 */
export const SCOUT_AI = {
  rateScoreWeight: 260, // weight for corruption-dealing rate of a corruptor
  distanceScoreWeight: 1, // distance cost
  finishNodeBias: 18, // score bonus for nodes within X% of cleanse threshold
  finishNodeThreshold: 18, // corruption% at which we call a node "near cleanse"
  stopBleedBias: 14, // bonus for nodes actively being corrupted (corruptedBy != null)
  pairUpScoutCount: 2, // minimum active scouts needed before pair-up activates (lowered 3→2 in 3.0.0)
  pairUpCorruptionThreshold: 70, // node corruption% required before a second scout stacks
  cornerWallBuffer: 60,
} as const;

/**
 * 4.11 — hauling. Mining no longer pays the bank: what is mined rides on the worker
 * until it walks it to its home pad. `capacity` is in mining ticks (21 sim ticks, about
 * 0.7 s each), so a pack takes the same time to fill at any upgrade level.
 * A worker heads home once `cargoLoad >= capacity`; a worker that goes down loses its cargo.
 * `loadShare` is the share of all crew time that goes into loading each resource, losses
 * included (measured, see balance-log.md). It sizes a mining tick's load so that a crew
 * keeping that pace hauls the non-passive half of the income rate. Raise a value to make
 * that resource's packs smaller. There is no per-node yield any more.
 * `critBonusTicks`: a critical haul adds this many mining ticks of load, times the combo.
 * `rateWindowSeconds` is the averaging window of the hauled-income readout (`state.haulRate`).
 */
export const HAULING = {
  rateWindowSeconds: 60,
  capacity: { miner: 24, runner: 32, drone: 24 } as Record<WorkerKind, number>,
  loadShare: { gold: 0.026, ore: 0.078, gems: 0.026, energy: 0.03 } as Record<VisibleResourceKey, number>,
  critBonusTicks: 2,
  /** How close to the home pad counts as delivered. */
  depositRadius: 22,
  /** A fleeing worker with at least this much of its pack filled bends its escape toward home. */
  fleeHomeFill: 0.5,
  /** Pull of that bend, on the scale of `WORKER_AI.regroupWeight`. */
  fleeHomeWeight: 0.02,
} as const;

export const WORKERS_AT_HOME: Record<WorkerKind, { x: number; y: number; speed: number; task: TaskState }> = {
  miner: { x: 160, y: 440, speed: 1.1, task: "Surveying" },
  runner: { x: 320, y: 440, speed: 1.28, task: "Hauling" },
  drone: { x: 700, y: 440, speed: 1.02, task: "Optimizing" },
};

/**
 * 4.12.0 - worker defense upgrades. Things workers do to get away from what is
 * chasing them. Every active ability here must also work with nobody at the
 * controls (the headless sim and idle players), so each one is either passive
 * or carries an auto mode.
 */
export const WORKER_DEFENSE = {
  /**
   * Tar Sprayer (`tar` upgrade). A worker that is running from an enemy drops a
   * patch of tar where it stands; enemies inside the patch move at `slow` speed.
   * Passive: no button. Each worker has its own cooldown.
   */
  tar: {
    maxLevel: 8,
    /** Patch radius in world px. */
    radius: 46,
    /** How long a patch lasts (about 5 s at 1x). */
    durationTicks: 150,
    /** Enemy speed multiplier inside a patch at level 1, better by `slowPerLevel` each level. */
    slowBase: 0.62,
    slowPerLevel: 0.04,
    /** Per-worker ticks between drops at level 1 (about 14 s), shorter by `cooldownPerLevel` each level. */
    cooldownBase: 420,
    cooldownPerLevel: 24,
  },
  /**
   * Dodge Jets (`dodge` upgrade). When a worker is about to take a hit and its
   * dodge is ready, it slips the hit and every other one for a short window,
   * with a small speed burst to open a gap. Passive, per-worker cooldown, no
   * dice: the same chase always plays out the same way.
   */
  dodge: {
    maxLevel: 8,
    /** Ticks of no damage at level 1 (combat lands every 12 ticks, so 3 hits), longer by `windowPerLevel`. */
    windowBase: 30,
    windowPerLevel: 6,
    /** Ticks between dodges at level 1 (about 12 s), shorter by `cooldownPerLevel` each level. */
    cooldownBase: 360,
    cooldownPerLevel: 20,
    /** A worker with a well-filled pack (`HAULING.fleeHomeFill`) is ready again this much sooner. */
    loadedCooldownScale: 0.75,
    /** Flee speed multiplier while the window is open. */
    speedMult: 1.25,
  },
  /**
   * Pack Shield (`packShield` upgrade). A bubble that soaks whole hits, one
   * charge per hit and one charge per level. It refills only when the worker
   * unloads at its pad (or redeploys after a reboot), so a worker out on a
   * long trip has to make its charges last. Passive.
   */
  packShield: {
    maxLevel: 6,
    chargesPerLevel: 1,
    /** Ticks the pop flash shows after a soaked hit; the worker bolts for as long. */
    hitTicks: 24,
    /** A pop shoves every enemy in contact out to this distance from the worker (contact damage reaches 32). */
    knockback: 64,
  },
  /**
   * Smoke Bomb (`smoke` upgrade). The one worker-defense ability with a button:
   * a cloud dropped on a worker in trouble. Enemies standing in the cloud
   * cannot see workers, so they stop chasing and their hits do not land.
   * One cooldown for the whole colony, shared by the button and Auto.
   */
  smoke: {
    maxLevel: 5,
    /** Cloud radius in world px (contact damage reaches 32, so everything on the worker is inside). */
    radius: 64,
    /** How long a cloud lasts at level 1 (5 s at 1x), longer by `durationPerLevel` each level. */
    durationBase: 150,
    durationPerLevel: 15,
    /** Ticks between bombs at level 1 (45 s), shorter by `cooldownPerLevel` each level. */
    cooldownBase: 1350,
    cooldownPerLevel: 150,
    /** The button looks for the worker with the most enemies within this distance. */
    dangerRadius: 104,
  },
  /**
   * Shock Prod (`shock` upgrade). Every enemy touching a worker takes a jolt
   * each combat tick, whether or not its own hit landed, and is called out to
   * the turrets for a moment. Passive: nothing to press, so no auto mode.
   */
  shock: {
    maxLevel: 8,
    /** Damage per touching enemy per combat tick at level 1, more by `damagePerLevel` each level. */
    damageBase: 3,
    damagePerLevel: 1.5,
    /** Ticks a jolted enemy stays called out (5 s at 1x). */
    callOutTicks: 150,
    /** Turret target score cut for a called-out enemy (lower score = shot first). */
    turretScoreBonus: 60,
    /** Ticks the sparks on a jolted enemy show (a jolt lands every 12 ticks). */
    sparkTicks: 9,
  },
} as const;

/**
 * Worker-defense upgrade keys. They are left out of `totalUpgrades` and
 * `weightedUpgradeScore`, so buying worker gear does not raise the director
 * score: the tier curve stays where the core upgrades put it.
 */
export const WORKER_DEFENSE_KEYS: readonly UpgradeKey[] = [
  "tar",
  "dodge",
  "packShield",
  "smoke",
  "shock",
  "nexusPulse",
];

/**
 * 4.19.0: the Trade Post (`trade` upgrade). From the third hour on, ore, gems
 * and energy pile up while every upgrade waits on gold. A shipment sells a
 * share of the surplus for gold.
 *
 * Surplus is what sits in the bank above the reserve: the next level of every
 * open upgrade that costs that resource, plus the prestige gem gate. Selling
 * only the surplus means a shipment never delays an upgrade or a prestige.
 *
 * One cooldown serves the button and Auto, like the Smoke Bomb. Each level
 * raises the price. Numbers and the sim runs behind them: balance-log.md
 * "4.19.0: Trade Post".
 */
export const TRADE = {
  minTier: 2,
  maxLevel: 8,
  /** Ticks between shipments (about 20 s at 1x). */
  cooldownTicks: 600,
  /** Share of each resource's surplus one shipment carries. */
  share: 0.25,
  /** Gold per unit sold at level 1. */
  prices: { ore: 0.08, gems: 0.4, energy: 0.2 },
  /** Extra price per level above the first. */
  priceBonusPerLevel: 0.08,
  /** A shipment worth less gold than this stays home and the cooldown does not start. */
  minGold: 5,
} as const;

/**
 * 4.25.0: the Nexus Pulse (`nexusPulse` upgrade). Cores and flux piled up
 * unused: cores until the first prestige wipes them, flux at its soft cap from
 * the first hour. The pulse is paid only in those two, never gold: a shockwave
 * from the city that hurts every combat enemy on the field and knocks
 * corruption back on every node.
 *
 * One cooldown serves the button and Auto, like the Smoke Bomb. Auto fires
 * when enough enemies are on the field and the bank stays above the reserve
 * (the next cores and flux cost of every open upgrade) after paying. Numbers
 * and the sim runs behind them: balance-log.md "4.25.0: Nexus Pulse".
 */
export const NEXUS_PULSE = {
  minTier: 4,
  maxLevel: 5,
  /** Ticks between pulses (30 s at 1x). */
  cooldownTicks: 900,
  /** Paid on every use, whatever the level. */
  useCost: { cores: 15, flux: 30 },
  /**
   * Share of its full health every combat enemy loses at level 1, more by
   * `damageSharePerLevel` each level. A share, not a number: enemy health grows
   * about tenfold between the unlock and hour 8, and a flat hit stops mattering.
   */
  damageShare: 0.12,
  damageSharePerLevel: 0.04,
  /** Corruption (of 100) knocked off every node at level 1, more by `corruptionPerLevel` each level. */
  corruptionBase: 20,
  corruptionPerLevel: 10,
  /** Auto waits for at least this many combat enemies on the field. */
  autoMinEnemies: 8,
  /** Ticks the ring on the field takes to expand and fade (1 s at 1x). */
  ringTicks: 30,
} as const;
