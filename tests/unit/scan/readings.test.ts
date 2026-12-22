import { describe, expect, it } from "vitest";
import { PHOTO_ISSUE_FACTORS } from "@/lib/analysis/config";
import { analysePhotoParts, type DetectedFace } from "@/lib/analysis/pipeline";
import { REGION_NAMES } from "@/lib/analysis/regions";
import { scorePhoto } from "@/lib/analysis/score";
import { translator } from "@/i18n/messages";
import en from "@/i18n/messages/en.json";
import sq from "@/i18n/messages/sq.json";
import {
  buildScanReadings,
  factorKey,
  factorPercent,
  logLines,
  neutralLine,
  OTHER_FACTOR_REASONS,
  photoReading,
  pickSamplePixels,
  plotPoint,
  SAMPLES_PER_REGION,
  SCAN_STEPS,
} from "@/lib/scan";
import { loadFixtureImage, loadFixtureLandmarks, solidImage } from "../analysis/helpers";

const fixtureFace = (): DetectedFace => loadFixtureLandmarks().faces[0]!;
/** Decoding and analysing the real JPEG can take several seconds under coverage. */
const REAL_FIXTURE_TIMEOUT_MS = 20_000;

const has = (messages: unknown, key: string) =>
  key.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], messages) !==
  undefined;

describe("pickSamplePixels", () => {
  it("spreads the picks evenly, first item included", () => {
    expect(pickSamplePixels([0, 1, 2, 3, 4, 5, 6, 7], 4)).toEqual([0, 2, 4, 6]);
  });
  it("keeps all when there are fewer, none for max 0 or no items", () => {
    expect(pickSamplePixels(Uint32Array.from([5, 9]), 24)).toEqual([5, 9]);
    expect(pickSamplePixels([1, 2, 3], 0)).toEqual([]);
    expect(pickSamplePixels([])).toEqual([]);
  });
});

describe("analysePhotoParts and the scan readings (NASA fixture)", () => {
  it(
    "reports sampling then reading, and the readings agree with the summary",
    () => {
      const img = loadFixtureImage();
      const stages: string[] = [];
      const parts = analysePhotoParts(img, [fixtureFace()], { onStage: (s) => stages.push(s) });
      expect(stages).toEqual(["sampling", "reading"]);
      expect(parts.analysis.kind).toBe("analysed");
      const readings = buildScanReadings(img, parts.sample!, parts.quality);
      for (const name of REGION_NAMES) {
        const r = readings.regions[name];
        expect(r.kept).toBe(parts.sample!.regions[name].validPixels);
        expect(r.median).toEqual(parts.sample!.regions[name].median);
        expect(r.samples).toHaveLength(Math.min(SAMPLES_PER_REGION, r.kept));
      }
      expect(readings.angles).not.toBeNull();
      expect(Math.abs(readings.angles!.yaw)).toBeLessThan(15);

      // Numbers only: no pixel positions or indices, small, and structured-cloneable.
      const json = JSON.stringify(readings);
      expect(json).not.toMatch(/Indices|"x"|"y"|landmarks/);
      expect(json.length).toBeLessThan(12_000);
      expect(structuredClone(readings)).toEqual(readings);
    },
    REAL_FIXTURE_TIMEOUT_MS,
  );

  it("no sample and no stages after a blocked photo", () => {
    const stages: string[] = [];
    const parts = analysePhotoParts(solidImage(32, 32, { r: 200, g: 180, b: 160 }), [], {
      onStage: (s) => stages.push(s),
    });
    expect(parts.sample).toBeNull();
    expect(stages).toEqual([]);
  });

  it("no angles or cast without quality metrics", () => {
    const img = loadFixtureImage();
    const parts = analysePhotoParts(img, [fixtureFace()]);
    const readings = buildScanReadings(img, parts.sample!, { ok: true, issues: [], metrics: null });
    expect(readings.angles).toBeNull();
    expect(readings.castChroma).toBeNull();
  });
});

describe("photoReading", () => {
  it("is the photo part of the results page's own scoring", () => {
    const img = loadFixtureImage();
    const r = analysePhotoParts(img, [fixtureFace()]).analysis;
    if (r.kind !== "analysed") throw new Error("expected analysed");
    const reading = photoReading(r.summary);
    const score = scorePhoto(r.summary, {});
    expect(reading.score).toBe(score.undertone.photoScore);
    expect(reading.mstApprox).toBe(score.depth.mstApprox);
    expect(reading.confidencePercent).toBe(Math.round(score.photoConfidence.value * 100));
    expect(reading.factors.map((f) => f.reason)).toEqual(
      score.photoConfidence.factors.map((f) => f.reason),
    );
    expect(reading.mstSteps).toBe(10);
  });
});

describe("factorKey", () => {
  it("every reason has its own short label; an unknown one a generic label", () => {
    expect(factorKey("TOO_DARK")).toBe("analyze.scan.factors.TOO_DARK");
    expect(factorKey("uncalibrated")).toBe("analyze.scan.factors.uncalibrated");
    expect(factorKey("something-new")).toBe("analyze.scan.factors.other");
  });

  it("every factor label exists in English and Albanian, without makeup words", () => {
    const reasons = [...Object.keys(PHOTO_ISSUE_FACTORS), ...OTHER_FACTOR_REASONS, "x"];
    for (const reason of reasons) {
      const key = factorKey(reason);
      expect(has(en, key), `en ${key}`).toBe(true);
      expect(has(sq, key), `sq ${key}`).toBe(true);
      expect(translator("en")(key as never)).not.toMatch(/make-?up|blush|bronzer/i);
      expect(translator("sq")(key as never)).not.toMatch(/grim|ruzh|bronz/i);
    }
  });

  it("factorPercent shows the change", () => {
    expect(factorPercent(0.85)).toBe(-15);
    expect(factorPercent(1)).toBe(0);
  });
});

describe("logLines", () => {
  const readings = {
    regions: {
      forehead: { median: { L: 60, a: 12, b: 18 }, kept: 2100, covered: false, samples: [] },
      rightCheek: { median: null, kept: 0, covered: false, samples: [] },
      leftCheek: { median: { L: 61, a: 13, b: 17 }, kept: 1400, covered: false, samples: [] },
    },
    angles: { yaw: -4.4, pitch: 3.6 },
    castChroma: 2.345,
  };
  const all = new Set(SCAN_STEPS);

  it("one or more lines per reached step, from real numbers", () => {
    const lines = logLines({
      reached: all,
      geometry: { width: 1280, height: 1600, pointCount: 478 },
      readings,
      skin: { L: 62.04, a: 13.26, b: 19.71 },
    });
    const byKey = Object.fromEntries(lines.map((l) => [l.key, l.params]));
    expect(byKey["analyze.scan.log.size"]).toEqual({ width: 1280, height: 1600 });
    expect(byKey["analyze.scan.log.face"]).toEqual({ count: 478 });
    expect(byKey["analyze.scan.log.angles"]).toEqual({ yaw: "−4", pitch: "+4" });
    expect(byKey["analyze.scan.log.cast"]).toEqual({ chroma: "2.3" });
    expect(byKey["analyze.scan.log.forehead"]).toEqual({ count: 2100 });
    expect(byKey["analyze.scan.log.rightCheek"]).toEqual({ count: 0 });
    expect(byKey["analyze.scan.log.lab"]).toEqual({ L: "62.0", a: "13.3", b: "19.7" });
    expect(byKey["analyze.scan.log.hue"]).toEqual({ hue: 56 });
    for (const line of lines) {
      expect(has(en, line.key)).toBe(true);
      expect(has(sq, line.key)).toBe(true);
    }
  });

  it("says a covered region isn't used instead of counting its pixels", () => {
    const covered = {
      ...readings,
      regions: {
        ...readings.regions,
        forehead: { ...readings.regions.forehead, covered: true },
      },
    };
    const lines = logLines({ reached: all, geometry: null, readings: covered, skin: null });
    const line = lines.find((l) => l.key === "analyze.scan.log.coveredRegion")!;
    expect(line.keyParams).toEqual({ region: "analyze.scan.regions.forehead" });
    expect(lines.map((l) => l.key)).not.toContain("analyze.scan.log.forehead");
    expect(has(en, line.key) && has(sq, line.key)).toBe(true);
  });

  it("nothing for steps not reached or data not there yet", () => {
    expect(logLines({ reached: new Set(), geometry: null, readings: null, skin: null })).toEqual(
      [],
    );
    const lines = logLines({
      reached: all,
      geometry: null,
      readings: { ...readings, angles: null, castChroma: null },
      skin: null,
    });
    expect(lines.map((l) => l.key)).toEqual([
      "analyze.scan.log.castUnknown",
      "analyze.scan.log.forehead",
      "analyze.scan.log.rightCheek",
      "analyze.scan.log.leftCheek",
    ]);
  });
});

describe("the a*b* plot", () => {
  const size = { width: 300, height: 170 };
  it("maps a* across and b* up, clamped to the window", () => {
    expect(plotPoint({ a: -5, b: -5 }, size)).toEqual({ x: 0, y: 170 });
    expect(plotPoint({ a: 35, b: 45 }, size)).toEqual({ x: 300, y: 0 });
    expect(plotPoint({ a: 99, b: -99 }, size)).toEqual({ x: 300, y: 170 });
  });
  it("the neutral line starts at the origin and stays inside the box", () => {
    const line = neutralLine(size);
    expect(line.from).toEqual(plotPoint({ a: 0, b: 0 }, size));
    expect(line.to.x).toBeGreaterThan(line.from.x);
    expect(line.to.y).toBeLessThan(line.from.y);
    expect(line.to.x).toBeLessThanOrEqual(300);
    expect(line.to.y).toBeGreaterThanOrEqual(0);
  });
});
