"use client";

import { useRef } from "react";
import { useInView } from "@/components/motion/useInView";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import { affinityBars, UNDERTONE_COLUMNS } from "@/lib/guide";
import metalsFile from "@/data/metals.json";

/**
 * Chapter 3 (redesign milestone 6): for each undertone, a bar per metal showing its affinity from
 * the data file (the numbers the recommendations are built from). The bars grow when they come
 * into view; the value is also in text for screen readers.
 */
export function MetalBars() {
  const t = useT();
  const root = useRef<HTMLDivElement>(null);
  const seen = useInView(root, { amount: 0.15 });
  return (
    <div ref={root} className="mt-12">
      <h3 className="font-display text-[1.625rem] font-medium">{t("guide.bars.title")}</h3>
      <div className="mt-6 grid gap-10 md:grid-cols-3">
        {UNDERTONE_COLUMNS.map((u) => (
          <section key={u} aria-label={t(`undertone.${u}` as MessageKey)}>
            <h4 className="eyebrow text-muted">{t(`undertone.${u}` as MessageKey)}</h4>
            <ul className="mt-4 grid gap-3">
              {affinityBars(metalsFile.metals, u).map((bar) => {
                const name = t(`metals.${bar.id}` as MessageKey);
                return (
                  <li key={bar.id}>
                    <p className="text-sm">{name}</p>
                    <span className="sr-only">
                      {t("guide.bars.label", { metal: name, value: bar.percent })}
                    </span>
                    <div aria-hidden="true" className="mt-1 h-1.5 bg-line">
                      <i
                        className="block h-full origin-left bg-ink transition-transform duration-[1200ms] ease-out motion-reduce:transition-none"
                        style={{ transform: `scaleX(${seen ? bar.percent / 100 : 0})` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
