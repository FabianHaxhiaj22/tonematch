"use client";

import Lenis from "lenis";
import { useEffect } from "react";

/** Seconds a wheel scroll takes to settle (design-direction.md "Motion rules"). */
const SMOOTH_SCROLL_DURATION_S = 1.15;
const expoOut = (t: number) => Math.min(1, 1.001 - 2 ** (-10 * t));

/**
 * One Lenis instance for the whole site. Never with `prefers-reduced-motion: reduce` (and it is
 * removed if the setting changes). Touch scrolling stays native. Renders nothing.
 */
export function SmoothScroll() {
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lenis: Lenis | undefined;
    const sync = () => {
      lenis?.destroy();
      lenis = query.matches
        ? undefined
        : new Lenis({
            duration: SMOOTH_SCROLL_DURATION_S,
            easing: expoOut,
            autoRaf: true,
            anchors: true,
            allowNestedScroll: true,
            stopInertiaOnNavigate: true,
          });
    };
    sync();
    query.addEventListener("change", sync);
    return () => {
      query.removeEventListener("change", sync);
      lenis?.destroy();
    };
  }, []);
  return null;
}
