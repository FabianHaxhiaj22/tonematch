"use client";

import { useLayoutEffect, useRef } from "react";
import { useT } from "@/i18n/useT";
import { rememberStage } from "./handoff";

/** What the stage is showing: waiting, a file over the page, or something that went wrong. */
export type StageState = "idle" | "drag" | "error";

/**
 * The photo step's stage (the left half of the analyse layout): a quiet ground with an oval to fit your face in and four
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
      className={`tm-stage relative hidden flex-1 place-items-center bg-sunken outline-2 -outline-offset-[12px] transition-[outline-color,background-color] duration-300 ease-out lg:grid ${state === "drag" ? "bg-bg outline-ink" : "outline-transparent"}`}
    >
      <svg
        viewBox="0 0 300 400"
        aria-hidden="true"
        className={`h-[78%] max-h-[calc(100svh-14rem)] w-auto overflow-visible transition-transform duration-300 ease-out motion-reduce:transition-none ${state === "drag" ? "scale-[1.04]" : ""} ${state === "error" ? "tm-nudge" : ""}`}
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
      <p className="eyebrow absolute bottom-8 left-8 text-muted">
        {state === "drag" ? t("photo.dropHere") : t("analyze.stage.caption")}
      </p>
    </div>
  );
}
