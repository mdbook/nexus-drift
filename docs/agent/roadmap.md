# Roadmap

Outstanding work, in rough priority order. Items here are not in flight; they're the queue.

## High Priority

- Late-game FPS check on a real high-refresh display, using the admin FPS readout. The memory half of the old soak item is done: 4.8.0 ran 40 minutes of late game at 4× with autobuy on, and heap, DOM and SVG element counts stayed flat.
- Verify Docker image serving and GitLab registry flow end-to-end.

## Medium Priority

- Richer admin terminal commands for timer forcing, paid/free upgrade purchase checks, and damage-funnel drills.
- More late-game sinks for `cores` and `flux`.
- Headless soak-test utility for large deterministic runs.

## Nice To Have

- Replay support beyond the current save/load snapshot.
- Weather and alternate visual themes beyond the synthwave easter egg. (Sound shipped in 4.20.0; music and a volume control are not built.)
- Export/import save flow (currently one local slot only).

Future-release planning documents (e.g. `docs/4.0-plan.md`) live alongside this file when a milestone is being scoped.
