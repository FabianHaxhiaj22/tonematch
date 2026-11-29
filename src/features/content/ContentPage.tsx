"use client";

import type { ReactNode } from "react";
import { CONTAINER } from "@/components/layout/container";
import { InViewReveal } from "@/components/motion/InViewReveal";
import { MotionRoot } from "@/components/motion/MotionRoot";
import type { MessageKey } from "@/i18n/messages";
import { PageMeta } from "./PageMeta";

/**
 * Shell of the content pages (M6d): title block (eyebrow, h1 in the display font, lede, gold
 * rule) and the localised page title. Sections fade in as they scroll into view.
 */
export function ContentPage({
  meta,
  eyebrow,
  title,
  lede,
  aside,
  children,
}: {
  meta: { titleKey: MessageKey; descriptionKey: MessageKey };
  eyebrow: string;
  title: string;
  lede: ReactNode;
  /** Shown beside the sections from 1024 px (the guide's "On this page"), above them below. */
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <MotionRoot>
      <PageMeta {...meta} />
      <div className={CONTAINER}>
        <header className="max-w-3xl pt-14 pb-10 md:pt-20 md:pb-14">
          <p className="eyebrow text-accent">{eyebrow}</p>
          <h1 className="mt-3 font-display text-[clamp(2.75rem,6vw,4.5rem)] leading-[1.05] font-normal">
            {title}
          </h1>
          <div className="mt-6 text-lg text-muted">{lede}</div>
          <div aria-hidden="true" className="gold-rule mt-10 w-24" />
        </header>
        {aside ? (
          <div className="grid gap-x-16 pb-16 lg:grid-cols-12 lg:pb-24">
            <div className="lg:col-span-3">
              <div className="lg:sticky lg:top-8">{aside}</div>
            </div>
            <div className="min-w-0 lg:col-span-9">{children}</div>
          </div>
        ) : (
          <div className="pb-16 lg:pb-24">{children}</div>
        )}
      </div>
    </MotionRoot>
  );
}

/** One section of a content page: a hairline above, an h2 in the display font, then content. */
export function ContentSection({
  id,
  title,
  eyebrow,
  children,
  className = "",
}: {
  id: string;
  title: string;
  eyebrow?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <InViewReveal>
      <section
        id={id}
        aria-labelledby={`${id}-title`}
        className={`scroll-mt-8 border-t border-line py-12 md:py-16 ${className}`}
      >
        {eyebrow && <p className="eyebrow mb-2 text-accent">{eyebrow}</p>}
        <h2
          id={`${id}-title`}
          className="font-display text-[clamp(2rem,4vw,3rem)] leading-tight font-normal"
        >
          {title}
        </h2>
        <div className="mt-6">{children}</div>
      </section>
    </InViewReveal>
  );
}

/** Body text column: comfortable line length, 16 px, paragraphs spaced. */
export const PROSE = "grid max-w-[42rem] gap-4 text-base leading-relaxed";

/** Inline text link inside body copy. */
export const TEXT_LINK = "text-accent underline underline-offset-4";
