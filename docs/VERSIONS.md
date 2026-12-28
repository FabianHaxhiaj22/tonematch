# Pinned versions

Checked with `npm view <package> version` on **2026-11-07**. All versions in `package.json` are exact (no `^`, `~`, `latest` or `*`). Update this file whenever a dependency is added or bumped.

## Toolchain

| Tool | Version | Notes |
|---|---|---|
| Node.js | 24.x (`.nvmrc`: `24`), dev machine 24.22.2 | `engines.node: ">=24.15.0 <25"` (jsdom 31 needs ≥ 24.15). Node 26 is LTS since 2026-10-28; stay on 24 until the deploy platform is confirmed. |
| pnpm | 12.18.0 | Pinned via `packageManager`; enabled with `corepack enable pnpm` (corepack ships with Node 24, not 25+). Settings live in `pnpm-workspace.yaml`. |

## Installed in M0

| Package | Pinned | Latest on 2026-11-07 | Notes |
|---|---|---|---|
| next | 16.5.3 | 16.4.5 | |
| react / react-dom | 19.3.1 | 19.3.1 | |
| typescript | 5.9.3 | **7.0.2** | Held back: typescript-eslint (8.74 since 2026-12-01) supports TS `<6.1`. TS 6.0.3 is possible; owner chose to stay on 5.9.3 for now. See DECISIONS.md D-012. |
| tailwindcss / @tailwindcss/turbopack | 4.3.5 | 4.3.5 | Next 16's template uses the Turbopack loader, not PostCSS. |
| eslint | 9.39.5 | **10.14.0** | Held back: eslint-plugin-jsx-a11y 6.10.2 supports ESLint ≤ 9. |
| eslint-config-next | 16.5.3 | 16.4.5 | |
| eslint-plugin-jsx-a11y | 6.10.2 | 6.10.2 | |
| eslint-config-prettier | 10.2.0 | 10.1.8 | |
| prettier | 3.10.3 | 3.9.10 | |
| vitest / @vitest/coverage-v8 | 5.1.2 | 5.1.0 | |
| vite | 8.4.6 | 8.3.6 | Peer of vitest and @vitejs/plugin-react. |
| @vitejs/plugin-react | 6.4.0 | 6.2.1 | |
| @testing-library/react | 16.3.3 | 16.3.3 | |
| @testing-library/dom | 10.4.2 | 10.4.2 | |
| @testing-library/jest-dom | 8.0.0 | 7.0.1 | Major 8 only drops support for vitest < 5 (we use 5.1.x); setup: `import "@testing-library/jest-dom/vitest"` in `tests/setup.ts`. |
| jsdom | 31.0.1 | 31.0.0 | |
| @playwright/test | 1.66.1 | 1.65.0 | |
| @axe-core/playwright | 4.14.1 | 4.14.0 | |
| husky | 9.1.7 | 9.1.7 | |
| lint-staged | 17.7.1 | 17.6.0 | |
| @commitlint/cli / config-conventional | 21.3.0 | 21.2.4 | |
| zod | 4.6.7 | 4.6.7 | |
| @mediapipe/tasks-vision | 1.3.0 | 1.2.2 | WASM checksums in `scripts/models.lock.json` (updated for 1.2.3 on 2026-11-22: on the NASA fixture its landmarks and matrix match 1.2.2 within 5e-7; updated for 1.3.0 on 2026-12-10: checksums match the npm tarball, and on the NASA fixture its landmarks and matrix are bit-identical to 1.2.3's, see Updates). |
| tsx | 4.23.16 | 4.23.15 | Runs `scripts/*.ts`. |
| @types/node | 24.19.5 | 26.6.6 | Matches the Node 24 runtime. |
| @types/react / @types/react-dom | 19.3.4 / 19.3.0 | 19.3.0 | |

## Installed in M1

| Package | Pinned | Latest on 2026-11-07 | Notes |
|---|---|---|---|
| culori | 4.0.2 | 4.0.2 | **Dev dependency only**: cross-checks `src/lib/color` in tests; never shipped. |
| @types/culori | 4.0.1 | 4.0.1 | Types for the above. |

## Installed in M3

Checked with `npm view jpeg-js` on 2026-11-13.

| Package | Pinned | Latest on 2026-11-13 | Notes |
|---|---|---|---|
| jpeg-js | 0.4.4 | 0.4.4 | **Dev dependency only**: decodes the JPEG fixture in Vitest (Node has no image decoder). Pure JS, no dependencies, BSD-3-Clause; 0.4.4 includes the fix for CVE-2022-25851. Unmaintained since 2022, acceptable because it only reads our own fixture files in tests (D-022). |

## Installed in M4

Checked with `npm view zustand version` on 2026-11-18.

| Package | Pinned | Latest on 2026-11-18 | Notes |
|---|---|---|---|
| zustand | 5.1.1 | 5.1.0 | Quiz state (memory only). |

## Installed in M6b-1

Checked with `npm view motion version time` on 2026-11-28.

| Package | Pinned | Latest on 2026-11-28 | Notes |
|---|---|---|---|
| motion | 14.14.0 | 14.14.0 (released 2026-11-13) | Fades and rise-ins on `/analyze` (DESIGN.md "Motion"). Used through `LazyMotion` + `m` components, so its animation features load as a separate chunk; peers `react`/`react-dom` ^18 || ^19. Depends on `framer-motion` 14.14.0. |

## Self-hosted model

| File | Source | Size | SHA-256 |
|---|---|---|---|
| `face_landmarker.task` | `storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/` | 3,758,596 B | `64184e22…0bc9ff` (full hash in `scripts/models.lock.json`; cross-checked against the storage MD5 on first download) |

Served from `/models/<tasks-vision version>-<first 8 hex of the model SHA-256>/` (currently `/models/1.3.0-64184e22/`), cached as `immutable` for a year (D-038). What a first visit downloads (measured 2026-11-28, gzip as `next start` serves it): `vision_wasm_internal.wasm` 14.7 MB → 4.15 MB, `face_landmarker.task` 3.76 MB → 3.33 MB (already compressed), `vision_wasm_internal.js` 0.34 MB → 0.08 MB: **≈ 7.6 MB** (19 MB uncompressed). The UI says "about 8 MB" (`MODEL_DOWNLOAD_MB` in `src/lib/models/config.ts`). With 1.3.0 (2026-12-10, estimated with `gzip -6`, not re-measured through `next start`): `vision_wasm_internal.wasm` 14.9 MB → 4.26 MB, so **≈ 7.7 MB** in all; "about 8 MB" still holds.

## GitHub Actions (pinned to commit SHAs)

| Action | Version |
|---|---|
| actions/checkout | v7.0.1 |
| actions/setup-node | v7.2.0 |
| actions/cache | v6.1.0 |
| actions/upload-artifact | v7.0.2 |
| amannn/action-semantic-pull-request | v6.1.4 |
| googleapis/release-please-action | v5.0.0 |

## Updates

| Date | Packages | From → to | npm latest that day | Via |
|---|---|---|---|---|
| 2026-11-22 | `@mediapipe/tasks-vision`, `next`, `eslint-config-next`, `@playwright/test`, `@vitejs/plugin-react`, `vitest`, `@vitest/coverage-v8`, `vite`, `jsdom`, `lint-staged`, `prettier` | 1.2.2 → 1.2.3, 16.4.5 → 16.4.6, 16.4.5 → 16.4.6, 1.65.0 → 1.65.1, 6.2.1 → 6.3.0, 5.1.0 → 5.1.1, 5.1.0 → 5.1.1, 8.3.6 → 8.3.8, 31.0.0 → 31.0.1, 17.6.0 → 17.6.1, 3.9.10 → 3.10.1 | all the same, except `lint-staged` 17.6.2 | Dependabot #19; MediaPipe checksums re-recorded with `pnpm models:fetch --update` |
| 2026-11-22 | `@testing-library/jest-dom` (major) | 7.0.1 → 8.0.0 | 8.0.0 | Dependabot #20; breaking change is only "vitest < 5 no longer supported" |
| 2026-11-27 | `lint-staged`; GitHub Action `amannn/action-semantic-pull-request` | 17.6.1 → 17.6.2; v6.1.2 → v6.1.3 (pinned by commit SHA) | 17.6.2; v6.1.4 (newer than #27; Dependabot's next weekly run should propose it) | Dependabot #28, #27 |
| 2026-12-01 | `cross-spawn` (transitive, dev) | 7.0.6 → 7.1.2 | 8.0.0 (major; 7.1.2 is the patched 7.x) | Dependabot #41; fixes alert #2 (critical, command injection on Windows) |
| 2026-12-01 | `@axe-core/playwright`, `@commitlint/cli`, `@commitlint/config-conventional`, `@types/node`, `@types/react`, `@vitest/coverage-v8`, `eslint-config-prettier`, `lint-staged`, `vite`, `vitest` | 4.14.0 → 4.14.1, 21.2.4 → 21.3.0, 21.2.4 → 21.3.0, 24.19.2 → 24.19.4, 19.3.0 → 19.3.3, 5.1.1 → 5.1.2, 10.1.8 → 10.1.9, 17.6.2 → 17.6.3, 8.3.8 → 8.4.0, 5.1.1 → 5.1.2 | all the same (`@types/node` 24.19.4 is the latest 24.x; 26.6.11 overall) | Dependabot #42 |
| 2026-12-01 | GitHub Action `amannn/action-semantic-pull-request` | v6.1.3 → v6.1.4 (pinned by commit SHA) | v6.1.4 | Dependabot #37 |
| 2026-12-01 | `typescript-eslint` / `@typescript-eslint/*` (transitive via `eslint-config-next`), and with it `minimatch` | 8.72.1 → 8.74.0; 10.2.6 → 11.0.10 | 8.74.0; 11.0.10 | #45 (lockfile only); fixes alert #3, closes R-005 |
| 2026-12-10 | GitHub Action `actions/setup-node` | v7.1.0 → v7.2.0 (pinned by commit SHA) | v7.2.0 | Dependabot #48 |
| 2026-12-10 | `@mediapipe/tasks-vision`, `next`, `eslint-config-next`, `@playwright/test`, `@vitejs/plugin-react`, `prettier`, `vite` | 1.2.3 → 1.3.0, 16.4.6 → 16.5.0, 16.4.6 → 16.5.0, 1.65.1 → 1.65.2, 6.3.0 → 6.3.1, 3.10.1 → 3.10.2, 8.4.0 → 8.4.1 | 1.3.0, 16.5.1, 16.5.1, 1.66.0, 6.3.1, 3.10.2, 8.4.2 | Dependabot #49. MediaPipe upgraded before M7.5's scan panel (owner). WASM checksums re-recorded with `pnpm models:fetch --update`; all four match the files in the npm tarball, whose sha512 matches the registry's `dist.integrity`. The model is unchanged. On the NASA fixture (IMAGE mode, CPU, the worker's options, headless Chromium) 1.3.0's 478 landmarks and matrix are **bit-identical** to 1.2.3's, so the analysis result is identical. The typings only drop `forGenAiTasks` and `forLiteRtLmTextTasks` (unused). |
| 2026-12-22 | `parse5` (transitive, dev; override in `pnpm-workspace.yaml`) | 8.1.0 → 8.1.1 | 8.1.1 | security audit (GHSA-wp8c-jm64-5g84). `jsdom` stays 31.0.1: with 31.3.0, Vitest 5.1.2 can no longer read jsdom blobs |
| 2026-12-28 | `next`, `eslint-config-next`, `lenis`, `zustand`, `@playwright/test`, `@types/node`, `@types/react`, `@vitejs/plugin-react`, `eslint-config-prettier`, `lint-staged`, `prettier`, `tsx`, `vite` | 16.5.0 → 16.5.3, 16.5.0 → 16.5.3, 1.3.28 → 1.3.32, 5.1.0 → 5.1.1, 1.65.2 → 1.66.1, 24.19.4 → 24.19.5, 19.3.3 → 19.3.4, 6.3.1 → 6.4.0, 10.1.9 → 10.2.0, 17.6.3 → 17.7.1, 3.10.2 → 3.10.3, 4.23.15 → 4.23.16, 8.4.1 → 8.4.6 | all the same (`@types/node` 24.19.5 is the latest 24.x; 26.6.12 overall) | Replaces Dependabot #80, whose CI and Vercel builds failed because it also took MediaPipe to 1.5.0 without new checksums. **`@mediapipe/tasks-vision` stays 1.3.0:** on the NASA fixture (IMAGE mode, CPU, the worker's options, headless Chromium) 1.5.0's 478 landmarks are bit-identical to 1.3.0's, but the matrix differs by up to 6.5e-5, and the package adds `mask_tracker` WASM builds (≈ 37 MB) that `models:fetch` would copy into `public/models/`. It also falls back to a `www.gstatic.com` CDN when no WASM path is given (ours always is). It now gets its own Dependabot PR. `jsdom` stays 31.0.1 (see 2026-12-22): 31.3.0 still fails `dragflow.test.tsx`, while 31.1.0 and 31.2.0 pass the unit tests, so Dependabot ignores only 31.3.0. |

## Planned (installed in the milestone that needs them)

| Package | Latest on 2026-11-07 | Milestone |
|---|---|---|
| shadcn (CLI) | 4.23.0 | M6 |
| next-intl | 4.15.1 (checked 2026-11-18) | M8 |
| @anthropic-ai/sdk | 1.6.0 | Phase 2 |

## Installed in redesign milestone 2

Checked with `npm view lenis version time` on 2026-12-20.

| Package | Pinned | Latest on 2026-12-20 | Notes |
|---|---|---|---|
| lenis | 1.3.32 | 1.3.32 (released 2026-12-18) | Smooth scroll (redesign). First pinned to 1.3.28, the version the approved prototype used; 1.3.32 since 2026-12-28. MIT, no runtime dependencies here. |
