"use client";

import { useRef, useState } from "react";
import { Ring, type RingMetal } from "@/components/brand/Ring";
import { useScrollProgress } from "@/components/motion/useScrollProgress";
import { bestLine } from "@/i18n/toneSentence";
import { useT } from "@/i18n/useT";
import type { MessageKey } from "@/i18n/messages";
import { contrastRatio } from "@/lib/color";
import { topMetals, UNDERTONE_COLUMNS } from "@/lib/guide";
import { toneHex, toneLab } from "@/lib/landing/tone";
import metalsFile from "@/data/metals.json";
import { useLocaleStore } from "@/store/locale";

/** The ring shown for each undertone: silver, both together, yellow gold. */
const RING_FOR = { cool: "silver", neutral: "mixed-metals", warm: "yellow-gold" } as const;
const SKIN_DEPTH = 0.42;
const UNDERTONE_VALUE = { cool: -1, neutral: 0, warm: 1 } as const;
const NAMED_METALS = 2;

/**
 * Chapter 2 (redesign milestone 6): a ring on a skin colour, pinned with CSS `sticky`, whose metal
 * and skin change from cool to neutral to warm as you scroll. The three texts are real content in
 * normal flow order; the stage is decorative.
 */
export function UndertoneRing() {
  const t = useT();
  const locale = useLocaleStore((s) => s.locale);
  const track = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  useScrollProgress(track, (p) => setStep(Math.min(2, Math.floor(p * 3))));

  const undertone = UNDERTONE_COLUMNS[step]!;
  const skin = toneHex(toneLab(SKIN_DEPTH, UNDERTONE_VALUE[undertone]));
  const ink = contrastRatio("#ffffff", skin) > contrastRatio("#000000", skin) ? "#fff" : "#000";
  return (
    <div ref={track} className="relative mt-16 h-[260svh]" data-testid="undertone-ring">
      <div className="sticky top-20 grid h-[calc(100svh-6rem)] gap-6 lg:grid-cols-2 lg:items-stretch short:grid-cols-2">
        <div
          aria-hidden="true"
          style={{ background: skin, color: ink }}
          className="grid min-h-0 place-items-center overflow-hidden transition-[background-color] duration-700"
        >
          <Ring
            metal={RING_FOR[undertone] as RingMetal}
            className="h-[70%] w-auto max-w-[80%] lg:h-auto lg:w-[min(60%,24rem)]"
          />
        </div>
        <div className="relative min-h-0">
          <h3 className="font-display text-[1.625rem] font-medium short:text-[1.25rem]">
            {t("guide.ring.title")}
          </h3>
          <ol className="relative mt-6 short:mt-3">
            {UNDERTONE_COLUMNS.map((u, i) => (
              <li
                key={u}
                aria-current={i === step || undefined}
                className={`absolute inset-x-0 top-0 transition-[opacity,transform] duration-700 ease-out ${i === step ? "opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}
              >
                <p className="font-display text-[clamp(2.5rem,5vw,4.5rem)] leading-none short:text-[2.25rem]">
                  {t(`undertone.${u}` as MessageKey)}
                </p>
                <p className="mt-4 max-w-[26em] text-lg text-muted short:mt-2 short:text-base">
                  {bestLine(
                    t,
                    locale,
                    u === "neutral" ? [] : topMetals(metalsFile.metals, u, NAMED_METALS),
                  )}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
