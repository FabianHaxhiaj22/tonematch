"use client";

import Link from "next/link";
import { useT } from "@/i18n/useT";
import { CONTAINER } from "./container";

/**
 * Footer: the "guidance, not a measurement" note, which is also the results disclaimer
 * ("Lighting and cameras affect results", SPEC §1, §12, D-039), and the copyright line. Links to
 * the Privacy and About pages are added in M8, when those pages exist (D-034). "My results" leads to
 * the results saved in this browser (M6c).
 */
export function SiteFooter() {
  const t = useT();
  return (
    <footer className="border-t border-line">
      <div
        className={`${CONTAINER} flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-10 text-[0.8125rem] text-muted`}
      >
        <p>{t("layout.footer.note")}</p>
        <p className="flex flex-wrap items-center gap-x-6">
          <Link
            href="/my-results"
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            {t("layout.footer.myResults")}
          </Link>
          <span>{t("layout.footer.copyright")}</span>
        </p>
      </div>
    </footer>
  );
}
