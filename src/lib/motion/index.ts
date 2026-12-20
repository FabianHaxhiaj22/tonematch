/**
 * Pure logic behind the scroll-linked and page-transition effects (redesign milestone 2).
 */

/** Movement below this (px) doesn't change whether the header shows. */
export const HEADER_SCROLL_SLOP_PX = 4;
/** The header always shows this close to the top (its own height and a little). */
export const HEADER_ALWAYS_SHOWN_PX = 80;

/**
 * How far a section has been scrolled through, 0–1: 0 while its top is below the screen's top,
 * 1 once its bottom reaches the screen's bottom. `top` is `getBoundingClientRect().top`.
 */
export function scrollProgress(top: number, height: number, viewport: number): number {
  const travel = height - viewport;
  if (travel <= 0) return top < 0 ? 1 : 0;
  return Math.min(1, Math.max(0, -top / travel));
}

/** Whether the header is hidden after scrolling from `from` to `to` (page offsets in px). */
export function headerHidden(hidden: boolean, from: number, to: number): boolean {
  if (to <= HEADER_ALWAYS_SHOWN_PX) return false;
  if (Math.abs(to - from) < HEADER_SCROLL_SLOP_PX) return hidden;
  return to > from;
}

/**
 * The path to open behind the page curtain for a click on a link, or null when the browser (or
 * Next's router) should handle the click as usual: modified or non-primary clicks, downloads,
 * new tabs, other sites, and links within the current page.
 */
export function curtainHref(
  link: { href: string; target: string; download: boolean },
  current: string,
  click: { button: number; modified: boolean; defaultPrevented: boolean },
): string | null {
  if (click.defaultPrevented || click.button !== 0 || click.modified) return null;
  if (link.download || (link.target && link.target !== "_self")) return null;
  const to = new URL(link.href, current);
  const from = new URL(current);
  if (to.origin !== from.origin || to.protocol !== from.protocol) return null;
  if (to.pathname === from.pathname) return null;
  // A path like //host/x would read as another site to a router: keep a single leading slash.
  const path = `/${to.pathname.replace(/^[/\\]+/, "")}`;
  return `${path}${to.search}${to.hash}`;
}
