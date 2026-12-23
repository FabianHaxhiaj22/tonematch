/**
 * Which saved result the address bar asks for, from the `#id=…` part of the URL. That part never
 * reaches the server. Next's router changes the URL with `history.pushState`, which fires no event,
 * so both history methods are wrapped once to announce their changes.
 */
import { useSyncExternalStore } from "react";
import { idFromHash } from "./config";

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
let watching = false;

function watch() {
  if (watching) return;
  watching = true;
  for (const name of ["pushState", "replaceState"] as const) {
    const original = window.history[name].bind(window.history);
    window.history[name] = (...args) => {
      original(...args);
      // Next calls these from an insertion effect, where React allows no state updates.
      queueMicrotask(emit);
    };
  }
  window.addEventListener("hashchange", emit);
  window.addEventListener("popstate", emit);
}

function subscribe(listener: () => void) {
  watch();
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** The last id asked for: another anchor on the page (the skip link's #main) doesn't close it. */
let last: string | null = null;

function snapshot(): string | null {
  const { hash } = window.location;
  const id = idFromHash(hash);
  if (id !== null || hash === "") last = id;
  return last;
}

export function useOpenedId(): string | null {
  return useSyncExternalStore(subscribe, snapshot, () => null);
}
