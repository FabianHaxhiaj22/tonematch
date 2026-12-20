import { act } from "@testing-library/react";
import type { ReactElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Gem } from "@/components/brand/Gem";
import { FaqDrawing } from "@/features/content/FaqDrawing";
import { FAQ_DRAWINGS } from "@/features/content/FaqDrawing";
import { FaceMesh } from "@/features/landing/FaceMesh";
import { PinnedScan } from "@/features/landing/PinnedScan";
import { UndertoneDial } from "@/features/results/UndertoneDial";
import Home from "@/app/page";
import { AboutPage } from "@/features/content/AboutPage";
import { FaqPage } from "@/features/content/FaqPage";
import { GuidePage } from "@/features/content/GuidePage";
import { pipelineSample } from "@/lib/pipeline/sample";
import { loadRecommendData } from "@/lib/recommend";
import { round } from "@/lib/svg";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/",
}));
const data = loadRecommendData();

/**
 * The server and the browser can disagree in the last digit of a float (sin, cos and friends are
 * not required to agree to the last bit), which makes React report a hydration mismatch in dev.
 * So every number a component writes into SVG must be rounded, and each of these must hydrate
 * from its own server HTML without a console error.
 */
const MAX_DECIMALS = 3;

const cases: [string, () => ReactElement][] = [
  ["FaceMesh", () => <FaceMesh />],
  ["UndertoneDial", () => <UndertoneDial score={0.37} />],
  ["Gem", () => <Gem stone="garnet" />],
  ["PinnedScan", () => <PinnedScan />],
  ["landing page", () => <Home />],
  ["guide page", () => <GuidePage />],
  ["faq page", () => <FaqPage />],
  [
    "about page",
    () => (
      <AboutPage
        sample={pipelineSample(data)}
        metalCount={data.metals.length}
        gemCount={data.gemstones.length}
        versions={{ next: "16", react: "19" }}
      />
    ),
  ],
  ...Object.values(FAQ_DRAWINGS).map(
    (k) => [`FaqDrawing ${k}`, () => <FaqDrawing kind={k} />] as [string, () => ReactElement],
  ),
];

afterEach(() => vi.restoreAllMocks());

describe("SVG numbers are rounded", () => {
  it.each(cases)("%s writes at most 3 decimals", (_, make) => {
    const html = renderToString(make());
    // Only SVG geometry: class names (Tailwind's 1.0625rem) are not coordinates.
    const attrs = [
      ...html.matchAll(/ (?:x|y|x1|y1|x2|y2|cx|cy|r|d|points|transform|viewBox)="([^"]*)"/g),
    ];
    const long = attrs.flatMap((m) => [...m[1]!.matchAll(/\d+\.\d{4,}/g)].map((n) => n[0]));
    expect(long).toEqual([]);
  });

  it("round() fixes the precision and drops negative zero", () => {
    expect(round(0.6384345884812358)).toBe(0.638);
    expect(round(0.6384345884812359)).toBe(round(0.6384345884812358));
    expect(round(-0.0001)).toBe(0);
    expect(Object.is(round(-0.0001), 0)).toBe(true);
    expect(round(12.34567, 1)).toBe(12.3);
    expect(MAX_DECIMALS).toBe(3);
  });
});

describe("hydration", () => {
  it.each(cases)("%s hydrates from its server HTML without a warning", async (_, make) => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const container = document.createElement("div");
    container.innerHTML = renderToString(make());
    document.body.append(container);
    const recoverable: unknown[] = [];
    await act(async () => {
      hydrateRoot(container, make(), { onRecoverableError: (e) => recoverable.push(e) });
    });
    expect(recoverable).toEqual([]);
    expect(error.mock.calls).toEqual([]);
    expect(warn.mock.calls).toEqual([]);
    container.remove();
  });
});
