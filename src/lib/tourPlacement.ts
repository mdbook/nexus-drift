/**
 * Where the tour's coach card goes relative to the element it points at:
 * inside its top edge for targets that fill the screen (like the field),
 * beside it when the card would hide most of it (a phone held sideways),
 * else below it, else above it. Always clamped into the viewport.
 */
export type Box = { left: number; top: number; width: number; height: number };

/** Smallest box around all of `boxes`; null when there are none. */
export function unionBox(boxes: readonly Box[]): Box | null {
  if (boxes.length === 0) return null;
  const left = Math.min(...boxes.map((b) => b.left));
  const top = Math.min(...boxes.map((b) => b.top));
  const right = Math.max(...boxes.map((b) => b.left + b.width));
  const bottom = Math.max(...boxes.map((b) => b.top + b.height));
  return { left, top, width: right - left, height: bottom - top };
}

const GAP = 12;
const EDGE = 8;

export function placeCoach(
  target: Box,
  card: { width: number; height: number },
  viewport: { width: number; height: number }
): { left: number; top: number } {
  const below = target.top + target.height + GAP;
  const above = target.top - card.height - GAP;
  const inside = target.top + GAP * 2;
  let top: number;
  // A target taller than half the screen (the field) gets the card inside it, not over the header.
  if (target.height > viewport.height / 2) top = inside;
  else if (below + card.height <= viewport.height - EDGE) top = below;
  else if (above >= EDGE) top = above;
  else top = inside;
  top = Math.min(Math.max(EDGE, top), Math.max(EDGE, viewport.height - card.height - EDGE));

  const centered = target.left + target.width / 2 - card.width / 2;
  let left = centered;
  // A tall target the card would mostly hide: move the card beside it when a side has room.
  if (target.height > viewport.height / 2 && card.height + GAP * 2 > target.height * 0.6) {
    const right = target.left + target.width + GAP;
    const before = target.left - card.width - GAP;
    if (right + card.width <= viewport.width - EDGE) left = right;
    else if (before >= EDGE) left = before;
  }
  left = Math.min(Math.max(EDGE, left), Math.max(EDGE, viewport.width - card.width - EDGE));
  return { left, top };
}
