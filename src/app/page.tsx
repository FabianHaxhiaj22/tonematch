import { CONTAINER } from "@/components/layout/container";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { Hero } from "@/features/landing/Hero";
import { HowItWorks } from "@/features/landing/HowItWorks";
import { LightTable } from "@/features/landing/LightTable";
import { MeshScan } from "@/features/landing/MeshScan";
import { PrivacyPromise } from "@/features/landing/PrivacyPromise";
import { rankingsByUndertone } from "@/lib/landing/rankings";
import { loadRecommendData } from "@/lib/recommend";

/**
 * Landing page (SPEC §3, §13; M7.5): promise + upload with the face card, the light table, how
 * it works, the privacy promise. The engine's metal rankings and the metal colours for the light
 * table are computed here on the server, so the data schemas never ship to the browser.
 */
export default function Home() {
  const data = loadRecommendData();
  const rankings = rankingsByUndertone(data);
  const swatches = Object.fromEntries(data.metals.map((m) => [m.id, m.swatch]));
  return (
    <MotionRoot>
      <div className={CONTAINER}>
        <Hero art={<MeshScan />} />
        <LightTable rankings={rankings} swatches={swatches} />
        <HowItWorks />
      </div>
      <PrivacyPromise />
    </MotionRoot>
  );
}
