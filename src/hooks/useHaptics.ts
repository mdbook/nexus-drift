import { useCallback, useState } from "react";
import { haptic, hapticsEnabled, setHapticsEnabled } from "@/lib/haptics";

/** The haptics switch for the header. The cues themselves are plain `haptic(cue)` calls. */
export function useHaptics() {
  const [enabled, setEnabled] = useState(hapticsEnabled);
  const toggle = useCallback(() => {
    const next = !enabled;
    setEnabled(next);
    setHapticsEnabled(next);
    if (next) haptic("toggle");
  }, [enabled]);
  return { enabled, toggle };
}
