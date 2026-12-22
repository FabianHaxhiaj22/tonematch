import { AboutPage } from "@/features/content/AboutPage";
import { pageMetadata } from "@/features/content/metadata";
import { pipelineSample } from "@/lib/pipeline/sample";
import { loadRecommendData } from "@/lib/recommend";
import pkg from "../../../package.json";

export const metadata = pageMetadata("meta.about.title", "meta.about.description");

/** "16.5.0" → "16": the chips name major versions only. */
const major = (version: string) => version.split(".")[0]!;

/**
 * The pipeline's illustration reading and the metal count are worked out here on the server, so
 * the data schemas never ship to the browser; only the numbers the page shows do.
 */
export default function Page() {
  const data = loadRecommendData();
  return (
    <AboutPage
      sample={pipelineSample(data)}
      metalCount={data.metals.length}
      gemCount={data.gemstones.length}
      versions={{ next: major(pkg.dependencies.next), react: major(pkg.dependencies.react) }}
    />
  );
}
