"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/i18n/useT";
import { CONTAINER } from "./container";
import { currentFor, FOOTER_LINKS } from "./nav";

/**
 * Ink footer: wordmark and the privacy line, links to the pages, then the "guidance, not a
 * measurement" note, which is also the results disclaimer (SPEC §1, §12, D-039). The Privacy
 * link joins in M8, when the page exists.
 */
export function SiteFooter() {
  const t = useT();
  const pathname = usePathname();
  return (
    <footer className="tm-night">
      <div className={`${CONTAINER} grid gap-10 py-16`}>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-[0.9375rem] font-semibold tracking-[0.27em] uppercase">
              {t("common.brand")}
            </p>
            <p className="mt-4 text-sm">{t("layout.footer.tagline")}</p>
          </div>
          <nav aria-label={t("layout.footer.navLabel")}>
            <ul className="flex flex-wrap gap-x-8">
              {FOOTER_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={currentFor(link.href, pathname)}
                    className="eyebrow inline-flex min-h-11 items-center underline-offset-8 hover:underline aria-[current=page]:underline"
                  >
                    {t(link.labelKey)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-line pt-6 text-[0.8125rem] text-muted">
          <p>{t("layout.footer.note")}</p>
          <p>{t("layout.footer.copyright")}</p>
        </div>
      </div>
    </footer>
  );
}
