# Remaining work (index)

An index, not a second plan. Details live in the linked files, and [SPEC.md](SPEC.md) wins on any conflict.
Status as of 2026-12-21.

## Redesign, in four stacked pull requests

Each PR is based on the one before it. Merge them in order.

| PR | Branch | What it holds |
|---|---|---|
| 1 | `feat/redesign-1-foundation` | Design tokens, fonts, one light theme (dark mode removed), header, footer, page curtain, smooth scroll, shared pieces, redirect fix. |
| 2 | `feat/redesign-2-landing` | The landing page, the face-mesh drawing, and a test that catches hydration differences in SVG numbers. |
| 3 | `feat/redesign-3-photo-result` | The photo step (oval guide), the new upload flow (drag, drop, errors, hand-off into the scan), and the result page. |
| 4 | `feat/redesign-4-guide-faq-about` | Guide, FAQ, About, My results alignment, and the end-to-end page checks (360 px fit, axe). |

## Later work, in order

| ID | Milestone | Done when | Details |
|---|---|---|---|
| Sample | Sample photo and landing demo | The landing runs the real scan on a labelled AI-generated face that shows no cheek factor. **Waiting for a new sample photo.** | [SPEC §14](SPEC.md#14-build-plan-phases--milestones) |
| Vercel | Preview and production deploys, with security headers | A PR gets a preview URL and a merge to `main` updates production. The owners do the account steps from exact instructions. | [SPEC §10, option A](SPEC.md#10-deployment) |
| M8 | Essentials | `/privacy` (en + sq) is live, CSP, `Permissions-Policy` and the other security headers are sent, the accessibility pass is clean, and pages have metadata and OG tags. | [SPEC §12](SPEC.md#12-security-privacy--legal), [§13](SPEC.md#13-ux-accessibility--i18n) |
| Security | `/security-review` | The review has run on the whole app and every finding is fixed, or recorded with the reason it isn't. | [SPEC §12](SPEC.md#12-security-privacy--legal) |
| M9 | v1.0.0 | `pnpm content:check --strict` passes, all sq strings are reviewed, privacy text is reviewed by someone qualified, real-phone and HEIC tests are done, and v1.0.0 is tagged. | [M9 release checklist](SPEC.md#14-build-plan-phases--milestones) |

## Shipping rules (`/ship-milestone` in this repo)

1. Work on a branch (`feat/`, `fix/`, `chore/`, `docs/`). Never push to `main`.
2. Run lint, typecheck, unit tests, build and e2e before pushing.
3. Squash-merge with a Conventional Commit title and the co-author trailer.
