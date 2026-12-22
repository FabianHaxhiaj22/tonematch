"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Whether the element has been seen (`once`, the default) or is on screen now (`once: false`).
 * False on the server and until the browser has looked.
 */
export function useInView(
  ref: RefObject<Element | null>,
  { once = true, amount = 0.2 }: { once?: boolean; amount?: number } = {},
): boolean {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[entries.length - 1]?.isIntersecting ?? false;
        if (visible || !once) setInView(visible);
        if (visible && once) observer.disconnect();
      },
      { threshold: amount },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, once, amount]);
  return inView;
}
