import { afterEach, describe, expect, it, vi } from "vitest";
import { switchLanguage } from "@/i18n/switchLanguage";

const reducedMotion = (matches: boolean) =>
  vi.stubGlobal("matchMedia", () => ({ matches }) as MediaQueryList);

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, "startViewTransition");
  Reflect.deleteProperty(document, "elementFromPoint");
});

const withTransitions = () => {
  const start = vi.fn((change: () => void) => change());
  Object.assign(document, { startViewTransition: start });
  return start;
};

describe("switchLanguage", () => {
  it("crossfades when the browser can and motion is allowed", () => {
    reducedMotion(false);
    const start = withTransitions();
    const apply = vi.fn();
    switchLanguage(apply);
    expect(start).toHaveBeenCalledOnce();
    expect(apply).toHaveBeenCalledOnce();
  });

  it("changes at once with reduced motion", () => {
    reducedMotion(true);
    const start = withTransitions();
    const apply = vi.fn();
    switchLanguage(apply);
    expect(start).not.toHaveBeenCalled();
    expect(apply).toHaveBeenCalledOnce();
  });

  it("changes at once without the API", () => {
    reducedMotion(false);
    const apply = vi.fn();
    switchLanguage(apply);
    expect(apply).toHaveBeenCalledOnce();
  });

  it("keeps the text being read at the same height when the page above it grows", () => {
    reducedMotion(true);
    const element = document.body.appendChild(document.createElement("p"));
    let top = 200;
    element.getBoundingClientRect = () => ({ top }) as DOMRect;
    Object.assign(document, { elementFromPoint: () => element });
    vi.stubGlobal("scrollY", 500);
    const scrollBy = vi.fn();
    vi.stubGlobal("scrollBy", scrollBy);
    switchLanguage(() => {
      top = 260;
    });
    expect(scrollBy).toHaveBeenCalledWith({ top: 60, behavior: "instant" });
    element.remove();
  });
});
