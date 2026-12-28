"use client";

import { useEffect, useRef, useState } from "react";
import { Ring, type RingMetal } from "@/components/brand/Ring";
import { useScrollProgress } from "@/components/motion/useScrollProgress";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import { readTone, toneLab, type Rankings } from "@/lib/landing/tone";
import { SCAN_SKIN } from "@/lib/landing/config";
import { useReducedMotion } from "motion/react";

/** Rings tilt by this many degrees per screen-width of distance from the centre. */
const RING_TILT_DEG = 14;
/** …and shrink by up to this share at a screen-width away. */
const RING_SHRINK = 0.18;
/** The outlined name slides against the ring by this many px per screen-width. */
const NAME_SLIDE_PX = 120;

/**
 * Landing section 4 (on the ink surface): the seven metals ranked for the example reading, a row
 * of rings that scrolls sideways while the page scrolls down. Desktop: a tall track with a sticky
 * viewport (CSS only pins it). Phones: a plain swipeable row with scroll-snap, no pinning.
 */
export function InkGallery({ rankings }: { rankings: Rankings }) {
  const t = useT();
  const reduced = useReducedMotion();
  const track = useRef<HTMLElement>(null);
  const row = useRef<HTMLUListElement>(null);
  const [travel, setTravel] = useState(0);
  const metals = readTone(toneLab(SCAN_SKIN.depth, SCAN_SKIN.undertone), rankings).metals;

  // Distance the row must travel (desktop only; phones scroll the row natively).
  useEffect(() => {
    const wide = window.matchMedia?.("(min-width: 1024px)");
    const measure = () => {
      const el = row.current;
      setTravel(wide?.matches && el ? Math.max(0, el.scrollWidth - window.innerWidth + 64) : 0);
    };
    measure();
    // The row's own size changes when fonts and images settle, not only when the window does.
    const watcher = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    for (const item of Array.from(row.current?.children ?? [])) watcher?.observe(item);
    window.addEventListener("resize", measure);
    wide?.addEventListener("change", measure);
    return () => {
      watcher?.disconnect();
      window.removeEventListener("resize", measure);
      wide?.removeEventListener("change", measure);
    };
  }, [metals.length]);

  // A new travel distance changes where the row should be: let the scroll handler place it.
  useEffect(() => {
    window.dispatchEvent(new Event("scroll"));
  }, [travel]);

  /** Turn, shrink and slide each ring by how far it is from the middle of the screen. */
  function placeRings() {
    const el = row.current;
    if (!el || reduced) return;
    const box = el.getBoundingClientRect();
    if (box.bottom < 0 || box.top > window.innerHeight) return;
    for (const item of Array.from(el.children) as HTMLElement[]) {
      const r = item.getBoundingClientRect();
      const o = (r.left + r.width / 2 - window.innerWidth / 2) / window.innerWidth;
      item.style.setProperty("--rot", `${(o * -RING_TILT_DEG).toFixed(2)}deg`);
      item.style.setProperty("--sc", (1 - Math.min(Math.abs(o), 1) * RING_SHRINK).toFixed(3));
      item.style.setProperty("--nx", `${(o * -NAME_SLIDE_PX).toFixed(1)}px`);
    }
  }

  useScrollProgress(track, (p) => {
    if (row.current) row.current.style.transform = travel ? `translateX(${-p * travel}px)` : "";
    placeRings();
  });

  return (
    <section
      ref={track}
      aria-labelledby="gallery-title"
      className="tm-night relative lg:h-[calc(100svh+var(--travel,2600px))]"
      style={{ "--travel": `${travel}px` } as React.CSSProperties}
    >
      <div className="flex flex-col justify-center gap-6 overflow-hidden py-20 lg:sticky lg:top-0 lg:h-svh lg:pt-[72px] lg:pb-0">
        <div className="flex items-end justify-between gap-6 px-5 lg:px-[clamp(1rem,4.5vw,4rem)]">
          <div>
            <p className="eyebrow opacity-70">{t("home.gallery.eyebrow")}</p>
            <h2
              id="gallery-title"
              className="display-section mt-3.5 text-[clamp(2rem,3.4vw,3rem)] leading-tight"
            >
              {t("home.gallery.title")}
            </h2>
          </div>
          <p aria-hidden="true" className="eyebrow hidden opacity-70 lg:block">
            {t("home.gallery.hint")}
          </p>
        </div>
        <ul
          ref={row}
          onScroll={placeRings}
          className="flex snap-x snap-mandatory overflow-x-auto pl-5 [scrollbar-width:none] lg:snap-none lg:overflow-visible lg:pl-[clamp(1rem,4.5vw,4rem)] lg:will-change-transform"
        >
          {metals.map((m, i) => (
            <li
              key={m.id}
              className="relative grid h-[min(60svh,34rem)] flex-[0_0_80vw] snap-start place-items-center overflow-hidden border-l border-white/15 lg:flex-[0_0_clamp(18.75rem,40vw,37.5rem)]"
            >
              <span className="eyebrow absolute top-0 left-6 opacity-60">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-display text-[clamp(2.5rem,4.4vw,5rem)] whitespace-nowrap text-transparent italic [-webkit-text-stroke:1px_rgb(255_255_255/0.28)] [translate:var(--nx,0px)_0]"
              >
                {t(`metals.${m.id}` as MessageKey)}
              </span>
              <Ring
                metal={m.id as RingMetal}
                className="relative w-[74%] [transform:rotate(var(--rot,0deg))_scale(var(--sc,1))]"
              />
              <p className="absolute inset-x-6 bottom-0 flex items-end justify-between gap-3">
                <b className="font-display text-2xl font-normal">
                  {t(`metals.${m.id}` as MessageKey)}
                </b>
                <span className="eyebrow pb-1 opacity-80">
                  {t(`recommend.tiers.${m.tier}` as MessageKey)}
                </span>
              </p>
            </li>
          ))}
        </ul>
        <p className="px-5 text-[0.8125rem] opacity-70 lg:px-[clamp(1rem,4.5vw,4rem)]">
          {t("home.gallery.example")}
        </p>
      </div>
    </section>
  );
}
