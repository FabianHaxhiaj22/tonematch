import {
  MESH_GOLD,
  SCAN_LIGHT,
  SCULPT_DEEP,
  SCULPT_LIPS,
  SCULPT_SKIN,
} from "@/components/brand/sculpture";
import faceMesh from "@/data/face-mesh.json";
import type { Point } from "@/lib/analysis/geometry";
import { edgesPath, linePath, placedBox, polygonPath, type Placement } from "@/lib/mesh/draw";
import type { Edge } from "@/lib/mesh/topology";

/**
 * The landing scan art (M7.5, D-043): a monochrome sand-and-gold mannequin drawn from MediaPipe's
 * face mesh itself (outline, closed eyelids, brows, lips), the 478-point mesh over it, the app's
 * sampled regions, and a scan line. A **server component**: the mesh data is rendered into the
 * HTML once and never ships as JavaScript.
 *
 * Animation is pure CSS (globals.css, "Landing scan"): the HTML is the animation's first frame
 * (faint mesh), the scan reveals the bright mesh, the regions fade in; with reduced motion the
 * final state is drawn at once. Decorative: the caption beside it says it in words.
 */

/** Drawing space (4 : 5, the panel's shape). */
const VIEW = { w: 800, h: 1000 } as const;
/** The face is this wide in the drawing, centred, its top this far down. */
const FACE_WIDTH = 380;
const FACE_TOP = 190;

const points: Point[] = faceMesh.points.map(([x, y]) => ({ x: x!, y: y! }));
const at: Placement = { x: (VIEW.w - FACE_WIDTH) / 2, y: FACE_TOP, scale: FACE_WIDTH };
const box = placedBox(points.slice(0, 468), at);
const cx = (box.minX + box.maxX) / 2;
const faceW = box.maxX - box.minX;
const faceH = box.maxY - box.minY;

const MESH = edgesPath(points, faceMesh.edges as unknown as Edge[], at);
const OUTLINE = linePath(points, faceMesh.oval, at, true);
const LIPS = linePath(points, faceMesh.lips, at, true);
const LIDS = [faceMesh.lids.right, faceMesh.lids.left].map((l) => linePath(points, l, at));
const BROWS = [faceMesh.brows.right, faceMesh.brows.left].map((b) => linePath(points, b, at, true));
const NOSE = [faceMesh.nose.bridge, faceMesh.nose.base].map((n) => linePath(points, n, at));
/** The neck: from under the jaw, widening in a soft curve down to the shoulders. */
const NECK_TOP = box.minY + faceH * 0.78;
const NECK_BOTTOM = VIEW.h - 170;
const NECK = [
  `M${cx - faceW * 0.2} ${NECK_TOP}`,
  `C${cx - faceW * 0.19} ${NECK_TOP + 90} ${cx - faceW * 0.22} ${NECK_BOTTOM - 60} ${cx - faceW * 0.34} ${NECK_BOTTOM}`,
  `L${cx + faceW * 0.34} ${NECK_BOTTOM}`,
  `C${cx + faceW * 0.22} ${NECK_BOTTOM - 60} ${cx + faceW * 0.19} ${NECK_TOP + 90} ${cx + faceW * 0.2} ${NECK_TOP}Z`,
].join("");
const REGIONS = Object.values(faceMesh.regions).map((poly) =>
  polygonPath(
    poly.map(([x, y]) => ({ x: x!, y: y! })),
    at,
  ),
);

export function MeshArt({ id }: { id: string }) {
  const g = (name: string) => `${id}-${name}`;
  const url = (name: string) => `url(#${g(name)})`;
  return (
    <svg
      viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
      aria-hidden="true"
      focusable="false"
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <radialGradient id={g("skin")} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor={SCULPT_SKIN.light} />
          <stop offset="0.55" stopColor={SCULPT_SKIN.mid} />
          <stop offset="1" stopColor={SCULPT_SKIN.dark} />
        </radialGradient>
        <linearGradient id={g("neck")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SCULPT_SKIN.dark} />
          <stop offset="0.35" stopColor={SCULPT_SKIN.mid} />
          <stop offset="1" stopColor={SCULPT_SKIN.mid} />
        </linearGradient>
        <radialGradient id={g("hair")} cx="0.4" cy="0.25" r="0.8">
          <stop offset="0" stopColor={SCULPT_DEEP.light} />
          <stop offset="1" stopColor={SCULPT_DEEP.dark} />
        </radialGradient>
        <radialGradient id={g("halo")} cx="0.5" cy="0.42" r="0.5">
          <stop offset="0" stopColor={SCAN_LIGHT} stopOpacity="0.14" />
          <stop offset="1" stopColor={SCAN_LIGHT} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={g("scan")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SCAN_LIGHT} stopOpacity="0" />
          <stop offset="0.97" stopColor={SCAN_LIGHT} stopOpacity="0.28" />
          <stop offset="1" stopColor={SCAN_LIGHT} stopOpacity="0.95" />
        </linearGradient>
        <clipPath id={g("reveal")}>
          <rect className="tm-scan-clip" x="0" y="0" width={VIEW.w} height={VIEW.h} />
        </clipPath>
        <path id={g("mesh")} d={MESH} />
      </defs>

      <rect width={VIEW.w} height={VIEW.h} fill={url("halo")} />

      {/* Neck, then the shoulders over its lower end */}
      <path d={NECK} fill={url("neck")} />
      <ellipse cx={cx} cy={VIEW.h + 90} rx={faceW * 1.3} ry={faceH * 0.72} fill={url("skin")} />
      {/* Hair: one smooth shape behind the head, no texture */}
      <ellipse
        cx={cx}
        cy={box.minY + faceH * 0.34}
        rx={faceW * 0.57}
        ry={faceH * 0.45}
        fill={url("hair")}
      />
      {/* Face, carved details */}
      <path d={OUTLINE} fill={url("skin")} />
      {BROWS.map((d, i) => (
        <path key={i} d={d} fill={SCULPT_DEEP.light} opacity="0.55" />
      ))}
      {LIDS.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={SCULPT_DEEP.dark}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.8"
        />
      ))}
      {NOSE.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={SCULPT_DEEP.light}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.45"
        />
      ))}
      <path d={LIPS} fill={SCULPT_LIPS} />

      {/* The mesh: faint always, bright where the scan has passed */}
      <use
        href={`#${g("mesh")}`}
        fill="none"
        stroke={MESH_GOLD.faint}
        strokeWidth="1"
        opacity="0.22"
      />
      <g clipPath={url("reveal")}>
        <use
          href={`#${g("mesh")}`}
          fill="none"
          stroke={MESH_GOLD.bright}
          strokeWidth="1.1"
          opacity="0.7"
        />
      </g>

      {/* The regions the app samples (cheeks, forehead) */}
      <g className="tm-scan-regions">
        {REGIONS.map((d, i) => (
          <path
            key={i}
            d={d}
            fill={MESH_GOLD.bright}
            fillOpacity="0.35"
            stroke={SCULPT_DEEP.dark}
            strokeWidth="3"
            strokeDasharray="8 6"
            strokeLinejoin="round"
          />
        ))}
      </g>

      <rect className="tm-scan-line" x="0" y="0" width={VIEW.w} height="140" fill={url("scan")} />
    </svg>
  );
}

/** How many points the mesh has (478): for the caption and the counter. */
export const MESH_POINT_COUNT = faceMesh.points.length;
