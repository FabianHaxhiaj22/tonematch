import { MotionRoot } from "@/components/motion/MotionRoot";
import { Compare } from "@/features/landing/Compare";
import { ColourShift } from "@/features/landing/ColourShift";
import { CtaSection } from "@/features/landing/CtaSection";
import { InkGallery } from "@/features/landing/InkGallery";
import { LandingHero } from "@/features/landing/LandingHero";
import { Marquee } from "@/features/landing/Marquee";
import { PinnedScan } from "@/features/landing/PinnedScan";
import { PrivacyPromise } from "@/features/landing/PrivacyPromise";
import { rankingsByUndertone } from "@/lib/landing/rankings";
import { loadRecommendData } from "@/lib/recommend";

/**
 * Landing page (redesign milestone 3): the hero with the face mesh, the colour shift, the pinned
 * scan, the ink gallery of rings, the before/after, the marquee and the closing call to action,
 * with the privacy promise kept before it. The engine's metal rankings are computed here on the
 * server so the data schemas never ship to the browser.
 */
export default function Home() {
  const rankings = rankingsByUndertone(loadRecommendData());
  return (
    <MotionRoot>
      {/* The hero runs under the fixed header, so it cancels the layout's top padding. */}
      <div className="-mt-18">
        <LandingHero rankings={rankings} />
      </div>
      <ColourShift />
      <PinnedScan />
      <InkGallery rankings={rankings} />
      <Compare rankings={rankings} />
      <Marquee />
      <PrivacyPromise />
      <CtaSection />
    </MotionRoot>
  );
}
