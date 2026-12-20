"use client";

import { useId } from "react";

export type RingMetal =
  | "yellow-gold"
  | "rose-gold"
  | "copper-brass"
  | "white-gold"
  | "silver"
  | "platinum"
  | "mixed-metals";

type Single = Exclude<RingMetal, "mixed-metals">;

/** Where the face gradient's colours sit, left to right: dark · mid · light · mid · dark · mid. */
const FACE_STOPS = [
  [0, "dark"],
  [0.22, "mid"],
  [0.42, "light"],
  [0.5, "light"],
  [0.7, "mid"],
  [0.9, "dark"],
  [1, "mid"],
] as const;
const SIDE_STOPS = [
  [0, "dark"],
  [0.5, "mid"],
  [1, "dark"],
] as const;

const BAND_BACK = "M44,112 A76,34 0 0 1 196,112 L196,136 A76,34 0 0 0 44,136 Z";
const BAND_FRONT = "M44,112 A76,34 0 0 0 196,112 L196,136 A76,34 0 0 1 44,136 Z";

/** One band, drawn in a 240 × 240 space. Gradient ids are unique per instance. */
function Band({ metal }: { metal: Single }) {
  const id = useId();
  const stops = (list: typeof FACE_STOPS | typeof SIDE_STOPS) =>
    list.map(([offset, tone]) => (
      <stop
        key={offset}
        offset={offset}
        style={{ stopColor: `var(--tm-metal-${metal}-${tone})` }}
      />
    ));
  return (
    <>
      <defs>
        <linearGradient id={`${id}f`} gradientUnits="userSpaceOnUse" x1="40" x2="200" y1="0" y2="0">
          {stops(FACE_STOPS)}
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="0">
          {stops(SIDE_STOPS)}
        </linearGradient>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}v`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.28" />
        </linearGradient>
        <filter id={`${id}s`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>
      <ellipse cx="120" cy="180" rx="76" ry="12" opacity="0.3" filter={`url(#${id}s)`} />
      <path d={BAND_BACK} fill={`url(#${id}b)`} />
      <path d={BAND_BACK} opacity="0.22" />
      <path d={BAND_FRONT} fill={`url(#${id}f)`} />
      <path d={BAND_FRONT} fill={`url(#${id}v)`} />
      <ellipse
        cx="120"
        cy="112"
        rx="76"
        ry="34"
        fill="none"
        stroke={`url(#${id}f)`}
        strokeWidth="1.6"
      />
      <path
        d="M54,121 A68,30 0 0 0 186,121"
        fill="none"
        stroke={`url(#${id}h)`}
        strokeWidth="2.2"
      />
    </>
  );
}

/** A metal as a ring. Decorative: the metal's name is always written next to it. */
export function Ring({ metal, className }: { metal: RingMetal; className?: string }) {
  return (
    <svg viewBox="0 0 240 240" aria-hidden="true" className={`tm-ring ${className ?? ""}`}>
      {metal === "mixed-metals" ? (
        <>
          <g transform="translate(-10 10) scale(0.82)">
            <Band metal="silver" />
          </g>
          <g transform="translate(52 34) scale(0.82)">
            <Band metal="yellow-gold" />
          </g>
        </>
      ) : (
        <Band metal={metal} />
      )}
    </svg>
  );
}
