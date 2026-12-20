# M7.5 design prototypes

Design references for the M7.5 "wow pass" (SPEC §14). **They are not app code**: nothing in
`src/` imports them, and they are left out of lint, Prettier, typecheck, the Tailwind build and
coverage, so they can't break CI. Edit them freely; the app is the source of truth once a screen ships.

| File | What it is |
|---|---|
| `index.html` | Overview of the three directions and the review checklist |
| `a-lumiere.html` | Direction A, "Lumière": landing light table and analysis |
| `b-instrument.html` | Direction B, "Instrument": face-mesh hero and live readouts |
| `c-vitrine.html` | Direction C, "Vitrine": jewellery case hero and analysis |
| `pr4.html` | PR 4 proposal (2026-12-12): landing with the sample demo and scroll story, the sample run, the undertone guess, results with the guess and the try-on board, the About pipeline, the FAQ with search |
| `layout.html` | Design pass (2026-12-20): the layout system on every page at 1440 and 390 px (and 2560), light and dark; the 7.4 s scan, the white-paper step and the phase transitions play. Spec: DESIGN.md “Layout system” |
| `LAYOUT-PLAN.md` | The design pass: what was found, the PR plan, new strings, open questions |
| `shared/` | Shared styles (`base.css`), drawing and colour code (`core.js`), optional photo landmarks |
| `M75-PLAN.md` | The approved M7.5 build plan (rev. 2), the mix of A/B/C chosen per screen |
| `PLAN-optional-features.md` | Two possible Phase 2 features, outside M7.5 |

## How to open them

Serve the folder over HTTP (opening the files straight from disk can block some browser features):

```sh
npx serve docs/design/m75
```

Then open the URL it prints (usually <http://localhost:3000>; if `pnpm dev` is running on that
port, `serve` picks another one). In each direction, the tabs at the top switch between Landing,
Analysis, Refine and Results; **Dark** switches the theme, **Reduced motion** simulates
`prefers-reduced-motion`, and **Replay** re-runs the current screen.

Notes:

- The face is an abstract mannequin drawn in code. On the Analysis screen, "Try it on your own
  photo" runs MediaPipe on a photo you pick; the photo stays in the tab. For that step only, the library and model load from jsDelivr and
  Google Storage (the app self-hosts them, SPEC §4), so it needs a network connection.
- The thumbnails on `index.html` point to a `previews/` folder that is not committed (screenshots
  stay out of the repo), so they show their alt text. Open the direction pages instead.
