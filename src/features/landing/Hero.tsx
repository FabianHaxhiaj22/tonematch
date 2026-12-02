"use client";

import { useRouter } from "next/navigation";
import { LockIcon } from "@/components/icons";
import { PhotoPicker } from "@/features/photo/PhotoPicker";
import { PhotoTips } from "@/features/photo/PhotoTips";
import { useT } from "@/i18n/useT";
import type { Rankings } from "@/lib/landing/tone";
import { VitrineCase } from "./VitrineCase";

/**
 * Landing hero (M7.5): promise, photo upload (→ /analyze), privacy line and photo tips on the
 * left; the jewellery case on the right. Phones: headline, upload, then the case.
 */
export function Hero({ rankings }: { rankings: Rankings }) {
  const t = useT();
  const router = useRouter();
  return (
    <section
      aria-labelledby="hero-title"
      className="grid items-center gap-12 py-12 lg:grid-cols-[1fr_1fr] lg:gap-16 lg:py-20"
    >
      <div>
        <p className="eyebrow text-accent">{t("landing.hero.eyebrow")}</p>
        <h1
          id="hero-title"
          className="mt-5 mb-6 font-display text-[clamp(2.75rem,5.4vw,4.5rem)] leading-none font-normal tracking-[-0.01em]"
        >
          {t("landing.hero.titleStart")}{" "}
          <em className="text-accent">{t("landing.hero.titleEmphasis")}</em>
        </h1>
        <p className="max-w-[34em] text-lg text-muted">{t("landing.hero.lede")}</p>
        <div className="mt-9">
          <PhotoPicker onPicked={() => router.push("/analyze")} />
        </div>
        <p className="mt-5 flex items-center gap-2 text-sm">
          <LockIcon className="shrink-0 text-accent" />
          {t("landing.hero.privacy")}
        </p>
        <PhotoTips className="mt-3" />
      </div>
      <VitrineCase rankings={rankings} />
    </section>
  );
}
