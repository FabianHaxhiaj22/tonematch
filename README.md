# ToneMatch

[![CI](https://github.com/FabianHaxhiaj22/tonematch/actions/workflows/ci.yml/badge.svg)](https://github.com/FabianHaxhiaj22/tonematch/actions/workflows/ci.yml)

**Find the jewellery metals that suit your skin, from a selfie that is analysed in your browser and never uploaded.**

Live demo: coming soon

![The landing page: a face mesh drawing with three sample points and an example reading](docs/screenshots/landing.webp)

| Scan | Result | Guide |
|---|---|---|
| ![The scan of a drawn mannequin face: face mesh, cheek and forehead areas and the sampled colours](docs/screenshots/scan.webp) | ![A result page: sampled colour, warm undertone, confidence and approximate depth](docs/screenshots/result.webp) | ![The guide to metals and undertones, with a band of skin depth colours](docs/screenshots/guide.webp) |

The faces in these pictures are drawings, not people.

## What it does

- Takes a photo from your files or your camera, and checks it (light, colour cast, blur, head angle).
- Reads the **depth** (light to deep) and **undertone** (cool, neutral or warm) of your skin, optionally correcting the light with a sheet of white paper.
- Combines that with four short questions and shows a **confidence score**.
- Suggests metals, jewellery styles and gemstones, each metal with a short reason.
- Lets you make a shareable card (no face on it) and, if you choose, keep the result in your browser.
- Works in English and Albanian.

## How it works

```mermaid
flowchart LR
  A[Photo] --> B[Face points] --> C[Skin areas] --> D[Colour numbers] --> E[Undertone and depth] --> F[Recommendations]
```

1. **Photo:** upload or camera.
2. **Face points:** MediaPipe Face Landmarker finds 478 points, in a Web Worker.
3. **Skin areas:** both cheeks and the forehead are sampled; shadows, highlights and covered areas are filtered out.
4. **Colour numbers:** the samples become CIELAB values.
5. **Undertone and depth:** undertone from the hue, blended with your answers; depth mostly from lightness, shown as an approximate Monk Skin Tone value.
6. **Recommendations:** fixed rules over validated data files. No AI service is called.

## Privacy

- Your photo stays on your device. It is never uploaded, and it is dropped when the photo step ends.
- The face model and its runtime are served by the app itself and checked against known checksums.
- No accounts and no analytics. "Remember this result" is off until you click it, and saves numbers and your answers in your browser, never the photo.

More detail: [docs/PRIVACY.md](docs/PRIVACY.md).

## Tech stack

| Part | Version |
|---|---|
| Next.js (App Router) · React | 16.5.0 · 19.3.1 |
| TypeScript (strict) | 5.9.3 |
| Tailwind CSS | 4.3.5 |
| MediaPipe Tasks Vision | 1.3.0 |
| Motion · Lenis | 14.14.0 · 1.3.28 |
| Zustand · Zod | 5.1.0 · 4.6.7 |
| Vitest · Playwright | 5.1.2 · 1.65.2 |
| Node.js · pnpm | 24 · 12.18.0 |

## Run it locally

You need Git and Node.js 24. No accounts or environment variables are needed.

```bash
git clone https://github.com/FabianHaxhiaj22/tonematch.git
cd tonematch
corepack enable pnpm
pnpm install
pnpm dev
```

Then open http://localhost:3000. The first `pnpm dev` downloads the face model (about 3.8 MB) and verifies it. Windows notes and the contributor workflow are in [docs/ONBOARDING.md](docs/ONBOARDING.md).

## Tests and CI

```bash
pnpm lint
pnpm typecheck
pnpm validate:data
pnpm test:coverage
pnpm build
pnpm exec playwright install chromium   # once
pnpm e2e
```

CI runs these, plus a formatting check, on every pull request. The end-to-end tests include accessibility checks with axe, and `src/lib` must keep at least 90% test coverage.

## Known limits

- **This is style guidance, not a measurement.** "Warm suits gold, cool suits silver" is a styling convention, not science.
- **Lighting and cameras change the result**, as do filters and makeup on the cheeks.
- **The depth labels haven't been tested with a wide range of real people yet.** The thresholds are starting values that still need calibrating.
- HEIC photos aren't supported yet; use JPG, PNG or WebP.
- The camera and the app still need testing on a range of real phones, and there is no privacy notice page yet.
- ToneMatch never infers or stores race or ethnicity.

## Team

- **Fabian Haxhiaj** · [GitHub](https://github.com/FabianHaxhiaj22)
- **Erdiona Tola** · [GitHub](https://github.com/tolaerdiona-commits)

Contact: tonematch.eu@gmail.com

## More

[Build spec](docs/SPEC.md) · [Decisions](docs/DECISIONS.md) · [Design](docs/DESIGN.md) · [Calibration](docs/CALIBRATION.md) · [Changelog](CHANGELOG.md)

## Credits and licences

- Skin tone scale: Monk, Ellis. "Monk Skin Tone Scale," 2019. [skintone.google](https://skintone.google), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Face detection: [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Apache 2.0).
- Fonts: Libre Caslon Text and Hanken Grotesk (SIL Open Font Licence).
- Test portrait: NASA, public domain ([sources](tests/fixtures/SOURCES.md)).

**ToneMatch itself: all rights reserved.** The repository is public so the code can be viewed; no open-source licence is granted.
