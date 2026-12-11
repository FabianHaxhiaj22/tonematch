import { describe, expect, it } from "vitest";
import { canvasFont, canvasMeasure, paintCard, readCardFonts } from "@/features/share/drawCard";
import { translator, type MessageKey } from "@/i18n/messages";
import { loadRecommendData } from "@/lib/recommend";
import { buildResultsView } from "@/lib/results";
import { cardContent, layoutCard, type FontSpec } from "@/lib/share";
import { WARM_SKIN, all } from "../results/fixtures";
import { conservativeMeasure } from "./measure";

/** A 2D context that records what is drawn; text is 10 px per character. */
function recordingContext() {
  const calls: string[] = [];
  const gradient = { addColorStop: () => {} };
  const ctx = {
    font: "",
    fillStyle: "" as unknown,
    strokeStyle: "" as unknown,
    lineWidth: 1,
    globalAlpha: 1,
    textAlign: "left",
    textBaseline: "alphabetic",
    measureText: (text: string) => ({ width: [...text].length * 10 }),
    fillText: (text: string) => void calls.push(`text:${text}`),
    fillRect: () => void calls.push("rect"),
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => void calls.push("arc"),
    fill: () => void calls.push("fill"),
    stroke: () => void calls.push("stroke"),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}

const FONTS = { display: "'Cormorant Garamond'", body: "'Jost'" };
const font = (over: Partial<FontSpec>): FontSpec => ({
  family: "body",
  size: 20,
  weight: 400,
  italic: false,
  tracking: 0,
  ...over,
});

describe("drawCard helpers", () => {
  it("builds canvas font strings", () => {
    expect(canvasFont(font({ family: "display", italic: true, size: 60 }), FONTS)).toBe(
      "italic 400 60px 'Cormorant Garamond'",
    );
    expect(canvasFont(font({ weight: 500 }), FONTS)).toBe("500 20px 'Jost'");
  });

  it("measures letter-spaced text one character at a time, spacing included", () => {
    const { ctx } = recordingContext();
    const measure = canvasMeasure(ctx, FONTS);
    expect(measure("ABC", font({}))).toBe(30);
    expect(measure("ABC", font({ tracking: 0.5 }))).toBe(30 + 2 * 10);
  });

  it("falls back to generic families when the CSS variables are missing", () => {
    expect(readCardFonts()).toEqual({ display: "serif", body: "sans-serif" });
  });

  it("paints every operation of a layout", () => {
    const t = translator("en");
    const view = buildResultsView(WARM_SKIN, all("warm"), loadRecommendData());
    const content = cardContent(view, (k, v) => t(k as MessageKey, v));
    for (const size of ["story", "square"] as const) {
      const layout = layoutCard(size, content, conservativeMeasure);
      const { ctx, calls } = recordingContext();
      paintCard(ctx, layout, FONTS);
      expect(calls[0]).toBe("rect"); // background
      expect(calls).toContain("text:ToneMatch");
      // The title may wrap ("Warm undertone" takes two lines on the square card): every line is painted.
      const titleLines = layout.ops.flatMap((op) =>
        op.kind === "text" && op.group === "title" ? [op.text] : [],
      );
      expect(titleLines.join(" ")).toBe("Warm undertone");
      for (const line of titleLines) expect(calls).toContain(`text:${line}`);
      // Eyebrows are drawn letter by letter.
      expect(calls).toContain("text:Y");
      const arcs = calls.filter((c) => c === "arc").length;
      expect(arcs).toBeGreaterThanOrEqual(2 + 2 * content.metals.length);
      expect(calls.filter((c) => c === "rect")).toHaveLength(3); // background, bar track, bar fill
    }
  });
});
