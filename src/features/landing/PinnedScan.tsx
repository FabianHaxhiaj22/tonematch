"use client";

import { useRef, useState, type CSSProperties } from "react";
import { useScrollProgress } from "@/components/motion/useScrollProgress";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import { SCAN_SKIN } from "@/lib/landing/config";
import { toneHex, toneLab } from "@/lib/landing/tone";

const READINGS = ["forehead", "leftCheek", "rightCheek"] as const;
/** Same shades as the hero's samples, so the two sections tell one story. */
/** Where each reading sits on this section's own face outline (drawing units, 300 × 400). */
const SPOT = {
  forehead: { x: 150, y: 118 },
  leftCheek: { x: 96, y: 232 },
  rightCheek: { x: 204, y: 232 },
} as const;
const SHADE = { forehead: -0.05, leftCheek: 0, rightCheek: 0.02 } as const;

/**
 * Landing section 3: a reticle moves over the forehead and both cheeks while the text beside it
 * changes, with a progress line. Pinned by CSS `sticky`; without it the three readings simply
 * stack. The face is the mannequin's own outline; the colours are an example.
 */
export function PinnedScan() {
  const t = useT();
  const track = useRef<HTMLElement>(null);
  const bar = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const W = 300;
  const H = 400;
  const at = (id: (typeof READINGS)[number]) => SPOT[id];

  useScrollProgress(track, (p) => {
    bar.current?.style.setProperty("--p", String(p));
    setStep(Math.min(READINGS.length - 1, Math.floor(p * READINGS.length)));
  });

  const current = READINGS[step]!;
  const colour = (id: (typeof READINGS)[number]) =>
    toneHex(toneLab(SCAN_SKIN.depth + SHADE[id], SCAN_SKIN.undertone));
  return (
    <section ref={track} aria-labelledby="scan-title" className="relative h-[340svh] lg:h-[420svh]">
      <div className="sticky top-0 grid h-svh grid-rows-[42svh_1fr] pt-[72px] low:grid-rows-[32svh_1fr] lg:grid-cols-2 lg:grid-rows-1 short:grid-cols-2 short:grid-rows-1">
        <div className="relative grid place-items-center overflow-hidden bg-sunken">
          <p className="eyebrow absolute top-6 left-6">{t("home.scan.label")}</p>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            aria-hidden="true"
            className="h-[34svh] w-auto overflow-visible low:h-[22svh] lg:h-[min(72vh,44rem)]"
          >
            <FaceLines />
            {READINGS.map((id, i) => {
              const p = at(id);
              return (
                <circle
                  key={id}
                  cx={p.x}
                  cy={p.y}
                  r={10}
                  fill={i <= step ? colour(id) : "#fff"}
                  stroke="#151413"
                  strokeWidth={1.5}
                  className="transition-[fill] duration-500"
                />
              );
            })}
            <rect
              x={-22}
              y={-22}
              width={44}
              height={44}
              fill="none"
              stroke="#151413"
              strokeWidth={1.5}
              className="transition-transform duration-[900ms] ease-out"
              style={{ transform: `translate(${at(current).x}px, ${at(current).y}px)` }}
            />
          </svg>
        </div>
        <div className="relative px-6 py-6 short:py-3 low:py-4 lg:grid lg:content-center lg:p-[clamp(1.5rem,5vw,5rem)]">
          <h2 id="scan-title" className="sr-only">
            {t("home.scan.label")}
          </h2>
          <p className="eyebrow text-muted">
            {t("home.scan.reading", { n: step + 1, total: READINGS.length })}
          </p>
          <ol className="relative mt-4 h-[26svh] low:mt-2 lg:h-[clamp(24rem,32vw,40rem)]">
            {READINGS.map((id, i) => (
              <li
                key={id}
                aria-hidden={i !== step}
                className={`absolute inset-x-0 top-0 transition-[opacity,transform] duration-700 ease-out ${i === step ? "opacity-100" : "translate-y-3 opacity-0"}`}
              >
                <h3 className="font-display text-[clamp(2.5rem,5.6vw,5.75rem)] leading-none tracking-[-0.02em]">
                  {t(`home.scan.${id}.title` as MessageKey)}
                </h3>
                <p className="mt-4 max-w-[24em] text-[1.0625rem] low:mt-2 low:leading-snug text-muted lg:text-[clamp(1.0625rem,1.35vw,1.75rem)]">
                  {t(`home.scan.${id}.body` as MessageKey)}
                </p>
                <p className="mt-6 flex items-center gap-4 low:mt-3">
                  <i
                    className="block size-12 low:size-9 lg:size-[clamp(4rem,5vw,7rem)]"
                    style={{ background: colour(id) }}
                  />
                  <span className="font-display text-2xl lg:text-[clamp(1.5rem,2.2vw,3rem)]">
                    {colour(id).toUpperCase()}
                  </span>
                </p>
              </li>
            ))}
          </ol>
          <p className="eyebrow absolute bottom-12 left-6 text-muted low:bottom-9 lg:left-[clamp(1.5rem,5vw,5rem)]">
            {t("home.scan.example")}
          </p>
          <span
            ref={bar}
            aria-hidden="true"
            style={{ "--p": 0 } as CSSProperties}
            className="absolute inset-x-6 bottom-6 h-px bg-line after:absolute after:inset-0 after:origin-left after:scale-x-[var(--p)] after:bg-ink lg:inset-x-[clamp(1.5rem,5vw,5rem)]"
          />
        </div>
      </div>
    </section>
  );
}

/** A simple outline of a face (decorative). */
function FaceLines() {
  const stroke = { fill: "none", stroke: "#151413", strokeWidth: 1.5 } as const;
  return (
    <>
      <ellipse cx={150} cy={200} rx={112} ry={150} {...stroke} />
      <path d="M92 168q22-12 44 0M164 168q22-12 44 0" {...stroke} />
      <path d="M98 190q16 10 32 0M170 190q16 10 32 0" {...stroke} />
      <path d="M150 196v52l-12 8M150 256h12" {...stroke} />
      <path d="M122 292q28 16 56 0" {...stroke} />
    </>
  );
}
