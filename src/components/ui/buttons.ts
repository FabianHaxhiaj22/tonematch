/**
 * Button styles (design-direction.md "Buttons"). Class strings, so they work on <button>, <Link>
 * and <label> alike; <Button> and <TextLink> wrap them. Square corners, caps labels, at least
 * 48 px tall. On hover a fill wipes up from the bottom.
 */

const BASE =
  "relative isolate inline-flex min-h-12 items-center justify-center overflow-hidden border border-ink px-8 text-center text-xs font-medium tracking-[0.13em] uppercase";

const WIPE =
  "before:absolute before:inset-0 before:-z-10 before:origin-bottom before:scale-y-0 before:ease-out motion-safe:before:transition-transform motion-safe:before:duration-[450ms] [@media(hover:hover)]:enabled:hover:before:scale-y-100 [@media(hover:hover)]:[&:is(a,label)]:hover:before:scale-y-100";

/** Disabled: solid muted colours rather than opacity, so nothing shows through. */
const DISABLED =
  "disabled:pointer-events-none disabled:border-line disabled:bg-sunken disabled:text-muted";

/** Primary: solid ink. */
export const BUTTON_PRIMARY = `${BASE} ${WIPE} bg-ink text-on-ink before:bg-ink-hover ${DISABLED}`;

/** Secondary: a 1 px ink outline that fills with ink. */
export const BUTTON_OUTLINE = `${BASE} ${WIPE} text-ink before:bg-ink motion-safe:transition-colors [@media(hover:hover)]:enabled:hover:text-on-ink [@media(hover:hover)]:[&:is(a,label)]:hover:text-on-ink ${DISABLED}`;

/** Tertiary: caps text with an underline that redraws on hover. At least 44 px tall. */
export const BUTTON_TEXT =
  "min-h-11 text-xs font-medium tracking-[0.13em] text-ink uppercase underline decoration-1 underline-offset-8 [@media(hover:hover)]:hover:decoration-2";
