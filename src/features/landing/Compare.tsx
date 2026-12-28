"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Ring } from "@/components/brand/Ring";
import { useInView } from "@/components/motion/useInView";
import { useSwipeSafeRange } from "@/components/ui/useSwipeSafeRange";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import { SCAN_SKIN } from "@/lib/landing/config";
import { readTone, toneHex, toneLab, type Rankings } from "@/lib/landing/tone";

/** The one-time hint: the divider sweeps to these positions (%) over this long. */
const HINT_POSITIONS = [50, 26, 74, 50] as const;
const HINT_MS = 2600;

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/**
 * Landing section 5: the same skin colour with a silver ring on the left and a yellow gold ring
 * on the right, split by a draggable line. The slider is a native range input (arrow keys work),
 * invisible over the box. The tiers shown are the engine's for the example reading. One hint
 * wiggle plays the first time it is seen (not with reduced motion).
 */
export function Compare({ rankings }: { rankings: Rankings }) {
  const t = useT();
  const reduced = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const seen = useInView(box, { amount: 0.6 });
  const [pos, setPos] = useState(50);
  // Set once the visitor takes the slider: the hint must never fight them.
  const touched = useRef(false);
  const swipe = useSwipeSafeRange(setPos);
  const reading = readTone(toneLab(SCAN_SKIN.depth, SCAN_SKIN.undertone), rankings);
  const tier = (id: string) => reading.metals.find((m) => m.id === id)?.tier ?? "good";

  useEffect(() => {
    if (!seen || reduced || touched.current) return;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min((now - start) / HINT_MS, 1);
      const seg = Math.min(Math.floor(p * 3), 2);
      const v =
        HINT_POSITIONS[seg]! +
        (HINT_POSITIONS[seg + 1]! - HINT_POSITIONS[seg]!) * ease(p * 3 - seg);
      if (touched.current) return;
      setPos(v);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [seen, reduced]);

  const side = (id: "silver" | "yellow-gold") =>
    `${t(`metals.${id}` as MessageKey)} · ${t(`recommend.tiers.${tier(id)}` as MessageKey)}`;
  return (
    <section
      aria-labelledby="compare-title"
      className="mx-auto w-full max-w-[90rem] px-5 py-20 md:px-[clamp(1rem,4.5vw,4rem)] lg:py-32"
    >
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow text-muted">{t("home.compare.eyebrow")}</p>
          <h2
            id="compare-title"
            className="display-section mt-4 text-[clamp(2rem,3.2vw,2.75rem)] leading-[1.1]"
          >
            {t("home.compare.title")}
          </h2>
        </div>
        <p className="max-w-[22em] text-muted">{t("home.compare.body")}</p>
      </div>
      <div
        ref={box}
        style={
          {
            "--pos": `${pos}%`,
            background: `radial-gradient(60% 60% at 50% 35%, rgb(255 236 220 / 0.45), transparent 70%), ${toneHex(toneLab(SCAN_SKIN.depth, SCAN_SKIN.undertone))}`,
          } as CSSProperties
        }
        className="relative aspect-[4/5] overflow-hidden select-none sm:aspect-[16/7.5] has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-4 has-[input:focus-visible]:outline-focus"
      >
        <div className="absolute inset-0 grid place-items-center">
          <Ring metal="silver" className="w-[70%] sm:w-[min(40%,27.5rem)]" />
          <span className="eyebrow absolute top-6 left-6 text-ink sm:top-auto sm:bottom-6">
            {side("silver")}
          </span>
        </div>
        <div className="absolute inset-0 grid [clip-path:inset(0_0_0_var(--pos))] place-items-center">
          <Ring metal="yellow-gold" className="w-[70%] sm:w-[min(40%,27.5rem)]" />
          <span className="eyebrow absolute right-6 bottom-6 text-ink">{side("yellow-gold")}</span>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-[var(--pos)] w-px bg-white"
        >
          <i className="absolute top-1/2 left-1/2 grid size-[3.25rem] -translate-1/2 place-items-center bg-white text-lg tracking-widest text-ink not-italic">
            ‹ ›
          </i>
        </div>
        <input
          ref={range}
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.round(pos)}
          aria-label={t("home.compare.slider")}
          onChange={(e) => {
            touched.current = true;
            setPos(Number(e.target.value));
          }}
          onPointerDown={(e) => {
            touched.current = true;
            swipe.onPointerDown(e);
          }}
          onPointerCancel={swipe.onPointerCancel}
          onKeyDown={() => (touched.current = true)}
          className="absolute inset-0 m-0 size-full touch-pan-y cursor-ew-resize opacity-0"
        />
      </div>
    </section>
  );
}
