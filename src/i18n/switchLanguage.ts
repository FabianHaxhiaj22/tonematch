/**
 * The language change as a short crossfade (View Transitions API, styled in globals.css). The
 * two languages wrap differently, so the text being read is held at the same height on screen.
 * With reduced motion, or without the API, the text changes at once.
 */
import { flushSync } from "react-dom";
import { ignoreSkipped } from "@/components/motion/viewTransition";

/** Where on the screen the reader is taken to be, as a fraction of its height. */
const READING_LINE = 1 / 3;

/** Remember what is at the reading line; the returned function scrolls it back there. */
function holdReadingPosition(): () => void {
  if (window.scrollY <= 0) return () => {};
  const element = document.elementFromPoint?.(
    window.innerWidth / 2,
    window.innerHeight * READING_LINE,
  );
  if (!element) return () => {};
  const before = element.getBoundingClientRect().top;
  return () => {
    if (!element.isConnected) return;
    const moved = element.getBoundingClientRect().top - before;
    if (Math.abs(moved) >= 1) window.scrollBy({ top: moved, behavior: "instant" });
  };
}

export function switchLanguage(apply: () => void): void {
  const change = () => {
    const restore = holdReadingPosition();
    flushSync(apply);
    restore();
  };
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !document.startViewTransition) change();
  else ignoreSkipped(document.startViewTransition(change));
}
