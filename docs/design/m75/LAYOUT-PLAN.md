# M7.5 design pass: plan (approved 2026-12-20)

**Status: approved by the owners on 2026-12-20**, with the decisions below. Built one PR at a time in the order of the table.

## Handover (2026-12-20, end of session)

**Merged into `main`:**
- **#62** `chore: turn off the Next.js agent upgrade workflow`: `experimental.agentUpgrade: false` (D-045). `next dev` now removes the "upgrade reminders" block from AGENTS.md instead of re-adding it. If AGENTS.md shows as modified on an old branch, `git restore AGENTS.md` and merge `main`.
- **#63** `docs: layout system and prototype…`: DESIGN.md "Layout system" (approved, with the owners' five decisions), `layout.html`, this plan, and D-044's AI-generated sample face.
- **#64** (PR 1) `fix: keep Skip in place on the white-paper step and refuse the wall`: fixed Skip, separate disabled Use, Undo, the new calibrated line, solid disabled buttons, and the `BACKGROUND` refusal (`src/lib/analysis/paperRegion.ts`, D-046). Its five changed sq keys were reviewed by the owners on 2026-12-20 (two rewritten).

**Next: PR 2, `feat/m75-layout-system`**, then 3, 4, 5, 6 in the order of the table below. Start each from `main`, read DESIGN.md "Layout system" and open `layout.html` for the page in question; the prototype is the reference for spacing, spans and motion. The owners' decisions are listed further down: no "Your answers" screen (PR 5), 17 px root font from 1920 px (PR 2), the result hero fading into the page (PR 6), and the scan at 7.4 s the first time in a tab, about 3 s after that, remembered in memory only (PR 4). D-047 records the layout system and the transition approach when PR 2 lands. SPEC §13 and §14 get updated in PR 2.

**4c (`feat/m75f-landing-demo`) waits for a new sample photo.** The first AI-generated candidate showed all three cheek factors (cheeks differ −18%, uneven light −5%, cheeks redder −15%; photo confidence 60%). The owners are generating another one: soft, even light from straight in front, matte skin with no flush, head straight, plain background, ideally holding a sheet of white paper. Before it goes into the repo: strip metadata and re-encode (960 × 1280, quality 86), run the analysis and check that **no cheek factor appears**, add it to `tests/fixtures/SOURCES.md`, then re-score the "Sample answers" on its reading. Labels: "AI-generated sample face" / sq "Shembull: fytyrë e krijuar me AI" (D-044).

The owners tested the whole flow at 2560 px and listed ten problems (scan too short, hard cuts between phases, phone layouts on desktop, an easy-to-miss white-paper step, pearls you can't click, a hard cut under the result hero, small metals in a wide empty screen, an unbalanced scan panel, pages that don't feel like one product, and a "Colours corrected with white paper." line the tester didn't expect). This plan fixes them before 4c (M7.5f, the landing demo), so 4c is built on the new system instead of being reworked after it.

- Spec: `docs/DESIGN.md` → "Layout system (M7.5 design pass)".
- Prototype: `layout.html` in this folder (serve the folder, see README). Every page at 1440 and 390 px (and 2560), light and dark, reduced motion, the 7.4 s scan and the phase transitions.

## What was found

| # | Problem | Cause | Fixed in |
|---|---|---|---|
| 1 | Scan runs about 1 s | Each step only waits a minimum (2.45 s in all, `src/lib/scan/config.ts`) and hands over as soon as the worker is done | PR 4 |
| 2 | Hard cuts between Photo, Refine and Result | Route changes and phase swaps have no transition | PR 3 |
| 3 | Desktop looks like a phone | Flow pages use `CONTAINER_NARROW` (768 px); the container stops at 1200 px | PR 2 (system), PRs 4–6 (pages) |
| 4 | White-paper question easy to miss | Plain text under the scan panel; the photo is far below it | PR 1 (buttons), PR 4 (layout) |
| 5 | Pearls aren't clickable | They're decorative (`aria-hidden`) | PR 5 |
| 6 | Result hero cuts hard to the page | The glow stops partway; the band's bottom edge is a straight cut | PR 6 |
| 7 | "Metals for you" small in a wide screen | A centred wrapping row of spheres | PR 6 |
| 8 | Scan panel's left card ends early | Three columns of very different heights (1 : 1.3 : 1) | PR 4 |
| 9 | Pages don't feel like one product | Each page picks its own widths, spacing and section edges | PR 2 |
| 10 | "Colours corrected with white paper." without meaning to use it | **Reproduced.** The line itself is right (it shows only when `summary.evidence.calibrated` is true, set only by "Use these colours"). But one tap on the photo is enough: a plain white wall passes the paper check, and the primary button in the same spot then changes from "Skip this step" to "Use these colours". Tap the photo, click where Skip was, and the colours are corrected. | PR 1 |

## PRs, in order

Each PR: its own branch, tests, lint / typecheck / test / build green, screenshots to the owners (phone + desktop, light + dark, EN + SQ; never a real person's face or reading) and the Albanian table before it's opened. New sq strings start as `needs-native-review`.

| PR | Branch | Scope | Tests |
|---|---|---|---|
| 0 | `chore/next-agent-upgrade-off` | **Merged (#62).** `experimental.agentUpgrade: false`, so `next dev` stops re-adding the upgrade block to AGENTS.md (D-045). | Unit: the config keeps it off. |
| 1 | `fix/white-paper-buttons` | **Merged (#64).** Bug 10, small and first: "Skip: no paper in my photo" never changes place, style or label; "Use these colours" is a separate primary button, disabled until a tap is accepted; "Undo, I didn't mean to tap" clears it; the result says "Colours corrected with the white paper you tapped."; a tap on the wall around the head is refused (D-046). No layout change yet. | e2e: after an accepted tap, Skip keeps its name and place and leads to an uncalibrated result; only Use gives the calibrated line; Undo disables Use again. |
| 2 | `feat/m75-layout-system` | The system: breakpoints (`3xl`), one container (drop `CONTAINER_NARROW`), 12-column grid, spacing and section tokens, type scale, band and night-band fades, disabled-button style, `PageHead` / `Section` / `SectionHead` components. Applied to header, footer, landing (today's sections), Guide, About, FAQ, Contact and My results. | Token test extended (CSS ↔ TS, the new values on the 4 px scale); e2e: no horizontal scroll at 360 px on every page, container widths at 1440 and 2560; axe on every page. |
| 3 | `feat/m75-flow-transitions` | Phase transitions: React `<ViewTransition>` with `transitionTypes` for `/analyze` → `/quiz` → `/results` (and back), and for the phases inside `/analyze`; focus to the new h1; the step indicator's underline slides. | e2e: focus lands on the h1 after each change; with reduced motion no animation runs longer than 1 ms (the existing check). |
| 4 | `feat/m75-scan-desktop` | Photo step in two columns. Scan panel: stepper across the top, photo beside the readings, cards stretched to the photo, the 7.4 s choreography (areas one by one, drops to the plot, dial last; about 3 s on later scans in the same tab, remembered in memory only), Skip. The white-paper step as a highlighted step on the same panel. | Unit (`src/lib/scan`): the new timeline (total 7.4 s, never ends a step before the worker, Skip and reduced motion give the final state). e2e: the scan, Skip, the white-paper flow. `pnpm perf:scan` (report only). |
| 5 | `feat/m75-refine-desktop` | Refine in two columns; pearls as buttons (answered + next unanswered can be chosen, roving tab stop, `aria-current="step"`); the "Your answers" screen goes (question 4 → result). | Unit: which questions can be chosen. e2e: click and keyboard jumps, disabled later pearls, answers kept. |
| 6 | `feat/m75-result-desktop` | Night hero with the fade; summary beside the guess; metal cards by tier; board beside its tray; the remaining sections on the grid. | Unit: metal cards grouped by tier from the view model (every bucket). e2e: tier chips carry text; the calibrated line only after Use (from PR 1). |
| 4c | `feat/m75f-landing-demo` | As planned (D-044), now on the new system: hero, "See it on a sample photo" (the real scan, now 7.4 s, on the AI-generated sample face with sample answers, labelled), the story, privacy, call to action; the light table moves to `/guide`. | As planned. |
| 4d | `feat/m75g-polish-release` | As planned; then 0.5.0. | As planned. |

PRs 1 and 2 can start at once and in parallel; 3–6 build on 2. If the owners prefer fewer PRs, 4 + 5 and 6 + 3 merge cleanly.

**Docs with the PRs:** SPEC §13 (scan timing, white-paper step, transitions, layout) and §14 (these rows, before 4c) in PR 2; DESIGN.md component sections rewritten by the PR that ships each one; D-047 for the layout system and the transition approach (React `<ViewTransition>`, no new dependency).

## New strings (drafts; sq needs native review)

| Key (proposed) | en | sq draft |
|---|---|---|
| `analyze.calibrate.skip` (changed) | Skip: no paper in my photo | Anashkalo: s'ka fletë në foto (reviewed, #64) |
| `analyze.calibrate.undo` | Undo, I didn't mean to tap | Anulo, e preka pa dashje (reviewed, #64) |
| `analyze.calibrate.errors.background` | That looks like the wall or background behind you. Tap the sheet of paper itself. | Kjo duket si muri ose sfondi pas teje. Prek vetë fletën e bardhë. (reviewed, #64) |
| `analyze.calibrate.badge` | Optional step | Hap opsional |
| `analyze.calibrate.question` | Is there white paper in your photo? | A ka një fletë të bardhë në foton tënde? |
| `analyze.calibrate.tapHint` | Tap the white paper | Prek fletën e bardhë |
| `analyze.calibrate.soFar` | Your reading so far | Leximi deri tani |
| `results.confidence.calibrated` (changed) | Colours corrected with the white paper you tapped. | Ngjyrat u korrigjuan me fletën e bardhë që preke. (reviewed, #64; also `analyze.done.calibrated`) |
| `results.tiers.*.line` | Wear these closest to your face. · Easy to mix in, on your hands or as accents. · Can look flat next to your skin; better away from the face. | (to draft with the owners) |
| `quiz.pearls.label` | Question {n}: {name}, answered: {answer} | Pyetja {n}: {name}, përgjigjja: {answer} |
| `landing.sample.label` (4c) | AI-generated sample face | Shembull: fytyrë e krijuar me AI (reviewed) |
| `landing.sample.answers` (4c) | Sample answers | Përgjigje shembull |

## Owners' decisions (2026-12-20)

1. **"Your answers" screen: dropped.** Question 4's Next becomes "See my result"; answers stay editable through the clickable pearls (PR 5).
2. **Wide screens: larger type from 1920 px, moderately:** root font 17 px (106.25%) and the 1600 px container (PR 2).
3. **Result hero: fades into the page** (full-bleed night band, eased fade; PR 6).
4. **Scan length: the full 7.4 s the first time in a tab, about 3 s on later scans in the same tab, Skip always available** (PR 4). "First time" lives in memory only (the flow store), never in `sessionStorage`, which the storage e2e requires to stay empty; a reload starts over.
5. **Sample label in Albanian: "Shembull: fytyrë e krijuar me AI"** (reviewed; 4c).
