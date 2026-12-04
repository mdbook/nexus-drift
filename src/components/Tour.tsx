import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { placeCoach, unionBox, type Box } from "@/lib/tourPlacement";

/**
 * Optional guided tour. Each step points at an element tagged `data-tour="<target>"`
 * and never blocks the game underneath: the player can click through it at any time.
 * To add a step, tag the element and add an entry here. Add `data-tour-fit` when the
 * outline should hug the element's children instead of its own box.
 */
const STEPS: readonly { target: string; title: string; body: string }[] = [
  {
    target: "field",
    title: "This is your colony",
    body: "Workers mine the nodes on their own and haul everything back to the base at the bottom.",
  },
  {
    target: "field",
    title: "Give an order",
    body: "Click a worker, pick Send to a node, then click the node you want. Click that node again to cancel.",
  },
  {
    target: "resources",
    title: "What they bring home",
    body: "Gold, ore, gems and energy land here. The rate is what you earn every second.",
  },
  {
    target: "upgrades",
    title: "Spend it",
    body: "Upgrades grow the crew and the defenses. A greyed out button shows how long until you can afford it.",
  },
  {
    target: "autobuy",
    title: "Or let it run itself",
    body: "Idle Mode buys upgrades for you. Watch, or step in whenever you like.",
  },
  {
    target: "field",
    title: "That is the whole loop",
    body: "Enemies show up later. Click one to mark it for your turrets. You can replay this from Tour, next to New Game.",
  },
];

const CARD_WIDTH = 300;
const PAD = 5;

export function Tour({
  onClose,
  onTarget,
}: {
  onClose: () => void;
  /** Called before a step shows, so a layout with tabs can bring the step's element on screen. */
  onTarget?: (target: string) => void;
}) {
  const [index, setIndex] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const step = STEPS[index];
  const last = index === STEPS.length - 1;
  const go = (next: number) => {
    onTarget?.(STEPS[next].target);
    setIndex(next);
  };

  // Bring the step's element into view, then keep the spotlight on it while the page scrolls or resizes.
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
    el?.scrollIntoView({ block: "nearest" });
    // A step whose element is missing on this layout measures as null and the card centres itself.
    const measure = () => {
      if (!el) return setBox(null);
      // `data-tour-fit` outlines the element's children, for a grid whose own box is wider than what it holds.
      const rects = el.hasAttribute("data-tour-fit")
        ? Array.from(el.children, (child) => child.getBoundingClientRect())
        : [el.getBoundingClientRect()];
      setBox(unionBox(rects.map((r) => ({ left: r.left, top: r.top, width: r.width, height: r.height }))));
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [step.target]);

  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    const size = { width: card.offsetWidth, height: card.offsetHeight };
    // No element to point at (hidden on this layout): centre the card.
    const target = box ?? { left: viewport.width / 2, top: viewport.height / 3, width: 0, height: 0 };
    setPos(placeCoach(target, size, viewport));
  }, [box, index]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <>
      {box && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-40 rounded-[28px] border-2 border-cyan-300/80"
          style={{
            left: box.left - PAD,
            top: box.top - PAD,
            width: box.width + PAD * 2,
            height: box.height + PAD * 2,
          }}
        />
      )}
      <div
        ref={cardRef}
        role="dialog"
        aria-label={`Tour, step ${index + 1} of ${STEPS.length}: ${step.title}`}
        className="fixed z-50 rounded-2xl border border-cyan-300/30 bg-slate-950/95 p-4 shadow-hud"
        style={{
          width: `min(${CARD_WIDTH}px, calc(100vw - 16px))`,
          left: pos?.left ?? 8,
          top: pos?.top ?? 8,
          visibility: pos ? "visible" : "hidden",
        }}
      >
        <div className="text-[10px] uppercase tracking-[0.24em] text-cyan-100/60">
          Tour {index + 1} / {STEPS.length}
        </div>
        <h2 className="mt-1 text-base font-semibold text-white">{step.title}</h2>
        <p className="mt-1.5 text-sm leading-6 text-white/70">{step.body}</p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <button
            type="button"
            className="text-xs text-white/45 transition-colors hover:text-white/80"
            onClick={onClose}
          >
            Skip
          </button>
          <div className="flex gap-2">
            {index > 0 && (
              <button
                type="button"
                className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-white/65 transition hover:bg-white/10 hover:text-white/85"
                onClick={() => go(index - 1)}
              >
                Back
              </button>
            )}
            <button
              type="button"
              className="rounded-xl border border-cyan-300/30 bg-cyan-300/10 px-3 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-cyan-100 transition-colors hover:bg-cyan-300/20"
              onClick={() => (last ? onClose() : go(index + 1))}
            >
              {last ? "Done" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
