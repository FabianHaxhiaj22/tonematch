"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { REGION_NAMES } from "@/lib/analysis/regions";
import {
  alphaBucket,
  CANVAS_MAX_DPR,
  edgeRevealOrder,
  fitContain,
  MESH_ALPHA_BUCKETS,
  revealCount,
  type Rect,
  type ScanGeometry,
} from "@/lib/scan";
import {
  MESH_ALPHAS,
  MESH_LINE_PX,
  MESH_RGB,
  MESH_SETTLED_ALPHA,
  REGION_FILL_ALPHA,
  REGION_FILL_RGB,
  REGION_LINE_PX,
  REGION_STROKE,
  SCAN_LINE,
  SCAN_LINE_PX,
} from "./config";

/**
 * Draws the face mesh and the sampled regions over the user's photo (M7.5b). A canvas on top of
 * the `<img>`: it only draws lines from the worker's numbers and never reads the photo's pixels
 * (D-038). Decorative (`aria-hidden`); the panel says the same in text. Redraws only when the
 * progress or its size changes (no idle loop).
 */
export function ScanOverlay({
  geometry,
  meshProgress,
  regionsProgress,
}: {
  geometry: ScanGeometry | null;
  /** 0…1: how much of the mesh has drawn in (top to bottom). */
  meshProgress: number;
  /** 0…1: how far the regions have lit up. */
  regionsProgress: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const order = useMemo(
    () => (geometry ? edgeRevealOrder(geometry.points, geometry.edges) : null),
    [geometry],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setBox((b) => (b.width === width && b.height === height ? b : { width, height }));
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || box.width === 0 || box.height === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, CANVAS_MAX_DPR);
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, box.width, box.height);
    if (!geometry || !order) return;
    const rect = fitContain(box, geometry);
    drawMesh(ctx, rect, geometry, order, meshProgress);
    if (regionsProgress > 0) drawRegions(ctx, rect, geometry, regionsProgress);
  }, [box, geometry, order, meshProgress, regionsProgress]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="scan-overlay"
      data-mesh-progress={meshProgress.toFixed(2)}
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

const px = (rect: Rect, x: number) => rect.x + x * rect.width;
const py = (rect: Rect, y: number) => rect.y + y * rect.height;

function drawMesh(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  g: ScanGeometry,
  order: Uint32Array,
  progress: number,
) {
  const shown = revealCount(order.length, progress);
  if (shown === 0) return;
  ctx.lineWidth = MESH_LINE_PX;
  const settled = progress >= 1;
  // One path per brightness bucket: a few strokes per frame, not one per line.
  for (let bucket = 0; bucket < MESH_ALPHA_BUCKETS; bucket++) {
    ctx.beginPath();
    for (let rank = 0; rank < shown; rank++) {
      if (!settled && alphaBucket(rank, shown) !== bucket) continue;
      if (settled && bucket > 0) break;
      const e = order[rank]!;
      const a = g.edges[2 * e]!;
      const b = g.edges[2 * e + 1]!;
      ctx.moveTo(px(rect, g.points[2 * a]!), py(rect, g.points[2 * a + 1]!));
      ctx.lineTo(px(rect, g.points[2 * b]!), py(rect, g.points[2 * b + 1]!));
    }
    const alpha = settled ? MESH_SETTLED_ALPHA : MESH_ALPHAS[bucket]!;
    ctx.strokeStyle = `rgba(${MESH_RGB}, ${alpha})`;
    ctx.stroke();
    if (settled) break;
  }
  if (!settled) {
    // The scan line sits just below the newest line.
    const e = order[shown - 1]!;
    const y = Math.max(g.points[g.edges[2 * e]! * 2 + 1]!, g.points[g.edges[2 * e + 1]! * 2 + 1]!);
    ctx.beginPath();
    ctx.moveTo(rect.x, py(rect, y));
    ctx.lineTo(rect.x + rect.width, py(rect, y));
    ctx.strokeStyle = SCAN_LINE;
    ctx.lineWidth = SCAN_LINE_PX;
    ctx.stroke();
  }
}

function drawRegions(ctx: CanvasRenderingContext2D, rect: Rect, g: ScanGeometry, progress: number) {
  ctx.lineWidth = REGION_LINE_PX;
  ctx.lineJoin = "round";
  for (const name of REGION_NAMES) {
    const poly = g.regions[name];
    if (poly.length < 6) continue;
    ctx.beginPath();
    for (let i = 0; i < poly.length; i += 2) {
      const x = px(rect, poly[i]!);
      const y = py(rect, poly[i + 1]!);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = `rgba(${REGION_FILL_RGB}, ${REGION_FILL_ALPHA * progress})`;
    ctx.fill();
    ctx.globalAlpha = progress;
    ctx.strokeStyle = REGION_STROKE;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}
