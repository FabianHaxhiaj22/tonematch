"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useT } from "@/i18n/useT";
import { headerHidden } from "@/lib/motion";
import { CONTAINER } from "./container";
import { LanguageSwitch } from "./LanguageSwitch";
import { MobileMenu } from "./MobileMenu";
import { currentFor, HEADER_LINKS } from "./nav";

/** True while the user is scrolling down the page. */
function useHiddenOnScroll(): boolean {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const from = last;
      setHidden((h) => headerHidden(h, from, y));
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return hidden;
}

/**
 * Fixed site header: skip link, wordmark (home), the page links, language switch. It slides away
 * on scroll down and returns on scroll up; it also stays while anything in it has keyboard focus
 * (not after a tap, or it would never leave again on a phone) or the phone menu is open. Below 768 px the links move into the menu button (MobileMenu).
 */
export function SiteHeader() {
  const t = useT();
  const pathname = usePathname();
  const hidden = useHiddenOnScroll();
  return (
    <header
      data-hidden={hidden}
      className="fixed inset-x-0 top-0 z-40 border-b border-line bg-bg/92 backdrop-blur-[10px] has-[:focus-visible]:!translate-y-0 has-[[aria-expanded=true]]:!translate-y-0 data-[hidden=true]:-translate-y-full motion-safe:transition-[translate] motion-safe:duration-[600ms] motion-safe:ease-out"
    >
      <a
        href="#main"
        className="sr-only z-50 bg-ink px-4 py-3 text-on-ink focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        {t("layout.skipToContent")}
      </a>
      <div className={`${CONTAINER} flex h-18 items-center justify-between gap-2`}>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center text-[0.8125rem] font-semibold tracking-[0.2em] uppercase md:text-[0.9375rem] md:tracking-[0.27em]"
        >
          {t("common.brand")}
        </Link>
        <div className="flex items-center gap-2 md:gap-8">
          <nav aria-label={t("layout.nav.label")} className="hidden md:block">
            <ul className="flex gap-6 lg:gap-10">
              {HEADER_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={currentFor(link.href, pathname)}
                    className="eyebrow group inline-flex min-h-11 items-center text-muted hover:text-ink aria-[current=page]:text-ink motion-safe:transition-colors"
                  >
                    <span className="relative after:absolute after:inset-x-0 after:-bottom-1.5 after:h-px after:origin-right after:scale-x-0 after:bg-current group-hover:after:origin-left group-hover:after:scale-x-100 group-aria-[current=page]:after:scale-x-100 motion-safe:after:transition-transform motion-safe:after:duration-[450ms] motion-safe:after:ease-out">
                      {t(link.labelKey)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center gap-2">
            <LanguageSwitch />
            <MobileMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
