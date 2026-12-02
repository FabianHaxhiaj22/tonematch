import { METAL_STOPS, SILVER_STOPS } from "./metals";

/**
 * An SVG <linearGradient> in a metal's illustration colours (brand/metals.ts). Put it inside
 * <defs> and reference it with `url(#id)`. Unknown ids fall back to silver.
 */
export function MetalGradient({
  id,
  metal,
  vertical = false,
}: {
  id: string;
  metal: string;
  vertical?: boolean;
}) {
  const stops = METAL_STOPS[metal] ?? SILVER_STOPS;
  return (
    <linearGradient id={id} x1="0" y1="0" x2={vertical ? "0" : "1"} y2={vertical ? "1" : "0.6"}>
      {stops.map(([offset, color]) => (
        <stop key={offset} offset={offset} stopColor={color} />
      ))}
    </linearGradient>
  );
}
