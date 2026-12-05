import { ease } from "@/lib/enemyMotion";
import type { WorkerPose } from "@/lib/workerHeading";

export const frac = (value: number) => value - Math.floor(value);

/** Ground one full step cycle covers, and how far a foot reaches either side of rest. */
export const STRIDE = { length: 11, reach: 3, planted: 0.6 };

/**
 * Where a foot is in its step, -1 reaching forward to 1 trailing behind. It
 * stays planted for `STRIDE.planted` of the cycle while the body passes over
 * it, then swings forward. Both halves start and end with no speed.
 */
export function stepAt(phase: number): number {
  const u = frac(phase);
  const { planted } = STRIDE;
  return u < planted
    ? -Math.cos((Math.PI * u) / planted)
    : Math.cos((Math.PI * (u - planted)) / (1 - planted));
}

/** The runner's grab, `at` running 0..1 over one work cycle: how far the arm is out, and how shut the claw is. */
export function grabAt(at: number): { out: number; shut: number } {
  const out = at < 0.35 ? ease(at / 0.35) : at < 0.5 ? 1 : at < 0.9 ? 1 - ease((at - 0.5) / 0.4) : 0;
  const shut =
    at < 0.33 ? 0 : at < 0.45 ? ease((at - 0.33) / 0.12) : at < 0.9 ? 1 : 1 - ease((at - 0.9) / 0.1);
  return { out, shut };
}

/** A healthy worker's hull and outline. The field swaps them when it is hurt, rebooting or corrupted. */
export const WORKER_HULL = "#1b446e";
export const WORKER_OUTLINE = "#9fe3ff";

export const REST_POSE: WorkerPose = { deg: 0, travel: 0, work: 0, rush: 0, spin: 0 };
