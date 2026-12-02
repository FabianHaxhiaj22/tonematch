/**
 * Paints the landing mannequin into a 2D canvas (M7.5). Ported unchanged from the M7.5 prototype
 * A `TM.paintMannequin`, which the owners chose to keep exactly as it looks: an abstract face with
 * closed eyes, soft brows, lips, a bob of hair and a plain garment. No identity, no realistic
 * features. The coordinates are the artwork's proportions (drawing data), relative to the face
 * geometry from src/lib/mannequin.
 */
import type { MannequinFace } from "@/lib/mannequin";

/** Illustration colours of the prototype's story frame (not data, never a person's colour). */
export const MANNEQUIN_COLOURS = { garment: "#d7cbb9", hair: "#2b221d" } as const;

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function paintMannequin(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  face: MannequinFace,
  skinHex: string,
  {
    garment = MANNEQUIN_COLOURS.garment,
    hair = MANNEQUIN_COLOURS.hair,
  }: { garment?: string; hair?: string } = {},
) {
  const ox = (W - face.aspect * H) / 2;
  const X = (x: number) => ox + x * H;
  const Y = (y: number) => y * H;
  const { cx, cy, rx, ry } = face;
  const [r, g, b] = hexToRgb(skinHex);
  const shade = (k: number) =>
    `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`;
  // hair (back): a soft full shape behind the head and neck, reads as a bob
  ctx.beginPath();
  ctx.ellipse(X(cx), Y(cy + 0.02 * ry), 1.2 * rx * H, 1.12 * ry * H, 0, 0, Math.PI * 2);
  ctx.fillStyle = hair;
  ctx.fill();
  // shoulders + garment
  ctx.beginPath();
  ctx.moveTo(X(cx - 0.5), H);
  ctx.bezierCurveTo(X(cx - 0.42), Y(0.84), X(cx - 0.26), Y(0.79), X(cx - 0.09), Y(0.78));
  ctx.lineTo(X(cx + 0.09), Y(0.78));
  ctx.bezierCurveTo(X(cx + 0.26), Y(0.79), X(cx + 0.42), Y(0.84), X(cx + 0.5), H);
  ctx.closePath();
  ctx.fillStyle = garment;
  ctx.fill();
  // neck
  const ng = ctx.createLinearGradient(0, Y(cy + 0.6 * ry), 0, Y(0.82));
  ng.addColorStop(0, shade(0.72));
  ng.addColorStop(0.4, shade(0.9));
  ng.addColorStop(1, shade(0.95));
  ctx.beginPath();
  ctx.moveTo(X(cx - 0.42 * rx), Y(cy + 0.55 * ry));
  ctx.lineTo(X(cx - 0.47 * rx), Y(0.79));
  ctx.quadraticCurveTo(X(cx), Y(0.83), X(cx + 0.47 * rx), Y(0.79));
  ctx.lineTo(X(cx + 0.42 * rx), Y(cy + 0.55 * ry));
  ctx.closePath();
  ctx.fillStyle = ng;
  ctx.fill();
  // face
  ctx.beginPath();
  face.contour.forEach((p, i) => (i ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y))));
  ctx.closePath();
  const fg = ctx.createRadialGradient(
    X(cx - 0.25 * rx),
    Y(cy - 0.3 * ry),
    rx * H * 0.1,
    X(cx),
    Y(cy),
    ry * H * 1.15,
  );
  fg.addColorStop(0, shade(1.08));
  fg.addColorStop(0.55, shade(1));
  fg.addColorStop(1, shade(0.8));
  ctx.fillStyle = fg;
  ctx.fill();
  // hair (front fringe over the hairline)
  ctx.beginPath();
  const tl = face.contour[34]!;
  const tr = face.contour[6]!;
  ctx.moveTo(X(tl.x) - 0.04 * rx * H, Y(tl.y));
  ctx.bezierCurveTo(
    X(cx - 0.9 * rx),
    Y(cy - 1.15 * ry),
    X(cx + 0.9 * rx),
    Y(cy - 1.15 * ry),
    X(tr.x) + 0.04 * rx * H,
    Y(tr.y),
  );
  ctx.bezierCurveTo(
    X(cx + 0.55 * rx),
    Y(face.hairline - 0.06 * ry),
    X(cx + 0.25 * rx),
    Y(face.hairline + 0.03 * ry),
    X(cx - 0.1 * rx),
    Y(face.hairline),
  );
  ctx.bezierCurveTo(
    X(cx - 0.45 * rx),
    Y(face.hairline - 0.02 * ry),
    X(cx - 0.8 * rx),
    Y(cy - 0.5 * ry),
    X(tl.x) - 0.04 * rx * H,
    Y(tl.y),
  );
  ctx.fillStyle = hair;
  ctx.fill();
  // serene features: closed-eye arcs, soft brows, lips, nose shadow
  ctx.lineCap = "round";
  ctx.strokeStyle = shade(0.55);
  ctx.lineWidth = Math.max(1, H * 0.003);
  for (const sx of [-1, 1]) {
    const ex = cx + sx * 0.4 * rx;
    const ey = cy - 0.08 * ry;
    ctx.beginPath();
    ctx.ellipse(X(ex), Y(ey), 0.14 * rx * H, 0.035 * ry * H, 0, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  ctx.strokeStyle = shade(0.5);
  ctx.lineWidth = Math.max(1.2, H * 0.006);
  for (const br of [face.features.browL, face.features.browR]) {
    ctx.beginPath();
    br.forEach((p, i) => (i ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y))));
    ctx.stroke();
  }
  ctx.strokeStyle = shade(0.72);
  ctx.lineWidth = Math.max(1, H * 0.0025);
  ctx.beginPath();
  ctx.moveTo(X(cx + 0.03 * rx), Y(cy + 0.02 * ry));
  ctx.quadraticCurveTo(X(cx + 0.09 * rx), Y(cy + 0.17 * ry), X(cx + 0.02 * rx), Y(cy + 0.22 * ry));
  ctx.stroke();
  ctx.fillStyle = `rgb(${Math.round(r * 0.78 + 30)},${Math.round(g * 0.62)},${Math.round(b * 0.62)})`;
  ctx.beginPath();
  ctx.ellipse(X(cx), Y(cy + 0.43 * ry), 0.3 * rx * H, 0.055 * ry * H, 0, 0, Math.PI * 2);
  ctx.fill();
}
