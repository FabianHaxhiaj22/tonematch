"use client";

import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useId, useRef } from "react";
import { DURATION_S, EASE_OUT } from "@/components/motion/config";
import { useT } from "@/i18n/useT";

/** Ring size and stroke (px). */
const SIZE = 132;
const STROKE = 4;
const RADIUS = (SIZE - STROKE * 2) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** Gold gradient of the filled arc (the metallic hairline tokens' look). */
const RING_STOPS = ["#b8924a", "#ecd9a8", "#b8924a"] as const;
/** The fill starts after the boxes have settled in, in seconds. */
const FILL_DELAY_S = 0.3;

/**
 * The confidence ring (M7.5): a gold arc filled to the overall confidence, with the percentage in
 * the middle (it counts up with the fill). The percentage is real text; the ring is decorative.
 * Reduced motion: drawn at its value.
 */
export function ConfidenceRing({ percent }: { percent: number }) {
  const t = useT();
  const reduced = useReducedMotion();
  const id = useId().replace(/[^\w-]/g, "");
  const value = useRef<HTMLSpanElement>(null);
  const filled = CIRCUMFERENCE * (1 - percent / 100);

  // Count the number up alongside the fill (written straight to the text, no re-renders).
  useEffect(() => {
    const el = value.current;
    if (reduced || !el) return;
    let raf = 0;
    let start = 0;
    const total = DURATION_S.slow * 1000;
    const delay = FILL_DELAY_S * 1000;
    const tick = (now: number) => {
      start ||= now;
      const p = Math.min(1, Math.max(0, (now - start - delay) / total));
      const eased = 1 - (1 - p) ** 3;
      el.textContent = t("results.confidence.value", { value: Math.round(percent * eased) });
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [percent, reduced, t]);

  return (
    <div className="relative grid size-[8.25rem] shrink-0 place-items-center">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        aria-hidden="true"
        focusable="false"
        className="absolute inset-0 -rotate-90"
      >
        <defs>
          <linearGradient id={`${id}-ring`} x1="0" x2="1" y1="0" y2="1">
            {RING_STOPS.map((c, i) => (
              <stop key={i} offset={i / (RING_STOPS.length - 1)} stopColor={c} />
            ))}
          </linearGradient>
        </defs>
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth={STROKE}
        />
        <m.circle
          data-testid="confidence-ring"
          data-percent={percent}
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={`url(#${id}-ring)`}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          initial={reduced ? false : { strokeDashoffset: CIRCUMFERENCE }}
          animate={{ strokeDashoffset: filled }}
          transition={{ duration: DURATION_S.slow, ease: EASE_OUT, delay: FILL_DELAY_S }}
        />
      </svg>
      <span ref={value} className="font-display text-[2.25rem] leading-none tabular-nums">
        {t("results.confidence.value", { value: percent })}
      </span>
    </div>
  );
}
