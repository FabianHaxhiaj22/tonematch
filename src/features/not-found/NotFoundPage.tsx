"use client";

import Link from "next/link";
import { BUTTON_OUTLINE } from "@/components/ui/buttons";
import { useT } from "@/i18n/useT";

/**
 * Any address that isn't a page. Next's built-in 404 turns black on a dark device, and the app is
 * light only (D-048).
 */
export function NotFoundPage() {
  const t = useT();
  return (
    <div className="mx-auto max-w-2xl px-5 py-24 text-center">
      <h1 className="font-display text-[2.5rem] leading-tight">{t("notFound.title")}</h1>
      <Link href="/" className={`${BUTTON_OUTLINE} mt-8`}>
        {t("notFound.home")}
      </Link>
    </div>
  );
}
