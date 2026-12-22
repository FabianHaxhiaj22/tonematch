"use client";

import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useId } from "react";
import { DURATION_S, EASE_SPRING } from "@/components/motion/config";
import { useT } from "@/i18n/useT";
import { dialAngle, dialPoint } from "@/lib/results/dial";
import { round } from "@/lib/svg";

/** Drawing space and the arc (centre, radius) inside it. */
const VIEW = { w: 280, h: 172 } as const;
const C = { x: 140, y: 146 } as const;
const R = 108;
/** Tick marks every this many degrees along the arc; the middle (neutral) tick is longer. */
const TICK_STEP_DEG = 22.5;
const TICK = { inner: R - 18, outer: R - 10, longInner: R - 26 } as const;
/** The arc's colours, cool (rose) → neutral → warm (gold). Illustration only. */
const ARC_STOPS = ["#c88a86", "#e6d6bd", "#d4b172"] as const;
/** The needle reaches this far, and starts the animation pointing at neutral. */
const NEEDLE = R - 30;

/**
 * The undertone dial (M7.5, from the owners' screenshot): a half circle from cool through neutral
 * to warm with a needle at the fused undertone score. Decorative (`aria-hidden`): the heading says
 * the undertone in words. The needle swings in from neutral once; with reduced motion it is drawn
 * at its value.
 */
const roundPoint = (p: { x: number; y: number }) => ({ x: round(p.x), y: round(p.y) });

export function UndertoneDial({ score }: { score: number }) {
  const t = useT();
  const reduced = useReducedMotion();
  const id = useId().replace(/[^\w-]/g, "");
  const left = { x: C.x - R, y: C.y };
  const right = { x: C.x + R, y: C.y };
  const marker = roundPoint(dialPoint(score, C.x, C.y, R));
  const tip = roundPoint(dialPoint(score, C.x, C.y, NEEDLE));
  const ticks: { deg: number; long: boolean }[] = [];
  for (let deg = -90; deg <= 90; deg += TICK_STEP_DEG) ticks.push({ deg, long: deg === 0 });

  return (
    <svg
      viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
      aria-hidden="true"
      focusable="false"
      data-testid="undertone-dial"
      data-score={score.toFixed(3)}
      className="w-full max-w-[18rem]"
    >
      <defs>
        <linearGradient id={`${id}-arc`} x1="0" x2="1" y1="0" y2="0">
          {ARC_STOPS.map((c, i) => (
            <stop key={c} offset={i / (ARC_STOPS.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
      </defs>
      <path
        d={`M${round(left.x)} ${round(left.y)}A${R} ${R} 0 0 1 ${round(right.x)} ${round(right.y)}`}
        fill="none"
        stroke={`url(#${id}-arc)`}
        strokeWidth="7"
        strokeLinecap="round"
      />
      {ticks.map(({ deg, long }) => {
        const a = (deg * Math.PI) / 180;
        const r1 = long ? TICK.longInner : TICK.inner;
        return (
          <line
            key={deg}
            x1={round(C.x + r1 * Math.sin(a))}
            y1={round(C.y - r1 * Math.cos(a))}
            x2={round(C.x + TICK.outer * Math.sin(a))}
            y2={round(C.y - TICK.outer * Math.cos(a))}
            stroke="currentColor"
            strokeOpacity={long ? 0.7 : 0.4}
            strokeWidth="1.2"
          />
        );
      })}
      <g className="fill-muted text-[10px] tracking-[0.16em] uppercase">
        <text x={C.x} y={C.y - R - 12} textAnchor="middle">
          {t("undertone.neutral")}
        </text>
        <text x={left.x} y={C.y + 22} textAnchor="middle">
          {t("undertone.cool")}
        </text>
        <text x={right.x} y={C.y + 22} textAnchor="middle">
          {t("undertone.warm")}
        </text>
      </g>
      <line
        x1={left.x - 10}
        x2={left.x + 10}
        y1={C.y + 6}
        y2={C.y + 6}
        stroke="currentColor"
        strokeOpacity="0.5"
      />
      <line
        x1={right.x - 10}
        x2={right.x + 10}
        y1={C.y + 6}
        y2={C.y + 6}
        stroke="currentColor"
        strokeOpacity="0.5"
      />
      <m.g
        style={{ transformOrigin: `${C.x}px ${C.y}px`, transformBox: "view-box" }}
        initial={reduced ? false : { rotate: -dialAngle(score) }}
        animate={{ rotate: 0 }}
        transition={{ duration: DURATION_S.slow, ease: EASE_SPRING, delay: 0.2 }}
      >
        <line
          x1={C.x}
          y1={C.y}
          x2={tip.x}
          y2={tip.y}
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <rect
          x={marker.x - 6}
          y={marker.y - 6}
          width="12"
          height="12"
          className="fill-accent"
          transform={`rotate(45 ${marker.x} ${marker.y})`}
        />
      </m.g>
      <circle cx={C.x} cy={C.y} r="6" className="fill-accent" />
    </svg>
  );
}
