"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/features/theme/ThemeToggle";
import { useT } from "@/i18n/useT";
import { CONTAINER } from "./container";
import { LanguageSwitch } from "./LanguageSwitch";
import { MobileMenu } from "./MobileMenu";
import { currentFor, HEADER_LINKS } from "./nav";

/**
 * Site header: skip link, logo + wordmark (home), the content-page links (Guide, About, FAQ;
 * M6d), language and theme switches. Below 768 px the links move into the menu button
 * (MobileMenu), so the header fits a 360 px screen.
 */
export function SiteHeader() {
  const t = useT();
  const pathname = usePathname();
  return (
    <header className="relative border-b border-line">
      <a
        href="#main"
        className="sr-only z-50 bg-ink px-4 py-3 text-on-ink focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        {t("layout.skipToContent")}
      </a>
      <div className={`${CONTAINER} flex h-18 items-center justify-between gap-2`}>
        <Link href="/" className="flex items-center gap-2 sm:gap-2.5">
          <Logo />
          <span className="font-display text-[1.375rem] font-medium tracking-[0.02em] sm:text-[1.625rem]">
            {t("common.brand")}
          </span>
        </Link>
        <div className="flex items-center gap-2 md:gap-8">
          <nav aria-label={t("layout.nav.label")} className="hidden md:block">
            <ul className="flex gap-8 text-sm">
              {HEADER_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={currentFor(link.href, pathname)}
                    className="inline-flex min-h-11 items-center underline-offset-4 hover:underline aria-[current=page]:text-accent aria-[current=page]:underline"
                  >
                    {t(link.labelKey)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <LanguageSwitch />
            <ThemeToggle />
            <MobileMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
