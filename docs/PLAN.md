# Remaining work (index)

An index, not a second plan. Details live in the linked files, and [SPEC.md](SPEC.md) wins on any conflict.
Status as of 2026-12-23. The site is live at <https://tonematch-alpha.vercel.app>.

## Done

- Redesign, README, security audit fixes and Vercel deploy. The photo scan works on an iPhone in Safari.
- PR #78: phones no longer have pinned panels over content; forced dark mode no longer recolours the app (D-058, D-060).
- PR #79 (open until the owner approves): saved-result ids after `#`, the 60-second way out of a scan, the photo released on leaving `/analyze` (D-059, D-061), Vercel hosting text in [PRIVACY.md](PRIVACY.md), faster CI.

## Next

1. **PR 3: the privacy page and the README.** The owner will send the details. Source text: [PRIVACY.md](PRIVACY.md). The site stays `noindex` until that page is live (`ALLOW_INDEXING`, D-057).
2. Open questions for someone qualified before the privacy page is published: Vercel's role on the Hobby plan (no data processing agreement), the legal basis, and transfers under Albanian Law No. 124/2024.
3. Not yet tested on a real phone: the changes in PR #78 and PR #79.

## Later work, in order

| ID | Milestone | Done when | Details |
|---|---|---|---|
| Sample | Sample photo and landing demo | The landing runs the real scan on a labelled AI-generated face that shows no cheek factor. **Waiting for a new sample photo.** | [SPEC §14](SPEC.md#14-build-plan-phases--milestones) |
| M8 | Essentials | `/privacy` (en + sq) is live, CSP, `Permissions-Policy` and the other security headers are sent, the accessibility pass is clean, and pages have metadata and OG tags. | [SPEC §12](SPEC.md#12-security-privacy--legal), [§13](SPEC.md#13-ux-accessibility--i18n) |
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
