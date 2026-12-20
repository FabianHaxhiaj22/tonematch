"use client";

import { useRef } from "react";
import { Ring } from "@/components/brand/Ring";
import { useScrollProgress } from "@/components/motion/useScrollProgress";
import { useT } from "@/i18n/useT";

/** The two rings turn by this many degrees (opposite ways) over the section's scroll. */
const SWING_DEG = 24;

/**
 * Chapter 4 (redesign milestone 6): a gold and a silver ring that swing against each other as you
 * scroll past. Decorative; the text is the app's own line about mixing metals.
 */
export function MixingRings({ body }: { body: string }) {
  const t = useT();
  const root = useRef<HTMLDivElement>(null);
  const gold = useRef<HTMLDivElement>(null);
  const silver = useRef<HTMLDivElement>(null);
  useScrollProgress(root, (p) => {
    const swing = (p - 0.5) * 2 * SWING_DEG;
    gold.current?.style.setProperty("transform", `rotate(${swing}deg)`);
    silver.current?.style.setProperty("transform", `rotate(${-swing}deg)`);
  });
  return (
    <div ref={root} className="mt-16 grid items-center gap-10 lg:grid-cols-2">
      <div aria-hidden="true" className="relative aspect-[4/3] overflow-hidden bg-sunken">
        <div ref={silver} className="absolute top-[14%] left-[10%] w-[52%] will-change-transform">
          <Ring metal="silver" />
        </div>
        <div ref={gold} className="absolute top-[28%] right-[10%] w-[52%] will-change-transform">
          <Ring metal="yellow-gold" />
        </div>
      </div>
      <div>
        <h3 className="font-display text-[1.625rem] font-medium">{t("guide.mix.title")}</h3>
        <p className="mt-3 max-w-[30em] text-muted">{body}</p>
      </div>
    </div>
  );
}
