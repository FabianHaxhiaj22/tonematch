"use client";

import { useRef, useState } from "react";
import { useScrollProgress } from "@/components/motion/useScrollProgress";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import { DEPTH_TONES } from "@/lib/landing/config";
import { shiftAt } from "@/lib/landing/shift";

/**
 * Landing section 2: the sticky screen moves through the six depth tones as you scroll, with the
 * colour's hex code in giant type. Pinned by CSS `sticky`; readable as normal flow without it.
 * The colour fills the whole track, not only the sticky screen: when a phone's address bar slides
 * away the screen is taller than `svh`, and the strip below would show the page behind.
 * The colours are illustrations of the depth scale, not a measurement.
 */
export function ColourShift() {
  const t = useT();
  const track = useRef<HTMLElement>(null);
  const hex = useRef<HTMLParagraphElement>(null);
  const mark = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);

  useScrollProgress(track, (p) => {
    const s = shiftAt(p);
    const el = track.current;
    if (!el) return;
    el.style.background = s.hex;
    el.style.color = s.text;
    if (hex.current) hex.current.textContent = s.hex.toUpperCase();
    mark.current?.style.setProperty("left", `${p * 100}%`);
    setStep(s.index);
  });

  const tone = DEPTH_TONES[step]!;
  return (
    <section
      ref={track}
      aria-labelledby="shift-title"
      style={{ background: DEPTH_TONES[0].hex, color: "#000" }}
      className="relative h-[260svh] lg:h-[320svh]"
    >
      <div className="sticky top-0 grid h-svh place-content-center justify-items-center gap-5 px-4 pt-[72px] text-center short:gap-2">
        <h2 id="shift-title" className="eyebrow">
          {t(`depth.${tone.depth}` as MessageKey)}
        </h2>
        <p
          ref={hex}
          data-testid="shift-hex"
          aria-hidden="true"
          className="font-display text-[clamp(3.5rem,16vw,15.5rem)] leading-none tracking-[-0.03em] tabular-nums short:text-[4.5rem]"
        >
          {DEPTH_TONES[0].hex.toUpperCase()}
        </p>
        <p className="max-w-[26em] text-[1.0625rem]">{t("home.shift.lede")}</p>
        <div
          aria-hidden="true"
          className="relative mt-4 grid grid-cols-6 outline outline-1 outline-current short:mt-2"
        >
          {DEPTH_TONES.map((d) => (
            <i key={d.depth} className="block h-3 w-9 sm:w-12" style={{ background: d.hex }} />
          ))}
          <i
            ref={mark}
            className="absolute -top-2 block h-7 w-0.5 -translate-x-px bg-current"
            style={{ left: 0 }}
          />
        </div>
        <p className="text-[0.8125rem] opacity-80">{t("home.shift.note")}</p>
      </div>
    </section>
  );
}
