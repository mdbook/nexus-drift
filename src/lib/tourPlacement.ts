/**
 * Where the tour's coach card goes relative to the element it points at:
 * below it, else above it, else inside its top edge (for targets that fill
 * the screen, like the field). Always clamped into the viewport.
 */
export type Box = { left: number; top: number; width: number; height: number };

const GAP = 12;
const EDGE = 8;

export function placeCoach(
  target: Box,
  card: { width: number; height: number },
  viewport: { width: number; height: number }
): { left: number; top: number } {
  const below = target.top + target.height + GAP;
  const above = target.top - card.height - GAP;
  let top: number;
  if (below + card.height <= viewport.height - EDGE) top = below;
  else if (above >= EDGE) top = above;
  else top = target.top + GAP * 2;
  top = Math.min(Math.max(EDGE, top), Math.max(EDGE, viewport.height - card.height - EDGE));

  const centered = target.left + target.width / 2 - card.width / 2;
  const left = Math.min(Math.max(EDGE, centered), Math.max(EDGE, viewport.width - card.width - EDGE));
  return { left, top };
}
