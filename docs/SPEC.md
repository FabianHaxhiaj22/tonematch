# ToneMatch — build specification

> **This is the source of truth for Claude Code.** It is the internal build spec: product rules, algorithms, milestones and working rules. The public overview is the [README](../README.md); developer setup is in [ONBOARDING.md](ONBOARDING.md).

ToneMatch is a web app where a user uploads (or takes) a selfie in natural light. The app analyses the skin **tone** (depth: light → deep) and **undertone** (cool / neutral / warm) and recommends the jewellery metals that suit them (yellow gold, rose gold, white gold, silver, platinum, mixed metals), plus jewellery styles (rings, earrings, necklaces, bracelets) and complementary gemstones.

**Claude Code:** read this whole file at the start of every session, then follow the phase plan in §14 and the working rules in §15. `CLAUDE.md` summarises §15 and points back here.

---

## 1. Honest limitations (read before building)

These shape the whole design. They are not optional caveats.

1. **Undertone from a phone photo is noisy.** Phone cameras apply auto white balance, HDR, skin smoothing, and beauty filters. "Natural light" at noon, at golden hour, and under clouds gives different colours. The same person can come out warm in one photo and cool in another.
2. **"Warm → gold, cool → silver" is a styling rule, not a science.** The UI must present results as style guidance, never as a measurement of the person.
3. **Skin tone ≠ race or ethnicity.** The app must never infer, label, or store race/ethnicity.
4. **A face photo is personal data, and can be biometric data.** Albania's Law No. 124/2024 "On Personal Data Protection" is aligned with GDPR and treats biometric data as a special (sensitive) category. EU users are covered by GDPR.

Design responses to these:
- **On-device analysis.** The photo never leaves the browser. No upload, no storage.
- **Hybrid scoring.** Photo analysis + a short questionnaire (vein colour, skin cast in daylight, gold vs silver look, white vs off-white). Combine them.
- **Confidence score + "neutral" outcome.** Show low confidence honestly, and allow "both work for you".
- **Photo quality gate.** Detect and warn on what can be measured: exposure, colour casts, face count and size, blur, head tilt. What can't be detected reliably (beauty filters, skin smoothing, sunglasses/tinted glasses) is covered by the guide screen instead; the app must not claim to detect it.
- **Optional white-reference calibration.** The user can hold a plain white sheet of paper in frame and tap it for white balance correction.

---

## 2. Product principles

1. **Privacy first.** All image processing is client-side (WebAssembly/WebGL via MediaPipe). Only numeric results (L\*, a\*, b\*, scores) may ever be sent to a server, and only for the optional AI explanation.
2. **Explain, don't decree.** Every recommendation shows *why* (e.g. "Your skin reads slightly warm and medium depth, so yellow and rose gold add warmth…").
3. **Inclusive by default.** Test across the full range of skin depths. Use the open-source Monk Skin Tone (MST) 10-shade scale for depth display, not Fitzpatrick.
4. **Mobile first.** Most users will use a phone camera.
5. **Fast.** The analysis result should be ready in under 3 s on a mid-range phone after the model loads (the scan sequence may show it later; "Skip animation" shows it at once, D-052).

---

## 3. Features by phase

### Phase 1: MVP (portfolio-ready)
- Landing page explaining how it works, with a privacy promise ("your photo never leaves your device").
- Photo input: file upload **and** live camera capture (`getUserMedia`), front camera default. Built in M7 (D-042): an explicit "Take a photo" button next to the upload, an oval face guide, live hints from a throttled check of a small frame in the worker, a camera switch when there are two, friendly errors with the upload as the fallback; every track stops right after capture.
- Lighting/photo guide screen (face a window, no flash, no filters, remove glasses, hair off face, no makeup on the cheeks if possible: blush and bronzer change their colour; D-025).
- Photo quality checks: exactly 1 face, face large enough, brightness range, colour cast detection, blur estimate.
- Optional white-paper calibration (tap a white region → white balance gains). Built in M7 (D-042) as a step after a usable analysis, before the photo is released, with a before/after preview, "Use these colours" and "Skip: no paper in my photo" (D-046).
- Skin sampling from cheeks + forehead via MediaPipe Face Landmarker.
- Colour analysis in CIELAB → depth (MST 1–10 approximation) + undertone score.
- 4-question undertone questionnaire (every question has a "not sure / doesn't apply" option), fused with the photo score.
- Results page:
  - Metal ranking (best → also good → use with care), with confidence.
  - Jewellery style suggestions per category (rings, earrings, necklaces, bracelets).
  - Gemstone palette.
  - Colour swatches of the user's sampled skin vs metal swatches.
- Downloadable/shareable **result card** image (no face on it by default), generated **in the browser**, never rendered on a server.
- English + Albanian (i18n).
- Fully responsive, accessible (WCAG 2.2 AA target).

### Phase 2: "Wow" features
- **Face-shape detection** (heuristic from landmark ratios) → earring and necklace shape advice.
- **Virtual try-on (AR):** overlay earrings/necklaces on the live camera feed using landmarks. Ear positions are approximated from face-contour landmarks, so label this as a preview.
- **Metal comparison view:** the user's photo side by side with gold vs silver colour tints near the jawline/neck.
- **AI stylist explanation:** a server route sends only the numeric results + questionnaire answers to the Claude API and returns a friendly, personalised paragraph. Never send the image.
- **Multi-photo averaging:** analyse 2–3 photos (different times/rooms) and average for stability.

### Phase 3: Business layer
- Product catalogue (JSON → database later) with affiliate links / partner jewellers.
- **B2B embeddable widget** for jewellery shops (script tag / iframe) that shows "metals that suit you" on their product pages.
- **Gift mode without a photo:** questionnaire-only flow ("buying for someone else"), so nobody's face is analysed without their consent.
- Optional accounts to save results (Supabase), with saved results containing numbers only.
- Clothing colour palette add-on (seasonal colour analysis), a natural upsell.

---

## 4. Tech stack & versions

> **Claude Code: versions below were checked in Nov 2026 and may have moved.** Before scaffolding, run `npm view <package> version` for every dependency, pin exact versions in `package.json`, and record them with the date in `docs/VERSIONS.md`. Never use `latest` or `*` in `package.json`. If a newer major exists than what's listed here, read its migration notes first and tell the user before adopting it.

| Layer | Choice | Version target | Notes |
|---|---|---|---|
| Runtime | Node.js | **24 LTS** (pin in `.nvmrc`) | Node 26 became LTS on 2026-10-28. Use 24 unless the deploy platform confirms 26 support. |
| Package manager | pnpm | latest stable (12.x) | Use `corepack enable pnpm`; pin via `packageManager` field. pnpm 12 reads its settings from `pnpm-workspace.yaml`, not `.npmrc`. |
| Framework | Next.js (App Router) | 16.x | TypeScript, `src/` dir, Turbopack. |
| UI library | React | 19.x | Whatever Next.js 16 requires. |
| Language | TypeScript | 5.x (latest supported by typescript-eslint) | `strict: true`, `noUncheckedIndexedAccess: true`. TS 6/7 exist but typescript-eslint 8.x doesn't support 7 yet; see `docs/DECISIONS.md`. |
| Styling | Tailwind CSS | 4.x | CSS-first config (`@theme`), no `tailwind.config.js` unless needed. Wired through `@tailwindcss/turbopack` (Next 16 template). |
| Components | shadcn/ui (+ Radix) | latest CLI | Copy-in components, accessible by default. |
| Animation | Motion (formerly Framer Motion) | latest | Respect `prefers-reduced-motion`. |
| Face landmarks | `@mediapipe/tasks-vision` (Face Landmarker) | pin exact version | **Self-host** the WASM files and `face_landmarker.task` model in `/public/models` (no CDN at runtime; better privacy + reliability). WASM is copied from the installed package; only the model is downloaded (see `models:fetch`, §17). |
| Colour math | Own module (`src/lib/color`) | n/a | sRGB → linear → XYZ (D65) → CIELAB. Optionally `culori` for cross-checking in tests. |
| Validation | Zod | latest | Validate questionnaire, API payloads, catalogue JSON. |
| State | Zustand | latest | Small store for the analysis flow. No Redux. |
| i18n | next-intl | latest | Locales: `en`, `sq`. Messages in `src/i18n/messages/`. Next.js 16 renamed `middleware.ts` to `proxy.ts`, so locale routing lives in `src/proxy.ts` (verify against the next-intl docs when wiring it up). |
| AI explanation (Phase 2) | Anthropic TypeScript SDK (`@anthropic-ai/sdk`) | latest | Server route only. Model: a small/fast Claude model (e.g. `claude-haiku-5-5`); check current model IDs at docs.claude.com before use. |
| Share card | Canvas API (client-side; chosen in M6c, D-040) | n/a | Generates PNG result cards **in the browser**. Not `next/og`: it renders on the server, which would send results off the device (§2.1) and doesn't work with a static export. |
| Unit tests | Vitest + Testing Library | latest | Colour math must have high coverage. |
| E2E tests | Playwright | latest | Uses synthetic fixture images (see §11). |
| Lint/format | ESLint (flat config) + Prettier, with `eslint-plugin-jsx-a11y` | latest | Decided (see `docs/DECISIONS.md`). `eslint-config-prettier` turns off rules that clash with Prettier. The `lint` script calls `eslint` directly (`next lint` was removed in Next.js 16). ESLint stays on 9.x until jsx-a11y supports 10. |
| Git hooks | Husky + lint-staged + commitlint | latest | Conventional Commits enforced. |
| CI | GitHub Actions | n/a | See §9. |
| Deploy | Vercel (default) or AWS (alt) | n/a | See §10. |
| Analytics | Vercel Analytics or Plausible | n/a | Cookieless, no PII. Never log images or colour values tied to an identity. |

---

## 5. Architecture

```
┌──────────────────────────── Browser (all image work here) ────────────────────────────┐
│                                                                                        │
│  Camera / Upload ──► Quality Gate ──► MediaPipe Face Landmarker (WASM, Web Worker)     │
│        │                                   │                                           │
│        │                     landmarks (478 pts)                                       │
│        ▼                                   ▼                                           │
│  [optional] White-paper calibration ──► Skin Sampler (cheeks + forehead polygons)      │
│                                            │                                           │
│                                   filtered skin pixels                                 │
│                                            ▼                                           │
│                               Colour Engine (sRGB → CIELAB)                            │
│                                            │                                           │
│                       L*, a*, b*, hue angle h°, ITA°, chroma C*                        │
│                                            ▼                                           │
│     Questionnaire ───────────────►  Score Fusion  ──► { depth, undertone, confidence } │
│                                            ▼                                           │
│                              Recommendation Engine (rules + JSON data)                 │
│                                            ▼                                           │
│                                   Results UI / Share card                              │
└────────────────────────────────────────────┬───────────────────────────────────────────┘
                                             │ numbers only (Phase 2, opt-in)
                                             ▼
                               Next.js Route Handler /api/explain
                                 (rate-limited, Zod-validated)
                                             │
                                             ▼
                                        Claude API
```

- MediaPipe runs in a **Web Worker** so the UI thread doesn't freeze. Since M6b-1 the worker does all pixel work (decode with EXIF orientation, downscale to a 1600 px long side, landmarks, quality gate, skin sampling) and returns numbers only; the page never reads the photo's pixels (D-038).
- The photo (File, object URL, bitmap, pixels) is released when the photo step ends: at once for a blocked or unreadable photo, otherwise when the optional white-paper step is used or skipped, another photo is chosen, or the user is anywhere but `/analyze` (M7, D-042); only the numeric result stays, in memory. Going from the photo step back to the main screen, or starting a new scan there, forgets that too (D-063). The worker also answers `preview` (a small camera frame → the codes behind a live hint) and `calibrate` (the held photo + a tapped point → the white patch and a calibrated summary); both return numbers only. For the scan panel (M7.5b, D-043) `analyse` also posts a `scan` message once exactly one face is found (the 478 landmark positions, the mesh lines from MediaPipe's tessellation and the clipped region outlines, as fractions of the photo) and adds `readings` to its result (per region the median colour, the kept-pixel count and up to 24 sampled colours; head yaw/pitch; background cast strength). They live in `src/store/scan.ts` (memory only) and are cleared in `clearPhoto`, together with the photo; they never reach saved results, the share card, storage, the console or the network. The page draws lines over the `<img>` on a canvas and still never reads pixels. Nothing goes to `localStorage` except optional numeric results if the user clicks "Remember this result".
- **Saved results** (M6c, D-040): key `tm-results`, a JSON array (newest first, at most `MAX_SAVED` = 20; a 21st save drops the oldest). Each entry is exactly `{ v: 1, id, savedAt (ISO), undertone, depth, mstApprox (1–10, from the depth's row), confidence (0–1), skin: { L, a, b }, answers (the four quiz enums, unanswered left out), notes (M4 note codes) }`, validated with a strict Zod schema on **every read** (`src/lib/saved`); invalid, corrupt or other-version entries are skipped and dropped on the next write. Nothing that could hold an image is accepted. Opening a saved result runs `recommend()` again from these numbers (`buildViewFromInput`), so it shows what the live result showed. Blocked or full storage: saving reports it and never throws.

---

## 6. Analysis algorithm spec

Implement in `src/lib/analysis/`. Every function must be **pure and unit-tested**. All thresholds go in `src/lib/analysis/config.ts` as named constants with comments, because they **will** need calibration.

### 6.1 Quality gate (`quality.ts`)
Return `{ ok: boolean, issues: QualityIssue[] }` (plus the raw metrics, for the debug view and calibration). `NO_FACE`/`MULTIPLE_FACES` are blocking; the rest are warnings. Issues:
- `NO_FACE`, `MULTIPLE_FACES`
- `FACE_TOO_SMALL` (face bbox < ~25% of image width)
- `TOO_DARK` / `TOO_BRIGHT`, judged on **exposure, not skin lightness**: the fraction of clipped pixels (near 0 or 255 in any channel) in the face region, plus the whole-image luminance histogram. **Never use the skin sample's mean L\* for this**: deep skin in good light has a naturally low L\* and must not be flagged as "too dark".
- `COLOR_CAST`, judged only on **near-neutral, well-exposed** non-face pixels (low chroma, mid L\*): the centre of their main cluster in the a\*b\* plane, so a red curtain or blue wall isn't read as a cast. If there are too few such pixels the check is skipped. Suggest calibration (D-023).
- `BLURRY` (variance of Laplacian of the central face area, resampled to a fixed width, below threshold)
- `HEAD_TILTED` (from the face transformation matrix: yaw beyond ±15°, pitch beyond ±20°; yaw was tightened from ±20° because turning shrinks the far cheek fast, D-023)

- `FOREHEAD_COVERED` / `CHEEK_COVERED`, added after sampling (`covered.ts`): a region that doesn't look like the same skin as the others (much darker, or far off in colour, or mostly non-skin pixels) is left out of the reading and reported. Regions are compared with each other, so the check doesn't depend on skin depth. A cheek redder than the forehead is never counted as covered. Limit: a bare hand of nearly the same colour can't be told apart (D-051).

Warnings can be overridden by the user ("analyse anyway"), and that lowers confidence.

Not detected, because there is no reliable signal: beauty filters, skin smoothing, sunglasses/tinted glasses. The guide screen covers these, and the UI must not claim to detect them.

### 6.2 Skin sampling (`sampler.ts`)
- Use Face Landmarker (IMAGE mode, `outputFacialTransformationMatrixes: true`), in `src/workers/landmarker.worker.ts`. The matrix arrives as column-major flat data; convert it with `src/lib/analysis/matrix.ts` (see `docs/DECISIONS.md` D-016).
- Build polygons for **left cheek, right cheek, forehead** from mesh landmarks. **Choose the indices from the official MediaPipe canonical face mesh map, and document the chosen indices in a comment with a link to the source.** Don't guess them.
- Exclude eyes, brows, lips, nostrils, and hairline. The forehead starts one mesh ring above the brows and stops part-way to the hairline (D-023).
- Cheeks sit on the apple of the cheek (below the cheekbone, beside the nose wing), compact and convex (D-024).
- Clip each polygon to the **visible** face outline (convex hull of all landmarks) moved inwards by a configurable margin (`FACE_OUTLINE_INSET_FRACTION`), so a turned head doesn't push a region onto hair or the face side (D-020, D-024).
- Rasterise polygons to a mask (nonzero winding rule; a polygon that crosses itself is reordered by angle first); collect pixels.
- Filtering:
  1. Drop pixels in the top 10% and bottom 10% of luminance (specular highlights, shadows).
  2. Drop pixels far from the region's median in Lab (ΔE > configurable threshold, ~15) to remove blemishes/hair.
  3. Require at least N valid pixels per region (e.g. 300) or flag low confidence.
- Per region compute the **median** Lab. Overall = weighted median (cheeks 0.4 each, forehead 0.2). Report the disagreement between left and right cheek (uneven lighting signal → lowers confidence), as ΔE and split into lightness and colour parts. If one cheek keeps under 40% of the other's pixels, leave it out (the larger cheek carries its weight) and flag it (lower confidence).

### 6.3 White balance (`whiteBalance.ts`)
- **Calibrated mode:** the user taps a white paper region → average linear RGB of a small patch → per-channel gains so the patch becomes neutral. Apply to skin pixels before conversion.
- **Uncalibrated mode:** no correction by default (gray-world correction distorts skin). Just detect casts and lower confidence.
- **Calibration step (M7, D-042):** after a usable analysis (passed, or warnings accepted with "Analyse anyway") `/analyze` shows "Correct the colours (optional)" while the photo is still held. The user taps the paper (or moves a marker with the arrow keys and presses Enter); the page sends the point, in fractions of the photo, to the worker, which prepares the photo as for the analysis, refuses a point inside the face outline (skin can pass the patch checks), measures the patch with `measureWhitePatch` (rejects too dark, clipped, or gains outside 0.5–2), refuses a point on the background around the head (the region of similar colour around it reaches the top and both side edges of the photo: an off-white wall passes the patch checks, D-046, `src/lib/analysis/paperRegion.ts`) and analyses again with the gains (`calibratePhoto`, `src/lib/analysis/calibration.ts`). The page shows the paper and the skin before and after, with "Undo, I didn't mean to tap". "Use these colours" (primary, disabled until a tap is accepted) keeps the calibrated summary (`calibrated: true`, so the photo cap is 1 and the overall 85% cap no longer applies, §6.6); "Skip: no paper in my photo" (outline, never changes place, style or label) keeps the first one. Both release the photo and go to the quiz.

### 6.4 Colour conversion (`src/lib/color/`)
- sRGB (0–255) → linear RGB (inverse gamma) → XYZ (D65, standard sRGB matrix) → CIELAB (D65 reference white).
- Derived values:
  - Chroma `C* = sqrt(a*² + b*²)`
  - Hue angle `h° = atan2(b*, a*)` in degrees. Higher = more yellow (warmer), lower = more red/pink (cooler).
  - Individual Typology Angle `ITA° = atan((L* − 50) / b*) × 180/π`, used for **depth**. **Guard against `b* ≈ 0`** (division by zero): if `b*` is below a configurable minimum (`ITA_MIN_B` in config), don't compute ITA; fall back to L\* for depth and lower confidence. Skin `b*` is normally clearly positive, so this mainly catches bad samples.
- Unit-test against known reference conversions (pure white, pure black, mid-grey, a few published sRGB↔Lab pairs). Cross-check with `culori` in tests.
- **Back to sRGB for display** (M6b-2, D-039): `labToSrgb` (CIELAB → XYZ → linear → sRGB, the exact inverse; the XYZ→RGB matrix is computed from the forward one, not copied rounded), `inSrgbGamut` and `rgbToHex` (clamps). Round-trip tested over 10,000 colours (error < 1e-9). Used for the skin swatch on the results page, which says that colours on screen are approximate.

### 6.5 Depth (`depth.ts`)
- Map ITA° (primary) and L\* (secondary) to: `very-light | light | medium | tan | deep | very-deep`, and approximate an MST 1–10 index for display. Keep the mapping table in config. **Label the MST value as approximate.**
- Implemented (M4, D-029): one depth angle, mostly from L\* (0.8 × atan((L\* − 50) / 15) + 0.2 × ITA), so b\* (the undertone signal) barely affects depth; L\* only when b\* is too small for ITA. One table maps that angle to the approximate MST index, and the label comes from the same row, so label and MST can never contradict. Label edges keep the classic ITA classes; the MST splits inside them are heuristic. The official MST swatch colours are kept for display only. Depth never feeds the undertone.

### 6.6 Undertone (`undertone.ts`)
- Photo undertone score `p` (−1 cool … +1 warm), from the hue angle relative to a configurable neutral centre: `p = cap × tanh(Δh / 20°)` with the signed, wrapped hue difference Δh from 55° (D-029). tanh rarely reaches the cap on real photos; the cap is 1 with white-paper calibration and 0.6 without, because camera white balance shifts hue. It uses hue only, never L\* or chroma, so depth can't shift it. Start with a neutral centre around the typical skin hue range and **calibrate with real test photos**. Document that initial values are heuristics.
- **Photo confidence** `photoConfidence ∈ [0, 1]` is computed **before fusion**, from photo evidence only: quality issues (and any "analyse anyway" overrides), valid pixel count, left/right cheek agreement (mainly the colour part of the difference), cheek imbalance, cheeks redder than the forehead, and whether calibration was used. It must not depend on the questionnaire. Implemented as a product of configured factors, each reported with its reason (D-028).
- **Region weights** (D-026): normally cheeks 0.4 + 0.4 and forehead 0.2. The forehead gets 0.5 when the cheeks look redder than the forehead (a relative test, so independent of depth; blush, bronzer and natural flushing all trigger it), when one cheek was dropped, or when the cheeks disagree in colour. This only shifts weight and lowers photo confidence; the UI never says "you're wearing makeup".
- Questionnaire. Each question has four answers. Cool → −1, warm → +1, neutral → 0, and **"not sure / doesn't apply" is skipped** (it is not counted as neutral):
  1. Veins on your inner wrist look… blue/purple (cool) · green/olive (warm) · a mix of both (neutral) · not sure / doesn't apply
  2. In daylight, does your skin look more… pink/rosy (cool) · golden/peachy (warm) · neither (neutral) · not sure / doesn't apply
  3. Which looks better next to your face… silver (cool) · gold (warm) · both (neutral) · not sure / doesn't apply
  4. Pure white vs off-white/cream clothing… pure white (cool) · cream (warm) · both (neutral) · not sure / doesn't apply
- Questionnaire score `q ∈ [−1, +1]` = mean of the **answered** questions; `answeredCount` = how many were answered (0–4). Quiz **consistency** = 1 − variance of the answered values (1 = all agree, 0 = an even cool/warm split). Contradictory answers pull the fused score towards neutral (× (1 − 0.5 × (1 − consistency))) and lower overall confidence below what the photo alone gives (D-029).
- A sun-reaction question (burn vs tan) was deliberately **not** used. It measures depth/phototype (essentially Fitzpatrick), not undertone, and would push deep skin towards "warm" and very light skin towards "cool".
- Fusion: `s = w_p·p + w_q·q`, with `w_p = 0.6·photoConfidence` and `w_q = 1 − w_p`. If `answeredCount = 0`, use `s = p`. All weights configurable.
- Classification uses explicit cut-points in config (initial values are heuristics, to be calibrated):

  | Fused score `s` | Label | Shown as |
  |---|---|---|
  | `s < −0.25` | `cool` | cool metals first |
  | `−0.25 ≤ s < −0.10` | `neutral-cool` | both families, cool slightly ahead |
  | `−0.10 ≤ s ≤ +0.10` | `neutral` | "both work for you" |
  | `+0.10 < s ≤ +0.25` | `neutral-warm` | both families, warm slightly ahead |
  | `s > +0.25` | `warm` | warm metals first |

- **Overall confidence** is computed **after fusion** = f(`photoConfidence`, `answeredCount`, quiz consistency, photo/questionnaire agreement); implemented as (0.6 × photo + 0.4 × answered/4 × consistency) × agreement factor × (1 − 0.25 × (1 − consistency)), capped at 85% without white-paper calibration (D-028, D-029). It is **stored as 0–1** (as in §7.3) and displayed as a percentage. If photo and questionnaire strongly disagree (configurable threshold), add a note and say so in the UI.

### 6.7 Face shape (Phase 2, `faceShape.ts`)
- Ratios from landmarks: face length / cheekbone width, jaw width / cheekbone width, forehead width / cheekbone width, jaw angle.
- Classes: `oval | round | square | heart | oblong | diamond`. Always return a confidence and show "best guess".

---

## 7. Recommendation engine

`src/lib/recommend/` is a **pure rules engine** over JSON data in `src/data/`. No AI is needed here. The rules are deterministic and testable.

### 7.1 Data files
Data files hold ids, numbers and **message keys only**; every text is in `src/i18n/messages/{en,sq}.json` (§13, D-030).
- `src/data/metals.json`: id, family (`warm` | `cool` | `mixed`), name key, swatch hex(es), undertone affinity scores `{ cool, neutral, warm }` (0–1), display order.
- `src/data/styles.json`: per category (rings, earrings, necklaces, bracelets): style items with tags (`delicate`, `statement`, `hoop`, `drop`, `stud`, `chain-length`, …) and optional depth and undertone filters (face shape in Phase 2); plus finish/contrast advice per depth.
- `src/data/gemstones.json`: gemstones with undertone affinity scores, like the metals.
- `src/data/copy/explanations.json`: explanation templates: which message keys explain each outcome (summary per undertone and for low confidence; metal reasons by relation and tier).

Validate all data files with Zod at build time (`pnpm validate:data`): one strict schema per file (`src/lib/recommend/schema.ts`), then cross-file checks (every referenced message key exists; every undertone × depth gets styles and gemstones).

Engine rules (`src/lib/recommend/`, thresholds in its `config.ts`, D-030):
- Below `LOW_CONFIDENCE_THRESHOLD` (0.5) no metal family is ranked over the other: both show as "best", with a "both can work" note that says how to get a clearer result.
- `neutral-warm` / `neutral-cool` lean one way but keep the other family at "good" or better.
- When a note says both families may work (`photoQuizDisagree`), no metal is "care": the tiers must never contradict the note (D-039, tested over every bucket and every quiz combination).
- In a balanced result (neutral or uncertain) each warm and cool metal has its own short reason (`balancedReasonKey` in `metals.json`) instead of one sentence repeated down the list (D-039).
- Depth only changes finish/contrast advice and delicate-vs-bold style items, never metal tiers or gemstones.

### 7.2 Default style rules (editable starting point)
These are common styling conventions, not science.

| Undertone | Best metals | Also good | Gemstones (examples) |
|---|---|---|---|
| Warm | Yellow gold, rose gold | Copper/brass tones, mixed metals | Citrine, amber, peridot, coral, garnet, turquoise |
| Cool | Silver, white gold, platinum | Rose gold (light), mixed metals | Sapphire, amethyst, emerald, aquamarine, ruby, pearl |
| Neutral | All metals; mixed metals shine | n/a | Most stones; jewel tones and pastels |

| Face shape (Phase 2) | Earrings that usually flatter |
|---|---|
| Oval | Almost anything |
| Round | Long drops, angular/geometric, linear |
| Square | Hoops, rounded/oval drops, soft curves |
| Heart | Teardrops, chandeliers wider at the bottom |
| Oblong | Studs, wide hoops, clusters |
| Diamond | Studs, teardrops, curved shapes |

Depth can add contrast advice (e.g. high-polish vs brushed finishes, delicate vs bold pieces). Keep these as data, not code.

### 7.3 Output type
```ts
type Recommendation = {
  undertone: 'cool' | 'neutral-cool' | 'neutral' | 'neutral-warm' | 'warm';
  depth: Depth;                // depth label
  mstApprox: number;           // 1–10
  confidence: number;          // 0–1
  summaryKey: string;          // message key: one-line explanation of the outcome
  finishKey: string;           // message key: finish/contrast advice for the depth
  metals: { id: string; tier: 'best' | 'good' | 'care'; reasonKey: string }[];
  styles: Record<Category, StyleSuggestion[]>;   // StyleSuggestion = { id, tags, labelKey }
  gemstones: string[];         // ids
  notes: string[];             // codes with messages at notes.<code>, e.g. "photoQuizDisagree"
};
```
`summaryKey`, `finishKey` and the `StyleSuggestion` shape were added in M5 (D-030).

---

## 8. Folder structure

```
.
├── .github/
│   ├── workflows/ci.yml
│   ├── workflows/pr-title.yml
│   ├── workflows/release.yml
│   ├── dependabot.yml
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── ISSUE_TEMPLATE/{bug.yml,feature.yml,config.yml}
├── docs/
│   ├── SPEC.md                # this build spec (source of truth for Claude Code)
│   ├── VERSIONS.md            # pinned versions + date checked
│   ├── DECISIONS.md           # ADR-style log of technical decisions
│   ├── CALIBRATION.md         # how thresholds were tuned, test results
│   ├── DESIGN.md              # visual design: tokens, contrast table, type, components (D-034)
│   ├── PRIVACY.md             # data flow + privacy notice source text
│   ├── ONBOARDING.md          # setup guide for a new developer (start here)
│   └── REPO_SETUP.md          # GitHub settings: protection, secrets, Dependabot, release-please, collaborators
├── public/models/<version>/   # self-hosted MediaPipe wasm + face_landmarker.task (gitignored; filled by models:fetch; D-038)
├── scripts/                   # fetch-models.ts (+ models.lock.json checksums), validate-data.ts, content-check.ts, render-apple-icon.ts
├── src/
│   ├── app/[locale]/          # pages: /, /analyze, /quiz, /results, /my-results, /about, /guide, /faq, /contact, /privacy (M8)
│   ├── app/api/explain/route.ts   # Phase 2
│   ├── components/            # UI: layout/ (header, footer, nav links, phone menu, language switch, flow step indicator), brand/ (logo, metal gradients), motion/ (LazyMotion root, Reveal, InViewReveal), ui/ (button styles; shadcn here when needed)
│   ├── app/dev/               # dev-only routes (`page.dev.tsx`): exist under `next dev` only, never in production builds
│   ├── features/landing/      # landing page sections: hero + face card (MeshScan, scan/ canvas: prototype A's story frame), light table, how it works, privacy promise (M7.5)
│   ├── features/content/      # /about, /guide, /faq, /contact: page shell, PageMeta (localised title), config (contact address, FAQ groups) (M6d)
│   ├── features/photo/        # PhotoPicker (upload + drop) and photo tips, shared by landing and /analyze
│   ├── features/analyze/      # photo step, quality report, white-paper step (CalibrationStep, M7), runAnalysis.ts (outside React); landmarkerClient.ts (worker wrapper); scan/ (the live scan panel, overlay and readings card, M7.5b)
│   ├── features/camera/       # CameraCapture: "Take a photo", live view, oval guide, live hints, capture (M7, D-042)
│   ├── features/results/      # results page (view, swatches, confidence ring, "start with a photo"), the guess comparison and the try-on board (M7.5d); AR try-on (Phase 2)
│   ├── features/guess/        # the optional undertone guess card on /analyze (M7.5d, D-044)
│   ├── features/pipeline/     # "How it works" as six step tabs over the mannequin illustration (/about, M7.5e; the landing story, M7.5f)
│   ├── features/share/        # share card: ShareCard.tsx (Story/Square, preview, Download, Share) and drawCard.ts (canvas painter) (M6c)
│   ├── features/saved/        # saved results: savedStore.ts (useSyncExternalStore over localStorage), "Remember this result", /my-results list, dialog (M6c)
│   ├── app/my-results/        # /my-results: saved results, #id= opens one (M6c)
│   ├── lib/color/             # colour math (pure)
│   ├── lib/analysis/          # quality, sampler, depth, undertone, fusion, pipeline (worker entry), config
│   ├── lib/recommend/         # rules engine (pure)
│   ├── lib/results/           # results view model: photo summary + answers → what the page shows (pure, D-039); buildViewFromInput rebuilds a saved result
│   ├── lib/saved/             # saved results: config, strict Zod schema, storage over a Storage-like object (pure, D-040)
│   ├── lib/share/             # share card: content, sizes, palette, layout → draw operations (pure, D-040)
│   ├── lib/content/           # unfinished-copy markers: findPlaceholders, used by content:check (pure, D-041)
│   ├── lib/guide/             # guide helpers: gemstone palettes from affinity, depth bands from the depth table (pure, D-041)
│   ├── lib/mannequin/         # the landing mannequin: seeded synthetic face, Delaunay mesh, reveal order (pure, M7.5, from prototype A)
│   ├── lib/scan/              # scan panel: stages and steps, timeline, mesh reveal, fit, readings, log lines, factor labels, a*b* plot, photo reading (pure, M7.5b, D-043)
│   ├── lib/landing/           # landing demos: illustrative tones, readings with the app's own rules, the plain tone sentence (pure, M7.5, D-043)
│   ├── lib/pipeline/          # the pipeline: steps, picture per step, the numbers its texts quote (from config); sample.ts reads the illustration on the server (pure, M7.5e, D-044)
│   ├── lib/faq/               # FAQ search: matching and highlighting, case and accents ignored (pure, M7.5e, D-044)
│   ├── lib/guess/             # the undertone guess: answers, comparison with the reading, positions on the cool → warm line (pure, M7.5d, D-044)
│   ├── lib/tryon/             # the try-on board: pieces, starting board, toggling, metal gradient stops (pure, M7.5d, D-044)
│   ├── lib/image/             # photo file checks: format sniffing (JPEG/PNG/WebP, HEIC detection), file and pixel size limits, analysis size (pure, D-035, D-055)
│   ├── lib/camera/            # camera constraints, error classes, live-hint rules and pacing, the preview-frame check (pure, M7, D-042)
│   ├── lib/models/            # versioned URLs of the self-hosted MediaPipe files, cache lifetime (D-038)
│   ├── workers/landmarker.worker.ts   # + landmarker.protocol.ts (message types)
│   ├── data/                  # metals/styles/gemstones/copy JSON
│   ├── i18n/                  # next-intl config + messages/en.json, messages/sq.json
│   ├── store/                 # zustand stores: flow (photo, in memory), analysis (numbers only), scan (scan panel numbers, cleared with the photo; M7.5b), quiz (answers and the undertone guess; M7.5d), locale
│   └── proxy.ts               # next-intl locale routing (Next.js 16 name for middleware.ts)
├── tests/
│   ├── unit/
│   ├── e2e/
│   ├── perf/                  # report-only checks, local only (`pnpm perf:scan`; never in CI)
│   └── fixtures/              # synthetic + openly licensed test images, listed in SOURCES.md (see §11)
├── CLAUDE.md                  # short summary of §15 for Claude Code; points to this spec
├── AGENTS.md                  # added by Next.js: points agents to node_modules/next/dist/docs/
├── CHANGELOG.md               # managed by release-please
├── release-please-config.json
├── .release-please-manifest.json
├── .nvmrc
├── .env.example
└── README.md                  # public project overview (for visitors), not the spec
```

---

## 9. GitHub setup, versioning & workflow

### 9.1 One-time setup

**Account and visibility.** The repo lives on the developer's own GitHub account, `FabianHaxhiaj22` (`https://github.com/FabianHaxhiaj22/tonematch`). It is **public** (portfolio project, and branch protection and secret scanning are free on public repos) but has **no open-source licence**: all rights reserved. There is no `LICENSE` file, and `package.json` has `"private": true` and `"license": "UNLICENSED"`. See `docs/DECISIONS.md`. **Every repo setting (branch protection, secrets, Dependabot, security features, release-please) is documented in `docs/REPO_SETUP.md`**; keep it in sync whenever a setting changes.

**Developers.** The owner (`FabianHaxhiaj22`, admin) and collaborators with the **write** role (currently `tolaerdiona-commits`) work through branches and PRs; branch protection applies to everyone, admins included. New developers: start with `docs/ONBOARDING.md`. Collaborators and roles are recorded in `docs/REPO_SETUP.md`.

**Rules for Claude Code:**
- **Never change the global git config.** Set `user.name` and `user.email` for this repo only (`git config --local`), using the **developer's own** GitHub noreply address (`<id>+<login>@users.noreply.github.com`).
- **Before any command that touches GitHub**, run `gh auth status` and `gh api user --jq .login`. The active account must be **the developer working on this machine**, and one of the authors listed in §18. If it isn't, stop and tell the user to run `gh auth switch --hostname github.com --user <their-login>` (or `gh auth login`). Never act on GitHub with someone else's account.
- **Repo settings** (branch protection, secrets, collaborators, merge and security settings) are changed only from the **owner's** account, and only when the owner asks. Record every change in `docs/REPO_SETUP.md`.
- **Show the user the repo URL and `git remote -v` before the first push**, so they can check the owner.
- **Never write tokens or credentials into any file in the repo.** Secrets are entered by the user, in GitHub's UI or at `gh secret set`'s interactive prompt.

**Setup commands** (GitHub login, repo-local identity with the developer's noreply address, install, model fetch) are in `docs/ONBOARDING.md` §2–§5. How the repo itself was created and configured, with the exact `gh api` calls, is in `docs/REPO_SETUP.md`.

Repo settings, applied by Claude Code via `gh api` from the owner's account after checking `gh api repos/FabianHaxhiaj22/tonematch --jq .permissions.admin` is true; each one is recorded in `docs/REPO_SETUP.md`:
- **Merge settings:** squash-merge only, delete branches after merge.
- **Branch protection on `main`:** require PR, require CI and PR-title checks to pass, no force-push, no deletion, linear history.
- Enable **Dependabot alerts + security updates**, **secret scanning** and **push protection**.
- **`RELEASE_PLEASE_TOKEN`** (see §9.4): a fine-grained PAT created by the owner, limited to this repo only, with the minimum permissions (Contents, Issues and Pull requests: read & write; Metadata: read). The user adds it as a repo secret.
- Add repo secret `ANTHROPIC_API_KEY` only when Phase 2 starts (and in Vercel env vars, not in code).

### 9.2 Branching
- `main` is always deployable.
- Feature branches: `feat/<short-name>`, `fix/<short-name>`, `chore/<short-name>`, `docs/<short-name>`.
- One feature = one branch = one PR. Squash-merge.

### 9.3 Commits (Conventional Commits, enforced by commitlint)
`feat: add white-paper calibration` · `fix: cheek mask excluding too many pixels` · `test: add Lab conversion fixtures` · `docs: update calibration results` · `chore(deps): bump next`

**Co-authored work** (rule since 2026-11-22, D-032; replaces the 2026-11-13 "shared PRs only" rule): we work on everything together, so **every commit and every squash merge** ends with a `Co-authored-by:` trailer for the **other** author (§18). No exceptions: features, fixes, docs, chores, Dependabot follow-ups and release PRs included.
- Commits made by Fabian (on his machine) end with `Co-authored-by: Erdiona Tola <353759092+tolaerdiona-commits@users.noreply.github.com>`.
- Commits made by Erdiona (on her machine) end with `Co-authored-by: Fabian Haxhiaj <187953086+FabianHaxhiaj22@users.noreply.github.com>`.
- **Merging a PR:** always pass the trailer for the other author in the squash message body, e.g. `gh pr merge <number> --squash --body "Co-authored-by: …"`.
- **Merging a bot PR** (Dependabot, release-please): the squash body carries **both** trailers, Fabian's and Erdiona's, since the bot is the author:
  ```
  Co-authored-by: Fabian Haxhiaj <187953086+FabianHaxhiaj22@users.noreply.github.com>
  Co-authored-by: Erdiona Tola <353759092+tolaerdiona-commits@users.noreply.github.com>
  ```

Nobody credits themselves, with one deliberate exception: release-please opens its PRs with the owner's token, so GitHub records Fabian as the squash author there, and the both-trailers rule still applies. Commits made by bots on their own branches need no trailer (they are squashed). **No AI co-author trailers** or "Generated with" lines in commits or PR descriptions: the shared `.claude/settings.json` turns Claude Code's attribution off (D-031). **Never rewrite existing history** to add or remove trailers. How-to: `docs/ONBOARDING.md`.

**One-time exception (2026-11-19, agreed by both authors):** `main` and the `v0.1.0` tag were rewritten once to remove AI co-author trailers, self-credit trailers and personal email addresses (D-031). File contents and dates are unchanged. The never-rewrite rule stays in force.

### 9.4 Versioning & releases
- **SemVer.** `0.x` until the MVP ships, `1.0.0` at the public MVP launch.
- **release-please** GitHub Action reads Conventional Commits, opens a release PR, bumps `package.json`, updates `CHANGELOG.md`, and creates a git tag + GitHub Release on merge.
- release-please runs with the `RELEASE_PLEASE_TOKEN` secret, not the default `GITHUB_TOKEN`. PRs opened with `GITHUB_TOKEN` don't trigger other workflows, so the release PR would never get the CI checks that branch protection requires.
- Because PRs are squash-merged, the **PR title** becomes the commit message on `main`. PR titles are therefore checked as Conventional Commits in CI (§9.5); commitlint in Husky only covers local commits.

### 9.5 CI (`.github/workflows/ci.yml`), on every PR and push to main
1. Checkout → setup Node from `.nvmrc` → pnpm install with cache (frozen lockfile)
2. `pnpm lint` → `pnpm typecheck` → `pnpm validate:data`
3. `pnpm test` (Vitest, with coverage; fail if `src/lib/**` coverage < 90%)
4. `pnpm build`
5. Playwright e2e against the built app (Chromium; add WebKit for mobile Safari later)
6. Upload Playwright report as artifact on failure

Separately, `.github/workflows/pr-title.yml` runs on every PR (opened, edited, synchronised) and fails if the PR title is not a valid Conventional Commit.

### 9.6 Dependabot
Weekly npm + GitHub Actions updates, grouped (minor/patch together), separate PRs for majors and for `@mediapipe/tasks-vision` (it needs new model checksums).

---

## 10. Deployment

### Option A: Vercel (default, fastest)
- Import the GitHub repo in Vercel → automatic **preview deploy per PR** + production deploy on `main`.
- Set Node version to match `.nvmrc` in project settings.
- Set `ENABLE_EXPERIMENTAL_COREPACK=1` so pnpm comes from `packageManager`. Full steps: `docs/DEPLOY.md`.
- Env vars in the Vercel dashboard.

### Option B: AWS (more cloud-portfolio value)
- Since analysis is client-side, almost everything is static. Two paths:
  - **AWS Amplify Hosting** (supports Next.js SSR), connected to GitHub, or
  - **Static export** (`output: 'export'`) to **S3 + CloudFront**, with the `/api/explain` endpoint as a **Lambda Function URL or API Gateway + Lambda**, infra defined with **AWS CDK (TypeScript)** or Terraform in `/infra`.
- Include budget alarms, CloudFront security headers policy, and OIDC GitHub → AWS deploy role (no long-lived keys).
- Claude Code: only do Option B if the user asks; document it in `docs/DECISIONS.md`.

---

## 11. Testing strategy

- **Unit (Vitest):** colour conversions, ITA/hue, depth mapping, undertone fusion, confidence, rules engine. Table-driven tests.
- **Synthetic fixtures:** do **not** scrape real faces from the internet. Generate test images programmatically (solid skin-coloured patches with known Lab values, gradients, colour-cast versions). For the landmark pipeline, use **openly licensed** face images only (check licence, record source in `tests/fixtures/SOURCES.md`) or images the user provides with consent.
- **Calibration set (manual, outside CI):** the user collects consenting volunteers' results (photo stays on device; only record numbers + self-reported undertone) to tune thresholds. Log results in `docs/CALIBRATION.md`.
- **E2E (Playwright):** upload fixture → quiz → results; camera permission denied path; quality-gate warnings; locale switch; share card download.
- **Accessibility:** `@axe-core/playwright` on every page.
- **Performance:** Lighthouse CI budget (LCP < 2.5 s on landing, model lazy-loaded only on `/analyze`). Frame times on `/analyze` while the scan panel plays, with 4× CPU throttling: `pnpm perf:scan`, **report only** (prints median / p95, never fails, not in CI: a timing gate would flake on shared runners, cf. R-008).

---

## 12. Security, privacy & legal

- **No image upload.** Enforce with a Content Security Policy (`connect-src 'self'` plus only the APIs actually used); the worker and model are same-origin.
- Strip nothing because nothing is uploaded. Still, never write image data to logs, analytics, or storage.
- `/api/explain` (Phase 2): Zod-validate the payload (numbers + enums only, reject anything else), rate-limit per IP, cap tokens, timeout, no logging of payloads.
- Secrets only in env vars; `.env.example` lists names without values; `.env*` in `.gitignore`.
- Security headers: CSP, `Referrer-Policy`, `Permissions-Policy`, `X-Content-Type-Options`, HSTS.
- `Permissions-Policy` sets `camera=(self)` **site-wide** (this still blocks third-party frames), and turns off unused features (microphone, geolocation, etc.). Don't restrict the camera per route: App Router navigations don't reload the document, so a stricter policy from the landing page would still apply on `/analyze` and block the camera. Only the `/analyze` code ever requests the camera.
- **Privacy notice page** (`/privacy`, en + sq) explaining on-device processing in plain language. Reference Albania Law No. 124/2024 and GDPR. If accounts or saved results are added (Phase 3), add consent, data export, and deletion. **Have the final privacy text reviewed by someone qualified before a public launch.** Claude Code must not present generated legal text as legal advice.
- Camera consent: explicit button, clear explanation, works fully without the camera (upload path). M7 (D-042): video only, never audio; the camera starts only from the button (the user gesture iOS Safari needs) and every track stops right after capture, on "Close the camera", when the camera component unmounts (leaving or hiding the page), on `pagehide`, when the tab is hidden and on any error. Preview frames for the live hints (320 px, at most every 0.8 s) go to the worker, are closed after each check, and only codes and numbers come back. The `Permissions-Policy` and CSP headers are sent with every response (D-057).
- Disclaimer on results: "Style guidance based on colour analysis. Lighting and cameras affect results." Since M6b-2 it is part of the site footer's note on every page ("Style guidance based on colour analysis, not a measurement. Lighting and cameras affect results."), so the results page doesn't repeat it (D-039).

---

## 13. UX, accessibility & i18n

- Flow: Landing → Guide → Capture/Upload → (Calibrate?) → Quiz (4 taps) → Results → Share.
- Share card and saved results (M6c, D-040): "Share your result" on the results page offers a Story (1080 × 1920) or Square (1080 × 1080) PNG in the page's language, light Atelier palette only, with no face and no MST value; the preview has alt text, Share appears only when `navigator.canShare({ files })` is true. "Remember this result" is opt-in (nothing is written before the click); `/my-results` (footer link "My results") lists saved results with Open and Delete (announced in an `aria-live` region, focus moves to the next row) and Delete all behind a native modal `<dialog>` (focus kept inside, Escape cancels, Cancel focused first).
- Progress indicator across steps (Photo · Refine · Result on /analyze, /quiz, /results; earlier steps are links back, D-039; the second step was "Questions" until M7.5, D-043); every step skippable back.
- Results are visual: skin swatch next to metal swatches; tier badges; short reasons.
- All text in `src/i18n/messages/en.json` and `src/i18n/messages/sq.json`. No hard-coded strings. Albanian copy should be reviewed by a native speaker (the user).
- Albanian style rules (owners, 2026-12-01): jewellery is worn with "mbaj / mbajtur", not "vesh / veshur" (clothes keep "vesh"); what suits you "të rri / të rrinë mirë"; "dritën e ditës", not "dritë dite"; skipped is "anashkalo / e anashkaluar"; a browser tab is "faqe", not "skedë"; never "mat / matje" for what the app does, except "jo matje shkencore"; confidence is "besueshmëria"; "jo fotoja (jote)", never "kurrë fotoja"; never "i pasur" for a colour; no race or ethnicity, and makeup only in the photo tips and `faq.items.makeup.*`.
- WCAG 2.2 AA: contrast, focus states, keyboard nav, alt text, `aria-live` for analysis status, reduced motion.
- Phones (D-062): the landing button, the camera view with its capture button, and each quiz question with its answers fit on one screen; scrolling past a slider never changes it.
- Theme: light only (D-048). The page is white whatever the system prefers; there is no theme switch and no theme preference is stored.
- Aesthetic (D-048, approved 2026-12-20; `docs/DESIGN.md`): white ground, ink as the only accent, square corners, no UI shadows, Libre Caslon Text + Hanken Grotesk; the jewellery and the skin are the only colour. `globals.css` tokens are contrast-tested. It replaces "Atelier" (D-034) and the M7.5 radius, shadow and dark-theme rules.
- Plain tone wording (M7.5, D-043): wherever a tone is described, name it plainly, e.g. "Warm undertone · Medium skin → yellow gold & rose gold suit you best", never "this tone reads…".
- Landing (M7.5, rev. 3): the hero pairs the promise and upload with prototype A's face card, kept exactly as the owners chose it: an abstract mannequin with closed eyes in an arched frame, a gold mesh drawing in behind a scan line, a counter to 478 and "478 points map your face" (a canvas; it plays once when in view, and is drawn finished with reduced motion). The second section is the light table: two sliders recolour a skin-coloured surface, the metal spheres that suit it rise into the light, and the full ranking reorders. No ring artwork on the landing. Both demos are illustrations; a real result comes from the user's photo and quiz.
- Photo guide: shown as "Tips for a good photo" next to the upload (landing and `/analyze`) rather than a separate screen before it (D-034); the guide page repeats the tips. M7 adds one tip: hold a plain sheet of white paper next to your face.
- Camera (M7, D-042): "Use your camera" under the upload on `/analyze` (not on the landing page). Live view mirrored for front cameras, an oval face guide, one live hint at a time (fit your face in the oval · only one face · move closer · move back · centre your face · too dark · too bright · face the window · look straight · looks good), steadied over two checks so it doesn't flicker; capture, switch camera (two or more cameras) and close. Errors (blocked, no camera, in use, not supported) say what to do and point to the upload.
- Scan panel (M7.5b, D-043): while `/analyze` analyses the photo, prototype B's panel on the night surface: the steps (real worker stages: preparing, loading the tool on a first visit, finding the face, checking, sampling, reading) with a live log from real numbers; the user's photo with the face mesh drawing in and the three sampled regions lighting up; the region colours, an a\*b\* plot of the sampled colours with the neutral hue line, the photo-only undertone dial, the approximate MST position with the credit, and what lowers the photo confidence. Each step lasts at least a minimum (7.4 s in all on the first scan of a visit, 3 s after that or with reduced motion; `src/lib/scan/config.ts`, D-052); "Skip animation" jumps to the end. With reduced motion the steps still advance but nothing tweens. A blocked photo goes straight to its report (the photo is released at once). A scan still running after 60 s (`SCAN_STALLED_MS`) keeps running and also says so, with "Try again" and "Choose another photo"; either one stops the worker first (D-059). Leaving /analyze at any point cancels a running scan and releases the photo and the scan data; late results are thrown away (D-061). The photo step, the scan, the warnings, the white-paper step and the refine step share one split layout (D-052): a stage on the left (upload frame, photo, then sampled skin colour), words and controls on the right. After the scan, while the photo is held, it stays on the stage and the readings sit beside it, re-settling on the calibrated numbers.
- Guess, then reveal (M7.5d, D-044): before the photo is chosen, an optional card asks "Just for fun: what do you think your undertone is?" (Cool, Neutral, Warm, Not sure). It's asked there because the scan panel and the refine step show a reading later. On `/results` (live result only) "Your guess and the reading" shows both on one cool → warm line with a plain sentence (they agree, are one step apart, point different ways; nothing to compare when the reading is uncertain). Just for fun: it never changes the result, is kept in memory only, cleared by Start again, and is never saved, sent or shared. No points, badges or streaks.
- Try-on board (M7.5d, D-044): on `/results` (and saved results) after the metals, the overall skin colour as a large surface; the tray's toggle buttons place up to three metals (each with its tier) or gemstones (set in the top metal) on it side by side, the oldest leaving first. Drawn from `skinHex` and the data swatches only, never the photo; a polite status line says what's on the board.
- White-paper step (M7): see §6.3. Keyboard: the photo is one button; arrow keys move the marker by 4%, Enter or Space checks it. Rejections are friendly ("That's your face", the wall behind you, too dark, glare, not paper). The results page says "Colours corrected with the white paper you tapped." under the confidence only when "Use these colours" was pressed.
- Content pages (M6d, D-041): `/about` (who we are, why, how it works, privacy first, how we build it; roles, bios, links and photos are the owners' own, D-053), `/guide` "Metals & undertones" (undertone and its limits, depth and MST with the CC BY credit, every metal and gemstone from the data, how to read a result, photo tips), `/faq` (native `<details>`, grouped under h2 headings; one answer open at a time, except while searching, D-054) and `/contact` (the project's `mailto:` link and a link to GitHub's new-issue page: no form, no third-party script). No reviews or testimonials.
- About and FAQ rework (M7.5e, D-044): `/about` shows "How it works" as six step tabs (your photo → face points → cheek and forehead areas → colour numbers → undertone and depth → recommendations). Each step has two sentences, a picture on the abstract mannequin (labelled "Illustration"; the colour numbers, reading and metals it shows are the app's own rules applied to the landing face card's illustrative colour) and an "Under the hood" disclosure whose numbers come from the analysis config. "Why we built it" and "How we build it" (how features are planned and reviewed, with the stack; no tool named, owners 2026-12-12) sit side by side; privacy is two sentences linking to the FAQ. `/faq` answers are one or two sentences, each question a rounded card; a search box filters questions and answers (case and accents ignored), opens and marks the matches and says how many in a polite status line. Every answer stays in the server HTML.
- Navigation (M6d): the header links Guide · About · FAQ (`aria-current="page"` on the current one); below 768 px they move into a Menu button (`aria-expanded`, Escape closes and returns focus, closes on a link, a tap outside, focus leaving or any route change). The footer links About · Guide · FAQ · Contact · My results; Privacy joins in M8. The landing page's "How it works" links to `/guide`.
- Page titles and descriptions come from the message files (`meta.*`): English in the server metadata until M8's locale routing, switched in the browser by `<PageMeta>` when the language changes (D-041).
- Unfinished copy is written between white square brackets (U+27E6 … U+27E7) and listed by `pnpm content:check` (§14, M9 checklist).

---

## 14. Build plan (phases & milestones)

Claude Code works through these in order. Each milestone = its own branch + PR + green CI.

| # | Milestone | Done when |
|---|---|---|
| M0 | Repo + tooling | Scaffold, pinned versions, lint/format/hooks, CI green, CLAUDE.md, docs/ stubs, pushed to GitHub with branch protection |
| M1 | Colour engine | `src/lib/color` + tests ≥ 90% coverage |
| M2 | Landmarker in worker | Face detected from an uploaded image; debug overlay of landmarks and sampled regions (dev-only route) |
| M3 | Sampling + quality gate | Region medians, filters, quality issues surfaced in UI |
| M4 | Undertone/depth + quiz + fusion | Scores + confidence; unit tested |
| M5 | Recommendation engine + data | JSON data validated; rules tested |
| M6 | Results UI + share card | Polished results page, PNG card |
| M7 ✅ | Camera capture + calibration | Live camera, white-paper tap calibration (D-042) |
| M7.5 | "Wow" pass | One design system (radius, shadow, motion tokens) on every page; landing face card + light table; live scan panel; visual refine quiz; results summary boxes + gemstones (D-043) |
| M8 | i18n, a11y, privacy page, SEO | Albanian + English, axe clean, metadata/OG tags |
| M9 | Deploy + v1.0.0 | Production on Vercel (or AWS), release-please tag |
| P2 | Face shape, try-on, AI explanation, multi-photo | Each as its own milestone |
| P3 | Catalogue, affiliate, widget, gift mode, accounts | Each as its own milestone |

**M6 plan** (agreed by the owners 2026-11-28; first split in D-034). One PR per row, in this order; screenshots of the new screens go to the owners **before** each PR is opened. Release **0.3.0** after M6d.

| PR | Branch | Scope |
|---|---|---|
| M6a ✅ | `feat/m6a-…` | Design tokens, typography, layout shell, landing page with photo upload, `/analyze` photo preview (D-034); theme switch (D-037). |
| M6b-1 ✅ | `feat/m6b1-analysis` | On `/analyze`: prepare the image (**EXIF orientation applied, downscaled to a 1600 px long side**, D-035), detect landmarks in the worker, quality checks, skin sampling. **The photo is released after analysis**: only numbers remain, and going back to `/analyze` shows "Your photo was analysed and removed" + "Choose another photo". Quality report: blocking issues → "Choose another photo"; warnings → "Analyse anyway" (lowers confidence) or "Choose another photo". The worker and model load **only on `/analyze` after a photo is chosen** (e2e: `/`, `/quiz`, `/results` never request `/models/*`). Versioned model path with long immutable caching. Status messages ("one-time download of about 8 MB", "Finding your face", "Checking the photo"), plus a slow-connection note after `SLOW_LOAD_MS`. Motion (lazy-loaded features, `prefers-reduced-motion` respected): fades and gentle rise-ins only. Unit + e2e tests: EXIF-rotated, darkened and no-face fixtures; every request same-origin; photo gone after analysis. |
| M6b-2 ✅ | `feat/m6b2-results` | Quiz restyled in Atelier with a step indicator. Results page from the mockup: profile, skin swatch (via `labToSrgb`), confidence, summary, metal tiers with reasons, styles in gold-bordered cards, finish advice, gemstones, notes, disclaimer. "Start with a photo" when there is no analysis. Full-flow e2e with real MediaPipe. Low confidence leads with "Both can work"; the MST strip carries the official CC BY 4.0 credit (D-039). |
| M6c ✅ | `feat/m6c-share` | Share card (canvas, in the browser, no face, en/sq, Download + Share). Opt-in "Remember this result" (numbers only, at most 20, Zod-validated on read) with a `/my-results` page (open, delete one, delete all). Static-export check reported in D-040. |
| M6d ✅ | `feat/m6d-content` | `/about`, `/guide` (metals and undertones), `/faq`, `/contact` (mailto placeholder); header/footer navigation and a mobile menu; localised page titles; sections fade in on scroll (D-041). Unfinished copy is marked `⟦…⟧` and `pnpm content:check` lists it. No reviews or testimonials. |

**M7.5 plan** (approved by the owners 2026-12-02, D-043; PR 4 widened and split on 2026-12-12, D-044). One PR per row, in this order. Before each PR is opened the owners get screenshots (phone + desktop, light + dark, EN + SQ; never a real person's face or reading, only the mannequin, a non-person image or the consented sample photo) and the Albanian table; nothing is merged without their approval. Release **0.5.0** after M7.5g.

| PR | Branch | Scope |
|---|---|---|
| M7.5a | `feat/m75a-tokens-landing` | Tokens in `globals.css` + `motion/config.ts` (radius 16 / 10 px, card and raised shadows, durations, easings, night surface); rounded corners on every page. Landing: prototype A's face card as the hero (`src/lib/mannequin`, canvas), the light table as the second section (depth and undertone sliders; the metal spheres rise into the light; the full ranking reorders; the plain tone sentence), how-it-works and privacy restyled as cards. `src/lib/landing`. |
| M7.5b | `feat/m75b-scan` | The live scan panel on `/analyze`: steps + live log from real worker stages, the mesh drawing in over the user's own photo, sampled-colour plot, undertone dial, MST position, confidence factors, Skip. A numbers-only `scan` message from the worker; landmarks kept in memory only and cleared with the photo (D-043). `src/lib/scan`. PRIVACY.md paragraph for the owners' approval. |
| M7.5c | `feat/m75c-refine-results` | Refine (the quiz; step renamed from "Questions"): 2×2 visual answer cards, pearls on a chain, a "Reading now" pendant; no auto-advance. Results: three rounded summary boxes (undertone dial, confidence ring, depth with the MST credit), the gemstones as in prototype C, every existing section restyled; plain tone wording on the results heading and the share card. |
| M7.5d | `feat/m75d-results-extras` | **Guess, then reveal:** an optional "what do you think your undertone is?" card on `/analyze` before the photo (blind: the scan panel and refine step show a reading later), shown next to the reading on `/results` (`src/lib/guess`; memory only, never saved). **Try-on board** on `/results`: the overall skin colour as a large surface with up to three metals or gemstones side by side (`src/lib/tryon`; skin hex and data swatches only). |
| M7.5e | `feat/m75e-about-faq` | `/about`: a six-step interactive "How it works" pipeline (photo → face points → areas → colour numbers → undertone and depth → recommendations; each step two sentences, a small visual and an "Under the hood" line), placeholders kept, privacy cut to two sentences. `/faq`: grouped accordions, one- or two-sentence answers, a search box. |
| M7.5f | `feat/m75f-landing-demo` | Landing: hero (with the guess card) → "See it on a sample photo" (the real scan panel and result on the owners' consented sample photo with its owner's real quiz answers, labelled as a sample; the model loads only on click; never saved or shared) → a scroll story reusing the pipeline → privacy promise → call to action. The light table moves to `/guide`. |
| M7.5g | `feat/m75g-polish-release` | `/guide`, `/contact`, `/my-results` lightly reworked (cards, scroll motion, plain wording on saved rows); header, footer and menu; final axe / 360 px / reduced-motion pass, Lighthouse and a frame-time check; README; M7.5 ✅. |

**Redesign** (approved 2026-12-20, D-048; plan: `docs/PLAN.md`). Four PRs, merged in order, each shown to the owners before the next starts: 1 tokens, fonts, nav and shell · 2 landing · 3 photo step and result · 4 guide, FAQ and about (with the mobile and performance checks). It replaces the open M7.5 rows.

**Later candidates (not in M7.5; each its own milestone; the owners decide):**
- **AI stylist note** (Phase 2 "AI stylist explanation"): `claude-haiku-5-5`, numbers and enums only, an opt-in button, a Zod-validated and rate-limited `/api/explain` route on Vercel, and a hard monthly spend limit. About $0.0002–0.0003 per note, about $2–3 per 10,000, at 2026-12-01 prices. Privacy text by the owners.
- **AR earring try-on** (Phase 2 "Virtual try-on"): live camera, on device, ear positions estimated from face-contour landmarks, labelled "Preview: positions are approximate". $0 to run, about 5–8 days.
- Plans and costs: `PLAN-optional-features.md`, beside the M7.5 prototypes.

Standing decisions for M6: the contact address is `tonematch.eu@gmail.com` (D-054). New Albanian strings start as `needs-native-review` (D-028). Every commit and every squash merge carries the other author's `Co-authored-by:` trailer, with no AI trailers (§9.3).

**M9 release checklist** (before tagging v1.0.0; each item ticked in the release PR):
- [ ] `pnpm content:check --strict` passes: no `⟦…⟧` placeholder is left (none is left since D-054).
- [ ] Every `src/i18n/review/sq.json` entry is `reviewed`.
- [ ] The privacy text (`/privacy`, M8) has been reviewed by someone qualified (§12).
- [ ] Real-phone testing on Vercel preview deployments (open since M7, D-042; the camera was tested by the owners on a laptop on 2026-12-01): the camera on iOS Safari and Android Chrome (permission prompt, inline playback, rotating the phone, front and back camera, the live hints, capture and the white-paper step), and the HEIC checks below.

**Phone testing must cover HEIC** (D-035; moved from M7 to the Vercel-preview phone tests in the M9 checklist above): how iOS Safari delivers photos from the Photos library vs the Files app (JPEG or HEIC), and Android/desktop drag and drop. Until then HEIC gets a friendly "choose a JPG or PNG" message.

---

## 15. Working rules for Claude Code

1. **Read this spec (`docs/SPEC.md`) first** every session. Keep `CLAUDE.md` short and in sync.
2. **Plan before coding:** for each milestone, write a short plan (files to touch, tests to add) and show it to the user before starting large changes.
3. **Small PRs.** One milestone or sub-feature per branch. Conventional Commit messages. Never push directly to `main` after M0.
4. **Tests with every feature.** Pure logic in `src/lib` must be tested. Don't mark a milestone done with failing or skipped tests.
5. **Verify, don't assume:** check package versions with `npm view`, read official docs for MediaPipe/Next.js/Tailwind APIs when unsure, and say when something is a guess.
6. **No secrets in code or commits.** No real face images in the repo without documented licence/consent.
7. **Never send or store images server-side.** If a feature seems to need it, stop and ask the user.
8. **Thresholds live in config** with comments; never magic numbers in logic. Each module owns its config (`src/lib/analysis/config.ts`, `src/lib/recommend/config.ts`, …).
9. **Record decisions** in `docs/DECISIONS.md` (date, decision, why, alternatives).
10. **After each milestone:** run lint, typecheck, tests, build; update this spec, the public `README.md` and `docs/` if behaviour changed; summarise what changed and what's next.
11. **Ask the user** before: adding a paid service, changing the stack, adding a database, or anything touching privacy/legal.
12. **Co-authored work:** every commit and every squash merge ends with a `Co-authored-by:` trailer for the other author (§9.3, D-032): no exceptions, and no AI co-author trailers. Never rewrite history (one-time exception on 2026-11-19: D-031).
13. **Act as the developer at this machine:** GitHub actions use that developer's own `gh` account and repo-local identity; repo settings only from the owner's account (§9.1).

---

## 16. Environment variables (`.env.example`)

```bash
# Phase 2 — AI explanation (server only, never NEXT_PUBLIC_)
ANTHROPIC_API_KEY=
EXPLAIN_MODEL=claude-haiku-5-5       # verify current model IDs at docs.claude.com
EXPLAIN_RATE_LIMIT_PER_MIN=5

# Analytics (optional)
NEXT_PUBLIC_ANALYTICS_PROVIDER=none  # none | vercel | plausible

# Phase 3
# NEXT_PUBLIC_SUPABASE_URL=
# NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

---

## 17. Scripts (expected in `package.json`)

| Script | Purpose |
|---|---|
| `dev` | Runs `models:fetch`, then the Next dev server (Turbopack) |
| `build` | Runs `models:fetch`, then the production build |
| `start` | Serves the production build (`next start`; run `build` first) |
| `lint` / `format` / `format:check` | ESLint / Prettier (write) / Prettier (check only, as in CI) |
| `typecheck` | `next typegen && tsc --noEmit` (generates route types first) |
| `test` / `test:watch` / `test:coverage` | Vitest |
| `e2e` | Playwright |
| `e2e:browsers` | The security-header flows in Chromium, Firefox and WebKit (`playwright.browsers.config.ts`, D-057); run `build` first |
| `e2e:dark` | Every page and the analyse flow in normal, dark and forced dark mode, pixel for pixel (`playwright.dark.config.ts`, D-060); run `build` first. `e2e` runs a short version |
| `perf:scan` | Report-only frame times on `/analyze` during the scan panel, 4× CPU throttling (`playwright.perf.config.ts`, `tests/perf/`; local only, never in CI) |
| `validate:data` | Zod-validate `src/data/*.json` |
| `content:check` | List every unfinished-copy placeholder (`⟦…⟧`) under `src/`: message files by key, other files by line. `--strict` exits 1 while any remain (M9 release checklist, D-041) |
| `models:fetch` | Copy the MediaPipe WASM files from the pinned `@mediapipe/tasks-vision` package in `node_modules` into `public/models/<version>/`, download only `face_landmarker.task` from a pinned (versioned) URL, and verify SHA-256 checksums. `<version>` is the package version plus the model hash (D-038), so `/models/*` can be cached as immutable; older folders are removed. Skips work when the files already match. `public/models/` is gitignored. |

---

## 18. Authors

| Name | GitHub | Role |
|---|---|---|
| Fabian Haxhiaj | [@FabianHaxhiaj22](https://github.com/FabianHaxhiaj22) | Owner, co-developer |
| Erdiona Tola | [@tolaerdiona-commits](https://github.com/tolaerdiona-commits) | Co-developer |

Commits use each author's GitHub noreply address; every commit and squash merge carries the other author's `Co-authored-by` trailer (§9.3). All rights reserved (§9.1): no licence is granted by this repository.
