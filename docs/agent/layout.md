# Layout & HUD

**Source files:** `src/App.tsx`, `src/components/FieldSvg.tsx`, `src/components/FieldPopover.tsx`, `src/components/Sidebar.tsx`, `src/components/idleModeButton.ts`, `src/components/V4OnboardingCard.tsx`, `src/components/FieldStatsStrip.tsx`, `src/components/EventChip.tsx`, `src/components/AbilityControl.tsx`, `src/components/UpgradeIndicatorRail.tsx`, `src/components/MobileTabs.tsx`, `src/components/Cost.tsx`, `src/components/resourceVisuals.ts`, `src/lib/haptics.ts`, `src/lib/mobileTabs.ts`, `src/lib/landscapeQuery.ts`, `src/hooks/useLandscapePhone.ts`, `tailwind.config.ts`, `src/hooks/useLowFxMode.ts`, `src/hooks/useCoarsePointer.ts`, `src/hooks/useTooltip.ts`
**Tests:** `src/lib/mobileTabs.test.ts`, `src/lib/tourPlacement.test.ts`, `src/components/Cost.test.tsx`, `src/components/UpgradeTile.test.tsx`, `src/lib/haptics.test.ts` (the rest is visual)
**Key invariants:** `lg` breakpoint, not `xl`; grid/flex children carry `min-w-0`; HUD lives in the field card footer on mobile; fixed-position tooltips with viewport ref.

## Responsive Layout

The UI uses Tailwind with a responsive flex layout.

- **Phone (`phone:`, under 768 px wide, or held sideways)**: one screen, no page scroll, tabs instead of a stack. See "Phone Layout" below.
- **Tablet held upright (768 to 1023 px)**: title + top chrome → sector status → resource pills → field card (full width) → sidebar stacked below.
- **Desktop / large tablet (`lg`, ≥ 1024 px)**: field + sidebar side by side; sector status card collapses to a compact single-row bar positioned `absolute` top-right; speed presets and New Game button integrate into the title row. New Game is a two-click confirm: the first click arms it ("Wipe save? Click again", rose text) for 4 seconds, the second wipes.

The `lg` threshold was chosen so 11-inch iPads in landscape (1194 px CSS) get the full desktop layout. **All structural layout classes use `lg:` prefixes** — `xl` (1280 px) is available for fine-tuning within the desktop layout (wider max-width, larger typography) but must not unlock layout features that should appear on iPad.

Max content width is 1920 px with wider gutters at `xl`.

## Phone Layout (4.9.0)

Phones get a fixed `100dvh` shell with four tabs (`MobileTabBar`): Field, Upgrades, Colony, Log. The open tab is `mobileTab` state in `App`; it changes nothing above the phone widths.

- **Two Tailwind screens, both raw media queries** (`tailwind.config.ts`, queries in `src/lib/landscapeQuery.ts`): `phone:` is every phone layout (under 768 px wide, or a phone held sideways), `land:` is the sideways one (landscape, at most 540 px tall, under 1024 px wide). As `screens` entries they sort after `sm:` to `2xl:`, so they win at the same width and `land:` wins over `phone:`. Do not turn them into plugin variants: those sort before `md:` and lose. The cost is that Tailwind generates no `max-*:` variants in this project.
- **A panel opts in to its tabs with `onTabs(mobileTab, ...tabs)`**, which returns `phone:hidden` when the open tab is not one of them. Panels stay mounted; nothing is rendered twice.
- **Upright**: compact two-row header (the eyebrow row dissolves into it with `phone:contents`), resource pills on top on every tab, a one-row sector status bar, then the open tab, then the tab bar. On the Field tab the SVG keeps the world's shape and sits at the bottom of its space (`phone:justify-end` on its wrapper), so spare height reads as sky.
- **Sideways (`land:`)**: field on the left, a side panel in the middle, the tab bar as a column on the right. The Field tab is called Status there and the side panel shows the sector status card (`inPanel`), the achievement ribbon and the field HUD (events, stats strip, upgrade rail), which leave the field footer. `useLandscapePhone` exists only for those pieces that move in the DOM; plain styling uses `land:`.
- **Short upright phones (`short:`, portrait, at most 730 px tall)**: what a phone browser shows with its toolbars up (about 390x664). The Field tab hides the achievement ribbon and the upgrade rail there (the footer inset drops from 124 px to 84 px to match) and shows `AchievementCount` beside the status badges instead, so the field keeps the world's shape. `short:` is listed after `phone:` in `tailwind.config.ts` so it wins.
- **Smallest phones**: upright at 600 px tall or less (about 375x553), the page-level combo card is hidden (`[@media(orientation:portrait)_and_(max-height:600px)]:hidden` on `SectorStatusCard`); the combo stays in the stats row. Sideways under 740 px wide, the Archive and Source labels hide (`land:[@media(max-width:739px)]:hidden`) so the header stays on one row.
- **No dead space on the right**: five resource pills use a six-column grid (three pills, then two wide ones); the autobuy group stretches to the full row (`phone:flex-1`); the sideways tab column spreads its tabs over the full height.
- **Safe areas**: `index.html` sets `viewport-fit=cover`; the shell pads with `env(safe-area-inset-*)` on the bottom and, sideways, on both sides.
- **Tour**: `TOUR_TAB` in `App` maps a tour target to its tab, and `Tour` calls `onTarget` so each step opens the tab that holds its element.
- Check new HUD work at 390x844, 390x664 (browser toolbars showing), 360x640 and 844x390. Tablets held upright keep the stacked page on purpose.

## Shapes: Only Pressable Things Are Boxes (4.30.0)

The HUD keeps the original colours and fonts but drops the stack of pill shapes. A rounded box means "you can press this"; everything else is text on hairlines.

- **Readouts are text.** Resource readouts, stat tiles, status badges, field stats, achievement and event chips are coloured text, with at most a dot or a thin divider. The three sidebar sections use `SECTION_CLASS` (`src/theme.ts`, a top hairline, no box); `PANEL_CLASS` (`rounded-lg`) is for overlays only.
- **Upgrade tiles** sit on a top hairline that turns emerald when the upgrade is buyable; the rail icons are bare with a pulsing underline when ready.
- **Tabs and segmented switches are underlined**, not pills: speed, the autobuy master (its `seg-thumb` is a sliding underline), log filters, Archive and Achievements tabs, the phone tab bar.
- **Auto switches** are text with a square `AutoMark` (`HudPrimitives`). Buttons, toasts and the compact full screen pills use `rounded` / `rounded-md`, never `rounded-full`. Progress bars are square.
- Dots stay round (status dots, background circles). New UI follows the same rule: no new pill shapes.

## Upgrade Cards: Prices, Buy Slot, Haptics

- **Prices are icons.** `Cost` (`src/components/Cost.tsx`) draws each part of a price as the resource's own icon and colour (`RESOURCE_VISUALS` in `resourceVisuals.ts`, shared with the resource bar) plus the amount. Parts still short (`lackingKeys`, a comma list so memoized tiles compare a string) are dimmed. Screen readers get `costWords` ("744 gold and 812 ore"); button aria-labels use the same words. Use `Cost` for any new price, never letters.
- **The buy slot is a button only when a buy is live.** `UpgradeTile` shows a solid emerald BUY button, or a flat `role="status"` slot for a wait (clock, time, and a thin bar from `savedShare`: how much of the slowest part of the price is saved), Save up, Maxed and Locked. A tap on the flat slot fires the refused cue.
- **`coarse:` screen** (`tailwind.config.ts`, `(pointer: coarse)`, listed last so it wins): pressable things in the upgrade card are at least 44 px tall on touch screens.
- **Click feedback** lives in `index.css`, flat fills only (no glow, no blur). Every enabled button dips (standalone `scale`, so no layout shift and no transform clash) and gets a flat white wash while held. One-shot classes a component restarts by changing a `key`: `tile-flash` + `buy-land` + `level-flash` + `cost-in` when an upgrade lands (only after the level changes, never on first draw), `row-shake` + `cost-refuse` (short prices flash red) on a tap on the flat wait slot, `pop-in` when a switch turns on, `fire-flash` on an ability use, and `seg-thumb` slides the autobuy master's underline. Under `prefers-reduced-motion` only the colour changes stay; nothing moves.
- **Haptics** (`src/lib/haptics.ts`, `useHaptics`): named cues `buy`, `toggle`, `refused`, `ability` through `navigator.vibrate`. Default on, stored under `nexusDriftHaptics`, silent under reduced motion and where vibrate is missing. iPhone Safari has no vibrate API, and the hidden `<input type="checkbox" switch>` label trick stopped working in iOS 26.5, so iPhone is a silent no-op. The header switch shows only on touch screens that can vibrate.

## Full Screen Field (4.10.0)

The button in the field's top right corner toggles `useFieldFullscreen` (`src/hooks/useFieldFullscreen.ts`). It works on every layout.

- **The layout does the filling**: the shell goes `invisible` and the field card alone opts back in with `visible !fixed inset-0`. The card's header row, the achievement ribbon and the footer HUD are not shown, and the footer inset is dropped. Nothing is unmounted, so leaving the mode restores the page as it was.
- **Browser full screen is an extra**: `requestFullscreen` is called where it exists (not iPhone Safari). Leaving browser full screen (Esc, a system gesture) leaves the mode via `fullscreenchange`; Esc also works without it.
- Overlays that render outside the shell (toasts, worker popover, tooltips, tour, dialogs) stay on top. The top strip is the HUD: `ResourceBar` `floating` takes the resource row out of the hidden shell (`visible fixed`, compact `ResourcePill`s, no rate on phones, taps pass through) and the leave button sits at its right end. Toasts move to the top right under that strip (`NotificationStack` `topRight`, one row lower on an upright phone where the pills wrap to two rows) and stack downward; the pick-then-send chip sits under the strip too, at the left on a sideways phone and at the bottom on an upright one, so the three never overlap. Starting the tour leaves the mode first.
- Upright screens only gain sky, so a `portrait:` hint asks the player to turn the screen.
- Anything new inside the shell that must show in full screen has to live inside the field card, or opt back in with `visible fixed` the way the resource bar does.

## Grid And Flex Children Must Have `min-w-0`

Grid and flex children default to `min-width: auto`, which means "as wide as intrinsic content". When a child contains horizontally-scrollable strips (`overflow-x-auto`), long unbreakable strings, or any element with a large intrinsic width, the parent grid/flex container is forced wider than its fractional allocation (`1.45fr`, `0.85fr`, etc.) and the sidebar gets pushed off-screen.

**Rule:** every direct child of a grid with `fr` units, or a flex column that might contain pill strips, tables, or long content, must have `min-w-0` (and `min-h-0` for flex rows with similar risks). The field card and sidebar wrapper in `App.tsx` both have `min-w-0` — do not remove them.

If you add a new column to the main grid or put a new scrollable strip inside the field card, check proportions at the `lg` breakpoint first.

## Field Card Sizing

The field card (left column of the `lg` grid) must have `lg:h-full overflow-hidden`. Without `lg:h-full` the card can grow taller than its grid cell, pushing its `absolute bottom-0` footer off-screen where it is clipped by the grid's `overflow-hidden`. Without `overflow-hidden` on the card itself, content inside can visually escape its bounds. The sidebar already carries `lg:h-full`; keep both columns in sync.

`FieldSvg` uses `aspect-[1000/620] w-full lg:aspect-auto lg:h-full` (plus `land:aspect-auto land:h-full` for a phone held sideways). Below `lg` the SVG takes the world's own shape, so the stacked layout has no empty bands above or below the field. On `lg` it fills its grid cell and has no minimum height, so it can shrink on short desktop viewports. Do not add a `min-h` floor on `lg`: a fixed-height SVG inside a shorter `lg:h-full overflow-hidden` card clips the bottom of the viewBox, where the city skyline renders.

**The field has no sky of its own (4.8.6).** The SVG paints no background rect; the field card is the sky, and `App` sets the card's `backgroundColor` from `dayFactor(runtimeMs)` (night is the plain panel tone, noon slightly lighter). The ground path runs past the world box on both sides and fades out below it, and the horizon line fades at both ends, so a letterboxed field shows no edge. Keep full-world backdrop rects out of the SVG: any opaque or tinted `WORLD_W` x `WORLD_H` rect brings the hard box back.

## Viewport Sizing — `100dvh` Only

Viewport sizing uses `100dvh` (dynamic viewport height), not `100svh` or `100vh`. iPadOS Safari misreports `svh` when the URL bar is visible, returning roughly the full-screen height and causing absolute-positioned footers inside `overflow-hidden` containers to clip below the visible viewport. `dvh` adjusts as browser chrome shows/hides and is supported on Safari 15.4+ (all shipping iPadOS today). Do not reintroduce `100svh` or `100vh` for the app shell without testing on iPadOS landscape with the URL bar visible.

## Field Card Footer (Primary HUD)

The field card footer is the primary HUD surface — especially on mobile where the sidebar sits below the fold. When adding any new live indicator (upgrade status, stat pill, event chip, alert badge), default to placing it **inside the field card footer on mobile**.

Mobile footer order, top to bottom: active events bar (`EventChip`s) → `FieldStatsStrip` → `UpgradeIndicatorRail`.

On `lg` desktop layouts, the upgrade rail leaves the footer and renders as an absolutely-positioned overlay in the otherwise-unused top-right chrome band above the resource bar, with downward-opening tooltips. The footer overlay contains the active-events row plus the stats strip. The events row is always rendered — "No ongoing events" placeholder when idle — so footer height is stable and the canvas never resizes when events start or end. The SVG wrapper uses a fixed `lg:mb-[83px]` / `mb-[124px]` inset.

Achievement badges live inside the field card, below the field toolbar, so they don't consume outer layout height. The achievement ribbon renders newest unlocks first by reversing the unlocked id list at render time, so fresh badges appear on the left edge. Each badge is its own button that opens `AchievementsModal`, switches to the matching category, scrolls the row into view, focuses it, and plays a brief pulsing cyan highlight (animation in `src/index.css`, disabled under `prefers-reduced-motion`).

Only push UI into the sidebar when the information is dense, multi-line, or rarely glanced at.

## Touch Targets (Coarse Pointer)

The field is played on iPad, where the `viewBox` WORLD_W=1000 renders to ~600px (world→screen scale ≈ 0.6), so a world-space hit radius `r` becomes `r*0.6` px on screen. Small transparent hit-circles that feel fine with a mouse fall well under the 44px touch minimum.

- **`useCoarsePointer` (`src/hooks/useCoarsePointer.ts`)** is the signal for touch-target sizing: `(hover: none) and (pointer: coarse)` at **any** width (unlike `useLowFxMode`, which also requires `lg`). Use it to enlarge invisible hit-halos on touch while keeping desktop precise. Presentation/input only — never branch game/sim logic on it.
- **Field hit-halo radii (`FieldSvg.tsx`)** are gated on `useCoarsePointer`: worker `18→28`, tourist `16→26`, lost-drone `22→30`, resource node `size+10 → size+22`, enemy `style.radius+12 → style.radius+24` (corruptor corpse `24→34`). Desktop (fine pointer) keeps the smaller values.
- **Live enemies** normally rely on their visible geometry for clicks (no transparent halo). On coarse pointers only, they also get an enlarged transparent hit-halo (`showEnemyHit = corpseInteractive || (inspectInteractive && coarsePointer)`), so desktop click precision is unchanged. Enlarging changes ONLY the invisible hit-circle — never entity visuals, collision, or movement.
- **`touch-action: manipulation`** is set app-wide on `button` (index.css) and on the field `<svg>` (`touch-manipulation` utility) to kill the iOS ~300ms tap delay and double-tap-zoom hijack. The field `<svg>` also carries `select-none` so drags don't select. `manipulation` still permits pan/scroll.
- **Sidebar / HUD controls** carry `min-h-[36px]`–`min-h-[44px]` finger targets (Buy button, per-tile Auto toggle, master All/None/Custom, Idle Mode toggle, `FieldPopover` action buttons). The Autobuy master group is spaced (`gap-2.5`) so mis-taps between Idle Mode and the master switch are less likely. Keep the visual tone; only the tap area grew.

## Tooltip Conventions

**Tooltip positioning — use `position: fixed` with a viewport-anchor ref.** Do NOT use `absolute bottom-full` on tooltips inside the footer. The footer rows use `overflow-x-auto` for scroll-on-narrow-screens; CSS's overflow interaction rule makes `overflow-y` effectively clipped on those rows, which silently clips any upward `absolute` tooltip (only the arrow shows).

Established pattern: attach a `useRef<HTMLButtonElement>` to the anchor button; on `open` run `useLayoutEffect` to read `getBoundingClientRect()`; store viewport coordinates in state; render the tooltip with fixed positioning. Reference implementations: `FieldStatsStrip` (centered, above), `EventChip` (left-aligned, above), `UpgradeIndicatorRail` (above in the mobile footer, below in the desktop top chrome).

**Tap-to-open on touch (`useTooltip`).** Hover-only tooltips are invisible on touch. `useTooltip` opens on `hover || focus || tapped`: a `pointerdown` with `pointerType` `touch`/`pen` (pure `isTapPointer` helper) toggles a latched `tapped` state, and while latched a document `pointerdown` listener closes it on any outside tap. Mouse is unaffected — it never sets `tapped`, so the hover path (and hover-leave close) stays clean. Every `useTooltip` consumer gets this for free via the spread `triggerProps` (now including `onPointerDown`).

### Inspect Popovers (`FieldPopover`)

4.0 inspect popovers use the **same fixed-position rule** because they sit over the `overflow-hidden` field card — an `absolute` panel would clip. `src/components/FieldPopover.tsx` anchors to the originating click's viewport coordinates (a mouse click carries `clientX/Y`; a keyboard Enter/Space activation falls back to the target's on-screen centre), then a `useLayoutEffect` measures the panel and clamps it into the viewport (flips left / above at an edge). **One popover is open at a time** — `App.tsx` owns the single open/closed state, and a full-viewport catch layer closes it on any outside click. The three variants: worker (task, **target node + one-line "why" reason (4.x)**, HP bar, speed/fear chips, "Send home"), city (hp / regen / last-hostile / energy factor, read-only), enemy (kind, hp, shield, threat, cloak, "Mark priority"). Live entity data is read from the throttled `game`/`derived` snapshot by id, so a unit that dies while inspected renders a "no longer on the field" state instead of stale numbers. Click routing lives in `FieldSvg` (`onWorkerInspect` / `onEnemyInspect` / `onCityInspect` open popovers; `onNodeClick` stays a direct worker nudge — nodes never open a popover).

**Worker "why" (4.x).** The worker variant surfaces the worker's current target (`${node.kind} node #${id}`, or "Home pad" under a forced-home command) plus a short plain-English reason from `describeWorkerReason(agent)` in `interactions.ts` — a pure read of agent locals the sim already computes (`corrupted` → "void-infested", `disabledTicks` → "disabled", `rebootTicks` → "rebooting", `evadeTicks` → "fleeing", home command → "returning home", `corruptingTicks` → "under corruption", node nudge → "tasked by you", `spookedTicks` → "avoiding a threat lane"). Priority mirrors the sim's dominance order (offline/fleeing beats a standing command beats a passive spook); an ordinary worker returns `null` and the row is omitted. No sim change.

**Honest "Mark priority" (4.x).** The enemy variant greys its "Mark priority" button out and relabels it "No weapon can hit this" when `canWeaponActOnEnemy(game, enemy.id)` is false (cloaked / out of every weapon's range / pre-any-weapon), so a mark that would silently no-op is reported instead. See [defenses.md § Defense priority marks](defenses.md).

**No-op interaction cues (4.x).** The `suggestWorkerToNode` / `suggestWorkerHome` / `suggestDefensePriority` helpers each return a boolean; `App.tsx` now consumes it and, on a `false` (no eligible worker to reroute/recall, or the enemy already died), writes a short `appendLog(..., "system")` activity-log line ("No free worker to reroute there.", "That worker can't be recalled right now.", "Target lost — nothing to mark.") so a no-op reads as a stated reason instead of a dead button. These UI-driven logs never touch the sim/trace.

- **Stacking**: use `z-50` on fixed tooltips (not `z-30`). Modals at `z-50` are fine — when both are open the modal's backdrop captures pointer events so the tooltip is a non-issue.
- **`pointer-events-none`** on fixed tooltips — prevents the tooltip from interfering with hover-leave detection on the button underneath when the cursor drifts upward.
- **Focus and hover parity**: every tooltip must open on both hover and keyboard focus. Use local `useState` for `hovered` and `focused` and OR them together.
- **Accessibility**: tooltip buttons need `aria-describedby` (pointing to the tooltip id) and an `aria-label` summarizing label + value. Tooltips use `role="tooltip"`.

## Indicator Conventions

- **Mobile first**: on small screens, hide text labels and keep icon + value + a tone-coloured dot. Use `hidden md:inline` for labels. Icons must be distinctive — do not share the same icon across semantically different indicators.
- **Tone colour is meaning**: each indicator's colour must encode state, not just decoration. Use the existing tone vocabulary (`calm` cyan, `warn` amber, `danger` rose, `ready` emerald, `toxic` fuchsia) and extend it deliberately if a new category is genuinely needed.
- **Visibility rules must match the sidebar**: if a piece of state is gated by tier or by a stat threshold in the sidebar, the field-card indicator for it must use the same gate. `UpgradeIndicatorRail` is the reference implementation — it mirrors the sidebar's upgrade filter exactly.

`FieldStatsStrip` pill tones derive from integrity thresholds, `hostilePressure`, `corruptionPressure`, `progression.recoveryMode`, and tier. The corruption pill shows a single combined count (corruptors + infected nodes) to stay compact.

`EventChip` is `shrink-0` + `whitespace-nowrap` so crowded event lanes scroll horizontally instead of collapsing labels into multi-line pills. Hover or focus reveals a tooltip with the event name, rarity label (`common` / `uncommon` / `rare` / `legendary`, derived from `EventDef.weight`: ≥0.7 common, ≥0.4 uncommon, ≥0.15 rare, <0.15 legendary), flavor text, and per-effect list. Timed events keep visible countdowns; one-shot cards omit the timer and fade by remaining HUD linger. Inspected cards dim the leading marker dot; clicks produce a small local ripple at that dot.

`UpgradeIndicatorRail` shows one glowing dot per currently-visible upgrade. Category colour (yield / defense / support / elite) is centralized in a `UPGRADE_CATEGORY` map inside the component. Glow intensity scales with level (capped at 5). Affordability drives a pulsing outer ring.

## Coarse-Pointer Desktop FX Budget

`useLowFxMode` is a presentation-only guardrail for `lg` coarse-pointer desktop layouts, especially iPadOS landscape Safari. `Background.tsx`, `EventBackdrop.tsx`, and `FieldSvg.tsx` already use it to preserve the same overall look while dropping the most compositor-heavy continuous effects.

- Treat `useLowFxMode` as a **render-budget fallback only**. Never branch gameplay, save data, or simulation logic on it.
- Any new full-screen ambient animation, large blur wash, particle loop, or SVG filter added to the background / event backdrop / field-label surfaces must either simplify or disable under `useLowFxMode`.
- Do not flatten the surface into "no effect". Keep a static gradient / glow version so the visual identity remains intact even when motion is reduced for performance.

The 4.0 click-acknowledge pulse follows this budget: clicking a node / live enemy / city core stamps a brief tick-driven ring (`FieldSvg.tsx` local `clickPulse` state, faded via `elapsedTicks`, no timers). Under `useLowFxMode` it renders a single static ring instead of the expanding animation — simplified, not removed.

The 4.1.0 **worker "tasked" indicator** follows the same budget: while a worker carries an active `kind: "node"` suggestion (`agent.suggestedTarget`), `FieldSvg.tsx` draws a subtle cyan lead line from the worker to the suggested node plus a marker ring on the node. The ring pulses (tick-driven `sin`) only at full FX; under `useLowFxMode` it renders a static ring. Presence of the marker (whose node still exists) is the proxy for "active" — the sim clears it on arrival / expiry / node-gone.

The 4.x **marked-enemy priority ring** follows the same budget: any enemy carrying an unexpired defense-priority mark (`isPriorityMarked`) gets a persistent **amber** (`warn` tone) dashed ring drawn in `FieldSvg.tsx`. It is a **separate overlay map** (keyed `mark-${enemy.id}`) placed _before_ the enemy-body map, so the ring sits beneath the bodies and never occludes the threat/shield rings, and it carries `pointerEvents: none` so it never intercepts a touch hit-halo tap. It **coexists independently** with the cyan worker→node lead line (a different entity layer, drawn in the agents section) and the touch hit-halos (inside each enemy `<g>`). The ring pulses (tick-driven `sin`) and adds a faint fill glow only at full FX; under `reduceFx` it collapses to a single static dashed stroke (no pulse, no fill). A marked cloaked enemy dims the ring to 0.35 opacity. The mark's lifetime (`PRIORITY_MARK.expiryTicks`) is the "active" proxy — the sim prunes expired marks, so the ring vanishes on expiry.

The 4.3.0 **press-and-hold lead marker** follows the same budget: while `game.leadPoint` is set, `FieldSvg.tsx` draws a cyan **lead ring + center dot** at the held point (a `pointerEvents: none` overlay near the `clickPulse` layer, same hue as the worker→node lead line). Full FX adds a faint dashed **falloff ring** (radius `WORKER_LEAD.falloffRadius`), faint **pull lines** from each currently-led worker (active, alive, non-corrupted, non-rebooting, **non-evading**), and a gentle tick-driven pulse; under `reduceFx` it collapses to the static solid ring + dot (simplify, don't remove). It coexists with the 4.1 cyan worker→node lead line, the 4.x amber marked-enemy ring, and the touch hit-halos — all independent layers.

**Press-and-hold drag-to-lead gesture (4.3.0).** The field `<svg>` carries pointer handlers (`onPointerDown/Move/Up/Cancel`, `onLostPointerCapture`, `onClickCapture`) that implement tap-vs-drag disambiguation without stealing taps. A press promotes to **lead mode** only once it clears the tap threshold — held `LEAD_GESTURE.holdMs` (150) **or** moved `LEAD_GESTURE.moveThresholdPx` (8 screen px) — decided by the pure `shouldEnterLeadMode` helper in `lib/leadGesture.ts` (unit-tested, no DOM). Below the threshold the press stays a plain tap and the existing entity `onClick` handlers (node suggest / inspect) fire unchanged; a **completed** lead gesture sets `swallowClickRef` so `onClickCapture` eats exactly one trailing click (release never also fires a tap). Pointer→world coords go through the SVG's `getScreenCTM().inverse()` (handles viewBox scale + letterboxing). On promote it `setPointerCapture`s so the drag tracks off-target. App wires `onLeadStart` / `onLeadMove` / `onLeadEnd` → `setLeadPoint` / `clearLeadPoint` via `mutateGame`; the handlers no-op when App supplies no lead callbacks. Sim-side movement bias + neutrality live in [workers.md](workers.md) §Press-and-hold Lead.

### Per-frame field smoothing (4.6.0)

The sim ticks every 33 ms, so a field that only redraws on a tick moves in 30 steps a second no matter how fast the display is. `useGameLoop(initial, speed, smoothField)` now also publishes the field through `fieldStore` on every animation frame: `interpolateField(prevTick, currentTick, alpha)` from `src/lib/interpolateField.ts` blends the positions of agents, enemies, scouts, sentinels, the tourist, the lost drone and the heads of homing missiles, and passes everything else through as the current tick, plus `timers.frame` (the frame's instant as a fractional tick, the animation clock for enemy sprites, see [enemies.md](enemies.md#animation-clock)). `FieldSvg` subscribes to `fieldStore` (so a frame between ticks re-renders the field only, not `App`); every other consumer keeps reading `game`, which is always the real tick. A jump of more than 40 world units in one tick (respawn, blink) snaps. The blend is render-only and never reaches the sim, the save or the trace.

`App.tsx` passes `smoothField = !lowFxMode`, so coarse-pointer desktop layouts keep the tick-rate field and their existing render budget. The admin-mode FPS readout (`FpsOverlay`, top-left while the admin panel is open) is the instrument for checking the result on a given machine.

### `prefers-reduced-motion`

`FieldSvg.tsx` reads `useReducedMotion()` (framer-motion, same as `Background.tsx`) and folds it into the FX gate two ways:

- **`reduceFx = lowFxMode || prefersReducedMotion`** replaces `lowFxMode` at the continuous-motion FX gates already documented above (tasked-node ring pulse, click-acknowledge pulse) so reduced-motion users get the same static fallbacks. `reduceFx` is a superset of `lowFxMode`, so iPad (already low-FX) behaviour is unchanged — this only _adds_ the reduced-motion case.
- **Un-budgeted continuous motions** that were not previously `lowFxMode`-gated (worker/scout bob, corruption shake, resource-node glow pulse) are zeroed/flattened on `prefersReducedMotion` **only** (not `reduceFx`), so their iPad look is preserved while reduced-motion users get a still field. Follow this split when adding new continuous field motion: gate documented FX-budget effects on `reduceFx`, and zero any always-on sine/bob/shake on `prefersReducedMotion`.

## Next Goal Line (Sidebar)

One row in the upgrade card, between the defender tiles and the upgrade tiles: `NEXT  Tier 2 Skirmish unlocks Shield Grid  41%` over a thin bar. It reuses the label + value + `Progress` pattern of the Threat / Defense Balance row, so it adds no new component. The text comes from `nextGoal(game, derived)` in `src/game/nextGoal.ts`, a pure function:

- While any upgrade is still tier-gated, the goal is the lowest `minTier` above the current tier. It names the first two upgrades that tier opens (the hover text lists all of them) and the bar is the director score's progress from the current tier to that one.
- Once every gate is open, the goal is prestige. The bar is the scarcer of gold / `PRESTIGE.goldGate` and gems / `PRESTIGE.gemsGate`, and the text names what is in the way: Autobuy off, the bank, too many hostiles, or corrupted nodes.

- 4.20.2: a worker that is paid for (upgrade level 3 or 6) but still waits on the sector level (6 or 22; the first gate was 10 before 4.21.0) is a second candidate: `Sector 6 sends out your second miner`, bar measured from the previous slot gate. It takes the line only while its percentage is higher than the tier or prestige goal's, so the row always shows the closer of the two. Two waiting kinds are both named, three read as "crew". The kind to upgrade mapping is `WORKER_SLOT_UPGRADE` in `subsystems/workers.ts`, shared with `stepWorkerSlots`.

A new kind of goal (an achievement, a turret slot) is a new candidate in that function; the row needs no change. The middle text truncates on narrow screens, so keep titles short.

## Sound Switch (Header)

A text button after New Game and Tour in `HeaderControls` (`App.tsx`): "Sound off" / "Sound on", `aria-pressed`, brighter when on. On phones the words give way to a speaker icon (`VolumeX` / `Volume2`), because the words push the Source link onto a third header row at 375 px and under. See `src/lib/sound.ts` in [architecture.md](architecture.md).

## Ability Controls (`AbilityControl`)

`src/components/AbilityControl.tsx` is the one control for anything the player can fire by hand or leave on Auto: a use button that counts down in seconds while the ability recharges (and can show a `detail`, such as what using it would bring) and an Auto switch beside it. `SmokeControl` and `PulseControl` (both on the field, same corner, the pulse a row below the bomb when both are built) and `TradeControl` (bottom row of the Economy card, shown once the Trade Post is bought) are thin wrappers that supply icon, labels and hover text. A new ability with a cooldown gets a wrapper, not a new button style. The Trade row wraps onto two lines in narrow columns (a phone held sideways) instead of squeezing the button text.

## Idle Mode Status Indicator (Sidebar)

The sidebar "Idle Mode" control (`Sidebar.tsx`, the master autobuy all↔none quick-toggle) reads as a **lit status indicator** when idle mode is active (`game.upgradeAutoMaster === "all"`) and muted text otherwise; it still toggles either way. The active treatment uses the existing `ready` (emerald) tone: emerald text with a filled square pip (an outlined pip when off), no glow. No new colors. The styling and active-state logic are factored into pure, node-test-friendly helpers in `src/components/idleModeButton.ts` (`isIdleModeActive`, `idleModeButtonClass`, `idleModeDotClass`) so the tone-tracks-state contract is unit-tested without a DOM render.
