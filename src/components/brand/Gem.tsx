"use client";

import { useId } from "react";
import { GEM_STOPS, type GemStone } from "./gems";

const SIDES = 8;
/** Light comes from the upper left, in SVG angle degrees. */
const LIGHT_DEG = 225;

const point = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`;
};
const corners = (r: number, offset: number) =>
  Array.from({ length: SIDES }, (_, i) => point(r, (i * 360) / SIDES + offset));

const OUTER = corners(86, 0);
const MIDDLE = corners(66, 22.5);
const TABLE = corners(42, 22.5);

/** The facets of a round brilliant seen from above: points, the angle it faces, and its tone. */
const FACETS = Array.from({ length: SIDES }, (_, i) => {
  const j = (i + 1) % SIDES;
  const prev = (i + SIDES - 1) % SIDES;
  const at = (i * 360) / SIDES;
  return [
    { points: [OUTER[i], OUTER[j], MIDDLE[i]].join(" "), facing: at + 22.5, tone: 2 },
    { points: [OUTER[i], MIDDLE[i], TABLE[i], MIDDLE[prev]].join(" "), facing: at, tone: 1 },
    { points: [MIDDLE[i], TABLE[i], TABLE[j]].join(" "), facing: at + 45, tone: 1 },
  ] as const;
}).flat();

/** White on facets towards the light, black on those away from it. */
function shade(facing: number) {
  const s = Math.cos(((facing - LIGHT_DEG) * Math.PI) / 180);
  return {
    fill: s > 0 ? "#fff" : "#000",
    opacity: (Math.abs(s) * (s > 0 ? 0.45 : 0.35)).toFixed(2),
  };
}

/** A gemstone as a cut stone (a pearl as a sphere). Decorative: its name is written beside it. */
export function Gem({ stone, className }: { stone: GemStone; className?: string }) {
  const id = useId();
  const [highlight, body, shadow] = GEM_STOPS[stone];
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id={id} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor={highlight} />
          <stop offset="0.6" stopColor={body} />
          <stop offset="1" stopColor={shadow} />
        </radialGradient>
      </defs>
      {stone === "pearl" ? (
        <circle r="78" fill={`url(#${id})`} />
      ) : (
        <>
          <polygon points={OUTER.join(" ")} fill={shadow} />
          {FACETS.map((f) => (
            <g key={f.points}>
              <polygon points={f.points} fill={f.tone === 2 ? shadow : body} />
              <polygon points={f.points} {...shade(f.facing)} />
            </g>
          ))}
          <polygon
            points={TABLE.join(" ")}
            fill={`url(#${id})`}
            stroke={highlight}
            strokeOpacity="0.5"
          />
          <polygon
            points={OUTER.join(" ")}
            fill="none"
            stroke={highlight}
            strokeOpacity="0.35"
            strokeWidth="0.6"
          />
          <path
            className="tm-spark"
            d="M-30,-58 l4,12 12,4 -12,4 -4,12 -4,-12 -12,-4 12,-4z"
            fill="#fff"
          />
        </>
      )}
    </svg>
  );
}
