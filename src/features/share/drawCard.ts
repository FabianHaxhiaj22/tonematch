/**
 * Draws the share card (M6c) on a canvas in the browser and returns it as a PNG. Never on a
 * server (SPEC §3, §4). The input is the card content (strings and colours from the results view)
 * and the size: there is no image input, so the photo can't reach the card.
 */
import { GEM_BOX, GEM_FACETS, GEM_OUTLINE, GEM_STROKE_OPACITY } from "@/features/results/Swatches";
import {
  CARD_PALETTE,
  layoutCard,
  type CardContent,
  type CardLayout,
  type CardSize,
  type DrawOp,
  type FontSpec,
  type Measure,
} from "@/lib/share";
import { FONT_FACES, FONT_FALLBACKS, FONT_VARIABLES, PNG_TYPE, SHEEN } from "./config";

/** CSS font-family lists for the two roles. */
export type CardFonts = { display: string; body: string };

/** The page's font families (from next/font's CSS variables on <html>). */
export function readCardFonts(): CardFonts {
  const style = getComputedStyle(document.documentElement);
  const read = (role: keyof CardFonts) =>
    style.getPropertyValue(FONT_VARIABLES[role]).trim() || FONT_FALLBACKS[role];
  return { display: read("display"), body: read("body") };
}

/** Wait for the faces the card uses; drawing before they load would use a fallback font. */
export async function loadCardFonts(fonts: CardFonts): Promise<void> {
  if (!document.fonts?.load) return;
  const loads = (Object.keys(FONT_FACES) as (keyof CardFonts)[]).flatMap((role) =>
    FONT_FACES[role].map((face) => document.fonts.load(`${face} ${fonts[role]}`)),
  );
  // A face that fails to load falls back to the next family in the list; still draw the card.
  await Promise.allSettled(loads);
}

export function canvasFont(font: FontSpec, fonts: CardFonts): string {
  return `${font.italic ? "italic " : ""}${font.weight} ${font.size}px ${fonts[font.family]}`;
}

const trackingPx = (font: FontSpec) => font.tracking * font.size;

/** Measure with the canvas; letter-spaced text is drawn (and measured) one character at a time. */
export function canvasMeasure(ctx: CanvasRenderingContext2D, fonts: CardFonts): Measure {
  return (text, font) => {
    ctx.font = canvasFont(font, fonts);
    if (font.tracking === 0) return ctx.measureText(text).width;
    const chars = [...text];
    const glyphs = chars.reduce((sum, ch) => sum + ctx.measureText(ch).width, 0);
    return glyphs + trackingPx(font) * Math.max(0, chars.length - 1);
  };
}

function circlePath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
}

/** A flat colour, or diagonal bands (135°, top left to bottom right) for a blended swatch. */
function fillStyle(
  ctx: CanvasRenderingContext2D,
  colors: readonly string[],
  box: { x: number; y: number; w: number; h: number },
): string | CanvasGradient {
  if (colors.length === 1) return colors[0]!;
  const g = ctx.createLinearGradient(box.x, box.y, box.x + box.w, box.y + box.h);
  colors.forEach((c, i) => {
    g.addColorStop(i / colors.length, c);
    g.addColorStop((i + 1) / colors.length, c);
  });
  return g;
}

function sheen(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  for (const s of [SHEEN.light, SHEEN.shade]) {
    const x = cx - r + s.cx * 2 * r;
    const y = cy - r + s.cy * 2 * r;
    const g = ctx.createRadialGradient(x, y, 0, x, y, s.radius * r);
    g.addColorStop(0, `rgba(${s.color},${s.alpha})`);
    g.addColorStop(1, `rgba(${s.color},0)`);
    ctx.fillStyle = g;
    circlePath(ctx, cx, cy, r);
    ctx.fill();
  }
}

/** A polygon from SVG-style "x,y x,y …" points, mapped onto the canvas by `at`. */
function polygon(
  ctx: CanvasRenderingContext2D,
  points: string,
  at: (x: number, y: number) => [number, number],
) {
  ctx.beginPath();
  points.split(" ").forEach((pair, i) => {
    const [x, y] = pair.split(",").map(Number) as [number, number];
    const [px, py] = at(x, y);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
}

function drawText(
  ctx: CanvasRenderingContext2D,
  op: Extract<DrawOp, { kind: "text" }>,
  fonts: CardFonts,
) {
  ctx.font = canvasFont(op.font, fonts);
  ctx.fillStyle = CARD_PALETTE[op.color];
  ctx.textBaseline = "alphabetic";
  if (op.font.tracking === 0) {
    ctx.textAlign = op.align;
    ctx.fillText(op.text, op.x, op.y);
    return;
  }
  // Letter-spaced: one character at a time from the box's left edge (the layout measured it so).
  ctx.textAlign = "left";
  let x = op.box.x;
  for (const ch of op.text) {
    ctx.fillText(ch, x, op.y);
    x += ctx.measureText(ch).width + trackingPx(op.font);
  }
}

function drawOp(ctx: CanvasRenderingContext2D, op: DrawOp, fonts: CardFonts) {
  switch (op.kind) {
    case "text":
      drawText(ctx, op, fonts);
      return;
    case "circle":
      if (op.fill) {
        ctx.fillStyle = fillStyle(ctx, op.fill, op.box);
        circlePath(ctx, op.cx, op.cy, op.r);
        ctx.fill();
        if (op.sheen) sheen(ctx, op.cx, op.cy, op.r);
      }
      if (op.stroke) {
        ctx.strokeStyle = fillStyle(ctx, op.stroke, op.box);
        ctx.lineWidth = op.lineWidth;
        circlePath(ctx, op.cx, op.cy, op.r);
        ctx.stroke();
      }
      return;
    case "octagon": {
      const scale = (2 * op.r) / GEM_BOX;
      const at = (x: number, y: number): [number, number] => [
        op.cx - op.r + x * scale,
        op.cy - op.r + y * scale,
      ];
      ctx.fillStyle = op.fill;
      polygon(ctx, GEM_OUTLINE, at);
      ctx.fill();
      for (const f of GEM_FACETS) {
        ctx.globalAlpha = f.opacity;
        ctx.fillStyle = f.fill;
        polygon(ctx, f.points, at);
        ctx.fill();
      }
      ctx.globalAlpha = GEM_STROKE_OPACITY;
      ctx.strokeStyle = "#000";
      ctx.lineWidth = scale;
      polygon(ctx, GEM_OUTLINE, at);
      ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }
    case "rule":
      ctx.strokeStyle = CARD_PALETTE[op.color];
      ctx.lineWidth = op.width;
      ctx.beginPath();
      ctx.moveTo(op.x1, op.y1);
      ctx.lineTo(op.x2, op.y2);
      ctx.stroke();
      return;
    case "bar":
      ctx.fillStyle = CARD_PALETTE[op.track];
      ctx.fillRect(op.x, op.y, op.w, op.h);
      ctx.fillStyle = CARD_PALETTE[op.fill];
      ctx.fillRect(op.x, op.y, op.w * op.fraction, op.h);
      return;
  }
}

/** Paint a layout onto a canvas context. */
export function paintCard(ctx: CanvasRenderingContext2D, layout: CardLayout, fonts: CardFonts) {
  ctx.fillStyle = layout.background;
  ctx.fillRect(0, 0, layout.width, layout.height);
  for (const op of layout.ops) drawOp(ctx, op, fonts);
}

/** Make the card for one size as a PNG blob. Throws if the browser can't draw or encode it. */
export async function renderCard(size: CardSize, content: CardContent): Promise<Blob> {
  const fonts = readCardFonts();
  await loadCardFonts(fonts);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not available");
  const layout = layoutCard(size, content, canvasMeasure(ctx, fonts));
  canvas.width = layout.width;
  canvas.height = layout.height;
  paintCard(ctx, layout, fonts);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, PNG_TYPE));
  // Free the canvas memory now rather than at garbage collection (phones keep few canvases).
  canvas.width = 0;
  canvas.height = 0;
  if (!blob) throw new Error("The card could not be encoded");
  return blob;
}
