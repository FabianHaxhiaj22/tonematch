"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/useT";
import { curtainHref } from "@/lib/motion";

/** One half of the transition: the curtain covers in this long, and leaves in this long. */
const CURTAIN_MS = 700;
/** The curtain leaves after this long even if the new page never reports in. */
const CURTAIN_GIVE_UP_MS = 4000;

/** The name shown on the curtain for each page. */
const PAGE_LABELS: Record<string, MessageKey> = {
  "/": "common.brand",
  "/analyze": "layout.nav.analyse",
  "/quiz": "flow.steps.refine",
  "/results": "flow.steps.result",
  "/guide": "layout.nav.guide",
  "/about": "layout.nav.about",
  "/faq": "layout.nav.faq",
  "/contact": "layout.footer.contact",
  "/my-results": "layout.footer.myResults",
};

type Phase = { name: "idle" } | { name: "cover" | "reveal"; to: string };

/**
 * Page transition: an ink curtain rises over the page, the route changes behind it, and it leaves
 * upwards. Only for plain clicks on links to another page; everything else (keyboard activation
 * included, which is a click) navigates through Next as before. With reduced motion there is no
 * curtain. The curtain is decorative and never catches the pointer.
 */
export function PageCurtain() {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>({ name: "idle" });
  const push = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!(a instanceof HTMLAnchorElement)) return;
      const href = curtainHref(
        { href: a.href, target: a.target, download: a.hasAttribute("download") },
        window.location.href,
        {
          button: e.button,
          modified: e.metaKey || e.ctrlKey || e.shiftKey || e.altKey,
          defaultPrevented: e.defaultPrevented,
        },
      );
      if (!href) return;
      // Next's <Link> leaves a prevented click alone; its other handlers still run.
      e.preventDefault();
      clearTimeout(push.current);
      setPhase({ name: "cover", to: href });
      push.current = setTimeout(() => router.push(href), CURTAIN_MS);
    };
    // Capture: before React's own handlers, so the Link sees the click as handled.
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      clearTimeout(push.current);
    };
  }, [router]);

  // The new page is here: lift the curtain. (Adjusting state while rendering, not in an effect.)
  const target = phase.name === "idle" ? null : new URL(phase.to, "http://x").pathname;
  if (phase.name === "cover" && target === pathname) setPhase({ name: "reveal", to: phase.to });

  useEffect(() => {
    if (phase.name === "idle") return;
    const ms = phase.name === "reveal" ? CURTAIN_MS : CURTAIN_GIVE_UP_MS;
    const timer = setTimeout(() => setPhase({ name: "idle" }), ms);
    return () => clearTimeout(timer);
  }, [phase]);

  const label = target ? PAGE_LABELS[target] : undefined;
  return (
    <div aria-hidden="true" data-testid="curtain" data-phase={phase.name} className="tm-curtain">
      <span className="font-display text-[clamp(2rem,4vw,3.5rem)]">{label && t(label)}</span>
    </div>
  );
}
