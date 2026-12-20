"use client";

import { useEffect, useRef } from "react";
import { useT } from "@/i18n/useT";
import type { MessageKey } from "@/i18n/messages";

/** The chapter counts as "being read" this far down the screen (share of its height). */
const READ_LINE = 0.35;

/**
 * The sticky chapter index (redesign milestone 6): links to each section, and under each link a
 * line that fills as that section is read. The line is decoration; the links carry the meaning.
 */
export function GuideIndex({
  sections,
  titles,
}: {
  sections: readonly string[];
  titles: Record<string, MessageKey>;
}) {
  const t = useT();
  const items = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      sections.forEach((id, i) => {
        const el = document.getElementById(id);
        const li = items.current[i];
        if (!el || !li) return;
        const r = el.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (window.innerHeight * READ_LINE - r.top) / r.height));
        li.style.setProperty("--p", p.toFixed(3));
        li.toggleAttribute("data-reading", p > 0 && p < 1);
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
  }, [sections]);

  return (
    <nav aria-label={t("guide.toc")} className="mb-10 lg:mb-0 lg:pt-12">
      <p className="eyebrow text-muted">{t("guide.toc")}</p>
      <ol className="mt-3 grid text-sm">
        {sections.map((id, i) => (
          <li
            key={id}
            ref={(el) => {
              items.current[i] = el;
            }}
            className="relative border-b border-line data-[reading]:[&_a]:text-ink after:absolute after:inset-x-0 after:bottom-[-1px] after:h-px after:origin-left after:scale-x-[var(--p,0)] after:bg-ink"
          >
            <a
              href={`#${id}`}
              className="flex min-h-11 items-center gap-3 py-1 text-muted underline-offset-4 hover:text-ink hover:underline"
            >
              <span aria-hidden="true" className="eyebrow w-5">
                {String(i + 1).padStart(2, "0")}
              </span>
              {t(titles[id]!)}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
