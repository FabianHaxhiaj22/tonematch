"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { PlusIcon } from "@/components/icons";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import {
  PIPELINE_SOURCES,
  PIPELINE_START,
  PIPELINE_STEPS,
  pipelineValues,
  stepAt,
  type PipelineStep,
} from "@/lib/pipeline";
import type { PipelineSample } from "@/lib/pipeline/sample";
import { PipelineVisual } from "./PipelineVisual";

/** Roman numerals are decoration; the tabs carry the order for assistive tech ("Step n of 6"). */
const NUMERALS = ["I", "II", "III", "IV", "V", "VI"] as const;

/**
 * "How it works" as six steps (M7.5e, D-044): a rail of step tabs and one panel with the picture,
 * two sentences and an "Under the hood" disclosure. ARIA tabs with a roving tab stop: Tab reaches
 * the chosen step, the arrow keys (either direction, so it works as the column on phones and the
 * row on desktop), Home and End move between steps. Every panel is in the HTML; only one shows.
 * The numbers in the texts come from the app's config (`pipelineValues`).
 */
export function Pipeline({
  sample,
  metalCount,
  labelledBy,
}: {
  sample: PipelineSample;
  /** How many metals the engine ranks (from the data). */
  metalCount: number;
  /** id of the heading that names the step list. */
  labelledBy: string;
}) {
  const t = useT();
  const [selected, setSelected] = useState(PIPELINE_START);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const values = { ...pipelineValues(), metals: metalCount, total: PIPELINE_STEPS.length };
  const text = (step: PipelineStep, part: "title" | "body" | "hood") =>
    t(`pipeline.steps.${step}.${part}` as MessageKey, values);

  const choose = (i: number) => {
    setSelected(i);
    tabs.current[i]?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const moves: Record<string, number> = {
      ArrowRight: stepAt(i, 1),
      ArrowDown: stepAt(i, 1),
      ArrowLeft: stepAt(i, -1),
      ArrowUp: stepAt(i, -1),
      Home: 0,
      End: PIPELINE_STEPS.length - 1,
    };
    if (!(e.key in moves)) return;
    e.preventDefault();
    choose(moves[e.key]!);
  };

  const step = PIPELINE_STEPS[selected]!;
  return (
    <div data-testid="pipeline">
      <div
        role="tablist"
        aria-labelledby={labelledBy}
        className="relative mt-8 grid grid-cols-1 before:absolute before:top-5 before:bottom-5 before:left-[27px] before:w-px before:bg-linear-to-b before:from-gold-a before:via-gold-b before:to-gold-a md:grid-cols-6 md:gap-1.5 md:before:top-[27px] md:before:right-[8%] md:before:bottom-auto md:before:left-[8%] md:before:h-px md:before:w-auto md:before:bg-linear-to-r"
      >
        {PIPELINE_STEPS.map((id, i) => {
          const on = i === selected;
          return (
            <button
              key={id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`pipeline-tab-${id}`}
              aria-selected={on}
              aria-controls={`pipeline-panel-${id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => setSelected(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`group relative grid min-h-11 cursor-pointer grid-cols-[54px_1fr] items-center gap-3 rounded-control py-1.5 text-left text-sm md:grid-cols-1 md:justify-items-center md:gap-2.5 md:px-1 md:text-center ${on ? "text-ink" : "text-muted hover:text-ink"}`}
            >
              <span
                aria-hidden="true"
                className={`grid size-[54px] place-items-center rounded-full border font-display text-[1.375rem] italic motion-safe:transition-transform motion-safe:duration-300 ${on ? "scale-[1.08] border-ink bg-ink text-on-ink" : "border-line bg-surface text-accent"}`}
              >
                {NUMERALS[i]}
              </span>
              <span>{text(id, "title")}</span>
            </button>
          );
        })}
      </div>

      <div className="tm-card mt-6 grid gap-6 p-5 md:p-6 lg:grid-cols-[300px_1fr] lg:items-center">
        <PipelineVisual step={step} sample={sample} />
        {PIPELINE_STEPS.map((id, i) => (
          <div
            key={id}
            role="tabpanel"
            id={`pipeline-panel-${id}`}
            aria-labelledby={`pipeline-tab-${id}`}
            hidden={i !== selected}
            tabIndex={0}
            className="min-w-0 rounded-control focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
          >
            <p className="eyebrow text-accent">
              {t("pipeline.stepOf", { n: i + 1, total: PIPELINE_STEPS.length })}
            </p>
            <h3 className="mt-1 mb-3 font-display text-[clamp(1.75rem,3vw,2.125rem)] leading-tight font-medium">
              {text(id, "title")}
            </h3>
            <p className="max-w-[34rem] text-muted">{text(id, "body")}</p>
            <details className="group mt-4 rounded-control bg-sunken px-4 py-1 text-sm">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-medium [&::-webkit-details-marker]:hidden">
                <PlusIcon className="size-4 shrink-0 text-accent motion-safe:transition-transform group-open:rotate-45" />
                {t("pipeline.hood")}
              </summary>
              <p className="mt-2">{text(id, "hood")}</p>
              <p className="mt-2 pb-2">
                <code className="text-xs break-all text-muted">{PIPELINE_SOURCES[id]}</code>
              </p>
            </details>
          </div>
        ))}
      </div>
    </div>
  );
}
