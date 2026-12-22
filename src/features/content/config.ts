/**
 * Content pages (M6d, D-041): structure and the few non-text values. All text is in the message
 * files; unfinished copy is marked with white square brackets and listed by `pnpm content:check`.
 */

/** The project's own address, shown on /contact. */
export const CONTACT_EMAIL = "tonematch.eu@gmail.com";

/** Where "Report it on GitHub" on /contact goes. */
export const NEW_ISSUE_URL = "https://github.com/FabianHaxhiaj22/tonematch/issues/new";

/**
 * The authors on /about (SPEC §18). Names, roles and bios are in the message files. The photos
 * are in public/team (the owners' consent: D-053). Each link's label is `about.people.<site>`.
 */
export const PEOPLE = [
  {
    id: "fabian",
    photo: "/team/fabian.webp",
    links: [{ site: "github", href: "https://github.com/FabianHaxhiaj22" }],
  },
  {
    id: "erdiona",
    photo: "/team/erdiona.webp",
    links: [
      { site: "github", href: "https://github.com/tolaerdiona-commits" },
      { site: "huggingface", href: "https://huggingface.co/erdionatola" },
      { site: "kaggle", href: "https://www.kaggle.com/erdiona" },
    ],
  },
] as const;

/**
 * "How we build it" chips on /about (M7.5e), in order; each is `about.ai.stack.<id>`. The
 * Next.js and React versions come from package.json (see src/app/about/page.tsx).
 */
export const BUILD_STACK = ["next", "mediapipe", "zod", "tests", "e2e", "wcag"] as const;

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
