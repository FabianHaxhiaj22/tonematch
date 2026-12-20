/**
 * Button styles (DESIGN.md "Components"). Class strings rather than components, so they work on
 * <button>, <Link> and <label> alike. M7.5: the control radius (`rounded-control`, 10 px) and a
 * short colour / lift transition on hover-capable devices (`motion-safe` only).
 */

/** Shared hover behaviour: a 1 px lift with the raised shadow, only where hover exists. */
const HOVER =
  "motion-safe:transition-[translate,box-shadow,background-color] motion-safe:duration-200 motion-safe:ease-out motion-safe:[@media(hover:hover)]:hover:-translate-y-px";

/**
 * Disabled (M7.5 design pass, DESIGN.md "Cards, panels and buttons"): solid muted colours rather
 * than opacity, so nothing behind the button shows through, and no hover lift.
 */
const DISABLED =
  "disabled:pointer-events-none disabled:border disabled:border-line disabled:bg-sunken disabled:text-muted";

/** Primary: ink fill, control radius, tracked capitals, at least 48 px tall. */
export const BUTTON_PRIMARY = `inline-flex min-h-12 items-center justify-center rounded-control bg-ink px-7 text-sm font-medium tracking-[0.14em] text-on-ink uppercase ${HOVER} [@media(hover:hover)]:hover:shadow-raised ${DISABLED}`;

/** Secondary: same shape, ink outline on the page background. */
export const BUTTON_OUTLINE = `inline-flex min-h-12 items-center justify-center rounded-control border border-ink px-7 text-sm font-medium tracking-[0.14em] text-ink uppercase ${HOVER} [@media(hover:hover)]:hover:bg-surface ${DISABLED}`;

/** Text action: an underlined accent link-button, at least 44 px tall. */
export const BUTTON_TEXT = "min-h-11 text-sm text-accent underline underline-offset-4";
