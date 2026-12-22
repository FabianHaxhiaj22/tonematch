"use client";

import { useRef, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";

/** How long an answer takes to open or close, with the redesign's "out" easing. */
const OPEN_MS = 450;
const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";

/** Arrow keys, Home and End move between the questions on the page. */
function moveBetween(e: KeyboardEvent<HTMLElement>) {
  const all = [...document.querySelectorAll<HTMLElement>("summary[data-faq]")];
  const i = all.indexOf(e.currentTarget);
  const to =
    e.key === "ArrowDown"
      ? i + 1
      : e.key === "ArrowUp"
        ? i - 1
        : e.key === "Home"
          ? 0
          : e.key === "End"
            ? all.length - 1
            : null;
  if (to === null || !all[to]) return;
  e.preventDefault();
  all[to].focus();
}

/**
 * One question: a native <details> (click, Enter or Space; no ARIA of our own; every answer is in
 * the server HTML) whose answer slides open and shut. Without the animation API, or with reduced
 * motion, it opens at once, as <details> does.
 */
export function FaqItem({
  id,
  number,
  question,
  answer,
  forceOpen,
  current,
  onShow,
}: {
  id: string;
  number: number;
  question: ReactNode;
  answer: ReactNode;
  /** While searching, every match is open. */
  forceOpen: boolean;
  /** This question is the one in the side panel. */
  current: boolean;
  onShow: () => void;
}) {
  const body = useRef<HTMLDivElement>(null);
  const running = useRef<{ animation: Animation; opening: boolean } | null>(null);

  function toggle(e: MouseEvent<HTMLElement>) {
    onShow();
    const details = e.currentTarget.parentElement as HTMLDetailsElement;
    const el = body.current;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !el || typeof el.animate !== "function") return; // native toggle
    e.preventDefault();
    const opening = running.current ? !running.current.opening : !details.open;
    // Where it is now, so a second click turns round from there.
    const from = details.open ? el.getBoundingClientRect().height : 0;
    running.current?.animation.cancel();
    if (opening) details.open = true;
    const to = opening ? el.scrollHeight : 0;
    const animation = el.animate(
      [
        { height: `${from}px`, opacity: from ? 1 : 0 },
        { height: `${to}px`, opacity: opening ? 1 : 0 },
      ],
      // Held at the end until <details> itself has closed.
      { duration: OPEN_MS, easing: EASE_OUT, fill: opening ? "none" : "forwards" },
    );
    running.current = { animation, opening };
    animation.onfinish = () => {
      running.current = null;
      if (!opening) {
        details.open = false;
        animation.cancel();
      }
    };
  }

  return (
    <details
      id={`faq-${id}`}
      open={forceOpen || undefined}
      onMouseEnter={onShow}
      data-current={current || undefined}
      style={{ viewTransitionName: `faq-${id}` }}
      className="group scroll-mt-24 border-b border-line first:border-t"
    >
      <summary
        data-faq
        onClick={toggle}
        onFocus={onShow}
        onKeyDown={moveBetween}
        className="flex min-h-16 cursor-pointer list-none items-baseline gap-4 py-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus md:gap-6 [&::-webkit-details-marker]:hidden"
      >
        <span
          aria-hidden="true"
          className="w-7 shrink-0 text-[0.8125rem] text-muted tabular-nums group-data-current:text-ink"
        >
          {String(number).padStart(2, "0")}
        </span>
        <span className="flex-1 font-display text-[clamp(1.25rem,1.8vw,1.5rem)] leading-snug motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out lg:group-data-current:translate-x-2">
          {question}
        </span>
        {/* A plus that turns into a minus. */}
        <span aria-hidden="true" className="relative size-3.5 shrink-0 self-center">
          <span className="absolute inset-x-0 top-1.5 h-[1.5px] bg-ink" />
          <span className="absolute inset-x-0 top-1.5 h-[1.5px] rotate-90 bg-ink group-open:rotate-0 motion-safe:transition-transform motion-safe:duration-500" />
        </span>
      </summary>
      <div ref={body} className="overflow-hidden">
        <p className="max-w-[36em] pb-6 pl-11 leading-relaxed text-muted md:pl-13">{answer}</p>
      </div>
    </details>
  );
}
