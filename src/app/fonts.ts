/**
 * Fonts (docs/DESIGN.md): Libre Caslon Text for headlines, names and numbers
 * (400 and italic only; it has no medium weight) and Hanken Grotesk for body text, UI and caps
 * labels. Both are under the SIL Open Font Licence. next/font downloads them at build time and
 * serves them from our own domain, so the browser never contacts Google (SPEC §2 privacy). The
 * `latin` subset covers Albanian ç and ë.
 */
import { Hanken_Grotesk, Libre_Caslon_Text } from "next/font/google";

export const displayFont = Libre_Caslon_Text({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-caslon",
});

export const bodyFont = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-hanken",
});
