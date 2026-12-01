# Privacy: data flow and notice source text

*Stub: completed in M8.* This is the source for the `/privacy` page (en + sq). **It is not legal advice.** The final text must be reviewed by someone qualified before a public launch (SPEC §12).

## Data flow (current design)

| Data | Where it goes | Stored? |
|---|---|---|
| Photo (chosen or taken with the camera) | Processed in the browser only (MediaPipe WASM in a Web Worker) | No. Held in memory only while the photo step lasts: released at once if it can't be used, otherwise when the user finishes or skips the optional white-paper step, chooses another photo, or leaves `/analyze` (M7, D-042). Never written to storage |
| Camera (M7, D-042) | Used only after the user presses **Take a photo**: video only, never the microphone. The live view plays in the page; for the live tips, a small copy of the picture (320 px) goes to the Web Worker at most every 0.8 s and is discarded after each check, and only codes and a few numbers come back. Taking the photo turns one frame into the photo above | No. Every camera track stops as soon as the photo is taken, when the user closes the camera or leaves the page, when the tab is hidden, and on any error. No frame is stored or sent anywhere |
| White-paper calibration (M7) | The user taps the paper in their photo; the tap position goes to the Web Worker, which measures that spot and returns colour numbers | No. Only the corrected colour numbers are kept, like any result |
| Skin colour numbers (L*, a*, b*, scores) | Stay in the browser | In memory for the tab. In `localStorage` only if the user clicks "Remember this result" (below) |
| Quiz answers | Stay in the browser | Same as above |
| Saved results ("Remember this result", M6c, D-040) | Stay in the browser, under `localStorage` key `tm-results` | Only after the user clicks the button. Each entry holds a random id, the date saved, undertone, depth, approximate MST, confidence, skin L*/a*/b*, the four quiz answers and note codes; nothing else is accepted (strict schema checked on every read), so no image or free text can be stored. At most 20; saving a 21st drops the oldest. Removed by Delete / Delete all on `/my-results` or by clearing browser data. Never sent anywhere |
| Share card PNG (M6c, D-040) | Drawn on a canvas in the browser from the result's strings and colours (no photo, no MST value); offered as a download or to the system share sheet | Not stored by the app. The object URL is revoked when the card is replaced or the page is left. The downloaded file is the user's |
| Web Share (M6c) | Only when the user taps **Share** (shown only if the browser can share files): the PNG goes to the share target the user picks in their system sheet | The app doesn't see or record what happens next; cancelling sends nothing |
| Colour-theme preference ("light" or "dark") | Stays in the browser | In `localStorage` (`tm-theme`) only after the user picks Light or Dark; removed when they pick System (D-037) |
| Contact (`/contact`, M6d, D-041) | A `mailto:` link: the user’s own email app opens with our address; the page has no form and sends nothing itself | Nothing in the app. Emails reach the owners’ mailbox only if the user sends one; the page asks people not to send photos |
| Numbers + quiz answers (Phase 2, opt-in) | Sent to `/api/explain` → Claude API, for the AI explanation | Not logged by the app |

Never collected: images, race or ethnicity, names, account data (until Phase 3).

## To cover in the notice

- Plain-language explanation of on-device processing.
- Albania Law No. 124/2024 "On Personal Data Protection" and the GDPR.
- Biometric data as a special category, and why the app avoids processing it server-side.
- Phase 3 (if accounts are added): consent, data export, deletion.
