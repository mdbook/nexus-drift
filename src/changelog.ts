import packageJson from "../package.json";

export const CURRENT_VERSION = packageJson.version;

type ChangelogSection = {
  title: string;
  items: string[];
};

export type ChangelogEntry = {
  version: string;
  badge: string;
  summary: string;
  sections: ChangelogSection[];
};

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "4.30.6",
    badge: "Straight Answers",
    summary: "The player guide and the in-game texts say what the game really does.",
    sections: [
      {
        title: "Guide",
        items: [
          "The player guide now says that a worker order is dropped after about 20 seconds and a priority mark ends after about 5.",
          "The feature list has the right Void Warden window (about 7 seconds), all nine sound cues and the haptics switch.",
        ],
      },
      {
        title: "Look",
        items: [
          "Tooltips, events and log messages are worded a little more plainly. No gameplay changes.",
          "The link preview uses the public GitHub Pages address, and screen readers hear the right name for the Source link.",
        ],
      },
    ],
  },
  {
    version: "4.30.5",
    badge: "Safe Saves",
    summary: "Your save is much harder to lose.",
    sections: [
      {
        title: "Saves",
        items: [
          "An old tab can no longer overwrite a newer save or undo a New Game. It stops saving and tells you.",
          "A save that cannot be loaded is kept as a backup copy in your browser before a new game starts, and you get a message.",
          "A save from a newer version of the game is left alone.",
        ],
      },
    ],
  },
  {
    version: "4.30.3",
    badge: "Live",
    summary: "The new screenshots from 4.30.2 go out to the main site.",
    sections: [
      {
        title: "Release",
        items: [
          "No gameplay changes from 4.30.2. This version number marks the move from beta to the main site.",
        ],
      },
    ],
  },
  {
    version: "4.30.2",
    badge: "Fresh Shots",
    summary: "The screenshots finally match the game you are looking at.",
    sections: [
      {
        title: "Look",
        items: [
          "The link preview card (the picture that shows up when you share the game in a chat) now shows the current look instead of a very old one.",
          "The README screenshot was retaken from the current game as well. No gameplay changes.",
        ],
      },
    ],
  },
  {
    version: "4.30.1",
    badge: "Live",
    summary: "Everything from 4.6.0 through 4.30.0 goes out to the main site.",
    sections: [
      {
        title: "Release",
        items: [
          "No gameplay changes from 4.30.0. This version number marks the move from beta to the main site.",
        ],
      },
    ],
  },
  {
    version: "4.30.0",
    badge: "Clean Lines",
    summary: "A calmer, flatter HUD, the runner takes to the air, and phantoms get smarter about hiding.",
    sections: [
      {
        title: "Look",
        items: [
          "The HUD drops its pile of pill shapes. Sections, readouts and upgrade tiles sit on thin dividers instead of boxes, and only things you can press keep a rounded shape.",
          "Tabs are underlined, status tags are coloured text, and windows, popups, the tour and tooltips are squared off to match.",
        ],
      },
      {
        title: "Workers",
        items: [
          "The runner is now a flying quad: a cargo chassis on four thruster pods. It leans into turns, burns harder when it sprints and hovers at a node while its clamp arm grabs a piece.",
        ],
      },
      {
        title: "Enemies",
        items: [
          "Phantoms pick their moment instead of blinking on a timer. They stay in sight while they close in, then fade out when they get shot or reach a worker, slip behind it and come back about 2 s later. After that they need a few seconds before they can vanish again.",
        ],
      },
    ],
  },
  {
    version: "4.29.0",
    badge: "Plated",
    summary: "Sappers fight their way past turrets instead of melting at the edge of range.",
    sections: [
      {
        title: "Enemies",
        items: [
          "Sappers now break into their dash the moment a turret has them in range, instead of creeping in slowly.",
          "Sappers carry armor plating and shrug off most of each turret shot. In a long game about 1 in 7 now gets through, up from 1 in 9. Scouts and sentinels are the real counter.",
        ],
      },
      {
        title: "Defenses",
        items: ["Fixed turrets and scouts wasting shots on enemies that were already dead."],
      },
    ],
  },
  {
    version: "4.28.0",
    badge: "Push Through",
    summary:
      "Workers calm down properly, break out when boxed in, and hidden enemies stop leaking into the HUD.",
    sections: [
      {
        title: "Workers",
        items: [
          "Fixed a bug where workers never calmed down. Every worker ran at full panic all the time, so they sprinted and bunched up at the first sign of trouble.",
          "A worker surrounded by enemies now picks the widest gap and pushes through it, taking a hit or two, instead of running in circles.",
        ],
      },
      {
        title: "Cloaked enemies",
        items: [
          "Hidden enemies no longer count in the combat readout or light up the Smoke and Nexus Pulse buttons.",
          "Wrecks still fading out no longer hold back the prestige check or the next-goal line.",
          "Shock Prod sparks no longer draw on an enemy you cannot see.",
        ],
      },
      {
        title: "Field Archive",
        items: [
          "Resource entries show the new node art instead of the old circles.",
          "All the Archive text got a rewrite to read more like a person wrote it.",
        ],
      },
      {
        title: "Fixes",
        items: ["Opening the inspect card on a worker or enemy no longer causes a stutter."],
      },
    ],
  },
  {
    version: "4.27.0",
    badge: "Good Clicks",
    summary: "Upgrade cards are easier to read, and every tap now shows that it landed.",
    sections: [
      {
        title: "Upgrade cards",
        items: [
          "Prices are resource icons in their own colours instead of letters. The part you cannot pay yet is dimmed.",
          "BUY is a solid button. A wait is a clock, the time left and a thin bar of how much you have saved, so it no longer looks like something to press.",
          "Levels read 'Lv 14', numbers keep their width, and the buy buttons in a row line up.",
          "Buttons in the cards are at least 44 px tall on touch screens.",
        ],
      },
      {
        title: "Click feedback",
        items: [
          "Buttons dip and light up while you hold them.",
          "Buying an upgrade flashes its card green, pops the level and drops in the new price.",
          "Tapping a card you cannot afford yet shakes the row and flashes the missing prices red.",
          "Switches pop when they turn on, the autobuy All / None / Custom fill slides across, and ability buttons flash when used.",
          "With reduced motion on, only the colour changes stay.",
        ],
      },
      {
        title: "Haptics",
        items: [
          "On Android phones, buys, switches and refused taps give a short vibration. A switch in the header turns it off. iPhone browsers do not allow vibration, so nothing happens there.",
        ],
      },
    ],
  },
  {
    version: "4.26.0",
    badge: "New Ground",
    summary:
      "The rest of the field gets its new art: resource nodes, the city, shots and the small stuff. Plus a Tar Sprayer fix.",
    sections: [
      {
        title: "Resource nodes",
        items: [
          "Nodes are no longer labelled circles. Ore is a pile of boulders, gold is nuggets in dark rock, gems are a crystal cluster growing out of the rock, and energy is a cracked shell with a live core.",
          "A node shrinks as it is mined: boulders, nuggets and crystals drop out one by one.",
          "The energy core draws in and swells, sends a charge racing down each crack and sparks off the rim. Gold and gems catch the light now and then.",
        ],
      },
      {
        title: "City",
        items: [
          "The skyline keeps its shapes and colours but is built of solid buildings with lit windows instead of see-through outlines. More windows are lit at night.",
        ],
      },
      {
        title: "Shots and small things",
        items: [
          "Turret shots are a slug with a muzzle flash and a spark where it hits.",
          "A zapper's bolt creeps out, writhes across, lands with a bright swell and drains into what it hit.",
          "New pictures for the tourist drone, the lost drone and tar patches.",
          "The wisp's fins float free again and beat more slowly.",
          "The dashed red ring around a scared worker is gone. You can still tell by the way it turns and runs.",
        ],
      },
      {
        title: "Tar Sprayer",
        items: [
          "Fixed: workers sprayed tar at cloaked wardens and phantoms they could not see. They now only spray at an enemy in plain sight.",
          "A worker waits a little longer between patches: 14 seconds at level 1, up from 12.",
        ],
      },
    ],
  },
  {
    version: "4.25.2",
    badge: "True Likeness",
    summary:
      "The Field Archive now shows your workers, defenders and every enemy the way they look on the field.",
    sections: [
      {
        title: "Field Archive",
        items: [
          "The picture on each archive entry was still the old drawing from before the new art. Workers, turrets, scouts, sentinels, silos and all twelve enemies now show the same body you see on the field.",
          "Resource entries keep their current pictures for now.",
        ],
      },
    ],
  },
  {
    version: "4.25.1",
    badge: "Solid Buttons",
    summary: "The Smoke and Pulse buttons no longer let the field show through them.",
    sections: [
      {
        title: "Fix",
        items: [
          "The Smoke and Pulse buttons sit on top of the field and were see-through, so a node behind one ran its name into the button text. They are solid now, and so are their Auto switches.",
          "The Sell button in the Trade Post gets the same solid look so the three match.",
        ],
      },
    ],
  },
  {
    version: "4.25.0",
    badge: "Nexus Pulse",
    summary: "A new ability that finally gives your spare cores and flux something to do.",
    sections: [
      {
        title: "Nexus Pulse",
        items: [
          "New Tier 4 upgrade: the Nexus Pulse. The city sends out a shockwave that hurts every enemy on the field at once and pushes corruption back on every node.",
          "It is paid for in cores and flux only, never gold. Cores used to pile up until your first prestige wiped them, and flux sat at its cap. Now they turn into firepower.",
          "Each pulse takes a share of every enemy's full health, so it keeps its bite as enemies get tougher. Five levels take it from 12% to 28%.",
          "A Pulse button appears on the field next to the Smoke Bomb once you own it. Each use costs 15 cores and 30 flux and it recharges in 30 seconds.",
          "Leave it on Auto and the colony fires it when the field fills up. Auto saves up for the next Pulse level first, then spends only what your other upgrades do not need.",
          "The pulse shows as one ring spreading out from the city.",
        ],
      },
    ],
  },
  {
    version: "4.24.0",
    badge: "New Guard",
    summary: "Your defenses are redrawn to match the new crew, and each one shows what it is doing.",
    sections: [
      {
        title: "Defenses",
        items: [
          "The turret is a twin gun. It swings round to its target and the two barrels kick back one after the other as it fires.",
          "The missile silo is a hatch in the ground. Its corner marks light up as it reloads, the doors open on the next missile, and it vents after a launch.",
          "Missiles are small white rockets with an orange nose, fins, a flame and a puff trail. The one you freeze turns gold.",
          "The scout is a lantern that sweeps a search cone and sends out sonar pings, with a dish circling its rim. When it locks on, the cone narrows and the dish swings to the front.",
          "The sentinel is a big amber gem. Its facets catch the light as it turns, and when it strikes it pulls back, slams forward and settles.",
          "Turrets, silos, scouts and sentinels all turn smoothly to face what they are shooting at or chasing.",
        ],
      },
      {
        title: "Cleaner field",
        items: [
          "The discs behind turrets and scouts are gone. A hit shows as a thin red ring.",
          "A broken turret goes a dull red and stops moving until it is repaired.",
        ],
      },
    ],
  },
  {
    version: "4.23.0",
    badge: "New Crew",
    summary: "The three workers are redrawn as proper machines, and each one shows what it is doing.",
    sections: [
      {
        title: "Workers",
        items: [
          "The miner is a drill rig. It plants its outriggers at a node, spins the drill up and leans into the rock, and chips fly off.",
          "The runner is a four-legged walking machine with bright cyan feet. Its legs step with the ground it covers, and at a node it squats and reaches out with a clamp arm to pull pieces into its cargo bay.",
          "The drone is a saucer. Its rim lights chase round as it flies, and at a node it draws pieces up through a beam.",
          "All three turn to face where they are going, and face their node while they work.",
          "You can see how full a worker is on the worker itself: the bay fills up as it loads.",
          "A sprinting runner, or any worker running from a threat, leans into it and leaves short streaks behind.",
        ],
      },
      {
        title: "Cleaner field",
        items: [
          "The blue disc behind every worker is gone. Workers share one dark blue hull, so they never read as enemies, and the job colour sits on the tool.",
          "A panicking worker shows a thin red ring now, not a pink disc.",
          "Only the drone hovers. Miners and runners stay on the ground.",
        ],
      },
    ],
  },
  {
    version: "4.22.0",
    badge: "New Faces",
    summary: "Every enemy has its own look and its own way of moving. No more circles with antennae.",
    sections: [
      {
        title: "Enemies",
        items: [
          "All twelve kinds are redrawn so you can tell them apart at a glance: the mite is a small dart, the raider a horned shell, the brute a riveted hull, the sapper a spiked mine, the zapper two slim crescents joined by a live arc, and so on.",
          "They turn to face where they are heading, and face their target while they attack.",
          "Each one moves in its own way and shows what it is doing. Zappers pull apart as a bolt charges and clap shut when it fires. A sapper's fuse blinks faster as it closes in. A corruptor hooks onto a node and grows roots into it. A warden wraps itself around the worker it caught, and its tentacles hold on while it corrupts it.",
          "Raiders carry three armour plates down their backs that slide as they walk and bunch up on every bite.",
          "Leeches crawl like a snake, the body following wherever the head has been.",
          "Phantoms break into a cloud of dots when they cloak, and gather back together when they show themselves again.",
          "Enemies flinch when hit and break in two when they die.",
          "Blights finally have their own green look. They used to be drawn as corruptors.",
        ],
      },
      {
        title: "Cleaner field",
        items: [
          "The red disc and the soft glow around every enemy are gone, so a crowded field is easier to read.",
          "Health bars take the colour of the enemy they belong to.",
          "With reduced motion switched on in your system settings, enemies hold still and only move and turn.",
        ],
      },
    ],
  },
  {
    version: "4.21.0",
    badge: "Second Shift",
    summary: "Your second miner, runner and drone show up about half an hour sooner.",
    sections: [
      {
        title: "Balance",
        items: [
          "A second worker needs the upgrade at level 3 and a sector level. That sector level was 10, which takes about an hour to reach, while the upgrade is usually bought in the first ten minutes. It is now sector 6, around the half hour mark.",
          "The third worker still needs upgrade level 6 and sector 22.",
          "Tested over 16 runs: the colony earns, builds and loses workers at the same pace as before, and the first prestige lands at the same time. You simply get company on the field sooner.",
        ],
      },
    ],
  },
  {
    version: "4.20.4",
    badge: "Short Notice",
    summary: "On a phone with little room, pop-up notices are smaller and stop covering the screen.",
    sections: [
      {
        title: "Fix",
        items: [
          "Three notices at once used to fill most of the view on a phone held sideways, or upright with the browser bars showing. There they are now two lines tall instead of three: the label and the name. View archive stays on new enemy notices.",
          "The while you were away notice keeps how long you were gone and what you earned.",
          "Bigger screens are unchanged.",
        ],
      },
    ],
  },
  {
    version: "4.20.3",
    badge: "One at a Time",
    summary: "Coming back with sound on no longer greets your first click with every missed sound at once.",
    sections: [
      {
        title: "Fix",
        items: [
          "A browser keeps a page silent until you click or press a key. If sound was on from an earlier visit, the sounds for everything that happened before that first click were saved up and all played together, much louder than the game is meant to be. Now those are skipped, and you hear only what happens from then on.",
        ],
      },
    ],
  },
  {
    version: "4.20.2",
    badge: "On the Way",
    summary: "The Next line now tells you when a worker you paid for will actually show up.",
    sections: [
      {
        title: "Next goal",
        items: [
          "A second or third worker needs two things: the upgrade level and a sector level (10, then 22). If you have bought the upgrade and the sector level is not there yet, the Next line says so, for example Sector 10 sends out your second miner, with a bar for how close it is.",
          "The line shows whichever is closer, that worker or the next threat tier.",
        ],
      },
    ],
  },
  {
    version: "4.20.1",
    badge: "Clean Kill",
    summary: "An enemy finished off by the Shock Prod no longer gets one last hit in.",
    sections: [
      {
        title: "Fix",
        items: [
          "When a Shock Prod jolt killed an enemy, that enemy still hit the worker on the same beat, or used up the worker's dodge or shield. Now a dead enemy does nothing.",
        ],
      },
    ],
  },
  {
    version: "4.20.0",
    badge: "Soft Spoken",
    summary: "Optional sound: a few quiet cues, off until you turn them on.",
    sections: [
      {
        title: "Sound",
        items: [
          "The game can now make sound. It is off by default: turn it on with Sound beside New Game and Tour (a speaker icon on phones). Your choice is remembered, and a new game keeps it.",
          "Eight short, quiet cues: buying an upgrade, selling a shipment, throwing a Smoke Bomb, an achievement, a new enemy type, a new threat tier, a prestige, and a worker lost.",
          "Things the colony does on its own (autobuy, auto shipments, auto smoke) stay silent, and cues never stack up at fast speeds.",
        ],
      },
    ],
  },
  {
    version: "4.19.0",
    badge: "Fair Trade",
    summary: "A Trade Post sells the ore, gems and energy you are not using for gold.",
    sections: [
      {
        title: "Trade Post",
        items: [
          "New upgrade at Tier 2: the Trade Post. Late in a run ore, gems and energy used to pile up while every upgrade waited on gold. The post sells the spare for gold, one shipment about every 20 seconds.",
          "It only sells what is spare. It keeps back the next level of every upgrade you can buy and the gems a prestige needs, so a shipment never slows an upgrade down.",
          "The Sell button sits in the economy card and shows what the next shipment is worth. Auto beside it sends each shipment for you, and is on by default.",
          "Eight levels, paid in ore and energy. Each level sells at a better price.",
        ],
      },
      {
        title: "What it changes",
        items: [
          "The first 40 minutes play the same. The first prestige comes up to half an hour sooner, and the late game moves about 5% faster.",
        ],
      },
    ],
  },
  {
    version: "4.18.0",
    badge: "Next Stop",
    summary: "A line above the upgrades tells you what unlocks next and how far off it is.",
    sections: [
      {
        title: "Next goal",
        items: [
          "The upgrade panel now shows what the colony is working toward: the next threat tier, the upgrades it opens, and a bar for how close you are. Hover it for the full list.",
          "Once every tier is open it tracks prestige instead, and tells you what is still in the way: Autobuy off, not enough gold or gems, too many hostiles, or corrupted nodes.",
        ],
      },
      {
        title: "Archive corrections",
        items: [
          "Cores are wiped by prestige. The archive said they survive it, in several entries. The game was right, the archive now agrees.",
          "Sappers: the archive said their blast takes out turrets. It only triggers near workers and only hurts workers, and the entry now says so.",
        ],
      },
    ],
  },
  {
    version: "4.17.0",
    badge: "Bite Back",
    summary: "Workers can fight back: the Shock Prod jolts whatever touches them.",
    sections: [
      {
        title: "Shock Prod",
        items: [
          "New upgrade, open from Tier 1 and paid in gems. Every enemy touching a worker takes a jolt, again and again for as long as it stays in contact. You will see yellow sparks fly off it.",
          "The jolt lands even when the enemy's own hit is dodged or soaked by the Pack Shield.",
          "A jolted enemy is called out to your turrets: for the next few seconds, turrets in range shoot it first.",
          "Nothing to press. Each level makes the jolt hit harder, up to level 8.",
        ],
      },
      {
        title: "Balance",
        items: [
          "In test runs about 1 in 3 fewer workers are knocked out in the first 40 minutes. The pace of a run is about the same as before.",
        ],
      },
    ],
  },
  {
    version: "4.16.0",
    badge: "Vanishing Act",
    summary: "A Smoke Bomb you can throw yourself, or leave on Auto.",
    sections: [
      {
        title: "Smoke Bomb",
        items: [
          "New upgrade, open from the very start and paid in energy. It drops a smoke cloud on a worker in trouble. Enemies inside the cloud lose sight of workers: they stop chasing and their hits miss until they walk out or the smoke clears.",
          "Once you own it, a Smoke button sits in the top left corner of the field (bottom left in full screen). Press it and the cloud lands on the worker with the most enemies on it.",
          "The colony has one bomb. After a throw the button counts down the seconds until it is ready again.",
          "Auto, the switch beside the button, throws the bomb for you the moment a worker is about to be hit. It is on by default and shares the same countdown, so turn it off if you want to pick the moment yourself.",
          "Each level makes the smoke last longer and the bomb ready sooner. It tops out at level 5.",
        ],
      },
      {
        title: "Balance",
        items: [
          "In test runs on Auto about 1 in 4 fewer workers are knocked out in the first 40 minutes, most of that in the early game where workers had no gear at all. The pace of a run is about the same as before.",
        ],
      },
    ],
  },
  {
    version: "4.15.0",
    badge: "Room to Run",
    summary: "Chased workers no longer run themselves into the edge of the field.",
    sections: [
      {
        title: "Workers",
        items: [
          "A worker running from an enemy used to head straight away from it and nothing else, so it often ended up pressed against the edge of the field with nowhere left to go. Most knocked out workers went down right there.",
          "Now the edges push back. A fleeing worker that gets close to one turns and runs along it, back toward open ground.",
          "Nothing to buy: every worker does this from the start. Fleeing in the middle of the field is unchanged.",
        ],
      },
      {
        title: "Balance",
        items: [
          "In test runs about 1 in 3 fewer workers are knocked out in the first 40 minutes. The pace of a run is about the same as before.",
        ],
      },
    ],
  },
  {
    version: "4.14.0",
    badge: "Bubble Wrap",
    summary: "Workers carry a bubble that takes a hit for them and shoves the attackers back.",
    sections: [
      {
        title: "Pack Shield",
        items: [
          "New upgrade, open from threat tier 1. Each worker carries a bubble that soaks one whole hit per level, up to 6.",
          "When the bubble takes a hit it pops: everything that was on the worker is shoved back and the worker runs. A thin blue ring shows while the bubble is up, and a brighter ring bursts outward on a pop.",
          "The bubble refills when the worker unloads at its pad, and when a knocked out worker redeploys. A level bought while a worker is out in the field kicks in on its next trip.",
          "A ready dodge is used before the bubble, so the two upgrades stack.",
          "It costs ore and flux. Flux had little to spend on until now.",
        ],
      },
      {
        title: "Workers",
        items: [
          "A worker that is mid-dodge or whose bubble just popped is no longer slowed by the enemies crowding it. Before, an enemy touching a worker kept it slower than the enemy, so dodging a hit rarely got it clear.",
        ],
      },
      {
        title: "Balance",
        items: [
          "In test runs about 1 in 9 fewer workers are knocked out in the first 40 minutes, and about 1 in 5 fewer once the shield is owned. The pace of a run is about the same as before.",
        ],
      },
    ],
  },
  {
    version: "4.13.0",
    badge: "Light on Their Feet",
    summary: "Workers can now slip out of an attack.",
    sections: [
      {
        title: "Dodge Jets",
        items: [
          "New upgrade, open from threat tier 1. When something lands on a worker, the first few hits miss and the worker bolts with a short burst of speed. A white dashed ring shows while it is dodging.",
          "The jets then need a few seconds to recharge. Each level makes the dodge last longer and recharge sooner. It tops out at level 8.",
          "A worker with a full pack recharges faster, so the ones carrying the most are the hardest to catch.",
          "It costs ore and gems, no gold, and works on its own like the Tar Sprayer.",
        ],
      },
      {
        title: "Balance",
        items: [
          "Dodge levels do not make the enemy waves grow faster, and the pace of a run is about the same as before.",
        ],
      },
    ],
  },
  {
    version: "4.12.0",
    badge: "Sticky Situation",
    summary: "Workers can now slow down whatever is chasing them.",
    sections: [
      {
        title: "Tar Sprayer",
        items: [
          "New upgrade, open from threat tier 1. A worker that has to run drops a patch of tar, and enemies that cross it slow right down for a few seconds.",
          "Each level makes the tar stickier and lets each worker drop it more often. It tops out at level 8.",
          "It costs ore and energy, the two resources that tend to pile up, and no gold.",
          "It works on its own, so it helps the same whether you are playing or leaving the colony to run.",
        ],
      },
      {
        title: "Balance",
        items: [
          "Tar levels do not make the enemy waves grow faster. The pace of a run is about the same as before, and the colony takes fewer bad hits in the first hour.",
        ],
      },
    ],
  },
  {
    version: "4.11.0",
    badge: "Heavy Lifting",
    summary: "Workers now carry what they mine and have to bring it home.",
    sections: [
      {
        title: "Hauling",
        items: [
          "Mining fills a worker's pack. When the pack is full the worker walks back to its pad at the base and unloads, and only then do you get the resources.",
          "A small bar under each worker shows how full its pack is, in the colour of what it carries. Tap a worker to see the exact cargo.",
          "A worker that goes down loses what it was carrying. A worker with a good load that has to run tries to run toward home.",
          "About half of your income now comes from these deliveries. The other half still arrives on its own, and that half is what time away pays.",
          "The rate on each resource pill and the wait on each buy button count both halves.",
        ],
      },
      {
        title: "Smarter crews",
        items: [
          "Workers lean toward the resource you are running short of, so a field with little gold on it no longer leaves you starved of gold while ore piles up.",
        ],
      },
      {
        title: "Balance",
        items: [
          "A pack is worth a slice of your income rate, so miner, drill and prestige upgrades raise deliveries the same way they raise automatic income. The pace of a run is about the same as before.",
          "Foundry still adds 5% per level, now to every pack.",
          "The combo now multiplies critical hauls only. A critical haul is a bonus load for the workers that break a node.",
        ],
      },
    ],
  },
  {
    version: "4.10.1",
    badge: "Heads Up",
    summary: "Full screen now shows your resources along the top.",
    sections: [
      {
        title: "Full screen",
        items: [
          "Your resource counts sit in small pills along the top of the full screen field. On a computer they show the rate too.",
          "Notifications sit just under them, on the right.",
        ],
      },
    ],
  },
  {
    version: "4.10.0",
    badge: "Wide Open",
    summary: "Full screen mode: the field takes the whole screen and everything else steps aside.",
    sections: [
      {
        title: "Full screen",
        items: [
          "A new button in the top right corner of the field fills the screen with it. Press it again, or Esc, to come back.",
          "On a computer, a tablet or an Android phone the browser goes full screen too. On an iPhone the field fills the browser window.",
          "Everything still works in there: tap workers, send them to nodes, mark enemies.",
          "Notifications show in the top right corner while the field is full screen.",
          "The world is wide, so a phone held upright gets a hint to turn sideways.",
        ],
      },
      {
        title: "Small phones",
        items: [
          "The smallest upright phones give the combo row to the field, so it is about a third taller. The combo still shows in the stats row.",
          "A small phone held sideways keeps its header on one row: Archive and Source shrink to their icons.",
        ],
      },
    ],
  },
  {
    version: "4.9.0",
    badge: "Pocket Colony",
    summary: "The phone gets its own layout: tabs instead of one long scroll, and a proper sideways mode.",
    sections: [
      {
        title: "Phone",
        items: [
          "No more long page. Four tabs sit along the bottom: Field, Upgrades, Colony and Log. Each one fits the screen and scrolls on its own.",
          "The header is two short rows, and the resource pills stay on top on every tab.",
          "The Upgrades tab shows a count of what you can afford right now.",
          "The field sits at the bottom of its space, so the spare height reads as sky.",
          "Toasts land above the tab bar. The tour switches tabs on its own to show each step.",
          "In a browser with its toolbars showing, the Field tab drops the achievement row and the upgrade icon row so the field keeps its shape. The achievement count moves up beside the combat and corruption badges.",
          "Nothing leaves a gap on the right: five resource pills fill both rows, and the autobuy switch runs the full width.",
        ],
      },
      {
        title: "Sideways",
        items: [
          "Turn the phone and the field takes the left side with a panel beside it. The tabs move to a slim strip on the right edge, and Field becomes Status: combo, events and the live counts.",
          "The layout keeps clear of the notch and the home bar.",
          "The tour card sits beside the field instead of on top of it.",
        ],
      },
      {
        title: "Fixes",
        items: [
          "On a small laptop window the status card in the top right no longer covers the version, beta and source pills.",
          "On a tablet held upright the resource pills sit above the field. They used to end up at the very bottom of the page.",
        ],
      },
    ],
  },
  {
    version: "4.8.6",
    badge: "Open Field",
    summary: "The field stops being a dark box inside its panel, and the screen gets a little denser.",
    sections: [
      {
        title: "Look",
        items: [
          "The field has no black backdrop of its own any more. Nodes, crews and the city sit straight on the panel, the ground runs out to the panel edges, and the dark bar under the field is gone. The day and night shift now tints the whole field panel.",
          "On a phone the field takes the shape of the world, so the empty bands above and below it are gone.",
          "Tighter spacing: slimmer resource pills and stat tiles, smaller gaps in the side panels, a little less page margin.",
          "Upgrade tiles are shorter. The name sits beside its icon, and the buy label stays on one line.",
          "On narrower desktop windows the upgrade list is one column and the economy tiles are two by two, so labels no longer run out of their tiles.",
        ],
      },
      {
        title: "Performance",
        items: ["An upgrade tile redraws only when its own numbers change."],
      },
    ],
  },
  {
    version: "4.8.5",
    badge: "Straight Answers",
    summary: "A read-through of everything the game tells you, fixing the places where it was wrong.",
    sections: [
      {
        title: "Fixes",
        items: [
          "The Full Doctrine achievement can be earned now. It asked for level 5 in every upgrade track, but Sentinel Mech stops at one level per mech, so it was out of reach. Sentinel counts once it is at its cap.",
          "The threat tier readout keeps counting past T5. Late events, enemies and the tier 8 and tier 10 achievements were already tied to the real tier; the display just stopped at 5.",
          "A maxed upgrade no longer shows a price next to its Maxed button.",
        ],
      },
      {
        title: "Wording",
        items: [
          "Archive and tooltip corrections: the turret unlock tier, what prestige resets, what Null Surge does to turrets, what corrupted workers do in an outbreak, what flux pays for, which nodes Ops Bots and Scout Drones work, and how the combo multiplier grows.",
          "Hunter Pack announces rushers, which is what it sends. Corruptors are spelled one way everywhere.",
          'The send chip says "Pick a node", the welcome card points at Autobuy by its real name, and the field archive title fits on a phone.',
        ],
      },
      {
        title: "Look",
        items: ["The achievements progress bar is a solid colour like the other bars."],
      },
    ],
  },
  {
    version: "4.8.4",
    badge: "Standing Still",
    summary:
      "One more frame-rate pass: the parts of the field that stand still stop being redrawn for nothing.",
    sections: [
      {
        title: "Performance",
        items: [
          "Turrets, missile silos and resource nodes are redrawn when the simulation steps, 30 times a second, instead of on every screen frame. On a 120 Hz display that skips three of every four redraws for them, which leaves more of each frame for the things that move.",
        ],
      },
    ],
  },
  {
    version: "4.8.3",
    badge: "Glide",
    summary: "More of the same quiet work: smoother missiles and less redrawing in the side panels.",
    sections: [
      {
        title: "Smoothness",
        items: [
          "Homing missiles now glide between simulation steps like workers and enemies do. They were the fastest thing on the field and still moved in 30 small jumps a second.",
        ],
      },
      {
        title: "Performance",
        items: [
          "The activity log redraws when a new entry arrives or an age label changes, about once a second. It used to redraw every row 8 times a second and was the most expensive part of the sidebar.",
          "Each upgrade icon in the icon row redraws only when its own upgrade changes.",
        ],
      },
      {
        title: "Fixes",
        items: ['Fresh activity log entries read "now" instead of "0s ago".'],
      },
    ],
  },
  {
    version: "4.8.2",
    badge: "Light Work",
    summary:
      "No new features. The game does much less redrawing per frame, which should help it hold a high frame rate on fast displays and stay cooler on laptops and phones.",
    sections: [
      {
        title: "Performance",
        items: [
          "The city skyline is close to half of everything drawn on the field, and it was rebuilt on every frame. It is now built once and reused until the city grows.",
          "Between simulation steps only the field redraws. Before, the whole page rechecked itself on every frame.",
          "The upgrade icon row and the readouts under the field refresh 8 times a second, like the sidebar already did, instead of 30 or more.",
        ],
      },
      {
        title: "Small print",
        items: [
          "City window lights still dim and brighten over the day, and the stage 5 skyline still shifts colour, but both now change in small steps you should not be able to see.",
        ],
      },
    ],
  },
  {
    version: "4.8.1",
    badge: "Fine Print",
    summary:
      "Small corrections. A few bits of in-game text described an older version of the game, and the tour drew one of its outlines too wide.",
    sections: [
      {
        title: "Fixes",
        items: [
          "The Turrets readout and the Defense Turret archive entry said turrets unlock at Tier 3 (Raid). They unlock at Tier 2 (Skirmish), and both now say so.",
          "The Worker Slots archive entry listed the old unlock levels and a flux and cores cost. Slots open at upgrade level 3 with sector level 10, then upgrade level 6 with sector level 22, and cost extra gold and ore.",
          "The Focused Beam description showed an internal setting name. It now reads as plain text.",
          "Tour step 3 outlined the whole resource row, empty space included. The outline now hugs the resource pills.",
        ],
      },
    ],
  },
  {
    version: "4.8.0",
    badge: "Quick Start",
    summary:
      "The first twenty minutes move about twice as fast. Gold comes in quicker, ore finally has something to buy, and Tier 1 arrives in about a quarter of an hour instead of close to forty minutes.",
    sections: [
      {
        title: "A faster opening",
        items: [
          "A new colony used to buy about seven upgrades in its first fifteen minutes and then crawl. It now buys about twelve, and keeps buying.",
          "Base gold income is up from 0.18 to 0.45 per second. It is a flat amount, so it matters a lot at the start and very little once your miners are doing the work.",
          "The two worker-slot steps on Auto Miner, Deep Drill and Ops Bot cost much less gold (40 instead of 80, and 120 instead of 500). The ore part of those steps is unchanged.",
          "Tier 1 (raiders, corrupters and the Assault Scout) now shows up around minute 16 with Idle Mode on. Later tiers follow at about the same pace as before, just from that earlier start.",
        ],
      },
      {
        title: "Ore matters now",
        items: [
          "Deep Drill costs 110 gold and 120 ore at level 0, instead of 170 gold. Both parts grow with each level, so the pile of ore that used to sit unused through the first hour now pays for drills.",
        ],
      },
      {
        title: "Fixes",
        items: [
          "The Auto Miner, Deep Drill and Ops Bot descriptions said extra workers unlock at sector 22 and 42 and cost flux and cores. They unlock at sector 10 and 22 and cost gold and ore, and the text now says so.",
          "On phones the All / None / Custom autobuy switch ran past the edge of its card. The row now wraps onto its own line.",
        ],
      },
    ],
  },
  {
    version: "4.7.0",
    badge: "Tidy Up",
    summary:
      "Same look, less clutter. You can now pick exactly which worker to send, buy buttons tell you how long the wait is, and there is a short optional tour for new players.",
    sections: [
      {
        title: "Send the worker you want",
        items: [
          "Click a worker and choose Send to a node, then click the node. That worker goes, not just whichever one was closest. A dashed ring marks the worker you picked, and Cancel or Escape backs out.",
          "Clicking a node on its own still sends the nearest free worker, and clicking it again still cancels.",
        ],
      },
      {
        title: "Optional tour",
        items: [
          "The welcome card has a new Take the tour button: six short steps that point at the field, your resources, the upgrades and Idle Mode. It never blocks the game, and you can replay it from Tour next to New Game.",
        ],
      },
      {
        title: "Clearer buying",
        items: [
          "An upgrade you cannot afford yet used to say Queue, which queued nothing. It now shows the wait until your income covers it, like 45 sec or 3 min, or Save up when income alone will not get there.",
          "On desktop, notifications appear over the lower-left of the field instead of on top of the sidebar's buy buttons.",
        ],
      },
      {
        title: "Calmer look",
        items: [
          "Decorative glow and glass blur are gone from the resource pills, notifications and field chrome. Glow that tells you something stays: nodes, enemies, owned upgrades and the lit Idle Mode button.",
          "Purple is now only used where it means something (corruption, rare unlocks and their events). The progress bars, background haze and text selection are blue.",
          "Tighter spacing in the sidebar: the Economy numbers sit on one row and the upgrade tiles are shorter, so more upgrades fit on screen without scrolling.",
          "The Economy panel no longer repeats the four resource rates already shown in the resource row.",
        ],
      },
    ],
  },
  {
    version: "4.6.0",
    badge: "Welcome Back",
    summary:
      "The colony now earns while you are away. Come back to a tab you left in the background, or reopen the game later, and your passive income for that time is waiting.",
    sections: [
      {
        title: "Away progress",
        items: [
          "Leave the tab hidden or closed for more than a minute and you are paid your passive income for the time away, up to 8 hours. A short 'While you were away' note shows what came in.",
          "Only passive income counts. Workers do not mine and nothing attacks while you are gone, so you can never come back to a dead colony.",
        ],
      },
      {
        title: "Smoother motion",
        items: [
          "Workers, raiders, scouts and sentinels used to move in 30 steps a second, whatever your screen could do. The field now redraws every frame and glides them between steps, so a 120 Hz display shows 120 Hz motion.",
          "Admin mode (tap the version badge five times, or press space five times) now shows a small FPS and frame-time readout in the top-left corner.",
        ],
      },
    ],
  },
  {
    version: "4.5.2",
    badge: "Safe Keeping",
    summary:
      "Two fixes that protect your colony. New Game no longer wipes your save on a single click, and closing the tab no longer throws away the last few seconds of play.",
    sections: [
      {
        title: "New Game asks first",
        items: [
          "New Game sits right next to the speed buttons and used to wipe the save the instant you clicked it, with no way back. It now takes two clicks: the first turns the button into 'Wipe save? Click again' for 4 seconds, the second starts the fresh run. Do nothing and it goes back to normal.",
        ],
      },
      {
        title: "Saves when you leave",
        items: [
          "The colony used to save only once every 30 seconds, so closing or reloading the tab could lose up to half a minute, including an upgrade you had just bought. It now also saves the moment the tab is hidden or closed.",
        ],
      },
      {
        title: "Small fixes",
        items: [
          "Mark priority no longer offers to mark an enemy when the only turret in range is broken or disabled. It says 'No weapon can hit this' until the turret is back.",
          "The tourist drone shows a focus ring again when you reach it with the keyboard.",
        ],
      },
    ],
  },
  {
    version: "4.5.1",
    badge: "Free Hands",
    summary:
      "Commanding your workers is FREE now. The 4.4.0 action-energy economy — where dragging to lead, nudging a worker to a node, marking a threat, or sending a worker home all cost energy — fought hands-on play: the action-energy WAS your mined energy, refilled only by mining energy nodes and purging enemies, so dragging workers around (which pulls them off mining) starved the very resource it spent. You'd hit zero, actions would refuse, and the lead-drag marker would flicker as the empty reserve auto-released the hold every tick. All of it is gone: operator actions cost nothing, and a press-and-hold lead stays held until you actually let go — no more flicker, no more 'not enough energy' on a command. Energy is still one of the four mined resources (a leech enemy can still drain it), it just no longer has a player-facing price tag.",
    sections: [
      {
        title: "Operator actions are free",
        items: [
          "Removed the per-action energy cost from every operator command: drag-to-lead, nudge-worker-to-node, mark-threat, and send-home. These now only ever fail for their real reasons (no free worker to reroute, no live enemy to mark, a worker that's fleeing/rebooting) — never for an empty energy reserve. The 'Not enough energy…' cues are gone; the genuine 'No free worker to reroute there' / 'Target lost' / 'can't be recalled' cues stay.",
          "Removed the drag-to-lead energy drain entirely. A held lead no longer bleeds energy and — the fix for the flicker — is no longer auto-released when energy hits 0. The lead is cleared only by your actual pointer-up, so the 'tasked' marker stays put while you hold instead of blinking off and back on every tick.",
          "Energy stays a mined resource (gold / ore / gems / energy) with its nodes, mining, and display intact — only the operator-action spending of it was removed. With no player-facing sink left it can pile up (a leech enemy special still drains it in combat); a future sink can be added if wanted. Gem upgrade costs are unrelated and untouched.",
        ],
      },
      {
        title: "Neutrality preserved",
        items: [
          "All of the removed logic was UI-path only (`state.leadPoint` and the interaction helpers are never written on the headless/sim/replay tick), so this is a strict trace-neutral no-op for a headless run. The decision-trace deep-equal proof and `runHeadless` invariants stay green.",
        ],
      },
    ],
  },
  {
    version: "4.5.0",
    badge: "Firm Orders",
    summary:
      "Reworks how you command workers so it stops being flaky. Clicking a resource node is now a FIRM order, not a soft suggestion: the worker commits to the node you picked and stays committed — no more 'I clicked gold A but it wandered to gold B', and no more flicker between honored and pending as threats drift past. Safety still wins — a worker will still bolt from a real threat and then return to finish the order — and a non-miner still bails if the ordered node turns corrupted under it. Clicking a node a worker is already on now CANCELS the order (or use the new Cancel order button on the worker popover). Press-and-hold to lead your crew got much less twitchy: an ordinary tap no longer trips into a drag, and a lead that loses its release event (tab switch, finger off-screen) can't get stuck dragging your whole crew to a dead spot anymore.",
    sections: [
      {
        title: "Clicking a node is a firm order now",
        items: [
          "`chooseWorkerTarget` (workerTargeting.ts) now COMMITS to a clicked node without re-litigating the path-threat every tick. Previously a live suggestion was only honored while its path stayed under a threat budget, and otherwise the worker silently re-scored onto a different node — that was the 'clicked gold A, worker went to gold B' bug and the honored↔pending flicker. Both are gone: the ordered node is a hard order the worker keeps.",
          "Safety is preserved by the independent evade branch, not by refusing the order: a firmly-ordered worker still flees a lethal threat (movement.ts evade runs first and returns early) and the order persists so it RETURNS to the node after dodging. The one retained safety carve-out is corruption — if the ordered node becomes heavily corrupted under a non-miner (corruption spreads), the order is cancelled and the worker falls back to normal AI rather than walking into it.",
          "The order now clears only once the worker is inside the actual MINING contact radius for that node (computed the same way `stepMining` does), not the old ~26px marker radius that dropped the order ~2px early and let normal AI walk the worker back off before it ever mined.",
        ],
      },
      {
        title: "Cancel / undo + single owner",
        items: [
          "Click a node a worker is already ordered to and the order TOGGLES OFF (worker returns to normal AI) instead of re-stamping and re-charging energy. A cancel costs nothing. The worker inspect popover also gains a 'Cancel order' action while that worker carries a node order.",
          "One owner per node: re-clicking a node (which can pick a different nearest worker) now clears any other worker's stale order on that same node, so you can't end up with two workers cued to one node.",
          "The dotted cyan 'tasked' line stays honest under firm-commit: because the order pins the worker's target even while it's dodging or being lead-dragged, the line now also hides during evade / lead-drag (showing the amber pending ring instead) so it never points at a node the worker is currently moving away from.",
        ],
      },
      {
        title: "Press-and-hold de-twitch + stuck-lead safety",
        items: [
          "Raised the lead-gesture thresholds (`LEAD_GESTURE`: hold 150ms→350ms, move 8px→14px) so an ordinary tap — especially on touch, where a fingerpress jitters a few px and lingers — no longer trips into a lead-drag that swallowed the intended node-order / inspect tap and lurched every worker to your finger.",
          "Added a global safety release: if a press loses its terminating event (a child swallowed the pointerup, the finger left the field, a tab switch or window blur) the lead gesture and its lead point are force-cleared, so your whole crew can no longer get stranded swarming a dead spot while energy drains. Listeners are cleaned up on unmount.",
        ],
      },
      {
        title: "Neutrality preserved",
        items: [
          "All of the above is UI-path only. `Agent.suggestedTarget` and `state.leadPoint` are still written exclusively by the UI helpers, never on the headless/sim/replay tick, so the firm-commit and gesture changes are strict no-ops in a headless run. The decision-trace deep-equal neutrality proof and `runHeadless` invariants stay green.",
        ],
      },
    ],
  },
  {
    version: "4.4.2",
    badge: "Honest Line",
    summary:
      "Makes the dotted 'tasked' lead line tell the truth. Before, clicking a resource node drew the line to it the instant your click registered — even when the simulation then refused to send that worker (say you clicked an ore node but the worker stayed on its gems, or a corrupted node it couldn't safely reach). The line pointed one way while the worker went another. Now the line only ever draws when a worker is actually on its way to the node you clicked. When the order is registered but can't be honored yet, you get a distinct amber 'can't reach that yet' ring on the node instead of a phantom line — and the moment the path clears, the game sends a worker on its own and the ring becomes the real cyan line. Same soft-nudge behavior underneath; the UI just stopped lying.",
    sections: [
      {
        title: "The tasked line only draws a real path",
        items: [
          "`FieldSvg.tsx` now gates the cyan lead line + target ring on `isSuggestionHonored(agent)` — a new pure predicate (src/game/interactions.ts) that is true only when the worker's actual current target (`agent.target`) matches the suggested node. A nudge the sim retains-but-rejects (a non-miner vs. a corrupted node, or a path over the threat budget) no longer draws a line to a node the worker isn't heading to.",
          "New 'can't reach that yet' feedback: while a nudge is stamped but not yet honored, the target node shows a distinct amber, dashed 'pending' ring (no line) so the click still visibly registers without implying a path. When the sim's retained-retry finally sends a worker, the pending ring flips to the solid cyan en-route line automatically. Both cues respect the coarse-pointer FX budget (static rings under reduced motion). The hard-refusal cues (no free worker / not enough energy) are unchanged.",
          "Presentation-honesty fix only: derived entirely from existing state (`agent.target` vs `agent.suggestedTarget`), so no new save field, no schema change, and no change to the worker-targeting sim or its headless/replay decision-trace neutrality.",
        ],
      },
    ],
  },
  {
    version: "4.4.1",
    badge: "Nudge Fix",
    summary:
      "Fixes a worker-nudge bug on corrupted resource nodes. Clicking a heavily-corrupted node (gems corrupt the most, so this bit hardest there) could stamp the 'go here' order on the nearest worker even when that worker was a runner or drone — and the simulation refuses to send a non-miner into a heavily-corrupted node. The result: the dotted 'tasked' line drew to the node while the worker just kept mining where it was, and the small nudge energy was spent for nothing. Now the order only lands on a worker that can actually take the job (a miner for a corrupted node; any worker for a clean one). If none can, the click is politely refused and costs no energy — same as any other action you can't afford. Clean nodes behave exactly as before.",
    sections: [
      {
        title: "Worker nudge lands on an eligible worker",
        items: [
          "`suggestWorkerToNode` (src/game/interactions.ts) now applies the same corruption eligibility the sim uses: a non-miner is skipped as a nudge candidate when the node's corruption exceeds `WORKER_AI.corruptionHardAvoidAbove` (the exact `corruptionBlocked` rule from `workerTargeting.ts`). So the nudge is stamped on the nearest worker that can actually move to the node, not the nearest worker of any kind — killing the phantom 'tasked' lead-line that drew while a runner/drone kept mining its old node.",
          "When no eligible worker exists (a corrupted node with only non-miners nearby), the action returns before charging energy, so the existing 'not enough / can't do that' refusal fires and no energy is silently wasted. Non-corrupted nodes are unchanged — nearest worker of any kind, as before. UI-path only: no change to the headless/replay sim or its decision-trace neutrality.",
        ],
      },
    ],
  },
  {
    version: "4.4.0",
    badge: "Command Energy",
    summary:
      "Your manual operator actions now cost a little energy — nudging a worker, marking a threat, sending one home, and holding a drag-to-lead all draw from your energy reserve. It's tuned generously: normal operating stays net-positive (passive income comfortably outpaces a normal cadence, and you start with a reserve), so you'll only ever hit the wall by spam-clicking. This finally makes energy matter, and gems too — a few key upgrades (Reactor, Scout Arsenal, Missile Launcher) now cost gems, turning two resources that used to just pile up unused into real spends. Idle play is untouched: autobuy and the idle sim cost no energy, and none of it touches the headless/replay determinism.",
    sections: [
      {
        title: "Operator actions cost energy (generously)",
        items: [
          "Nudge / mark / send-home each cost a little energy; drag-to-lead drains slowly while held and auto-releases if you ever bottom out. If you're short, the action is politely refused with a 'not enough energy' cue — no half-spends, never negative. Energy income was raised so a normal operating pace never runs you dry; only rapid spam drains the reserve and rate-limits itself.",
          "Gems get a real sink: Reactor, Scout Arsenal, and Missile Launcher now cost gems alongside their other resources — a meaningful recurring spend (gems still accrue plenty), not a progression gate. Idle Mode / autobuy spend zero energy and are completely unchanged; the Tier-0 progression fix from 4.2.0 is intact.",
        ],
      },
    ],
  },
  {
    version: "4.3.0",
    badge: "Drag to Lead",
    summary:
      "Press-and-hold drag-to-lead: hold anywhere on the field and drag, and your worker crews follow your pointer — a strong, distance-falloff pull that lets you herd the colony around by hand. Release and they hand back to normal AI. Works on touch and mouse; a quick tap still does the old thing (suggest a node / inspect an entity). Fleeing workers still bolt from real threats — the pull never overrides survival — and none of it touches the idle sim: the lead point is UI-only, so the headless/replay path and the decision-trace neutrality proof are byte-unchanged.",
    sections: [
      {
        title: "Press-and-hold to lead your crews",
        items: [
          "Hold on the field past a short threshold (~150ms, or a small drag) and every non-fleeing worker gets a strong continuous pull toward your pointer, falling off with distance so nearby crews respond hardest. Drag to lead them around; release hands them back to the AI. A quick tap below the threshold still routes to the existing suggest-node / inspect handlers, unchanged.",
          "Survival always wins: the lead pull is layered after the flee/evade logic, so a worker dodging a real threat (or rebooting / limping home to heal) ignores the pull. Touch-friendly — a stray second finger can't strand the gesture, and the drag is frame-coalesced so it stays smooth on a big colony.",
        ],
      },
    ],
  },
  {
    version: "4.2.0",
    badge: "Operator Update",
    summary:
      "The biggest fix in this release unsticks the early game: fresh colonies could get permanently pinned at Tier 0 — miners and drills frozen, no tier progress, prestige effectively unreachable — and now they climb. On top of that unblock, this update makes being the operator feel good: your worker nudges respond instantly and show where you sent them, Send-home is a real forced return, priority-marking an enemy now reads clearly and biases every weapon that can hit it, and the whole game is far friendlier to touch and iPad play. A deep Field Archive lore layer with hidden entries and easter eggs rounds it out. All of it is SAVE-SAFE — existing colonies load straight into the healthier economy with no reset.",
    sections: [
      {
        title: "Progression unblocked — the Tier-0 deadlock fix",
        items: [
          "Fresh colonies were getting stuck at Tier 0 forever. The trap: the miner/drill/bot slot-unlock upgrades charged a flux + cores surcharge, but flux and cores only drop from enemies that don't appear until Tier 1 — and the colony couldn't reach Tier 1 without the income those frozen upgrades would have provided. A closed loop: miners and drills hard-frozen at level 2, no tier progress, ore piling up unused. That's fixed — the slot-unlock cost is now paid in gold + ore (earnable from the first tick), so mining scales again and the colony climbs out of Tier 0.",
          "Tiers arrive on a real timeline now: the score-per-tier divisor drops so Tier 1 lands in the first hour instead of never, which in turn opens the enemies that drop flux and cores. Extra worker slots also come earlier (the 2nd and 3rd mining slots were pulled way in), so your crew actually grows. Turrets unlock a tier sooner to meet the first real pressure. Validated over long simulated runs: colonies now reach Tier 5 with a healthy economy on every seed tested, where before they flatlined at Tier 0.",
          "Prestige is reachable again. The gold requirement is cut, and — the real culprit — the auto-prestige enemy-count gate is loosened, since a busy late-game field never actually cleared down to the old threshold. First prestige now fires in a multi-hour window (~5.5 h in testing) instead of being effectively days out of reach.",
          "Fully save-safe: these are balance tunings, not a save-format change, so existing colonies load cleanly and simply recompute onto the healthier curve. No migration, no reset.",
        ],
      },
      {
        title: "Responsive worker suggestions (Fix 1)",
        items: [
          'Root cause fixed: a stamped node nudge used to expire (~120t) long BEFORE the worker\'s slow ~330–690t retarget window came around, so it lapsed unused and felt dead. `movement.ts` now forces an immediate retarget the tick a `kind: "node"` suggestion is set (`agent.suggestedTarget?.kind === "node"` added to the `needsTarget` condition), so the worker heads for the tapped node at once.',
          "The nudge no longer silently expires unused: `WORKER_AI.suggestionExpiryTicks` bumped 120 → 600, and an unsafe path is now a TRANSIENT rejection — the suggestion is retained and retried each retarget until the path clears, the worker arrives (`suggestionArrivalRadius`), the node is gone, or it truly time-expires. The safety filters are unchanged (path-threat / corruption still gate it) and flee/danger still always wins.",
          "Visible feedback: while a worker carries an active node suggestion, `FieldSvg` draws a subtle cyan lead line from the worker to the tasked node plus a marker ring on it, so you SEE the nudge took. Respects the coarse-pointer FX budget — the ring pulses only at full FX, static under `useLowFxMode`.",
        ],
      },
      {
        title: "Forced Send-home (Fix 2)",
        items: [
          '"Send home" (worker inspect popover) is now a real command, not a soft stand-down. `suggestWorkerHome` stamps a PERSISTENT `suggestedTarget: { kind: "home" }`; `movement.ts` routes the worker to its `homeX/homeY` (reusing the recovering-destination pattern) and clears the marker only on arrival within `WORKER_AI.suggestionArrivalRadius`, then normal AI resumes. The worker shows a "Returning" task en route.',
          'It never bypasses survival: the home routing sits after the evade branch, so the worker still flee-dodges real threats on the way home. `chooseWorkerTarget` ignores a `"home"` marker (it only consumes `kind: "node"`) and scores a harmless fall-through node target that the movement-layer home routing overrides. `"home"` is re-added to the `suggestedTarget.kind` union (4.0.1 had removed an inert version) — now with real behavior.',
        ],
      },
      {
        title: "Idle Mode status indicator (Fix 3)",
        items: [
          'The sidebar "Idle Mode" toggle (master autobuy all↔none) now reads as a LIT/glowing status indicator when idle mode is active (`upgradeAutoMaster === "all"`) — a glowing emerald treatment plus a status pip, using the existing `ready` tone — so it reads as "mode: idle / hands-off" rather than just a button. It still toggles. Styling is factored into pure, unit-tested helpers (`idleModeButtonClass` / `idleModeDotClass` / `isIdleModeActive`).',
        ],
      },
      {
        title: "Clearer operator feedback + legibility",
        items: [
          "Marking an enemy priority now shows up: a persistent amber ring is drawn around any priority-marked enemy on the field, so you can see exactly what you flagged. It sits alongside the cyan worker lead-line and the touch hit-halos, and collapses to a static ring when effects are reduced.",
          'Priority marks now reach every weapon that can hit the target, not just turrets — missile silos and sentinels bias toward the marked enemy too. And the mark is honest about it: if no live weapon can actually reach an enemy, the popover greys out the button and says "No weapon can hit this" instead of pretending the mark did something.',
          "Actions that can't do anything now say so. Tapping a node with no eligible worker, or Send-home / Mark-priority when nothing can act, posts a short system cue in the log instead of silently doing nothing.",
          'The worker inspect popover explains itself: it now shows the worker\'s current target plus a one-line reason for what it\'s doing ("fleeing", "spooked", "returning", etc.), so you can tell at a glance why a drone isn\'t mining.',
        ],
      },
      {
        title: "Touch & iPad friendliness",
        items: [
          "Field taps are much easier to land on touch. On coarse pointers (finger/stylus) the invisible hit-targets around workers, nodes, enemies, the tourist and the lost drone grow to roughly a 44px finger target, while desktop click precision is untouched — the entities themselves don't move or change size.",
          "`touch-action: manipulation` across buttons and the field kills the double-tap-zoom and tap delay, and the field no longer text-selects when you drag on it.",
          "Tooltips open on tap on touch/pen (and close when you tap away); mouse hover is unchanged. Sidebar and popover buttons — Buy, per-tile Auto, the All/None/Custom switch, Idle Mode, and the popover actions — are sized up to comfortable finger targets, and the popover closes on Escape and takes focus for keyboard/screen-reader use.",
          "`prefers-reduced-motion` is respected: the documented pulses, worker bob, corruption shake, and node glow settle down for players who ask their device for less motion.",
        ],
      },
      {
        title: "Deep Field Archive lore + easter eggs",
        items: [
          "The Field Archive (the in-game codex) gains a real story layer: a coherent mythology of the Nexus, the Drift, the assimilated first shift, and what prestige's loop really is — woven through World Lore and hidden Classified dossiers.",
          "Twenty-odd new entries unlock purely by playing — surviving long runs, first purge, first core kill, reaching prestige milestones, discovering all twelve enemies, and more. Locked entries show as redacted with a one-line hint until you earn them.",
          "Hidden easter eggs reward the curious: a synthwave protocol, spotting the tourist, recovering the lost drone, catching a drift signal, reading these very patch notes, seeing all twelve enemy types, surviving a corruption outbreak or a four-hour run, and witnessing the rarest events. Unlocks ride existing save signals — no new save data, nothing to migrate.",
        ],
      },
      {
        title: "Trace / neutrality",
        items: [
          "Decision-trace neutrality preserved end to end: `suggestedTarget` (both `node` and `home`) and `priorityMarks` are written ONLY by the UI helpers in `interactions.ts`, never on the headless/replay path, so the new immediate-retarget trigger, home routing, and the wider silo/sentinel mark bias are always inert there. `chooseWorkerTarget`/`chooseFleeDirectionTarget` keep their single `ctx.recordWorkerTarget` emit untouched (no early return, no new rng, no reorder); `trace.test.ts` byte-identical proof and all `runHeadless` invariants stay green.",
        ],
      },
    ],
  },
  {
    version: "4.0.1",
    badge: "Operator Polish",
    summary:
      "Patch: wrap-safe expiry ticks for worker suggestions + priority marks; drop inert send-home marker; doc fix. A cleanup slice over 4.0.0 — no gameplay or balance change. The three new 4.0 nudge expiries (`Agent.suggestedTarget`, `state.priorityMarks`) now store a `createdAt` tick + fixed duration and test expiry through the house `elapsedTicks(now, then)` wrap-safe idiom instead of comparing raw absolute ticks, matching how `city.lastHostileTick` already works. Save-safe: these are transient UI nudges, so both are simply cleared on load rather than field-converted. The deterministic per-tick priority-mark prune and every trace-neutrality / headless invariant are untouched.",
    sections: [
      {
        title: "Wrap-safe nudge expiries",
        items: [
          "`Agent.suggestedTarget` and `state.priorityMarks` entries now carry a `createdAt` tick (was an absolute `expiresAt`); expiry is `elapsedTicks(now, createdAt) >= duration` using the durations already in `balance.ts` (`WORKER_AI.suggestionExpiryTicks`, `PRIORITY_MARK.expiryTicks`). Fixes a benign mis-expiry that could only surface after ~3.9 days of continuous play at the `TICK_WRAP` instant. The per-tick prune in `advanceGame.ts` stays deterministic and keeps its `priorityMarks.length > 0` headless no-op guard; the decision-trace emits and autobuy are untouched.",
          "Migration: `suggestedTarget` and `priorityMarks` are cleared on save-load (`migrateGameState`) rather than converted — they are short-lived nudges that never need to survive a reload, so no data conversion is needed for 4.0.0 saves. Schema stays v13.",
        ],
      },
      {
        title: "Cleanup",
        items: [
          '`suggestWorkerHome` ("Send home") no longer stamps an inert `kind: "home"` `suggestedTarget` marker — `chooseWorkerTarget` only ever consumed `kind: "node"` nudges, so the home object was dead cruft that serialized into saves and was never expiry-cleared. Nulling the worker\'s `target` (AI re-picks) is the whole functional effect and is preserved; `"home"` is dropped from the `suggestedTarget.kind` union.',
          "`FieldPopover` docstring corrected: it reads the live `game`/`derived` snapshot (App.tsx passes the unthrottled state), not the throttled `uiGame`/`uiDerived` the Sidebar / status strip render from.",
        ],
      },
    ],
  },
  {
    version: "4.0.0",
    badge: "You Are The Operator",
    summary:
      'The genre flips: Nexus Drift is no longer a pure watch-it-run idle sim — you are the colony\'s operator. Buy upgrades yourself (each tile is clickable when affordable, with a tone-coded tooltip explaining any gate or shortfall), toggle autobuy per-upgrade or master All / None / Custom, nudge idle workers by clicking resource nodes, flag threats by clicking enemies, and inspect any worker / enemy / the city core through a fixed-position popover. Autobuy stays — as an opt-in fallback — so the classic hands-off experience is one "Idle Mode" tap away. This is a major release for identity reasons (the game changes shape), but it is fully SAVE-SAFE: manual and automatic purchases share one code path (`purchaseUpgrade`) so autobuy is byte-identical to pre-4.0 when master is All, and loaded 3.x saves migrate to master=All (autobuy-everything) with onboarding pre-dismissed — returning players see zero behavioral change, while fresh 4.0 runs start in manual mode. Landed across three phases on one branch (purchase core + autobuy-flag refactor + migration → worker-suggest + defense-priority marks → inspect popovers + onboarding + achievements) so every slice was verifiable in isolation.',
    sections: [
      {
        title: "Manual Purchases + Autobuy Toggles",
        items: [
          "`src/game/purchases.ts` (new) — `purchaseUpgrade(state, key, opts)` is the single shared buy path for BOTH the manual UI and `stepAutobuy`: cost-check, `deductUpgradeCost`, level increment, `stats.spent`, and log line in one place. `purchaseFailReason` powers both the disabled-tile reason and the actual gate so button and buy always agree. `enforceGates: false` on the autobuy paths keeps them byte-identical (they gate upstream).",
          '`GameState.upgradeAutoMaster` ("all" | "none" | "custom") + `upgradeAutoFlags` per-upgrade opt-ins. `stepAutobuy` filters candidates (and the emergency pick) through `isAutoEligible` BEFORE ranking, so the trace\'s candidate list reflects only auto-eligible upgrades. Auto-prestige is suppressed under master=None (a manual player\'s run isn\'t reset for them).',
          "Sidebar upgrade tiles gain a clickable affordable state, an unaffordable tooltip reason, and a per-tile Auto chip; the Automation card header carries the master All / None / Custom switch plus a one-tap Idle Mode toggle (flip to All and walk away).",
        ],
      },
      {
        title: "Soft Worker + Defense Guidance",
        items: [
          "`src/game/interactions.ts` (new) — `suggestWorkerToNode` stamps the nearest eligible worker's `Agent.suggestedTarget`; `chooseWorkerTarget` honors it ONLY while it passes the same path-threat / corruption / flee filters, then clears on arrival / expiry / rejection. It never bypasses safety rules and draws no rng — the decision-trace emit is untouched and byte-neutral.",
          "`suggestDefensePriority` pushes a short-lived `state.priorityMarks` entry that biases turret target-scoring toward that enemy — a pure additive weight that can never make a cloaked / out-of-range / ineligible enemy targetable (§Enemy Target Eligibility). `suggestWorkerHome` (Phase 3) drops a worker's current target with a 60-tick home marker so the AI re-evaluates.",
          "`FieldSvg` click routing: nodes retarget the nearest worker directly; live enemies / workers / the city core open an inspect popover; corpse / tourist / projectile / anomaly achievement clicks still win their ties. A brief tick-driven pulse ring acknowledges node / enemy / city clicks, simplifying (not disappearing) under `useLowFxMode`.",
        ],
      },
      {
        title: "Inspect Popovers, Onboarding + Achievements",
        items: [
          "`src/components/FieldPopover.tsx` (new) — one fixed-position, viewport-clamped popover at a time (it sits over the `overflow-hidden` field card). Worker: task, HP bar, speed/fear chips, Send-home button. City: hp / regen / last-hostile / energy factor, read-only. Enemy: kind, hp, shield, threat, cloak state, Mark-priority button (the only caller of `suggestDefensePriority` now).",
          'First-run onboarding overlay ("Click upgrades to buy. Or flip Auto on and watch."), stored as `state.meta.v4OnboardingSeen`; fresh runs see it once, migrated 3.x saves skip it. Three achievements: `first_manual_purchase` (a real operator buy — never autobuy), `autobuy_off_milestone` (5 continuous minutes with autobuy off), `full_manual_run` (reach tier 3 with master=None).',
          "Save schema stays v13: `upgradeAutoMaster` / `upgradeAutoFlags` / `priorityMarks` land at v13 with the asymmetric migration default (fresh=None, loaded=All), and `Agent.suggestedTarget`, `stats.autobuyOffTicks`, and `state.meta` are additive-within-v13 with defensive `??` backfills.",
        ],
      },
    ],
  },
  {
    version: "3.2.6",
    badge: "Decision Traces",
    summary:
      "Additive tooling, zero gameplay change. Phase 2 of the sim harness adds opt-in decision-trace instrumentation so agents can inspect *why* the sim autobought an upgrade or a worker picked a node. The trace is threaded through `advanceGame(prev, ctx?)` as an optional sink — the production path (`useGameLoop`) passes nothing, so behavior is byte-identical when tracing is off. Proven, not asserted: a fixed-seed run with a collector attached is deep-equal to one without (final `GameState` + `Rng` identical). The sink interface lives in `src/game/trace.ts` and the concrete collector in `src/sim/trace.ts`, keeping the one-way `src/sim → src/game` dependency intact. Enable via `runHeadless({ trace: true })` or `npm run sim -- --trace`; captured records land in `SimRunResult.traces`.",
    sections: [
      {
        title: "Decision Traces",
        items: [
          "`src/game/trace.ts` (new) — sink interface + record types only (`SimTraceCtx`, `AutobuyTraceRecord`, `WorkerTargetTraceRecord`, `SimTraces`). Lives in `src/game` so instrumented sim code can reference the type without a back-edge to the harness.",
          "`src/sim/trace.ts` (new) — `createTraceCollector(): SimTraceCtx & { drain(): SimTraces }` buffers emitted records. The only place harness and trace concretely meet.",
          "`stepAutobuy` emits one `AutobuyTraceRecord` per autobuy tick when a sink is attached — candidate keys/weights, the emergency flag, and the chosen key (null on a no-purchase tick; empty candidate list on an emergency tick, which bypasses the ranking).",
          "`chooseWorkerTarget` / `chooseFleeDirectionTarget` emit one `WorkerTargetTraceRecord` per retarget — per-candidate score plus the `harvestBias`/`fearMod`/`spookedTicks`/`pathThreat`/`corruption` why-fields surfaced (not recomputed) from `scoreWorkerNode`, the chosen node id, and whether sticky retargeting held.",
          "`runHeadless` gains `trace?: boolean` and a `traces?` result field; the CLI gains a `--trace` flag. When off, no sink is created and `advanceGame` runs its byte-identical production path.",
        ],
      },
    ],
  },
  {
    version: "3.2.5",
    badge: "Sim Harness",
    summary:
      "Additive tooling, zero gameplay change. Adds a read-only headless simulation harness under `src/sim/` so agents can run Nexus Drift deterministically off-screen and export state/telemetry at arbitrary ticks for balance analysis. Phase 1 makes NO changes to `src/game/` sim logic — it only observes the existing pure core (`createInitialGameState` + `advanceGame` + `computeDerived`). Run it via `npm run sim -- --seed 42 --ticks 200 --snapshot 50,100,200`; output is JSON of the `DerivedState` metrics (plus optional full `GameState` via `--state`) at each requested tick, byte-identical across runs for a given seed. Export reuses plain `JSON.stringify` + the existing `migrateGameState` reload path — no bespoke serializer. Ships `tsx` (execution route that resolves the `@/` alias) and `@types/node` as devDependencies.",
    sections: [
      {
        title: "Headless Harness",
        items: [
          "`src/sim/runHeadless.ts` — `runHeadless(opts)` runs the seeded sim to tick N, capturing snapshots at `snapshotAt[]` ticks and/or `snapshotEvery`. Requires an explicit seed for determinism; defaults to `derived`-only snapshots with full `state` opt-in (GameState arrays are heavy).",
          "`src/sim/cli.ts` — CLI over Node's stdlib `util.parseArgs` (no yargs/commander). Flags: `--seed`, `--ticks`, `--snapshot <csv>`, `--every <n>`, `--state`, `--out <path>`. Writes the run JSON to a file or stdout.",
          "`npm run sim` script wired via `tsx`, which auto-reads the tsconfig `@/` → `src/` path mapping. Export/reload round-trips through the existing `JSON.stringify` + `migrateGameState` path — the `Rng` serializes as `{ state }` and rehydrates via `Rng.fromState`.",
        ],
      },
    ],
  },
  {
    version: "3.2.4",
    badge: "Tighter Tier Curve",
    summary:
      "Follow-up to 3.2.3's onboarding pass. `PROGRESSION.tiersPerScore` drops from 75 to 60, pulling every score-gated unlock forward by ~20% — scouts (tier 1) and turrets (tier 3) become reachable on a meaningfully shorter timeline, complementing the faster level-up cadence and cheaper early upgrades from 3.2.3. The `LOST_DRONE_SCORE_THRESHOLD = 9 * tiersPerScore` derivation is preserved so the lost-drone gate auto-tracks (was 675, now 540). Enemy `minTier` gates (raider 1, brute 3, sapper 4, leech 5, phantom/zapper 6) are unchanged numerically — but because tiers themselves arrive sooner, enemy variety also unlocks earlier in real-time, so the relative balance between threats and defenses is preserved. Only the calendar moves; player power vs enemy roster at any given tier is identical to before. No save migration — `tiersPerScore` is a constant referenced live by `computeProgressionDirector`, so existing saves recompute their tier on next load.",
    sections: [
      {
        title: "One Constant, Wide Effect",
        items: [
          "`PROGRESSION.tiersPerScore` 75 → 60. Tier 1 lands at score 60 instead of 75; tier 3 at 180 instead of 225; tier 5 at 300 instead of 375. Score itself is unchanged — this is purely a divisor tightening.",
          "Score is computed from `level * 0.22 + prestige * 8 + totalUpgrades * 0.95 + weightedUpgradeScore * 0.9 + cityStage * 3.5 + totalIncome * 0.035`. The weights are untouched so the relative pull of each input on tier-up is preserved.",
        ],
      },
      {
        title: "Auto-Tracked Late-Game Gate",
        items: [
          "`LOST_DRONE_SCORE_THRESHOLD` is defined as `9 * PROGRESSION.tiersPerScore` in `src/game/subsystems/events.ts`, so the lost-drone event gate moves with the constant — was 675, is now 540. The achievement-tier gates (`tier_5`, `tier_8`, `tier_10`) use the same divisor and likewise track automatically.",
        ],
      },
      {
        title: "Why 60 And Not 55",
        items: [
          "The original brainstorm anchored at 55 (-27%). Picked the more conservative 60 (-20%) so this can land alongside the 3.2.3 onboarding buffs without compounding into a runaway tier ramp. If tier-up still feels slow once the 3.2.3 + 3.2.4 combo settles, this can drop further in a follow-up. The constant is a single line in `balance.ts`.",
        ],
      },
      {
        title: "Hotfix — Worker Reboot Ring",
        items: [
          "Fix the HP-charge ring shown around a worker mid-reboot. The ring's `strokeDasharray` was `${hpFrac*c} ${c}` paired with a fixed `+0.25c` `strokeDashoffset` in `FieldSvg.tsx`. Because the gap was a full circumference rather than `(1-hpFrac)*c`, the offset rotated the visible arc instead of just shifting its start point — the ring appeared to begin ~25% behind 12 o'clock and only filled to ~75% of the circle at `hpFrac = 1`.",
          "Replaced with the standard progress-ring composition: a single full-period dash, a shrinking `(1 - hpFrac) * c` offset, and a `rotate(-90 cx cy)` so the arc starts at 12 o'clock and grows cleanly clockwise to a full ring. Visual-only change — no sim, save, or test impact.",
        ],
      },
    ],
  },
  {
    version: "3.2.3",
    badge: "Early-Game Onboarding",
    summary:
      "The opening of a fresh run is much faster. The sector-level XP curve is re-shaped from the old `80 + L*25` linear formula to `30 + L*15 + L^1.7 * 1.4`, dropping the first level threshold by 63% and keeping levels 0–5 roughly 40–60% cheaper while converging with the prior curve by L~21 (the slot-2 unlock) — so the first level-up arrives in ~2 minutes instead of ~5.5, but late-game pacing is unchanged. The threshold formula was also extracted to a single `xpForLevel(level)` helper in `balance.ts` so the level-up gate (`stepEconomy`) and the HUD progress bar (`computeDerived`) cannot drift apart again. Starting resources go from 24 gold / 8 ore to 60 gold / 20 ore, and miner / drill base costs drop from 28 / 220 to 22 / 170 — together this means the very first miner upgrade is affordable on tick 1, so a fresh run has a clickable decision immediately. Upgrade growth factors (1.24, 1.27) are unchanged, so by level 8+ costs are within ~5% of the prior curve. No save schema bump — `state.xp` and `state.level` are unchanged, and existing saves get the new curve applied to whatever level they're already at.",
    sections: [
      {
        title: "Curved Level XP Threshold",
        items: [
          "`xpForLevel(level)` is the new single source of truth, exported from `balance.ts`. Both `stepEconomy` (the actual level-up while-loop) and `computeDerived` (the HUD's `targetXp`) call it. The previous `ECONOMY.levelXpBase` / `ECONOMY.levelXpPerLevel` constants are gone — the curve coefficients live inside the helper instead.",
          "Curve: `Math.floor(30 + level * 15 + level ** 1.7 * 1.4)`. The linear coefficient was lowered (was 25) so it stops dominating the first few thresholds; the exponent term picks up gradually so by L~21 the new curve meets the old one and late-game pacing is unchanged. Sample thresholds (XP needed to advance _from_ level L to L+1): L0 80→30, L1 105→46, L2 130→64, L5 205→127, L10 330→250, L21 605→600.",
        ],
      },
      {
        title: "Better Cold Open",
        items: [
          "Starting `gold` 24 → 60 and starting `ore` 8 → 20 in `createInitialGameState`. The first miner upgrade is now affordable on tick 1, so a fresh run has a clickable decision immediately instead of a ~2.6-minute wait for passive income to clear the level-1 cost.",
          "Miner upgrade `baseCost` 28 → 22, drill upgrade `baseCost` 220 → 170. Growth factors (1.24, 1.27) are untouched — by level 8+ the costs are within ~5% of the prior curve, so only the cheap early rungs get cheaper.",
        ],
      },
      {
        title: "No Save Migration",
        items: [
          "`state.xp` and `state.level` are unchanged in shape, and `nextUpgradeCost()` recomputes from current upgrade level on every read, so existing saves load cleanly and pick up the new curve from whatever progression they were already at. Schema stays at v12.",
        ],
      },
    ],
  },
  {
    version: "3.2.2",
    badge: "Unified Notifications",
    summary:
      "All player-facing toasts now flow through a single notification system. The 3.2.1 patch shipped two parallel queues — achievement toasts (top-right, with a separate legendary full-screen flourish) and a standalone enemy-discovered card pinned to the top of the field. Both have been collapsed into one `state.notifications` queue rendered by a single `NotificationStack` mounted in the bottom-right. At most three notifications are visible at once; additional pushes sit in an invisible queue with their timers paused, and the next entry promotes automatically when an active slot expires or is dismissed. Each notification holds for ~15 s (legendary holds ~18 s) and carries a stable id, so a re-push from the same achievement or enemy kind is idempotent. Adding a new toast kind is now a three-step process — extend the discriminated union, add a builder, add a render branch — instead of standing up a parallel queue. Save schema bumps to v12; the migration translates legacy v11 `achievementToastQueue` + `enemyDiscoveryQueue` arrays into the unified `notifications` queue with full type safety.",
    sections: [
      {
        title: "One Stack, One Queue",
        items: [
          "`AchievementToast` (top-right rarity toasts + legendary centered flourish) and `EnemyDiscoveryCard` (top-of-field enemy alert with View archive button) are gone. Both are replaced by `NotificationStack` mounted in the bottom-right corner with a `flex-col-reverse` ordering so newest entries enter at the bottom, with framer-motion `AnimatePresence` + `layout` for spring entry/exit and reflow when the stack changes. The 3.2.1 legendary full-screen wash is dropped — legendary unlocks now share the same stack frame as everything else but get an amber tone, a stronger glow, and a longer dwell.",
          "`Notification` is a discriminated union (`achievement` | `enemy-discovered`); per-kind body components route off `notification.kind` inside `NotificationStack`. Tone is decoupled from kind via a 7-color palette (`common` / `uncommon` / `rare` / `legendary` / `combat` / `void` / `info`) so a future `milestone` or `warning` variant can pick any tone without editing the stack.",
        ],
      },
      {
        title: "3-Visible Cap with Invisible Queue",
        items: [
          "`NOTIFICATION_VISIBLE_LIMIT = 3`. The stack only renders the head three; anything pushed beyond that holds in `state.notifications` with its full timer paused, so a long burst of unlocks doesn't silently expire while waiting in line. `tickNotifications` only decrements entries inside the visible window — when one expires (or the player dismisses one with the X button), the next queued entry slides into its slot with a fresh full-duration hold.",
          "Default dwell is 450 ticks (~15 s); legendary unlocks dwell 540 ticks (~18 s). The fade is sim-driven, not wall-clock, so paused / 1×-2×-4× speed scales the toast duration with the rest of the simulation.",
        ],
      },
      {
        title: "Idempotent Push by Stable ID",
        items: [
          "Every notification carries a stable string id (`ach:<achievementId>` / `enemy:<enemyKind>`). `pushNotification` rejects an entry whose id is already in the queue, so re-unlocking the same achievement on the same tick or re-discovering an enemy kind never stacks duplicates in the queue. `dismissNotification(state, id)` is the single source of truth for clearing — wired to the X button on every card.",
        ],
      },
      {
        title: "Schema v12 Migration",
        items: [
          "`SCHEMA_VERSION` 11 → 12. The migration reads the new `notifications` array directly when present; otherwise it reconstructs the unified queue from the legacy v11 `achievementToastQueue` (translated via `buildAchievementNotification` with each entry's stored rarity) and `enemyDiscoveryQueue` (translated via `buildEnemyDiscoveredNotification`, which reapplies the void / combat tone routing for `corruptor` / `blight` / `warden`). Old saves load with their pending toasts intact and dwelling on the new clock; brand-new saves skip the legacy fields entirely.",
        ],
      },
      {
        title: "Future-Proofing",
        items: [
          'Adding a new toast kind is now a three-step contract documented at the top of `src/game/notifications.ts`: (1) add a variant to the `Notification` union; (2) add a builder helper; (3) add a render branch in `NotificationStack`. Action callbacks flow through a typed `NotificationAction` discriminated union (currently `{ kind: "open-wiki"; entryId }`) so a future variant can request a modal open, a panel scroll, or any host-side effect without coupling the stack to specific UI surfaces.',
          "Locked-in invariants by tests: `pushNotification` is idempotent by id; `dismissNotification` is a no-op when missing; only the first `NOTIFICATION_VISIBLE_LIMIT` entries decrement; queued entries promote on expiry.",
        ],
      },
      {
        title: "Admin Console Polish",
        items: [
          "Admin panel is now vertically resizeable. A grip handle at the top of the expanded body drags between 200 px and 85 % of viewport height, defaulting to 460 px. The body height applies only when the console is expanded; collapse keeps the existing grid-template-rows transition.",
          "The two-column body decoupled — terminal column always stays at full panel height. Previously the entire grid scrolled together inside a single `overflow-y-auto`, which let the right-hand command terminal slide off when the left column ran long. The grid is now a fixed-height container, the left column scrolls on its own (`min-h-0` + `overflow-y-auto`), and the terminal column fills the panel and scrolls only its own entries internally.",
          "Terminal command input always visible at any panel height. Removed the `min-h-[220px]` floor on the entries scrollbox so it compresses freely; the input form stays anchored at the bottom even at the 200 px minimum.",
          "Collapse / expand toggle now reads as a frosted pill that bulges out of the panel's top edge instead of a floating circle that the panel border ran through. The pill is rendered as a sibling AFTER the Card (outside its backdrop-filter stacking context) so its blur reads the page bg directly, and the Card's top edge gets a clip-path notch where the pill straddles so the pill's bottom half meets the page bg too — without that, the pill stacks slate over the panel's slate and reads darker. The pill uses `bg-slate-700/35 backdrop-blur-xl`: a lighter slate than the panel's `slate-950/60` because the bulge sits above the panel over a mostly-dark area instead of the colourful field, and lifting the slate compensates so it lands on the panel's perceived midtone.",
        ],
      },
    ],
  },
  {
    version: "3.2.1",
    badge: "Player-Facing Polish",
    summary:
      'Six player-facing follow-ups land on top of 3.2.0\'s Defense Flip. Achievements get loud — corner toasts on common/uncommon/rare, full-screen flourish on legendary. The Activity Log splits in two: a 20-entry recent feed for live HUD pace, and a 200-entry archiveLog mirror that retains every upgrade / event / achievement so long sessions don\'t lose their progression history. Update banners actually fire in deployed builds now — `public/version` is autogenerated from `package.json` on prebuild and predev. Miner hammers no longer flicker at the wraparound; the swing curve was rewritten with zero derivative at both endpoints. Workers that just escaped a threat lane get a four-second "spook" memory that multiplies path-safety penalties so they don\'t casually path back through the danger they just fled. Brand-new enemy archetypes now surface a dismissible "New enemy spotted" card pinned to the top of the field, with a one-click jump into the matching Field Archive entry. Save schema bumps to v11 to carry the new fields (`achievementToastQueue`, `archiveLog`, agent `spookedTicks`, `discoveredEnemies` + `enemyDiscoveryQueue`).',
    sections: [
      {
        title: "Loud Achievement Unlock",
        items: [
          "Achievements now surface a transient on-screen notification on top of the existing Activity Log line. Common / uncommon / rare unlocks slide in as a rarity-tinted corner toast pinned top-right of the field, holding for ~4 seconds. Legendary unlocks get a centered, full-screen flourish — a low-alpha radial glow wash plus a spring-animated card with the achievement label and description, holding for ~5 seconds. Both presentations queue, so back-to-back unlocks never clobber each other.",
          "`AchievementToastQueue` is part of state and persisted across saves; the head entry decays each tick via `stepAchievements` and pops cleanly when its timer expires. The legendary glow wash respects `useLowFxMode` and drops to a static gradient under coarse-pointer desktop, mirroring `EventBackdrop`.",
        ],
      },
      {
        title: "Long-form Activity Archive",
        items: [
          '`MAX_LOG` drops from 40 → 20 so the live Activity Log feed shows only the recent moments. A new `state.archiveLog` (capped at 200) mirrors only the archival categories — `upgrade`, `event`, `achievement` — giving the player a real scroll-back history of progression and event milestones without bloating the noisy combat / mining / corruption streams. The Activity Log UI swaps source arrays per filter tab: "All" shows the live 20-entry feed; selecting Upgrade / Event / Awards reads from the long-form archive. Count badge updates to reflect the active source.',
          "All `state.log = pushLog(...)` call sites across achievements, admin commands, every subsystem, and `eventDefs` were converted to a single `appendLog(state, message, category)` helper that pushes to both arrays atomically (and only mirrors archival categories into the archive feed).",
        ],
      },
      {
        title: "Update-Available Banner Reliability",
        items: [
          "Deployed builds now actually serve `/version`. A new `scripts/write-version.mjs` reads `package.json` and writes `public/version` (plain text, e.g. `3.2.1\\n`); the file is wired into `npm run build` via `prebuild` and into `npm run dev` via `predev`, so both production bundles and the dev server expose the endpoint `useVersionCheck` polls. `public/version` is gitignored — the prebuild hook is mandatory before any `vite build` or `vite dev`, so the artifact is always present at runtime and never goes stale.",
        ],
      },
      {
        title: "Miner Hammer Wraparound",
        items: [
          "The miner swing animation no longer blinks at the apex / wrap. The previous curve `sin(πt)^0.55` left a non-zero residual at `swing=23` and snapped to 0 at `swing=0`, producing a one-tick visual gap. The new curve `(½(1−cos(2πt)))^0.55` has zero derivative at both endpoints, so the arm rests cleanly through the wraparound with the apex still at `swing=12`. The render gate also moves off `agent.swing > 0` (which strobed because swing wraps to 0 every cycle) onto the active-mining task — the pickaxe arm only shows while the worker is at a node mining or purging residue, and hides cleanly while traversing, evading, or recovering.",
        ],
      },
      {
        title: "Worker Spook Memory",
        items: [
          "Workers that just exited evasion no longer casually path right back through the threat lane they just fled. New `agent.spookedTicks` field (capped at `WORKER_AI.spookedDuration` = 240 ticks ≈ 4 s) is set the moment `evadeTicks` decays to 0 and forces an immediate `chooseWorkerTarget` retarget rather than letting sticky-target retargeting lock the worker back onto its original target. While `spookedTicks > 0`, `scoreWorkerNode` multiplies both `pathSafetyPenalty` and `nodeThreatCrowdPenalty` by `WORKER_AI.spookedThreatMultiplier` (×2.5), so post-flee scoring treats the threat field as much costlier.",
          "Baseline path / crowd penalties also bumped: `pathSafetyPenalty` 34 → 48 and `nodeThreatCrowdPenalty` 44 → 60 so even non-spooked workers slightly prefer safer lanes. Sticky retarget threshold and flee-target gates are unchanged.",
        ],
      },
      {
        title: "New-Enemy-Spotted Card",
        items: [
          'The first time any `EnemyKind` spawns in a run — natural wave, event spawn, admin preset, or admin `spawn` command — a dismissible card slides in from the top of the field saying "New enemy spotted: <Name>" with a one-line tagline pulled from the wiki. Cards queue so back-to-back first sightings don\'t clobber each other, and the sim does not pause while a card is shown. "View archive" opens the Field Archive deep-linked to the matching entry; "Dismiss" pops the queue.',
          "Discovered kinds persist across save / load via `state.discoveredEnemies`, so a kind never re-triggers a card after a reload. `WikiOverlay` gained an `initialEntryId` prop so any caller can deep-link straight into a specific Field Entities page.",
        ],
      },
      {
        title: "Save Schema v11",
        items: [
          "`SCHEMA_VERSION` bumps from 10 → 11 to carry four new fields: `achievementToastQueue`, `archiveLog`, agent `spookedTicks`, and `discoveredEnemies` + `enemyDiscoveryQueue`. All four ride together on a single migration block with defensive `?? []` / `?? {}` / `?? 0` fallbacks, so v10 saves load cleanly and inherit empty defaults for the new state.",
        ],
      },
    ],
  },
  {
    version: "3.2.0",
    badge: "Defense Flip",
    summary:
      'Defense progression flips. Missile silos are now the Tier-0 first-contact weapon — one armed from the very first tick on a gold-only `missileLauncher` track — and Defense Turrets gate to Tier 3 "Raid" so the close-range perimeter line shows up alongside the brute (the first enemy that genuinely targets turrets) and the sapper. The always-on first-turret floor in `selectors.ts` is gone; `activeMissileSilos` now contributes to city-stage progression so investing in the silo line does not silently stall the cityStage curve. Sidebar / UpgradeIndicatorRail keep already-purchased upgrades visible across tier shifts, the FieldStatsStrip gains a Missile Silos pill, and `null_surge` no longer claims to disable a phantom turret slot when the colony has no turret track.',
    sections: [
      {
        title: "Progression Flip — Silos First, Turrets Late",
        items: [
          'Missile silos are now the colony\'s first defense line. The `missileLauncher` upgrade is unlocked from Tier 0 (was Tier 2 "Skirmish"), its cost drops from `{ gold: 2200, cores: 6, flux: 4 }` to a flat `600` gold, and growth eases from `1.32` to `1.30`. `silosByLevel[0]` is now `1` (was `0`), so a fresh game lands with one silo armed and watching the rim — long-range stand-off fire from the very first tick.',
          'Defense turrets are now Tier 3 "Raid" gated. The `turret` upgrade carries `minTier: 3` and the always-on first-turret floor in `selectors.ts` is gone — `activeTurrets` returns `0` until `state.upgrades.turret >= 1`. Turrets arrive alongside the brute (the first enemy with `turret: 0.85` priority) and the sapper, which is when a perimeter close-range layer actually pulls its weight.',
          "City growth scoring now treats active silos like active turrets. `homeDevelopment` adds `activeMissileSilos * CITY.developmentWeights.activeTurrets` so pushing the turret upgrade out of the early game does not silently stall the cityStage curve — the player's silo investment fills the same role.",
          "Autobuy gates that required `state.upgrades.turret >= 2` before buying silos are gone. The missileLauncher weight bump now keys off brute / leech presence directly, and the turret weight bump moved from `tier >= 2` to `tier >= 3` to track the new unlock.",
          'Wiki Defense entries rewritten: Missile Silo is the "first watcher of the rim" available from day one, and the Defense Turret entry advertises its tier-3 unlock and brute / sapper design target.',
        ],
      },
      {
        title: "Polish & Audit Follow-ups",
        items: [
          "`makeMissileSilos()` and `migrateGameState` now prime the silo `active` flags from `silosByLevel` so fresh games and freshly-migrated saves render slot 0 armed from frame 0 instead of waiting one tick for `stepMissileSilos` to flip the flag.",
          '`null_surge` event filters by `derived.activeTurrets` before picking a turret to disable — a tier-7 player who skipped the turret track no longer sees the log claim a phantom slot was suppressed; the event surfaces a "no perimeter turret to suppress" line instead.',
          '`Sidebar` and `UpgradeIndicatorRail` keep an upgrade tile visible if the player has already invested in it, even when the tier later drops below the gate or an admin preset jumps past it. Mirrors the existing sentinel "already-killed-a-brute" softening.',
          "`FieldStatsStrip` now shows a Missile Silos pill alongside the Turrets pill, and the Turrets tooltip surfaces the tier-3 unlock when no turrets are deployed instead of pointing at an upgrade tile that's currently hidden.",
        ],
      },
    ],
  },
  {
    version: "3.1.5",
    badge: "Warden Parasite Latch",
    summary:
      "Wardens now latch onto workers like a parasite instead of needing to maintain proximity. Once a warden reaches `WARDEN.attachRadius` it locks onto the worker, pins its position to the host, and uncloaks for the full 210-tick corruption window so turrets, sentinels, scouts, and missile silos get a real chance to shoot it off. Warden HP is bumped to `500 + 25×wave` (from `140 + 6×wave`) to offset the new vulnerability — the cloaked roaming phase is effectively invulnerable, so the HP number only matters during the visible latch window. Save schema bumps to v10 to persist `latchedWorkerId` across mid-latch saves.",
    sections: [
      {
        title: "Warden Parasite Latch",
        items: [
          "Wardens now latch onto workers like a parasite. Once a warden reaches `WARDEN.attachRadius` of a live worker it records `latchedWorkerId`, pins its position to the host each tick, and holds the latch regardless of distance until either corruption completes, the host dies / reboots / is otherwise corrupted, or the warden itself is killed. Previously a warden had to maintain proximity for 210 ticks to finish corruption — at 0.82 base speed it almost never got the chance because the host could walk away faster than the warden could close.",
          "A latched warden uncloaks for the duration of the attach. `isCloaked()` now returns `false` for wardens with a non-null `latchedWorkerId`, so turrets, sentinels, scouts, and missile silos get a real window to shoot the parasite off before the 210-tick corruption timer expires. Roaming (unlatched) wardens stay cloaked exactly as before.",
          "Warden HP bumped to `500 + 25×wave` (from `140 + 6×wave`) to match the new threat profile. The cloaked roaming phase is effectively invulnerable, so the HP number only matters during the brief visible latch window — a tight defensive line can still reclaim a latched worker, but it now takes real firepower.",
          "`stepEnemies` early-returns for latched wardens so the ghost-archetype reposition logic doesn't fight the pin. Save schema bumped to v10 to persist `latchedWorkerId` across mid-latch saves; pre-v10 saves default the field to null (roaming).",
        ],
      },
    ],
  },
  {
    version: "3.1.4",
    badge: "Audit Pass — Simulation & Selectors",
    summary:
      "Follow-up patch after a multi-agent audit of the 3.1.3 branch. Timed event modifiers compose cleanly; late-tier events and their achievements are reachable again; lone-sapper kills go through a shared worker-death helper; dying enemies no longer pressure-feed gameplay; zapper bolts revalidate both at target selection and on impact; `colonyHealth` and the field-footer stats strip normalize to `hp / maxHp` over active workers; `cloneGameState` clones the RNG; death fades tick once per sim tick; late-game upgrades score into defense; `elapsedTicks` centralizes the tick-wrap invariant for log age, temp-node despawn, and spawn/despawn fades; the AchievementsModal scroll effect no longer refires every sim tick; mobile sector card sits directly under the header; Foundry / Focused Beam / zapper UI text match the sim again; and CI now gates on `format:check`.",
    sections: [
      {
        title: "Event System",
        items: [
          "Timed event modifiers now compose cleanly. Each event declares multiplicative `modifierContributions` and `state.eventModifiers` is recomputed from the set of active events on activate / expire / admin clear. Before, one event expiring hard-reset every shared key to 1 and silently erased any other active event's contribution.",
          "Late-tier events (`starcall` minTier 6, `null_surge` minTier 7) are reachable again. `stepEvents` gates eligibility on the uncapped `rawTier` now, mirroring the phantom/zapper enemy-weight fix. Previously the gate used the display-capped `tier` (max 5), so both events and the `all_events` / `field_report` achievements were silently unreachable.",
        ],
      },
      {
        title: "Combat & Death",
        items: [
          "A lone sapper that brought a worker to 0 HP no longer leaves a zombie drone frozen on the field. Death bookkeeping is now funneled through a shared `killWorker` helper, called directly from the sapper explosion loop for any worker reduced to ≤0 HP. Before, reboot only kicked off when a live attacker stayed in contact the next tick — but the sapper self-destructs in the same tick, so a single-sapper kill left the worker at `hp=0` with `rebootTicks=0` indefinitely.",
          "Zapper bolts revalidate their target at impact. Mid-flight the target can enter reboot (worker/scout/sentinel destroyed, turret broken) — previously the bolt would still stamp `disabledTicks` + a `Disabled` task onto the rebooting slot, extending the disable into the next active window. The impact path now requires the target to be on-field and operational.",
          "Zapper bolts now skip broken turrets at target selection, not just at impact. The impact-side revalidation added earlier in 3.1.4 already discarded the disable on a broken hull, but the zapper still spent its firing cooldown on the shot; the target-selection pass now filters `brokenTicks > 0` alongside the existing scout/sentinel reboot guards, so broken turrets fully disengage the zapper's attention.",
          "Enemy death fade-outs tick down exactly once per sim tick. `resolveEnemyDeaths` (called twice per tick in `advanceGame` — once after defences, once after worker melee) used to decrement `dyingTicks` on every call, halving the death-fade visual window and the `clickDyingEnemy` achievement window. The per-tick decrement + corpse filter lives in a new `tickDeathFades` that runs exactly once near the bottom of the tick.",
        ],
      },
      {
        title: "Selectors & Scoring",
        items: [
          "Dying enemies (corpses still fading out on-field) no longer pressure-feed gameplay. `enemyCounts`, `combatThreats`, and `corruptorCount` now filter `hp > 0`, and `stepSpawns` counts live enemies against the director's cap. Before, a brief stack of fading corpses inflated threat scoring and stalled spawns just after a clear.",
          "`colonyHealth` is now averaged as `hp/maxHp` over *active* workers and scaled to 0..100. Before, it averaged raw `hp` across every slot — locked slots dragged the reading, and a warden-toughened worker (`maxHp=150`) pushed it above the 0..100 ceiling that every consumer (`hostilePressure`, autobuy triggers, `stable_colony`, director recovery reference) compares against.",
          "`defenseScore` and `weightedUpgradeScore` now include `focusedBeam` and `missileLauncher`. Before, late-game turret/silo investment was silently invisible to the HUD defense/threat ratio and to `homeDevelopment` / city build progression, even as the player poured cores and flux into that tier of the tree.",
        ],
      },
      {
        title: "Invariants & Determinism",
        items: [
          "`cloneGameState` now builds a fresh `Rng` instance from the previous state's seed instead of aliasing the class instance. In the normal advance loop the clone replaces prev each tick so aliasing self-healed, but snapshot tests, replay tooling, and admin preview paths that held a pre-advance clone would see RNG mutations bleed through.",
          "Tick-wrap audit: activity-log age, temp-node despawn, and spawn/despawn fade-in visuals now use a shared `elapsedTicks(now, then)` helper in `utils.ts` that applies the `(now - then + TICK_WRAP) % TICK_WRAP` invariant. Before, after the sim tick counter wrapped at `TICK_WRAP`, old log entries briefly showed `0s ago`, recently-spawned temp nodes could vanish instantly or linger, and spawn/despawn alphas snapped instead of easing across the wrap.",
        ],
      },
      {
        title: "UI Text & Tests",
        items: [
          "Focused Beam upgrade description now reads +6px/level (was +16px/level). The text lagged the 3.1.3 turret-range rebalance that lowered the per-level bonus to 6 and clamped total turret range to `TURRET.rangeMax` — the sim was correct, only the label was stale.",
          "Deflaked the miner-overclock accumulation test by seeding `createInitialGameState` and re-pinning the miner's target each loop iteration. `stepWorkers` retargets on the tick==0 cadence check and `chooseWorkerTarget` draws from `state.rng`, so an unseeded run could silently retarget the miner off its placed node mid-loop.",
          "Field-footer stats strip now reads active workers only and averages `hp / maxHp` scaled to 0..100. Before, the Crews pill showed all 9 slot-backed agents regardless of activation, and Integrity averaged raw `hp` across every slot — warden-corrupted workers (`maxHp = 150`) could push the reading above 100%, and locked slots dragged it down.",
          "Achievements modal's target-scroll effect no longer refires every sim tick. `filtered` and `sorted` are `useMemo`-stable now, so the scroll/focus/flash runs once per genuine change of category, unlock set, or scroll target instead of once per `uiGame` snapshot.",
          "Foundry upgrade description corrected to advertise only the yield bonus — the respawn-rate claim was never wired into the sim. Matching handoff line updated.",
          "README zapper copy extended to mention scouts and sentinels alongside workers and turrets — all four target classes take `disabledTicks` on impact.",
          "Achievement counts unstuck in docs and the in-source comment. `ACHIEVEMENT_DEFS.length` is the source of truth (currently 71); README, handoff, and the definitions header no longer hardcode a stale figure.",
          "Handoff test inventory updated: `advanceGame.test.ts` is 138 tests (was 104 in the doc), `aiBehavior.test.ts` is 26 (was 25). Test count now 188 (was 163 at the start of the 3.1.3 branch) — added a zapper-broken-turret target-selection test paired with the fix above.",
          "Mobile sector card now sits directly under the header (`order-1` instead of `order-5`) and its layout tightened — combo, level, and XP read fit on a single row above a slim progress bar, with status badges inline. Previously the Sector Level indicator was the last element on the mobile page, forcing a full scroll to read it.",
          "City skyline no longer clips on short desktop viewports. `FieldSvg` had a `min-h-[380px]` floor that mobile needed but was forcing the SVG taller than its `lg:h-full overflow-hidden` card on short (<~720px tall) laptop / stage-mirror displays, so the bottom of the viewBox (where the district renders) was being chopped off by the card's overflow clip. Added `lg:min-h-0` so desktop lets the SVG shrink to its grid cell while mobile keeps the 380px floor.",
        ],
      },
      {
        title: "Tooling",
        items: [
          "GitLab CI `verify` stage now runs `npm run format:check` between `typecheck` and `lint`. Paired with a one-time prettier sweep across 56 files that had drifted from the configured style, so the invariant is enforced going forward and the repo starts clean. Stale prettier state had quietly built up for several releases without any gate.",
        ],
      },
    ],
  },
  {
    version: "3.1.3",
    badge: "Balance Pass — Range, Pressure, Pacing",
    summary:
      "Mid-game rebalance: turret range hard-clamped well below missile silos so silos own long range while turrets defend a tight perimeter; spawn director softened around defensive investment and field-fill; worker speed transitions tightened so flee speed sits within ~10% of work speed (sprint ability untouched); dev builds now show a BETA pill next to the version and a tinted favicon variant.",
    sections: [
      {
        title: "Turret Range Clamp & Silo Gap",
        items: [
          "TURRET range constants slashed and a hard `TURRET.rangeMax` ceiling added (rangeBase 125 → 110, rangePerUpgrade 15 → 5, rangePerReactor 6 → 2, FOCUSED_BEAM.rangePerLevel 16 → 6, new rangeMax 270). At late game a fully-invested turret tops out at 270 px on a 1000 px field instead of the previous ~460 px.",
          "Damage and cooldown nudged up to compensate for the smaller footprint (`damagePerTurret` 4 → 5, `cooldownPerTurret` 1.4 → 1.7).",
          "Missile silos now scale with `missileLauncher` upgrade level via the new `MISSILE_SILO.rangePerLevel = 6`. Even at L1 the silo (406 px) out-ranges any turret; investment widens the gap further.",
          "FieldSvg silo range ring now reflects the dynamic per-upgrade silo range instead of the static base.",
        ],
      },
      {
        title: "Dev Build Indicator",
        items: [
          "Dev builds (`npm run dev`) now render an amber `BETA` pill next to the version button so the development tab is unmistakable next to a production tab.",
          "Dev builds also swap the favicon to a tinted variant (`public/nexus-drift-dev.svg`, brand purple → amber) and prefix the document title with `[DEV]`. Production builds are unchanged.",
          "3.1.4 follow-up: `BETA` pill, tinted favicon, and `[BETA]` title prefix now also activate on any `nexus-drift-beta.*` deploy host. Previously the indicator used `import.meta.env.DEV` which is only true under `vite dev` — CI-built beta deploys never showed it. Detection is now in `src/lib/isBetaBuild.ts`.",
        ],
      },
      {
        title: "Worker Speed Smoothing",
        items: [
          "Tightened the spread between baseline worker movement states so transitions don't feel like gear shifts. Maxed-panic flee multiplier now caps at 1.06× the base (was 1.28×) — flee speed lives within ~12% of work speed (`evadeSpeedBase` 1.1 → 1.0, `evadeSpeedPanicCap` 0.18 → 0.06, `evadePanicDivisor` 180 → 400).",
          "`recoverySpeed` 0.66 → 0.78, `damagedSpeed` 0.66 → 0.82, `traversingSpeed` 0.74 → 0.88 — all three multipliers cluster closer to 1.0.",
          "Sprint cooldown ability and per-worker `speedMod` variance left untouched — those are intentional bursts / spawn-time flavour and remain.",
        ],
      },
      {
        title: "Spawn Director Pacing",
        items: [
          "Defensive interval drag eased so a healthy turret line no longer starves the field (`intervalPerTurret` 4 → 1.5, `intervalPerScout` 3 → 1.0). Pressure now lifts as defences come online instead of cratering.",
          "New field-fill feedback: when live enemies approach the dynamic `enemyCap`, spawn cadence stretches up to 1.85× and decays smoothly back as the field clears (applied AFTER the interval clamp so it can exceed `intervalMax` when truly full).",
          "Recovery mode replaced by a 0..1 `recoveryStrength` scalar; the wave-budget ceiling now lerps from 1.3 → 1.05 instead of binary-flipping. The boolean `recoveryMode` is preserved (threshold 0.4) for log prefixes and the early-break gate.",
          "Combat enemy `minTier` gates lowered so unlocked variety lines up with the slowed-down score curve (rusher 3→2, brute 4→3, sapper 5→4, leech 6→5, phantom & zapper 7→6). Mid-game players see the right roster instead of being stuck on the early lineup.",
        ],
      },
      {
        title: "Follow-ups",
        items: [
          "Phantom and zapper enemy unlocks now actually fire at the documented score. The `minTier` gate in `getCombatEnemyWeights` now keys off an uncapped `rawTier` (score / `tiersPerScore`) instead of the display-capped `tier`, which was clamped at 5 and silently excluded every enemy with `minTier ≥ 6`.",
          "Dev build favicon swap narrowed to the SVG variant only. Production raster icons were being rewritten to `-dev` paths that don't exist on disk; narrowing the regex to `link[rel*='icon'][type='image/svg+xml']` keeps the tinted icon working in SVG-capable browsers without the devtools 404s.",
          "`package-lock.json` refreshed to `3.1.3` (was stuck at `3.0.2`) and stale test-count / release references in `README.md`, `AGENTS.md`, and `handoff.md` updated to match 174 tests. New guidance in `AGENTS.md` Release Work Checklist + Test Count References to keep these in sync going forward.",
        ],
      },
    ],
  },
  {
    version: "3.1.2",
    badge: "Worker Death & Early Pacing",
    summary:
      "Addresses early-game pacing and visual clarity. Early enemies (mite/wisp/raider) no longer camp the city; worker deaths now show a distinct flash and a slow regen reboot instead of instant respawn; scouts and corruption unlock at tier 1. Fixes iPad admin panel safe-area overflow.",
    sections: [
      {
        title: "Early-Game Pacing",
        items: [
          "Mite, wisp, and raider `city` targeting priority set to 0 — early enemies now idle when no workers or defences are nearby instead of camping the home district.",
          "Assault Scout upgrade and corruptor spawning now unlock at tier 1 instead of tier 2, giving players an intercept tool before the corruption wave hits.",
        ],
      },
      {
        title: "Worker Death & Regen",
        items: [
          "Worker deaths now trigger a 6-second regen reboot (`rebootDuration: 180` ticks) using the existing `rebootTicks` infrastructure. HP regenerates linearly from 0 to max over the reboot window; a charging ring in FieldSvg shows progress.",
          "A blue expanding ring (`workerDeathFlash`) is emitted at the death position so it is visually clear when a drone is lost.",
          "Workers no longer teleport home with 55% HP on death — they park at home pad and animate back online.",
        ],
      },
      {
        title: "iPad Admin Panel",
        items: [
          "Admin panel bottom padding now accounts for iOS safe-area-inset-bottom so the panel no longer extends past the screen edge on iPad.",
          "Expanded body max-height reduced from 82dvh to 76dvh for extra clearance when Safari toolbar is visible.",
        ],
      },
    ],
  },
  {
    version: "3.1.1",
    badge: "Warden Polish & Zapper Reach",
    summary:
      "Follow-up patch addressing a post-3.1.0 audit. Relaxes the warden spawn gate so the void_outbreak path stays reachable while still preserving at least one healthy worker, lands the long-documented corrupted-worker toughness buff, fixes healthy-reporter bookkeeping, and extends zapper disruptor bolts to disable scouts and sentinels. Stamps save schema v9 with additive fallbacks.",
    sections: [
      {
        title: "Warden System",
        items: [
          "Warden spawn gate now blocks only when the fleet has ≤ 1 healthy worker remaining (active, not corrupted, not rebooting) instead of the old any-corrupted short-circuit. A 3-worker fleet allows 2 simultaneous corruptions; a 9-worker fleet allows up to 8. Makes void_outbreak (3+ simultaneously corrupted) reachable in practice.",
          "Corrupted workers now take the documented toughness buff on attach: `maxHp = round(workerBaseHp * corruptToughnessMult)` = 150. Baseline is restored on sentinel cleanse and on admin `clearCorruption`.",
          "`clearCorruption` admin path now clamps hp after restoring maxHp so a previously-buffed worker cannot be left with hp > maxHp.",
          "Healthy-reporter exclusion for worker corruption visibility now also excludes rebooting workers (`rebootTicks > 0`), matching the original design note.",
        ],
      },
      {
        title: "Zapper Disruptor Reach",
        items: [
          "Zapper ranged bolts now consider scouts and sentinels as eligible targets via the existing nearest-in-range pick, matching `ENEMY_TARGET_PRIORITY.scout = 0.80` and `sentinel = 0.15`. Bolts apply `disabledTicks` instead of damage — scouts and sentinels idle under the `Disabled` task state until the timer expires, mirroring the worker/turret behavior already in place.",
          "Scouts and sentinels gain a `disabledTicks` field; their per-tick update short-circuits while the timer is positive.",
        ],
      },
      {
        title: "Text & Doc Drift",
        items: [
          "Miner, drill, and bot upgrade effectText entries updated from `sector 12 / 24` to `sector 22 / 42` to match the actual sector gates.",
          "Foundry upgrade effectText updated from `+12% node yield` to `+5% node yield` to match `stepMining`.",
          "handoff.md schemaVersion reference on the example state block updated from 7 → 9, and the warden paragraph now describes the healthy-worker spawn gate.",
        ],
      },
      {
        title: "Save Schema",
        items: [
          "`SCHEMA_VERSION` bumped to 9. `makeScout` and `makeSentinel` stamp `disabledTicks: 0`; `migrateGameState` backfills the field with `?? 0` so older saves load cleanly.",
        ],
      },
    ],
  },
  {
    version: "3.1.0",
    badge: "Field Archive & Correctness",
    summary:
      "Correctness-and-polish release. Adds the in-game Field Archive overlay, closes a batch of sim invariants (sapper damage funnel, worker reporting, TICK_WRAP city regen, kill-stat double-count), and reworks void wardens into permanently cloaked ghosts. Ships accessibility, render-perf, and CI hardening alongside a documented deferred-work list.",
    sections: [
      {
        title: "Field Archive Overlay",
        items: [
          "New lore-first archive overlay covering 42 entries across Field Entities, Resources, Defenses, Sector Operations, and Field Events. Opens from the header ARCHIVE button; purely presentational and never touches sim state.",
          "Left sidebar index + right content pane on desktop; mobile collapses to an index-first view with entry navigation.",
          "Written as atmospheric field dossiers with Field Notes bullets for key behaviors — no stat tables so player discovery through play is preserved.",
        ],
      },
      {
        title: "Simulation Correctness",
        items: [
          "Sapper detonations now route contact damage through the `damageWorker` funnel and skip corrupted or rebooting targets, matching every other worker-damage path.",
          "Worker reporting no longer early-exits after the first tick — reporters now pin `spottedTicks` at max for any corrupted worker they can see every tick, so sentinels keep uninterrupted vision through long cleanse approaches.",
          "City regen gate now uses a modulo-safe `(tick - lastHostileTick + TICK_WRAP) % TICK_WRAP` delta, so the home district does not incorrectly unlock regen after the 10M-tick counter wraps.",
          "Enemy kill statistics now separate `hostileKills` (combat enemies only) from `totalEnemiesKilled`, so corruptor purges and cleanse removals stop inflating the Hostiles Cleared counter.",
          "Turret, scout, sentinel, and city HP defaults are now sourced from `balance.ts` instead of duplicated literals in `factories.ts`, preventing balance drift between initial-state and migration paths.",
          "Save schema stamps `schemaVersion: 8` with a `?? default` migration fallback for every new field.",
        ],
      },
      {
        title: "Void Warden Rework",
        items: [
          "Wardens are now permanently cloaked ghosts. They add a `permanentCloak` flag, reposition continuously like the ghost archetype, and stay invisible to sentinel and scout targeting at all times.",
          "Worker retaliation still reaches wardens during attach attempts, so `warden_killed` remains achievable without exposing wardens to normal combat targeting.",
          "Migration backfills `permanentCloak = true` for wardens in older saves so mid-run saves carry over without regression.",
        ],
      },
      {
        title: "Accessibility & Render Perf",
        items: [
          'Achievements modal gained a proper focus trap, Escape-to-close, `role="dialog"` + `aria-modal`, `aria-labelledby`, and explicit `aria-label`s on its category and close buttons.',
          "Speed buttons now expose `aria-pressed` + `aria-label` so the active speed is announced correctly by assistive tech.",
          "`FieldSvg` is wrapped in `React.memo`, district render data no longer bakes in `game.timers.tick`, and the hexagon geometry helper was hoisted to module scope. Field interaction handlers in `App.tsx` are memoized so identity-stable props reach the memoized field.",
          "`EventChip` collapsed an old duplicated one-shot / timed branch where both arms emitted identical classes.",
        ],
      },
      {
        title: "Stability & Types",
        items: [
          "Agent / Scout / Sentinel `task` fields tighten from `string` to a new `TaskState` union covering every in-sim assignment site. Balance's `WORKERS_AT_HOME` uses the same type.",
          "Worker retarget cadence in `stepWorkers` hashes off `agent.id` instead of the array index, so a worker's retarget window does not silently shift when peers die or reboot.",
          "Added `damageEnemy` tests for shield regen cooldown arming and zero-amount no-ops.",
        ],
      },
      {
        title: "CI & Docs",
        items: [
          "GitLab CI `verify` stage now runs `npm run lint` alongside `typecheck` and `test`, so lint regressions can no longer sneak through on green pipelines.",
          "README gains a Known Deferred Work section anchoring each deliberately-deferred follow-up (computeDerived lift, spatial index, movement split, unseeded Math.random helpers, React 19 upgrade) with matching in-source TODO comments.",
        ],
      },
    ],
  },
  {
    version: "3.0.2",
    badge: "Admin Console",
    summary:
      "Admin tooling release. The hidden panel is now a proper console with shared high-speed presets, scenario buttons, event triggers, shell settings, live diagnostics, and a command terminal for setting up balance and QA scenarios without touching save schema.",
    sections: [
      {
        title: "Admin Console",
        items: [
          "Pressing Space five times now opens a full admin console instead of the old compact speed/event popup.",
          "The console shows live diagnostics for speed, director tier/score, enemy counts, active events, and city integrity.",
          "Quick actions now cover midgame and late-game presets, siege drills, bankroll grants, healing, corruption cleanup, threat clearing, and update-banner preview.",
          "The console can collapse into a tiny quick-send panel with only the admin title, close button, command input, and a top-center expand arrow.",
          "Collapsing and expanding the panel now animates — the card grows up and shrinks down smoothly, and the chevron rotates 180° on toggle.",
          "The collapse/expand chevron now uses the same neutral glass treatment as the close button instead of a contrasting cyan glow.",
          "Event triggers now wrap into multiple rows instead of scrolling horizontally, so all events are visible at once.",
          "On mobile, tapping the version badge five times within two seconds opens the admin console without needing a keyboard.",
          "Event trigger buttons now live in their own left-column section under Shell Settings instead of being attached to the command terminal.",
          "The synthwave visual mode can now be toggled from the console without needing the Konami-code path.",
        ],
      },
      {
        title: "Speed Controls",
        items: [
          "Admin mode extends the existing header speed selector with 10x, 20x, and 100x options, so there is no separate admin-only speed row.",
          "100x mode now runs behind a per-frame catch-up cap so a stalled frame cannot try to process an unbounded simulation backlog.",
          "The public 1x, 2x, and 4x selector remains unchanged until admin mode is opened or an admin-only speed is active.",
        ],
      },
      {
        title: "Command Terminal",
        items: [
          "New admin commands include status, speed, grant, upgrade, level, xp, event, spawn, heal, clear, preset, and banner.",
          "Commands route through the existing mutation and helper paths: events use `activateEvent`, enemy spawns use `spawnEnemy` with the seeded RNG, and log entries use `pushLog`.",
          "Terminal history is session-local React state only; no command state was added to saved games.",
        ],
      },
      {
        title: "Tests",
        items: [
          "Added admin command coverage for resource grants, upgrades, timed-event trigger/revert, seeded enemy spawning, corruption cleanup, speed requests, and banner requests.",
        ],
      },
      {
        title: "Balance",
        items: [
          "Wisps now appear from the very start of a run (tier 0) instead of being gated to tier 1, so early waves include more than just mites.",
          "Raiders start appearing at tier 1 instead of tier 2, adding a third enemy variant well before corruptors arrive.",
          "Scout upgrade is now hidden until tier 2 (the same point corruptors first spawn), so it only shows up when it is actually needed.",
          "Autobuy's emergency scout trigger now aligns with tier 2 to match the new visibility gate.",
          "The third scout slot now requires upgrade level 10 instead of 8, adding a longer ramp between the second and third active scouts.",
        ],
      },
    ],
  },
  {
    version: "3.0.1",
    badge: "Targeting & Warden Hotfix",
    summary:
      "Patch release for the 3.0.0 Balancing & Behavior branch. Enemy target selection now respects deployed/live entity gates, void wardens no longer bank cooldown while blocked, and warden kill credit now reaches the matching achievement.",
    sections: [
      {
        title: "Enemy Targeting",
        items: [
          "Combat enemies now ignore undeployed turret, scout, and sentinel slots when choosing targets.",
          "Corrupted and rebooting workers are no longer valid enemy targets, preventing enemies from stalling on immune or off-field workers.",
          "Stale contact targets are rechecked before damage lands, so rebooting scouts/sentinels and undeployed structures cannot be damaged by old target ids.",
          "City targeting now updates its comparison score correctly, keeping the multi-class picker stable if target evaluation order changes later.",
        ],
      },
      {
        title: "Void Warden Fixes",
        items: [
          "Killing a void warden before it attaches now increments `wardensKilled` and unlocks the matching achievement.",
          "The warden spawn timer now resets while a live warden or corrupted worker blocks the spawn gate, so cooldown cannot bank during an active infestation.",
          "Partial warden attach progress now decays on the worker that actually has stale progress, even if another worker becomes the nearest candidate.",
          "Sentinel cleanse damage now uses a dedicated corrupted-worker damage funnel with clamp and hit-flash handling.",
        ],
      },
      {
        title: "Performance & Coverage",
        items: [
          "Missile silo target selection now uses a single-pass best scan instead of allocating and sorting every tick.",
          "Regression coverage now includes deployed-only enemy target eligibility, corrupted/rebooting worker exclusion, warden cooldown reset semantics, stale attach decay, cleanse damage routing, missile silo activation, city energy modulation, and warden kill credit.",
          "146 tests across four files: 104 in the main simulation suite, 25 AI behavior tests, 10 interaction-achievement tests, and 7 version-check tests.",
        ],
      },
    ],
  },
  {
    version: "3.0.0",
    badge: "Balancing & Behavior",
    summary:
      "Major update stretching Nexus Drift into a true multi-session wallpaper. The economy is 5–8× slower, turrets and scouts can be broken or driven back, sentinels tank real hits and cleanse void-corrupted workers, void wardens stalk isolated miners in late game, and every worker now has a personality — a speed quirk, a fear profile, and a class ability.",
    sections: [
      {
        title: "Progression & Economy",
        items: [
          "Upgrade costs and growth rates have been substantially increased across the board — the second turret is now a ~25-35 minute milestone rather than a sub-10-minute purchase, and late-game slots take multiple real-time hours to reach.",
          "Worker extra-slot unlocks now require both an upgrade-track level and a sector level (level 22 for the second slot, level 42 for the third), and their Flux+Cores surcharges have roughly quadrupled.",
          "XP gain, income rates, enemy wave budget, and mining yields were all scaled to match the stretched timeline — a session that previously peaked in one hour now rewards hours-long and overnight play equally.",
          "Foundry yield was retuned from +12% per level to +5% per level so late-game stacking stays inside the slower economy curve.",
          "Prestige now requires substantially more gold and gems, keeping late-game players invested in defending what they've built rather than refreshing immediately.",
          "New runtime achievement tiers: 4 h, 8 h, and 24 h (legendary). New level gates at 50 and 75.",
        ],
      },
      {
        title: "Turret & Defense Structure HP",
        items: [
          "Turrets now have a structural HP pool. Enemies that reach and hammer a turret can crack it: when HP hits zero the turret breaks for ~80 seconds and respawns at half HP.",
          "Turret HP scales with the turret upgrade track and the shield upgrade. All incoming turret damage flows through a single funnel so future threat types are automatically covered.",
          "Active turret count is now dual-gated by upgrade level and sector level — the second slot opens at sector 2, the third at sector 8 — matching the worker-slot pattern.",
          "Turret targeting now gives a priority bonus to enemies actively chasing workers near the home district, so sentinels don't ignore a brute marching on a miner while picking off stragglers at max range.",
        ],
      },
      {
        title: "Scout HP, Retreat & Speed",
        items: [
          "Scouts now have structural HP and a retreat state: below 50% HP the scout sprints home, heals at the pad, and redeploys once recovered to 90%.",
          "A dead scout reboots for ~20 seconds then respawns at full HP — losing both scouts simultaneously creates a real cleanse vulnerability window.",
          "Scout movement speed increased from 0.60 to 0.78 to offset the awareness overhead of routing around hostile lanes.",
          "Scout pair-up now triggers with two active scouts instead of three, making the multi-scout synergy useful from the moment you buy the second scout upgrade.",
        ],
      },
      {
        title: "Sentinel HP & Cleanse",
        items: [
          "Sentinels now have a much larger HP pool than scouts and don't retreat until 35% HP, reflecting their heavier tank role. They heal faster at the home pad and reboot for ~40 seconds on death.",
          "Sentinels gained a new cleanse priority that overrides normal combat: when a corrupted worker is visible, the sentinel moves toward it and fires a purple beam until the corruption is purged.",
          "Cleansing a worker rewards flux and cores and initiates a worker reboot; the worker returns uncorrupted after a 60-second cooldown.",
          "Sentinel kill credit only registers when the sentinel lands the lethal hit — cleansing a corrupted worker does not count toward sentinel kills.",
        ],
      },
      {
        title: "City HP & Energy Modulation",
        items: [
          "The home district now has a real HP pool. Brutes, leeches, and other enemies can deal structural damage when they reach it.",
          "City integrity directly modulates energy production: full HP gives 100% energy; a fully destroyed district floors at 25%, compounding economic pressure during active sieges.",
          "The district slowly regenerates when no combat enemies are nearby, giving players an incentive to break sieges rather than letting them drag.",
        ],
      },
      {
        title: "Enemies Targeting Structures",
        items: [
          "Combat enemies can now pivot between workers, turrets, scouts, sentinels, and the city based on per-kind priority weights.",
          "Brutes are siege units — they weight turrets and the city higher than before. Sappers prefer turrets. Rushers hunt scouts. Raiders and wisps chip at the city. Phantoms assassinate sentinels.",
          "Contact damage against non-worker targets is filtered by per-class armor: turrets are moderately armored, sentinels very heavily armored, the city lightly armored.",
          "Enemy archetypes (flanker lead, ghost reposition, squad bearing spread) still activate only when targeting workers; structure pursuit uses direct chase.",
        ],
      },
      {
        title: "Missile Silos",
        items: [
          "Missiles have been separated from the turret loop into a dedicated Missile Silo upgrade track.",
          "Silos fire long-range, slow-cadence shots: 400 px range (roughly 3× turret range), ~16-second reload, and high base damage that scales with the silo upgrade level.",
          "Silo missile physics differ from the old turret missiles — more speed, less steering, longer flight time — so they feel like long-range artillery rather than guided turret shots.",
          "Base turrets now always fire instant-hit beams. The Focused Beam upgrade extends turret acquisition range instead of switching fire modes.",
          "Autobuy includes the missile silo track and fast-tracks the first level when brutes or leeches are active.",
        ],
      },
      {
        title: "Worker Abilities & Variance",
        items: [
          "Each worker now has a seeded personality: speed variance (±12%), fear variance (±20%), and a harvest bias (±15%) that tilts the individual toward or away from their preferred node tier.",
          "Miners accumulate an overclock bonus while continuously mining without taking damage — after 120 ticks the crit chance for the next mining hit increases by 10%.",
          "Runners gain a sprint burst when evading with high panic: 1.5× speed for 90 ticks once every 600 ticks.",
          "Drones passively discount the corruption avoidance penalty for resource nodes they're within scan range of, slightly broadening safe harvesting options near moderate corruption.",
          "All workers deal light retaliation damage to attackers when not in recovery. Damage scales with the bot upgrade track.",
          "Worker evasion persistence now cascades super-linearly with enemy count — a single pursuer barely extends the evade timer, but a real surround compounds hard.",
        ],
      },
      {
        title: "Void Warden Corruption",
        items: [
          "A new late-game threat arrives at tier 4+: the Void Warden — a slow, tanky infester that bypasses normal combat and seeks isolated workers.",
          "If a warden reaches a worker and stays adjacent for ~7 seconds, the worker becomes void-corrupted: it freezes in place, drains nearby resource nodes, and can only be destroyed by sentinel cleanse beams.",
          "Corrupted workers are immune to enemy contact damage and turret/scout fire. They render with a purple body, a pulsing void ring, and a position shake that intensifies over time.",
          "Healthy workers within reporting range of a corrupted ally flag the infestation, making it visible to sentinels across the full map even beyond the sentinel's vision radius.",
          "Wardens spawn on their own 2-minute timer, not through the normal wave budget, and at most one warden and one corrupted worker are active at a time.",
          "Killing a warden before it attaches counts toward combat stats. Successful attachment removes the warden without rewards — so letting it attach is always the worse outcome.",
        ],
      },
      {
        title: "Achievements",
        items: [
          "Four new corruption-category achievements: First Light (first cleanse), Cut the Thread (kill a warden before it attaches), Quarantine Protocol (5 cleanses in one run), and Void Outbreak (legendary — survive with 3+ simultaneously corrupted workers for 30 continuous seconds).",
          "Four new long-session survival achievements: 4 h, 8 h, and 24 h runtime milestones plus sector level 50 and level 75 progression gates.",
          "58 achievements total.",
        ],
      },
      {
        title: "Tests & Architecture",
        items: [
          "138 tests across four files: 96 in the main simulation suite covering all new subsystems, 25 AI behavior tests, 10 interaction-achievement tests, and 7 version-check tests.",
          "New subsystem: workerCorruption.ts (warden attach, node drain, worker reporting).",
          "New subsystem: missileSilos.ts (silo targeting, fire cadence, damage).",
          "advanceGame step order extended with stepWardenSpawn (after stepSpawns) and stepWorkerCorruption (after stepCorruption).",
        ],
      },
    ],
  },
  {
    version: "2.4.5",
    badge: "Surround Pressure",
    summary:
      "Worker survival and combat-readability release. Workers now take harder punishment when they get properly boxed in, live enemy bodies slow escape routes, and shielded enemies read as a real two-layer threat instead of a single mixed health bar.",
    sections: [
      {
        title: "Combat Pressure",
        items: [
          "Worker combat detection widened slightly so close-range contact starts registering sooner.",
          "Incoming worker damage now scales up when multiple attackers are already in contact, making true surround situations much harder to escape cleanly.",
          "The multi-enemy pressure change stays scoped to close combat; it does not alter worker flee logic or node selection rules.",
        ],
      },
      {
        title: "Worker Blocking",
        items: [
          "Live enemy hitboxes now slow workers down before contact, so crowded lanes trim forward progress instead of letting crews slide through bodies at full speed.",
          "Enemy bodies only slow movement and prevent easy lane slipping; they no longer apply a hidden knockback force that shoves workers away from the threat.",
          "Only live enemies block movement; dying enemies still fade out visually without continuing to affect the sim.",
          "Worker target scoring and flee-direction retargeting now explicitly ignore death-fade enemies so visual corpses cannot scare workers off useful nodes.",
        ],
      },
      {
        title: "Shield Layer",
        items: [
          "Shielded enemies now show a distinct cyan shield bar above their HP bar, plus a ring/glow overlay that makes the outer layer obvious in the field.",
          "Shield damage is consumed before HP, but overflow no longer spills through to health in the same hit. Once a shield breaks, the next hit is what starts cutting HP underneath.",
          "All shield-carrying enemies still have normal HP underneath the shield layer; the shield is a buffer, not the whole health pool.",
        ],
      },
      {
        title: "Tests",
        items: [
          "Added coverage for heavier multi-attacker worker damage, worker-vs-enemy blocking, shield-first damage routing without HP spillover, and worker targeting around death-fade enemies.",
        ],
      },
    ],
  },
  {
    version: "2.4.3",
    badge: "Flee Routing",
    summary:
      "Worker routing follow-up for the commitment pass. When a worker has been pushed off a node and is coasting through the last safe part of an evasion path, it now looks for a useful resource node ahead instead of blindly returning to the abandoned assignment. Workers are also a little more stubborn at active nodes: light enemy pressure no longer forces a retreat until damage actually lands, while target selection now penalizes nodes with clustered hostiles nearby.",
    sections: [
      {
        title: "Worker Routing",
        items: [
          "Workers in persistent evasion now scan along their flee direction once immediate threats clear.",
          "If a safe node is ahead within the flee lane, the worker can retarget to it while still moving away, reducing wasted travel after being forced off a resource.",
          "The scan rejects nodes behind the worker, far off the flee lane, too far ahead, or behind a threatened path, so panic movement still prioritizes survival.",
          "Harvesting workers now hold position under one or two nearby enemies until they actually take damage; three or more nearby enemies still force an early retreat.",
          "Worker target scoring now adds an explicit close-enemy count around each node, so a crowded resource becomes less attractive even before the path threat score dominates.",
        ],
      },
      {
        title: "Tests",
        items: [
          "Added worker-AI coverage for safe flee-direction retargeting, blocked-path refusal, stubborn harvesting under light pressure, swarm-triggered retreat, and crowded-node avoidance.",
        ],
      },
    ],
  },
  {
    version: "2.4.2",
    badge: "Commitment Pass",
    summary:
      "Field-feel patch for the 2.4 line. Turret missiles now get a small terminal grace window after launch without ever retargeting, brutes keep their target long enough to stop twitching, workers commit much harder to resource nodes, and corruption residue lingers longer so purge pressure is easier to read.",
    sections: [
      {
        title: "Field Feel",
        items: [
          "Turret missiles remain locked to their original target, but now get a small launched-flight grace radius so shots that arrive just behind a moving enemy still connect.",
          "If the original target dies right before impact, a missile close to that death-fade position now resolves cleanly there instead of feeling like it vanished a frame early.",
          "Missiles still never retarget, never splash onto another enemy, and still fizzle if the original target cloaks, disappears, or dies outside the small grace radius.",
          "Brutes now hold a valid target for short refresh windows, smoothing slow tank movement and reducing path jitter while preserving their direct-march pressure.",
        ],
      },
      {
        title: "Worker Commitment",
        items: [
          "Workers now treat distant hostiles as less urgent: proactive evade range, harvesting evade range, path-fear scoring, and panic persistence were all trimmed so crews stay on resources longer.",
          "Partially mined current targets now get a stronger finish bias, so workers are less likely to abandon nearly completed nodes for a fresh deposit unless the alternative is clearly better.",
          "Recently worked resource bars now leave a fading ghost segment and small deterministic particles over the mined portion, making interrupted progress fade visually instead of simply snapping smaller.",
          "Resource nodes do not regenerate mined HP from idleness; the new deterioration cue is visual only.",
        ],
      },
      {
        title: "Corruption Linger",
        items: [
          "Passive corruption cleanup now runs more slowly, leaving toxic residue on the field longer after corruptors detach or die.",
          "Scout cleansing, purge rewards, corruption spread, and active anti-corruption upgrade value are unchanged.",
        ],
      },
      {
        title: "Tests",
        items: [
          "Added coverage for missile terminal grace/no-retarget behavior, slower corruption residue cleanup, brute target stability, worker harvesting commitment, and partially mined target stickiness.",
        ],
      },
    ],
  },
  {
    version: "2.4.1",
    badge: "AI Polish",
    summary:
      "Correctness and feel pass on the 2.4.0 AI overhaul. Worker panic duration trimmed so drones return to nodes faster after clearing a threat, scouts stay away from field edges, and enemy squads now visibly spread to six distinct approach angles instead of collapsing to two. Group dispersal is also now ordering-consistent — same-kind workers push apart uniformly regardless of spawn order.",
    sections: [
      {
        title: "Behavior Fixes",
        items: [
          "Worker panic duration reduced from 80 → 70 ticks. Regroup centroid bias partially offsets drift during prolonged evasion, but workers now return to nodes more reliably after mid-field skirmishes.",
          "Scouts now apply soft edge-repulsion nudges in all three movement paths (sweep, standby, patrol), preventing them from drifting into screen corners and getting stuck.",
          "Enemy squad bearing spread now uses real 60° world-space angles (6 distinct buckets) instead of collapsing to a ±1 parity toggle — squads visibly encircle their target rather than splitting into just two approach lanes.",
          "Same-kind group dispersal is now compute-then-apply: all workers read the same post-movement snapshot before any repulsion is written, so early workers no longer push later workers' centroids during the same tick.",
        ],
      },
      {
        title: "Code Quality",
        items: [
          "GitLab container release builds now only run automatically on main and dev. Each release build publishes the commit SHA, :latest, and the package.json version tag, dev builds retain :dev, and a preflight registry check fails duplicate version tags before they can be overwritten.",
          "Worker target scoring moved from factories.ts into src/game/ai/workerTargeting.ts, removing the inverted factories → subsystems import dependency.",
          "Worker AI helpers (threat memory, anti-corner evasion, region pull, group dispersal) consolidated into src/game/subsystems/workerAI.ts.",
          "Contested-node map and nearby-ally counts are now precomputed once per call rather than recomputed per candidate, reducing O(n²) work per enemy tick.",
          "16 tests in aiBehavior.test.ts now cover worker path safety, archetype targeting, squad bucketing, sentinel intercept priority, scout finish-bias, sticky retarget, ambusher dash, ghost reposition, group dispersal, save migration, and threat-field path weighting.",
        ],
      },
    ],
  },
  {
    version: "2.4.0",
    badge: "AI Overhaul",
    summary:
      "Workers, enemies, sentinels, and scouts all picked up proper judgement. Workers now have individual personalities and field territories — miners push left and brave threats, runners roam mid-field, drones work the right sector and play it safe. Same-kind group dispersal, low-hp regional homing, and smoother evasion curves round out the worker feel. Enemies split into archetypes — flankers arc in, ambushers stalk then dash, ghosts reposition behind workers during cloak, and same-squad attackers spread across bearing buckets for emergent flanking. Sentinels intercept between threats and their worker victims, and scouts weight corruptor kills by corruption rate while alternating between finish-the-node and stop-the-bleed cleanse priorities.",
    sections: [
      {
        title: "Worker Personalities & Territories",
        items: [
          "Each worker kind has a preferred field region: miners claim the left sector, runners roam the mid-field corridor, drones occupy the right. Node scoring adds a region-distance penalty so workers stay in their zone unless a clearly better node pulls them out.",
          "Per-kind courage: miners have a 0.6× path-fear scale (will cut through moderate threat), drones are 1.3× cautious and take safer routes, runners are in between.",
          "Same-kind group dispersal: when 2+ peers of the same kind cluster within the worker's groupRepelRadius, a centroid-repulsion force scales with crowd size — so 4 miners bunched together are pushed apart harder than 2.",
          "Low-hp regional homing: below 50% HP (hurt but not yet in full recovery), workers nudge toward their region center each tick — injured miners drift left, drones right — instead of all streaming to the same home pad.",
          "Workers already at their node now hold their ground until an enemy closes within 56 px (down from 92), so they finish a harvest under pressure if they have a clear line out.",
          "Evasion direction blend shifted to 70/30 old/new (was 45/55) and persist ticks extended to 80 (was 48), producing smooth flight curves instead of per-tick direction snapping.",
          "Retarget interval extended and sticky threshold tightened — a candidate needs a 28% score advantage (was 15%) to override the current node assignment.",
        ],
      },
      {
        title: "Worker AI",
        items: [
          "Target selection scores nodes by path safety (sampled along start/midpoint/destination), progress bias (freshly respawned or already being mined), corruption tolerance (non-miners hard-avoid heavily corrupted nodes), and contested-by-evading-workers penalty.",
          "Contested penalty is now quadratic — a second worker on a node is tolerable, a third is a strong deterrent, so workers spread across nodes rather than piling on the best one.",
          "Evasion adds anti-corner logic — when a projected flight path would hit a wall, the escape vector rotates to the lowest-threat candidate heading.",
          "Per-worker threat memory (EMA of nearby enemy weight) drives the regroup trigger and scales panic with sustained exposure.",
        ],
      },
      {
        title: "Enemy Archetypes",
        items: [
          "Direct archetype (mite, rusher, brute) pursues straight; brutes now anchor and ignore crowding so they march through groups instead of orbiting.",
          "Flankers (raider, wisp) aim at the worker's predicted future position, blending a tangential component so they arrive along an arc.",
          "Ambushers (sapper) approach slowly until they close inside the dash trigger, then burst at ~1.8× speed for a short window.",
          "Ghosts (phantom) reposition behind the worker's movement vector during the cloaked portion of the cycle.",
          "Same-squad enemies (spawned within the same tick bucket) share a squad id and pick bearing buckets with the fewest competitors, producing emergent flanking.",
          "Target selection is archetype-aware — direct archetypes prefer wounded or stationary workers; flankers and ambushers prefer isolated, unalert workers; zappers prefer targets with fewest nearby allies and fewest hostile competitors.",
        ],
      },
      {
        title: "Sentinels",
        items: [
          "Target priority weighs the threat's distance to the nearest worker, not just distance to the sentinel. A brute near a worker outranks a closer brute that's drifting alone.",
          "Move to an intercept point between the threat and that threat's worker victim (predicting worker position forward by SENTINEL_AI.interceptLeadTicks) so sentinels feel like bodyguards instead of chasers.",
          "Patrol position blends homeX with the active-worker centroid so late-game workers deployed off-center still receive cover.",
        ],
      },
      {
        title: "Scouts",
        items: [
          "Corruptor scoring now multiplies by the corruptor's per-tick rate (blights count extra) and the corruption level of the node they're attached to — a blight on a 95%-corrupt node is now a priority kill.",
          "Node cleansing alternates between finish-job bias (nodes near the cleanse threshold) and stop-bleed bias (nodes actively being corrupted) based on which pile is larger.",
          "Pair-up routes a second scout onto any node over the pair threshold once three or more scouts are live, so multi-scout synergy actually fires on the worst nodes.",
        ],
      },
      {
        title: "Balance & Save",
        items: [
          "New balance blocks: AI_THREAT, ENEMY_ARCHETYPE, ENEMY_AI, WORKER_AI, SENTINEL_AI, SCOUT_AI — all existing constants preserved.",
          "Schema bumped to 5; old saves migrate in place with default values for the new entity fields (ResourceNode.workTicks, Agent.threatMemory, Enemy.archetype/squadId/dashTicks).",
        ],
      },
    ],
  },
  {
    version: "2.3.3",
    badge: "Signal Trim",
    summary:
      "Small HUD polish patch plus a shell-and-balance trim. One-shot event cards keep their distinct short-lived card treatment without the oversized explanatory label or visible countdown, extra worker slots now wait for much later colony progression and premium resource unlocks, and the shell now checks `/version` for newer live builds so players can refresh into updates without guessing.",
    sections: [
      {
        title: "Tourist Click Polish",
        items: [
          "Clicking the tourist drone now keeps only the squish animation.",
          "The oversized white outline that briefly appeared around the tourist on click has been removed so the interaction reads as a tiny in-world easter egg instead of a selected UI control.",
        ],
      },
      {
        title: "Live Update Banner",
        items: [
          "The app shell now polls `/version` roughly every 5 minutes and again when the tab regains focus, then extracts a flat `x.y.z` version string from the response body.",
          "If that live version is newer than the currently running build, a banner appears with `Refresh`, `Close`, and `Don't Show Again` actions.",
          "The `Don't Show Again` action is intentionally session-only; it hides the current live version until reload or a newer version appears, but does not touch save data or add another persisted user setting.",
          "The hidden admin panel now includes a `Show Update Banner` action so the live-update banner can be exercised on demand without waiting for a real deploy.",
        ],
      },
      {
        title: "Worker Progression",
        items: [
          "Extra miner, runner, and drone bodies no longer appear as soon as their upgrade track hits level 3 / 6.",
          "Second and third worker slots now also require sector levels 12 and 24, turning multi-worker tracks into deliberate mid-to-late and late-game unlocks instead of an early snowball.",
          "Those two slot-unlock purchases now also charge both Flux and Cores, so expanding the roster competes with other late-game systems instead of being a pure gold check.",
          "Upgrade tile copy now calls out the sector-level and premium-resource gates directly so the delayed deployment reads as intended rather than feeling like a hidden rule.",
        ],
      },
      {
        title: "Turret Missile Tuning",
        items: [
          "Homing missiles no longer retarget when their chosen enemy dies first.",
          "Instead, a missile whose target dies or cloaks before impact now fizzles out immediately, trimming the accidental follow-through damage that made the missile buff read too hot.",
        ],
      },
      {
        title: "Missile Click Interaction",
        items: [
          "Clicking an in-flight missile to unlock `Warhead Whisperer` now freezes the missile gold in place for 1 second, then detonates it in a spreading gold starburst explosion that awards 50 gold.",
          "After a successful click, all missiles become non-interactive for 30 seconds before the next shot is eligible.",
          "The white border that briefly appeared around clicked missiles has been replaced by the full gold-freeze and explosion sequence.",
        ],
      },
      {
        title: "Event Card Copy",
        items: [
          "Removed the extra `ONE SHOT SIGNAL` label from one-shot event cards.",
          "Removed the visible duration counter from one-shot cards so they no longer read like timed modifiers.",
          "One-shot cards now linger for their HUD lifetime, then fade out smoothly instead of showing a ticking countdown.",
          "One-shot events now use the same compact chip size as normal timed events instead of the larger custom card footprint.",
          "Event chips now refuse to shrink or wrap under heavy overlap, so crowded lanes stay as a horizontal scroller instead of collapsing labels into stacked multi-line pills.",
          "Clicked event cards now keep the inspection state subtle by dimming their existing leading dot instead of adding extra labels or badges.",
          "The click feedback itself is now a small pond-ripple pulse centered on that leading dot instead of a louder full-card pulse.",
          "Polished the desktop top-right upgrade rail spacing so it sits closer to the sector card and no longer crowds the resource row, and slimmed its horizontal scrollbar to reduce chrome weight.",
          "The in-field achievement ribbon now renders newest unlocks first, so fresh badges appear on the left edge and push older ones rightward.",
          "Clicking an achievement badge in that ribbon now opens the archive already filtered to the right category, scrolls the matching row into view, focuses it, and flashes it for quick orientation.",
          "That target-row glow now pulses twice instead of holding as a static cyan halo, making the landing point easier to catch at a glance.",
          "The cyan target glow now also fades all the way back out at the end of that pulse cycle instead of snapping off abruptly.",
          "Event chip tooltips now show a rarity label (Common / Uncommon / Rare / Legendary) below the event name, derived from each event's spawn weight.",
        ],
      },
    ],
  },
  {
    version: "2.3.0",
    badge: "Hidden Signals",
    summary:
      "Late-game pressure and secret-interaction pass. Leeches still bypass worker targeting and charge the home district directly, late-game shields still add a sustained-fire check, and the release now layers a much broader click-driven hidden system on top: inspectable event cards, one-shot event linger/backdrops, a recoverable broken drone, anomaly/projectile/corpse targets, tourist repeat-click chains, and UI/speed-sequence secrets.",
    sections: [
      {
        title: "Leech Homing Behavior",
        items: [
          "Leeches now bypass worker targeting entirely and drive straight for the home district (500, 490) as soon as they spawn. The drain mechanic is unchanged — once within 100 px of the home anchor they start siphoning gold and energy every combat tick.",
          "This makes leech pressure read clearly on the battlefield: a lone leech cutting a lane to the colony is an obvious turret/sentinel priority call, rather than a vague chaser mingling with other hostiles.",
        ],
      },
      {
        title: "Enemy Shields",
        items: [
          "Three late-game enemies now carry a regenerating shield layer that absorbs damage before their HP pool: phantom (10-HP shield, HP unchanged), zapper (20-HP shield, HP cut from 45 → 35), leech (50-HP shield, HP cut from 70 → 30).",
          "All turret, sentinel, scout, and focused-beam damage now flows through the new `damageEnemy()` helper in `enemyUtils.ts`, which deducts from the shield first and spills overflow into HP. This preserves existing balance intent while adding a fresh meaningful defensive layer.",
          "Shields regenerate at 0.25 HP/tick after 90 ticks (~3 s) without taking damage. Any hit — to shield or raw HP — resets the regen delay, so sustained fire prevents regen while strafing or pauses in incoming fire let shields recover.",
          "New render pass: shielded enemies show a dashed cyan ring whose opacity tracks current shield %, a soft blue outer glow, and a thin shield bar above the HP bar. Regenerating shields pulse subtly to telegraph recovery.",
          "Sentinel kill-credit now checks effective lethal damage after shield absorption, so shield-absorbed hits don't falsely award sentinel kill achievements.",
          "Save migration adds shield fields with full-shield defaults so mid-combat saves from before this change don't load with 0-shield enemies.",
        ],
      },
      {
        title: "Event Cards & One-Shots",
        items: [
          "All 12 event defs now share the same inspectable footer lane. Timed events stay as the familiar pill-style cards, while the 3 one-shot events (`Cache Discovery`, `Pirate Caravan`, `Echo Signal`) now linger for about 10 seconds as dedicated cards instead of disappearing immediately after their mechanical effect fires.",
          "Mechanical duration and HUD visibility are now split: `durationTicks` still controls gameplay modifiers, `hudDurationTicks` controls how long the event card/backdrop stays visible, and `ActiveEvent.revertOnExpire` distinguishes revertable timed effects from display-only one-shots.",
          "Each of those one-shot cards now also gets its matching short-lived backdrop again because the footer/event-backdrop stack keys off the same active-event entries.",
          "New inspection secrets hang off this lane: `Field Report` requires clicking all 12 event surfaces, `Stormwatch` triggers on `Dust Storm` or `Solar Flare`, and `Strange Tides` now keys off the full current event list instead of the older hard-coded 7-event count.",
        ],
      },
      {
        title: "Interactive Secrets",
        items: [
          "The tourist drone still unlocks `Taking Notes` on first click, but it now stays clickable after discovery, plays a short squish/bounce response on press, tracks distinct passes across the field for `Tour Guide`, and tracks total clicks for the legendary 50-click secret.",
          "Lost Drone is no longer passive. A damaged, cracked, greyed-out drone can now drift through the outer zone on late-game big-event rolls; clicking it recovers the unit, clears the field prop, unlocks the hidden achievement, and permanently adds an extra drone beyond the normal slot system.",
          "The old passive 3-event-stack secret is now an explicit field target: when 3 event cards overlap, a dedicated anomaly artifact appears until clicked. Additional field-only secrets now unlock from clicking zapper bolts, in-flight turret missiles, and enemies during their death-fade window.",
          "The shell now contributes secrets too: opening the achievements modal after finding a hidden achievement unlocks `Archivist`, clicking the version badge unlocks `Patch Notes`, and `Manual Override` requires the exact `1x -> 4x -> 1x` speed sequence with a 10–60 second wait before the reset click.",
        ],
      },
    ],
  },
  {
    version: "2.2.12",
    badge: "True Viewport",
    summary:
      "Fixes the field card footer — active events (Signal Drought, Xeno Bloom, etc.), FieldStatsStrip, and the upgrade rail — being invisible on iPadOS landscape. Two cooperating bugs: the app shell used `100svh` which WebKit misreports when the URL bar is present, and the field card had no explicit height so it could grow taller than its grid cell and push its absolute footer off-screen.",
    sections: [
      {
        title: "iPad Event HUD Fix",
        items: [
          "The field card now has `lg:h-full overflow-hidden` so it is hard-clamped to its grid cell height at the desktop breakpoint. Without this, the card could grow past the viewport bottom, taking its `absolute bottom-0` footer — events, stats strip, upgrade rail — with it, where it was clipped by the grid's `overflow-hidden`.",
          "The app shell now uses `100dvh` (dynamic viewport height) instead of `100svh`. WebKit misreports `svh` on iPadOS when the URL bar is visible, returning the full physical height rather than the visible area. `dvh` tracks the actual usable viewport and is supported on Safari 15.4+ (all currently shipping iPadOS versions).",
          "The `lg` footer inset is now calibrated to the actual footer height (stats strip only at `lg` since the upgrade rail is hidden): `lg:mb-[83px]` with active events, `lg:mb-[42px]` without. This removes the gap that appeared between the canvas and the events bar after the card height was clamped.",
        ],
      },
      {
        title: "Events Bar & Title Polish",
        items: [
          "The events bar is now always visible in the footer. When no events are active it shows a muted 'No ongoing events' placeholder so the footer height — and therefore the canvas size — stays stable instead of jumping when events start or end.",
          "The title reflows: 'NEXUS DRIFT' stays at full size, '//' acts as a tall inline divider, and 'purge wing online' sits inline at a smaller size with a downward offset so it tucks beneath the slashes without consuming extra vertical space.",
        ],
      },
    ],
  },
  {
    version: "2.2.11",
    badge: "Visible Chrome",
    summary:
      "Top-chrome controls now stay accessible on smaller screens, iPad desktop layouts reserve enough space for live events without clipping the field, and the favicon stack now covers more browsers with PNG, ICO, touch-icon, and manifest fallbacks.",
    sections: [
      {
        title: "Responsive Controls",
        items: [
          "Public speed controls and the New Game action now stay in the header chrome on every breakpoint instead of dropping below the field on smaller screens.",
          "The desktop top-right upgrade rail now opens its tooltips downward, matching its new position near the top of the viewport.",
        ],
      },
      {
        title: "Footer HUD Fit",
        items: [
          "The app shell now uses dynamic viewport sizing (`100dvh`) plus safe-area bottom padding, replacing the earlier `100svh` sizing that WebKit misreports on iPadOS Safari when the URL bar is visible — the field card and its absolute footer now stay inside the visible viewport.",
          "Active events are now anchored inside the footer HUD stack itself instead of living in card flow, so the event strip remains visible across all breakpoints.",
          "The field now reserves extra bottom inset above the overlay footer on every breakpoint, keeping the event HUD visible without chopping it off at the bottom edge.",
        ],
      },
      {
        title: "Favicon Compatibility",
        items: [
          "Added multi-format favicon links in `index.html`: SVG, ICO, 32px PNG, 16px PNG, `shortcut icon`, Apple touch icon, and a web manifest.",
          "Shipped generated `favicon.ico`, `favicon-32x32.png`, `favicon-16x16.png`, `apple-touch-icon.png`, and `site.webmanifest` assets so older browsers have a non-SVG fallback path.",
        ],
      },
    ],
  },
  {
    version: "2.2.10",
    badge: "Clear Margin",
    summary:
      "Desktop iPad layout now keeps the footer and top-chrome HUD visible without covering the field, and a new coarse-pointer low-FX path removes the Safari lag regression that the earlier layout pass exposed.",
    sections: [
      {
        title: "iPad Safari Performance",
        items: [
          "New `useLowFxMode` detects coarse-pointer `lg` desktop layouts such as iPadOS landscape Safari and lets the presentation layer swap to cheaper FX without touching gameplay.",
          "The base background and event backdrops now use static gradient / glow variants in that mode instead of the most expensive moving starfield, particle-loop, and long-lived blur animation paths.",
          "Field labels keep their readable foreground text but drop the extra SVG blur shadow in low-FX mode, removing an expensive filter pass from the battlefield render.",
        ],
      },
      {
        title: "iPad Desktop Layout Fit",
        items: [
          "On `lg` layouts, the field footer stays as an overlay for performance instead of moving into normal flow.",
          "The battlefield now reserves bottom inset space above that overlay, which preserves the city/home strip on iPadOS landscape and keeps the crews/integrity/combat rail fully visible.",
          "The upgrade indicator rail now moves out of the footer and into an absolutely-positioned top-right desktop chrome band, so it no longer pushes the resource bar or shrinks the battlefield.",
          "This avoids the heavy relayout path that made the earlier iPad desktop fix laggy while still preventing the footer from hiding field content.",
        ],
      },
      {
        title: "Branding Metadata",
        items: [
          "The site favicon and touch icon now use the branded `nexus-drift` mark.",
          "Social embeds continue using the existing `og-image.png` artwork, so link previews keep the wide hero image instead of switching to the favicon.",
        ],
      },
      {
        title: "Project Chrome",
        items: ["The top metadata row now includes a direct GitLab source link beside the version badge."],
      },
      {
        title: "Contributor Tooling",
        items: [
          "The full `.claude/` directory is now treated as local tooling noise and removed from repo tracking, so editor/agent settings stay local while GitLab keeps project source clean.",
        ],
      },
    ],
  },
  {
    version: "2.2.7",
    badge: "True Signal",
    summary:
      "Achievement tracking is now aligned with real gameplay outcomes: synthwave unlocks its own secret badge, purge milestones count cleansed nodes, sentinel kills require a lethal sentinel hit, and Immaculate Grid no longer auto-completes on a fresh save.",
    sections: [
      {
        title: "Achievement Integrity Fixes",
        items: [
          "Konami synthwave now unlocks the hidden `synthwave` achievement instead of incorrectly granting `drift_heard`.",
          "Purge achievements now count completed node cleanses rather than corruptor deaths.",
          "Sentinel kill credit is awarded only when a sentinel lands the lethal hit, eliminating false positives from shared targets.",
          "Immaculate Grid now requires every active worker to be at full health while hostiles are actually on the field.",
        ],
      },
      {
        title: "Scout Cleanse Follow-Through",
        items: [
          "Scouts now keep sweeping partially-cleaned nodes until they cross the cleanse threshold instead of abandoning them once residue drops below the old targeting cutoff.",
          "This makes cleanse completion, purge stats, and related achievements internally consistent again.",
        ],
      },
    ],
  },
  {
    version: "2.2.6",
    badge: "Locked On",
    summary:
      "Turrets now fire visible homing missiles instead of instant shots. A new Focused Beam upgrade (tier 4+) unlocks instant-hit fire for close targets while missiles handle the longer range.",
    sections: [
      {
        title: "Turret Missile Rework",
        items: [
          "Turrets default to firing homing missiles that travel visibly and steer toward their target each tick; damage is applied on impact rather than instantly.",
          "Missiles receive a 15% damage bonus to preserve DPS relative to the previous instant-shot baseline.",
          "Missiles fizzle harmlessly if their target dies or cloaks mid-flight.",
          "Missile render: a tiny rocket figurine (red nose, grey body, red fins, orange engine flame) that rotates to face its heading.",
        ],
      },
      {
        title: "Focused Beam Upgrade",
        items: [
          "New `focusedBeam` upgrade track (minTier: 4, cost: 600g + 2 cores, growth ×1.35). Unlocks instant-hit beam fire for targets within base 90px + 8px per level.",
          "When the target is within beam range, the turret fires instantly (classic behaviour); beyond beam range it falls through to the missile path.",
          "The beam's short range ensures missiles remain relevant as the base turret range scales up late-game.",
        ],
      },
    ],
  },
  {
    version: "2.2.5",
    badge: "Crowded House",
    summary:
      "Each worker kind can now field up to three units — slots unlock at upgrade levels 3 and 6. Workers spawn at staggered home pads and activate or deactivate as upgrade levels change.",
    sections: [
      {
        title: "Multiple Workers Per Kind",
        items: [
          "Miner, runner, and drone tracks each support three simultaneous units. Slot 2 unlocks at upgrade level 3, slot 3 at level 6.",
          "All nine agents are pre-allocated in the initial state; inactive slots consume no CPU — movement, mining, combat, and rendering skip them.",
          "New `stepWorkerSlots` subsystem reconciles active count against the current upgrade level each tick; newly unlocked agents deploy from staggered home pads.",
          "Home pads offset by ±28 px horizontally per slot so workers don't stack at spawn.",
          "Schema version bumped to 3; `migrateGameState` defaults `active` to `true` for each kind's first agent in existing saves.",
        ],
      },
    ],
  },
  {
    version: "2.2.4",
    badge: "Informed Colony",
    summary:
      "Tooltip coverage pass — every interactive surface now explains itself on hover or focus, backed by a shared Tooltip primitive that replaces three hand-rolled implementations.",
    sections: [
      {
        title: "Tooltip System",
        items: [
          "New `useTooltip` hook in `src/hooks/useTooltip.ts` and `TooltipPanel` component in `src/components/Tooltip.tsx` extract the common hover/focus + position:fixed portal pattern shared by all HUD tooltips.",
          "EventChip, FieldStatsStrip, and UpgradeIndicatorRail refactored to use the primitive — same visual behaviour, ~80 fewer duplicated lines across those three files.",
          "Speed preset buttons (1×, 2×, 4×) now show a tooltip explaining what each multiplier does.",
          "New Game button shows a tooltip warning that it wipes the save.",
        ],
      },
    ],
  },
  {
    version: "2.2.3",
    badge: "Breathing Room",
    summary:
      "Enemies no longer pile on a cornered worker — a soft-repulsion pass makes them orbit at staggered angles instead of collapsing to zero distance.",
    sections: [
      {
        title: "Enemy AI — Soft Repulsion",
        items: [
          "Combat enemies now check how many other enemies are already contesting the same target within a 55px personal-space radius.",
          "If 2 or more enemies are crowding, this enemy blends its pursuit vector 60/40 with a tangential orbit component, arriving at a staggered angle rather than piling directly on top.",
          "Crowded enemies also hold 10px further back from the target than normal, giving cornered workers breathing room to evade.",
        ],
      },
    ],
  },
  {
    version: "2.2.2",
    badge: "Pressure Front",
    summary:
      "Five new events fill the event roster with threat-tone pressure: three sustained modifiers and two rare late-game shocks.",
    sections: [
      {
        title: "New Events",
        items: [
          "Core Breach (threat, tier 2): energy halved and corruption spread up 40% for 60s. Night-bias ×1.4.",
          "Hunter Pack (threat, tier 3): enemy speed +30%, turret cooldowns +15%, 2 rushers spawn on apply — 40s.",
          "Signal Drought (threat, tier 2): yields ×0.6, flux purge ×0.5 for 50s.",
          "Starcall (rare boon, tier 6, weight 0.12): yields ×2, energy ×1.5, bonus gems node spawns — 30s.",
          "Null Surge (rare threat, tier 7, weight 0.1): turret range halved, enemies +20% speed, one turret disabled on apply — 45s. Night-bias ×2.",
        ],
      },
    ],
  },
  {
    version: "2.2.1",
    badge: "Disruptor",
    summary:
      "A new late-game threat: the Zapper. This ranged enemy holds its distance and fires slow energy bolts that disable workers and turrets for several seconds on impact.",
    sections: [
      {
        title: "New Enemy — Zapper",
        items: [
          "Zappers appear from tier 7 onward. They hold at firing range rather than closing to contact, backing off if a target gets too close.",
          "Every ~90 ticks the zapper fires a zapper-bolt at the nearest worker or turret within range. The bolt travels visually and applies a disable on impact.",
          "Disabled workers freeze in place (task: Disabled) and disabled turrets stop firing. Both show a greyscale filter and a pulsing orange ring. The disable lasts ~7 seconds (210 ticks).",
          "Workers reboot automatically when an attacker kills them and they respawn; the disable clears on reboot.",
        ],
      },
    ],
  },
  {
    version: "2.2.0",
    badge: "Field Clarity",
    summary: "Visual polish pass — field decoration cleaned up for a cleaner, less cluttered battlefield.",
    sections: [
      {
        title: "Visual Polish",
        items: [
          "Removed the corner bracket markers from the home zone — the dashed border already defines the region clearly without the extra decoration.",
        ],
      },
    ],
  },
  {
    version: "2.1.0",
    badge: "Signal & Record",
    summary:
      "Two major quality-of-life systems land together: a fully structured activity log with category filtering and timestamps, and a 44-achievement roster with rarity tiers, category tabs, and a dedicated modal.",
    sections: [
      {
        title: "Activity Log Revamp",
        items: [
          "Log entries are now structured objects carrying a category, a simulation-tick timestamp, and a message — replacing the old plain string array.",
          "Eight categories drive distinct icons and colours in the log: system (cyan), combat (rose), mining (amber), corruption (fuchsia), event (violet), upgrade (emerald), achievement (gold), and ambient (dim white).",
          "The sidebar log panel now shows up to 40 entries (up from 6) in a scrollable list, newest first, with relative-age timestamps ('4s ago', '2m ago').",
          "A filter tab bar lets you narrow the feed to Combat, Corrupt, Upgrade, Event, or Awards entries.",
          "The newest entry is highlighted; all entries show their category label, icon, and age.",
          "A live pulsing dot in the log header confirms the feed is actively updating.",
          "Old saves migrate cleanly: legacy string entries are restored as system-category entries at tick 0.",
        ],
      },
      {
        title: "Achievements Revamp",
        items: [
          "Achievement count grows from 12 to 44, spanning six categories: Combat, Corruption, Mining, Progression, Survival, and Secret.",
          "Four rarity tiers: Common (white), Uncommon (cyan), Rare (violet), Legendary (amber). Each tier has distinct border, background, and badge colours in the ribbon and modal.",
          "New progression achievements: level 10/20/30, prestige 3/5, threat tier 10, all-upgrades-at-1 and all-at-5, Cores 50, Flux 100.",
          "New combat achievements: kill milestones at 10/500/1000, Phantoms ×5, Leeches ×3, Sappers ×10, first Sentinel kill, Turret Ace (level 8), Titan Slayer (25 Brutes).",
          "New corruption achievements: first purge, 50/200 purges, Pristine (corruptors alive but zero corrupted nodes), Triple Rot (3+ simultaneously), Full Spectrum (all three node types corrupted at once).",
          "New mining achievements: first crit, 25/100 crits, 1k/10k resources mined, Gold Hoarder (5k gold at once), Gem Collector (200 gems).",
          "New survival achievements: 15m and 30m runtime milestones, 2-hour Vigil, Equilibrium (95% colony health under hostile pressure), Immaculate Grid (all workers simultaneously at full HP).",
          "Five secret achievements, including the hidden Cascading Anomaly (3+ simultaneous events — legendary).",
          "Hidden achievements show as '???' placeholders until unlocked; an eye-toggle in the modal reveals or masks them.",
          "The achievements modal now has a category tab bar (with per-tab unlock counts), a completion progress bar, a rarity legend footer, and rarity-coloured rows.",
          "The field-card achievement ribbon uses rarity-coded badge colours and shows a running unlock count.",
          "Four new per-kind kill counters added to GameState.stats: phantomsKilled, leechesKilled, sappersKilled, sentinelKills. Old saves migrate with ?? 0 defaults.",
        ],
      },
      {
        title: "Bug Fixes",
        items: [
          "Fixed footer tooltip clipping: all HUD strip tooltips now use position:fixed with a viewport-anchored ref, escaping the overflow-x-auto scroll container that was silently clipping upward absolute tooltips.",
          "Fixed tooltip portal rendering to guarantee escape from all ancestor overflow/clip contexts.",
          "Fixed tooltip right-edge overflow: positions are now clamped to the viewport boundary.",
        ],
      },
    ],
  },
  {
    version: "2.0.0",
    badge: "Living Field",
    summary:
      "A major visual and UX pass — the field now breathes with event atmosphere, glanceable HUD indicators, smooth entity transitions, and a thorough overflow/clipping fix across all screen sizes.",
    sections: [
      {
        title: "Event Atmosphere",
        items: [
          "Each active event now drives a distinct full-screen backdrop effect: meteor streaks, solar corona pulse, emerald cache shimmer, red perimeter alert for pirate raids, violet xeno spore fog, amber dust-storm haze, and expanding echo scanner rings.",
          "Event HUD chips are now tone-coded (green boon, red threat, amber mixed) with hover/focus tooltips showing flavor text and a per-effect breakdown.",
          "EventDef now carries flavor, tone, and a structured effects list — the tooltip is the single source of truth for what each event actually does.",
        ],
      },
      {
        title: "Field HUD",
        items: [
          "New FieldStatsStrip: compact scrollable pill row at the bottom of the field card showing crews, integrity, turrets, scouts, sentinels, combat contacts, corruption pressure, threat tier, and combo — all with tone colours and detail tooltips.",
          "New UpgradeIndicatorRail: one glowing dot per visible upgrade, colour-coded by category (amber yield, cyan defense, fuchsia support, indigo elite). Dot brightness scales with level; a pulsing ring highlights affordable next upgrades.",
          "Both strips are now horizontally scrollable on narrow screens instead of wrapping to multiple lines.",
          "The verbose crew/task text line is replaced by the compact stats strip.",
        ],
      },
      {
        title: "Entity Transitions",
        items: [
          "Nodes, enemies, and agents fade in over ~20 ticks on spawn or respawn instead of popping into existence.",
          "Enemies play a short fade-out death animation (~18 ticks) before being removed from state.",
          "Temporary cache nodes fade out as they approach their despawn deadline.",
          "Agents fade in again after rebooting at a home pad.",
        ],
      },
      {
        title: "UI Polish & Bug Fixes",
        items: [
          "Fixed: UpgradeIndicatorRail tooltips were completely invisible — the overflow-x-auto scroll container was silently clipping all upward-pointing absolute tooltips via the CSS overflow interaction rule.",
          "Fixed: FieldStatsStrip pills were wrapping to two rows on narrow screens, causing tooltips to point into occupied UI space rather than the field.",
          "Fixed: EventChip tooltip was overflowing and clipping at card edges — switched to left-anchored layout with max-w viewport clamping.",
          "Fixed: all footer tooltips now clamp to max-w calc(100vw - 2rem) to prevent right-edge overflow on any screen size.",
          "Fixed: the stray tooltip arrow appearing with no body on the upgrade rail (overflow-hidden on the field card was clipping the tooltip panel but not the tiny rotated arrow).",
          "Fixed: FieldStatsStrip and UpgradeIndicatorRail outer wrappers were flex containers, causing the sidebar to bleed into the field at desktop widths — outer wrappers are now block-only positioning contexts.",
          "Fixed: the field card and sidebar were overflowing their grid columns, pushing the sidebar off-screen and letting the field consume ~95% of the viewport. Root cause: grid items default to `min-width: auto` which expands to intrinsic content width; the new pill strips with `overflow-x-auto` carried wide intrinsic widths that ignored the `1.45fr 0.85fr` proportions. Adding `min-w-0` to both grid children restores correct proportions.",
          "Version schema migrated: releases are no longer prefixed with a leading `0.` — the previous `0.2.0` becomes `2.0.0`, `0.1.5` becomes `1.5.0`, and the full history rolls forward in a consistent one-dot shift.",
        ],
      },
      {
        title: "Tablet & Responsive Layout",
        items: [
          "Desktop two-column layout now activates at lg (1024px) instead of xl (1280px), so 11-inch iPads in landscape (1194px CSS) get the full side-by-side field+sidebar view.",
          "h-screen lock, sector card absolute positioning, speed controls, resource pill reorder, and subtitle hide all now trigger at lg instead of xl.",
          "Sidebar scrolls independently at lg+. The layout stays fully usable in both landscape and portrait on iPad.",
        ],
      },
    ],
  },
  {
    version: "1.5.0",
    badge: "Code Hardening",
    summary:
      "Internal quality pass — save versioning, subsystem documentation, stricter linting, and expanded test coverage.",
    sections: [
      {
        title: "Save System",
        items: [
          "Save files now carry a schemaVersion field, enabling explicit migration paths as the game evolves.",
          "Migration always stamps the current schema version on load, so future version checks are unambiguous.",
        ],
      },
      {
        title: "Code Quality",
        items: [
          "Subsystem execution order in the game loop is now fully documented with per-step rationale.",
          "ESLint no-explicit-any rule elevated to error — any future type escapes will fail the build.",
          "Round-trip save/load tests added: data integrity, v1 back-compat, and post-restore NaN checks.",
        ],
      },
    ],
  },
  {
    version: "1.4.1",
    badge: "Field First",
    summary:
      "Layout overhaul for every screen size — the game field is now the focal point on mobile and desktop alike.",
    sections: [
      {
        title: "Layout",
        items: [
          "Game field is now the first thing below the title on mobile and vertical screens.",
          "Sector Level card moves below the fold on mobile so the field gets immediate focus.",
          "Resource pills, speed presets, and sidebar content follow the field on small screens.",
          "SVG field now fills its flex container properly — no more clipping on constrained viewports.",
          "Achievement badges moved inside the field card so they don't consume outer layout height.",
        ],
      },
      {
        title: "Desktop",
        items: [
          "Sector Level card collapses to a compact single-row bar at xl breakpoint.",
          "Description paragraph hidden on xl to recover vertical space for the field.",
          "Speed presets and New Game button integrated into the title row on xl.",
          "Max content width expanded to 1920px with wider gutters on large monitors.",
        ],
      },
    ],
  },
  {
    version: "1.4.0",
    badge: "Long Watch",
    summary: "Save persistence, day/night cycle, achievements, easter eggs, and idle-friendly UX polish.",
    sections: [
      {
        title: "Idle-Friendly",
        items: [
          "Colony state now saves to localStorage every 30 seconds and restores on reload.",
          "The simulation pauses cleanly when the tab is hidden, so returning does not trigger a catch-up burst.",
          "Speed presets (1x, 2x, 4x) are now visible in the main HUD instead of living only in the hidden admin panel.",
          "A 30-minute day/night cycle now shifts the battlefield sky over long runs.",
        ],
      },
      {
        title: "Achievements",
        items: [
          "Added 12 tracked achievements covering prestige, combat milestones, event coverage, and long-run survival.",
          "Unlocked achievements now appear in a ribbon under the resource bar and expand into a dedicated panel.",
          "Achievement state persists through save/load, including hidden unlocks.",
        ],
      },
      {
        title: "Easter Eggs",
        items: [
          "Konami code toggles a synthwave presentation mode.",
          "Typing drift anywhere in the app now wakes a hidden message in the log.",
          "A tourist drone can wander through mature colonies after a long enough real-time run.",
          "At high threat tiers, a lost drone can emerge from the outer zone and permanently join the roster.",
        ],
      },
      {
        title: "Polish",
        items: [
          "Workers now accumulate veteran ranks from nearby kills, gaining subtle movement speed bonuses and chevrons.",
          "Save migration backfills newly added fields so older local runs still load.",
        ],
      },
    ],
  },
  {
    version: "1.3.0",
    badge: "Deep Reserves",
    summary: "Two new resources, three new upgrade tracks, and Sentinel Mechs for the late-game.",
    sections: [
      {
        title: "New Resources",
        items: [
          "Flux: earned by cleansing corrupted nodes and killing Corruptors or Blights. Soft-caps at 200.",
          "Cores: dropped by Brutes, Phantoms, and Echo Signal elites. Spent on Sentinel and Archive upgrades.",
        ],
      },
      {
        title: "New Upgrades",
        items: [
          "Foundry (tier 3): boosts node yield by 12% per level. Costs Ore + Flux.",
          "Sentinel Mech (tier 5): deploys a heavy ground unit that hunts Brutes, Sappers, and Leeches. Costs Gold + Cores.",
          "Data Archive (tier 4): accelerates XP gain and increases prestige combo gain. Costs Flux + Cores.",
        ],
      },
      {
        title: "Economy",
        items: [
          "Flux now comes from scout cleanse ticks, node purge completions, and corruptor kills.",
          "Upgrade costs can now require multiple resource types instead of gold only.",
          "Autobuy now evaluates Flux and Cores affordability and can unlock Foundry and Sentinel paths.",
        ],
      },
    ],
  },
  {
    version: "1.2.0",
    badge: "Strange Tides",
    summary: "Six new enemy types, Cores drops, and a live random-event system reshape the mid-game.",
    sections: [
      {
        title: "New Enemies",
        items: [
          "Rusher (tier 3): fast straight-line darters that pressure turret clusters.",
          "Brute (tier 4): slow tank that absorbs turret fire and drops Core fragments.",
          "Sapper (tier 5): suicide unit that detonates near workers.",
          "Blight (tier 5): heavy corruptor variant that shrugs off scouts until arsenal level 3.",
          "Leech (tier 6): drains gold and energy when it slips near the home district.",
          "Phantom (tier 7): phases in and out of cloak, disappearing from turret targeting during its hidden window.",
        ],
      },
      {
        title: "Resources And Events",
        items: [
          "Added Cores to the resource state so late-game upgrade hooks can land without touching enemy logic again.",
          "Live event system now rolls seeded ambient modifiers and surprise encounters: Meteor Shower, Solar Flare, Cache Discovery, Pirate Caravan, Xeno Bloom, Dust Storm, and Echo Signal.",
          "Active timed events now surface in the HUD with countdown banners, and the admin panel can trigger each event manually for testing.",
        ],
      },
    ],
  },
  {
    version: "1.1.0",
    badge: "Slow Burn",
    summary:
      "Economy and drone rebalance. Slower pacing, weaker early drones, and cooperative cleanse synergy.",
    sections: [
      {
        title: "Balance",
        items: [
          "All upgrade growth rates increased — costs compound harder past level 15",
          "Ore income reduced; XP gain rate lowered for a longer mid-game",
          "Spawn intervals and wave budgets reduced — early game is calmer",
          "Prestige gates raised — prestige is now a meaningful milestone",
        ],
      },
      {
        title: "Anti-Corruption Drones",
        items: [
          "Drone movement speed roughly halved — they drift rather than zip",
          "Base cleanse rate halved; arsenal upgrades matter more",
          "Active drone cap starts at 2 (was 3); 4th active unlocks at scout level 8",
          "Multiple drones on the same corrupted node now cleanse faster (cooperative synergy)",
        ],
      },
    ],
  },
  {
    version: "1.0.0",
    badge: "Foundation",
    summary:
      "This is the first build that feels like it has a real spine. The sim is reproducible, the tuning lives in one place, and the code finally reads like something you can keep building on.",
    sections: [
      {
        title: "What Changed",
        items: [
          "Moved the game's balance knobs into balance.ts and used the cleanup to tune economy, corruption, scouts, turrets, and prestige pacing in one pass.",
          "Replaced Math.random() in the simulation with seeded Mulberry32 RNG, which makes long runs and odd bugs repeatable.",
          "Added the fourth scout unit so the late-game scout cap increase is backed by a real unit on the field.",
        ],
      },
      {
        title: "Under the Hood",
        items: [
          "Added a stricter production CSP plus ESLint and Prettier so the project is harder to break and easier to maintain.",
          "Split the old 953-line advanceGame.ts into focused subsystem files and pulled shared targeting logic into its own module.",
        ],
      },
    ],
  },
  {
    version: "0.8.0",
    badge: "Pressure Pass",
    summary:
      "This was the stop-the-late-game-from-wobbling release. Pressure still ramps, but it ramps in a way that feels fairer and easier to read.",
    sections: [
      {
        title: "Gameplay",
        items: [
          "Reworked progression and enemy counterplay so the colony doesn't swing as hard from panic to free farm.",
          "Fixed recovery mode and spawn pacing, which smoothed out the near-death breather loop that kept showing up in longer runs.",
          "Set clearer limits on anti-corruption scouts early on, then tuned around that cap.",
        ],
      },
      {
        title: "Polish",
        items: [
          "Tightened the scout marker silhouette so it stays readable once the screen gets busy.",
          "Lined up scout, worker, and turret home anchors so the field staging looks deliberate instead of a little off.",
        ],
      },
    ],
  },
  {
    version: "0.7.0",
    badge: "Homefront",
    summary:
      "The colony finally started to feel like a place instead of just a combat board. This is the release where the home district began to tell the story of the run.",
    sections: [
      {
        title: "World",
        items: [
          "Added evolving home district visuals and a procedural skyline.",
          "Slowed the building cadence so the city's growth reads as progression instead of flicker.",
          "Tied district growth to upgrades and turret investment so the skyline reflects how the colony is doing.",
        ],
      },
      {
        title: "Presentation",
        items: [
          "Simplified the field status footer so the center of the screen could breathe.",
          "Fixed the corruption status indicator so the HUD says what the sim is actually doing.",
        ],
      },
    ],
  },
  {
    version: "0.6.0",
    badge: "Visual Pass",
    summary:
      "This was the big readability pass. Enemy types became unmistakable, workers got their own silhouettes, and the whole battlefield stopped collapsing into one color soup.",
    sections: [
      {
        title: "Visual Identity",
        items: [
          "Gave mites, raiders, and wisps distinct shapes and a shared hostile ring, while pushing the colony into a cleaner cyan palette.",
          "Separated resource and corruption colors more aggressively, including a darker steel-grey ore tone that stopped fighting with the colony blue.",
        ],
      },
      {
        title: "Animation",
        items: [
          "Added wisp trails and dedicated harvesting animations for runners and drones.",
          "Rebuilt the runner grabber into a jointed arm with a proper pincher so it reads like a machine, not a tongue.",
        ],
      },
    ],
  },
  {
    version: "0.5.0",
    badge: "AI Pass",
    summary:
      "The sim started behaving better here, not just looking better. Workers made smarter calls, units gave each other room, and busy fights got easier to follow.",
    sections: [
      {
        title: "Decision Making",
        items: [
          "Reworked worker targeting with stronger role preferences, low-health node bias, and a real penalty for dogpiling the same target.",
          "Made the worker roles feel more distinct by sharpening what each unit wants to mine.",
        ],
      },
      {
        title: "Movement",
        items: [
          "Added post-movement separation for both workers and enemies so crowds stop collapsing into one pile.",
        ],
      },
    ],
  },
  {
    version: "0.4.0",
    badge: "Mobile Pass",
    summary:
      "This was the phone-and-layout cleanup release. The interface got less awkward on small screens, and the battlefield became a lot easier to read.",
    sections: [
      {
        title: "Mobile",
        items: [
          "Rebuilt the field card so the header and status blocks behave like real layout instead of floating overlays.",
          "Shortened the header treatment on small screens, centered the badges, and added a cleaner active-field indicator.",
          "Stopped resource nodes from spawning on top of each other.",
        ],
      },
    ],
  },
  {
    version: "0.3.0",
    badge: "Control Room",
    summary:
      "The shell of the game got a lot calmer here. Desktop layout stopped sprawling, the HUD read better, and there was finally a quick way to speed the sim up while tuning.",
    sections: [
      {
        title: "HUD",
        items: [
          "Capped the layout at 1600px, tightened spacing, and let the sidebar scroll on big screens without bloating the page.",
          "Added blurred label shadows and refreshed the top copy so the screen reads better at a glance.",
        ],
      },
      {
        title: "Tools and Feel",
        items: [
          "Added the hidden speed panel for quick pacing checks.",
          "Changed scout patrol and return movement to fixed-speed travel and added avoidance so they feel less twitchy.",
        ],
      },
    ],
  },
  {
    version: "0.2.0",
    badge: "Stability",
    summary:
      "A lot of invisible but important work landed here. The project stopped feeling fragile: CI existed, tests existed, and the build path finally matched the app.",
    sections: [
      {
        title: "Build and CI",
        items: [
          "Added GitLab CI for Docker builds and registry publishing, then fixed the install and build failures that showed up right after.",
          "Replaced the fake test script with Vitest and added the first batch of simulation invariant tests.",
        ],
      },
      {
        title: "Maintenance",
        items: [
          "Moved the game loop to requestAnimationFrame, tightened TypeScript settings, and cleaned up dead code.",
          "Added reduced-motion support, better progress bar accessibility, and sturdier Docker, Compose, and Nginx defaults.",
        ],
      },
    ],
  },
  {
    version: "0.1.0",
    badge: "Prototype",
    summary:
      "The first playable cut of Nexus Drift. Rough around the edges, but the core idea was already there: a colony that mostly runs itself while you keep the machine from drifting apart.",
    sections: [
      {
        title: "First Cut",
        items: [
          "Shipped the initial autonomous colony sim with mining, hostiles, upgrades, and the basic wallpaper feel.",
        ],
      },
    ],
  },
];
