"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useInView } from "@/components/motion/useInView";

/** How long a figure takes to count up (the design's 1200 ms). */
const COUNT_MS = 1200;

/**
 * A number that counts up from 0 the first time it is seen. The final value is in the server
 * HTML, and is shown at once with reduced motion.
 */
export function CountUp({ end }: { end: number }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { amount: 0.6 });
  const [value, setValue] = useState(end);

  useEffect(() => {
    if (!seen || reduced) return;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min((now - start) / COUNT_MS, 1);
      setValue(Math.round(end * (1 - Math.pow(1 - p, 4))));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [seen, reduced, end]);

  return (
    <span ref={ref} className="tabular-nums">
      {value}
    </span>
  );
}
