"use client";

import { useReducedMotion } from "motion/react";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { cssGradient, METAL_STOPS, SILVER_STOPS } from "@/components/brand/metals";
import { MetalGradient } from "@/components/brand/MetalGradient";
import { DURATION_S, EASE_OUT } from "@/components/motion/config";
import { useHoverCapable } from "@/components/motion/useHoverCapable";
import type { MessageKey } from "@/i18n/messages";
import { depthPhrase, toneSentence, undertonePhrase } from "@/i18n/toneSentence";
import { useT } from "@/i18n/useT";
import { DEPTH_SLIDER, TABLE_METALS, UNDERTONE_SLIDER } from "@/lib/landing/config";
import { readTone, toneCaption, toneFromSliders, toneHex, type Rankings } from "@/lib/landing/tone";
import { useLocaleStore } from "@/store/locale";

/** Slider positions sampled for the gradient tracks (each track previews its own range). */
const TRACK_STOPS = 5;
/** Where the light sits before the pointer moves (fractions of the surface). */
const LIGHT_REST = { x: 0.3, y: 0.2 } as const;

const EASE_CSS = `cubic-bezier(${EASE_OUT.join(",")})`;

/** A ring lying on the surface, with two highlights that turn towards the light. */
function TableRing({
  metal,
  gradient,
  lightX,
}: {
  metal: string;
  gradient: string;
  lightX: number;
}) {
  return (
    <svg
      viewBox="0 0 120 70"
      focusable="false"
      aria-hidden="true"
      className="w-full overflow-visible"
    >
      <defs>
        <MetalGradient id={gradient} metal={metal} />
      </defs>
      <ellipse
        cx="60"
        cy="38"
        rx="44"
        ry="17"
        fill="none"
        stroke="rgba(0,0,0,.25)"
        strokeWidth="11"
        transform="translate(0 3)"
      />
      <ellipse
        cx="60"
        cy="38"
        rx="44"
        ry="17"
        fill="none"
        stroke={`url(#${gradient})`}
        strokeWidth="10"
      />
      <ellipse
        cx="60"
        cy="38"
        rx="44"
        ry="17"
        fill="none"
        stroke="#fff"
        strokeWidth="2.6"
        strokeLinecap="round"
        pathLength={100}
        strokeDasharray="9 91"
        strokeDashoffset={-(50 + 50 * lightX - 4.5)}
        opacity=".9"
      />
      <ellipse
        cx="60"
        cy="38"
        rx="44"
        ry="17"
        fill="none"
        stroke="#fff"
        strokeWidth="1.6"
        strokeLinecap="round"
        pathLength={100}
        strokeDasharray="5 95"
        strokeDashoffset={-(50 * (1 - lightX) - 2.5)}
        opacity=".45"
      />
    </svg>
  );
}

/**
 * Landing, second section (M7.5, from prototype A "Lumière"): a skin-coloured surface set by two
 * native sliders (depth, undertone). The three rings that suit the colour rise into the light,
 * and the full ranking (the real engine's, passed in from the server) reorders with a short FLIP
 * slide. Each slider announces its reading (aria-valuetext); the ranking is a plain ordered list.
 *
 * Motion: rings lift with a gentle spring and the list slides only when motion is allowed; the
 * light follows the pointer only on hover devices.
 */
export function LightTable({ rankings }: { rankings: Rankings }) {
  const t = useT();
  const locale = useLocaleStore((s) => s.locale);
  const reduced = useReducedMotion();
  const hover = useHoverCapable();
  const id = useId().replace(/[^\w-]/g, "");
  const [depthValue, setDepthValue] = useState<number>(DEPTH_SLIDER.initial);
  const [undertoneValue, setUndertoneValue] = useState<number>(UNDERTONE_SLIDER.initial);
  const [light, setLight] = useState<{ x: number; y: number }>(LIGHT_REST);
  const listRef = useRef<HTMLOListElement>(null);
  const tops = useRef(new Map<string, number>());

  const lab = toneFromSliders(depthValue, undertoneValue);
  const reading = readTone(lab, rankings);
  const order = reading.metals.map((mt) => mt.id).join();
  const tierOf = new Map(reading.metals.map((mt) => [mt.id, mt.tier]));

  const depthSpan = DEPTH_SLIDER.max - DEPTH_SLIDER.min;
  const toneSpan = UNDERTONE_SLIDER.max - UNDERTONE_SLIDER.min;
  const steps = Array.from({ length: TRACK_STOPS }, (_, i) => i / (TRACK_STOPS - 1));
  const depthTrack = `linear-gradient(90deg, ${steps
    .map((k) => toneHex(toneFromSliders(DEPTH_SLIDER.min + k * depthSpan, undertoneValue)))
    .join(", ")})`;
  const toneTrack = `linear-gradient(90deg, ${steps
    .map((k) => toneHex(toneFromSliders(depthValue, UNDERTONE_SLIDER.min + k * toneSpan)))
    .join(", ")})`;

  // FLIP: after the list reorders, slide each row from where it was to where it is now.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    for (const li of Array.from(list.children) as HTMLElement[]) {
      const key = li.dataset.metal!;
      const top = li.offsetTop;
      const before = tops.current.get(key);
      tops.current.set(key, top);
      if (reduced || before === undefined || before === top || !li.animate) continue;
      li.animate([{ transform: `translateY(${before - top}px)` }, { transform: "none" }], {
        duration: DURATION_S.base * 1000 + 70,
        easing: EASE_CSS,
      });
    }
  }, [order, reduced]);

  function moveLight(e: PointerEvent<HTMLDivElement>) {
    if (!hover || reduced) return;
    const r = e.currentTarget.getBoundingClientRect();
    setLight({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
  }

  const fieldStyle = {
    "--skin": toneHex(lab),
    "--lx": `${light.x * 100}%`,
    "--ly": `${light.y * 100}%`,
  } as CSSProperties;

  return (
    <section
      id="light-table"
      aria-labelledby="table-title"
      className="grid scroll-mt-6 gap-10 border-t border-line py-16 md:py-20 lg:grid-cols-[0.85fr_1.15fr] lg:gap-x-16"
    >
      <div>
        <p className="eyebrow text-accent">{t("landing.table.eyebrow")}</p>
        <h2
          id="table-title"
          className="mt-2 font-display text-[clamp(2rem,4vw,3rem)] leading-tight font-normal"
        >
          {t("landing.table.title")}
        </h2>
        <p className="mt-4 max-w-[34em] text-muted">{t("landing.table.lede")}</p>
      </div>

      <div className="tm-card p-4 sm:p-6 lg:row-span-2">
        <div aria-hidden="true">
          <div
            onPointerMove={moveLight}
            data-testid="light-field"
            className="relative aspect-[5/4] touch-pan-y overflow-hidden rounded-t-full rounded-b-card bg-[var(--skin)] [background-image:radial-gradient(70%_60%_at_var(--lx)_var(--ly),rgb(255_255_255/0.34),transparent_60%),radial-gradient(120%_90%_at_50%_120%,rgb(0_0_0/0.28),transparent_60%)] motion-safe:transition-[background-color] motion-safe:duration-500"
            style={fieldStyle}
          >
            <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.6)_0.6px,transparent_0.7px)] bg-[length:4px_4px] opacity-20 mix-blend-soft-light" />
            <div className="absolute inset-x-0 bottom-[14%] flex items-end justify-center gap-[4%]">
              {TABLE_METALS.map((metal) => {
                const tier = tierOf.get(metal) ?? "good";
                return (
                  <div
                    key={metal}
                    data-metal={metal}
                    data-tier={tier}
                    className="relative w-[28%] data-[tier=best]:-translate-y-3.5 data-[tier=care]:translate-y-1.5 data-[tier=care]:opacity-70 data-[tier=care]:saturate-[.55] motion-safe:transition-[translate,opacity,filter] motion-safe:duration-700 motion-safe:ease-spring"
                  >
                    <span
                      className={`absolute inset-x-[10%] bottom-[18%] h-[26%] rounded-full bg-[radial-gradient(closest-side,rgb(255_246_220/0.75),transparent)] motion-safe:transition-opacity motion-safe:duration-[600ms] ${tier === "best" ? "opacity-100" : "opacity-0"}`}
                    />
                    <TableRing metal={metal} gradient={`${id}-ring-${metal}`} lightX={light.x} />
                  </div>
                );
              })}
            </div>
          </div>
          {/* Names under the rings, on the card (readable in both themes). */}
          <div className="mt-3 flex justify-center gap-[4%] text-center">
            {TABLE_METALS.map((metal) => {
              const tier = tierOf.get(metal) ?? "good";
              return (
                <div key={metal} className="w-[28%]">
                  <span className="block text-[0.8125rem] leading-tight font-medium">
                    {t(`metals.${metal}` as MessageKey)}
                  </span>
                  <span
                    className={`mt-0.5 hidden text-[0.6875rem] tracking-[0.12em] uppercase sm:block ${tier === "best" ? "text-accent" : "text-muted"}`}
                  >
                    {t(`recommend.tiers.${tier}` as MessageKey)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-6 grid gap-5">
          <div>
            <label
              htmlFor={`${id}-depth`}
              className="mb-1.5 flex justify-between gap-3 text-[0.8125rem] text-muted"
            >
              <span>{t("landing.table.depth")}</span>
              <span className="font-medium text-ink">{depthPhrase(t, reading.depth)}</span>
            </label>
            <input
              id={`${id}-depth`}
              type="range"
              min={DEPTH_SLIDER.min}
              max={DEPTH_SLIDER.max}
              step={DEPTH_SLIDER.step}
              value={depthValue}
              aria-valuetext={depthPhrase(t, reading.depth)}
              onChange={(e) => setDepthValue(Number(e.target.value))}
              className="tm-range"
              style={{ "--track": depthTrack } as CSSProperties}
            />
          </div>
          <div>
            <label
              htmlFor={`${id}-tone`}
              className="mb-1.5 flex justify-between gap-3 text-[0.8125rem] text-muted"
            >
              <span>{t("landing.table.undertone")}</span>
              <span className="text-right font-medium text-ink">
                {undertonePhrase(t, reading.undertone)}
              </span>
            </label>
            <input
              id={`${id}-tone`}
              type="range"
              min={UNDERTONE_SLIDER.min}
              max={UNDERTONE_SLIDER.max}
              step={UNDERTONE_SLIDER.step}
              value={undertoneValue}
              aria-valuetext={undertonePhrase(t, reading.undertone)}
              onChange={(e) => setUndertoneValue(Number(e.target.value))}
              className="tm-range"
              style={{ "--track": toneTrack } as CSSProperties}
            />
          </div>
        </div>
      </div>

      <div>
        <p data-testid="table-caption" className="font-display text-2xl leading-snug">
          {toneSentence(t, locale, toneCaption(reading))}
        </p>
        <ol ref={listRef} aria-label={t("landing.table.rank")} className="mt-5 grid gap-1.5">
          {reading.metals.map((mt) => (
            <li
              key={mt.id}
              data-metal={mt.id}
              data-tier={mt.tier}
              className="grid grid-cols-[1.75rem_1fr_auto] items-center gap-3 rounded-control bg-sunken px-3 py-1.5"
            >
              <span
                aria-hidden="true"
                className="block size-7 rounded-full shadow-[inset_0_-3px_6px_rgb(0_0_0/0.18)]"
                style={{ backgroundImage: cssGradient(METAL_STOPS[mt.id] ?? SILVER_STOPS) }}
              />
              <span className="text-[0.9375rem]">{t(`metals.${mt.id}` as MessageKey)}</span>
              <span
                className={`text-[0.6875rem] tracking-[0.12em] uppercase ${mt.tier === "best" ? "font-medium text-accent" : "text-muted"}`}
              >
                {t(`recommend.tiers.${mt.tier}` as MessageKey)}
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-4 max-w-[38em] text-[0.8125rem] text-muted">{t("landing.table.note")}</p>
      </div>
    </section>
  );
}
