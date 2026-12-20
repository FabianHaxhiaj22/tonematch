"use client";

import { useMemo, type CSSProperties } from "react";
import { useT } from "@/i18n/useT";
import { round } from "@/lib/svg";
import { syntheticFace, type MannequinFace } from "@/lib/mannequin";

/** One skin sample: where it sits on the drawing (0–1 each way) and the colour shown. */
export type MeshSample = {
  id: "forehead" | "leftCheek" | "rightCheek";
  x: number;
  y: number;
  hex: string;
};

const centroid = (poly: readonly { x: number; y: number }[]) => ({
  x: poly.reduce((s, p) => s + p.x, 0) / poly.length,
  y: poly.reduce((s, p) => s + p.y, 0) / poly.length,
});

/**
 * Where the three samples sit on the drawing, from the mannequin's own regions: the same three
 * areas the analysis reads (forehead and both cheeks). Left and right are as you see them.
 */
export function samplePoints(face: MannequinFace) {
  const forehead = centroid(face.regions.forehead);
  const a = centroid(face.regions.leftCheek);
  const b = centroid(face.regions.rightCheek);
  const [left, right] = a.x < b.x ? [a, b] : [b, a];
  return {
    forehead: { id: "forehead" as const, ...forehead },
    leftCheek: { id: "leftCheek" as const, ...left },
    rightCheek: { id: "rightCheek" as const, ...right },
    aspect: face.aspect,
  };
}

/** The mannequin's mesh as inline SVG (drawing units: height 1). Decorative; named by its parent. */
export function FaceMesh({ className = "", style }: { className?: string; style?: CSSProperties }) {
  const face = useMemo(() => syntheticFace(), []);
  const t = useT();
  return (
    <svg
      viewBox={`0 0 ${round(face.aspect)} 1`}
      role="img"
      aria-label={t("home.hero.meshLabel")}
      className={className}
      style={style}
    >
      <g
        stroke="#fff"
        strokeOpacity={0.5}
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
        fill="none"
      >
        {face.edges.map(([i, j]) => (
          <line
            key={`${i}-${j}`}
            x1={round(face.points[i]!.x)}
            y1={round(face.points[i]!.y)}
            x2={round(face.points[j]!.x)}
            y2={round(face.points[j]!.y)}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
      <g fill="#fff">
        {face.points.map((p, i) => (
          <circle key={i} cx={round(p.x)} cy={round(p.y)} r={0.003} />
        ))}
      </g>
    </svg>
  );
}
