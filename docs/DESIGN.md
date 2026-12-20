# Design: "Atelier"

The visual design chosen in M6 (D-034, SPEC §13): a Paris-atelier catalogue look. Ivory paper, ink, champagne gold, fine hairline rules, generous white space. Elegant and calm; the photo and the result are the stars.

The single source for colours is `src/app/globals.css`. This page explains them; if the two disagree, the CSS wins and this page needs updating.

## Colour tokens

Defined as `--tm-*` custom properties (light by default, dark under `prefers-color-scheme: dark`) and exposed to Tailwind with `@theme inline` as `bg-bg`, `text-ink`, `border-line`, `text-accent` and so on.

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | `#f8f4ee` | `#151210` | Page background |
| `surface` | `#fffdf9` | `#1e1a17` | Cards, upload panel |
| `sunken` | `#efe8dd` | `#110e0c` | Bands (privacy promise, gemstones) |
| `ink` | `#1e1a17` | `#f3ece2` | Text; primary button fill |
| `muted` | `#5f554c` | `#b9ac9c` | Secondary text, control borders |
| `line` | `#dccfbd` | `#3a322b` | Hairlines (decorative) |
| `accent` | `#7e5f26` | `#d4b172` | Eyebrows, emphasis, links, active states |
| `on-ink` | `#f8f4ee` | `#151210` | Text on the ink button |
| `focus` | `#7e5f26` | `#d4b172` | Focus ring (2 px, 3 px offset) |
| `gold-a`, `gold-b` | `#b8924a`, `#ecd9a8` | `#8c6e37`, `#d9bc80` | Metallic hairline gradients (decorative) |

### Contrast (WCAG 2.2 AA)

`tests/unit/design/tokens.test.ts` parses `globals.css` and fails the build if any pair below drops under its minimum. Values computed with `contrastRatio()` from `src/lib/color`:

| Pair | Use | Light | Dark | Needs |
|---|---|---|---|---|
| `ink` on `bg` | Body text | 15.77:1 | 15.91:1 | ≥ 4.5:1 |
| `ink` on `surface` | Text on cards | 17.01:1 | 14.73:1 | ≥ 4.5:1 |
| `ink` on `sunken` | Text on bands | 14.20:1 | 16.40:1 | ≥ 4.5:1 |
| `muted` on `bg` | Secondary text | 6.63:1 | 8.39:1 | ≥ 4.5:1 |
| `muted` on `surface` | Secondary text on cards | 7.15:1 | 7.77:1 | ≥ 4.5:1 |
| `muted` on `sunken` | Secondary text on bands | 5.97:1 | 8.65:1 | ≥ 4.5:1 |
| `accent` on `bg` | Accent text, links | 5.40:1 | 9.18:1 | ≥ 4.5:1 |
| `accent` on `surface` | Accent on cards | 5.82:1 | 8.50:1 | ≥ 4.5:1 |
| `accent` on `sunken` | Accent on bands | 4.86:1 | 9.46:1 | ≥ 4.5:1 |
| `on-ink` on `ink` | Primary button label | 15.77:1 | 15.91:1 | ≥ 4.5:1 |
| `focus` on `bg` | Focus ring | 5.40:1 | 9.18:1 | ≥ 3:1 |
| `focus` on `sunken` | Focus ring on bands | 4.86:1 | 9.46:1 | ≥ 3:1 |

`line`, `gold-a` and `gold-b` are decorative: nothing depends on seeing them (cards are also separated by their surface colour), so they have no contrast requirement. Never use them for text or for the only boundary of a control.

### Night surface (M7.5)

`.tm-night` turns any element into a dark showpiece: the landing scan now, and the analysis scan panel and results summary in later M7.5 PRs. It sets the **dark token values exactly** (the token test compares them), so the dark contrast table above applies to text on it in both themes. Its background is a radial gradient between two extra stops:

| Token | Value | Checked against |
|---|---|---|
| `night-a` | `#2c231d` | `ink`, `muted`, `accent` ≥ 4.5:1, `focus` ≥ 3:1 |
| `night-b` | `#120e0b` | the same |

## Shape, depth and motion tokens (M7.5, D-043)

One system for every page, defined in `globals.css` (`--tm-*`) and exposed to Tailwind. The motion values also live in `src/components/motion/config.ts` for Motion; a unit test keeps the two equal.

| Token | Value | Tailwind | Use |
|---|---|---|---|
| `radius` | 16 px | `rounded-card` | Cards, panels, frames, the night surfaces, dialogs, the phone menu |
| `radius-sm` | 10 px | `rounded-control` | Buttons, inputs, quiz answers, share options, small rows inside a card |
| (full) | 9999 px | `rounded-full` | Chips, swatches, the language pill, icon buttons |
| `shadow-card` | soft ink-tinted drop (light) · `none` (dark) | `shadow-card` | Resting cards (`tm-card`, gold cards, the upload and camera panels) |
| `shadow-raised` | deeper drop (light) · a dark drop (dark) | `shadow-raised` | The landing scan panel, menus, the theme panel, dialogs, a hovered primary button |
| `dur-fast` | 200 ms | `duration-200` | Colour changes, hover lifts |
| `dur-base` | 450 ms | | Reveals, re-plating pieces, list reordering |
| `dur-slow` | 900 ms | | Fills, dials, region fade-ins |
| `ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | `ease-out` | Everything that settles |
| `ease-spring` | `cubic-bezier(0.34, 1.4, 0.64, 1)` | `ease-spring` | Small lifts (a ring rising, a chip on hover) |

Staggers: 70 ms between items, 120 ms between sections (`STAGGER_S`). In the dark theme cards have no shadow (it would read as a glow); their `line` border and surface colour carry the edge.

- **`tm-card`** (utility): `surface` fill, 1 px `line` border, card radius, resting shadow. The standard card everywhere (how it works, privacy points, the light table).
- **`tm-range`** (utility): a native range input with a 10 px colour track (`--track`) and a 26 px `surface` thumb with a 2 px `ink` ring.

## Typography

- **Display: Cormorant Garamond** (variable, normal + italic) for headings, the result label and large numbers. **24 px and up only**: its hairline strokes get too thin below that. Italic + `accent` marks emphasis ("*that love your skin*").
- **Body: Jost** (variable) for everything else: text, buttons, labels.
- Eyebrows and labels: the `eyebrow` utility (12 px, weight 500, 0.22 em tracking, uppercase), usually in `accent`.
- Both fonts load through `next/font/google` (`src/app/fonts.ts`): downloaded at build time and served from our own domain, so no request reaches Google. The `latin` subset includes Albanian ç and ë.

| Role | Size | Font |
|---|---|---|
| Landing h1 | `clamp(44px, 7vw, 88px)`, line height 1 | Display |
| Section h2 | `clamp(32px, 4vw, 48px)` | Display |
| Card / step h3 | 26 px, weight 500 | Display |
| Lede | 18 px | Body, `muted` |
| Body | 15–16 px | Body |
| Small print, hints | 13 px | Body, `muted` |

## Layout

**Today (until the design pass ships):** content width 1200 px (`CONTAINER` in `src/components/layout/container.ts`), side gutters **16 px on phones**, 48 px from 768 px. Single-task pages (photo step, quiz) use `CONTAINER_NARROW` (768 px). No horizontal scrolling at 360 px (e2e-tested). Sections are separated by `line` hairlines or a full-width `sunken` band; the `gold-rule` utility is for the few places that deserve a metallic divider.

## Layout system (M7.5 design pass, proposal 2026-12-20)

> **Status: approved by the owners on 2026-12-20** (decisions below), built in the PRs listed in `docs/design/m75/LAYOUT-PLAN.md`. Prototype: `docs/design/m75/layout.html` (every page at 1440 and 390 px, plus 2560; light and dark; reduced motion; the scan and the phase transitions play). Until a PR ships its part, the app still follows "Layout" above and the component text further down; each PR rewrites the component text it changes.

**Owners' decisions (2026-12-20):**
1. **No "Your answers" screen.** Refine goes from question 4 straight to the result ("See my result"); answers stay editable through the clickable pearls.
2. **Larger type from 1920 px, moderately:** the root font size becomes 17 px (106.25%) there, so all rem-based type and controls grow by about 6%; nothing else scales.
3. **Result hero fades into the page** (full-bleed night band with the eased fade, both themes).
4. **Scan length:** the full 7.4 s the first time in a tab, about 3 s on later scans in the same tab (another photo, Start again); "Skip animation" is always there. "First time" is remembered **in memory only** (the flow store), never in `sessionStorage` or any other storage: the storage e2e requires them to stay empty (D-043). A reload counts as a new first time.
5. **The sample's Albanian label:** "Shembull: fytyrë e krijuar me AI" (en "AI-generated sample face"), reviewed.

Why: tested at 2560 px, every page sat in a narrow column (the flow pages in 768 px), sections started and ended differently on each page, and the results hero cut hard from its glow to the page. One system, used by every page, fixes all three.

### Breakpoints

Tailwind's defaults plus one wide step. Design and test at 390, 768, 1024, 1440 and 2560; 360 stays the smallest width checked (no horizontal scroll).

| Name | From | Typical device | Grid columns |
|---|---|---|---|
| (base) | 0 | phone | 4 |
| `sm` | 640 px | large phone, small tablet | 4 |
| `md` | 768 px | tablet | 8 |
| `lg` | 1024 px | small laptop | 12 |
| `xl` | 1280 px | laptop, desktop | 12 |
| `2xl` | 1536 px | desktop | 12 |
| `3xl` (new) | 1920 px | large and wide screens; root font 17 px | 12 |

### Containers and grid

One container for every page (no more `CONTAINER_NARROW`); pages differ by how many columns their content spans, not by their own widths. `width: min(100% − 2 × gutter, max)`, centred.

| From | Max content width | Gutter (each side) | Column gap |
|---|---|---|---|
| 0 | 1200 px (never reached) | 16 px | 16 px |
| 640 px | 〃 | 24 px | 16 px |
| 768 px | 〃 | 40 px | 24 px |
| 1024 px | 〃 | 48 px | 24 px |
| 1280 px | 1280 px | 64 px | 32 px |
| 1536 px | 1440 px | 64 px | 32 px |
| 1920 px | 1600 px | 64 px | 40 px; root font size 17 px (106.25%), so text and controls grow with the screen |

- **Grid:** 4 / 8 / 12 columns (table above). Children span the full row on phones; the spans below apply from `md` or `lg`.
- **Reading width:** running text stays at most 42rem (about 70 characters) even inside wide columns. Wide screens get wider *layouts*, not longer lines.
- **Full-bleed surfaces** (the result's night band, the `sunken` bands) run edge to edge; their content uses the container.

### Spacing scale

A 4 px base. Use only these steps: **4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96, 128, 144**. Named roles, all as CSS variables (`--tm-*`) with Tailwind utilities:

| Role | Phone | from `md` | from `xl` | from `3xl` |
|---|---|---|---|---|
| Section gap (`section-y`): between page sections | 64 | 96 | 128 | 144 |
| Heading block → its content (`head-gap`) | 32 | 40 | 48 | 48 |
| Card padding (`card-pad`) | 20 | 24 | 32 | 32 |
| Inside a panel, between its parts (`stack`) | 16 | 20 | 24 | 24 |

### Section rhythm: how sections start and end

- Every section is `padding-block: section-y`. Two neighbours share one gap: a section directly after another drops its top padding, so the space between them is always one `section-y`, never two.
- A section starts with a **section head**: `accent` eyebrow, h2, optional `muted` lede, then `head-gap` to the content. Content pages may add a `line` hairline between their h2 sections; landing and result sections are separated by space only.
- **Page head** (every page that isn't the flow): eyebrow, h1, lede, short `gold-rule`, spanning 8 of 12 columns. The flow pages use a compact head (eyebrow + h1 at the h2 size) so the panel below is the focus.
- **No hard background cuts, anywhere:**
  - A `sunken` band fades in and out: its background is transparent → `sunken` over the first and last 0.6 × fade height (fade height 160 / 200 / 240 px on phone / `md` / `xl`).
  - A full-bleed night band (the result hero) ends in an eased fade to the page colour over the fade height, mixed in OKLab with seven stops, so it never bands or turns grey. Its glow is a radial gradient that ends in the band's base colour, so there is no edge inside it either. This replaces today's band, whose glow stops partway and whose bottom edge cuts straight to the page.
  - A contained night panel (scan, landing sample) has the card radius and the raised shadow; it never touches the screen edge, even on phones.
- Pages end with at most one primary action, then the footer after one `section-y`.

### Type scale

One scale for every page, fluid between phone and wide screens (`clamp`). Display sizes are Cormorant; never below 24 px (see Typography).

| Role | Size | Use |
|---|---|---|
| Hero | `clamp(44px, 24px + 4vw, 96px)`, line height 1 | landing h1, result heading |
| Page h1 | `clamp(40px, 28px + 2.4vw, 72px)` | every page's h1 |
| Section h2 (also the flow pages' compact h1) | `clamp(32px, 24px + 1.6vw, 52px)` | section heads |
| Card h3 | 26 px; 28 px from `xl` | card titles |
| Lede | 18 px; 20 px from `xl` | page and section ledes |
| Body / small | 16 px / 13–14 px | unchanged |

### Cards, panels and buttons

Unchanged tokens (radius, shadows, colours); fixed roles:

- **`tm-card`**: the one card for content (surface, `line` border, 16 px radius, resting shadow, `card-pad`).
- **`gold-card`**: only for the style categories and the theme panel.
- **Night panel** (`tm-night` + card radius + raised shadow + `card-pad`), with **night cards** inside (surface at 72%, `line` border).
- **Highlighted step card**: a night card with an `accent` border and a 4 px soft `accent` ring, for the one step the user must notice (the white-paper step).
- **Buttons:** primary, outline and text as today. **Disabled buttons use solid muted colours** (`sunken` fill, `line` border, `muted` label), not 40% opacity, so nothing behind a sticky bar shows through. **Action bars:** on desktop the way back or out on the left, the way forward on the right; on phones they stack full width with the forward action on top (`flex-direction: column-reverse`) and, in the flow, stick to the bottom of the screen.

### Transitions and animation timings

| What | Timing | Reduced motion |
|---|---|---|
| Phase change (Photo → Scan → White paper → Refine → Result, and back) | old view fades out and moves 16 px back over **160 ms** (ease-in); new view fades in from 24 px in the direction of travel over **400 ms** (`ease-out`); the step indicator's underline slides with it; focus moves to the new h1 | instant swap, focus still moves |
| Question change in Refine | 32 px slide + fade, 450 ms (unchanged) | instant |
| Section reveals | 8 px rise + fade, 450 ms, 120 ms stagger (unchanged) | none |
| Scan → white-paper step | no page change: the panel stays; the readings crossfade to the step card (400 ms) and the photo starts its tap glow | instant |

New tokens: `--tm-dur-phase-out: 160ms`, `--tm-dur-phase-in: 400ms`, `--tm-ease-in: cubic-bezier(0.4, 0, 1, 1)` (mirrored in `motion/config.ts`, tested equal like the others).

**How:** cross-route changes (`/analyze` → `/quiz` → `/results`) use React 19.3's built-in `<ViewTransition>` with `router.push(…, { transitionTypes: ["nav-forward"] })` / `"nav-back"` (Next 16 docs: `node_modules/next/dist/docs/app/guides/view-transitions.md`; no config, no new dependency). Phases inside `/analyze` change through `startTransition` so the same `<ViewTransition>` animates them. Browsers without the View Transitions API swap instantly. Motion stays for everything inside a view.

**The scan, played in full (about 7.4 s):**

| Step | Length | What moves |
|---|---|---|
| I Preparing your photo | 0.6 s | the photo appears, a slight dim lifts |
| II Finding your face | 2.2 s | a scan line sweeps down, the mesh draws in behind it, "478 points" counts up |
| III Checking the photo | 0.9 s | the mesh settles to 60%; the log names the checks |
| IV Sampling cheeks and forehead | 1.8 s | forehead, right cheek, left cheek light up **one by one** (0.6 s each): outline draws, veil fills, name tag shows, its swatch fills |
| V Reading undertone and depth | 1.9 s | 7 colour drops fly from each area to the a\*b\* plot (0.85 s, staggered), the dots and median rings appear, the dial needle swings in, the MST mark slides, the factors rise one by one, the confidence counts up |

- Each step's bar in the stepper fills over its own duration. A step never ends before the worker has finished it (a slow model download holds step I), and the choreography always plays to the end; the result is never shown before it, and never held longer than it.
- **"Skip animation"** stays (top right) and jumps to the final state. **Reduced motion:** the final state at once; the steps are still listed as done.
- **Repeat scans** (decision 4): every step's length is scaled by the same factor so the whole run is about 3 s (0.6 → 0.25, 2.2 → 0.9, 0.9 → 0.35, 1.8 → 0.75, 1.9 → 0.8 s); the order and what moves stay the same.
- Replaces today's minimum durations (about 2.5 s in all) in `src/lib/scan/config.ts`.

### Pages: desktop and phone

Spans are out of 12 columns (`lg` and up); "phone" means below 768 px unless stated.

| Page | Desktop | Phone |
|---|---|---|
| **Landing** | Hero: text + upload (6) beside the face card (6). Then (4c) the sample demo as a contained night panel (photo 5 + copy 7), the six-step story (3 × 2 cards), the privacy band (fading edges; text 6 + three points 6), a centred closing call to action. | One column in reading order: headline, upload, face card, sample, story, privacy, action. |
| **Analyse · photo** | Upload (7, drop zone 340 px tall) with the camera button under it; tips and the guess card on the right (5). | Upload, camera, guess card, tips. |
| **Analyse · scan** | Compact head with "Skip animation" on the right. Night panel: the stepper across the top; the photo (5) beside the readings (7). From 1280 px the two reading cards sit side by side; from 1024 to 1279 px they stack. The cards stretch to the photo's height, so neither column ends early. The photo is at most `min(74vh, 100vh − header − 250 px)` tall. | A one-line stepper ("3 of 5 · Checking the photo" + bars), the photo, then the two cards. |
| **Analyse · white paper** | Same panel, stepper hidden: the photo (5) is the tap target (accent border, a slow glow, a "Tap the white paper" label on it, crosshair cursor) beside the highlighted step card (7): "Optional step", "Is there white paper in your photo?", one sentence, three short how-to lines; under it the status line, the before/after (with "Undo, I didn't mean to tap"), then the action bar and "Your reading so far". Fits above the fold at 1440 × 900. | Step card (without the how-to list), photo, status, the action bar sticking to the bottom, reading so far. |
| **Refine** | Left (4, sticky): eyebrow, h1, the Reading now pendant (as a card), the pearls as a vertical list, each with its question name and answer. Right (8): the question, the 2 × 2 cards (art 2.2 : 1, so all four fit at 900 px), Back / Next; on question 4 Next is "See my result" (no summary screen). | Pendant, pearls as a horizontal chain with short names, the question, 2 × 2 cards, Back / Next sticking to the bottom. |
| **Result** | Full-bleed night hero (heading, best metals, three boxes in a row) fading into the page; summary (7) beside the guess card (5); metal cards by tier; try-on board (8) beside its tray as a vertical list (4); styles 4 across; gemstones band (6 across, fading edges); share (7) beside remember (5); good to know. | Everything stacked; boxes one per row (two plus one at `md`); metal cards one per row (two from 640 px); board above its tray chips. |
| **Guide** | Page head; "On this page" (3, sticky) beside the content (9); metals as cards, 2 across (3 from 1280 px); (4c) the light table in its own section. | Page head, the list of sections, the content. |
| **About** | Page head; the pipeline rail across the container, its card split 5 / 7; Why and How side by side; the authors side by side. | The rail becomes a vertical list; everything stacked. |
| **FAQ** | Page head; search, count, group links and "Ask us" on the left (4, sticky); questions on the right (8). | Search, then the groups. |
| **Contact** | Page head; the address card (7) beside two notes (5). | Stacked. |
| **My results** | Page head; saved results as a card grid, 2 across from 768 px and 3 from 1280 px (swatch, date, tone line, Open / Delete); Delete all under it. | One card per row. |

### Components changed by the design pass

- **White-paper step** (problem 4, bug 10): "Skip: no paper in my photo" is the outline button and **never changes place, style or label**. "Use these colours" is a separate primary button, disabled until a tap was accepted. Before, the primary button changed from "Skip this step" to "Use these colours" in the same spot after any accepted tap, and a plain white wall was accepted as paper, so a stray tap followed by a click where "Skip" just was calibrated without the user meaning to (reproduced 2026-12-20). The result's line is "Colours corrected with the white paper you tapped.", shown only when "Use these colours" was pressed. **Buttons, Undo and the wall check shipped in PR 1 (D-046)**; the layout (photo beside the highlighted step card) follows in PR 4.
- **Pearls** (problem 5): `<nav aria-label="Questions">` with one button per question; answered questions and the next unanswered one can be chosen, later ones are `aria-disabled` with the reason in their name; a roving tab stop (arrow keys either way, Home, End), Enter or Space opens; `aria-current="step"` on the current one; each button's name includes its answer.
- **Metals for you** (problem 7): tier groups, each a head row (the tier chip, a one-line meaning, a hairline, the count) over a grid of **metal cards**: a `sunken` stage with a soft light from the top and the metal sphere resting on a disc of the user's skin colour, then the name (display, 28 / 24 px) and the engine's reason. Best: large cards that share the row (two best metals give two wide cards); Also good: 4 across (5 from 1536 px), smaller stage; Use with care: compact horizontal cards. Tier chips carry text (Best for you, filled; Also good, outline; Use with care, dashed) so the tier never depends on colour.

## Components

- **Primary button:** `ink` fill, `on-ink` label, control radius (10 px, M7.5), 14 px uppercase with 0.14 em tracking, at least 48 px tall. On hover devices it lifts 1 px with the raised shadow (`motion-safe`).
- **Outline button:** same shape as the primary, `ink` 1 px border and `ink` label on the page background (fills with `surface` on hover). For the second of two real choices ("Analyse anyway" next to "Choose another photo").
- **Secondary action:** an underlined `accent` text link-button, at least 44 px tall.
- Class strings for all three live in `src/components/ui/buttons.ts` (`BUTTON_PRIMARY`, `BUTTON_OUTLINE`, `BUTTON_TEXT`), so they work on `<button>`, `<Link>` and `<label>`.
- **Guess card** (`/analyze`, before the photo, M7.5d): a `surface` card under the camera button: a display-font question, a `muted` hint, four rounded-full radio chips (44 px tall; checked = `accent` fill, `on-ink` text) and a polite "Noted" line once answered.
- **Quality report** (`/analyze`): each warning is a `surface` row with a `line` border and the card radius, a small `accent` diamond icon, the title in body weight 500 and the tip in `muted`. Blocking reasons and failures sit under an `accent` left rule, like upload errors. Privacy notes ("removed from this page", or on the warnings screen "still only on this device" while the photo is held for the white-paper step) use the lock icon in `muted` small print.
- **Scan panel** (`/analyze`, M7.5b, prototype B, D-043; replaces the M6 analysis status line): a `tm-night` panel with the card radius, wider than the photo step (`CONTAINER`). Three columns from 1024 px (1 : 1.3 : 1), stacked below. Left card (`surface`, `line` border, card radius): a "Progress" `accent` eyebrow, the steps as a list (a 10 px `accent` ring per step: filled when done, half-filled and pulsing `motion-safe` while active, `muted` text while pending), the one-time download and slow notes (slow with the `accent` left rule) in one `role="status"` region that also names the current step for screen readers, then the log in 12 px monospace `muted` under a hairline (`aria-hidden`; its numbers are also in the readings) and the lock-icon "on your device" line. Centre: the user's photo in a `surface` frame (at most 60% of the window height) with a canvas on top: the mesh in light champagne (`rgb(236 206 140)`, 0.9 px lines in four alpha buckets, brightest just behind a scan line moving down; settles at 60%), then the three regions filled and outlined in a paler gold (`src/features/analyze/scan/config.ts`; illustration colours drawn over the photo, never data). "Skip animation" (outline button) under it until the scan ends. Right: a card with the three region swatches (48 px circles, named) and the a\*b\* plot (sampled colours as 3 px dots in their own colour, each region's median as an `accent` ring, the neutral hue line dashed, on `sunken`); then the reading card: "Undertone (photo only)" with the results page's dial and the label in the display font (24 px), "Depth" with the ten-segment MST track and credit, "What lowers the photo confidence" as label / −N% rows (a true minus sign) (or "None: every check passed."), and the photo confidence in the display font (28 px) under a hairline.
- **Readings card** (`ScanSummary`, M7.5b): after the scan, while the photo is still held, the same two right-hand cards on a `tm-night` panel above the warnings report or the white-paper step (two columns from 768 px). On the white-paper step it shows the calibrated numbers while their before/after is on screen.
- **Upload panel:** `surface` with a `line` border, card radius and the resting shadow, and an inner dashed hairline (control radius); turns `accent` while a file is dragged over it. Errors appear under it with an `accent` left rule and are announced (`role="alert"`).
- **Camera** (`/analyze`, M7, D-042): a `surface` panel with a `line` border under the upload panel: "Use your camera" in the display font (24 px), a `muted` line on what happens to the video, and "Take a photo" as the outline button with the camera icon. Live, it holds a 3 : 4 frame (full width up to 28rem, at most 70% of the window height) with an `ink` background and the video filling it, mirrored for front cameras. Over it, the **oval face guide**: 62% of the frame's width, 3 : 4, a 2 px `accent` border, everything outside dimmed with black at 45% (decorative). Under it, the live hint centred in 18 px body text, in a polite live region, at least 48 px tall so the controls don't jump. Then "Take the photo" (primary, camera icon), "Switch camera" (text action, only with two or more cameras) and "Close the camera" (text action). Errors and "the camera turned off" use the `accent` left rule; the button then reads "Try the camera again".
- **White-paper step** (`/analyze`, M7): the check outcome line (as on the done screen), the intro in 18 px, the how-to in `muted`; then the photo in a `surface` frame with a `line` border as one button (crosshair cursor). The chosen point is a 28 px `accent` ring with a `surface` outline. A status line below says "Checking the paper…", a rejection (with the `accent` left rule) or, for screen readers, that the colours are corrected. The before/after comparison: a "Before and after" `accent` eyebrow and two rows (Paper, Your skin), each with two 40 px swatches in `line` frames labelled Before → After, then a `muted` sentence. Under the comparison, "Undo, I didn't mean to tap" (text action) clears the tap. Actions (D-046): "Skip: no paper in my photo" (outline, never changes), "Use these colours" (primary, beside it, disabled with the solid muted style until a tap is accepted), "Choose another photo" (text action). The results page then shows "Colours corrected with the white paper you tapped." under the confidence hint, in `ink` 13 px.
- **Gold card** (`gold-card` utility): `surface` on the padding box, a fine `gold-a → gold-b` gradient on the 1 px border, 16 px radius. Used for the style categories on the results page (one card per category: rings, earrings, necklaces, bracelets), with a soft `ink`-tinted drop shadow (light theme only: in dark it would glow), the category in the display font at 26 px, its number (01–04) as a `muted` eyebrow, and items separated by `line` hairlines.
- **Step indicator** (`FlowSteps`, under the header on `/analyze`, `/quiz`, `/results`): Photo · Refine · Result as eyebrows (the second step was "Questions" until M7.5) on a `line` hairline; the current step is `ink` with a 2 px `accent` underline and `aria-current="step"`; earlier steps are `muted` links back; later steps are `muted` text. On phones only the current step shows its name (the others show "1." / "3.", names kept for screen readers).
- **Refine (the quiz, M7.5, prototype C):** 1000 px wide (the prototype's width, so the pendant fits beside the title on desktop). A header row with the "Step 2 · Refine" eyebrow and "Refine your result" (display, `clamp(40px, 6vw, 56px)`) on the left and the **"Reading now" pendant** on the right (wraps below on phones): a `surface` pill with a `line` border and the card shadow, a 28 px disc in the sampled skin colour (`line` without an analysis), the `accent` eyebrow, then the reading as the plain undertone label ("Warm undertone", or "Both can work" below the engine's threshold) in the display font (24 px) and "Confidence 62%" in 13 px `muted`; without an analysis, "Appears after your photo". It is a polite, atomic `role="status"`, so each change is read once. Under it the **pearls on a chain**: a gold hairline hanging in a shallow curve with four 18 px pearls (`surface` with a `line` border; answered ones filled with a pearl gradient from the gold tokens and scaled 1.3; the current one ringed in `accent`); decorative, since "Question 1 of 4" says it in words. The question: an `accent` "Question 1 of 4" eyebrow and the prompt in the display font (28–36 px). **Answers are 2×2 visual cards** on every width: `surface`, `line` border, card radius and resting shadow; a 16 : 9 illustration on `sunken` with the control radius (the wrist fills it edge to edge; the other drawings are shown whole), drawn with the user's sampled skin (or an illustrative neutral mid tone without a photo: `src/lib/quiz`): wrist veins, the skin with a daylight cast, a gold and/or silver ring beside the skin, white and/or cream fabric, and a dashed "?" for "Not sure"; the label in the display font (24 px); a 22 px check ring in the corner that fills `accent` with a drawn tick when chosen. The native radio covers the card (invisible), so keyboard, focus ring (on the card) and screen readers work as before. Chosen: `accent` border plus a 1 px `accent` ring. Hover lifts the card 2 px (`motion-safe`). Choosing never moves on (WCAG 2.2 3.2.2): Back is the outline button, Next (or "See my answers") the primary; disabled ones are dimmed to 40%. A new question slides in 32 px from the direction of travel with a fade (0.45 s ease-out); none with reduced motion. The illustration colours live in `src/lib/quiz/config.ts` and `src/components/brand/metals.ts`, never in the results' data swatches.
- **Results page** (M7.5, D-043, from the owners' screenshots; first laid out in M6, D-034, D-039). One column; the sub-bullets below still apply where they don't conflict (low confidence, share and remember, notes).
  - *Night band* (`tm-night`, full width): the eyebrow; the heading in plain words, the undertone phrase ("Warm undertone", display `clamp(44px, 6.5vw, 80px)`) with the depth phrase after a decorative "·" in `accent` italics; under it the best metals in the display font ("Yellow gold & rose gold suit you best"; a neutral result says gold and silver both suit you). Then three rounded boxes (`surface`, `line` border, card radius, `accent` eyebrow titles), side by side from 1024 px, stacked below:
    - **Undertone:** a half dial from cool (rose `#c88a86`) through neutral to warm (gold `#d4b172`), ticks every 22.5° (the neutral one longer), COOL / NEUTRAL / WARM in 10 px tracked capitals, an `ink` needle with an `accent` diamond where it meets the arc, and "Based on your photo and your answers.". The needle points at the fused score (a saved result: the middle of its bucket) and swings in from neutral once.
    - **Confidence:** a 132 px ring, a 4 px gold-gradient arc filled to the percentage over a faint track, the percentage (display, 36 px) in the middle counting up with the fill; beside it the hint; under it "Up to 85% without white-paper calibration." or "Colours corrected with the white paper you tapped.".
    - **Depth:** the 96 px skin swatch with "Your skin, as sampled" and "Colours on screen are approximate.", the ten-segment MST strip (the user's segment taller and `accent`), "About N on the Monk Skin Tone scale (approximate)" and the full CC BY credit in 12 px.
  - *Below the band:* the "both can work" panel when uncertain (D-039), then the summary sentence centred in display italics.
  - *Metals as spheres* (prototype C's tray): "Metals for you", then each tier's name as a centred `accent` eyebrow and its metals in a centred, wrapping row: a `MetalSphere` resting on a disc of the user's sampled skin colour (96 px for "best", 64 px otherwise) under a faint warm spot, the name in the display font (28 px best, 24 px others) and the engine's reason in 13 px `muted`. Follows the page theme.
  - *Gemstones* (prototype C): centred heading and a 2 / 3 / 6-column grid of 64 px faceted octagons; each glints once, staggered, when the section comes into view (CSS, motion-safe).
  - *Earlier layout (M6), kept for reference:* two columns from 1024 px (profile 5/12, summary + metals 7/12) with a sticky profile column. Replaced in M7.5.
  - *Profile:* "Your result" eyebrow; the undertone as a display heading (clamp 48–80 px) with the depth in `accent` italics after a "·". Undertone and depth are two flex items: when the depth doesn't fit, it goes to its own line and its dot (placed outside its left edge) is clipped by the heading's `overflow-x: clip`, so no line ever starts with the separator. The skin swatch (96 px circle in a `line` frame) is labelled "Your skin, as sampled" with "Colours on screen are approximate." The MST value is a **position, not a colour**: "About 2 on the Monk Skin Tone scale (approximate)" above a neutral track of ten `line` segments with the user's in `accent` (taller), "MST 1" and "10" at the ends, and the CC BY 4.0 credit in 12 px `muted` (links stay on one line). The official swatch colours aren't shown: they are much lighter than skin measured in a photo, so next to the sampled swatch they looked like a wrong match (D-039). No hex code: it reads like a measurement (SPEC §1).
  - *Low confidence:* the heading becomes "Both can work", the undertone shows below it as "Undertone reading: …" in `muted` 18 px, and the "both can work" note leads the right column, before the metals, as an 18 px `surface` panel with an `accent` left rule and the notice icon. Never fine print. It's said once: no summary line repeats it, each metal has its own short reason instead of the same sentence down the list, and a disagreement note under "Good to know" only says why, without repeating "both may work".
  - *Confidence:* `ink` eyebrow and the percentage in the display font (40 px), a 2 px `line` track with an `accent` fill ending in a small diamond (decorative), and a `muted` hint.
  - *Metals:* tier names as `accent` eyebrows followed by a hairline; each metal row has the skin + metal swatch pair (two 48 px circles overlapping, separated by a `bg` ring), the name in the display font (24 px) and the reason in 14 px `muted`.
  - *Gemstones:* on a full-width `sunken` band; each stone is a faceted octagon in its data colour above its name in the display font (24 px); 2 columns on phones, 3 from 640 px, 6 from 1024 px.
  - *Your guess and the reading* (M7.5d, D-044): after the summary line, a `surface` card (card radius, card shadow) with the eyebrow title, a 10 px cool → warm line (rose, cream, gold), the guess as a hollow ink ring labelled above and the reading as a filled `accent` dot labelled below in `accent`; labels near the ends line up with the outer side so they never leave the card. The reading's dot glides from the middle by transform only. One plain sentence under it, and the `muted` reason when the two differ.
  - *Try-on board* (M7.5d, D-044): after the metals, eyebrow + display heading + `muted` lede, then a card-radius surface filled with the user's skin colour (soft light from the top left, slight shade at the bottom), split into up to three equal columns. Each piece is an SVG chain with a hoop (metal) or a stone in a round setting (gemstone in the top metal), its gradient built from the data swatch with shade and highlight; a `surface` label (control radius) under it gives the name and, in `accent`, the tier. Below, rounded-full toggle buttons (44 px tall, a small metal disc or gem, name and tier; pressed = `accent` border), a "Clear the board" text button and a `muted` note that only the skin colour numbers are used. Pieces rise in (`tm-slot-in`) only with motion allowed.
  - *Share and remember* (M6c, D-040): after the gemstones band, "Share your result" (7/12) and "Remember this result" (5/12, under an `accent` left rule) side by side from 1024 px, stacked below. The format choice is two native radios in `surface` rows like the quiz answers (Story / Square, each with its size as a `muted` hint); the preview sits in a `surface` frame with a `line` border, at most 16rem wide, in the card's aspect ratio; Download is the primary button, Share the outline button. Remember is the outline button with a lock-icon `muted` note ("Never saves your photo. Keeps your 20 most recent."); after saving, "Saved in this browser" (weight 500) and a text link to My results replace it, in a `role="status"` region, and focus moves to the link.
  - *Good to know:* the remaining notes under an `accent` left rule, and "Start again" as a text action. The disclaimer isn't repeated on the page: the site footer's note says it on every page ("Style guidance based on colour analysis, not a measurement. Lighting and cameras affect results.").
- **Share card** (PNG, M6c, D-040): drawn on a canvas from `src/lib/share/layout.ts`; measurements in `src/lib/share/config.ts`. **Light Atelier palette only** (copied from the light tokens; a test keeps them in step), so it looks the same whichever theme made it. Cormorant (display, never below 24 px on the 1080 px canvas) and Jost, loaded with `document.fonts.load` before drawing. Top to bottom: the logo rings and name; "YOUR RESULT" eyebrow; the tone in plain words (M7.5, D-043): the undertone as the title ("Warm undertone"; up to two lines on the story, three on the square, which keeps the longest phrases at 52 px or more instead of shrinking them) with the skin in `accent` italics below ("Medium skin"); uncertain: "Both can work" and, as on the results page, the reading in `muted` body text ("Undertone reading: Neutral, leaning cool · Medium skin"); the skin swatch in a `line` frame with "Your skin, as sampled" and "Colours are approximate."; a hairline; up to 3 "best" metals as skin + metal swatch pairs; up to 6 gemstone octagons (same facets as the page, `GEM_FACETS`) in a 3-column grid; confidence as an eyebrow, the percentage and a 1-colour bar; a hairline and the disclaimer centred at the bottom. **Story** is one column with the confidence above the disclaimer; **Square** puts profile, skin and confidence on the left and metals and gemstones on the right. Leftover height is spread over the section gaps (up to 1.5 × each) so short results don't leave an empty band. Long text wraps, then shrinks; tests check the longest English and Albanian strings, and every undertone × skin pair (30, confident and uncertain), fit both sizes without overlaps or an ellipsis. No MST value, no web address, no face.
- **My results** (`/my-results`, M6c): `CONTAINER_NARROW`; "Saved in this browser" eyebrow, "My results" h1, the lock-icon privacy note in `muted`. Each saved result is a row between `line` hairlines: a 48 px skin swatch in a `line` frame, the date and time (weight 500, `<time>`) over "Undertone · Depth · Confidence N%" in `muted` 14 px, then Open (outline button) and Delete (text action). "Delete all" is a text action under the list. Empty state: "No saved results yet" (display, 28 px) with a short line and the primary "Start with a photo". Status messages ("Result deleted.") sit in a `role="status"` line above the list. An opened result is the results page itself, with "Saved on …" as its eyebrow and "Back to my results" as the last action.
- **Dialog** (Delete all): a native modal `<dialog>`, `surface` with a `line` border, card radius and the raised shadow, up to 32rem wide; title in the display font (28 px), the explanation in `muted`, then Cancel (outline, focused first) and Delete all (primary), right-aligned. Backdrop: the page colour at 80%, so it darkens in dark mode and lightens in light mode.
- **Language switch:** a pill with EN / SQ; the active language is `ink`-filled. Each button's accessible name is "EN English" / "SQ Shqip" (visible code + full name, WCAG 2.5.3). Below 640 px its buttons are 40 px wide (44 px above) and the header gaps tighten, so logo, wordmark, language, theme and menu fit a 360 px screen (e2e-tested in both languages).
- **Header navigation** (M6d): Guide · About · FAQ in 14 px body text, the current page in `accent` and underlined (`aria-current="page"`). Below 768 px the links move into the **phone menu**: a 36 px round `muted`-bordered button (menu / close icon, accessible name "Menu") beside the theme button opens a full-width `surface` panel under the header with a `line` bottom border and a soft shadow; the links are in the display font at 26 px, 56 px tall, separated by `line` hairlines, the current one `accent` italic. Escape, a tap outside, choosing a link, focus leaving or a route change close it; Escape returns focus to the button.
- **Footer** (M6d): a link row (About · Guide · FAQ · Contact · My results, underlined, at least 44 px tall, the current page in `ink`) above the guidance note and the copyright line, all 13 px `muted`.
- **Content pages** (`/about`, `/guide`, `/faq`, `/contact`, M6d): `CONTAINER`; a title block with an `accent` eyebrow, the h1 in the display font (`clamp(44px, 6vw, 72px)`, line height 1.05), an 18 px `muted` lede and a short `gold-rule`; then sections, each under a `line` hairline with an h2 like the landing sections. Body text is 16 px with a 42rem line length. Asides and caveats use the `accent` left rule. Each page ends with one action at most (the primary "Start with a photo").
  - *Guide:* from 1024 px an "On this page" list (eyebrow + links on a `line` left rule) sticks beside the sections (3/12 + 9/12); above them on smaller screens. Depth labels in a 2/3-column hairline grid with their MST range in `muted`; the MST credit as on the results page (shared `MstCredit`). Metals in two columns from 768 px: a 48 px swatch circle in the data colour with the results page's sheen and a `line` ring, the family as an `accent` eyebrow, the name in the display font (24 px) and its line in 14 px `muted`. Gemstones grouped by palette (warm, cool; balanced if the data ever has one) as the results page's faceted octagons with names in the display font; 2 / 3 / 6 columns. Tiers as a definition list with the tier names as `accent` eyebrows.
  - *FAQ* (reworked M7.5e): a search field first (48 px tall, control radius, `surface`, a 18 px search icon inside on the left), a 14 px `muted` count under it; questions grouped under h2 headings, each a native `<details>` card (card radius, `line` border, `surface`), the question in 17 px weight 500 with an `accent` plus icon that turns into × when open (`motion-safe`), the answer in 15 px `muted`. Matches are marked in light gold (`gold-b`) with the light theme's ink in both themes. No match: one line on an `accent` left rule with an "Ask us" link.
  - *About* (reworked M7.5e): the two authors as cards (2 columns from 768 px): an 80 px `sunken` circle that holds the photo placeholder, the name in the display font, the bio and links. Placeholders are shown as they are, between white square brackets, so they can't be missed. Then the pipeline (below), then "Why we built it" and "How we build it" as two cards side by side from 768 px (the stack as rounded-full `line` chips), then privacy as one card.
  - *Pipeline* (About, M7.5e; reused by the landing story in M7.5f): a rail of six step tabs over a thin gold line (horizontal from 768 px, a vertical line on the left below): each a 54 px circle with the Roman numeral in italic display type and the step name under it (beside it on phones); the chosen one filled `ink` with `on-ink` text and scaled 1.08 (transform, `motion-safe`). Below, one card: a square `sunken` picture (the mannequin, an "Illustration" tag top left, the mesh drawing in on the face-points step, the cheek and forehead areas as light veils with gold outlines, a dark caption box at the bottom for the last three steps) beside "Step n of 6", the step title in the display font, two `muted` sentences and an "Under the hood" disclosure on `sunken` with the code path in small `muted` monospace.
  - *Contact:* the address as a large underlined display-font `mailto:` link under an "Email" eyebrow, a `muted` note that there is no form, the lock-icon note asking not to send photos, and a link to the FAQ.
- **Landing hero** (M7.5): two columns from 1024 px (headline, lede, upload panel, privacy line and photo tips on the left; the face card and its caption on the right), stacked below in that order.
- **Face card** (`MeshScan.tsx` + `scan/`, M7.5 rev. 3, owners 2026-12-02: prototype A's story frame, kept exactly as it looks and moves):
  - **Frame:** an arch (fully round top, 24 px bottom corners) in `sunken`, 3 : 4, at most 520 px wide, with the raised shadow. Two canvases: the picture painted once underneath, the mesh and scan line on top.
  - **Picture:** the abstract mannequin from `src/lib/mannequin` (eyes closed, soft brows, lips, a bob of dark hair `#2b221d`, a beige garment `#d7cbb9`) in the prototype's illustrative skin tone (the light table's colour model at depth 0.42, undertone 0.35).
  - **Mesh:** a seeded Delaunay mesh over the face in `rgba(126,95,38,0.85)` with small points, drawn in from the top over 2.8 s behind a light scan line with a soft glow; a faint 8% dim over the picture.
  - **Counter:** bottom overlay (16 px inset, 14 px radius, `surface` at 90% with an 8 px blur): the count in the display font (40 px), then "points" in `muted`.
  - **Caption:** under the frame, "478 points map your face" in the display font (`clamp(28px, 3vw, 40px)`) and the explanation in `muted`.
- **Light table** (`LightTable.tsx`, M7.5): its own section under a `line` hairline. Two columns from 1024 px: the heading, the plain sentence (24 px display) and the full ranking on the left; the table card on the right. The card (`tm-card`) holds the surface (5 : 4, arched top, card radius at the bottom) in the chosen skin colour, lit by a soft white radial light and a shadow at the bottom; three **metal spheres** (yellow gold, rose gold, silver; 64 px, in their data colours with the gloss of `MetalSphere`) rest on it, with their names (and tiers, from 640 px) on the card below, so the text never sits on the skin colour. "Best" spheres lift 14 px with a warm spot under them; "use with care" ones sink 6 px and fade to 70% with less saturation. No rings anywhere on the landing (owners, rev. 3). Two `tm-range` sliders follow, each labelled with its reading on the right in `ink` weight 500. The ranking is seven `sunken` rows with the control radius: a 24 px sphere, the name, the tier (`accent` weight 500 for "best", `muted` otherwise).
- **Metal sphere** (`MetalSphere`, M7.5): a circle in the metal's data swatch (mixed metals: its stops blended) with a white highlight at the top left, a diagonal polish band and a shaded lower edge drawn on top (`src/lib/results/sphere.ts`), inner shadows and a soft drop shadow. Optionally resting on a disc of the user's sampled skin colour.
- **Focus:** one global style, `2px solid var(--tm-focus)`, offset 3 px.

## Motion

Calm by default (D-038), more tactile since M7.5 (D-043): content fades in while rising 8 px, over 0.45 s with an ease-out curve (`cubic-bezier(0.22, 1, 0.36, 1)`); items shown together (the warnings) stagger by 70 ms. The interactive pieces (landing scan and light table, and later the scan panel and results summary) add lifts, sweeps and reordering, all from the tokens above (`src/components/motion/config.ts`, mirrored in CSS).

- Built on Motion with `LazyMotion` (features load as a separate chunk) inside `<MotionRoot>`; use `<Reveal>` rather than raw `m` components.
- **Reduced motion:** with `prefers-reduced-motion: reduce` nothing animates, not even the fade. CSS animations use `motion-safe:`, and the global rule in `globals.css` shortens any that slip through.
- **First paint is never invisible:** server-rendered content shows at once; only views that appear later animate (`appear={false}` on the first view).
- **Content pages** (M6d): each section fades in with the same 8 px rise as it scrolls into view (`<InViewReveal>`). The server HTML and the first render are always the final state; a section is only hidden after the browser reports it outside the viewport, so sections visible on load never animate and the page reads fine without JavaScript. With reduced motion nothing is observed or hidden.
- **Results page:** its sections reveal one after another, 120 ms apart (`SECTION_STAGGER_S`), and the confidence bar fills from 0 to its value over 0.9 s after a 0.3 s pause (`CONFIDENCE_FILL_S`, `CONFIDENCE_FILL_DELAY_S`), the only motion that isn't a fade. The results are never server-rendered (the analysis lives in this tab), so animating them on appearance never hides a first paint. With reduced motion everything, the bar included, is drawn in its final state.
- **Face card (M7.5 rev. 3):** the mesh draws in from the top over 2.8 s behind the scan line while the counter runs to 478, 0.3 s after the card is at least 35% in view (at load on desktop; when scrolled to on phones). The prototype tied this to scrolling through a story; on the landing it plays once. The server HTML has the frame, the counter at its total and the caption; the canvas only adds the picture. Reduced motion: drawn finished at once.
- **Light table:** the light follows the pointer on hover devices. The spheres lift and sink with the gentle spring (0.7 s) and the ranking slides into its new order (FLIP, 0.52 s). The how-it-works cards and privacy points use `<InViewReveal>`. With reduced motion all of this is instant and nothing follows the pointer.
- **Performance rules:** animate only transform, translate and opacity (plus the background colour of the table surface); no idle loops; pointer effects only where hover exists. On the landing the engine's rankings and the metal colours come from the server, so no data schemas ship to the first page. The face card redraws only while its mesh draws in (no idle loop), with the picture on its own canvas and the pixel ratio capped at 2.
- No parallax, scaling, bouncing or looping motion except the progress sweep while analysing.
- Elsewhere only colour transitions (quiz answers, links) and the tips chevron; the global reduced-motion rule cuts them to ~0 ms, and smooth scrolling is only on when motion is allowed.

## Imagery

- No photos of faces or people anywhere in the UI except the user's own photo preview. **One exception (owners, 2026-12-02, D-043):** the landing face card's abstract mannequin from prototype A, kept exactly as the owners chose it (eyes closed, no identity, no realistic features; painted in one illustrative skin tone from the light table's colour model, never a person's colour). The light table's surface uses the same illustrative model (`src/lib/landing`). (`HeroArt.tsx`, rings on an arch, was removed in M7.5, and the landing has no ring artwork.)
- Metal gradients for illustrations live in `src/components/brand/metals.ts`. Recommendation swatches come from `src/data/metals.json` (and gemstones from `gemstones.json`), never from the illustration colours. On the results page a translucent white/black sheen or facet overlay is drawn on top of the data colour (`Swatches.tsx`), identical in both themes; the data colour itself is never changed.
- The skin swatch is the user's sampled colour converted back with `labToSrgb` (SPEC §6.4) and is always labelled approximate.
- Logo: two interlocking rings, skin (ink) meets metal (gold). `Logo.tsx` in the header, `src/app/icon.svg` as the favicon (adapts to dark browser UI), `src/app/apple-icon.png` (180 px, from `scripts/render-apple-icon.ts`).

## Theme

Light by default, dark when the system prefers it. The header's theme button (sun / moon / monitor icon for the current choice) opens a gold-card panel with Light, Dark and System; an explicit choice wins over the system and is remembered (D-037). Never hard-code colours in components: use the tokens, so both themes and the forced variants work.

## History

Three directions were mocked up for M6 (landing + results, mobile + desktop, light + dark) and reviewed outside the repo: **Atelier** (chosen), **Écrin** (dark velvet, Bodoni Moda + Manrope) and **Terra** (sand and clay, Fraunces + Instrument Sans). See D-034 for why.
