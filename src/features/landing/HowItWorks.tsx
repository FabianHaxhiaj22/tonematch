"use client";

import Link from "next/link";
import { InViewReveal } from "@/components/motion/InViewReveal";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";

const STEPS = ["photo", "quiz", "palette"] as const;
/** Roman numerals are decoration; the ordered list carries the order for assistive tech. */
const NUMERALS = ["I", "II", "III"] as const;

/** How it works (M7.5): three rounded cards that fade in as they scroll into view. */
export function HowItWorks() {
  const t = useT();
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-title"
      className="scroll-mt-6 border-t border-line py-16 md:py-20"
    >
      <InViewReveal>
        <p className="eyebrow text-accent">{t("landing.how.eyebrow")}</p>
        <h2
          id="how-title"
          className="mt-2 font-display text-[clamp(2rem,4vw,3rem)] leading-tight font-normal"
        >
          {t("landing.how.title")}
        </h2>
      </InViewReveal>
      <ol className="mt-10 grid gap-4 md:grid-cols-3 md:gap-6">
        {STEPS.map((step, i) => (
          <li key={step}>
            <InViewReveal className="tm-card h-full p-6 md:p-7">
              <span
                aria-hidden="true"
                className="font-display text-[2.75rem] leading-none text-accent italic"
              >
                {NUMERALS[i]}
              </span>
              <h3 className="mt-3 mb-2 font-display text-[1.625rem] font-medium">
                {t(`landing.how.steps.${step}.title` as MessageKey)}
              </h3>
              <p className="text-[0.9375rem] text-muted">
                {t(`landing.how.steps.${step}.body` as MessageKey)}
              </p>
            </InViewReveal>
          </li>
        ))}
      </ol>
      <p className="mt-8">
        <Link
          href="/guide"
          className="inline-flex min-h-11 items-center text-sm text-accent underline underline-offset-4"
        >
          {t("landing.how.guideLink")}
        </Link>
      </p>
    </section>
  );
}
