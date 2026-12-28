import { flushSync } from "react-dom";

/**
 * The browser drops a running transition when the screen changes size (a phone is turned, or its
 * address bar slides away) and rejects `ready`. The change itself is made either way.
 */
export function ignoreSkipped(transition: ViewTransition | undefined): void {
  transition?.ready?.catch(() => {});
}

/**
 * A state change as one smooth step (View Transitions API): named elements slide from their old
 * place to the new one, the rest crossfades. With reduced motion, or without the API, the change
 * is instant.
 */
export function viewTransition(apply: () => void): void {
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !document.startViewTransition) apply();
  else ignoreSkipped(document.startViewTransition(() => flushSync(apply)));
}
