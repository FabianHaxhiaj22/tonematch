/**
 * Motion tokens (docs/DESIGN.md "Motion rules"). The durations and easings are mirrored as CSS
 * custom properties in src/app/globals.css (`--tm-dur-*`, `--tm-ease-*`); a unit test keeps the
 * two in step, so CSS transitions and Motion animations share one timing system.
 * Under `prefers-reduced-motion: reduce` nothing animates at all (see Reveal.tsx).
 */

/** Durations in seconds: colour · button and link fills · UI · reveals · hero lines and count-ups. */
export const DURATION_S = { fast: 0.2, base: 0.45, ui: 0.6, slow: 0.9, hero: 1.2 } as const;

/** "out" (fast start, soft landing): cubic-bezier(0.16, 1, 0.3, 1). */
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

/** "inout", for the page curtain and the slider hint: cubic-bezier(0.65, 0, 0.35, 1). */
export const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;

/** A gentle overshoot for small lifts (a piece rising, a chip settling): cubic-bezier(0.34, 1.4, 0.64, 1). */
export const EASE_SPRING = [0.34, 1.4, 0.64, 1] as const;

/** Stagger between items revealed together: list items · page sections, in seconds. */
export const STAGGER_S = { item: 0.07, section: 0.12 } as const;

/** Length of a fade / rise-in, in seconds. */
export const REVEAL_DURATION_S = DURATION_S.base;

/** How far content rises while it fades in, in px. Small enough to read as "settling", not moving. */
export const REVEAL_RISE_PX = 8;

/** Delay between items revealed one after another (e.g. a list), in seconds. */
export const REVEAL_STAGGER_S = STAGGER_S.item;

/** Ease-out curve used by reveals. */
export const REVEAL_EASE = EASE_OUT;

/**
 * Results page (M6b-2): its sections appear one after another, a little further apart than items
 * in a list so the sequence reads as profile → summary → metals → styles → gemstones.
 */
export const SECTION_STAGGER_S = STAGGER_S.section;
