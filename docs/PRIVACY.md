# Privacy: data flow and notice source text

*Stub: completed in M8.* This is the source for the `/privacy` page (en + sq). **It is not legal advice.** The final text must be reviewed by someone qualified before a public launch (SPEC §12).

## Data flow (current design)

| Data | Where it goes | Stored? |
|---|---|---|
| Photo (chosen or taken with the camera) | Processed in the browser only (MediaPipe WASM in a Web Worker) | No. Held in memory only while the photo step lasts: released at once if it can't be used, otherwise when the user finishes or skips the optional white-paper step, chooses another photo, or leaves `/analyze` (M7, D-042). Never written to storage |
| Camera (M7, D-042) | Used only after the user presses **Take a photo**: video only, never the microphone. The live view plays in the page; for the live tips, a small copy of the picture (320 px) goes to the Web Worker at most every 0.8 s and is discarded after each check, and only codes and a few numbers come back. Taking the photo turns one frame into the photo above | No. Every camera track stops as soon as the photo is taken, when the user closes the camera or leaves the page, when the tab is hidden, and on any error. No frame is stored or sent anywhere |
| Scan panel data (M7.5b, D-043): face points, area outlines, sampled colours, head angle, background tint strength | Worked out by the Web Worker from the photo and shown on `/analyze`: the page draws lines over the photo and never reads its pixels. Positions are fractions of the photo; colours are L\*a\*b\* numbers (up to 24 per area) | No. In this tab's memory only, cleared at the same moment as the photo: when the white-paper step is used or skipped, when a photo can't be used, when the user chooses another photo or starts again, and when they leave `/analyze`. Never in saved results, never on the share card, never written to the console, never sent anywhere. One exception, as before M7.5b: if the head angle or the background tint is strong enough to raise a warning, that one number stays with the warning in the result (in memory, never saved) |
| White-paper calibration (M7) | The user taps the paper in their photo; the tap position goes to the Web Worker, which measures that spot and returns colour numbers | No. Only the corrected colour numbers are kept, like any result |
| Skin colour numbers (L*, a*, b*, scores) | Stay in the browser | In memory for the tab. In `localStorage` only if the user clicks "Remember this result" (below) |
| Quiz answers | Stay in the browser | Same as above |
| Undertone guess (M7.5d, D-044): the user's optional "what do you think your undertone is?" answer | Stays in the browser, shown next to the reading on `/results` | No. In this tab's memory only, cleared by Start again or closing the tab. Never in saved results (not part of "Remember this result"), never on the share card, never sent anywhere |
| Saved results ("Remember this result", M6c, D-040) | Stay in the browser, under `localStorage` key `tm-results` | Only after the user clicks the button. Each entry holds a random id, the date saved, undertone, depth, approximate MST, confidence, skin L*/a*/b*, the four quiz answers and note codes; nothing else is accepted (strict schema checked on every read), so no image or free text can be stored. At most 20; saving a 21st drops the oldest. Removed by Delete / Delete all on `/my-results` or by clearing browser data. Never sent anywhere |
| Share card PNG (M6c, D-040) | Drawn on a canvas in the browser from the result's strings and colours (no photo, no MST value); offered as a download or to the system share sheet | Not stored by the app. The object URL is revoked when the card is replaced or the page is left. The downloaded file is the user's |
| Web Share (M6c) | Only when the user taps **Share** (shown only if the browser can share files): the PNG goes to the share target the user picks in their system sheet | The app doesn't see or record what happens next; cancelling sends nothing |
| Colour-theme preference ("light" or "dark") | Stays in the browser | In `localStorage` (`tm-theme`) only after the user picks Light or Dark; removed when they pick System (D-037) |
| Contact (`/contact`, M6d, D-041) | A `mailto:` link: the user’s own email app opens with our address; the page has no form and sends nothing itself | Nothing in the app. Emails reach the owners’ mailbox only if the user sends one; the page asks people not to send photos |
| Numbers + quiz answers (Phase 2, opt-in) | Sent to `/api/explain` → Claude API, for the AI explanation | Not logged by the app |

Never collected: images, race or ethnicity, names, account data (until Phase 3).

## While your photo is being read

*Notice source text for the scan panel (M7.5b). Wording set by the owners on 2026-12-11 and 2026-12-12, checked against the code. Not legal advice.*

To show you what the app is doing, the analysis screen draws over your photo:
- the 478 points the face model places on your features
- the outlines of the cheek and forehead areas it samples
- some of the colours it picked from those areas (up to 24 per area)

These are positions and colour values, not a copy of your photo, and like your photo they never leave your device.

They are kept only in this tab's memory and are cleared at the same moment as your photo: when you finish or skip the white-paper step, when a photo can't be used, when you choose another photo or start again, and when you leave the page. After that, your result keeps only your overall skin colour (three numbers), the photo's size and the results of the photo checks, such as a warning you accepted.

"Remember this result" saves only the date, your undertone and depth, the approximate Monk Skin Tone value, the confidence, your overall skin colour, your quiz answers and short note codes, under a random id. The points, outlines and sampled colours are never saved, never sent anywhere and never shown on the share card.

## To cover in the notice

- Plain-language explanation of on-device processing.
- Albania Law No. 124/2024 "On Personal Data Protection" and the GDPR.
- Biometric data as a special category, and why the app avoids processing it server-side.
- Phase 3 (if accounts are added): consent, data export, deletion.
