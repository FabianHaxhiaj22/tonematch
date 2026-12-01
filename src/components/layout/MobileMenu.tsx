"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type FocusEvent } from "react";
import { CloseIcon, MenuIcon } from "@/components/icons";
import { useT } from "@/i18n/useT";
import { CONTAINER } from "./container";
import { currentFor, HEADER_LINKS } from "./nav";

/**
 * The header links on phones (below 768 px), M6d: a "Menu" button with `aria-expanded` opens a
 * panel under the header. It closes on Escape (focus returns to the button), on a click outside,
 * when keyboard focus leaves it, when a link is chosen, and on any route change: the menu is only
 * open for the path it was opened on, so navigating (back button included) closes it.
 * Must sit inside a `relative` header: the panel spans the header's full width.
 */
export function MobileMenu() {
  const t = useT();
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn !== null && openOn === pathname;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const close = () => setOpenOn(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) {
        setOpenOn(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenOn(null);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Keyboard focus moving somewhere outside the button and the panel closes the menu. A null
  // relatedTarget (a click on nothing focusable) doesn't: outside clicks are handled above.
  const onBlur = (e: FocusEvent) => {
    const next = e.relatedTarget as Node | null;
    if (next && !panelRef.current?.contains(next) && !buttonRef.current?.contains(next)) close();
  };

  return (
    <div className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpenOn(open ? null : pathname)}
        onBlur={onBlur}
        className="grid size-9 place-items-center rounded-full border border-muted"
      >
        {open ? <CloseIcon /> : <MenuIcon />}
        <span className="sr-only">{t("layout.nav.menu")}</span>
      </button>
      <div
        ref={panelRef}
        id={panelId}
        hidden={!open}
        onBlur={onBlur}
        className="absolute inset-x-0 top-full z-40 border-b border-line bg-surface shadow-[0_14px_30px_-18px_rgba(30,20,10,0.45)]"
      >
        <nav aria-label={t("layout.nav.label")} className={CONTAINER}>
          <ul className="py-2">
            {HEADER_LINKS.map((link) => (
              <li key={link.href} className="border-b border-line last:border-b-0">
                <Link
                  href={link.href}
                  aria-current={currentFor(link.href, pathname)}
                  onClick={close}
                  className="flex min-h-14 items-center font-display text-[1.625rem] aria-[current=page]:text-accent aria-[current=page]:italic"
                >
                  {t(link.labelKey)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
