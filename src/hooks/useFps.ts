import { useEffect, useState } from "react";
import { computeFps, computeFrameTimeMs } from "@/lib/fps";

export type FpsReading = { fps: number; frameTimeMs: number };

// Rolling window of the most recent frame timestamps used for smoothing.
// ~90 frames ≈ 1.5s at 60fps / ~3s at 30fps: enough to steady the number
// without lagging real changes.
const WINDOW_FRAMES = 90;
// How often the *displayed* number is refreshed. We measure every frame but
// only publish to React state a few times a second to avoid DOM thrash.
const PUBLISH_INTERVAL_MS = 250;

/**
 * Measures the real render/animation framerate via `requestAnimationFrame`
 * timestamp deltas and returns a smoothed reading. The rAF loop only runs while
 * `active` is true: normal play pays nothing for this: and is fully torn down
 * on unmount or when `active` flips off (the frame handle is cancelled in the
 * effect cleanup, so no loop leaks).
 */
export function useFps(active: boolean): FpsReading {
  const [reading, setReading] = useState<FpsReading>({ fps: 0, frameTimeMs: 0 });

  useEffect(() => {
    // Loop runs only while active: normal play pays nothing. The component is
    // conditionally mounted (see App.tsx), so it remounts fresh at `{0,0}` each
    // time admin mode reopens; no explicit reset needed here.
    if (!active) return;

    let handle = 0;
    const stamps: number[] = [];
    let lastPublish = 0;

    const frame = (now: number) => {
      stamps.push(now);
      if (stamps.length > WINDOW_FRAMES) stamps.shift();

      if (now - lastPublish >= PUBLISH_INTERVAL_MS) {
        lastPublish = now;
        setReading({ fps: computeFps(stamps), frameTimeMs: computeFrameTimeMs(stamps) });
      }

      handle = requestAnimationFrame(frame);
    };

    handle = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(handle);
  }, [active]);

  return reading;
}
