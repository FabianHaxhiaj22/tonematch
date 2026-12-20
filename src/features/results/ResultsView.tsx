"use client";

import type { ReactNode } from "react";
import { Gem } from "@/components/brand/Gem";
import { GEM_STOPS, type GemStone } from "@/components/brand/gems";
import { NoticeIcon } from "@/components/icons";
import { CONTAINER } from "@/components/layout/container";
import { SECTION_STAGGER_S } from "@/components/motion/config";
import { InViewReveal } from "@/components/motion/InViewReveal";
import { Reveal } from "@/components/motion/Reveal";
import { ShareCard } from "@/features/share/ShareCard";
import type { MessageKey } from "@/i18n/messages";
import { bestLine, depthPhrase, undertonePhrase } from "@/i18n/toneSentence";
import { useT } from "@/i18n/useT";
import type { ResultsView as View } from "@/lib/results";
import { useLocaleStore } from "@/store/locale";
import { contrastRatio } from "@/lib/color";
import { DEPTH_TONES } from "@/lib/landing/config";
import { MetalsPinned } from "./MetalsPinned";
import { QuoteBand } from "./QuoteBand";
import { ConfidenceRing } from "./ConfidenceRing";
import { TryOnBoard } from "./TryOnBoard";
import { MstCredit } from "./MstCredit";
import { SkinSwatch } from "./Swatches";
import { UndertoneDial } from "./UndertoneDial";

/** Message keys stored in the data files (validated by `pnpm validate:data`). */
const key = (k: string) => k as MessageKey;

/** One of the three summary boxes on the night band. */
function Box({ title, children, testId }: { title: string; children: ReactNode; testId: string }) {
  return (
    <section
      aria-label={title}
      data-testid={testId}
      className="flex flex-col border-t border-ink pt-4"
    >
      <h2 className="eyebrow text-accent">{title}</h2>
      {children}
    </section>
  );
}

/**
 * The results page (M7.5, D-043; first built in M6b-2). Top: a night band with the plain heading
 * ("Warm undertone · Medium skin", "Yellow gold & rose gold suit you best") and three rounded
 * boxes (undertone dial, confidence ring, depth with the MST strip and credit). Then the
 * low-confidence panel when needed (D-039), the one-line summary, the metals as glossy spheres
 * on the user's skin colour grouped by tier, styles in gold cards, finish advice, gemstones as in
 * prototype C, the share card, "Remember this result" and the notes.
 *
 * The view is never server-rendered (the analysis only exists in this tab), so animating it on
 * appearance never hides a first paint. With reduced motion everything is drawn final.
 */
export function ResultsView({
  view,
  endAction,
  eyebrow,
  remember,
  calibrated = false,
  guess,
}: {
  view: View;
  /** The last action: "Start again" for the live result, "Back to my results" for a saved one. */
  endAction: ReactNode;
  /** Replaces the "Step 3 · Your result" eyebrow (a saved result shows "Saved on …"). */
  eyebrow?: string;
  /** "Remember this result", beside the share card (live result only). */
  remember?: ReactNode;
  /**
   * The live result was calibrated with white paper (M7): say so under the confidence, which may
   * then exceed the uncalibrated cap. Saved results keep numbers only, so they don't show it.
   */
  calibrated?: boolean;
  /** "Your guess and the reading" (live result only, when the user made a guess; D-044). */
  guess?: ReactNode;
}) {
  const t = useT();
  const locale = useLocaleStore((s) => s.locale);
  const step = (i: number) => ({ index: i, stagger: SECTION_STAGGER_S });
  const undertone = undertonePhrase(t, view.undertone);
  const depth = depthPhrase(t, view.depth);
  // Text on the skin colour: whichever of black and white reads better.
  const onSkin =
    contrastRatio("#ffffff", view.skinHex) > contrastRatio("#000000", view.skinHex)
      ? "#fff"
      : "#000";
  const depthIndex = Math.max(
    0,
    DEPTH_TONES.findIndex((d) => d.depth === view.depth),
  );

  return (
    <>
      {/* ── Split hero: the sampled skin on the left, the verdict on the right ─────── */}
      <section className="grid lg:min-h-[calc(100svh-9rem)] lg:grid-cols-2">
        <div
          data-testid="skin-field"
          style={{ background: view.skinHex, color: onSkin }}
          className="flex min-h-[44svh] flex-col justify-between gap-10 px-6 py-8 md:px-12 lg:py-14"
        >
          <p className="eyebrow">{t("results.hero.sampled")}</p>
          <p className="font-display text-[clamp(3rem,7vw,7rem)] leading-none tracking-[-0.03em] tabular-nums">
            {view.skinHex.toUpperCase()}
          </p>
          <div aria-hidden="true">
            <div className="relative grid grid-cols-6 outline outline-1 outline-current">
              {DEPTH_TONES.map((d) => (
                <i key={d.depth} className="block h-3" style={{ background: d.hex }} />
              ))}
              <i
                className="absolute -top-2 block h-7 w-0.5 bg-current"
                style={{ left: `${((depthIndex + 0.5) / DEPTH_TONES.length) * 100}%` }}
              />
            </div>
            <p className="eyebrow mt-4">{depth}</p>
          </div>
        </div>
        <div
          className={`${CONTAINER} !mx-0 !max-w-none py-12 md:py-16 lg:px-[clamp(2rem,4vw,4rem)]`}
        >
          <Reveal {...step(0)}>
            <p className="eyebrow text-muted">{eyebrow ?? t("results.eyebrow")}</p>
            {view.uncertain ? (
              <>
                <h1 className="mt-3 font-display text-[clamp(2.5rem,5vw,4.25rem)] leading-[1.05] font-normal">
                  {t("results.uncertainTitle")}
                </h1>
                <p className="mt-4 text-lg text-muted">
                  {t("results.reading", { undertone: t(key(`undertone.${view.undertone}`)) })} ·{" "}
                  {depth}
                </p>
              </>
            ) : (
              <>
                {/* Undertone and depth as two flex items. When the depth doesn't fit beside the
                    undertone it moves to its own line, and its separator dot (outside its left
                    edge) is clipped there, so no line ever starts with "·". */}
                <h1
                  data-testid="profile-heading"
                  className="mt-3 flex flex-wrap items-baseline gap-x-6 overflow-x-clip font-display text-[clamp(2.5rem,4.6vw,4.25rem)] leading-[1.05] font-normal"
                >
                  <span>{undertone}</span>
                  <span className="relative text-[clamp(1.75rem,3.4vw,2.75rem)] text-accent italic">
                    <span aria-hidden="true" className="absolute right-full mr-2.5">
                      ·
                    </span>
                    <span className="sr-only">,</span> {depth}
                  </span>
                </h1>
                <p
                  data-testid="best-line"
                  className="mt-4 font-display text-[clamp(1.5rem,2.6vw,2rem)] leading-snug"
                >
                  {bestLine(t, locale, view.bestMetals)}
                </p>
              </>
            )}
          </Reveal>

          <div className="mt-10 grid gap-x-5 gap-y-8 lg:grid-cols-3">
            <Reveal {...step(1)} className="grid">
              <Box title={t("results.boxes.undertone")} testId="box-undertone">
                <div className="mt-4 flex flex-1 items-center justify-center">
                  <UndertoneDial score={view.undertoneScore} />
                </div>
                <p className="mt-3 text-[0.875rem] text-muted">{t("results.dial.caption")}</p>
              </Box>
            </Reveal>

            <Reveal {...step(2)} className="grid">
              <Box title={t("results.confidence.label")} testId="box-confidence">
                <div className="mt-5 flex flex-1 items-center gap-5 lg:flex-col lg:items-start lg:justify-center lg:gap-4">
                  <ConfidenceRing percent={view.confidencePercent} />
                  <p className="text-[0.875rem] text-muted">{t("results.confidence.hint")}</p>
                </div>
                <p className="mt-4 text-[0.875rem] text-muted">
                  {calibrated
                    ? t("results.confidence.calibrated")
                    : t("results.confidence.cap", { max: view.capPercent })}
                </p>
              </Box>
            </Reveal>

            <Reveal {...step(3)} className="grid">
              <Box title={t("results.boxes.depth")} testId="box-depth">
                <div className="mt-5 flex items-center gap-4 lg:flex-col lg:items-start lg:gap-3">
                  <SkinSwatch hex={view.skinHex} />
                  <div>
                    <p className="font-medium">{t("results.skin.label")}</p>
                    <p className="mt-1 text-[0.8125rem] text-muted">{t("results.skin.approx")}</p>
                  </div>
                </div>
                {/* Where the depth sits on the MST scale: a position on a neutral track, not
                    colour swatches (they looked like a wrong colour match, D-039). */}
                <div aria-hidden="true" className="mt-6 flex items-center gap-1" data-mst-track>
                  {Array.from({ length: view.mstSteps }, (_, i) => i + 1).map((n) => (
                    <span
                      key={n}
                      data-current={n === view.mstApprox || undefined}
                      className={`block flex-1 rounded-[3px] ${n === view.mstApprox ? "h-3 bg-accent" : "h-1.5 bg-line"}`}
                    />
                  ))}
                </div>
                <p className="mt-3 text-[0.875rem]">
                  {t("depth.mstApprox", { value: view.mstApprox })}
                </p>
                <MstCredit className="mt-1" />
              </Box>
            </Reveal>
          </div>
        </div>
      </section>

      <div className={`${CONTAINER} pt-12 md:pt-16`}>
        {/* ── The low-confidence message ─────────────────────────────── */}
        {view.leadNote && (
          <Reveal {...step(4)}>
            <div
              data-testid="lead-note"
              className="mx-auto flex max-w-3xl gap-4 rounded-card border-l-2 border-accent bg-surface p-5"
            >
              <NoticeIcon className="mt-1 shrink-0 text-accent" />
              <p className="text-lg">{t(key(`notes.${view.leadNote}`))}</p>
            </div>
          </Reveal>
        )}
        {guess && <Reveal {...step(4)}>{guess}</Reveal>}
      </div>

      {/* ── Metals: a ring on the skin colour changes metal as the ranked list scrolls ── */}
      <MetalsPinned view={view} />

      {/* ── The one-line explanation of the result, a word at a time ─────────────────── */}
      {view.summaryKey && <QuoteBand text={t(key(view.summaryKey))} />}

      <div className={`${CONTAINER} pb-12 md:pb-16`}>
        {/* ── Try-on board: the metals and gemstones on the skin colour (D-044) ──────── */}
        <TryOnBoard view={view} />

        {/* ── Styles ───────────────────────────────────────────────────────────────── */}
        <Reveal {...step(6)}>
          <section aria-labelledby="results-styles" className="mt-20 border-t border-line pt-16">
            <p aria-hidden="true" className="eyebrow text-accent">
              {view.styles
                .map((s) => t(key(`results.styles.categories.${s.category}`)))
                .join(" · ")}
            </p>
            <h2
              id="results-styles"
              className="mt-2 font-display text-[clamp(2rem,4vw,3rem)] leading-tight font-normal"
            >
              {t("results.styles.title")}
            </h2>
            <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {view.styles.map((s, i) => (
                <li key={s.category} data-category={s.category} className="gold-card p-6">
                  <div className="flex items-baseline justify-between gap-3 border-b border-line pb-4">
                    <h3 className="font-display text-[1.625rem] font-medium">
                      {t(key(`results.styles.categories.${s.category}`))}
                    </h3>
                    <span aria-hidden="true" className="eyebrow text-muted">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <ul>
                    {s.items.map((item) => (
                      <li key={item.id} className="border-b border-line py-3 last:border-b-0">
                        {t(key(item.labelKey))}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
            <p className="mt-8 flex flex-col gap-2 sm:flex-row sm:gap-6">
              <span className="eyebrow shrink-0 pt-1">{t("results.styles.finish")}</span>
              <span className="max-w-2xl text-muted">{t(key(view.finishKey))}</span>
            </p>
          </section>
        </Reveal>
      </div>

      {/* ── Gemstones: faceted stones that turn and catch the light on hover ───────── */}
      <section aria-labelledby="results-gemstones" className="bg-sunken">
        <InViewReveal className={`${CONTAINER} py-16 md:py-24`}>
          <p className="eyebrow text-muted">
            {t(key(`results.gemstones.eyebrow.${view.palette}`))}
          </p>
          <h2
            id="results-gemstones"
            className="display-section mt-3 text-[clamp(2rem,4vw,3rem)] leading-tight"
          >
            {t("results.gemstones.title")}
          </h2>
          <ul className="mt-12 grid grid-cols-2 gap-x-6 gap-y-12 sm:grid-cols-3 lg:grid-cols-6">
            {view.gemstones.map((g) => (
              <li key={g.id} className="tm-gem grid justify-items-start gap-4">
                {g.id in GEM_STOPS ? (
                  <Gem stone={g.id as GemStone} className="size-24" />
                ) : (
                  <span className="block size-24" style={{ background: g.swatch }} />
                )}
                <span className="font-display text-2xl">{t(key(g.nameKey))}</span>
              </li>
            ))}
          </ul>
        </InViewReveal>
      </section>

      {/* ── Share card and "Remember this result" (M6c) ──────────────────────────── */}
      <InViewReveal
        className={`${CONTAINER} grid gap-12 pt-16 ${remember ? "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-x-20" : ""}`}
      >
        <ShareCard view={view} wide={!remember} />
        {remember && <div className="lg:pt-20">{remember}</div>}
      </InViewReveal>

      {/* ── Notes and the last action (the disclaimer is the footer's note, D-039) ─── */}
      <InViewReveal
        className={`${CONTAINER} flex flex-col gap-8 py-16 lg:flex-row lg:items-end lg:justify-between`}
      >
        <div className="max-w-2xl">
          {view.notes.length > 0 && (
            <section aria-labelledby="results-notes" className="border-l-2 border-accent pl-5">
              <h2 id="results-notes" className="eyebrow">
                {t("results.notes.title")}
              </h2>
              <ul className="mt-2 space-y-2">
                {view.notes.map((n) => (
                  <li key={n.code}>{t(key(n.messageKey))}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <div className="self-start lg:self-auto">{endAction}</div>
      </InViewReveal>
    </>
  );
}
