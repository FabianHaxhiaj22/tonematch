import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import gemstones from "@/data/gemstones.json";
import metals from "@/data/metals.json";
import { AboutPage } from "@/features/content/AboutPage";
import { CONTACT_EMAIL, FAQ_GROUPS, GUIDE_SECTIONS } from "@/features/content/config";
import { ContactPage } from "@/features/content/ContactPage";
import { FaqPage } from "@/features/content/FaqPage";
import { GuidePage } from "@/features/content/GuidePage";
import { PHOTO_TIPS } from "@/features/photo/PhotoTips";
import { pageMetadata } from "@/features/content/metadata";
import { getMessage } from "@/i18n/messages";
import { pipelineSample } from "@/lib/pipeline/sample";
import { loadRecommendData } from "@/lib/recommend";
import { MAX_SAVED } from "@/lib/saved/config";
import { TIERS } from "@/lib/recommend/schema";
import { useLocaleStore } from "@/store/locale";

beforeEach(() => {
  act(() => useLocaleStore.getState().setLocale("en"));
  document.head.innerHTML = '<title>x</title><meta name="description" content="x">';
  // jsdom has no canvas: the pipeline picture then stays empty (its text is what is tested).
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});
afterEach(() => vi.restoreAllMocks());

const data = loadRecommendData();
const About = () => (
  <AboutPage
    sample={pipelineSample(data)}
    metalCount={data.metals.length}
    gemCount={data.gemstones.length}
    versions={{ next: "16", react: "19" }}
  />
);

const setLocale = (l: "en" | "sq") => act(() => useLocaleStore.getState().setLocale(l));
const description = () =>
  document.querySelector('meta[name="description"]')!.getAttribute("content");

describe("/guide", () => {
  it("shows every metal in the data, with its name, its swatch and its own text", () => {
    const { container } = render(<GuidePage />);
    const list = container.querySelector("[data-guide-metals]")!;
    const rows = list.querySelectorAll("[data-metal]");
    expect([...rows].map((r) => r.getAttribute("data-metal")).sort()).toEqual(
      metals.metals.map((m) => m.id).sort(),
    );
    for (const metal of metals.metals) {
      const row = list.querySelector(`[data-metal="${metal.id}"]`)!;
      expect(row.querySelector("[data-swatch]")!.getAttribute("data-swatch")).toBe(
        metal.swatch.join(" "),
      );
      expect(row).toHaveTextContent(getMessage("en", metal.nameKey as never));
      expect(row).toHaveTextContent(getMessage("en", `guide.metals.items.${metal.id}` as never));
    }
  });

  it("lists metals in the data's display order", () => {
    const { container } = render(<GuidePage />);
    const shown = [...container.querySelectorAll("[data-metal]")].map((r) =>
      r.getAttribute("data-metal"),
    );
    expect(shown).toEqual([...metals.metals].sort((a, b) => a.order - b.order).map((m) => m.id));
  });

  it("shows every gemstone in the data, with its name and colour, in its palette", () => {
    const { container } = render(<GuidePage />);
    for (const gem of gemstones.gemstones) {
      const cell = container.querySelector(`[data-gem="${gem.id}"]`)!;
      expect(cell, gem.id).not.toBeNull();
      expect(cell.querySelector("[data-swatch]")!.getAttribute("data-swatch")).toBe(gem.swatch);
      expect(cell).toHaveTextContent(getMessage("en", gem.nameKey as never));
      const palette = cell.closest("[data-guide-gems]")!.getAttribute("data-guide-gems");
      expect(palette).toBe(gem.affinity.warm > gem.affinity.cool ? "warm" : "cool");
    }
    expect(container.querySelectorAll("[data-gem]")).toHaveLength(gemstones.gemstones.length);
  });

  it("has every section with an h2 and an 'On this page' link to it", () => {
    render(<GuidePage />);
    const toc = screen.getByRole("navigation", { name: "On this page" });
    for (const id of GUIDE_SECTIONS) {
      const section = document.getElementById(id)!;
      expect(section.tagName).toBe("SECTION");
      const title = within(section).getByRole("heading", { level: 2 }).textContent!;
      expect(within(toc).getByRole("link", { name: title })).toHaveAttribute("href", `#${id}`);
    }
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("explains the tiers in the engine's order, with the engine's tier names", () => {
    render(<GuidePage />);
    const reading = document.getElementById("reading")!;
    const terms = [...reading.querySelectorAll("dt")].map((d) => d.textContent);
    expect(terms).toEqual(TIERS.map((t) => getMessage("en", `recommend.tiers.${t}`)));
    expect(reading).toHaveTextContent("Below 50% confidence");
    expect(reading).toHaveTextContent("Why neutral is a real answer");
  });

  it("labels MST as approximate, credits it, and never mentions race or ethnicity", () => {
    const { container } = render(<GuidePage />);
    const depth = document.getElementById("depth")!;
    expect(depth).toHaveTextContent(/approximate/);
    expect(depth).toHaveTextContent("MST 1–2");
    expect(within(depth).getByRole("link", { name: "CC BY 4.0" })).toHaveAttribute(
      "rel",
      "license",
    );
    expect(depth).toHaveTextContent("says nothing about who you are or where you come from");
    expect(container.textContent).not.toMatch(/\brace|ethnic/i);
    setLocale("sq");
    expect(container.textContent).not.toMatch(/\bracë|\braca|etni/i);
  });

  it("reuses the photo tips", () => {
    render(<GuidePage />);
    const tips = document.getElementById("photo-tips")!;
    expect(within(tips).getAllByRole("listitem")).toHaveLength(PHOTO_TIPS.length);
    expect(tips).toHaveTextContent("hold a plain sheet of white paper next to your face");
    expect(tips).toHaveTextContent("Turn off the flash");
  });

  it("switches to Albanian, page title and description included", () => {
    render(<GuidePage />);
    expect(document.title).toBe("Metals & undertones · ToneMatch");
    setLocale("sq");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Metalet dhe nëntonet");
    expect(document.title).toBe("Metalet dhe nëntonet · ToneMatch");
    expect(description()).toMatch(/^Çfarë është nëntoni/);
  });
});

describe("/faq", () => {
  it("every question is a native disclosure, closed by default, grouped under an h2", () => {
    const { container } = render(<FaqPage />);
    const all = container.querySelectorAll("details");
    expect(all).toHaveLength(FAQ_GROUPS.flatMap((g) => g.items).length);
    for (const group of FAQ_GROUPS) {
      const section = document.getElementById(group.id)!;
      expect(within(section).getByRole("heading", { level: 2 })).toBeInTheDocument();
      expect(section.querySelectorAll("details")).toHaveLength(group.items.length);
    }
    for (const d of all) {
      expect(d.open).toBe(false);
      expect(d.querySelector("summary")!.textContent!.trim()).not.toBe("");
    }
    const ids = [...all].map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("opens and closes on a click on the question", () => {
    render(<FaqPage />);
    const summary = screen.getByText("Does my photo leave my device?", {
      selector: "summary span",
    });
    const details = summary.closest("details")!;
    fireEvent.click(summary);
    expect(details.open).toBe(true);
    fireEvent.click(summary);
    expect(details.open).toBe(false);
  });

  it("fills values from config and covers the asked topics", () => {
    const { container } = render(<FaqPage />);
    expect(container).toHaveTextContent(`up to your ${MAX_SAVED} most recent`);
    for (const text of [
      "HEIC",
      "Monk Skin Tone",
      "It's free, and there's no account",
      "calibration",
    ]) {
      expect(container).toHaveTextContent(text);
    }
    expect(screen.getByRole("link", { name: "Get in touch" })).toHaveAttribute("href", "/contact");
  });

  it("switches to Albanian", () => {
    render(<FaqPage />);
    setLocale("sq");
    expect(
      screen.getByText("A largohet fotoja ime nga pajisja?", { selector: "summary span" }),
    ).toBeInTheDocument();
    expect(document.title).toBe("Pyetje të shpeshta · ToneMatch");
  });
});

describe("/about", () => {
  it("has the sections, the authors with their GitHub links, and visible placeholders", () => {
    const { container } = render(<About />);
    for (const id of ["who", "why", "how", "privacy", "build"]) {
      expect(document.getElementById(id), id).not.toBeNull();
    }
    const team = screen.getByRole("list", { name: "The team" });
    expect(within(team).getAllByRole("listitem")).toHaveLength(2);
    expect(within(team).getByRole("link", { name: "GitHub: Fabian Haxhiaj" })).toHaveAttribute(
      "href",
      "https://github.com/FabianHaxhiaj22",
    );
    expect(within(team).getByRole("link", { name: "GitHub: Erdiona Tola" })).toHaveAttribute(
      "href",
      "https://github.com/tolaerdiona-commits",
    );
    expect(container).toHaveTextContent("Computer Science student at Polis University");
    expect(container).toHaveTextContent("We plan every feature and review every change");
    // "How we build it" is neutral: no tool or AI named (owners, 2026-12-12).
    expect(document.getElementById("build")!.textContent).not.toMatch(/Claude|\bAI\b/);
    expect(container).toHaveTextContent("Tirana");
    expect(screen.getByRole("link", { name: "Read the full guide" })).toHaveAttribute(
      "href",
      "/guide",
    );
  });

  it("has no reviews or testimonials", () => {
    const { container } = render(<About />);
    expect(container.textContent).not.toMatch(
      /review(s|ed) by (our )?(users|customers)|testimonial|★/i,
    );
  });

  it("switches to Albanian", () => {
    render(<About />);
    setLocale("sq");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Historia jonë");
    expect(document.title).toBe("Rreth nesh · ToneMatch");
  });
});

describe("/contact", () => {
  it("is a mailto link with the project address, a GitHub issue link, and no form", () => {
    const { container } = render(<ContactPage />);
    expect(screen.getByRole("link", { name: CONTACT_EMAIL })).toHaveAttribute(
      "href",
      `mailto:${CONTACT_EMAIL}`,
    );
    expect(CONTACT_EMAIL).toBe("tonematch.eu@gmail.com");
    expect(screen.getByRole("link", { name: "Report it on GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/FabianHaxhiaj22/tonematch/issues/new",
    );
    expect(container.querySelector("form, input, textarea, iframe")).toBeNull();
    expect(screen.getByRole("link", { name: "Read the FAQ" })).toHaveAttribute("href", "/faq");
  });

  it("switches to Albanian", () => {
    render(<ContactPage />);
    setLocale("sq");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Na shkruaj");
    expect(screen.getByRole("link", { name: "Raportoje në GitHub" })).toBeInTheDocument();
    expect(document.title).toBe("Kontakt · ToneMatch");
  });
});

describe("server metadata", () => {
  it("is built from the English messages", () => {
    expect(pageMetadata("meta.faq.title", "meta.faq.description")).toEqual({
      title: "FAQ · ToneMatch",
      description: getMessage("en", "meta.faq.description"),
    });
  });
});

describe("InViewReveal", () => {
  type Callback = (entries: { isIntersecting: boolean }[]) => void;
  let callbacks: Callback[] = [];
  let disconnected = 0;

  beforeEach(() => {
    callbacks = [];
    disconnected = 0;
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(cb: Callback) {
          callbacks.push(cb);
        }
        observe() {}
        disconnect() {
          disconnected++;
        }
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  const states = (c: HTMLElement) =>
    [...c.querySelectorAll("[data-reveal]")].map((e) => e.getAttribute("data-reveal"));

  it("renders every section in its final state first, then hides only those off screen", () => {
    const { container } = render(<ContactPage />);
    // The contact page has no sections; use the FAQ for several.
    expect(states(container)).toEqual([]);
    const faq = render(<FaqPage />).container;
    expect(states(faq).every((s) => s === "shown")).toBe(true);
    expect(callbacks).toHaveLength(FAQ_GROUPS.length);

    act(() => {
      callbacks[0]!([{ isIntersecting: true }]); // on screen: never animates
      callbacks[1]!([{ isIntersecting: false }]); // below the fold: waits hidden
    });
    expect(states(faq).slice(0, 2)).toEqual(["done", "waiting"]);
    expect(disconnected).toBe(1);

    act(() => callbacks[1]!([{ isIntersecting: true }]));
    expect(states(faq)[1]).toBe("revealing");
    expect(disconnected).toBe(2);
  });

  it("ignores an empty report", () => {
    const { container } = render(<FaqPage />);
    act(() => callbacks[0]!([]));
    expect(states(container)[0]).toBe("shown");
  });
});
