import { GuidePage } from "@/features/content/GuidePage";
import { pageMetadata } from "@/features/content/metadata";

export const metadata = pageMetadata("meta.guide.title", "meta.guide.description");

export default function Page() {
  return <GuidePage />;
}
