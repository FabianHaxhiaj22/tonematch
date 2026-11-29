/**
 * Share card layout (M6c): the card's content → a list of draw operations (text, circle,
 * octagon, rule, bar) for one size. Pure: text is measured through a callback, so the layout can
 * be tested without a canvas (tests pass a conservative estimate; the browser passes the real
 * canvas measurement). drawCard.ts paints the operations.
 *
 * Every operation carries its bounding box and a group. Boxes of different groups never overlap
 * and all stay inside the margins (tested for both sizes, both languages and the longest
 * strings). Long text wraps to its allowed lines and then shrinks; only if it still doesn't fit
 * at its minimum size is it cut with an ellipsis (`truncated` is then true).
 */
import {
  CARD_LAYOUTS,
  CARD_PALETTE,
  CARD_SIZES,
  DISCLAIMER_MAX_LINES,
  EYEBROW_TRACKING_EM,
  FLEX_GAP_MAX_SCALE,
  FONT_SHRINK_STEP,
  GEM_NAME_MAX_LINES,
  LABEL_MIN_SCALE,
  LINE_HEIGHT_EM,
  LOGO,
  METAL_NAME_MAX_LINES,
  SKIN_TEXT_MAX_LINES,
  TEXT_ASCENT_EM,
  TEXT_DESCENT_EM,
  type CardColor,
  type CardLayoutConfig,
  type CardSize,
} from "./config";
import type { CardContent } from "./content";

export type FontSpec = {
  family: "display" | "body";
  size: number;
  weight: 400 | 500;
  italic: boolean;
  /** Letter spacing in em (0 for none). */
  tracking: number;
};

/** Width of `text` in `font`, letter spacing included. */
export type Measure = (text: string, font: FontSpec) => number;

export type Box = { x: number; y: number; w: number; h: number };

type Base = { group: string; box: Box };
export type TextOp = Base & {
  kind: "text";
  text: string;
  /** Anchor: the left edge, centre or right edge, depending on `align`. */
  x: number;
  /** Baseline. */
  y: number;
  align: "left" | "center" | "right";
  font: FontSpec;
  color: CardColor;
};
export type CircleOp = Base & {
  kind: "circle";
  cx: number;
  cy: number;
  r: number;
  /** One colour, or 2–3 colours drawn as diagonal bands (mixed metals); null for no fill. */
  fill: readonly string[] | null;
  /** A soft highlight that makes a flat colour read as polished metal. */
  sheen: boolean;
  /** One colour, or two for a gradient (the gold ring); null for no outline. */
  stroke: readonly string[] | null;
  lineWidth: number;
};
export type OctagonOp = Base & { kind: "octagon"; cx: number; cy: number; r: number; fill: string };
export type RuleOp = Base & {
  kind: "rule";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: CardColor;
  width: number;
};
export type BarOp = Base & {
  kind: "bar";
  x: number;
  y: number;
  w: number;
  h: number;
  /** Filled share, 0–1. */
  fraction: number;
  track: CardColor;
  fill: CardColor;
};
export type DrawOp = TextOp | CircleOp | OctagonOp | RuleOp | BarOp;

export type CardLayout = {
  size: CardSize;
  width: number;
  height: number;
  background: string;
  ops: DrawOp[];
  /** True when some text had to be cut to fit (never with the real messages; tested). */
  truncated: boolean;
};

// ─── Text fitting ──────────────────────────────────────────────────────────────────────────

const ELLIPSIS = "…";

type Fitted = { lines: string[]; font: FontSpec; width: number; height: number };

const ascent = (f: FontSpec) => f.size * TEXT_ASCENT_EM;
const descent = (f: FontSpec) => f.size * TEXT_DESCENT_EM;
const lineHeight = (f: FontSpec) => f.size * LINE_HEIGHT_EM;

class Builder {
  readonly ops: DrawOp[] = [];
  truncated = false;
  constructor(private readonly measure: Measure) {}

  width(text: string, font: FontSpec): number {
    return this.measure(text, font);
  }

  /** Greedy word wrap. A single word wider than the line stays on its own line (shrinking fixes it). */
  private wrap(text: string, font: FontSpec, maxWidth: number): string[] {
    const lines: string[] = [];
    let line = "";
    for (const word of text.split(/\s+/).filter(Boolean)) {
      const candidate = line ? `${line} ${word}` : word;
      if (!line || this.width(candidate, font) <= maxWidth) line = candidate;
      else {
        lines.push(line);
        line = word;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  private cut(line: string, font: FontSpec, maxWidth: number): string {
    let text = line;
    while (text.length > 0 && this.width(text + ELLIPSIS, font) > maxWidth)
      text = text.slice(0, -1);
    return text.trimEnd() + ELLIPSIS;
  }

  /** Wrap to at most `maxLines`, shrinking the font (not below `minSize`) until it fits. */
  fit(text: string, font: FontSpec, maxWidth: number, maxLines: number, minSize: number): Fitted {
    let size = font.size;
    for (;;) {
      const f = { ...font, size };
      const lines = this.wrap(text, f, maxWidth);
      const fits = lines.length <= maxLines && lines.every((l) => this.width(l, f) <= maxWidth);
      const next = size * FONT_SHRINK_STEP;
      if (fits || next < minSize) {
        let kept = lines;
        if (!fits) {
          this.truncated = true;
          kept = lines.slice(0, maxLines);
          if (lines.length > maxLines) kept[maxLines - 1] = lines.slice(maxLines - 1).join(" ");
          kept = kept.map((l) => (this.width(l, f) <= maxWidth ? l : this.cut(l, f, maxWidth)));
        }
        return {
          lines: kept,
          font: f,
          width: Math.max(0, ...kept.map((l) => this.width(l, f))),
          height: (kept.length - 1) * lineHeight(f) + ascent(f) + descent(f),
        };
      }
      size = next;
    }
  }

  /** Place fitted text with its top at `top`; `x` is the left edge, centre or right edge. */
  text(
    group: string,
    fitted: Fitted,
    x: number,
    top: number,
    align: TextOp["align"],
    color: CardColor,
  ): number {
    const { font } = fitted;
    fitted.lines.forEach((line, i) => {
      const w = this.width(line, font);
      const lineTop = top + i * lineHeight(font);
      const left = align === "left" ? x : align === "center" ? x - w / 2 : x - w;
      this.ops.push({
        kind: "text",
        group,
        text: line,
        x,
        y: lineTop + ascent(font),
        align,
        font,
        color,
        box: { x: left, y: lineTop, w, h: ascent(font) + descent(font) },
      });
    });
    return top + fitted.height;
  }

  circle(group: string, op: Omit<CircleOp, "kind" | "group" | "box">): void {
    const reach = op.r + (op.stroke ? op.lineWidth / 2 : 0);
    this.ops.push({
      kind: "circle",
      group,
      ...op,
      box: { x: op.cx - reach, y: op.cy - reach, w: 2 * reach, h: 2 * reach },
    });
  }

  octagon(group: string, cx: number, cy: number, r: number, fill: string): void {
    this.ops.push({
      kind: "octagon",
      group,
      cx,
      cy,
      r,
      fill,
      box: { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r },
    });
  }

  rule(group: string, x: number, y: number, w: number, width: number): void {
    this.ops.push({
      kind: "rule",
      group,
      x1: x,
      y1: y,
      x2: x + w,
      y2: y,
      color: "line",
      width,
      box: { x, y: y - width / 2, w, h: width },
    });
  }

  bar(group: string, x: number, y: number, w: number, h: number, fraction: number): void {
    this.ops.push({
      kind: "bar",
      group,
      x,
      y,
      w,
      h,
      fraction: Math.min(1, Math.max(0, fraction)),
      track: "line",
      fill: "accent",
      box: { x, y, w, h },
    });
  }
}

// ─── Fonts ─────────────────────────────────────────────────────────────────────────────────

const display = (size: number, weight: 400 | 500 = 400, italic = false): FontSpec => ({
  family: "display",
  size,
  weight,
  italic,
  tracking: 0,
});
const body = (size: number, weight: 400 | 500 = 400): FontSpec => ({
  family: "body",
  size,
  weight,
  italic: false,
  tracking: 0,
});
const eyebrow = (size: number): FontSpec => ({ ...body(size, 500), tracking: EYEBROW_TRACKING_EM });

/** A label that may wrap to `lines` and shrink to LABEL_MIN_SCALE of its size. */
function label(b: Builder, text: string, font: FontSpec, maxWidth: number, lines = 1): Fitted {
  return b.fit(text, font, maxWidth, lines, font.size * LABEL_MIN_SCALE);
}

// ─── Sections ──────────────────────────────────────────────────────────────────────────────

/** Logo rings and the name. Returns the bottom. */
function header(
  b: Builder,
  cfg: CardLayoutConfig,
  c: CardContent,
  x: number,
  top: number,
  w: number,
) {
  const cy = top + LOGO.r;
  b.circle("logo", {
    cx: x + LOGO.r,
    cy,
    r: LOGO.r,
    fill: null,
    sheen: false,
    stroke: [CARD_PALETTE.ink],
    lineWidth: LOGO.inkWidth,
  });
  b.circle("logo", {
    cx: x + LOGO.r + LOGO.gap,
    cy,
    r: LOGO.r,
    fill: null,
    sheen: false,
    stroke: [CARD_PALETTE.goldA, CARD_PALETTE.goldB],
    lineWidth: LOGO.goldWidth,
  });
  const textX = x + 2 * LOGO.r + LOGO.gap + LOGO.goldWidth + LOGO.textGap;
  const name = label(b, c.brand, display(cfg.brandSize, 500), x + w - textX);
  b.text("brand", name, textX, cy - name.height / 2, "left", "ink");
  return Math.max(top + 2 * LOGO.r + LOGO.goldWidth / 2, cy + name.height / 2);
}

/** An eyebrow in tracked capitals. Returns the bottom of the space it takes. */
function eyebrowText(
  b: Builder,
  cfg: CardLayoutConfig,
  group: string,
  text: string,
  x: number,
  top: number,
  w: number,
  color: CardColor = "accent",
) {
  const fitted = label(b, text.toUpperCase(), eyebrow(cfg.eyebrowSize), w);
  return b.text(group, fitted, x, top, "left", color) + cfg.eyebrowGap;
}

/** "Your result", the title and the subtitle (or the uncertain reading). Returns the bottom. */
function profile(
  b: Builder,
  cfg: CardLayoutConfig,
  c: CardContent,
  x: number,
  top: number,
  w: number,
) {
  let y = eyebrowText(b, cfg, "eyebrow", c.eyebrow, x, top, w);
  const title = b.fit(c.title, display(cfg.title.size), w, cfg.title.maxLines, cfg.title.min);
  y = b.text("title", title, x, y, "left", "ink") + cfg.lineGap;
  const sub = c.uncertain
    ? b.fit(c.subtitle, body(cfg.reading.size), w, cfg.reading.maxLines, cfg.reading.min)
    : b.fit(
        c.subtitle,
        display(cfg.subtitle.size, 400, true),
        w,
        cfg.subtitle.maxLines,
        cfg.subtitle.min,
      );
  return b.text("subtitle", sub, x, y, "left", c.uncertain ? "muted" : "accent");
}

/** The skin swatch in its hairline frame, with its label and "approximate" note. Returns the bottom. */
function skinRow(
  b: Builder,
  cfg: CardLayoutConfig,
  c: CardContent,
  x: number,
  top: number,
  w: number,
) {
  const r = cfg.skinRadius;
  const textX = x + 2 * r + cfg.labelGap;
  const textW = x + w - textX;
  const name = label(b, c.skinLabel, body(cfg.skinLabelSize, 500), textW, SKIN_TEXT_MAX_LINES);
  const note = label(b, c.skinApprox, body(cfg.skinApproxSize), textW, SKIN_TEXT_MAX_LINES);
  const textH = name.height + cfg.lineGap + note.height;
  const height = Math.max(2 * r, textH);
  const cy = top + height / 2;
  b.circle("skin", {
    cx: x + r,
    cy,
    r: r - cfg.frameWidth / 2,
    fill: null,
    sheen: false,
    stroke: [CARD_PALETTE.line],
    lineWidth: cfg.frameWidth,
  });
  b.circle("skin", {
    cx: x + r,
    cy,
    r: r - cfg.skinFramePad,
    fill: [c.skinHex],
    sheen: false,
    stroke: null,
    lineWidth: 0,
  });
  const textTop = cy - textH / 2;
  b.text("skin-label", name, textX, textTop, "left", "ink");
  b.text("skin-note", note, textX, textTop + name.height + cfg.lineGap, "left", "muted");
  return top + height;
}

/** "Best for you" and up to three metals, each as a skin + metal swatch pair. Returns the bottom. */
function metals(
  b: Builder,
  cfg: CardLayoutConfig,
  c: CardContent,
  x: number,
  top: number,
  w: number,
) {
  let y = eyebrowText(b, cfg, "metals-title", c.metalsTitle, x, top, w);
  const r = cfg.metalRadius;
  const textX = x + 4 * r - cfg.metalOverlap + cfg.labelGap;
  c.metals.forEach((m, i) => {
    if (i > 0) y += cfg.metalRowGap;
    const name = label(
      b,
      m.name,
      display(cfg.metalNameSize, 500),
      x + w - textX,
      METAL_NAME_MAX_LINES,
    );
    const rowH = Math.max(2 * r + cfg.pairRing, name.height);
    const cy = y + rowH / 2;
    const group = `metal-${i}`;
    b.circle(group, {
      cx: x + r,
      cy,
      r,
      fill: [c.skinHex],
      sheen: false,
      stroke: null,
      lineWidth: 0,
    });
    b.circle(group, {
      cx: x + 3 * r - cfg.metalOverlap,
      cy,
      r,
      fill: m.swatch,
      sheen: true,
      stroke: [CARD_PALETTE.bg],
      lineWidth: cfg.pairRing,
    });
    b.text(`metal-name-${i}`, name, textX, cy - name.height / 2, "left", "ink");
    y += rowH;
  });
  return y;
}

/** The gemstones as octagons with names, in a grid. Returns the bottom. */
function gems(
  b: Builder,
  cfg: CardLayoutConfig,
  c: CardContent,
  x: number,
  top: number,
  w: number,
) {
  let y = eyebrowText(b, cfg, "gems-title", c.gemsTitle, x, top, w);
  const cols = cfg.gemColumns;
  const cellW = w / cols;
  const r = cfg.gemRadius;
  for (let start = 0; start < c.gems.length; start += cols) {
    if (start > 0) y += cfg.gemRowGap;
    const row = c.gems.slice(start, start + cols);
    const names = row.map((g) =>
      label(
        b,
        g.name,
        display(cfg.gemNameSize, 500),
        cellW - 2 * cfg.gemCellPad,
        GEM_NAME_MAX_LINES,
      ),
    );
    row.forEach((g, j) => {
      const cx = x + (j + 0.5) * cellW;
      const i = start + j;
      b.octagon(`gem-${i}`, cx, y + r, r, g.color);
      b.text(`gem-name-${i}`, names[j]!, cx, y + 2 * r + cfg.gemNameGap, "center", "ink");
    });
    y += 2 * r + cfg.gemNameGap + Math.max(...names.map((n) => n.height));
  }
  return y;
}

/** Confidence label and percentage on one line, the bar under them. */
function confidence(b: Builder, cfg: CardLayoutConfig, c: CardContent, x: number, w: number) {
  const value = label(b, c.confidenceValue, display(cfg.confidenceValueSize), w / 2);
  const name = label(b, c.confidenceLabel.toUpperCase(), eyebrow(cfg.eyebrowSize), w / 2);
  const height = value.height + cfg.barGap + cfg.barHeight;
  return {
    height,
    place(top: number) {
      // Label and value share a baseline.
      const baseline = top + ascent(value.font);
      b.text("confidence-value", value, x + w, top, "right", "ink");
      b.text("confidence-label", name, x, baseline - ascent(name.font), "left", "ink");
      b.bar("confidence-bar", x, top + value.height + cfg.barGap, w, cfg.barHeight, c.confidence);
      return top + height;
    },
  };
}

/** The disclaimer, centred, ending at the bottom margin, with a rule above it. Returns the rule's y. */
function footer(b: Builder, cfg: CardLayoutConfig, c: CardContent, W: number, H: number) {
  const w = W - 2 * cfg.margin;
  const text = label(b, c.disclaimer, body(cfg.disclaimerSize), w, DISCLAIMER_MAX_LINES);
  const top = H - cfg.margin - text.height;
  b.text("disclaimer", text, W / 2, top, "center", "muted");
  const ruleY = top - cfg.sectionGap / 2;
  b.rule("footer-rule", cfg.margin, ruleY, w, cfg.ruleWidth);
  return ruleY;
}

// ─── Sizes ─────────────────────────────────────────────────────────────────────────────────

/**
 * Extra space for the section gaps. The first pass lays the card out with none and reports how
 * much height is left over (`slack`, per column); the second spreads it over the gaps, capped at
 * FLEX_GAP_MAX_SCALE × sectionGap each, so a short result doesn't leave an empty band and a long
 * one still fits.
 */
type Extras = readonly number[];

/** Story (9:16): one column; the confidence sits above the disclaimer at the bottom. */
function story(
  b: Builder,
  cfg: CardLayoutConfig,
  c: CardContent,
  W: number,
  H: number,
  extra: Extras,
): number[] {
  const x = cfg.margin;
  const w = W - 2 * cfg.margin;
  const gap = (i: number) => cfg.sectionGap + (extra[i] ?? 0);
  let y = header(b, cfg, c, x, cfg.margin, w) + gap(0);
  y = profile(b, cfg, c, x, y, w) + gap(1);
  y = skinRow(b, cfg, c, x, y, w) + gap(2) / 2;
  b.rule("rule-1", x, y, w, cfg.ruleWidth);
  y = metals(b, cfg, c, x, y + gap(2) / 2, w) + gap(3);
  const bottom = gems(b, cfg, c, x, y, w);
  const ruleY = footer(b, cfg, c, W, H);
  const conf = confidence(b, cfg, c, x, w);
  const confTop = ruleY - cfg.sectionGap / 2 - conf.height;
  conf.place(confTop);
  return [confTop - cfg.sectionGap - bottom];
}

/** Story gaps: four between sections, plus the one above the confidence (slack left there). */
function storyExtras(cfg: CardLayoutConfig, [slack = 0]: number[]): number[] {
  const each = Math.min(Math.max(0, slack) / 5, cfg.sectionGap * FLEX_GAP_MAX_SCALE);
  return [each, each, each, each];
}

/** Square (1:1): profile, skin and confidence on the left; metals and gemstones on the right. */
function square(
  b: Builder,
  cfg: CardLayoutConfig,
  c: CardContent,
  W: number,
  H: number,
  extra: Extras,
): number[] {
  const x = cfg.margin;
  const leftW = cfg.columnWidth ?? W - 2 * cfg.margin;
  const rightX = x + leftW + cfg.columnGap;
  const rightW = W - cfg.margin - rightX;
  const gap = (i: number) => cfg.sectionGap + (extra[i] ?? 0);
  const columnsTop = header(b, cfg, c, x, cfg.margin, W - 2 * cfg.margin) + gap(0);

  let y = profile(b, cfg, c, x, columnsTop, leftW) + gap(1);
  y = skinRow(b, cfg, c, x, y, leftW) + gap(2);
  const leftBottom = confidence(b, cfg, c, x, leftW).place(y);

  y = metals(b, cfg, c, rightX, columnsTop, rightW) + gap(3);
  const rightBottom = gems(b, cfg, c, rightX, y, rightW);
  const limit = footer(b, cfg, c, W, H) - cfg.sectionGap;
  return [limit - leftBottom, limit - rightBottom];
}

/**
 * Square gaps: the one under the header is shared by both columns; then the left column's two
 * and the right column's one, each column keeping an equal share of its slack at the bottom.
 */
function squareExtras(cfg: CardLayoutConfig, [left = 0, right = 0]: number[]): number[] {
  const cap = (v: number) => Math.min(Math.max(0, v), cfg.sectionGap * FLEX_GAP_MAX_SCALE);
  const top = cap(Math.min(left / 4, right / 3));
  const l = cap((left - top) / 3);
  const r = cap((right - top) / 2);
  return [top, l, l, r];
}

const SIZES = {
  story: { draw: story, extras: storyExtras },
  square: { draw: square, extras: squareExtras },
} as const;

/** The draw operations for one card size. */
export function layoutCard(size: CardSize, content: CardContent, measure: Measure): CardLayout {
  const { width, height } = CARD_SIZES[size];
  const cfg = CARD_LAYOUTS[size];
  const { draw, extras } = SIZES[size];
  const slack = draw(new Builder(measure), cfg, content, width, height, []);
  const b = new Builder(measure);
  draw(b, cfg, content, width, height, extras(cfg, slack));
  return { size, width, height, background: CARD_PALETTE.bg, ops: b.ops, truncated: b.truncated };
}
