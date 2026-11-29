"use client";

import { useEffect } from "react";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";

/**
 * Page title and meta description in the interface language (M6d, D-041). The server metadata
 * can only be English until M8's locale routing (`pageMetadata` builds it from en.json); this
 * keeps the browser tab and the description in step when the language switch changes. M8
 * replaces both with `generateMetadata` per locale.
 */
export function PageMeta({
  titleKey,
  descriptionKey,
}: {
  titleKey: MessageKey;
  descriptionKey: MessageKey;
}) {
  const t = useT();
  const title = t(titleKey);
  const description = t(descriptionKey);

  useEffect(() => {
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);
  }, [title, description]);

  return null;
}
