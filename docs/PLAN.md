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

## Redesign review pass (2026-12-21)

Fixed after the first review of the wide-screen (2560 px) screenshots:

- PR 1: the root font now grows from 2048 px wide (20 px at 2560 px), so rem-sized text and spacing grow with the screen and nothing looks shrunk.
- PR 2: the landing hero, the pinned scan and the gallery grow on very wide screens, and the scan's right column is centred.
- PR 3: on wide screens the share panel puts the preview beside the controls instead of leaving the right half empty.
- PR 4: the About statement band runs edge to edge, and the My results list starts on the same left edge as the rest of the page.

No new strings were added in this pass. Not a bug: in the automated test browser the Albanian date on My results shows in English order, because that browser has no Albanian date data. Real browsers have it.

Open item: the Contact page still shows the placeholder `[project email]`. The real address is the owners' to give.

## Later work, in order

| ID | Milestone | Done when | Details |
|---|---|---|---|
| Sample | Sample photo and landing demo | The landing runs the real scan on a labelled AI-generated face that shows no cheek factor. **Waiting for a new sample photo.** | [SPEC §14](SPEC.md#14-build-plan-phases--milestones) |
| Vercel | Preview and production deploys, with security headers | A PR gets a preview URL and a merge to `main` updates production. The owners do the account steps from exact instructions. | [SPEC §10, option A](SPEC.md#10-deployment) |
| M8 | Essentials | `/privacy` (en + sq) is live, CSP, `Permissions-Policy` and the other security headers are sent, the accessibility pass is clean, and pages have metadata and OG tags. | [SPEC §12](SPEC.md#12-security-privacy--legal), [§13](SPEC.md#13-ux-accessibility--i18n) |
| Security | `/security-review` | The review has run on the whole app and every finding is fixed, or recorded with the reason it isn't. | [SPEC §12](SPEC.md#12-security-privacy--legal) |
| M9 | v1.0.0 | `pnpm content:check --strict` passes, all sq strings are reviewed, privacy text is reviewed by someone qualified, real-phone and HEIC tests are done, and v1.0.0 is tagged. | [M9 release checklist](SPEC.md#14-build-plan-phases--milestones) |

## Optional / later

Not needed for v1.0.0.

- next-intl locale routing: [SPEC §4](SPEC.md#4-tech-stack--versions). SPEC §14 still puts i18n in M8, so SPEC needs updating to match.
- AI stylist note: [SPEC §14, later candidates](SPEC.md#14-build-plan-phases--milestones)
- AR try-on: [SPEC §14, later candidates](SPEC.md#14-build-plan-phases--milestones), [plan and costs](design/m75/PLAN-optional-features.md)
- AWS showcase: [SPEC §10, option B](SPEC.md#10-deployment)

## Shipping rules (`/ship-milestone` in this repo)

- A PR that changes UI, Albanian strings or privacy text stops **before merging** until the owners approve the screenshots and the Albanian table. SPEC §14 also asks for both before an M7.5 PR is opened.
- Every commit and squash-merge ends with the other author's `Co-authored-by:` trailer; bot PRs get both ([SPEC §9.3](SPEC.md#93-commits-conventional-commits-enforced-by-commitlint)). No AI attribution anywhere.
- Squash-merge only. These rules override the skill's "merge commit" and "no Co-Authored-By" steps.
- Run `/session-handoff` before `/clear`.
