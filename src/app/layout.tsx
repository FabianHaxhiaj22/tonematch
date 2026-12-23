import type { Metadata, Viewport } from "next";
import { FlowLifecycle } from "@/components/layout/FlowLifecycle";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { PageCurtain } from "@/components/motion/PageCurtain";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { bodyFont, displayFont } from "./fonts";
import "lenis/dist/lenis.css";
import "./globals.css";

// English metadata until M8 adds locale routing and localised metadata/OG tags.
export const metadata: Metadata = {
  title: "ToneMatch",
  description:
    "Find the jewellery metals that suit your skin. The photo is analysed on your device and never uploaded.",
};

// Light only (D-048): `only` also tells browsers not to darken the page themselves. The theme colour
// is the page background (--tm-bg), for the browser's own bar.
export const viewport: Viewport = { colorScheme: "only light", themeColor: "#ffffff" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${displayFont.variable} ${bodyFont.variable} h-full`}>
      {/* svh, not a percentage: Lenis's stylesheet sets html to height auto, so min-h-full would
          do nothing and short pages would end above the bottom of the window. */}
      <body className="flex min-h-svh flex-col">
        <SiteHeader />
        <main id="main" tabIndex={-1} className="flex-1 pt-18 focus:outline-none">
          {children}
        </main>
        <SiteFooter />
        <FlowLifecycle />
        <PageCurtain />
        <SmoothScroll />
      </body>
    </html>
  );
}
