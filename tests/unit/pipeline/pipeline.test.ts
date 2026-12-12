import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  LUMINANCE_TRIM_LOW,
  MAX_PITCH_DEG,
  MAX_YAW_DEG,
  MIN_VALID_PIXELS,
  OUTLIER_DELTA_E,
  OVERALL_MAX_UNCALIBRATED,
} from "@/lib/analysis/config";
import { LANDMARK_COUNT, SCAN_SKIN } from "@/lib/landing/config";
import { rankingsByUndertone } from "@/lib/landing/rankings";
import { readTone, toneHex, toneLab } from "@/lib/landing/tone";
import {
  PIPELINE_CAPTION_DIM,
  PIPELINE_MESH_FADED,
  PIPELINE_PICKS,
  PIPELINE_SOURCES,
  PIPELINE_START,
  PIPELINE_STEPS,
  pipelineCaption,
  pipelineStage,
  pipelineValues,
  stepAt,
} from "@/lib/pipeline";
import { pipelineSample } from "@/lib/pipeline/sample";
import { loadRecommendData } from "@/lib/recommend";

const data = loadRecommendData();

describe("pipeline steps", () => {
  it("are six, starting at the photo", () => {
    expect(PIPELINE_STEPS).toEqual(["photo", "points", "areas", "numbers", "reading", "picks"]);
    expect(PIPELINE_STEPS[PIPELINE_START]).toBe("photo");
  });

  it("build the picture up step by step", () => {
    expect(PIPELINE_STEPS.map(pipelineStage)).toEqual([
      { mesh: 0, meshAlpha: 1, regions: 0, dim: 0 },
      { mesh: 1, meshAlpha: 1, regions: 0, dim: 0 },
      { mesh: 1, meshAlpha: PIPELINE_MESH_FADED, regions: 1, dim: 0 },
      { mesh: 1, meshAlpha: PIPELINE_MESH_FADED, regions: 1, dim: PIPELINE_CAPTION_DIM },
      { mesh: 1, meshAlpha: PIPELINE_MESH_FADED, regions: 1, dim: PIPELINE_CAPTION_DIM },
      { mesh: 1, meshAlpha: PIPELINE_MESH_FADED, regions: 1, dim: PIPELINE_CAPTION_DIM },
    ]);
  });

  it("caption only the last three steps", () => {
    expect(PIPELINE_STEPS.map(pipelineCaption)).toEqual([
      null,
      null,
      null,
      "numbers",
      "reading",
      "picks",
    ]);
  });

  it("wrap around for the arrow keys", () => {
    expect(stepAt(0, 1)).toBe(1);
    expect(stepAt(5, 1)).toBe(0);
    expect(stepAt(0, -1)).toBe(5);
    expect(stepAt(3, -1)).toBe(2);
  });

  it("point at code that exists", () => {
    for (const path of Object.values(PIPELINE_SOURCES)) expect(existsSync(path), path).toBe(true);
  });
});

describe("pipelineValues", () => {
  it("quotes the analysis config, as whole numbers", () => {
    expect(pipelineValues()).toEqual({
      points: LANDMARK_COUNT,
      yaw: MAX_YAW_DEG,
      pitch: MAX_PITCH_DEG,
      trim: Math.round(LUMINANCE_TRIM_LOW * 100),
      deltaE: OUTLIER_DELTA_E,
      pixels: MIN_VALID_PIXELS,
      cap: Math.round(OVERALL_MAX_UNCALIBRATED * 100),
    });
    for (const v of Object.values(pipelineValues())) expect(Number.isInteger(v)).toBe(true);
  });
});

describe("pipelineSample", () => {
  const sample = pipelineSample(data);
  const lab = toneLab(SCAN_SKIN.depth, SCAN_SKIN.undertone);
  const reading = readTone(lab, rankingsByUndertone(data));

  it("is the face card's illustrative colour, read by the app's own rules", () => {
    expect(sample.hex).toBe(toneHex(lab));
    expect(sample.lab.L).toBeCloseTo(lab.L, 1);
    expect(sample.lab.a).toBeCloseTo(lab.a, 1);
    expect(sample.lab.b).toBeCloseTo(lab.b, 1);
    for (const v of Object.values(sample.lab)) expect(Math.round(v * 10)).toBeCloseTo(v * 10, 6);
    expect(sample.undertone).toBe(reading.undertone);
    expect(sample.depth).toBe(reading.depth);
    expect(sample.mstApprox).toBe(reading.mstApprox);
  });

  it("names the engine's top metals with their data colours", () => {
    expect(sample.metals.map((m) => m.id)).toEqual(
      reading.metals.slice(0, PIPELINE_PICKS).map((m) => m.id),
    );
    for (const m of sample.metals) {
      expect(m.swatch).toEqual(data.metals.find((d) => d.id === m.id)!.swatch);
    }
  });
});
