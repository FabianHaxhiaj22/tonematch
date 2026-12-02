"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { useT } from "@/i18n/useT";

/**
 * The landing scan panel (M7.5, D-043): the server-rendered art (MeshArt) on a night panel, a
 * counter that runs to 478 with the scan, and the caption beside it ("478 points map your face").
 *
 * The scan is a CSS animation that starts with the page, so it needs no JavaScript and never
 * hides anything that was already drawn. On phones the panel is usually below the fold and would
 * finish unseen: if the first observation finds it off screen, its animations are rewound and
 * paused there (invisible), then played when it scrolls into view. Reduced motion: nothing runs.
 */
export function MeshScan({ art, count }: { art: ReactNode; count: number }) {
  const t = useT();
  const reduced = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = panel.current;
    if (reduced || !el || typeof IntersectionObserver === "undefined" || !el.getAnimations) return;
    let first = true;
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      const animations = el.getAnimations({ subtree: true });
      if (first) {
        first = false;
        if (entry.isIntersecting) return observer.disconnect(); // already playing in view
        for (const a of animations) {
          a.currentTime = 0;
          a.pause();
        }
        return;
      }
      if (entry.isIntersecting) {
        for (const a of animations) a.play();
        observer.disconnect();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [reduced]);

  return (
    <div className="grid gap-6">
      <div
        ref={panel}
        data-testid="mesh-scan"
        className="tm-night relative mx-auto aspect-[4/5] w-full max-w-[30rem] overflow-hidden rounded-card shadow-raised"
      >
        {art}
        <div
          aria-hidden="true"
          className="absolute inset-x-4 bottom-4 flex items-baseline gap-2 rounded-control bg-[rgb(30_26_23/0.82)] px-4 py-2.5 backdrop-blur-sm"
        >
          <span
            data-testid="mesh-count"
            className="tm-scan-count font-display text-[2rem] leading-none tabular-nums"
            style={{ "--tm-count-to": count } as CSSProperties}
          />
          <span className="text-sm text-muted">{t("landing.scan.points")}</span>
        </div>
      </div>
      <div className="mx-auto max-w-[30rem]">
        <p className="eyebrow text-accent">{t("landing.scan.eyebrow")}</p>
        <p className="mt-2 font-display text-[1.875rem] leading-tight">
          {t("landing.scan.title", { count })}
        </p>
        <p className="mt-2 text-[0.9375rem] text-muted">{t("landing.scan.body")}</p>
        <p className="mt-2 text-[0.8125rem] text-muted">{t("landing.scan.note")}</p>
      </div>
    </div>
  );
}
