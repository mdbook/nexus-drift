# Features

What the game does, grouped by area. For how to play, see the [Player Guide](../PLAYER-GUIDE.md).

## Operator Model (4.0)

- **You run the colony.** Upgrade tiles are click-to-buy when affordable, with a tone-coded tooltip explaining any gate or shortfall; autobuy stays as an opt-in fallback with a per-tile Auto chip and a master **All / None / Custom** switch. Fresh 4.0 runs start in manual mode; loaded 3.x saves come up on autobuy-everything, unchanged.
- **Soft field guidance.** Click a resource node to nudge the nearest idle worker toward it; click an enemy to inspect it and mark it a defense priority. Both are soft - the AI stays authoritative under threat and every safety/flee rule still wins.
- **Inspect popovers.** Click a worker, enemy, or the city core for a fixed-position popover (task / HP / modifiers, or hp / regen / energy factor); the worker popover can Send-to-a-node (pick the worker, then click the node) or Send-home, and the enemy popover can Mark-priority.
- **One-tap Idle Mode** returns the classic hands-off sim, and a first-run overlay explains the model once (skipped for returning saves).
- **Operator actions are free (4.5.1).** Node nudges, threat marks, send-home and the held drag-to-lead cost nothing. Energy is still a mined resource.

## Simulation & Economy

- Fully browser-run simulation with no network gameplay dependency
- Deterministic seeded RNG in the simulation layer for reproducible runs
- **3.0.0**: Economy stretched 5–8× for multi-session play - the second turret is a 25-35 min milestone, the third worker of any kind takes hours, and overnight runs are now first-class
- Each worker kind (miner / runner / drone) supports up to 3 simultaneous units, dual-gated by upgrade level and sector level (level 6 / 22), with Gold+Ore slot-unlock surcharges
- **3.0.0**: Workers now have per-individual variance (speed ±12%, fear ±20%, harvest bias ±15%) plus class abilities: miner overclock, runner sprint burst, drone corruption scan
- Workers commit hard to partially mined resources; one or two nearby enemies no longer dislodge an undamaged harvesting worker; live enemy bodies slow movement; fleeing workers can retarget ahead
- Flux and Cores feed multi-resource upgrades (Foundry, Data Archive, Sentinel Mechs)
- **Tar Sprayer (4.12.0)**: fleeing workers drop tar patches that slow whatever is chasing them. Passive, 8 levels, paid in ore and energy
- **Dodge Jets (4.13.0)**: a worker slips the first hits of an attack and bolts, then the jets recharge. Passive, 8 levels, paid in ore and gems
- **Pack Shield (4.14.0)**: a bubble on each worker soaks one hit per level, shoves the attackers back when it pops, and refills when the worker unloads at its pad. Passive, 6 levels, paid in ore and flux
- **Smoke Bomb (4.16.0)**: a button on the field drops a smoke cloud on the worker in the most trouble; enemies inside lose sight of workers. One shared cooldown with a countdown, and an Auto switch that throws it for you. Open from the start, 5 levels, paid in energy
- **Shock Prod (4.17.0)**: workers jolt every enemy that touches them, and turrets shoot those enemies first. Passive, opens at Tier 1, 8 levels, paid in gems
- **Sound (4.20.0)**: nine short, quiet cues (buy, sell, smoke, Nexus Pulse, achievement, new enemy, new tier, prestige, worker lost), synthesized in the browser. Off by default, switched on from the header, remembered across visits
- **Haptics**: tiny vibrations on taps, on touch screens whose browser can vibrate (iPhone Safari can't). On by default, switched off from the header, remembered across visits
- **Trade Post (4.19.0)**: sells spare ore, gems and energy for gold, one shipment about every 20 seconds, from a Sell button in the economy card or on Auto. It keeps back what the next upgrades and a prestige need. Opens at Tier 2, 8 levels, paid in ore and energy
- **Nexus Pulse (4.25.0)**: a shockwave from the city that hurts every enemy on the field and pushes corruption back, from a Pulse button on the field or on Auto. Each pulse takes a share of every combat enemy's full health (12% at level 1, 28% at level 5). Opens at Tier 4, 5 levels, paid in cores and flux, and every use costs a little of both too. Auto saves for the next level first. It exists to spend the cores and flux that pile up
- **Next goal (4.18.0)**: one line above the upgrades names the next threat tier, what it unlocks and how far off it is. Once every tier is open it tracks prestige and says what is still in the way. A worker that is paid for but waiting on the sector level takes the line when it is the closer goal (4.20.2)
- **Room to run (4.15.0)**: a chased worker near the edge of the field turns and runs along it instead of pinning itself against it
- Seeded random events (12 event types) temporarily bend yields, speed, corruption pressure, and surprise spawns

## Combat & Enemies

- Mid-game enemy roster: rushers, brutes, sappers, blights, leeches, phantoms, zappers - each kind maps to an AI archetype (direct line, flanker, ambusher, ghost, skirmisher) with emergent squad-level flanking
- **3.0.0**: Enemies now target deployed turrets, scouts, sentinels, and the city - brutes siege structures, sappers aim for turrets, phantoms assassinate sentinels. Per-class armor values tune contact damage separately from enemy stats
- **3.0.1**: Enemy target selection now excludes undeployed slots, corrupted/rebooting workers, and stale rebooted structure targets; void warden cooldown and kill-credit blockers are fixed
- Zappers hold at firing distance and fire bolts that disable workers, turrets, scouts, or sentinels for ~7 seconds; late-game Void Wardens stalk isolated workers and, once within range, latch on as parasites - pinning to the host, uncloaking for the roughly 7-second corruption window, and giving defenses a real shot to burn them off before the worker converts
- **3.0.0**: Turrets, scouts, sentinels, and the home district all have structural HP and can be broken, retreated, or destroyed. Turrets break for ~80 s; scouts reboot for ~20 s; sentinels reboot for ~40 s
- **3.1.5 defense flip**: Missile Silos are now the colony's first defense - one silo is armed from the very start, available on the `missileLauncher` track (gold and gems) from Tier 0. Defense Turrets gate to Tier 3 "Raid" so the close-range perimeter line shows up alongside the brute (the first enemy that targets turrets) and the sapper. (4.1 moved the turret gate down to Tier 2 "Skirmish".) Long-range silo + short-range turret remain a deliberate split: turret range is hard-clamped to 270 px and silo range scales with the upgrade (400 px + 6 px per level), so silos always out-reach turrets
- **4.24.0 new guard**: turrets, missile silos, missiles, scouts and sentinels are sprites too. The turret is a twin gun with recoil, the silo a hatch that opens on the next missile, the missile a small white rocket, the scout a lantern with a search cone and sonar pings, the sentinel a cut amber gem that slams into its target; each eases round to face its target. The discs behind turrets and scouts are gone and a hit is a thin red ring
- **4.30.0 flying runner**: the runner is a flying quad (a cargo chassis on four thruster pods) instead of the walking machine. It rolls into turns, the pods on the outside burn harder, and it hovers at a node while the clamp arm grabs
- **4.23.0 new crew**: the three workers are sprites too. The miner is a drill rig, the runner a four-legged walking machine, the drone a saucer; each turns to face where it is going, faces its node while it works, shows how full it is, and has its own working and sprinting animation. The blue disc behind each worker is gone and panic is a thin red ring
- **4.22.0 new looks**: every enemy kind has its own shape and animations for moving, attacking, its special move, getting hit and dying, and turns to face where it is going. The red disc and glow around each enemy are gone
- **4.26.0 new ground**: resource nodes are outcrops of the resource itself (`NodeSprite.tsx`: ore boulders, gold nuggets in rock, a gem crystal cluster, an energy shell with a pulsing core and charge running down its cracks) that lose pieces as they are mined; the city is solid lit buildings; turret shots, zapper bolts, the tourist drone, the lost drone and tar patches have their own drawings (`FieldEffects.tsx`). No glow discs or word labels on nodes, no panic ring on workers
- Shielded enemies show a cyan shield layer; shield damage is consumed before HP without overflow in the same hit
- 74 achievements across 4 rarity tiers (common / uncommon / rare / legendary) and 6 categories, including the 4.0 operator-model set (first manual purchase, autobuy-off milestone, full manual run)

## HUD & UI

- Glanceable upgrade rail and field stats strip - on mobile the rail stays in the field footer; on desktop it floats in the top-right chrome band so the footer can prioritize events and live field stats without shrinking the field
- The desktop top-right upgrade rail now sits a touch closer to the sector card and uses a thinner horizontal scrollbar so it doesn't crowd the resource pills beneath it
- Active events live in a persistent footer strip that's always visible - timed events render as inspectable pills with countdowns, one-shot events now use the same compact chip size but fade away without counters, crowded rows stay a single horizontal scroller instead of wrapping labels into stacked chips, inspected cards dim their existing marker dot, and the canvas size never jumps as events come and go
- Each active event drives a distinct ambient backdrop effect (meteor streaks, xeno spore fog, dust storm haze, solar flare pulses, and more) plus a tone-coded HUD chip; coarse-pointer desktop layouts such as iPadOS landscape fall back to a cheaper static variant so the visual identity stays intact without the Safari lag hit
- Activity log: up to 20 structured entries with per-category icons, relative-age timestamps, and a filter tab bar
- Entities fade in and out instead of popping: nodes, enemies, and agents all animate on spawn and death
- Mature colonies can attract a tiny tourist drone; repeated clicks now just squish it, count per pass, and feed multiple hidden achievements without flashing an oversized white click outline
- Late-game interaction props live directly in the field: a broken recoverable lost drone, a 3-event anomaly artifact, clickable zapper bolts, in-flight missiles, and corpse clicks during enemy death-fade windows
- The in-field achievement ribbon now shows newly unlocked badges first on the left, pushing older ones rightward so fresh unlocks are immediately visible, and clicking a badge jumps the archive modal straight to that achievement with a scroll/focus pulse that fades out cleanly

## Controls & Persistence

- The field redraws every display frame with unit positions smoothed between sim ticks, so motion follows the screen's refresh rate (60, 120 or higher) instead of stepping 30 times a second. Admin mode shows a live FPS and frame-time readout in the top-left corner
- Away progress: time with the tab hidden or closed pays out passive income when you come back (1 minute minimum, 8 hours maximum), with a short "while you were away" summary. Nothing can attack the colony while you are gone
- Speed presets: `1x`, `2x`, `4x` stay in the top chrome on every breakpoint; hidden admin mode behind `Space` × 5 extends that same selector with `10x`, `20x`, and `100x`
- The hidden admin console now includes live diagnostics, scenario/preset buttons, shell toggles, a dedicated event-trigger section, and a command terminal (`status`, `grant`, `upgrade`, `spawn`, `event`, `heal`, `clear`, `preset`, and more) for QA and balance setup; it can collapse into a tiny quick-send command panel when you need the field visible
- The shell now polls `/version` roughly every 5 minutes (and when the tab regains focus), extracts a flat semver from the response, and shows a live-update banner with `Refresh`, `Close`, and session-only `Don't Show Again` actions when a newer build is live; the admin console can also force that banner open for testing
- Long runs autosave every 30 seconds and whenever the tab is hidden or closed, restore on reload, and pause cleanly while the tab is hidden
- With the game open in two tabs, a tab stops saving and says so once another tab has changed the save or started a new game
- Save files carry a schema version for explicit forward-compatible migration. A save from a newer version is never overwritten, and a save that cannot be loaded is copied to a backup key before a new game starts
- In-game release history: click the version badge next to `Autonomous Colony Sim`; the version badge itself now also participates in a hidden secret achievement
- A source link sits in the top project chrome beside the version badge
- Favicon stack now includes SVG, PNG, ICO, Apple touch icon, and web manifest fallbacks for broader browser coverage

## Layout

- Responsive: two-column desktop layout activates at 1024px (`lg`), so 11-inch iPads in landscape get the full side-by-side view
- Desktop iPad layouts use dynamic viewport sizing (`100dvh`) plus safe-area bottom padding so the field card and its overlay footer stay inside the visible viewport when Safari's URL bar is present, and the field reserves an inset above the overlay footer on every breakpoint so the bottom HUD stays readable without covering the home district
- On coarse-pointer `lg` desktops, the heaviest ambient background / event animation paths and SVG text blur are intentionally reduced so scrolling stays smooth on iPadOS Safari without flattening the overall look
- On `lg` two-column screens, the upgrade rail is absolutely overlaid in the top-right chrome band above the resource bar instead of taking up vertical layout space
