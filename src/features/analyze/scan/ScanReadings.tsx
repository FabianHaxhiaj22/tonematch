"use client";

import { MstCredit } from "@/features/results/MstCredit";
import { UndertoneDial } from "@/features/results/UndertoneDial";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import type { PhotoSummary } from "@/lib/analysis/score";
import { labToSrgb, rgbToHex, type Lab } from "@/lib/color";
import { neutralLine, photoReading, plotPoint, type ScanReadings } from "@/lib/scan";

const key = (k: string) => k as MessageKey;
const hex = (lab: Lab) => rgbToHex(labToSrgb(lab));

/** The three regions in reading order, as the log lists them. */
const REGIONS = ["forehead", "rightCheek", "leftCheek"] as const;

/** Drawing box of the a*b* plot. */
const PLOT = { width: 300, height: 170 } as const;

/** A rounded card on the night surface. */
export function ScanCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-card border border-line bg-surface p-5 ${className}`}>{children}</div>
  );
}

/** The three region colours (medians of the kept pixels), named. */
export function RegionSwatches({ readings }: { readings: ScanReadings }) {
  const t = useT();
  return (
    <ul className="grid grid-cols-3 gap-3 text-center text-[0.8125rem]" data-testid="scan-swatches">
      {REGIONS.map((region) => {
        const { median, covered } = readings.regions[region];
        return (
          <li key={region} className="flex flex-col items-center gap-2">
            <span
              aria-hidden="true"
              className={`block size-12 rounded-full border border-line ${covered ? "border-dashed opacity-40" : ""}`}
              style={median ? { backgroundColor: hex(median) } : undefined}
            />
            {t(key(`analyze.scan.regions.${region}`))}
            {covered && <span className="text-muted">{t("analyze.scan.covered")}</span>}
          </li>
        );
      })}
    </ul>
  );
}

/** Sampled colours on the a*b* plane with each region's median and the neutral hue line. */
export function AbPlot({ readings }: { readings: ScanReadings }) {
  const t = useT();
  const line = neutralLine(PLOT);
  return (
    <figure>
      <svg
        viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
        aria-hidden="true"
        focusable="false"
        className="mt-4 w-full"
        data-testid="scan-plot"
      >
        <rect width={PLOT.width} height={PLOT.height} rx="10" className="fill-sunken" />
        <line
          x1={line.from.x}
          y1={line.from.y}
          x2={line.to.x}
          y2={line.to.y}
          stroke="currentColor"
          strokeOpacity="0.45"
          strokeDasharray="4 4"
        />
        {REGIONS.flatMap((region) =>
          (readings.regions[region].covered ? [] : readings.regions[region].samples).map(
            (lab, i) => {
              const p = plotPoint(lab, PLOT);
              return <circle key={`${region}-${i}`} cx={p.x} cy={p.y} r="3" fill={hex(lab)} />;
            },
          ),
        )}
        {REGIONS.map((region) => {
          const { median, covered } = readings.regions[region];
          if (!median || covered) return null;
          const p = plotPoint(median, PLOT);
          return (
            <circle
              key={region}
              cx={p.x}
              cy={p.y}
              r="7"
              fill="none"
              className="stroke-accent"
              strokeWidth="2"
            />
          );
        })}
      </svg>
      <figcaption className="mt-2 text-[0.8125rem] text-muted">
        {t("analyze.scan.plot.caption")}
      </figcaption>
    </figure>
  );
}

/**
 * The photo-only reading: undertone dial, MST position, what lowered the photo confidence and
 * the percentage. The dial and bar are decorative; the same values are given as text.
 */
export function PhotoReadingView({ summary }: { summary: PhotoSummary }) {
  const t = useT();
  const r = photoReading(summary);
  const undertone = t(key(`undertone.${r.label}`));
  return (
    <div data-testid="scan-reading" data-photo-confidence={r.confidencePercent}>
      <p className="eyebrow text-accent">{t("analyze.scan.dial.title")}</p>
      <div className="mt-2 flex justify-center">
        <UndertoneDial score={r.score} />
      </div>
      <p className="text-center font-display text-[1.5rem] leading-tight">{undertone}</p>

      <p className="mt-5 eyebrow text-accent">{t("analyze.scan.mst.title")}</p>
      <div aria-hidden="true" className="mt-3 flex items-center gap-1" data-mst-track>
        {Array.from({ length: r.mstSteps }, (_, i) => i + 1).map((n) => (
          <span
            key={n}
            data-current={n === r.mstApprox || undefined}
            className={`block flex-1 rounded-[3px] ${n === r.mstApprox ? "h-3 bg-accent" : "h-1.5 bg-line"}`}
          />
        ))}
      </div>
      <p className="mt-2 text-[0.875rem]">{t("depth.mstApprox", { value: r.mstApprox })}</p>
      <MstCredit className="mt-1" />

      <p className="mt-5 eyebrow text-accent">{t("analyze.scan.factors.title")}</p>
      <ul className="mt-2 space-y-1 text-[0.875rem]" data-testid="scan-factors">
        {r.factors.length === 0 ? (
          <li className="text-muted">{t("analyze.scan.factors.none")}</li>
        ) : (
          r.factors.map((f, i) => (
            <li key={`${f.reason}-${i}`} className="flex justify-between gap-4">
              <span>{t(key(f.key))}</span>
              <span className="text-muted tabular-nums">
                {/* A true minus sign (U+2212), not a hyphen. */}
                {f.percent < 0 ? `\u2212${-f.percent}` : f.percent}%
              </span>
            </li>
          ))
        )}
      </ul>
      <p className="mt-4 flex items-baseline justify-between border-t border-line pt-3">
        <span className="eyebrow text-accent">{t("analyze.scan.confidence")}</span>
        <b className="font-display text-[1.75rem] font-normal tabular-nums">
          {r.confidencePercent}%
        </b>
      </p>
      <p className="sr-only">
        {t("analyze.scan.readingText", { undertone, percent: r.confidencePercent })}
      </p>
    </div>
  );
}

/**
 * After the scan, while the photo is still held (the warnings report and the white-paper step):
 * the region colours and the photo reading in one card. `summary` may be the calibrated preview,
 * so the dial and factors settle on the corrected numbers.
 */
export function ScanSummary({
  summary,
  readings,
}: {
  summary: PhotoSummary;
  readings: ScanReadings | null;
}) {
  const t = useT();
  return (
    <section
      aria-label={t("analyze.scan.summaryTitle")}
      className="tm-night rounded-card p-4 md:p-6"
      data-testid="scan-summary"
    >
      <div className="grid items-start gap-4 md:grid-cols-2">
        {readings && (
          <ScanCard>
            <p className="eyebrow text-accent">{t("analyze.scan.plot.title")}</p>
            <div className="mt-4">
              <RegionSwatches readings={readings} />
            </div>
            <AbPlot readings={readings} />
          </ScanCard>
        )}
        <ScanCard className={readings ? "" : "md:col-span-2"}>
          <PhotoReadingView summary={summary} />
        </ScanCard>
      </div>
    </section>
  );
}
