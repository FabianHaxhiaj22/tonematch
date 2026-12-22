/**
 * The hand-off from the photo step's stage to the scan panel (a FLIP): the stage notes where it
 * was when it went away, and the scan panel's photo grows from there into its own place. A plain
 * module variable, not state: it is read once, by the next scan panel, and only if it is fresh.
 * It holds a rectangle (numbers), never the photo.
 */
export type Box = { left: number; top: number; width: number; height: number };

/** A note older than this is from some other moment and is ignored. */
export const HANDOFF_MAX_AGE_MS = 1500;
/** How long the photo takes to grow into the scan panel. */
export const HANDOFF_MS = 650;

let note: { box: Box; at: number } | null = null;

export function rememberStage(box: Box, now = Date.now()): void {
  note = box.width > 0 && box.height > 0 ? { box, at: now } : null;
}

export function takeStage(now = Date.now()): Box | null {
  const found = note && now - note.at <= HANDOFF_MAX_AGE_MS ? note.box : null;
  note = null;
  return found;
}

/** The transform that puts an element laid out at `to` back over `from` (translate then scale). */
export function flipTransform(from: Box, to: Box): string {
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  return `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height})`;
}
