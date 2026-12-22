import { flushSync } from "react-dom";

/**
 * A state change as one smooth step (View Transitions API): named elements slide from their old
 * place to the new one, the rest crossfades. With reduced motion, or without the API, the change
 * is instant.
 */
export function viewTransition(apply: () => void): void {
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !document.startViewTransition) apply();
  else document.startViewTransition(() => flushSync(apply));
}
