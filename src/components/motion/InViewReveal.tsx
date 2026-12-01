"use client";

import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { REVEAL_DURATION_S, REVEAL_EASE, REVEAL_RISE_PX } from "./config";
import { isFinalRevealState, nextRevealState, type RevealState } from "./inView";

/**
 * Fades a server-rendered section in as it scrolls into view (content pages, M6d). Unlike
 * <Reveal>, the server HTML and the first render are always the final state: a section is only
 * hidden after the browser reports it outside the viewport, so nothing on screen ever blinks out
 * and the page reads fine without JavaScript. Sections visible on load never animate. With
 * `prefers-reduced-motion: reduce` nothing is observed or hidden at all. Must sit inside
 * <MotionRoot>.
 */
export function InViewReveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [state, setState] = useState<RevealState>("shown");

  useEffect(() => {
    const el = ref.current;
    if (reduced || !el || typeof IntersectionObserver === "undefined") return;
    let current: RevealState = "shown";
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      current = nextRevealState(current, entry.isIntersecting);
      setState(current);
      if (isFinalRevealState(current)) observer.disconnect();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [reduced]);

  const hidden = state === "waiting" && !reduced;
  return (
    <m.div
      ref={ref}
      className={className}
      data-reveal={state}
      initial={false}
      animate={hidden ? { opacity: 0, y: REVEAL_RISE_PX } : { opacity: 1, y: 0 }}
      transition={hidden ? { duration: 0 } : { duration: REVEAL_DURATION_S, ease: REVEAL_EASE }}
    >
      {children}
    </m.div>
  );
}
