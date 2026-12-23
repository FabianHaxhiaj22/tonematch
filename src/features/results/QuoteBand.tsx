"use client";

import { useReducedMotion } from "motion/react";
import { useRef, useState } from "react";
import { useScrollProgress } from "@/components/motion/useScrollProgress";
import { TextLink } from "@/components/ui/TextLink";
import { useT } from "@/i18n/useT";

/** The words are all shown by this share of the band's scroll. */
const REVEAL_DONE_AT = 0.8;

/**
 * Result section 3: the one-line explanation of the result as a big quote whose words turn from
 * muted to ink as the band is scrolled (pinned with CSS `sticky`). With reduced motion the quote is
 * in plain ink at once and the band is not tall. Every word is real text, in order.
 */
export function QuoteBand({ text }: { text: string }) {
  const t = useT();
  const reduced = useReducedMotion();
  const track = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(0);
  const words = text.split(/\s+/).filter(Boolean);

  useScrollProgress(track, (p) => {
    setShown(Math.round(Math.min(1, p / REVEAL_DONE_AT) * words.length));
  });

  return (
    <section
      ref={track}
      aria-labelledby="results-quote"
      className={`bg-sunken ${reduced ? "" : "h-[170svh]"}`}
    >
      <div
        className={`mx-auto grid w-full max-w-[75rem] content-center gap-8 px-4 py-20 short:gap-3 short:pt-[72px] short:pb-4 md:px-12 ${reduced ? "" : "sticky top-0 h-svh"}`}
      >
        <h2 id="results-quote" className="eyebrow text-muted">
          {t("results.quote.label")}
        </h2>
        <p className="sr-only">{text}</p>
        <p
          aria-hidden="true"
          className="font-display text-[clamp(1.75rem,4.4vw,4rem)] leading-[1.15] tracking-[-0.01em] short:text-[1.75rem]"
        >
          {words.map((w, i) => (
            <span
              key={i}
              className={`transition-colors duration-300 ${reduced || i < shown ? "text-ink" : "text-muted"}`}
            >
              {w}{" "}
            </span>
          ))}
        </p>
        <TextLink href="/guide" className="justify-self-start">
          {t("landing.how.guideLink")}
        </TextLink>
      </div>
    </section>
  );
}
