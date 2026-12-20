"use client";

import { useReducedMotion } from "motion/react";
import { useRef, useState } from "react";
import { useScrollProgress } from "@/components/motion/useScrollProgress";
import { CONTAINER } from "@/components/layout/container";

/** All words are lit by this share of the band's scroll. */
const REVEAL_DONE_AT = 0.85;

/**
 * The ink manifesto (redesign milestone 8): a statement on the night surface whose words light up
 * one by one as the band is scrolled (pinned with CSS `sticky`). The full text is in the page for
 * readers; with reduced motion every word is lit at once and the band is not tall.
 */
export function Manifesto({
  id,
  title,
  text,
  children,
}: {
  id: string;
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  const track = useRef<HTMLElement>(null);
  const [lit, setLit] = useState(0);
  const words = text.split(/\s+/).filter(Boolean);
  useScrollProgress(track, (p) =>
    setLit(Math.round(Math.min(1, p / REVEAL_DONE_AT) * words.length)),
  );
  return (
    <section
      ref={track}
      id={id}
      aria-labelledby={`${id}-title`}
      className={`tm-night scroll-mt-0 w-screen [margin-inline:calc(50%-50vw)] ${reduced ? "" : "h-[170svh] md:h-[220svh]"}`}
    >
      <div
        className={`${CONTAINER} grid content-center gap-8 py-24 ${reduced ? "" : "sticky top-0 h-svh"}`}
      >
        <h2 id={`${id}-title`} className="eyebrow opacity-80">
          {title}
        </h2>
        <p className="sr-only">{text}</p>
        <p
          aria-hidden="true"
          className="font-display text-[clamp(1.75rem,4.6vw,4.25rem)] leading-[1.15] tracking-[-0.01em]"
        >
          {words.map((w, i) => (
            <span
              key={i}
              className={`transition-colors duration-300 ${reduced || i < lit ? "text-white" : "text-[#8a867e]"}`}
            >
              {w}{" "}
            </span>
          ))}
        </p>
        {children}
      </div>
    </section>
  );
}
