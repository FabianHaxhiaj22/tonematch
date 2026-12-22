import { describe, expect, it } from "vitest";
import { curtainHref, headerHidden, scrollProgress } from "@/lib/motion";

describe("scrollProgress", () => {
  it("is 0 before a tall section reaches the top and 1 once its end reaches the bottom", () => {
    expect(scrollProgress(100, 3000, 1000)).toBe(0);
    expect(scrollProgress(0, 3000, 1000)).toBe(0);
    expect(scrollProgress(-1000, 3000, 1000)).toBe(0.5);
    expect(scrollProgress(-2000, 3000, 1000)).toBe(1);
    expect(scrollProgress(-5000, 3000, 1000)).toBe(1);
  });

  it("handles a section no taller than the screen", () => {
    expect(scrollProgress(10, 500, 1000)).toBe(0);
    expect(scrollProgress(-10, 500, 1000)).toBe(1);
  });
});

describe("headerHidden", () => {
  it("hides on the way down and shows on the way up", () => {
    expect(headerHidden(false, 100, 200)).toBe(true);
    expect(headerHidden(true, 400, 300)).toBe(false);
  });

  it("always shows near the top", () => {
    expect(headerHidden(true, 0, 40)).toBe(false);
  });

  it("ignores tiny movements", () => {
    expect(headerHidden(true, 300, 302)).toBe(true);
    expect(headerHidden(false, 300, 298)).toBe(false);
  });
});

describe("curtainHref", () => {
  const here = "https://example.test/about";
  const click = { button: 0, modified: false, defaultPrevented: false };
  const link = (href: string, extra: { target?: string; download?: boolean } = {}) => ({
    href: new URL(href, here).href,
    target: extra.target ?? "",
    download: extra.download ?? false,
  });

  it("covers a plain click on a link to another page of the site", () => {
    expect(curtainHref(link("/faq"), here, click)).toBe("/faq");
    expect(curtainHref(link("/guide?x=1#metals"), here, click)).toBe("/guide?x=1#metals");
  });

  it.each([
    ["a jump within the page", link("/about#team"), click],
    ["the current page", link("/about"), click],
    ["another site", link("https://other.test/"), click],
    ["a mailto link", link("mailto:a@b.test"), click],
    ["a download", link("/faq", { download: true }), click],
    ["a new-tab link", link("/faq", { target: "_blank" }), click],
    ["a middle click", link("/faq"), { ...click, button: 1 }],
    ["a ctrl click", link("/faq"), { ...click, modified: true }],
    ["a click already handled", link("/faq"), { ...click, defaultPrevented: true }],
  ])("leaves %s alone", (_, a, event) => {
    expect(curtainHref(a, here, event)).toBeNull();
  });

  it("never returns a path that a router could read as another site", () => {
    const sneaky = link(`${new URL(here).origin}//other.test/x`);
    const out = curtainHref(sneaky, here, click);
    expect(out).not.toBeNull();
    expect(out).not.toMatch(/^[/\\]{2}/);
    expect(out).toBe("/other.test/x");
  });
});
