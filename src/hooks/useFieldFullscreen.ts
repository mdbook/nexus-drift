import { useCallback, useEffect, useState } from "react";

/**
 * Full screen mode for the field. The layout fills the window on its own (see `App`), so the mode
 * works everywhere; real browser full screen is added on top where the browser has it (iPhone
 * Safari does not). Presentation only.
 */
export function useFieldFullscreen() {
  const [full, setFull] = useState(false);

  const enter = useCallback(() => {
    setFull(true);
    document.documentElement.requestFullscreen?.().catch(() => {});
  }, []);

  const exit = useCallback(() => {
    setFull(false);
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  }, []);

  useEffect(() => {
    if (!full) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") exit();
    };
    // Leaving browser full screen (Esc, a system gesture) leaves the mode too.
    const onChange = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onChange);
    };
  }, [full, exit]);

  return { full, enter, exit };
}
