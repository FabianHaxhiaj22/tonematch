"use client";

import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { MetalGradient } from "@/components/brand/MetalGradient";
import { DURATION_S, EASE_OUT } from "@/components/motion/config";
import { useHoverCapable } from "@/components/motion/useHoverCapable";
import type { MessageKey } from "@/i18n/messages";
import { tonePair, toneSentence } from "@/i18n/toneSentence";
import { useT } from "@/i18n/useT";
import { CASE_PIECES, INITIAL_CHIP, TONE_CHIPS } from "@/lib/landing/config";
import { readTone, toneCaption, toneHex, toneLab, type Rankings } from "@/lib/landing/tone";
import { useLocaleStore } from "@/store/locale";

/** How far the case tilts towards the pointer, in degrees (hover devices only). */
const TILT_Y_DEG = 8;
const TILT_X_DEG = 6;
/** How much darker the skin-coloured glow under the pieces is than the tone (L* units). */
const GLOW_DARKEN_L = 32;
/** Opacity the pieces dip to while they re-plate. */
const REPLATE_DIM = 0.2;
/** Rise of the re-plated pieces, in px. */
const REPLATE_RISE_PX = 6;

const PIECES = ["ring", "hoop", "pendant"] as const;
type Piece = (typeof PIECES)[number];

function PieceArt({ piece, gradient }: { piece: Piece; gradient: string }) {
  const fill = `url(#${gradient})`;
  const art: Record<Piece, { viewBox: string; body: ReactNode }> = {
    ring: {
      viewBox: "0 0 160 140",
      body: (
        <>
          <ellipse cx="80" cy="86" rx="52" ry="40" fill="none" stroke={fill} strokeWidth="13" />
          <ellipse
            cx="80"
            cy="82"
            rx="52"
            ry="40"
            fill="none"
            stroke="rgba(255,255,255,.35)"
            strokeWidth="1.2"
            strokeDasharray="40 300"
          />
          <path d="M66 46 80 30 94 46 80 56Z" fill="#f4f1ff" opacity=".95" />
          <path d="M66 46 80 30 94 46" fill="none" stroke="#fff" strokeWidth="1" />
          <path d="M72 46h16" stroke={fill} strokeWidth="4" />
        </>
      ),
    },
    hoop: {
      viewBox: "0 0 160 160",
      body: (
        <>
          <path d="M80 18v10" stroke={fill} strokeWidth="5" strokeLinecap="round" />
          <circle cx="80" cy="88" r="56" fill="none" stroke={fill} strokeWidth="9" />
          <circle
            cx="80"
            cy="88"
            r="56"
            fill="none"
            stroke="rgba(255,255,255,.4)"
            strokeWidth="1.5"
            strokeDasharray="30 330"
            strokeDashoffset="-240"
          />
        </>
      ),
    },
    pendant: {
      viewBox: "0 0 160 160",
      body: (
        <>
          <path
            d="M14 10 Q80 96 146 10"
            fill="none"
            stroke={fill}
            strokeWidth="2.6"
            strokeDasharray="4 2"
          />
          <circle cx="80" cy="62" r="5" fill="none" stroke={fill} strokeWidth="3" />
          <path d="M80 70 C104 92 104 122 80 142 C56 122 56 92 80 70Z" fill={fill} />
          <path
            d="M80 78 C92 94 92 114 80 128"
            fill="none"
            stroke="rgba(255,255,255,.55)"
            strokeWidth="2"
          />
        </>
      ),
    },
  };
  const { viewBox, body } = art[piece];
  return (
    <svg
      viewBox={viewBox}
      focusable="false"
      aria-hidden="true"
      className="w-[min(150px,78%)] overflow-visible drop-shadow-[0_16px_14px_rgb(0_0_0/0.5)] motion-safe:transition-transform motion-safe:duration-[600ms] motion-safe:ease-spring motion-safe:[@media(hover:hover)]:group-hover:-translate-y-1.5 motion-safe:[@media(hover:hover)]:group-hover:-rotate-3"
    >
      {body}
    </svg>
  );
}

/**
 * Landing hero art (M7.5, from prototype C "Vitrine"): a jewellery case whose three pieces are
 * shown in the top metals for an illustrative skin tone. Picking another tone re-plates them,
 * using the real engine's ranking (passed in from the server) and the analysis's own depth and
 * undertone rules. The plain sentence under it is a polite live region.
 *
 * Motion: the re-plate sweep and fade only after a change, never on first paint; the pointer tilt
 * and glass highlight only on hover devices; nothing moves with reduced motion.
 */
export function VitrineCase({ rankings }: { rankings: Rankings }) {
  const t = useT();
  const locale = useLocaleStore((s) => s.locale);
  const reduced = useReducedMotion();
  const hover = useHoverCapable();
  const id = useId().replace(/[^\w-]/g, "");
  const caseRef = useRef<HTMLDivElement>(null);
  const [chip, setChip] = useState(INITIAL_CHIP);
  const [replates, setReplates] = useState(0);

  const tone = TONE_CHIPS[chip]!;
  const lab = toneLab(tone.depth, tone.undertone);
  const reading = readTone(lab, rankings);
  const top = reading.metals.slice(0, CASE_PIECES);
  const topKey = top.map((mt) => mt.id).join();
  const glow = toneHex({ ...lab, L: lab.L - GLOW_DARKEN_L });

  function choose(next: number) {
    const n = TONE_CHIPS[next]!;
    const nextTop = readTone(toneLab(n.depth, n.undertone), rankings).metals.slice(0, CASE_PIECES);
    setChip(next);
    if (nextTop.map((mt) => mt.id).join() !== topKey) setReplates((k) => k + 1);
  }

  function tilt(e: PointerEvent<HTMLDivElement>) {
    const el = caseRef.current;
    if (!el || reduced || !hover) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--ry", `${(x - 0.5) * TILT_Y_DEG}deg`);
    el.style.setProperty("--rx", `${-(y - 0.5) * TILT_X_DEG}deg`);
    el.style.setProperty("--gx", `${100 - x * 100}%`);
  }

  function untilt() {
    caseRef.current?.style.setProperty("--rx", "0deg");
    caseRef.current?.style.setProperty("--ry", "0deg");
  }

  const animateReplate = replates > 0 && !reduced;

  return (
    <div className="w-full">
      <div className="[perspective:1200px]">
        <div
          ref={caseRef}
          data-testid="vitrine-case"
          onPointerMove={tilt}
          onPointerLeave={untilt}
          className="tm-night relative aspect-[4/3.6] overflow-hidden rounded-card shadow-raised [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] motion-safe:transition-transform motion-safe:duration-[400ms] motion-safe:ease-out sm:aspect-[16/10] lg:aspect-[5/4]"
          style={{
            background: `radial-gradient(70% 80% at 50% 110%, ${glow}, transparent 70%), radial-gradient(120% 90% at 50% 0%, var(--tm-night-a), var(--tm-night-b) 70%)`,
          }}
        >
          {/* Fine grain and the glass highlight (decorative). */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.035)_0.7px,transparent_0.8px)] bg-[length:3px_3px]"
          />
          <m.ul
            key={topKey}
            aria-label={t("landing.case.label")}
            className="absolute inset-x-[3%] top-[10%] bottom-[10%] grid grid-cols-3 items-center"
            initial={animateReplate ? { opacity: REPLATE_DIM, y: REPLATE_RISE_PX } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DURATION_S.base, ease: EASE_OUT }}
          >
            {PIECES.map((piece, j) => {
              const metal = top[j];
              if (!metal) return null;
              const gradient = `${id}-pc-${j}`;
              return (
                <li
                  key={piece}
                  className="group relative grid justify-items-center gap-2 text-center"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-[30%] left-1/2 h-[160%] w-[140%] -translate-x-1/2 bg-[radial-gradient(40%_50%_at_50%_55%,rgb(255_244_214/0.16),transparent_70%)]"
                  />
                  <svg
                    width="0"
                    height="0"
                    className="absolute"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <defs>
                      <MetalGradient id={gradient} metal={metal.id} />
                    </defs>
                  </svg>
                  <PieceArt piece={piece} gradient={gradient} />
                  <span className="relative text-[0.9375rem] leading-tight font-medium sm:font-display sm:text-2xl sm:font-normal">
                    {t(`metals.${metal.id}` as MessageKey)}
                  </span>
                  <span className="relative text-[0.6875rem] leading-snug tracking-[0.16em] text-accent uppercase">
                    {t(`landing.case.pieces.${piece}` as MessageKey)}
                    <span className="hidden text-muted sm:block">
                      {t(`recommend.tiers.${metal.tier}` as MessageKey)}
                    </span>
                  </span>
                </li>
              );
            })}
          </m.ul>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_calc(var(--gx,30%)-18%),rgb(255_255_255/0.07)_var(--gx,30%),transparent_calc(var(--gx,30%)+14%))]"
          />
          {animateReplate && (
            <div
              key={replates}
              aria-hidden="true"
              data-testid="replate"
              className="pointer-events-none absolute inset-0 -translate-x-full bg-[linear-gradient(105deg,transparent_40%,rgb(255_248_230/0.22)_50%,transparent_60%)] motion-safe:animate-[tm-replate_var(--tm-dur-slow)_var(--tm-ease-out)]"
            />
          )}
        </div>
      </div>

      <fieldset className="mt-6">
        <legend className="eyebrow mx-auto mb-3 text-center text-muted">
          {t("landing.case.legend")}
        </legend>
        <div className="mx-auto grid w-fit grid-cols-4 gap-3 sm:flex sm:w-auto sm:flex-wrap sm:justify-center sm:gap-2.5">
          {TONE_CHIPS.map((c, i) => {
            const chipLab = toneLab(c.depth, c.undertone);
            const r = readTone(chipLab, rankings);
            return (
              <label
                key={i}
                className="relative size-11 cursor-pointer rounded-full shadow-[inset_0_-4px_8px_rgb(0_0_0/0.18),inset_0_3px_6px_rgb(255_255_255/0.25)] after:pointer-events-none after:absolute after:-inset-[5px] after:rounded-full after:border-[1.5px] after:border-transparent has-checked:after:border-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-[8px] has-focus-visible:outline-focus motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-spring motion-safe:[@media(hover:hover)]:hover:-translate-y-0.5"
                style={{ backgroundColor: toneHex(chipLab) }}
              >
                <input
                  type="radio"
                  name={`${id}-tone`}
                  value={i}
                  checked={chip === i}
                  onChange={() => choose(i)}
                  className="absolute inset-0 z-10 m-0 cursor-pointer opacity-0"
                />
                <span className="sr-only">
                  {t("landing.case.chip", {
                    number: i + 1,
                    tone: tonePair(t, r.undertone, r.depth),
                  })}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <p
        aria-live="polite"
        aria-atomic="true"
        data-testid="case-caption"
        className="mx-auto mt-4 min-h-[4.5em] max-w-[30em] text-center font-display text-2xl leading-snug sm:min-h-[3em]"
      >
        {toneSentence(t, locale, toneCaption(reading))}
      </p>
      <p className="mx-auto mt-2 max-w-[34em] text-center text-[0.8125rem] text-muted">
        {t("landing.case.note")}
      </p>
    </div>
  );
}
