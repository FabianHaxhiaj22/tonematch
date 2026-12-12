import { describe, expect, it } from "vitest";
import { foldQuery, highlight, matchesQuery } from "@/lib/faq";

const marked = (text: string, q: string, locale?: string) =>
  highlight(text, q, locale)
    .map((s) => (s.hit ? `[${s.text}]` : s.text))
    .join("");

describe("foldQuery", () => {
  it("lower-cases, drops accents, trims and squeezes spaces", () => {
    expect(foldQuery("  Çfarë   RUHET ")).toBe("cfare ruhet");
    expect(foldQuery("")).toBe("");
  });
});

describe("matchesQuery", () => {
  it("matches anywhere in any text, ignoring case and accents", () => {
    expect(matchesQuery(["Does my photo leave my device?", "No."], "PHOTO")).toBe(true);
    expect(matchesQuery(["Q", "Fotoja nuk ngarkohet kurrë."], "kurre")).toBe(true);
    expect(matchesQuery(["Çfarë ruhet dhe ku?"], "cfare")).toBe(true);
    expect(matchesQuery(["Q", "A"], "iphone")).toBe(false);
  });

  it("matches everything when the query is empty or spaces", () => {
    expect(matchesQuery(["anything"], "")).toBe(true);
    expect(matchesQuery(["anything"], "   ")).toBe(true);
  });
});

describe("highlight", () => {
  it("marks every match as written in the text", () => {
    expect(marked("Saved results are saved here", "saved")).toBe(
      "[Saved] results are [saved] here",
    );
  });

  it("maps accent-free queries onto the accented letters", () => {
    expect(marked("Çfarë ruhet dhe ku?", "cfare")).toBe("[Çfarë] ruhet dhe ku?");
    expect(marked("përgjigje", "pergj")).toBe("[përgj]igje");
  });

  it("keeps text that was already decomposed whole", () => {
    const decomposed = "Çfarë".normalize("NFD");
    expect(highlight(decomposed, "cfare")).toEqual([{ text: decomposed, hit: true }]);
  });

  it("returns the text as one piece when nothing matches or the query is empty", () => {
    expect(highlight("No match here", "zzz")).toEqual([{ text: "No match here", hit: false }]);
    expect(highlight("Text", " ")).toEqual([{ text: "Text", hit: false }]);
  });

  it("handles characters outside the basic plane", () => {
    expect(marked("a 💎 gem", "gem")).toBe("a 💎 [gem]");
    expect(marked("💎 gem", "💎")).toBe("[💎] gem");
  });

  it("uses the locale's lower case", () => {
    // Turkish lower-cases I to a dotless ı: only a locale-aware fold finds it.
    expect(matchesQuery(["IRMAK"], "ırmak", "tr")).toBe(true);
    expect(matchesQuery(["IRMAK"], "ırmak", "en")).toBe(false);
  });
});
