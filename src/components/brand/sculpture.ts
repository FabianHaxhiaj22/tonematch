/**
 * The landing mannequin's palette (M7.5, D-043): one monochrome sand-and-gold "sculpture", so no
 * skin tone looks like the default (owners, 2026-12-02). Illustration colours only, drawn on the
 * night surface; never data and never a person's colour.
 */

/** Face and shoulders: light sand at the lit top left → warm gold → bronze in the shadow. */
export const SCULPT_SKIN = { light: "#f1e4c8", mid: "#cfb07a", dark: "#8e6c3c" } as const;

/** Hair and the darker carved details (brows, closed eyelids, nose lines), one deeper bronze. */
export const SCULPT_DEEP = { light: "#7a5e36", dark: "#4a3820" } as const;

/** Lips: a shade darker than the face, same hue (monochrome). */
export const SCULPT_LIPS = "#a8834c";

/** The mesh: a faint copy always visible, and a bright copy the scan reveals. */
export const MESH_GOLD = { faint: "#d9bc80", bright: "#f3dca0" } as const;

/** The scan line and its trailing glow. */
export const SCAN_LIGHT = "#f6e7b8";
