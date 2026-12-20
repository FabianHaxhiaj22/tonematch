"use client";

import { useReducedMotion } from "motion/react";
import { useRef, type CSSProperties, type PointerEvent } from "react";
import { LockIcon } from "@/components/icons";
import { useInView } from "@/components/motion/useInView";
import { useT } from "@/i18n/useT";
import { BUTTON_PRIMARY } from "@/components/ui/buttons";
import Link from "next/link";

/** The button follows the pointer within this distance (px), by these shares of the offset. */
const MAGNET_RANGE_PX = 280;
const MAGNET_PULL = 0.35;
const LABEL_PULL = 0.12;

/**
 * Landing section 7: a giant two-line headline that rises into view and a square magnetic
 * button to /analyze. The magnet works for a mouse only, and not with reduced motion.
 */
export function CtaSection() {
  const t = useT();
  const reduced = useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const button = useRef<HTMLAnchorElement>(null);
  const seen = useInView(root, { amount: 0.3 });

  function pull(e: PointerEvent<HTMLElement>) {
    const el = button.current;
    if (!el || reduced || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const k = Math.hypot(dx, dy) < MAGNET_RANGE_PX ? 1 : 0;
    el.style.setProperty("--gx", `${dx * MAGNET_PULL * k}px`);
    el.style.setProperty("--gy", `${dy * MAGNET_PULL * k}px`);
    el.style.setProperty("--sx", `${dx * LABEL_PULL * k}px`);
    el.style.setProperty("--sy", `${dy * LABEL_PULL * k}px`);
  }
  function release() {
    for (const p of ["--gx", "--gy", "--sx", "--sy"]) button.current?.style.setProperty(p, "0px");
  }

  const rise = (delay: number): CSSProperties => ({ transitionDelay: `${delay}ms` });
  const line = `block transition-transform duration-[1200ms] ease-out motion-reduce:transition-none ${seen ? "translate-y-0" : "translate-y-[105%] motion-reduce:translate-y-0"}`;
  return (
    <section
      ref={root}
      aria-labelledby="cta-title"
      onPointerMove={pull}
      onPointerLeave={release}
      className="grid min-h-[92svh] place-content-center justify-items-center gap-9 px-4 py-28 text-center"
    >
      <p className="eyebrow text-muted">{t("home.cta.eyebrow")}</p>
      <h2
        id="cta-title"
        className="display-hero text-[clamp(3rem,7.4vw,7.5rem)] leading-none tracking-[-0.02em]"
      >
        <span className="block overflow-hidden">
          <span className={line}>{t("home.cta.line1")}</span>
        </span>
        <span className="block overflow-hidden">
          <span className={line} style={rise(120)}>
            {t("home.cta.line2")}
          </span>
        </span>
      </h2>
      <Link
        ref={button}
        href="/analyze"
        className={`${BUTTON_PRIMARY} !size-[12.5rem] !min-h-0 !p-0 translate-[var(--gx,0px)_var(--gy,0px)] [transition:translate_600ms_var(--tm-ease-out),background_400ms]`}
      >
        <span className="[translate:var(--sx,0px)_var(--sy,0px)] [transition:translate_600ms_var(--tm-ease-out)]">
          {t("home.hero.cta")}
        </span>
      </Link>
      <p className="flex items-center gap-2 text-sm text-muted">
        <LockIcon className="shrink-0" />
        {t("home.cta.privacy")}
      </p>
    </section>
  );
}
