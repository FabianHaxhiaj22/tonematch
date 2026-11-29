import { describe, expect, it } from "vitest";
import {
  findPlaceholders,
  hasPlaceholder,
  PLACEHOLDER_CLOSE,
  PLACEHOLDER_OPEN,
  placeholderKeys,
} from "@/lib/content";

describe("placeholder markers", () => {
  it("uses the white square brackets U+27E6 / U+27E7", () => {
    expect(PLACEHOLDER_OPEN).toBe("⟦");
    expect(PLACEHOLDER_CLOSE).toBe("⟧");
  });

  it("finds every marker with its line and column", () => {
    const text = "first line\nname: ⟦your name⟧, mail ⟦email⟧\r\n\n  ⟦bio⟧";
    expect(findPlaceholders(text)).toEqual([
      { line: 2, column: 7, text: "⟦your name⟧" },
      { line: 2, column: 25, text: "⟦email⟧" },
      { line: 4, column: 3, text: "⟦bio⟧" },
    ]);
  });

  it("ignores an unclosed bracket, a lone closing bracket and markers split over lines", () => {
    expect(findPlaceholders("⟦ not closed")).toEqual([]);
    expect(findPlaceholders("closed ⟧ only")).toEqual([]);
    expect(findPlaceholders("⟦split\nover lines⟧")).toEqual([]);
    expect(findPlaceholders("")).toEqual([]);
  });

  it("finds an empty marker and keeps going after it", () => {
    expect(findPlaceholders("⟦⟧ and ⟦x⟧").map((p) => p.text)).toEqual(["⟦⟧", "⟦x⟧"]);
  });

  it("ordinary brackets are not markers", () => {
    expect(hasPlaceholder("[not] {this} (either) “or this”")).toBe(false);
    expect(hasPlaceholder("Email: ⟦project email⟧")).toBe(true);
  });

  it("lists the message keys that still hold a marker, sorted", () => {
    expect(
      placeholderKeys({
        "b.bio": "⟦bio⟧",
        "a.title": "Our story",
        "a.photo": "⟦photo⟧",
      }),
    ).toEqual(["a.photo", "b.bio"]);
  });
});
