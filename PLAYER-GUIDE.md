# Nexus Drift - Player Guide

A no-spoilers guide to playing Nexus Drift: what the game is, how the loop
works, and how you steer your colony. If you've ever tapped something and
wondered whether it did anything, read **Guiding your colony** below.

## What is Nexus Drift?

Nexus Drift is a sci-fi **colony sim**. You've landed a small autonomous mining
colony on a strange sector. Worker drones mine resources on their own, defenses
hold off hostiles that crawl out of the Drift, and the colony slowly grows. It
climbs through **tiers** that unlock new workers, weapons and enemies, and
eventually you **prestige** to loop the sector for permanent bonuses.

At heart it's an **idle game**: left alone, the colony mines, fights and grows
by itself. Since the 4.x updates you're also the colony's **operator**, so you
can jump in and make the calls yourself whenever you want, then step back and
let it run.

## The core loop

1. **Workers mine.** Your drones find resource nodes on their own and haul in
   **gold** and **ore** (later gems, energy, flux and cores too).
2. **You spend to grow.** Resources buy **upgrades**: more workers, faster
   mining, stronger weapons, a tougher city core.
3. **Defenses hold the line.** Missile silos open fire at long range, turrets
   cover the perimeter, and scouts hunt corruption before it rots your economy.
4. **Score climbs and tiers unlock.** As the colony develops, its **score**
   rises and pulls you up through **tiers**. Each tier unlocks new upgrades,
   tougher enemies and more of the map's story.
5. **Prestige loops the sector.** Once you're dominant the colony prestiges by
   itself: it resets the run for a permanent bonus and climbs again, faster each
   time. There's no button for it, and it only happens while autobuy is set to
   **All** or **Custom**.

You win by getting stronger. There's no lose screen; a bad wave sets you back
but doesn't end the game.

## Guiding your colony

**The field is interactive, so tap things on it.** Everything you tap gives
visible feedback so you know it worked.

### Your commands are free

Nudging a worker to a node, marking a threat, recalling a worker and herding
crews with a lead-drag all cost **nothing**. Use them as much as you like;
there's no reserve to run dry and no "not enough energy" wall. (An earlier
version charged energy for these and it got in the way, so that's gone.) A
command only fails for an obvious reason: there's no free worker to send, or
the enemy you tried to mark is already gone. **Energy** is still a resource you
mine (and a rare "leech" enemy can drain it); it just isn't spent on clicks.

### Send a worker to a node: tap the node

**Tap (or click) a resource node and the nearest free worker goes to mine
it.** That's a **firm order**. The worker **commits** to the node you picked
and stays on it instead of wandering off to a different vein. A **cyan line**
from the worker to the node means it's on its way, and the line only shows when
the worker is heading there right now.

- **Tap the node again to cancel.** Tapping a node that already has a worker
  ordered to it **calls the order off** and hands the worker back to normal AI.
  You can also hit **Cancel order** on the worker's inspect popover.
- **Amber ring but no line?** The order is registered, but the worker isn't on
  that path at the moment. It's dodging a threat, being lead-dragged, or (for a
  node only a miner will work) still waiting on the right worker. The ring
  turns back into the cyan line once the worker settles onto the node.
- **Orders run out.** If the worker can't reach the node within about 20
  seconds, the order is dropped. Tap the node to order it again.
- **Safety still wins.** An ordered worker still runs from real danger, then
  **comes back to finish the order** once it's clear. If the node turns
  corrupted under a non-miner, the order cancels itself so the worker doesn't
  walk into the rot.
- On a **heavily corrupted node**, the order goes to the nearest **miner**,
  since only miners will work a corrupted node. If no miner is available, the
  tap is refused.
- If nothing happens and the log says "no free worker", every worker is busy
  fleeing or rebooting. Try again in a moment.

### Lead your workers around: press, hold and drag

To herd your crews, **press and hold anywhere on the field, then drag.** A cyan
**lead ring** appears under your finger or cursor and pulls nearby workers
toward it. The closer a worker is, the harder it's pulled, like a magnet. Drag
the ring and your crews follow; **let go and they go back to normal AI.** Works
with a mouse or a finger, and it's good on iPad.

- A **quick tap** still does the normal thing (orders a worker to a node or
  opens an inspect popover). Lead mode only starts once you've **held** for a
  moment or **dragged** a real distance, so taps on touch screens don't turn
  into accidental drags.
- **It can't get stuck.** If the game loses track of your finger (you drag off
  the screen, switch tabs, etc.), the lead lets go by itself, so your crew won't
  sit frozen around a dead spot.
- **Fleeing still wins.** A worker running from a real threat ignores the pull.
  Hurt workers limping home to heal sit it out too.
- Use it to bunch idle crews onto a fresh vein, pull them away from a hot
  corner, or gather everyone for a moment before letting go.
- **Hold as long as you like.** The lead-drag is free and stays until you let
  go. (It used to cost energy and could cut out on you.)

### Inspect or recall a worker: tap the worker

Tap a worker drone to open its **inspect popover**. It shows what the worker is
doing right now, its current target, its cargo and its HP. When something
overrides normal work, a **State** line says what ("tasked by you", "fleeing",
"avoiding a threat lane", "returning home").

- **Send to a node** lets you pick who goes. Tap it, then tap the node you
  want: this worker heads there instead of whichever one is closest. A dashed
  ring marks the worker you picked. Cancel (or Escape) backs out.
- **Send home** is a forced recall. The worker drops what it's doing, heads
  back to the home pad (still dodging threats on the way), and goes back to
  normal work once it gets there. Use it to pull a drone out of a hot zone.
- **Cancel order** only shows when the worker has a node order. It calls off
  the order and returns the worker to normal AI, same as tapping the ordered
  node again.

### Flag a threat: tap the enemy

Tap a hostile to see its type, HP, shield and threat level. Hit
**Mark priority** and your weapons will _focus fire_ on it. A marked enemy
gets an **amber ring** so you can see what you flagged, and the mark applies to
**every** weapon that can reach it: turrets, missile silos and sentinels. It
lasts about 5 seconds; after that you can mark the enemy again.

- If the button is greyed out and reads **"No weapon can hit this,"** the enemy
  is out of range or cloaked from everything you have, so the game won't let
  you mark it.

### Buy upgrades: tap the tiles

Upgrade tiles in the sidebar are clickable whenever you can afford them. Each
tile's tooltip explains any gate or shortfall ("needs Tier 2", "need 40 more
ore"). Early on, put money into miners and mining depth so your economy
snowballs.

- A few high-value upgrades (**Reactor, Scout Arsenal, Missile Launcher**) also
  cost **gems** on top of gold, and their tiles say "(costs gems)". Gems pile up
  fast from mining, so these won't hold you back for long.

### Hands-off? Turn on Idle Mode

Each upgrade has an **Auto** toggle, and the **Idle Mode** switch flips
_everything_ to autobuy at once. While it's on it glows as a lit status
indicator, and the colony buys, mines and fights on its own, the classic idle
experience. Turn it off any time to take the controls back. You can play fully
manual, fully idle, or anywhere in between.

## The Field Archive (lore + secrets)

Tap the **archive** button in the header to open the **Field Archive**, the
in-game codex. It catalogs every worker, enemy, resource, defense and event,
and it hides a **deeper story**: the truth about the Nexus buried under your
colony, the Drift that spawns the hostiles, and what prestige's loop really is.

Many entries start **redacted** and unlock as you play: surviving long runs,
hitting milestones, discovering every enemy type, and finding a handful of
well-hidden **easter eggs**. Play long and watch the classified files fill in.
(Reading the in-game patch notes might unlock one of them.)

## Quick tips

- **Early game:** put everything into miners and mining depth first so the
  economy snowballs.
- **See a cyan line?** A worker is on its way to the node you picked. An
  **amber ring on a node** means the order is registered but no worker can reach
  it yet (after about 20 seconds it's dropped). An **amber ring on an enemy** means
  it's marked for focus fire.
- **On a tablet or phone:** it's tuned for touch, with bigger tap targets,
  tap-to-open tooltips and no accidental zoom. It plays fine on iPad.
- **Stuck or overwhelmed?** Turn on Idle Mode, watch for a while, and learn the
  rhythm before you take the wheel again.

Good luck out there. The drift remembers.
