import { FaqPage } from "@/features/content/FaqPage";
import { pageMetadata } from "@/features/content/metadata";

export const metadata = pageMetadata("meta.faq.title", "meta.faq.description");

export default function Page() {
  return <FaqPage />;
}
