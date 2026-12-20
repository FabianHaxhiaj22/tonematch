import { GuidePage } from "@/features/content/GuidePage";
import { pageMetadata } from "@/features/content/metadata";
import { HowItWorks } from "@/features/landing/HowItWorks";
import { LightTable } from "@/features/landing/LightTable";
import { rankingsByUndertone } from "@/lib/landing/rankings";
import { loadRecommendData } from "@/lib/recommend";

export const metadata = pageMetadata("meta.guide.title", "meta.guide.description");

/**
 * The light table and "how it works" moved here from the landing page in redesign milestone 3
 * (the landing page now follows the new design's seven sections); the guide is rebuilt in
 * milestone 6. The rankings are computed on the server so the data schemas stay out of the browser.
 */
export default function Page() {
  const data = loadRecommendData();
  const swatches = Object.fromEntries(data.metals.map((m) => [m.id, m.swatch]));
  return (
    <GuidePage
      extra={
        <>
          <LightTable rankings={rankingsByUndertone(data)} swatches={swatches} />
          <HowItWorks />
        </>
      }
    />
  );
}
