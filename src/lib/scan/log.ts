/**
 * The scan panel's live log (M7.5b): one or two lines per step, from real numbers only. Returns
 * message keys and parameters; the panel translates them. Pure.
 */
import { hueAngle, type Lab } from "@/lib/color";
import { LOG_LAB_DECIMALS } from "./config";
import type { ScanReadings } from "./readings";
import type { ScanStep } from "./steps";

export type LogLine = {
  step: ScanStep;
  key: string;
  params?: Record<string, string | number>;
  /** Params that are message keys: the panel translates them first. */
  keyParams?: Record<string, string>;
};

export type LogInput = {
  /** Steps that have started (active or done). */
  reached: ReadonlySet<ScanStep>;
  /** From the `scan` message, once the face is found. */
  geometry: { width: number; height: number; pointCount: number } | null;
  /** From the result. */
  readings: ScanReadings | null;
  /** The overall skin colour (the result's summary). */
  skin: Lab | null;
};

const fixed = (v: number, d = LOG_LAB_DECIMALS) => v.toFixed(d);
const signedDeg = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(Math.round(v))}`;

export function logLines({ reached, geometry, readings, skin }: LogInput): LogLine[] {
  const lines: LogLine[] = [];
  if (reached.has("prepare") && geometry) {
    lines.push({
      step: "prepare",
      key: "analyze.scan.log.size",
      params: { width: geometry.width, height: geometry.height },
    });
  }
  if (reached.has("face") && geometry) {
    lines.push({
      step: "face",
      key: "analyze.scan.log.face",
      params: { count: geometry.pointCount },
    });
  }
  if (reached.has("check") && readings) {
    if (readings.angles) {
      lines.push({
        step: "check",
        key: "analyze.scan.log.angles",
        params: { yaw: signedDeg(readings.angles.yaw), pitch: signedDeg(readings.angles.pitch) },
      });
    }
    lines.push(
      readings.castChroma === null
        ? { step: "check", key: "analyze.scan.log.castUnknown" }
        : {
            step: "check",
            key: "analyze.scan.log.cast",
            params: { chroma: fixed(readings.castChroma) },
          },
    );
  }
  if (reached.has("sample") && readings) {
    for (const region of ["forehead", "rightCheek", "leftCheek"] as const) {
      const r = readings.regions[region];
      lines.push(
        r.covered
          ? {
              step: "sample",
              key: "analyze.scan.log.coveredRegion",
              keyParams: { region: `analyze.scan.regions.${region}` },
            }
          : { step: "sample", key: `analyze.scan.log.${region}`, params: { count: r.kept } },
      );
    }
  }
  if (reached.has("read") && skin) {
    lines.push({
      step: "read",
      key: "analyze.scan.log.lab",
      params: { L: fixed(skin.L), a: fixed(skin.a), b: fixed(skin.b) },
    });
    lines.push({
      step: "read",
      key: "analyze.scan.log.hue",
      params: { hue: Math.round(hueAngle(skin)) },
    });
  }
  return lines;
}
