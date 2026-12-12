/**
 * The landing scan's canvas (M7.5): the mannequin painted once on a lower canvas, and the mesh,
 * its points, the scan line, the three sampled areas and a faint dim drawn on top for each frame
 * (the areas and the mesh strength were added for the About pipeline, M7.5e). Ported from the M7.5
 * prototype A `ScanStage` (synthetic face only), with the story frame's style. Redraws only when
 * asked: no idle loop.
 */
import { edgeAlpha, edgeRevealKeys, type MannequinFace } from "@/lib/mannequin";
import { paintMannequin } from "./paintMannequin";

/** The prototype's story-frame style (step II, "478 points map your face"). */
export const STAGE_STYLE = {
  mesh: "rgba(126,95,38,0.85)",
  meshWidth: 0.6,
  node: "rgba(126,95,38,0.9)",
  nodeSize: 0.9,
  scan: "rgba(255,236,190,0.9)",
  dim: "rgba(20,16,12,0.45)",
  /** The cheek and forehead areas (About pipeline): a light veil with a gold outline. */
  region: "rgba(255,244,214,0.42)",
  regionStroke: "rgba(126,95,38,0.95)",
  regionWidth: 1.4,
} as const;

/** Pixel ratio cap: sharp enough, and keeps phones from drawing 9× the pixels. */
const MAX_DPR = 2;
/** Mesh opacity buckets: edges are batched into this many strokes per frame. */
const ALPHA_BUCKETS = 4;
/** Scan glow height and line thickness (CSS px), and how far past the face the line travels. */
const SCAN_GLOW_PX = 40;
const SCAN_LINE_PX = 1.2;
const SCAN_OVERSHOOT_PX = 10;
const SCAN_GLOW_ALPHA = 0.35;
/** Points appear a little ahead of the edges (prototype: 1.05 × progress of the face height). */
const NODE_LEAD = 1.05;

export type StageState = {
  /** Mesh progress, 0 (none) … 1 (all drawn). */
  mesh: number;
  /** Scan line position 0 … 1 over the face, or null for no line. */
  scan: number | null;
  /** Faint darkening over the picture, 0 … 1. */
  dim: number;
  /** The three sampled areas, 0 (hidden) … 1 (shown). */
  regions: number;
  /** Strength of the mesh and its points, 0 … 1 (fades behind the areas). */
  meshAlpha: number;
};

export class ScanStage {
  private ctx: CanvasRenderingContext2D;
  private bgCanvas: HTMLCanvasElement;
  private W = 1;
  private H = 1;
  private dpr = 1;
  private keys: number[];
  private yLo: number;
  private yHi: number;
  private observer: ResizeObserver;
  state: StageState = { mesh: 0, scan: null, dim: 0, regions: 0, meshAlpha: 1 };

  constructor(
    private canvas: HTMLCanvasElement,
    private face: MannequinFace,
    private skinHex: string,
  ) {
    this.ctx = canvas.getContext("2d")!;
    // The picture sits on its own canvas underneath; each frame only redraws the overlay.
    this.bgCanvas = document.createElement("canvas");
    this.bgCanvas.setAttribute("aria-hidden", "true");
    this.bgCanvas.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
    canvas.parentNode!.insertBefore(this.bgCanvas, canvas);
    this.keys = edgeRevealKeys(face);
    const ys = face.points.map((p) => p.y);
    this.yLo = Math.min(...ys);
    this.yHi = Math.max(...ys);
    this.resize();
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
  }

  private resize() {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    this.W = Math.max(1, r.width);
    this.H = Math.max(1, r.height);
    for (const c of [this.canvas, this.bgCanvas]) {
      c.width = Math.round(this.W * this.dpr);
      c.height = Math.round(this.H * this.dpr);
    }
    const bg = this.bgCanvas.getContext("2d")!;
    bg.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    paintMannequin(bg, this.W, this.H, this.face, this.skinHex);
    this.draw();
  }

  private map(p: { x: number; y: number }) {
    const ox = (this.W - this.face.aspect * this.H) / 2;
    return { x: ox + p.x * this.H, y: p.y * this.H };
  }

  set(partial: Partial<StageState>) {
    Object.assign(this.state, partial);
    this.draw();
  }

  draw() {
    const { ctx, W, H, state: s, face } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (s.dim > 0) {
      ctx.fillStyle = STAGE_STYLE.dim;
      ctx.globalAlpha = s.dim;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    if (s.mesh > 0) {
      const P = face.points.map((p) => this.map(p));
      const buckets: [number, number][][] = Array.from({ length: ALPHA_BUCKETS }, () => []);
      face.edges.forEach((e, i) => {
        const a = edgeAlpha(s.mesh, this.keys[i]!);
        if (a > 0)
          buckets[Math.min(ALPHA_BUCKETS - 1, Math.floor(a * (ALPHA_BUCKETS - 0.001)))]!.push(e);
      });
      ctx.strokeStyle = STAGE_STYLE.mesh;
      ctx.lineWidth = STAGE_STYLE.meshWidth;
      buckets.forEach((list, bi) => {
        if (!list.length) return;
        ctx.globalAlpha = ((bi + 1) / ALPHA_BUCKETS) * s.meshAlpha;
        ctx.beginPath();
        for (const [u, v] of list) {
          ctx.moveTo(P[u]!.x, P[u]!.y);
          ctx.lineTo(P[v]!.x, P[v]!.y);
        }
        ctx.stroke();
      });
      ctx.globalAlpha = s.meshAlpha;
      ctx.fillStyle = STAGE_STYLE.node;
      const cut = this.yLo + (this.yHi - this.yLo) * s.mesh * NODE_LEAD;
      ctx.beginPath();
      face.points.forEach((p, i) => {
        if (p.y > cut) return;
        ctx.moveTo(P[i]!.x + STAGE_STYLE.nodeSize, P[i]!.y);
        ctx.arc(P[i]!.x, P[i]!.y, STAGE_STYLE.nodeSize, 0, Math.PI * 2);
      });
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (s.regions > 0) {
      ctx.globalAlpha = s.regions;
      ctx.lineWidth = STAGE_STYLE.regionWidth;
      for (const poly of Object.values(face.regions)) {
        ctx.beginPath();
        poly.forEach((p, i) => {
          const q = this.map(p);
          if (i === 0) ctx.moveTo(q.x, q.y);
          else ctx.lineTo(q.x, q.y);
        });
        ctx.closePath();
        ctx.fillStyle = STAGE_STYLE.region;
        ctx.fill();
        ctx.strokeStyle = STAGE_STYLE.regionStroke;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (s.scan !== null && s.scan > 0 && s.scan < 1) {
      const top = this.map({ x: 0, y: this.yLo }).y - SCAN_OVERSHOOT_PX;
      const bottom = this.map({ x: 0, y: this.yHi }).y + SCAN_OVERSHOOT_PX;
      const y = top + (bottom - top) * s.scan;
      const gr = ctx.createLinearGradient(0, y - SCAN_GLOW_PX, 0, y + 2);
      gr.addColorStop(0, "rgba(255,236,190,0)");
      gr.addColorStop(1, STAGE_STYLE.scan);
      ctx.fillStyle = gr;
      ctx.globalAlpha = SCAN_GLOW_ALPHA;
      ctx.fillRect(0, y - SCAN_GLOW_PX, W, SCAN_GLOW_PX + 2);
      ctx.globalAlpha = 1;
      ctx.fillStyle = STAGE_STYLE.scan;
      ctx.fillRect(0, y, W, SCAN_LINE_PX);
    }
  }

  destroy() {
    this.observer.disconnect();
    this.bgCanvas.remove();
  }
}
