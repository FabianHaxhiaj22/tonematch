import { CONTAINER } from "@/components/layout/container";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { Hero } from "@/features/landing/Hero";
import { HowItWorks } from "@/features/landing/HowItWorks";
import { LightTable } from "@/features/landing/LightTable";
import { PrivacyPromise } from "@/features/landing/PrivacyPromise";
import { rankingsByUndertone } from "@/lib/landing/rankings";
import { loadRecommendData } from "@/lib/recommend";

/**
 * Landing page (SPEC §3, §13; M7.5): promise + upload with the jewellery case, the light table,
 * how it works, the privacy promise. The engine's metal rankings for the two demos are computed
 * here on the server, so the data schemas never ship to the browser.
 */
export default function Home() {
  const rankings = rankingsByUndertone(loadRecommendData());
  return (
    <MotionRoot>
      <div className={CONTAINER}>
        <Hero rankings={rankings} />
        <LightTable rankings={rankings} />
        <HowItWorks />
      </div>
      <PrivacyPromise />
    </MotionRoot>
  );
}
