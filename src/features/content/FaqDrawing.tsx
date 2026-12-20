import { round } from "@/lib/svg";

/**
 * Line drawings for the FAQ's side panel (redesign milestone 7): one small picture per question,
 * drawn in with CSS (`d` strokes draw, `f` fills fade in; see globals.css "FAQ drawings"). All are
 * decorative: the answer is the text. Colours are ink with skin-tone fills from the design tokens.
 */
export const FAQ_DRAWINGS = {
  photo: "lock",
  saved: "box",
  delete: "cross",
  accuracy: "sun",
  differ: "two",
  both: "two",
  mst: "scale",
  lighting: "sun",
  calibration: "paper",
  heic: "phone",
  makeup: "makeup",
  languages: "speech",
  free: "tag",
} as const satisfies Record<string, string>;

export type FaqDrawingKind = (typeof FAQ_DRAWINGS)[keyof typeof FAQ_DRAWINGS];

const TONES = ["#f3d7c2", "#e3b796", "#c08a67", "#a06b4a", "#7a4a30", "#4a2c1c"];

function D(props: React.SVGProps<SVGPathElement>) {
  return <path className="d" pathLength={1} fill="none" {...props} />;
}

export function FaqDrawing({ kind }: { kind: FaqDrawingKind }) {
  const common = { stroke: "#151413", strokeWidth: 1.5, "aria-hidden": true } as const;
  switch (kind) {
    case "lock":
      return (
        <svg viewBox="0 0 120 150" {...common}>
          <D d="M20 64h80v70H20zM36 64V44a24 24 0 0 1 48 0v20" />
          <circle className="f" cx={60} cy={96} r={7} fill="#151413" />
          <rect className="f" x={58} y={100} width={4} height={16} fill="#151413" />
        </svg>
      );
    case "box":
      return (
        <svg viewBox="0 0 160 150" {...common}>
          <D d="M20 50h120v80H20zM20 50l20-25h80l20 25M60 50v22h40V50" />
        </svg>
      );
    case "cross":
      return (
        <svg viewBox="0 0 150 150" {...common}>
          <D d="M30 30l90 90M120 30l-90 90" />
          <D d="M20 20h110v110H20z" />
        </svg>
      );
    case "sun":
      return (
        <svg viewBox="0 0 150 150" {...common}>
          <circle className="d" pathLength={1} cx={75} cy={75} r={26} fill="none" />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4;
            const c = Math.cos(a);
            const s = Math.sin(a);
            return (
              <D
                key={i}
                d={`M${round(75 + c * 40)} ${round(75 + s * 40)}L${round(75 + c * 58)} ${round(75 + s * 58)}`}
              />
            );
          })}
          <circle className="f" cx={75} cy={75} r={14} fill="#e0a526" />
        </svg>
      );
    case "two":
      return (
        <svg viewBox="0 0 200 150" {...common}>
          <rect className="f" x={10} y={25} width={80} height={100} fill="#c9a27f" />
          <rect className="f" x={110} y={25} width={80} height={100} fill="#b8865f" />
          <D d="M10 25h80v100H10zM110 25h80v100h-80zM96 75h8" />
        </svg>
      );
    case "scale":
      return (
        <svg viewBox="0 0 240 150" {...common}>
          {TONES.map((c, i) => (
            <rect className="f" key={c} x={i * 40} y={40} width={40} height={70} fill={c} />
          ))}
          <D d="M0 40h240v70H0z" />
        </svg>
      );
    case "paper":
      return (
        <svg viewBox="0 0 160 150" {...common}>
          <rect className="f" x={20} y={20} width={80} height={110} fill="#fff" />
          <D d="M20 20h80v110H20zM110 50h30v80h-30z" />
          <rect className="f" x={110} y={50} width={30} height={80} fill="#c08a67" />
        </svg>
      );
    case "phone":
      return (
        <svg viewBox="0 0 120 150" {...common}>
          <D d="M30 15h60a8 8 0 0 1 8 8v104a8 8 0 0 1-8 8H30a8 8 0 0 1-8-8V23a8 8 0 0 1 8-8zM50 125h20" />
          <circle className="f" cx={60} cy={62} r={20} fill="#e3b796" />
        </svg>
      );
    case "makeup":
      return (
        <svg viewBox="0 0 200 150" {...common}>
          <circle className="f" cx={80} cy={75} r={48} fill="#c08a67" />
          <circle className="f" cx={120} cy={75} r={48} fill="#e3b796" opacity={0.8} />
          <circle className="d" pathLength={1} cx={80} cy={75} r={48} fill="none" />
          <circle className="d" pathLength={1} cx={120} cy={75} r={48} fill="none" />
        </svg>
      );
    case "speech":
      return (
        <svg viewBox="0 0 200 150" {...common}>
          <D d="M20 20h100v60H60l-20 20V80H20zM90 60h90v60h-20v20l-20-20H90z" />
        </svg>
      );
    case "tag":
      return (
        <svg viewBox="0 0 160 150" {...common}>
          <D d="M20 20h60l60 60-50 50-60-60zM50 45h2" />
          <circle className="f" cx={51} cy={46} r={5} fill="#151413" />
        </svg>
      );
  }
}
