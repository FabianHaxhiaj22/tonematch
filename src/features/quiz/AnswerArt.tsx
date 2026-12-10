import { useId } from "react";
import { ART_GOLD_STOPS, ART_SILVER_STOPS, type GradientStops } from "@/components/brand/metals";
import type { AnswerArt as Art, ArtMetal } from "@/lib/quiz";

/**
 * The small illustration on a refine answer card (M7.5, prototype C): decorative, so it's hidden
 * from assistive tech; the card's label says the same in words. Drawn in a 120 × 90 box. What to
 * draw (and every colour) comes from `answerArt` in src/lib/quiz.
 */
export function AnswerArt({ art }: { art: Art }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 120 90"
      // The wrist runs off both edges, so it fills the 16 : 9 frame; the others are drawn whole.
      preserveAspectRatio={art.kind === "veins" ? "xMidYMid slice" : "xMidYMid meet"}
      aria-hidden="true"
      focusable="false"
      className="block size-full"
    >
      {art.kind === "unsure" && <Unsure />}
      {art.kind === "veins" && <Veins id={id} skin={art.skin} veins={art.veins} />}
      {art.kind === "cast" && <Cast id={id} skin={art.skin} tinted={art.tinted} />}
      {art.kind === "metal" && <Metals id={id} skin={art.skin} metals={art.metals} />}
      {art.kind === "fabric" && <Fabrics skin={art.skin} fabrics={art.fabrics} />}
    </svg>
  );
}

/** A dashed circle with a question mark, in the text colour (works in both themes). */
function Unsure() {
  return (
    <g fill="none" stroke="currentColor">
      <circle cx="60" cy="45" r="28" strokeOpacity="0.35" strokeDasharray="4 5" />
      <path
        d="M52 37.5a8 8 0 1 1 11.5 7.2c-2.3 1.1-3.5 2.6-3.5 5v2.3"
        strokeOpacity="0.6"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="60" cy="59" r="2" fill="currentColor" fillOpacity="0.6" stroke="none" />
    </g>
  );
}

/** The inside of a wrist in the skin colour, with two veins. */
function Veins({ id, skin, veins }: { id: string; skin: string; veins: readonly string[] }) {
  return (
    <>
      <defs>
        <linearGradient id={`arm${id}`} x1="0" x2="1">
          <stop offset="0" stopColor={skin} />
          <stop offset="1" stopColor={skin} stopOpacity="0.88" />
        </linearGradient>
      </defs>
      <path d="M-5 70 C30 52 70 46 125 30 L125 72 C80 84 40 90 -5 96Z" fill={`url(#arm${id})`} />
      <path
        d="M-5 70 C30 52 70 46 125 30"
        fill="none"
        stroke="#000"
        strokeOpacity="0.08"
        strokeWidth="2"
      />
      {veins.map((c, i) => (
        <path
          key={i}
          d={`M${4 + i * 6} ${82 - i * 2} C40 ${70 - i * 6} 72 ${64 - i * 8} 122 ${48 - i * 4}`}
          fill="none"
          stroke={c}
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.75"
        />
      ))}
    </>
  );
}

/** The skin with the answer's daylight cast, and the plain skin as a small disc beside it. */
function Cast({ id, skin, tinted }: { id: string; skin: string; tinted: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`sheen${id}`} cx="0.35" cy="0.3">
          <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="45" r="32" fill={tinted} />
      <circle cx="60" cy="45" r="32" fill={`url(#sheen${id})`} />
      <circle cx="92" cy="70" r="11" fill={skin} stroke="var(--tm-surface)" strokeWidth="3" />
    </>
  );
}

const STOPS: Record<ArtMetal, GradientStops> = { gold: ART_GOLD_STOPS, silver: ART_SILVER_STOPS };

/** The skin as a disc with one ring (gold or silver) or both next to it. */
function Metals({ id, skin, metals }: { id: string; skin: string; metals: readonly ArtMetal[] }) {
  const two = metals.length > 1;
  return (
    <>
      <circle cx={two ? 60 : 52} cy="45" r="27" fill={skin} />
      {metals.map((m, i) => (
        <g key={m}>
          <defs>
            <linearGradient id={`${m}${id}`} x1="0" x2="1" y1="0" y2="1">
              {STOPS[m].map(([offset, colour]) => (
                <stop key={offset} offset={offset} stopColor={colour} />
              ))}
            </linearGradient>
          </defs>
          <circle
            cx={two ? 34 + i * 52 : 80}
            cy={two ? 68 : 58}
            r={two ? 15 : 19}
            fill="none"
            stroke={`url(#${m}${id})`}
            strokeWidth="6"
          />
        </g>
      ))}
    </>
  );
}

/** Folded fabric swatches with the skin as a disc in front. */
function Fabrics({ skin, fabrics }: { skin: string; fabrics: readonly string[] }) {
  const two = fabrics.length > 1;
  const w = two ? 34 : 50;
  return (
    <>
      {fabrics.map((c, i) => (
        <g key={c} transform={`translate(${two ? 14 + i * 34 : 28},14)`}>
          <path d={`M0 0h${w}v62H0z`} fill={c} stroke="rgb(0 0 0 / 12%)" />
          <path d={`M${w} 0l-10 14v48`} fill="none" stroke="rgb(0 0 0 / 8%)" />
        </g>
      ))}
      <circle
        cx={two ? 96 : 92}
        cy="58"
        r="17"
        fill={skin}
        stroke="var(--tm-surface)"
        strokeWidth="3"
      />
    </>
  );
}
