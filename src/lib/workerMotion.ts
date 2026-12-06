import { ease } from "@/lib/enemyMotion";
import type { WorkerPose } from "@/lib/workerHeading";

export const frac = (value: number) => value - Math.floor(value);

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

export const REST_POSE: WorkerPose = { deg: 0, travel: 0, work: 0, rush: 0, spin: 0, bank: 0 };
