# M7.5 · Optional features after the wow pass: plan and cost

For the owners (Fabian, Erdiona). Two features from SPEC §3 Phase 2. Neither is in M7.5; each would be its own milestone and PR. Prices were checked on 2026-12-01 from the Claude API reference (cached 2026-11-03). Re-check them on the pricing page before building. Anything marked *guess* or *verify* hasn't been confirmed yet.

---

## (a) "AI stylist" paragraph (Claude API, numbers only)

**What the user sees.** On the results page, an opt-in button: "Write me a stylist's note". It shows one friendly paragraph built from their result, for example: "Your skin reads softly warm at a medium depth, so yellow and rose gold will glow…". There is a clear note that only the numbers are sent, never the photo. A failure or the rate limit shows a calm fallback; the page works fully without it.

**Data sent (and nothing else).** A Zod-validated JSON of numbers and enums only:
`{ undertone, depth, mstApprox, confidence, skin: {L, a, b}, answers: {veins, daylight, metal, white}, metals: [{id, tier}], gemstones: [id], locale }`.
That's the same shape as a saved result (SPEC §5), so it can't carry an image. The route rejects unknown keys and long strings (`.strict()`, max lengths). There is no free text from the user, which also closes off prompt injection.

**Route.** `src/app/api/explain/route.ts` (Node runtime), on Vercel:
1. Check `Origin` (same origin only), Zod-parse the body, reject anything over 2 KB.
2. Rate limit, in layers (the spec asks for per-IP limiting):
   - **Vercel Firewall rate-limit rule** on `/api/explain` (e.g. 5/min per IP). *Verify* that rate-limit rules are on our Vercel plan and what they cost.
   - **A small in-function token bucket** as a backstop. It's per instance, so it's weak on serverless and not enough on its own.
   - If a shared counter is needed: Upstash Redis + `@upstash/ratelimit` (free tier; *verify* the limits). That's a third-party service and a new dependency, so it needs the owners' approval (CLAUDE.md rule 11).
   - **A hard monthly spend limit** on the Anthropic workspace in the Console: the real safety net against abuse.
3. Call Claude with `@anthropic-ai/sdk`: model `claude-haiku-5-5` (SPEC §4/§16 name it), `max_tokens` about 400, a 10 s timeout, low effort, no streaming (one short paragraph). The system prompt is fixed: style guidance only, never claim to measure the person, never mention race, ethnicity or makeup, answer in `en` or `sq`, and stay within about 90 words.
4. Validate the output (length, banned-word list reused from the safety test), then return `{ text }`. **Never log payloads or responses** (SPEC §12).
5. `ANTHROPIC_API_KEY`, `EXPLAIN_MODEL` and `EXPLAIN_RATE_LIMIT_PER_MIN` live in Vercel env vars only (already listed in `.env.example`).

**CSP.** The browser only calls our own origin, so `connect-src 'self'` stays as it is. The Anthropic call happens server-side.

**Privacy and legal (owners decide).** The numbers do leave the device and go to a third party (Anthropic). The `/privacy` text must say so, the button must be opt-in, and Anthropic's API data-retention terms must be named. That's legal text, so the owners write or approve it and a qualified person reviews it before launch. This plan is not legal advice.

**Cost estimate (Haiku 5.5: $0.10 per 1M input tokens, $0.50 per 1M output tokens).**

| | Tokens | Cost |
|---|---|---|
| Input (system prompt + numbers) | about 600 | $0.00006 |
| Output (paragraph, plus any thinking at low effort) | about 250–500 | $0.000125–0.00025 |
| **Per request** | | **about $0.0002–0.0003** |
| 1,000 requests | | about $0.20–0.30 |
| 10,000 requests / month | | about $2–3 |

- Prompt caching doesn't help: the prompt is below the minimum cacheable length.
- Sonnet 5.5 ($2 / $10) would be about $0.004 per request (about $40 per 10k). It isn't needed for one paragraph; start on Haiku and only move up if the copy reads flat.
- Vercel: one short function call per request, well within the included usage on any plan (*verify* that the plan allows our use; Hobby is non-commercial only).
- *Guess*, not measured: thinking-token usage on Haiku 5.5 at low effort. Log `usage` counts (numbers only) during development and adjust.

**Work:** about 2–3 days, including Zod schemas and tests (`src/lib/explain/`: payload builder, prompt builder, output guard, all pure and tested), the route with mocked SDK tests, the UI (button, loading, fallback, en/sq strings), the privacy-text update (owners), e2e with a mocked route, and a decision entry (D-0xx).

---

## (b) AR earring try-on on the live camera (Phase 2)

**What the user sees.** On `/results` (or `/try-on`): "Try earrings on". The live camera opens (the same `CameraCapture` permissions and track-stopping rules as M7). Two earrings in their best metals follow their ears; tapping a swatch switches metal or style (stud, hoop, drop). It is labelled **"Preview: positions are approximate"** (SPEC §3). Nothing is recorded or saved, and there is a "Take a still" option that only keeps the frame on screen.

**How.**
- **Tracking:** reuse the self-hosted `face_landmarker.task`, in `VIDEO` running mode (`detectForVideo`) in the existing worker. Frames go over as transferred `ImageBitmap`s, as the M7 live hints already do, but continuously (target 24–30 fps on a mid-range phone; *verify* on real devices). Try the GPU delegate with OffscreenCanvas first; fall back to CPU.
- **Ear points:** MediaPipe has no ear landmarks, so estimate the lobe from the face-oval landmarks near the jaw hinge (around 234 / 454 and 93 / 323; choose and document from the canonical mesh map, as in D-020). Then offset downwards and backwards by a fraction of face height, adjusted for yaw and pitch from the transformation matrix. Hide the far earring when yaw passes about 20°.
- **Smoothing:** a One Euro filter on each point (pure, tested in `src/lib/tryon/`), so earrings don't jitter but still follow fast moves.
- **Rendering:** 2D canvas sprites drawn from the existing metal gradients (`metals.json` swatches + sheen). They are our own SVG art, so there's no licensing question. Scale by face width and add a slight rotation from roll. The canvas is mirrored like the live view.
- **3D option:** Three.js earrings would look richer but add a heavy dependency (about 150 KB gzipped, *verify*). The owners need to approve that; I'd ship 2D first.
- **Privacy:** the frames never leave the device, and landmarks are only kept for the current frame. All tracks stop on close, `pagehide`, a hidden tab or unmount (same tests as M7). The CSP is unchanged.
- **Accessibility and motion:** a static "still" mode for reduced motion and for anyone who can't hold the phone up. Controls are buttons with names, and the label stays visible.

**Cost:** $0 to run (all on the device). **Work:** about 5–8 days: tracking loop and pacing, ear estimation with tests on the canonical mesh at different poses, the One Euro filter, sprite art (3 styles × 6 metals from gradients), UI, en/sq strings, e2e with Chromium's fake camera (M7's Y4M setup), plus real-phone testing (iOS Safari is the risk). **Main risks:** hair covering the ears, frame rate and heat on older phones, and how believable an estimated ear position looks. That's why it stays labelled as a preview.
