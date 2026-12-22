/**
 * Is each sampled region actually skin? A fringe, loose hair or a hand's shadow inside a region
 * would otherwise be read as the person's colour: it skews depth and can fake a cheek redness.
 * Regions are compared with each other, never with a fixed skin colour, so the check doesn't
 * depend on skin depth. Pure: medians and pixel colours in, region names out.
 *
 * Limit: something of nearly the same colour as the skin (a bare hand) can't be told apart.
 */
import { chroma, hueAngle, type Lab } from "@/lib/color";
import {
  COVER_MAX_DARKER_L,
  COVER_MAX_DELTA_AB,
  COVER_MAX_LIGHTER_L,
  COVER_MIN_SKIN_CHROMA,
  COVER_MIN_SKIN_FRACTION,
  COVER_PIXEL_TOLERANCE,
  COVER_SKIN_HUE_DEG,
  type RegionName,
} from "./config";

export type CoverInput = {
  /** Median colour of each region's kept pixels; null when none were kept. */
  medians: Record<RegionName, Lab | null>;
  /** Every pixel colour of a region, before any filtering. */
  pixels: Record<RegionName, readonly Lab[]>;
};

const NAMES: readonly RegionName[] = ["rightCheek", "leftCheek", "forehead"];

/** A colour skin can have at all: some chroma, in the red-to-yellow range. */
function plausibleSkin(c: Lab): boolean {
  if (chroma(c) < COVER_MIN_SKIN_CHROMA) return false;
  const hue = hueAngle(c);
  return hue >= COVER_SKIN_HUE_DEG.min && hue <= COVER_SKIN_HUE_DEG.max;
}

/**
 * a* difference that counts as evidence. A cheek redder than the forehead is blush or flushing,
 * not a covering, so that direction is ignored (the redness rule in ./weights handles it).
 */
function redness(c: Lab, ref: Lab, name: RegionName, refName: RegionName): number {
  const d = c.a - ref.a;
  if (name === "forehead" && refName !== "forehead") return Math.max(0, d);
  if (name !== "forehead" && refName === "forehead") return Math.min(0, d);
  return d;
}

type Limits = { darker: number; lighter: number; ab: number };

/** Whether `c` could be the same skin as `ref`, `da` being the a* difference that counts. */
function alike(c: Lab, ref: Lab, da: number, { darker, lighter, ab }: Limits): boolean {
  const dL = c.L - ref.L;
  return -dL <= darker && dL <= lighter && Math.hypot(da, c.b - ref.b) <= ab;
}

const darkerLimit = (name: RegionName) =>
  name === "forehead" ? COVER_MAX_DARKER_L.forehead : COVER_MAX_DARKER_L.cheek;

/** True if two region medians agree; the tighter limit applies when one is the forehead. */
function medianAlike(p: Lab, q: Lab, [pName, qName]: readonly [RegionName, RegionName]): boolean {
  const limit = Math.min(darkerLimit(pName), darkerLimit(qName));
  const da = redness(p, q, pName, qName);
  return alike(p, q, da, { darker: limit, lighter: limit, ab: COVER_MAX_DELTA_AB });
}

/**
 * The regions that can be trusted as skin: those that agree with at least one other region. When
 * none agree, the lightest one (what covers a face is usually darker than it). The same holds
 * when the lightest is far lighter than the agreeing ones: hair over both cheeks must not
 * outvote a bare forehead.
 */
function skinAnchors(medians: CoverInput["medians"]): RegionName[] {
  const plausible = NAMES.filter((n) => medians[n] && plausibleSkin(medians[n]!));
  const agreeing = plausible.filter((n) =>
    plausible.some((m) => m !== n && medianAlike(medians[n]!, medians[m]!, [n, m])),
  );
  const lightest = [...plausible].sort((p, q) => medians[q]!.L - medians[p]!.L)[0];
  if (!lightest) return [];
  const outvoted =
    !agreeing.includes(lightest) &&
    agreeing.every((n) => medians[lightest]!.L - medians[n]!.L > COVER_MAX_LIGHTER_L);
  return agreeing.length === 0 || outvoted ? [lightest] : agreeing;
}

const mean = (labs: readonly Lab[]): Lab => ({
  L: labs.reduce((s, c) => s + c.L, 0) / labs.length,
  a: labs.reduce((s, c) => s + c.a, 0) / labs.length,
  b: labs.reduce((s, c) => s + c.b, 0) / labs.length,
});

/** The regions something is in front of, in NAMES order. Empty when it can't be judged. */
export function coveredRegions({ medians, pixels }: CoverInput): RegionName[] {
  const anchors = skinAnchors(medians);
  if (anchors.length === 0) return [];
  return NAMES.filter((name) => {
    const others = anchors.filter((a) => a !== name);
    if (others.length === 0) return false;
    const reference = mean(others.map((a) => medians[a]!));
    // Compared as with a cheek when any cheek is in the reference: that is the stricter side.
    const refName = others.find((a) => a !== "forehead") ?? "forehead";
    const limits = {
      darker: darkerLimit(name),
      lighter: COVER_MAX_LIGHTER_L,
      ab: COVER_MAX_DELTA_AB,
    };
    const fits = (c: Lab, l: Limits) =>
      alike(c, reference, redness(c, reference, name, refName), l);
    const own = medians[name];
    if (own && !anchors.includes(name) && !fits(own, limits)) return true;
    const all = pixels[name];
    if (all.length === 0) return false;
    const loose = {
      darker: limits.darker + COVER_PIXEL_TOLERANCE.L,
      lighter: limits.lighter + COVER_PIXEL_TOLERANCE.L,
      ab: limits.ab + COVER_PIXEL_TOLERANCE.ab,
    };
    return all.filter((c) => fits(c, loose)).length / all.length < COVER_MIN_SKIN_FRACTION;
  });
}
