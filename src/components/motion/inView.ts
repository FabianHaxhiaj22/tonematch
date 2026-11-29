/**
 * State machine for InViewReveal (M6d, DESIGN.md "Motion"). Server-rendered content must never
 * start invisible, so a section is always drawn in its final state first. Only once the browser
 * reports it outside the viewport is it hidden, to fade in when it scrolls into view.
 *
 * - "shown": final state, not yet observed (first paint, no JS, reduced motion)
 * - "waiting": outside the viewport, hidden until it enters
 * - "revealing": entered the viewport after waiting, fading in (final)
 * - "done": was already visible on the first observation, never animates (final)
 */
export type RevealState = "shown" | "waiting" | "revealing" | "done";

/** The next state after an IntersectionObserver report. Final states never change. */
export function nextRevealState(state: RevealState, isIntersecting: boolean): RevealState {
  switch (state) {
    case "shown":
      return isIntersecting ? "done" : "waiting";
    case "waiting":
      return isIntersecting ? "revealing" : "waiting";
    default:
      return state;
  }
}

/** True when the observer has nothing more to report (stop observing). */
export function isFinalRevealState(state: RevealState): boolean {
  return state === "revealing" || state === "done";
}
