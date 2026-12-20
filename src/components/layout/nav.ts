import type { MessageKey } from "@/i18n/messages";

export type NavLink = { href: string; labelKey: MessageKey };

/** Header links: the photo step, then the content pages. */
export const HEADER_LINKS = [
  { href: "/analyze", labelKey: "layout.nav.analyse" },
  { href: "/guide", labelKey: "layout.nav.guide" },
  { href: "/faq", labelKey: "layout.nav.faq" },
  { href: "/about", labelKey: "layout.nav.about" },
] as const satisfies readonly NavLink[];

/** Footer links (M6d). The privacy notice joins them in M8, when /privacy exists. */
export const FOOTER_LINKS = [
  { href: "/about", labelKey: "layout.footer.about" },
  { href: "/guide", labelKey: "layout.footer.guide" },
  { href: "/faq", labelKey: "layout.footer.faq" },
  { href: "/contact", labelKey: "layout.footer.contact" },
  { href: "/my-results", labelKey: "layout.footer.myResults" },
] as const satisfies readonly NavLink[];

/** `aria-current="page"` for the link to the page being shown. */
export function currentFor(href: string, pathname: string | null): "page" | undefined {
  return pathname === href ? "page" : undefined;
}
