/**
 * Content pages (M6d, D-041): structure and the few non-text values. All text is in the message
 * files; unfinished copy is marked with white square brackets and listed by `pnpm content:check`.
 */

/**
 * Contact address on /contact. Stays a placeholder until the owners choose one (SPEC §14); the
 * release checklist requires `pnpm content:check --strict` to pass, which lists it.
 */
export const CONTACT_EMAIL = "⟦project email⟧";

/** The authors on /about (SPEC §18). Names, bios and photos are in the message files. */
export const PEOPLE = [
  { id: "fabian", github: "https://github.com/FabianHaxhiaj22" },
  { id: "erdiona", github: "https://github.com/tolaerdiona-commits" },
] as const;

/** Sections of /guide, in order: each is an `id` anchor and an "On this page" link. */
export const GUIDE_SECTIONS = [
  "undertone",
  "depth",
  "metals",
  "gemstones",
  "reading",
  "photo-tips",
] as const;
export type GuideSection = (typeof GUIDE_SECTIONS)[number];

/** /faq: groups of questions, in order. Each item's text is at `faq.items.<id>.q` / `.a`. */
export const FAQ_GROUPS = [
  { id: "privacy", items: ["photo", "saved", "delete"] },
  { id: "result", items: ["accuracy", "differ", "both", "mst"] },
  { id: "photos", items: ["lighting", "calibration", "heic", "makeup"] },
  { id: "app", items: ["languages", "free"] },
] as const;
