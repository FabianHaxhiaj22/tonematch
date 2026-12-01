import { AboutPage } from "@/features/content/AboutPage";
import { pageMetadata } from "@/features/content/metadata";

export const metadata = pageMetadata("meta.about.title", "meta.about.description");

export default function Page() {
  return <AboutPage />;
}
