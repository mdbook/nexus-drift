# Enemies

**Source files:** `src/game/subsystems/spawns.ts`, `src/game/subsystems/movement.ts`, `src/game/subsystems/combat.ts`, `src/game/targeting.ts`, `src/game/enemyUtils.ts`, `src/game/balance.ts` (`ENEMY_*`, `PROGRESSION`, `WARDEN`)
**Tests:** `src/game/__tests__/aiBehavior.test.ts`, `src/game/__tests__/advanceGame.test.ts`
**Key invariants:** corruptors never attack workers and never target gold; turrets never target corruptors and ignore cloaked phantoms; all damage routes through `damageEnemy`; cloak checks via `isCloaked(enemy)`.

## Combat Kinds

`mite`, `raider`, `wisp`, `rusher`, `brute`, `sapper`, `leech`, `phantom`, `zapper`, `warden`.

- **Workers / structures**: combat enemies pursue workers, apply pressure, get targeted by turrets.
- **Phantoms** choose when to cloak and disappear from turret targeting while hidden (see the ghost archetype below).
- **Sappers** detonate near workers.
- **Brutes and phantoms** yield Core fragments on death.
- **Zappers** (tier 6+) hold at firing range and fire energy bolts (`tag: "zapper-bolt"`) that disable the struck target for `ZAPPER.disableDurationTicks` (210, ≈7 s). See [defenses.md](defenses.md) for the disable system.
- **Leeches** (tier 5+) bypass worker targeting entirely and drive directly for the home district. Their movement goal is a hardcoded home anchor (`HOME_DISTRICT_X = 500`, `HOME_DISTRICT_Y = 490`) in `movement.ts`.

Enemy variety by tier (from `PROGRESSION.combatWeights` in `balance.ts`):

- wisps from tier 0 (no `minTier` gate)
- raiders from tier 1
- rushers from tier 2
- brutes from tier 3
- sappers from tier 4
- leech from tier 5
- phantom / zapper from tier 6
- corruptors gate at tier 1; blights are a corruptor variant that replaces the corruptor slot 35% of the time at tier 5+

Note that `derived.progression.tier` is a capped display tier (max 5). Any late-game gate that talks about tier 8/9/10 must use `derived.progression.score / PROGRESSION.tiersPerScore` instead of the capped tier field — for example, the threat-rank achievements and the lost-drone event roll.

## Spawn Director

`computeProgressionDirector` in `progression.ts`:

- `intervalPerTurret` 1.5 and `intervalPerScout` 1.0 — a healthy turret/scout line eases spawn interval without starving the field.
- `fillRatio = liveEnemyCount / enemyCap` drives a 1×–1.85× `fillFactor` that multiplies the clamped spawn interval (so a truly full field can stretch cadence past `intervalMax`). Decays smoothly back as kills clear the field.
- `recoveryStrength` lerps the wave-budget ceiling from 1.3 → 1.05 in `spawns.ts`. Boolean `recoveryMode` is preserved (threshold 0.4) for log prefixes and the early-break gate at `spawns.ts:102`.

## Archetypes

Every enemy carries an `archetype` field derived from `ENEMY_ARCHETYPE` in `balance.ts`, plus a `squadId` bucketed by `spawnTick / ENEMY_AI.squadBucketTicks` used for emergent group flanking. Target selection in `targeting.ts` (`pickEnemyTarget`) is archetype-aware:

- **direct** (mite, rusher, brute) — straight-line pursuit; prefer wounded or stationary workers; brute ignores crowding so it anchors through groups. Brutes also reuse a valid target for short `ENEMY_AI.tankTargetRefreshTicks` windows to prevent slow tank movement from jittering.
- **flanker** (raider, wisp) — aim at the worker's predicted position (`target + workerVelocity * ENEMY_AI.flankerLeadTicks`) with a tangent blend so the arrival arcs in; prefer isolated, unalert workers.
- **ambusher** (sapper) — approach at `ambusherApproachScale`; once inside `ambusherDashTrigger`, flip on `dashTicks` for a `ambusherDashDuration`-tick burst at `ambusherDashSpeedScale` (1.8×). Since 4.29 a sapper inside a working turret's range also dashes (`ENEMY_SPECIAL.sapper.dashUnderFire`), and its armor plating means it takes only `turretDamageTaken` (0.25) of each turret shot, so roughly 1 in 7 reaches a worker in a long game (1 in 9 before).
- **ghost** (phantom) — since 4.30 the phantom picks its moment. After it appears it stays visible for at least `ENEMY_SPECIAL.phantom.readyTicks` (150, 5 s) and closes in head on. Once ready it holds there until a hit lands (`damageEnemy`) or it gets within `nearTargetRange` (56 px) of the worker it hunts; then it melts out over `fadeOutTicks` (18) and stays hidden for at most `cloakedTicks` (60, 2 s) before it gathers again and the wait starts over. `cloakTicks` counts along that path (`isCloaked` = `cloakTicks >= visibleTicks`). While fading and hidden (`phantomFading` in `enemyUtils.ts`) it repositions behind the worker's movement vector by `ghostRepositionOffset` px, so it reappears behind the victim. Wardens (permanent cloak) always reposition.
- **skirmisher** (zapper) — keeps the existing hold-distance logic; picks targets with fewest nearby allies AND fewest nearby hostiles (avoid dogpiling).
- **driver** (leech) — home-district rush, unchanged.
- **infester** (corruptor, blight) — node-attach behaviour, unchanged.

Squadmates sharing a target spread across `ENEMY_AI.squadBearingBuckets` (6) bearing slices; each enemy prefers the bucket with fewest same-squad competitors, producing emergent flanking without an explicit coordinator.

## Multi-Class Targeting

Combat enemies can pivot between workers, turrets, scouts, sentinels, and the city via `ENEMY_TARGET_PRIORITY[kind]` in `balance.ts` (shape `{ worker, turret, sentinel, scout, city }`). `pickEnemyTargetMulti` in `targeting.ts` scores each deployed/live class as `priority / (distance + 40)` and returns `{ kind, id, x, y }` — id is `null` for the city.

Eligibility rules — **only consider deployed/live targets**:

- Use `derived.activeTurrets`, `derived.activeScouts`, `derived.activeSentinels`. Do not iterate raw turret/scout/sentinel arrays for target eligibility.
- Broken-but-deployed turrets remain valid (the hull is visible in the field).
- Rebooting scouts/sentinels are not valid picks.
- Workers are valid only when `active`, `hp > 0`, not `corrupted`, and `rebootTicks <= 0`. Keep cached target reuse and contact-damage paths aligned with those same rules so enemies do not chase or damage immune/off-field workers.

`stepEnemies` in `movement.ts` writes both `Enemy.targetKind` and `Enemy.targetId` so the rest of the sim can look up whatever the enemy is chasing. Archetype-specific refinements (flanker lead, ghost reposition, squad bearing spread) only run when `targetKind === "agent"`; non-worker targets use plain direct pursuit because structures don't have movement vectors.

Corruptor / blight / leech keep zeroed priorities and their existing flows. Most kinds still strongly prefer workers, but a few specialize:

- **brute**: turret 0.85 / city 0.4 — pivots to the line when close.
- **sapper**: turret 1.2 (higher than workers) so it arcs toward defences. The blast itself only triggers near workers and only hurts workers.
- **rusher**: scout 0.9 — chases the softer mobile unit.
- **raider / wisp**: scout 0.7, city 0. (Mite, wisp, and raider have `city: 0` so early-game enemies idle instead of city-camping when no workers are nearby. Do not raise this back above 0 without intentional design.)
- **phantom**: sentinel 0.6 — assassinates tanks.
- **zapper**: scout 0.8 — bolts scouts at range.

### Contact damage

At the end of `stepCombat`, enemies with `targetKind ∈ {turret, scout, sentinel, city}` inside `ENEMY_CONTACT_RADIUS.<kind>` apply `ENEMY_CONTACT_DAMAGE[enemy.kind] * TARGET_ARMOR.<kindArmor>` through the existing `damageTurret / damageScout / damageSentinel / damageCity` funnels. Target-class armor (`turretArmor 0.55`, `scoutArmor 0.80`, `sentinelArmor 0.25`, `cityArmor 0.35`) lets you tune per target type once instead of re-tuning every enemy's damage row.

## Warden (Late-Game Infiltrator)

Spawns separately from the normal wave budget — see [workers.md § Warden Spawning](workers.md#warden-spawning). Wardens do not fight workers directly; they attach and corrupt. See [workers.md § Worker Corruption](workers.md#worker-corruption-warden-system) for the attach/cleanse cycle.

Wardens carry `permanentCloak: true` and are treated as fully cloaked by every system that calls `isCloaked()` (sentinels, scouts, cloak-aware rendering). A warden with a non-null `latchedWorkerId` **uncloaks for the duration of the parasite attach** so defenses can shoot it off. Kill credit still reaches `warden_killed` because worker retaliation during the attach attempt is not filtered by cloak — unit target selection is.

**Cloak rule**: cloak checks go through `isCloaked(enemy)` in `enemyUtils.ts`. Unit target-selection paths must keep calling `isCloaked(enemy)` (do not reimplement the check against `permanentCloak` directly, or latched wardens will stay invisible). Retaliation paths (worker contact during warden attach) intentionally do not consult cloak — do not add a cloak filter there or warden kill credit regresses.

**Defense priority marks do not override this filter.** The player's "mark priority" nudge (`state.priorityMarks`) is a weight bias only, applied by all three mark-consuming weapons (4.x — turrets in `getTurretTargetScore`, silos in `stepMissileSilos`, sentinels in `pickSentinelTarget`); each still runs its own `!isCloaked(enemy)` (+ role / range) eligibility filter _before_ scoring, so a marked cloaked enemy is never targetable by any of them. See [defenses.md § Defense priority marks](defenses.md).

## Corruptors / Blight

`corruptor`, `blight`:

- **Never attack workers.**
- **Never target gold nodes.**
- Prefer ore/gems/energy.
- Attach while corrupting and reduce economic output.
- Blight is the heavier variant with early scout resistance.

Passive residue cleanup is deliberately slow (`CORRUPTION.purgeBase = 0.12`, `purgePerArsenal = 0.025`) so corruption effects stay visible after corruptors detach. Scout cleansing rates are the active cleanup path and should not be conflated with passive fade.

`state.stats.purges` counts completed node cleanses only. It increments in `stepScouts()` when a node crosses back under the corruption threshold and **must not be incremented for corruptor or blight deaths**.

## Enemy Shield Layer

Three enemy kinds carry a regenerating shield layer on top of normal HP: `leech` (50 HP shield), `phantom` (10 HP shield), `zapper` (20 HP shield). Amounts declared once in `ENEMY_SHIELD.shieldMax` in `balance.ts`.

Fields on `Enemy` (all optional — `undefined` means "no shield mechanic"): `shield`, `shieldMax`, `shieldRegenCooldown`. `spawnEnemy()` in `factories.ts` sets all three for enemies whose kind is in `ENEMY_SHIELD.shieldMax`; migration populates them with full-shield defaults for existing saves.

### Damage routing

All hostile damage paths (turret beam, sentinel shot, scout shot) go through **`damageEnemy(enemy, amount)`** in `enemyUtils.ts` rather than subtracting from `enemy.hp` directly. `damageEnemy`:

- Deducts from the shield first.
- **Does not spill overflow into HP in the same hit.** If a shielded enemy takes a hit larger than its remaining shield, the excess is discarded until a later hit lands.
- Resets `shieldRegenCooldown` to `ENEMY_SHIELD.regenDelayTicks` (90).

Any new damage source must use this helper, not raw `enemy.hp -=`.

### Regeneration

`stepEnemyShields()` runs after `stepZapperFire()` and before `resolveEnemyDeaths()`. While `shieldRegenCooldown > 0` it decrements by 1; otherwise, if `shield < shieldMax`, shield recovers by `ENEMY_SHIELD.regenRatePerTick` (0.25). Dying enemies (`hp <= 0`) skip regen.

### Render

`FieldSvg.tsx` computes `hasShield`, `shieldPct`, and pulsing state once per enemy and draws a dashed cyan ring + thin shield bar **stacked above the HP bar** for shielded kinds. All kinds go through one render block (see [Enemy Sprites](#enemy-sprites-4220)), so the overlay needs no per-kind copy.

### Sentinel kill credit

`sentinels.ts` credits only HP-lethal sentinel hits after shield routing. Because shield overflow does not spill into HP, any target with positive shield remaining before the shot is treated as non-lethal for sentinel-kill achievements; once shield is gone, the normal `target.hp - damage <= 0` check applies.

### Turret missile behavior (legacy missiles)

Homing missiles steer only toward their original live target. Launched missiles have a small terminal grace radius (`missileGraceRadius`) so a shot that arrives just behind a moving target can still connect. If the original target dies right before impact, a missile close to that enemy's death-fade position can resolve there and disappear without dealing splash. Missiles never retarget; if the original target cloaks, disappears, or dies outside corpse grace, the missile fizzles.

## Enemy Sprites (4.22.0)

**Source files:** `src/components/EnemySprite.tsx` (`EnemyBody`, `WardenGrip`, `EnemyWreck`), `src/lib/enemyHeading.ts` (`HeadingTracker`), `src/lib/enemyCloak.ts` (`phantomSolid`, `cloakAlpha`), `src/lib/enemyMotion.ts` (`ease`, `rusherChop`, `RUSHER_CHOP_TICKS`), the enemy block and the `WardenGrip` block in `src/components/FieldSvg.tsx`, colours and radii in `ENEMY_STYLE` (`src/game/data.ts`, every kind including `corruptor`).
**Tests:** `src/components/EnemySprite.test.tsx`, `src/lib/enemyHeading.test.ts`, `src/lib/enemyCloak.test.ts`.

Every kind has its own body, drawn around 0,0 facing up. `FieldSvg` places it with `translate(x y) rotate(deg) scale(s)`; bars, the shield ring, the sapper blast ring, the wisp trail and the hit halo stay outside that group so they never turn. A latched warden also gets `WardenGrip`, which `FieldSvg` draws in its own pass after the workers so the claws and tentacles lie over the host. Before 4.22 eight of the twelve kinds were one circle with antennae inside a red disc, and blights drew as corruptors.

Rules for this code:

- **Presentation only.** Poses are read off fields the sim already keeps. Nothing here writes to game state, and the same enemy at the same clock draws the same frame. Do not add sim fields for a pose that existing ones can express.
- **Flat.** Fills and strokes, no glow disc, no threat disc, no filters.
- **Few nodes.** The whole swarm redraws every display frame, so each body is three to six elements (the leech chain is eight). Merge mirrored parts into one path (`M... M...`) before adding an element.
- **Smooth attack curves.** Attack motion follows smooth speed curves (`ease`, springs, sines), never straight-line pieces stitched together, so nothing starts, stops or turns with a jolt. A test pins the rusher chop: its speed never jumps, including where one cycle meets the next.
- **Clean joins.** A part that meets a body (the raider plates run right up to the shell) is drawn under an outline that is drawn last, so the outline closes the join. Inner details stay inside the body's outline and never cross it. The wisp's two fins are the one exception: they float free beside the hull on purpose.
- **The phantom never pulses.** It only banks and slashes; its cloak is the dots, not a size or opacity throb.
- **Reduced motion** (`still`) holds one rest pose and snaps the heading. A test pins this.

| Kind      | Moving                                                                                                | In reach of its target (`near`)                                                                                          | Read from                      |
| --------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------ |
| mite      | wing tips beat, body wags                                                                             | jabs forward                                                                                                             | pose                           |
| raider    | horns flex slowly; three armour plates down its back slide over each other as it walks                | horns snap shut with a head butt; on each snap the plates bunch forward and their edges arch and brighten                | pose                           |
| wisp      | two fins float free beside the hull and beat slowly, slit blinks a little                             | jabs forward                                                                                                             | pose, `trail`                  |
| rusher    | blades work open and shut                                                                             | one smooth chop from `rusherChop` every 28 ticks: eased wind-up, blades spring shut and overshoot a touch, eased release | pose                           |
| brute     | footfall dip + ring, visor sweeps                                                                     | visor turns red                                                                                                          | pose                           |
| sapper    | spikes turn, fuse blinks slowly                                                                       | fuse blinks faster; in the dash the spikes fan out and strobe                                                            | `dashTicks`                    |
| blight    | pods swell in turn around a turning four-point star                                                   | on a node the star spins up, the frame heaves and it spits spores forward                                                | `corruptTicks`                 |
| leech     | a chain of segments that crawls like a snake (`pose.spine`)                                           | mouth gapes, gulps travel down the body (inside `leech.drainRadius`)                                                     | pose                           |
| phantom   | holds its shape and only banks                                                                        | slashes side to side; to cloak it comes apart into 16 dots tail first that drift off and thin out, then gathers again    | `cloakTicks` (`phantomSolid`)  |
| zapper    | two slim crescents joined by an arc that runs tip, orb, tip                                           | crescents pull apart, the arc thickens and the orb swells with charge; they clap shut on the shot                        | `fireCooldown`                 |
| warden    | three claws circle the ring; dashed ring while cloaked                                                | claws clench. Latched: stops turning and its ring opens to wrap around the host, and `WardenGrip` holds on               | `latchedWorkerId`, `isCloaked` |
| corruptor | irregular organic motion: mixed sines, each thorn and hook on its own phase, twitches, heartbeat core | hooks bite, body heaves, heartbeat core beats faster, three roots creep into the rock                                    | `corruptTicks`                 |

`WardenGrip` (latched warden only, above the workers): three short claws bite in from the ring, three tentacles pinned at the ring and on the host ripple along their length between those two fixed ends, motes of energy run up each tentacle from the host to the ring, and the eye sits out on the ring and swells as it feeds.

All kinds: white fill and a small flinch while `flash` is set, grow in over the spawn fade, and break in two on death. `EnemyWreck` draws the body twice, each copy cut to one half by the shared `enemy-half-l` / `enemy-half-r` clip paths in the field's `<defs>`, and tumbles the halves apart with five shards over `DEATH_FADE_TICKS`. Low-FX devices keep the plain fade.

### Heading

The sim stores no facing. `HeadingTracker` (held in `FieldSvgInner` state, one per field) reads it off the drawn positions each frame: an enemy faces its direction of travel once it has moved 1 world unit from its last anchor, and faces its target while `near` (zapper: firing range, leech: drain radius, corruptor / blight: on the node, others: contact). Turns ease with a 4 tick time constant. A latched warden and a wreck keep the facing they had. Jumps over 40 units are teleports and do not set a direction. Calling `update` twice for the same frame changes nothing, which is what makes it safe to call during render.

For a leech it also returns `pose.spine`: the head and five body segments as x,y pairs in the body's turned space. The head weaves from side to side by distance travelled (3 units each way, once per 30 units of ground), and each segment is dragged behind the one in front on a fixed-length link (9, 8, 7, 6, 5), so the body follows the head's path and bends through turns. Standing still it holds its shape; reduced motion drops the weave; a teleport lays the body out straight again.

### Cloak

`cloakAlpha` sets the whole enemy group's opacity. A cloaked warden drops straight to 0.2 and its ring turns dashed; latched, it is uncloaked and solid. A phantom does not blink: `phantomSolid` takes it from whole to fully broken up over the last 18 ticks before its cloak closes and back over 10 ticks after, and `cloakAlpha` eases it to 0.5 in step, so the cloud of dots stays readable. Both are drawing only; the sim's `isCloaked` still flips on a single tick.

### Animation clock

`interpolateField` stamps `timers.frame` on its blended copy: the frame's instant as a fractional tick (`tick - 1` up to `tick`). `FieldSvg` uses `timers.frame ?? timers.tick` as the animation clock, so sprite motion runs at the display rate like positions do, and passes `lag = tick - frame` so countdown fields (`dyingTicks`, `fireCooldown`, `cloakTicks`) can be read as of the drawn instant. `frame` exists only on the render copy; it is never on sim state and never saved.

### Adding a kind

Add its `ENEMY_STYLE` entry and a `case` in `EnemyBody` (TypeScript flags a missing one: the switch is exhaustive over `EnemyKind`), then a row in the table above. To preview motion outside the game, render `EnemyBody` with `react-dom/server` per frame; the sprite test shows the call.
