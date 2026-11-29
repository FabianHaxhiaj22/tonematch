import type { Metadata } from "next";
import { getMessage, type MessageKey } from "@/i18n/messages";

/**
 * English server metadata for a content page, from en.json (no hard-coded strings). M8's locale
 * routing replaces it with `generateMetadata` per locale; until then <PageMeta> switches the
 * title and description in the browser (D-041).
 */
export function pageMetadata(titleKey: MessageKey, descriptionKey: MessageKey): Metadata {
  return {
    title: getMessage("en", titleKey),
    description: getMessage("en", descriptionKey),
  };
}
