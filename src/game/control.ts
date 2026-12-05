import type { Agent, GameState } from "@/game/types";

/**
 * One tick of steering for an externally controlled worker. `dx`/`dy` is the
 * heading (any length, normalized by the sim); `throttle` is 0..1 of the
 * worker's normal traversal speed. A zero-length heading means "stand still".
 */
export type SteerCommand = { dx: number; dy: number; throttle: number };

/**
 * Opt-in external worker controller (the neural-worker research harness).
 * Called once per tick for every active, healthy worker; return a command to
 * steer that worker directly, or `null` to leave it on the scripted AI.
 *
 * Lives in `src/game` (like `trace.ts`) so `stepWorkers` can reference the
 * type without importing from `src/sim`. The production game loop never
 * passes one, so the game is byte-identical with or without this hook.
 */
export type WorkerController = (state: GameState, agent: Agent) => SteerCommand | null;
