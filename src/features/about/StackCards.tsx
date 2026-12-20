"use client";

import { useEffect, useRef } from "react";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import { useReducedMotion } from "motion/react";

const STEPS = ["photo", "quiz", "palette"] as const;
const NUMERALS = ["I", "II", "III"] as const;
/** Each card sticks this far (rem) below the one before it. */
const STICK_STEP_REM = 1.25;
/** A card shrinks by up to this much while the next one covers it. */
const SHRINK = 0.06;

/**
 * "How it works" as stacking cards (redesign milestone 8): each card sticks at the top as the next
 * scrolls over it, and the covered one scales down slightly. Plain stacked cards without the
 * effect; the order is an ordered list either way.
 */
export function StackCards() {
  const t = useT();
  const reduced = useReducedMotion();
  const cards = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      cards.current.forEach((el, i) => {
        const next = cards.current[i + 1];
        if (!el || !next) return;
        const cover = Math.min(
          1,
          Math.max(
            0,
            1 -
              (next.getBoundingClientRect().top - el.getBoundingClientRect().top) / el.offsetHeight,
          ),
        );
        el.style.setProperty("--shrink", String(1 - cover * SHRINK));
      });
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
  }, [reduced]);

  return (
    <ol className="mt-10 grid gap-6">
      {STEPS.map((step, i) => (
        <li
          key={step}
          ref={(el) => {
            cards.current[i] = el;
          }}
          style={{ top: `${6 + i * STICK_STEP_REM}rem` }}
          className="sticky origin-top scale-[var(--shrink,1)] border border-ink bg-bg p-8 transition-transform duration-100 md:p-12"
        >
          <span aria-hidden="true" className="font-display text-5xl text-muted italic">
            {NUMERALS[i]}
          </span>
          <h3 className="mt-4 font-display text-[clamp(1.75rem,3vw,2.5rem)]">
            {t(`landing.how.steps.${step}.title` as MessageKey)}
          </h3>
          <p className="mt-3 max-w-[32em] text-muted">
            {t(`landing.how.steps.${step}.body` as MessageKey)}
          </p>
        </li>
      ))}
    </ol>
  );
}
