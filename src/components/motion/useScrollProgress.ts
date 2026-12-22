"use client";

import { useEffect, useRef, type RefObject } from "react";
import { scrollProgress } from "@/lib/motion";

/**
 * Calls `onProgress` with how far the element has been scrolled through (0–1), at most once per
 * frame and once on mount. A callback rather than state, so scrolling doesn't re-render React:
 * write styles or attributes from it, or set state only when a step changes.
 */
export function useScrollProgress(
  ref: RefObject<Element | null>,
  onProgress: (progress: number) => void,
): void {
  const callback = useRef(onProgress);
  useEffect(() => {
    callback.current = onProgress;
  });
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = ref.current?.getBoundingClientRect();
      if (rect) callback.current(scrollProgress(rect.top, rect.height, window.innerHeight));
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [ref]);
}
