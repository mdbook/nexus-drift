/**
 * FPS smoothing math: pure, so it can be unit-tested without a real
 * `requestAnimationFrame` loop. The hook that drives the readout
 * (`useFps`) collects frame timestamps and hands them here.
 */

/**
 * Compute a smoothed frames-per-second value from a rolling window of frame
 * timestamps (milliseconds, e.g. `performance.now()` samples in chronological
 * order). FPS is derived from the average inter-frame delta across the window.
 *
 * Returns `0` when there aren't at least two samples (nothing to measure yet)
 * or when the samples don't advance in time (degenerate/zero span). The result
 * is rounded to the nearest whole frame for a stable readout.
 */
export function computeFps(frameTimestamps: number[]): number {
  if (frameTimestamps.length < 2) return 0;
  const span = frameTimestamps[frameTimestamps.length - 1] - frameTimestamps[0];
  if (span <= 0) return 0;
  const frames = frameTimestamps.length - 1;
  return Math.round((frames * 1000) / span);
}

/**
 * Average frame time (milliseconds) across the same window. Returns `0` under
 * the same guards as {@link computeFps}. Rounded to one decimal place.
 */
export function computeFrameTimeMs(frameTimestamps: number[]): number {
  if (frameTimestamps.length < 2) return 0;
  const span = frameTimestamps[frameTimestamps.length - 1] - frameTimestamps[0];
  if (span <= 0) return 0;
  const frames = frameTimestamps.length - 1;
  return Math.round((span / frames) * 10) / 10;
}
