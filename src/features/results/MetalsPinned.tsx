"use client";

import { useEffect, useRef, useState } from "react";
import { Ring, type RingMetal } from "@/components/brand/Ring";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import { contrastRatio } from "@/lib/color";
import type { ResultsView } from "@/lib/results";

const key = (k: string) => k as MessageKey;

/** Where on the screen the active row is picked (share of the viewport height). */
const ANCHOR = 0.5;
const DESKTOP_QUERY = "(min-width: 1024px)";

/**
 * Result section 2: a ring on the user's skin colour whose metal changes (the gradient stops
 * transition) as the ranked list scrolls past. From two columns (1024 px) the stage is `sticky`.
 * Below that it would cover the list, so it stays in place showing the top metal, and each row
 * has its own small ring on the skin colour. The list is ordinary content with the three tier
 * headings; the stage and the rings are decorative.
 */
export function MetalsPinned({ view }: { view: ResultsView }) {
  const t = useT();
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const flat = view.metalTiers.flatMap(({ tier, metals }) => metals.map((m) => ({ ...m, tier })));
  const [active, setActive] = useState(0);

  useEffect(() => {
    let frame = 0;
    const pick = () => {
      frame = 0;
      const wide = window.matchMedia?.(DESKTOP_QUERY).matches ?? true;
      if (!wide) {
        setActive(0);
        return;
      }
      const anchor = window.innerHeight * ANCHOR;
      let best = 0;
      let bestDistance = Infinity;
      rows.current.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const d = Math.abs(r.top + r.height / 2 - anchor);
        if (d < bestDistance) {
          best = i;
          bestDistance = d;
        }
      });
      setActive(best);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(pick);
    };
    pick();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [flat.length]);

  const current = flat[active] ?? flat[0]!;
  const onSkin =
    contrastRatio("#ffffff", view.skinHex) > contrastRatio("#000000", view.skinHex)
      ? "#fff"
      : "#000";
  let index = -1;
  return (
    <section
      aria-labelledby="results-metals"
      className="mx-auto grid w-full max-w-[90rem] grid-cols-[minmax(0,1fr)] items-start gap-x-16 px-4 py-16 md:px-12 lg:grid-cols-2 lg:py-28"
    >
      <div
        aria-hidden="true"
        data-testid="metal-stage"
        style={{ background: view.skinHex, color: onSkin }}
        className="relative mb-8 grid h-[32svh] place-items-center overflow-hidden lg:sticky lg:top-20 lg:z-10 lg:mb-0 lg:h-[calc(100svh-7rem)]"
      >
        <p className="eyebrow absolute top-5 left-5">{t("results.metals.onSkin")}</p>
        <Ring
          metal={current.id as RingMetal}
          className="h-[78%] w-auto max-w-[80%] lg:h-auto lg:w-[min(62%,28rem)]"
        />
        <p
          data-name={t(key(current.nameKey))}
          className="absolute bottom-5 left-5 font-display text-2xl after:content-[attr(data-name)] lg:text-4xl"
        />
      </div>
      <div>
        <h2
          id="results-metals"
          className="display-section text-[clamp(2rem,4vw,3rem)] leading-tight"
        >
          {t("results.metals.title")}
        </h2>
        {view.metalTiers.map(({ tier, metals }) => (
          <div key={tier} className="mt-12">
            <h3 className="eyebrow text-muted">{t(key(`recommend.tiers.${tier}`))}</h3>
            <ul className="mt-4 grid">
              {metals.map((m) => {
                const i = ++index;
                return (
                  <li
                    key={m.id}
                    ref={(el) => {
                      rows.current[i] = el;
                    }}
                    data-metal={m.id}
                    data-tier={tier}
                    data-active={i === active || undefined}
                    className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 border-l-2 border-l-transparent border-t border-t-line py-7 pl-4 transition-[border-color] duration-500 lg:py-12 lg:data-[active]:border-l-ink"
                  >
                    <span aria-hidden="true" className="eyebrow pt-2 text-muted">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 lg:block">
                      <p className="font-display text-[clamp(1.75rem,2.6vw,2.5rem)] leading-tight wrap-break-word hyphens-auto">
                        {t(key(m.nameKey))}
                      </p>
                      <p className="col-span-2 mt-2 max-w-[30em] text-muted">
                        {t(key(m.reasonKey))}
                      </p>
                      <span
                        aria-hidden="true"
                        data-testid="row-ring"
                        style={{ background: view.skinHex }}
                        className="col-start-2 row-start-1 block size-20 lg:hidden"
                      >
                        <Ring metal={m.id as RingMetal} className="size-full" />
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
