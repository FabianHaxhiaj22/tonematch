"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/i18n/useT";
import { CONTAINER } from "./container";
import { currentFor, FOOTER_LINKS } from "./nav";

/**
 * Footer: the "guidance, not a measurement" note, which is also the results disclaimer
 * ("Lighting and cameras affect results", SPEC §1, §12, D-039), links to the content pages and
 * My results (M6c, M6d), and the copyright line. The Privacy link joins them in M8, when the
 * page exists.
 */
export function SiteFooter() {
  const t = useT();
  const pathname = usePathname();
  return (
    <footer className="border-t border-line">
      <div className={`${CONTAINER} grid gap-y-4 py-10 text-[0.8125rem] text-muted`}>
        <nav aria-label={t("layout.footer.navLabel")}>
          <ul className="flex flex-wrap gap-x-6">
            {FOOTER_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={currentFor(link.href, pathname)}
                  className="inline-flex min-h-11 items-center underline underline-offset-4 aria-[current=page]:text-ink"
                >
                  {t(link.labelKey)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
          <p>{t("layout.footer.note")}</p>
          <p>{t("layout.footer.copyright")}</p>
        </div>
      </div>
    </footer>
  );
}
