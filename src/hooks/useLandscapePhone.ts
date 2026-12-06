import { useEffect, useState } from "react";
import { LANDSCAPE_PHONE_QUERY } from "@/lib/landscapeQuery";

function query() {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(LANDSCAPE_PHONE_QUERY)
    : null;
}

/**
 * True on a phone held sideways (see `LANDSCAPE_PHONE_QUERY`). Only for the few
 * pieces that have to move in the DOM on that layout; everything that is plain
 * styling uses the `land:` Tailwind variant instead. Presentation only.
 */
export function useLandscapePhone() {
  const [matches, setMatches] = useState(() => query()?.matches ?? false);

  useEffect(() => {
    const media = query();
    if (!media) return;
    const onChange = () => setMatches(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  return matches;
}
