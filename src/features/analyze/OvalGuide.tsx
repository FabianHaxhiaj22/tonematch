"use client";

import { useLayoutEffect, useRef } from "react";
import { useT } from "@/i18n/useT";
import { rememberStage } from "./handoff";

/** What the stage is showing: waiting, a file over the page, or something that went wrong. */
export type StageState = "idle" | "drag" | "error";

/**
 * The photo step's left half (redesign): a quiet stage with an oval to fit your face in and four
 * corner marks. It is the one frame of the whole upload: it reacts while a file is dragged over
 * the page (ink outline, a small lift, "Drop it here"), keeps its place when something goes wrong
 * (a gentle nudge; the message is beside it, never a different layout) and, when the photo is
 * chosen, notes where it was so the scan panel's photo can grow out of it. Decorative: the
 * picker and the tips are beside it.
 */
export function OvalGuide({ state = "idle" }: { state?: StageState }) {
  const t = useT();
  const frame = useRef<HTMLDivElement>(null);
  const line = { fill: "none", stroke: "#151413", strokeWidth: 1.5 } as const;

  // As the stage goes away (the photo was chosen), note where it was for the hand-off.
  useLayoutEffect(() => {
    const el = frame.current;
    return () => {
      if (el) {
        const r = el.getBoundingClientRect();
        rememberStage({ left: r.left, top: r.top, width: r.width, height: r.height });
      }
    };
  }, []);

  return (
    <div
      ref={frame}
      data-testid="oval-guide"
      data-state={state}
      className={`tm-stage relative hidden aspect-[3/4] max-h-[calc(100svh-12rem)] place-items-center bg-sunken outline-2 -outline-offset-2 transition-[transform,outline-color,background-color] duration-300 ease-out lg:sticky lg:top-24 lg:grid ${state === "drag" ? "scale-[1.015] bg-bg outline-ink" : "outline-transparent"}`}
    >
      <svg
        viewBox="0 0 300 400"
        aria-hidden="true"
        className={`h-[86%] w-auto overflow-visible ${state === "error" ? "tm-nudge" : ""}`}
      >
        <ellipse
          cx={150}
          cy={190}
          rx={105}
          ry={140}
          strokeDasharray={state === "drag" ? "0 0" : "4 6"}
          {...line}
          style={{ transition: "stroke-dasharray 300ms" }}
        />
        <path d="M20 50V20h30M250 20h30v30M280 350v30h-30M50 380H20v-30" {...line} />
      </svg>
      <p className="eyebrow absolute bottom-6 left-6 text-muted">
        {state === "drag" ? t("photo.dropHere") : t("analyze.stage.caption")}
      </p>
    </div>
  );
}
