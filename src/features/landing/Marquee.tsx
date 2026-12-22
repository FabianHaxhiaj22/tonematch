"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { useInView } from "@/components/motion/useInView";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";

const METALS = [
  "yellow-gold",
  "rose-gold",
  "copper-brass",
  "white-gold",
  "silver",
  "platinum",
  "mixed-metals",
] as const;
/** Base speed (px per frame) and how much scrolling speeds it up. */
const BASE_SPEED = 0.6;
const SCROLL_BOOST = 0.25;
const SMOOTHING = 0.1;

/**
 * Landing section 6 (ink): two rows of giant type moving in opposite directions, sped up by
 * scroll speed. The animation runs only while the section is on screen and the page visible, and
 * not at all with reduced motion (the rows then sit still, readable). Decorative; one sentence
 * names the section for assistive tech.
 */
export function Marquee() {
  const t = useT();
  const reduced = useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const a = useRef<HTMLDivElement>(null);
  const b = useRef<HTMLDivElement>(null);
  const visible = useInView(root, { once: false, amount: 0.01 });

  useEffect(() => {
    if (reduced || !visible) return;
    let frame = 0;
    let x1 = 0;
    let x2 = 0;
    let vel = 0;
    let last = window.scrollY;
    const loop = () => {
      frame = requestAnimationFrame(loop);
      if (document.hidden) return;
      const y = window.scrollY;
      vel += (Math.abs(y - last) * SCROLL_BOOST - vel) * SMOOTHING;
      last = y;
      const speed = BASE_SPEED + vel;
      const w1 = a.current?.firstElementChild?.getBoundingClientRect().width ?? 0;
      const w2 = b.current?.firstElementChild?.getBoundingClientRect().width ?? 0;
      if (!w1 || !w2) return;
      x1 = (x1 - speed) % w1;
      x2 = (x2 + speed) % w2;
      if (x2 > 0) x2 -= w2;
      if (a.current) a.current.style.transform = `translateX(${x1}px)`;
      if (b.current) b.current.style.transform = `translateX(${x2}px)`;
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [reduced, visible]);

  const names = METALS.map((m) => t(`metals.${m}` as MessageKey)).join(" · ");
  return (
    <section
      ref={root}
      aria-label={t("home.marquee.line")}
      className="tm-night grid gap-2 overflow-hidden py-[clamp(4.5rem,10vw,9.5rem)]"
    >
      <div
        ref={a}
        aria-hidden="true"
        className="flex font-display text-[clamp(3.5rem,10vw,10.5rem)] leading-[1.08] whitespace-nowrap italic will-change-transform"
      >
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="flex-none pr-[0.4em]">
            {t("home.marquee.line")}
          </span>
        ))}
      </div>
      <div
        ref={b}
        aria-hidden="true"
        className="flex text-[clamp(2.75rem,7.5vw,7.75rem)] leading-[1.1] font-semibold tracking-[-0.01em] whitespace-nowrap text-transparent uppercase [-webkit-text-stroke:1.2px_rgb(255_255_255/0.55)] will-change-transform"
      >
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex-none pr-[0.4em]">
            {names} ·
          </span>
        ))}
      </div>
    </section>
  );
}
