# M7.5 "wow pass": build plan (for approval)

For Fabian and Erdiona. Built from your pick on 2026-12-02, approved the same day with all five defaults. **Revised 2026-12-02 (rev. 2)** after your review of the PR 1 screenshots: new landing hero, results header and metals (marked **rev. 2** below). Prototypes: `Desktop\tonematch-design\m75\`.

## The mix you chose

| Screen | From | Notes |
|---|---|---|
| Landing hero | **rev. 2:** A · Lumière face-mesh scan (replaces C's case) | Abstract mannequin with closed eyes, the gold mesh drawing in under a scan line, a counter ending at 478, "478 points map your face" beside it. Upload stays in the hero. |
| Landing, 2nd section | A · Lumière light table (**kept, recommended**) | Sliders recolour the skin surface; metals rise into the pointer light; the ranking reorders; the plain tone sentence. |
| Landing, rest | Existing how-it-works + privacy | Restyled: cards, scroll fade-in. |
| Analysis | B · Instrument scan panel | Real photo, self-hosted model. All boxes use the shared radius. |
| Refine (quiz) | C · Vitrine | Visual 2×2 cards, pearls on a chain, "Reading now" pendant. |
| Results header | **rev. 2:** large plain heading + B's three rounded boxes | Undertone dial, confidence ring with the 85% note, depth with skin swatch + MST strip + credit. |
| Results, metals | **rev. 2:** glossy metal spheres grouped by tier | Best for you (larger) / Also good / Use with care; name + reason under each; real engine. |
| Results, below | C's gemstones, then all existing content | Styles, finish, notes, share card, Remember this result, MST credit; restyled. |
| Content pages + My results | Light rework | Same cards, radius, scroll motion. |

## Rev. 2: what changed and my recommendations

**Light table: keep it (recommended).** With the case gone, the hero now shows *how the app reads* a face, and the light table is the only place that shows *what it recommends*: the real engine's ranking reacting to a colour, with the plain tone sentence. The two don't overlap, and the table is already built and tested in PR 1. If the page feels long on phones, the fallback is to drop the table's full ranking list on phones, not the table.

**Choices in the new screens (I'll use the default unless you say otherwise):**

6. **An abstract face on the landing changes a design rule.** DESIGN.md (D-034) says "no faces or people anywhere in the UI except the user's own photo". Default: allow one **abstract mannequin drawn from the canonical face mesh itself**: the face shape is the mesh's outline, closed eyes and lips are thin lines from the eye and lip points, a smooth plain hair shape with no texture, and one illustrative mid skin tone from the light table's colour model. No realistic features, nothing that suggests a particular person or group. Recorded in D-043 and DESIGN "Imagery".
7. **The mesh is real, not invented.** Default: the 468 points and triangles of MediaPipe's canonical face mesh (Apache-2.0, already used in our tests and listed in `tests/fixtures/SOURCES.md`), plus the 10 iris points, which makes the same 478 the landmarker returns. A small script turns them into a static JSON (points + edges, about 8 KB gzipped). The landing never loads MediaPipe or the model, and e2e keeps checking that.
8. **Softer copy beside the scan.** The prototype said "so we know exactly where your cheeks and forehead are". Default: "An on-device face model places a fine mesh over your features, so the app can find your cheeks and forehead, even if your head is slightly turned." The counter says "points", not "landmarks found", because nothing is being found on the landing: it's an illustration.
9. **Metals keep "your skin next to the metal".** SPEC §3 asks for the sampled skin colour next to the metal swatches, which today's swatch pairs do. Default: each sphere rests on a small disc of the user's sampled skin colour. The sphere's colour is the data swatch from `metals.json` with a gloss and shadow drawn on top, never an illustration colour (DESIGN rule). Mixed metals is half gold, half silver from its two data swatches.
10. **Which surface each part sits on.** Default: the results header (heading + three boxes) sits on the night band in both themes, as in your screenshot. The metal spheres and everything below follow the page theme, so the light theme doesn't become one long dark page. The spheres are built to work on both.
11. **The results heading uses the plain wording.** Default: "Warm undertone" large, then "· Medium depth" in accent italics, then the line "Yellow gold & rose gold suit you best" under it, from the same message keys as everywhere else. With low confidence the existing D-039 rules stay: "Both can work" is the heading, the reading goes below, and the panel leads.
12. **The MST credit stays complete.** Your screenshot shortens it to "Monk, 2019 · CC BY 4.0". The licence asks for the full citation, so the box keeps the existing `MstCredit` text and link ("Monk, Ellis. “Monk Skin Tone Scale,” 2019. skintone.google · CC BY 4.0"), set small.

**Plain tone wording**, used everywhere a tone is described:
`Warm undertone · Medium depth → yellow gold & rose gold suit you best`.
It is built from existing message keys (undertone label, depth label, metal names) plus one template per language, so en and sq stay in step. The metals come from the real engine (`recommend()` over `metals.json`), not the prototype's shortcut.

## Decisions to confirm (I'll use the default unless you say otherwise)

1. **Upload stays in the hero.** The SPEC requires upload on the landing page and e2e covers it. Desktop: headline + upload on the left, the case on the right. Phone: headline, upload, then the case. *Default: yes.*
2. **Radius scale.** `--tm-radius` 16 px for every card, panel and frame; `--tm-radius-sm` 10 px for buttons, inputs and quiz answers; fully round for chips, swatches and the language pill. This replaces Atelier's square buttons. *Default: yes.*
3. **No auto-advance in the quiz.** The prototype jumped to the next question after a tap. WCAG 2.2 3.2.2 (On Input) advises against a context change on selection, so the choice is marked, its pearl fills and "Next" becomes active. *Default: no auto-advance.*
4. **Step name "Questions" → "Refine".** Flow steps become Photo · Refine · Result, and the quiz title becomes "Refine your result". *Default: rename.*
5. **Plain wording also on the results heading, My results rows and the share card.** For example "Warm undertone" with "Medium depth" below it. The share card's fit tests are re-run with the longest en/sq strings. *Default: yes.*

## Rules that hold in every PR

- **Motion:** Motion only (already installed, 14.14.0). No GSAP, no Three.js, no new dependency at all.
- **Reduced motion:** with `prefers-reduced-motion` nothing tweens. Needles and dials are drawn at their value, the analysis steps still advance (they're real progress), and the case re-plates with no sweep.
- **First paint:** server-rendered content is final in the HTML. Only elements below the fold are hidden, and only after the browser reports them outside the viewport (as `<InViewReveal>` does today). Results and analysis animate on appearance because they're never server-rendered.
- **60 fps target:** transform and opacity only, Canvas 2D for the mesh with the photo on a separate layer, pixel ratio capped at 2, no idle loops, pointer effects only on hover-capable devices. Measured with 4× CPU throttling and on a real mid-range phone before each PR (results go in DECISIONS).
- **Privacy:** the model stays self-hosted. The page still never reads pixels (D-038). The new landmark data stays in memory only and is dropped with the photo (D-043, below).
- **Text:** every string in en + sq following the SPEC §13 rules. New sq strings are `needs-native-review`. No makeup, race or ethnicity wording outside the allowed keys (the safety tests stay strict).
- **Tests:** all existing tests stay green. New pure logic in `src/lib` keeps coverage ≥ 90%. e2e for each new flow, axe in light / dark / SQ, and no horizontal scroll at 360 px on every page.
- **Git:** one branch per PR off `main`, Conventional Commits. Every commit and every squash merge ends with:
  `Co-authored-by: Fabian Haxhiaj <187953086+FabianHaxhiaj22@users.noreply.github.com>`
  No AI trailers. `gh` is checked to be `tolaerdiona-commits` before any GitHub action.
- **Before opening each PR** I send you screenshots of each changed screen (phone + desktop × light + dark × EN + SQ) and the Albanian table (key · en · sq draft · status). Then I open it, and I don't merge until you approve.

---

## PR 1 · `feat/m75a-tokens-landing`: design system + landing

**Design tokens** (`src/app/globals.css`, `src/components/motion/config.ts`, `docs/DESIGN.md`):
- Radius: `--tm-radius`, `--tm-radius-sm`, `--tm-radius-full`, mapped to Tailwind (`rounded-card`, `rounded-control`).
- Shadows: `--tm-shadow-card` and `--tm-shadow-raised` (light). Dark uses border contrast instead of glow.
- Motion: durations `fast` 0.2 s / `base` 0.45 s / `slow` 0.9 s, easings `out` (existing curve) and `spring` (stiffness / damping), stagger 70 / 120 ms. Exposed both as CSS vars and as TS constants, from one source.
- A "night" surface for the case, the analysis panel and the results summary, reusing the dark token values, so the contrast table already covers it. Its gradient end colours are added to the token test.
- `BUTTON_*` classes, `gold-card`, the upload panel, the quality report rows and the dialog take the new radius. That reaches every page in this PR, so the screenshots cover them all.

**Landing** (`src/features/landing/`):
- **rev. 2:** `MeshScan.tsx` (new) replaces `HeroArt.tsx` (removed). The case (`VitrineCase.tsx`) and its tone chips, built in the first PR 1 draft, are taken out, along with their strings and tests.
  - **What it draws:** an SVG on a night panel with the card radius. The abstract mannequin (decision 6), then the mesh as a few `<path>`s (edges grouped by brightness), the regions the app samples (cheeks, forehead, from `REGION_LANDMARKS`) as soft gold outlines, a scan line, and a counter "478 points".
  - **Text beside it:** a roman-numeral eyebrow, "478 points map your face" and the softened line (decision 8). The hero keeps the headline + upload on the left (decision 1). Desktop: art and caption on the right. Phones: headline, upload, then art and caption.
  - **First paint without a blink.** The server HTML is the animation's *first frame*: face drawn, mesh faint, counter at the start. A CSS animation (not JavaScript) brings it to the final state once: the scan line sweeps down, the mesh brightens behind it, and the counter counts to 478 (CSS `@property` integer; browsers without it show 478 at once). So it plays even without JS, and nothing that was visible ever disappears.
  - **On phones** the art is usually below the fold and would finish unseen. A small observer restarts it the first time it scrolls into view. That restart happens off-screen, so no one sees it jump.
  - **Reduced motion:** the final state, drawn at once, with no scan line.
  - **Performance:** the bright mesh is one copy revealed by a moving clip, not 2,000 separate animations. I'll measure it with 4× CPU throttling; if it drops frames, the fallback is the same drawing on a canvas.
  - **Accessibility:** the art is `aria-hidden`; the caption is real text.
- `LightTable.tsx` (kept from the first draft, already built): two native range inputs (depth, undertone) with gradient tracks, three rings that rise when "best", a pointer-following light, the full 7-metal ranking with a FLIP reorder, and the plain tone sentence.
- `Hero.tsx` re-laid out. `HowItWorks.tsx` and `PrivacyPromise.tsx` restyled as rounded cards with `<InViewReveal>` (already built).
- Motion features load lazily (`LazyMotion`), as today. Landing first-load JS and LCP are measured against the M7 baseline (Lighthouse budget LCP < 2.5 s, SPEC §11). The landing still never requests `/models/*` (e2e).

**Pure logic:**
- `src/lib/landing/`: `toneFromSliders`, `readTone` (with the engine's rankings computed on the server), `toneCaption`. The tone chips go.
- **rev. 2:** `src/lib/mesh/` (new; PR 2's scan panel reuses it): `edgesFromTriangles` (unique edges), `projectFront` (canonical x, y → the drawing box, with the iris points added), `edgeBuckets` (edges grouped top to bottom and by brightness for the sweep), `faceOutline` (the mesh's outer ring → the mannequin's face shape). Plus `scripts/build-face-mesh.ts`, which writes `src/data/face-mesh.json` from the canonical `.obj` (source, commit and licence recorded in the JSON and in SOURCES.md).
- Unit tests: 478 points, every edge valid and unique, the outline closed, edge buckets cover every edge once, projection inside the box, sampled regions inside the outline; plus the existing slider, caption and ranking tests.

**Docs in this PR:** SPEC §14 gets the M7.5 row and this PR table. The **later candidates** are recorded there too: the AI stylist (`claude-haiku-5-5`, numbers only, opt-in, rate-limited Vercel route, about $2–3 per 10k) and AR earring try-on (on device, preview label). Also SPEC §13 (aesthetic, motion), DESIGN.md (tokens, motion, imagery, components) and DECISIONS **D-043**, which covers the M7.5 design choices and the decisions confirmed above.

**e2e:** the hero scan (art present with JS off, counter ends at "478", caption in en/sq), light table sliders (keyboard, sentence in en/sq), first paint (hero text visible with JS disabled, nothing at opacity 0 above the fold), reduced motion (scan drawn final at once, no animation running), no `/models/*` requests, axe light/dark/SQ, 360 px.

**rev. 2 · What happens to the first PR 1 draft:** it is committed locally only (never pushed). The changes go on top as a new commit, with no history rewrite. The tokens, rounded corners, light table, how-it-works, privacy cards and docs stay. The case and its strings go. Then the screenshots and Albanian table are redone and sent to you before the PR is opened.

*Size: about 3–4 days.*

## PR 2 · `feat/m75b-scan`: analysis scan panel (B)

**Worker protocol** (`src/workers/landmarker.protocol.ts`, `landmarker.worker.ts`). **Numbers only, recorded in D-043:**
- A new `scan` message is posted as soon as the face is found, before the quality checks: the 478 landmarks (normalised x, y) and the region polygons after clipping. **rev. 2:** the edges no longer need to come from the worker. PR 1's `src/data/face-mesh.json` already holds the canonical mesh's edges (the same topology the landmarker uses), and `src/lib/mesh` draws them, so the scan panel reuses the landing's mesh code. That lets the mesh draw during the real "checking" stage.
- `AnalyseResponse` gains a `scan` block: per-region median Lab + kept-pixel counts, up to 24 sampled pixel Labs per region (evenly spaced, for the plot), yaw / pitch, colour-cast chroma, and the photo-confidence factors (already computed by `photoConfidence`).
- **Lifetime:** landmarks, polygons and sampled pixels live in a new memory-only `src/store/scan.ts`. They're cleared together with the photo (`clearPhoto`, `finishPhotoStep`, leaving `/analyze`, "Start again"). They never reach saved results (that schema is strict) or the share card. After release, only the region colours, the reading and the factors remain, for the "analysed and removed" view.

**UI** (`src/features/analyze/scan/`, new):
- `ScanPanel.tsx`, a three-column layout on desktop, stacked on phones:
  - **Steps + live log.** Real stages: Preparing · Loading the analysis tool (first visit only, with the existing 8 MB / slow notes) · Finding your face · Checking the photo · Sampling cheeks and forehead · Reading undertone and depth. Log lines come from real numbers: face count, yaw/pitch, exposure and cast, pixels kept, median L\*a\*b\* and hue.
  - **The photo** (the existing `<img>` of the user's own blob URL) with a canvas overlay: the mesh draws in, then the regions light up. Drops fly into the three region swatches.
  - **Readings:** the a\*b\* plot of sampled pixels with the median marker, the undertone dial (photo score), the MST position bar, and the photo-confidence factors list with the resulting percentage.
- **Choreography:** each step starts when the worker reports that stage. Visual minimums add up to about 2.5 s, so it never holds back a result by more than that (SPEC §2). "Skip animation" jumps to the final state.
- **Fits the existing flow:**
  - *Blocked:* the scan stops at the reason (no mesh for no face), then the existing report.
  - *Warnings:* scan, regions and swatches play, then the warnings report. "Analyse anyway" settles the dial and factors (the accepted warnings appear as factors), then the white-paper step.
  - *Calibrated:* the dial and factors re-settle with the corrected numbers.
  - *Camera captures* go through the same path.
- One `--tm-radius` on every box, frame and card. `role="status"` keeps announcing the step, and the canvas and plot are `aria-hidden` with the readings also given as text.

**Pure logic** (`src/lib/scan/`, own `config.ts`):
- `edgeRevealOrder`: top-to-bottom keys and alpha buckets for the progressive draw.
- `fitContain`: landmark coordinates → the displayed image box (handles letterboxing).
- `scanTimeline`: worker stage + elapsed time → visual step, minimum durations, skip.
- `pickSamplePixels`: even downsampling in the worker.
- `logLines`: metrics → message keys + params.
- `factorKey`: confidence factor reason → message key.
- `dialAngle`: score → degrees, clamped.
- Unit tests for each. Pipeline tests are extended for the new `scan` block on the NASA fixture.

**e2e** (real MediaPipe, fixtures as today):
- The scan panel completes on the fixture with log lines present and the dial's `data-score` equal to the computed photo score.
- Skip works. The blocked fixture, the warning fixture (dark), calibration and camera paths still pass.
- Every request is same-origin. After "Use / Skip" the scan store holds no landmarks, and `localStorage` still holds only `tm-results` / `tm-theme`.
- Reduced motion, axe light/dark/SQ, 360 px.

**Docs:** SPEC §5 (landmarks to the page, memory only), §8 folders, DESIGN (scan panel), PRIVACY.md data-flow paragraph. That paragraph is privacy text, so I'll draft it for you to approve.

*Size: about 4–5 days.*

## PR 3 · `feat/m75c-refine-results`: refine (C) + results (B boxes + C gems)

**Refine** (`src/features/quiz/QuizFlow.tsx` restyled; behaviour and focus handling kept):
- 2×2 large visual answer cards with native radios: wrist veins, skin cast swatches, gold / silver next to your sampled swatch, white vs cream fabric. The SVG art uses the user's sampled skin colour, or an illustrative neutral from config when there is no analysis.
- Pearls on a chain for progress, and a "Reading now" pendant that updates as you answer (live fused label + confidence via `scorePhoto`; polite and atomic).
- Pure `src/lib/quiz/art.ts` (shifted Lab for the cast swatches, vein colours) with unit tests.

**Results** (`ResultsView.tsx` re-laid out; the view model is unchanged apart from adding the dial value):
- **rev. 2 · Header** on a night band (decision 10):
  - The large plain heading: "Warm undertone · *Medium depth*" with "Yellow gold & rose gold suit you best" below (decision 11). Low confidence follows D-039 unchanged.
  - Three rounded boxes (as in your screenshot), side by side from 1024 px and stacked on phones:
    - *Undertone:* a half dial from Cool through Neutral to Warm with ticks, a needle at the fused score, a diamond marker, and "Photo and answers combined."
    - *Confidence:* a ring with the percentage counting up, "From the photo's quality and how well your answers agree.", then "Capped at 85% without white paper." or "Colours corrected with white paper."
    - *Depth:* the sampled skin swatch with "Your skin, as sampled" and "Colours on screen are approximate.", the ten-segment MST strip with the user's segment raised, "About 5 on the Monk Skin Tone scale (approximate)" and the full credit (decision 12).
  - Each box states its value in text too, so the dial and ring stay `aria-hidden`.
- **rev. 2 · Metals as glossy spheres** (decision 9), in three tiers: *Best for you* (spheres about 96 px, two per row on phones), *Also good* and *Use with care* (about 64 px, three per row on phones).
  - **Content:** each sphere has the metal name in the display font and the engine's reason in small text under it. All metals, tiers and reasons come from `recommend()` (the D-039 guards unchanged, e.g. no "care" tier when a note says both families may work). Each tier is a heading with a list; the spheres are `aria-hidden`.
  - **Motion:** spheres rise in staggered and get one gloss sweep on "best" as they appear. With reduced motion they are drawn final.
  - Pure `src/lib/results/sphere.ts` (data swatch → highlight and shadow stops, the mixed-metal split), with tests.
- **Gemstones as in C**, below the metals: centred grid with a one-time glint per stone as it enters.
- **Kept and restyled:** low-confidence "Both can work" panel (D-039 rules unchanged), styles in gold cards, finish advice, notes, share card, Remember this result, Start again / Back to my results.
- **Motion:** staggered reveal (120 ms), dial needle spring, ring fill, MST marker step. Reduced motion: everything drawn final.

**e2e:** full flow on the fixture, the heading and three boxes (values match the view model: dial `data-score`, ring percentage, MST segment), metals as spheres (every engine metal present under its tier heading, with its reason), low-confidence layout still leads with the panel (existing test), gemstones, share/remember still work, reduced motion, axe light/dark/SQ, 360 px. Existing unit and layout tests for the share card are re-run with the plain wording (decision 5).

*Size: about 3–4 days.*

## PR 4, widened and split (2026-12-12, D-044)

After testing the site the owners widened PR 4 and approved this split. Prototype: `pr4.html`.

| PR | Branch | Scope |
|---|---|---|
| 4a | `feat/m75d-results-extras` | Guess, then reveal (the card on `/analyze` before the photo, the comparison on `/results`); the try-on board on `/results` |
| 4b | `feat/m75e-about-faq` | About as an interactive six-step pipeline; FAQ as grouped accordions with search and short answers |
| 4c | `feat/m75f-landing-demo` | Landing: hero (with the guess card), the sample demo, the scroll story, privacy, call to action; the light table moves to `/guide` |
| 4d | `feat/m75g-polish-release` | The original PR 4 below (without `/about` and `/faq`), then release 0.5.0 |

Decisions (owners, 2026-12-12): the sample photo is a photo of Fabian, with written consent in `tests/fixtures/SOURCES.md` and its reading public; EXIF stripped, resized; until it arrives 4c uses the mannequin. In sample mode the quiz uses the photo owner's real four answers, labelled "Sample answers". The guess stays out of "Remember this result". The light table moves to the Guide. Review screenshots never show a real person's face or reading. The guess is asked before the photo (owners' pick), because the scan panel and the refine step show a reading earlier than the results page.

## Original PR 4 · `feat/m75d-content`: content pages + My results + polish (now 4d)

- `/about`, `/guide`, `/faq`, `/contact`, `/my-results`: the new radius and shadows, rounded gold cards, `<InViewReveal>` on sections, and the guide's metal swatches with pointer sheen. Copy unchanged apart from any plain-wording updates.
- Header, footer and mobile menu with the new radius. The theme panel and dialog get rounded corners.
- A final pass across all pages: axe light/dark/SQ, 360 px, reduced motion. Lighthouse on `/` and `/results`, and a frame-time check (4× CPU) on `/analyze`, recorded in DECISIONS.
- README "how it works" refreshed (screens described), SPEC §14 marks M7.5 ✅. release-please then proposes 0.5.0, which you merge.

*Size: about 2 days.*

---

## Albanian (to review in each PR)

Expect about 25 new strings in PR 1 (rev. 2: the case labels are replaced by the scan caption and counter), 30–40 in PR 2, about 25 in PR 3 (rev. 2: the dial, ring and box labels) and only a few in PR 4. The new templates include the plain tone sentence ("{undertone} · {depth} → {metals} …"), log lines, factor names, step names and the scan/table labels. Each PR's table lists key · English · Albanian draft · status (`needs-native-review`), following SPEC §13: jewellery is "mbaj / mbajtur", what suits you is "të rri / të rrinë mirë", "besueshmëria" for confidence, never "mat / matje" except "jo matje shkencore", "faqe" not "skedë".

## Not in M7.5

The AI stylist and AR try-on: recorded in SPEC §14 as later candidates only (PR 1), with the plan in `PLAN-optional-features.md`.
