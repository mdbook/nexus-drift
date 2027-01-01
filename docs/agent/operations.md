# Operations — CI, Docker, Pages, Commands

**Source files:** `.gitlab-ci.yml`, `scripts/image-destinations.sh`, `scripts/registry-version-check.sh`, `.github/workflows/pages.yml`, `Dockerfile`, `docker/nginx.conf`, `vite.config.ts`, `src/lib/versionCheck.ts`, `public/site.webmanifest`
**Tests:** `src/lib/versionCheck.test.ts`, `src/lib/ciConfig.test.ts`
**Key invariants:** CI `verify` is the four-gate (format/lint/typecheck/test); release builds only from `main` and `dev`; Pages mirror lives at `/nexus-drift/` subpath; no hardcoded `/` paths in TS or `public/*.json`.

## Local Commands

```bash
npm ci
npm run dev
npm run typecheck
npm test
npm run lint
npm run build
npm run preview
npm run format:check
```

## Test Coverage

612 tests total across:

- `src/game/__tests__/advanceGame.test.ts` (153) — simulation invariants, calm states lowering panic (4.28.0), subsystem behavior, achievement edge cases, projectile behavior, corruption linger, worker-slot gating/costs, surround-pressure combat, save/load round-trip, turret/scout/sentinel/city HP, multi-class enemy targeting, missile silo subsystem, worker class abilities, worker corruption + warden parasite latch, warden kill credit, sentinel cleanse, worker reboot, `stepWardenSpawn` gates, `xpForLevel` curve pin, `archiveLog` routing/cap/migration.
- `src/game/__tests__/aiBehavior.test.ts` (39) — worker path safety, commitment, flee-direction retargeting, crowded-node avoidance, archetype targeting, brute target stability, squad bucketing, sentinel intercept priority, scout finish-bias, sticky retarget threshold, ambusher dash (incl. dashing under turret fire), turret fire (sapper plating, no shots on wrecks), ghost reposition, the phantom picking its moment (4.30.0: never cloaked at spawn, visible while closing in, fades when close to its prey or hit, hidden at most `cloakedTicks`, no new fade during the cooldown), group dispersal, threat-field path weighting, spook memory.
- `src/game/__tests__/interactionAchievements.test.ts` (17) — interaction-driven achievement paths, Full Doctrine counting the Sentinel track at its cap, event HUD linger, anomaly gating, migration of newer interaction fields, manual-override timing, and the 4.0 operator-model achievements (`first_manual_purchase` fires on a manual buy but never from autobuy, `autobuy_off_milestone` continuous-tick threshold + reset + no spurious fire, `full_manual_run` needs tier 3 AND autobuy off).
- `src/game/__tests__/adminCommands.test.ts` (6) — admin resource grants, upgrade mutation, timed event trigger/revert, seeded enemy spawning, corruption cleanup, shell-effect commands for speed/banner.
- `src/game/__tests__/hauling.test.ts` (9) — 4.11.0 hauling: mining loads the pack and not the bank, a tick's load is a slice of the income rate (drill damage does not inflate it, foundry adds 5% per level), a full worker walks home, the home pad banks the cargo and feeds the hauled-income readout, a downed worker loses its cargo, only the passive share arrives on its own, clone and pre-hauling save migration, and workers leaning toward the resource hauling is behind on.
- `src/game/__tests__/smoke.test.ts` (10) — 4.16.0 Smoke Bomb: nothing thrown without the upgrade, Auto drops a cloud on a worker about to be hit and enemies in it cannot land a hit, the button and Auto share one cooldown, an enemy in smoke sees no workers, the button picks the worker with the most enemies and holds the bomb when nobody is in danger, clouds clear and the cooldown runs down, a dodge and a bubble are spent first, level scaling with the `maxLevel` cap and the energy-only cost with no tier gate, smoke levels leave the director score alone, and clone plus a pre-smoke save.
- `src/game/__tests__/shock.test.ts` (8) — 4.17.0 Shock Prod: an enemy in contact takes the level's jolt on top of the base counter-hit, the jolt still fires when the worker's dodge makes the hit miss, (4.20.1) an enemy the jolt kills lands no hit and uses up no dodge, enemies out of reach are untouched and a disabled worker cannot fire, a jolted enemy is called out to the turrets until the call-out runs out, level scaling with the `maxLevel` cap, shock levels leave the director score alone, and a pre-shock save.
- `src/game/__tests__/trade.test.ts` (8) — 4.19.0 Trade Post: nothing sold until the post is built, the reserve holds the next level of every open upgrade plus the prestige gems, a shipment sells a share of the surplus for gold and starts the cooldown, the reserve is never sold and a thin surplus stays home without starting the cooldown, the price rises per level up to the cap, Auto sends on the autobuy beat and Auto off leaves it to the button, the step runs inside the game loop, and clone plus a pre-trade save.
- `src/game/__tests__/nexusPulse.test.ts` (18) - 4.25.0 Nexus Pulse: nothing happens until it is built, it is paid in cores and flux and never gold, a use charges the bank and starts the cooldown, every combat enemy loses the level's share of its full health and corruptors are left alone, corruption is knocked back and a node at the threshold is released, Auto waits for a crowd and keeps the reserve, saves for the next pulse level while one is left, does not save for a flux cost the bank can never hold, never holds back more flux than the cap less one use, every level fits under the flux cap, and an older save loads with the pulse ready and Auto on.
- `src/game/__tests__/nextGoal.test.ts` (10) — 4.18.0 next-goal line: a fresh colony points at Tier 1 and names its unlocks, one or two unlocks are named in full, a tier with no upgrade is skipped, prestige takes over once every tier gate is open and tracks the scarcer resource, Autobuy off and a full bank each name what is in the way, and the percentage stays inside 0 to 100. 4.20.2: a paid-for worker waiting on the sector level is shown with the right ordinal and kinds, and gives way when the tier goal is closer or nothing is waiting.
- `src/game/__tests__/breakout.test.ts` (5) - 4.28.0 breakout: a boxed-in worker heads through the widest gap, threats that leave a wide opening change nothing, a nearby field edge counts as a threat, a surrounded worker holds one heading instead of weaving, and old saves load with no breakout in progress.
- `src/game/__tests__/cloakLeaks.test.ts` (3) - 4.28.0 cloak leaks: the Combat counter skips a roaming warden while the sim still counts it, a hidden warden does not light up Smoke or Nexus Pulse, and fading wrecks do not hold back the prestige line.
- `src/game/__tests__/edgePush.test.ts` (4) — 4.15.0 edge push: zero force beyond `WORKER_AI.edgeBuffer`, the force points inward at all four edges, grows with closeness and is capped at the wall, a worker herded at the left edge slides along it instead of pinning itself, and a worker fleeing mid-field still runs straight away from the threat.
- `src/game/__tests__/packShield.test.ts` (10) — 4.14.0 Pack Shield: no bubble without the upgrade, one soaked hit per level, a pop shoves the attackers out of reach and leaves distant enemies alone, a ready dodge is spent before a charge, a buy in the field does not fill the bubble but unloading at the pad does, a worker whose bubble is hit at its node bolts, a redeployed worker comes back full, charges and the `maxLevel` cap, shield levels leave the director score alone, and a pre-shield save loads at level 0.
- `src/game/__tests__/dodge.test.ts` (8) — 4.13.0 Dodge Jets: the hit lands without the upgrade, the first hit misses and opens a window then the cooldown runs, both timers tick down, a worker that dodges at its node bolts instead of holding it, a full pack recharges sooner, level scaling with the worker exposed at least half the time, dodge levels leave the director score alone, and a pre-dodge save loads at level 0.
- `src/game/__tests__/tar.test.ts` (9) — 4.12.0 Tar Sprayer: nothing drops before the upgrade is bought, a fleeing worker drops one patch then waits out its cooldown, an enemy in tar moves at exactly the patch speed factor, the stickiest patch wins and only inside its radius, patches dry up, level scaling and the `maxLevel` cap (`"maxed"`), tar levels leave the director score alone, and a pre-tar save loads at level 0 with no patches.
- `src/game/__tests__/awayProgress.test.ts` (4) — away progress: no credit under `AWAY.minMs` or for a bad duration, passive-rate credit for the four mined resources only (flux, cores and runtime untouched) plus one `away` toast, the `AWAY.capMs` clamp, and duration formatting.
- `src/lib/fps.test.ts` (7) — admin FPS readout smoothing math: `computeFps` / `computeFrameTimeMs` fall back to 0 with under 2 samples or a non-advancing window, even-delta windows give the right fps, known and uneven windows give the expected average.
- `src/lib/enemyHeading.test.ts` (5) - 4.22.0 enemy facing: an enemy eases round to its direction of travel and never overshoots, drawing the same frame twice changes nothing, an enemy in reach faces its target instead of its last sidestep, a leech's body is dragged behind its head like a chain (every link keeps its length, the body bends through a turn, a redraw moves nothing, other kinds carry no spine), and reduced motion snaps while enemies that left the field are forgotten.
- `src/components/EnemySprite.test.tsx` (9) - 4.22.0 enemy sprites: every kind renders in every state and clock value with no broken number in the markup, the rest pose ignores the clock, a phantom is one whole arrow in plain sight, only its 16 dots while cloaked and both for a moment as it comes apart, the rusher chop winds back, slams a touch past closed and ends where it began with no jump in speed (including across cycles), `WardenGrip` draws three claws and three tentacles that hold still with motion off and stay pinned to ring and host while the slack moves, and a wreck draws the body twice through the two half clip paths and moves with progress.
- `src/lib/enemyCloak.test.ts` (6) - 4.22.0 cloak drawing: `phantomSolid` is whole mid-cycle and fully apart for the whole cloak, comes apart and gathers again in steps with no single jump, and reads the drawn frame rather than the tick ahead; `cloakAlpha` keeps a cloaked phantom's dots readable and a visible one solid, hides a roaming warden and shows it once latched, and leaves every other kind solid.
- `src/lib/workerHeading.test.ts` (5) - worker facing: a worker turns to its direction of travel, faces its node while working there whatever its last step was, `work` and `rush` ramp up and snap with reduced motion, `travel` adds up ground covered while a huge jump adds nothing, and `bank` leans into a turn and levels out once lined up.
- `src/components/WorkerSprite.test.tsx` (4) - worker sprites: every kind renders in every pose, clock and swing value with no broken number in the markup, the rest pose ignores the clock, the runner's pods on the outside of a turn burn harder, and `grabAt` starts and ends folded in and is out and shut at the top.
- `src/lib/defenderMotion.test.ts` (6) - defender motion helpers: `recoilAt` starts at 0, peaks, returns to 0 and never jumps, `slamAt` pulls back then slams forward and settles, `gemFacet` is lighter facing the light than away and changes as the gem turns.
- `src/lib/defenderPose.test.ts` (7) - defender poses: a cooldown jump resets `sinceShot` / `sinceStrike`, aim eases the short way round (also across the 180 degree seam), scout `alert` and sentinel `rush` ramp and snap, a backwards or huge time step is a jump, defenders that left are forgotten.
- `src/components/DefenderSprite.test.tsx` (10) - defender sprites: every sprite renders across its states and clock values with no broken number in the markup, `still` ignores the clock, the silo doors are shut mid reload and open when the cooldown is nearly 0.
- `src/components/ArchivePortrait.test.tsx` (2) - Field Archive portraits: every worker, defender and enemy the archive lists draws a different picture with no broken number in the markup, and the phantom is shown whole, not as the dust it is on the tick it spawns.
- `src/components/NodeSprite.test.tsx` (8) - resource nodes: pieces only go down as a node is mined, every kind and size draws flat shapes with no broken number, a node keeps its own shape, `still` holds glints and the energy core, charge only runs down live cracks, and the energy beat curves start and end at rest with no jump
- `src/components/FieldEffects.test.tsx` (7) - shots and small things: the zapper bolt is repeatable per id, moves a little every frame, creeps out, lands and drains; the turret slug starts at the gun and ends at the target; flat fills only
- `src/components/FieldDistrict.test.tsx` (2) - city: the district markup has no filter or gradient, and fewer windows are lit by day
- `src/components/Cost.test.tsx` (8) - prices: one icon per part in that resource's colour and no letters, only the short parts are dimmed, only short parts flash red and only after a refused tap, screen reader words, zero parts skipped, `lackingKeys`, and `savedShare` measures the slowest part (full when affordable, empty with no income)
- `src/components/UpgradeTile.test.tsx` (2) - upgrade card: a live buy is a real button and a wait is a tappable status, and no landing or refusal animation plays on first draw
- `src/lib/haptics.test.ts` (6) - haptics: each cue's pattern reaches `navigator.vibrate`, a refusal is two ticks, nothing when switched off, under reduced motion or with no vibrate (iPhone Safari), and it never throws
- `src/lib/interpolateField.test.ts` (6) — per-frame field smoothing: the blended copy carries `timers.frame` while the tick itself stays clean; a moving unit is blended between two ticks while everything else is the newer tick by identity, alpha 1 or the same state returns the newer tick, teleports and newly spawned units snap, and neither tick is mutated; a homing missile head is blended while fixed-line projectiles keep identity.
- `src/game/__tests__/notifications.test.ts` (4) — unified notification queue idempotence, dismissal, visible-window tick gating, post-expiry promotion.
- `src/components/NotificationStack.test.tsx` (1) - every save notice reaches the player with its own text and a dismiss button.
- `src/lib/ciConfig.test.ts` (20) - build setup: the dev server stays local, a patched Vite, one supported Node across the Dockerfile and both CI files, the nginx stable tag, the weekly rebuild running the tests, the tags each pipeline publishes, the notification rules, the health check address, and the registry check run against a fake `curl` (only a clear "not found" counts as free).
- `src/game/__tests__/persistence.test.ts` (20) — two tabs closing in either order, New Game with a second tab open, a broken save keeping its backup (or staying put when the copy fails), a newer save left alone, empty-store cold start, save→load round-trip, the saved-at stamp round-trip, `clearSavedState` wipe + later-save suppression, malformed-JSON fallback, partial-save guard, v13 autobuy-flag migration (pre-13 → `master="all"`, fresh → `"none"`, explicit v13 choice preserved), and the 4.0 onboarding flag (`state.meta.v4OnboardingSeen` — fresh=false, pre-4.0 migrate=true, stored flag survives save/load).
- `src/game/__tests__/purchases.test.ts` (16) — `secondsUntilAffordable` / `formatWait` (the buy button's time-until-affordable label), `purchaseUpgrade` success/insufficient/tier-gated/max-level + `enforceGates:false`, and autobuy flag gating (`master="none"` zero buys, `"custom"` skips opted-out upgrades, `"all"` buys cheapest first).
- `src/game/__tests__/interactions.test.ts` (57) — pick-then-send (`suggestWorkerToNode` with an `agentId` sends that worker, not the nearest, and refuses an ineligible one); click-to-suggest: worker suggestion honored when safe; (4.5.0) FIRM COMMIT — an ordered node is honored even across a path-threat that the old soft nudge rejected (anti "gold A → gold B"), and the corruption carve-out cancels a non-miner's order when the node becomes heavily corrupted (miners keep it); cleared on arrival / expiry / node-gone, with arrival now gated on the MINING contact radius (25px out retained, 23px within cleared) not the old 26px marker; the Fix 1(a) immediate-retarget (a fresh nudge retargets in one `stepWorkers` tick, not 300+); (4.5.0) a firm order does NOT stop an evading worker from fleeing (evade branch wins, order retained); `suggestWorkerToNode` nearest-eligible selection with (4.5.0) single-owner enforcement (ordering worker B clears A's order on the same node); (4.5.0) cancel affordances — `cancelWorkerOrderToNode` toggles an order off, `cancelWorkerOrder` clears a specific worker's node order; (4.5.1) operator actions are FREE — a nudge / mark / send-home succeeds at energy 0 (nothing deducted, never refused for energy) while the REAL refusals still fire (no eligible worker, no live enemy, a fleeing worker), and energy stays a plain mined resource on a headless run (replaces the removed 4.4.0 energy-cost/refusal tests); defense-priority mark raises turret score without overriding the cloak filter; (4.5.2) `canWeaponActOnEnemy` ignores a broken or disabled turret until it recovers; (4.1.0) forced `suggestWorkerHome` — stamps a persistent `kind:"home"` marker, routes toward `homeX/homeY` and persists until arrival then clears, still flees a threat mid-return, skips fleeing/rebooting, unknown-id guard; the Idle Mode status-indicator helpers (`isIdleModeActive` / `idleModeButtonClass` / `idleModeDotClass` track `upgradeAutoMaster === "all"`); wrap-safe `createdAt` expiry across `TICK_WRAP`; and (4.4.2/4.5.0) the honest tasked-line gating predicate `isSuggestionHonored` (honored only when `agent.target` matches the suggested node id AND the worker is neither evading nor lead-dragged; false for a stamped-but-rejected/pending nudge, no-target, no suggestion, a non-node `home` suggestion, an evading worker, or an active lead-drag).
- `src/game/__tests__/leadPoint.test.ts` (7) — 4.3.0 press-and-hold drag-to-lead: lead-point set/move/clear, workers herd toward the held point, distance falloff, fleeing worker ignores the pull, headless neutrality (`state.leadPoint` never touched on the sim/replay path), and (4.5.1) the FREE/anti-flicker guarantee — a held lead survives a full `advanceGame` tick at energy 0 (never auto-released) and workers still follow it at energy 0 (replaces the removed 4.4.0 energy drain-while-held / auto-release-on-bottom-out tests).
- `src/game/__tests__/lore.test.ts` (9) — archive-lore unlock computation: entries unlock deterministically by progress thresholds, no duplicate/false unlocks, and the unlocked-lore set survives save/load migration.
- `src/lib/mobileTabs.test.ts` (1) — `onTabs`: a panel is hidden on phones unless the open tab is one of its tabs.
- `src/lib/tourPlacement.test.ts` (5) — tour coach-card placement: below the target, flipped above near the bottom edge, inside a screen-filling target, beside a tall target it would mostly hide (phone held sideways), always clamped into the viewport; the outline box as the union of a target's children.
- `src/lib/logView.test.ts` (4) — activity-log redraw check: a cloned log in the same second is unchanged; a new second, a new entry (also at the length cap) or a longer archive is a change.
- `src/lib/sound.test.ts` (11) — 4.20.0 sound: silence when nothing went up, the matching cue per kind of news, one cue when several things happen at once (biggest first), a prestige plays its own cue and the tier falling back is not news, off until turned on, pacing (first cue plays, a cue on top of another is dropped, the same cue is held back longer), and every recipe is quiet and under a second. 4.20.3: cues asked for while audio is still asleep are dropped instead of piling up, and the cue for the click that wakes audio still plays.
- `src/lib/valueStore.test.ts` (3) — the per-frame value store behind the field: notifies on a new value, stays quiet on the same value, stops after unsubscribe.
- `src/lib/versionCheck.test.ts` (7) — flat-version parsing, preview-version generation, semver comparison, `/version` fetch handling.
- `src/lib/leadGesture.test.ts` (4) — `shouldEnterLeadMode` press-and-hold threshold: distinguishes a quick tap (suggest/inspect) from a hold-drag (lead) by time/displacement, plus the 4.5.0 de-twitch assertion (the old 150ms/8px tap stays a tap; thresholds are now 350ms/14px).
- `src/hooks/useTooltip.test.ts` (2) — tooltip hook open/dismiss behavior (hover + tap-to-open, outside-dismiss).
- `src/sim/__tests__/runHeadless.test.ts` (13) — headless-harness determinism (same seed → identical output, different seed → divergent), snapshot-at-tick correctness, default/periodic/clamped tick selection, derived-only vs full-state capture, JSON + `migrateGameState` round-trip (incl. Rng), and `parseSimArgs` CLI parsing/validation.
- `src/sim/__tests__/trace.test.ts` (7) — decision-trace Phase 2: behavior-neutrality proof (fixed seed, collector vs none → deep-equal final GameState + Rng), traces present/absent by flag, autobuy record content (candidate weights/affordability + chosen key, gate-closed no-emit), and worker-target record content (chosenId matches return, why-fields surfaced, path-threat on the rejected candidate, stickyHeld, flee-retarget emit).

When adding or removing tests, update the count in this file in the same pass. Re-run `npx vitest run` to get the authoritative count (the summary line prints `Tests N passed`); don't estimate from `git diff`.

## CI (GitLab) — Four-Gate Verify

`.gitlab-ci.yml` runs:

- **`verify` stage**: `npm ci` → `npm run typecheck` → `npm run format:check` → `npm run lint` → `npm test`. **Treat them as a unit; do not drop any of them when editing CI.**
- **`build` stage**: Kaniko builds and publishes the production container image **from `main` and `dev` only**; `scripts/image-destinations.sh` picks the tags. Every push build gets the commit SHA and the exact `package.json` version tag; `main` additionally moves `:latest`, and `dev` additionally moves `:dev`. `:latest` is `main`-only on purpose — dev pushes must not advance it. CI fails before building if that version tag already exists in the GitLab container registry — do not remove that preflight unless replacing it with an equivalent duplicate-version guard; otherwise a second push with the same version would silently move the release tag. The preflight (`scripts/registry-version-check.sh`) passes only on a clear "not found"; any other answer fails the job.
- **Weekly schedule** (`main` only): runs `verify`, then rebuilds the image for base image updates and publishes only `:latest` and a `YYYY-MM-DD` tag. It never pushes a version tag, so the preflight is skipped.
- **Notification jobs** report success or failure. They always run on `main`; other branches skip them when `WEBHOOK_URL` is not available there.

## Pre-Commit Verification

Run the same four gates locally before any commit — especially before any push. If any fails, fix it in the same commit; don't ship with a known-red gate.

```
npm run typecheck
npm run lint
npm run format:check
npm test
```

- **`format:check` is non-negotiable.** CI runs `prettier --check .` against the entire repo, not just files the current change touched. Pre-existing format drift in unrelated files will fail the build the moment any commit lands. If `format:check` reports drift in files outside your change, run `npx prettier --write <files>` (or `npm run format` for the whole repo) and fold the formatting fix into a dedicated commit titled e.g. `Apply prettier to <files>` so the diff stays reviewable. Do not silently mix formatting churn into a feature/balance commit.
- **Run all four before pushing.** A green local test run is not enough — `lint` and `format:check` are independent gates and have caught drift that tests do not see.
- If you only have time for one gate, run `format:check` — it has the highest false-negative rate locally because IDE-on-save formatting can mask drift that exists on disk for files you haven't opened in this session.

## Docker

Production model: Vite build → Nginx serves `dist/` → reverse proxy handles TLS.

- `Dockerfile` — multi-stage production image build.
- `docker/nginx.conf` — SPA serving config with security headers.
- `docker-compose.yml` — local run on port 8080. Its health check asks `127.0.0.1`, not `localhost`, because Nginx listens on IPv4 only.

Local Docker verification:

```bash
docker build -t nexus-drift .
docker run --rm -p 8080:80 nexus-drift
# open http://localhost:8080
```

## GitHub Pages Mirror Subpath

The repo mirrors to `github.com/mdbook/nexus-drift` and auto-publishes a static preview to <https://mdbook.github.io/nexus-drift/> via `.github/workflows/pages.yml` on every push to `main`. The Pages build runs `npm run build` with `GITHUB_PAGES=true`, which `vite.config.ts` reads to set Vite `base` to `/nexus-drift/`. Locally and in production `base` stays `/`.

### Subpath rule for asset paths

Because the Pages mirror lives at a subpath, any asset reference that assumes the site is at `/` will break there. **Do not introduce new absolute paths starting with `/` in either application code or in JSON files served from `public/`** (manifests, etc.) — use `import.meta.env.BASE_URL` (Vite rewrites it per build) or a relative path.

- Vite already rewrites absolute paths inside `index.html`, so HTML-side `href="/foo"` is fine.
- The trap is `fetch("/foo")` in TS or `"src": "/foo"` in `public/*.webmanifest`.
- Existing examples to mirror: `VERSION_CHECK_ENDPOINT` in `src/lib/versionCheck.ts` (built from `import.meta.env.BASE_URL`) and the icon `src` in `public/site.webmanifest` (relative path).

## Beta Build Indicator

`src/lib/isBetaBuild.ts` is the single gate: returns true when `import.meta.env.DEV === true` (local dev server) or `window.location.hostname` starts with `nexus-drift-beta` (CI-built beta deploys on hosts named `nexus-drift-beta...`). When true:

- Renders an amber `BETA` pill next to the version button in `App.tsx`.
- Swaps only the `<link rel*="icon" type="image/svg+xml">` href in `main.tsx` from `nexus-drift.svg` → `nexus-drift-dev.svg` (raster icons stay pointed at production assets; SVG-capable browsers render the tinted icon and older browsers fall back to the prod raster icon).
- Prefixes the document title with `[BETA]`.

Production builds on other hosts are unaffected. To ship fully-branded raster dev icons in the future, add `-dev` variants alongside each raster asset and widen the regex to match them.

## Favicons & Embeds

Favicon assets live across `public/nexus-drift.svg`, `public/nexus-drift.png`, `public/favicon.ico`, `public/favicon-32x32.png`, `public/favicon-16x16.png`, `public/apple-touch-icon.png`, and `public/site.webmanifest`. Social embeds intentionally remain pointed at `public/og-image.png` — do not swap embed art when only the favicon changes.

### Screenshots

Two images show the game UI and go stale when the look changes: `docs/screenshots/colony.jpg` (README hero, 1440x900 JPEG) and `public/og-image.png` (link preview card, 1200x630 PNG). Retake both after a visible UI change. There is no capture script; the recipe is short:

1. Open a build in a 1440x900 browser window on a fresh save and close the tour.
2. Open the admin terminal, run `preset midgame`, close the terminal.
3. Turn on Idle Mode, run at 4x for about two minutes so the city and defenses fill in, then drop back to 1x.
4. Take the hero when no achievement toast is on screen. For the preview card, resize the window to 1440x756, take the shot and scale it to 1200x630.

When `og-image.png` changes, bump the `?v=` value on both image URLs in `index.html` so link previews refetch it, and keep the `og:image:width` / `og:image:height` tags matching the file.

## ESLint Carve-Outs

ESLint intentionally ignores `.claude/` so local agent configuration and auxiliary worktrees do not create parser-root conflicts during `npm run lint`. ESLint `no-explicit-any` is set to `error` — any `any` will fail the build.

## Header Version Badge

- Opens the in-game changelog (`src/changelog.ts`).
- Click records the hidden `release_reader` achievement.
- Top project chrome carries a GitHub source link beside the version badge.

## Deferred Follow-Ups

Deferred follow-ups for the current release line are listed in [`docs/known-work.md`](../known-work.md) with matching `TODO(<version>)` comments in-source. Do not silently close these out as trivia — each has its own reason it was left for a later release.
