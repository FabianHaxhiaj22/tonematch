"use client";

import { useSyncExternalStore } from "react";

/**
 * True on devices with a real hover pointer (a mouse or trackpad), where pointer-following effects
 * make sense (M7.5, DESIGN.md "Motion"). False on touch screens and during server rendering, so
 * those effects never run on phones and the first paint is the same everywhere.
 */
const QUERY = "(hover: hover) and (pointer: fine)";

function subscribe(onChange: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

const getSnapshot = () =>
  typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(QUERY).matches;

export function useHoverCapable(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
