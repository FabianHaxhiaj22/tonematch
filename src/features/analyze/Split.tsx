import type { ComponentProps, ReactNode } from "react";

/**
 * The layout of every analyse-loop screen, the result page's split hero: a full-height stage on
 * the left (the photo, or the sampled colour) and the words and controls on the right. From
 * 1024 px up the stage stays in place while the right side scrolls; below that it sits on top.
 */
export function Split({
  stage,
  stageClassName = "",
  stageStyle,
  top = false,
  children,
  ...root
}: ComponentProps<"div"> & {
  stage: ReactNode;
  stageClassName?: string;
  stageStyle?: React.CSSProperties;
  /** Keep the right side at the top: for content that grows, which centring would push around. */
  top?: boolean;
  children: ReactNode;
}) {
  return (
    <div {...root} className="grid lg:grid-cols-2">
      <div
        style={stageStyle}
        className={`relative flex min-w-0 flex-col lg:sticky lg:top-18 lg:h-[calc(100svh-7.5rem)] lg:self-start ${stageClassName}`}
      >
        {stage}
      </div>
      <div
        className={`flex min-w-0 flex-col px-4 py-10 md:px-12 lg:min-h-[calc(100svh-7.5rem)] lg:px-[clamp(2rem,4.5vw,5rem)] lg:py-10 ${top ? "" : "justify-center"}`}
      >
        <div className="w-full max-w-[44rem]">{children}</div>
      </div>
    </div>
  );
}
