# Remaining work (index)

An index, not a second plan. Details live in the linked files, and [SPEC.md](SPEC.md) wins on any conflict.
Status as of 2026-12-20.

## Milestones, in order

| ID | Milestone | Done when | Details |
|---|---|---|---|
| M7.5 PR 2 | Layout system (built, not pushed) | The owners have approved the screenshots and the `faq.topics` Albanian string, and the PR is merged with green CI. | [Handover](design/m75/LAYOUT-PLAN.md#handover-2026-12-20-end-of-session) |
| M7.5 PR 3 | Flow transitions | Phase changes animate, focus lands on the new h1, and reduced motion shows no animation. | [PRs, in order](design/m75/LAYOUT-PLAN.md#prs-in-order) |
| M7.5 PR 4 | Scan on desktop | The photo step uses two columns, the scan takes 7.4 s first and about 3 s after (with Skip), and the white-paper step is highlighted. | [PRs, in order](design/m75/LAYOUT-PLAN.md#prs-in-order) |
| M7.5 PR 5 | Refine on desktop | Refine uses two columns, the pearls can be clicked and keyboard-driven, and the "Your answers" screen is gone. | [PRs, in order](design/m75/LAYOUT-PLAN.md#prs-in-order) |
| M7.5 PR 6 | Result on desktop | The night hero fades into the page, metal cards are grouped by tier, and the rest sits on the grid. | [PRs, in order](design/m75/LAYOUT-PLAN.md#prs-in-order) |
| Vercel | Preview and production deploys | A PR gets a preview URL and a merge to `main` updates production. The owners do the account steps from exact instructions. | [SPEC §10, option A](SPEC.md#10-deployment) |
| M7.5f (4c) | Landing and AI sample demo | The landing runs the real scan on a labelled AI-generated face that shows no cheek factor. **Waiting for a new sample photo.** | [Handover](design/m75/LAYOUT-PLAN.md#handover-2026-12-20-end-of-session), [SPEC §14](SPEC.md#14-build-plan-phases--milestones) |
| M7.5g (4d) | Polish and release 0.5.0 | The axe, 360 px, reduced-motion, Lighthouse and frame-time checks are done, the README has screenshots, and 0.5.0 is tagged. | [SPEC §14](SPEC.md#14-build-plan-phases--milestones), [4d scope](design/m75/M75-PLAN.md#original-pr-4--featm75d-content-content-pages--my-results--polish-now-4d), [SPEC §9.4](SPEC.md#94-versioning--releases) |
| M8 | Essentials | `/privacy` (en + sq) is live, CSP, `Permissions-Policy` and the other security headers are sent, the accessibility pass is clean, and pages have metadata and OG tags. | [SPEC §12](SPEC.md#12-security-privacy--legal), [§13](SPEC.md#13-ux-accessibility--i18n), [R-001](DECISIONS.md) |
| Security | `/security-review` | The review has run on the whole app and every finding is fixed, or recorded with the reason it isn't. | [SPEC §12](SPEC.md#12-security-privacy--legal) |
| M9 | v1.0.0 | `pnpm content:check --strict` passes, the rest of the M9 checklist is ticked (all sq strings reviewed, privacy text reviewed by someone qualified, real-phone and HEIC tests), and v1.0.0 is tagged. | [M9 release checklist](SPEC.md#14-build-plan-phases--milestones) |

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
