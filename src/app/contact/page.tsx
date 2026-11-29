import { ContactPage } from "@/features/content/ContactPage";
import { pageMetadata } from "@/features/content/metadata";

export const metadata = pageMetadata("meta.contact.title", "meta.contact.description");

export default function Page() {
  return <ContactPage />;
}
