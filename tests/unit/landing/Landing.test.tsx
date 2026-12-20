import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Home from "@/app/page";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { HowItWorks } from "@/features/landing/HowItWorks";
import { LightTable } from "@/features/landing/LightTable";
import { rankingsByUndertone } from "@/lib/landing/rankings";
import { loadRecommendData } from "@/lib/recommend";
import { useLocaleStore } from "@/store/locale";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/",
}));

beforeEach(() => {
  act(() => useLocaleStore.getState().setLocale("en"));
});

describe("landing page", () => {
  it("has one h1 and the seven sections of the design, with the privacy promise before the end", () => {
    render(<Home />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Find the metals that love your skin",
    );
    const regions = screen
      .getAllByRole("region")
      .map((r) => r.getAttribute("aria-labelledby") ?? r.getAttribute("aria-label"));
    expect(regions).toEqual([
      "hero-title",
      "shift-title",
      "scan-title",
      "gallery-title",
      "compare-title",
      "Matched to your skin.",
      "privacy-title",
      "cta-title",
    ]);
    expect(screen.getByRole("region", { name: "Your photo stays with you" })).toHaveAttribute(
      "id",
      "privacy",
    );
    expect(screen.getByText("Your photo never leaves your device")).toBeInTheDocument();
  });

  it("both calls to action open the analysis page", () => {
    render(<Home />);
    const links = screen.getAllByRole("link", { name: "Start your scan" });
    expect(links).toHaveLength(2);
    for (const l of links) expect(l).toHaveAttribute("href", "/analyze");
  });

  it("the hero readout is an example, read by the app's own rules", () => {
    render(<Home />);
    const hero = screen.getByRole("region", { name: /Find the metals/ });
    expect(within(hero).getByText("Example reading")).toBeInTheDocument();
    expect(within(hero).getByText("Undertone").nextSibling).toHaveTextContent("Warm");
    expect(within(hero).getByText("Best metal").nextSibling).toHaveTextContent("Yellow gold");
    // The mesh is one labelled image; the samples are the three areas the analysis reads.
    expect(
      within(hero).getByRole("img", {
        name: /face mesh with skin samples on the forehead and both cheeks/,
      }),
    ).toBeInTheDocument();
    for (const area of ["Forehead", "Left cheek", "Right cheek"]) {
      expect(within(hero).getByText(area)).toBeInTheDocument();
    }
    expect(within(hero).queryByText(/jaw/i)).toBeNull();
  });

  it("the ring gallery lists all seven metals, ranked, and the compare slider is labelled", () => {
    render(<Home />);
    const gallery = screen.getByRole("region", { name: "Every metal, ranked for you." });
    const items = within(gallery).getAllByRole("listitem");
    expect(items).toHaveLength(7);
    expect(items[0]).toHaveTextContent("Yellow gold");
    expect(
      screen.getByRole("slider", { name: "Compare silver and gold on the same skin" }),
    ).toHaveAttribute("type", "range");
  });

  it("pinned sections keep all their text in the page for readers", () => {
    render(<Home />);
    const scan = screen.getByRole("region", { name: "Reading your skin" });
    for (const t of ["Forehead", "Left cheek", "Right cheek"]) {
      expect(within(scan).getAllByText(t).length).toBeGreaterThan(0);
    }
    expect(screen.getByText(/from very light to very deep/)).toBeInTheDocument();
  });

  it("switches every text to Albanian", () => {
    render(<Home />);
    act(() => useLocaleStore.getState().setLocale("sq"));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Gjej metalet që i rrinë bukur lëkurës sate",
    );
    expect(screen.getAllByRole("link", { name: "Nis analizën" })).toHaveLength(2);
    expect(screen.getByRole("slider", { name: /Krahaso argjendin/ })).toBeInTheDocument();
    expect(screen.getByText("Shembull leximi")).toBeInTheDocument();
  });

  it("has no artwork circles outside the rings and the mesh", () => {
    const { container } = render(<Home />);
    expect(container.querySelectorAll(".tm-ring").length).toBe(9); // 7 in the gallery + 2 in compare
  });

  it("never mentions race or ethnicity, and never claims to detect filters or makeup", () => {
    const { container } = render(<Home />);
    expect(container.textContent).not.toMatch(/race|ethnic|we detect|detects? (filters|makeup)/i);
    expect(container.textContent).not.toMatch(/measured|jaw/i);
  });
});

describe("the light table (now on the guide page)", () => {
  const swatches = Object.fromEntries(loadRecommendData().metals.map((m) => [m.id, m.swatch]));
  const rankings = rankingsByUndertone(loadRecommendData());

  it("two labelled sliders with readings; the ranking follows the colour", () => {
    render(<LightTable rankings={rankings} swatches={swatches} />);
    const table = screen.getByRole("region", { name: "See the rules at work" });
    const depth = within(table).getByRole("slider", { name: /Depth/ });
    const tone = within(table).getByRole("slider", { name: /Undertone/ });
    expect(tone).toHaveAttribute("aria-valuetext", "Warm undertone");
    const ranking = within(table).getByRole("list", {
      name: "All seven metals, ranked for this colour",
    });
    expect(within(ranking).getAllByRole("listitem")).toHaveLength(7);
    expect(within(ranking).getAllByRole("listitem")[0]).toHaveTextContent("Yellow gold");

    fireEvent.change(tone, { target: { value: "-100" } });
    expect(tone).toHaveAttribute("aria-valuetext", "Cool undertone");
    expect(within(ranking).getAllByRole("listitem")[0]).toHaveTextContent("Silver");
    expect(screen.getByTestId("table-caption")).toHaveTextContent(/^Cool undertone/);

    fireEvent.change(depth, { target: { value: "100" } });
    expect(depth).toHaveAttribute("aria-valuetext", "Very deep skin");
  });

  it("Albanian: the table sentence and the slider readings switch language", () => {
    render(<LightTable rankings={rankings} swatches={swatches} />);
    act(() => useLocaleStore.getState().setLocale("sq"));
    expect(screen.getByTestId("table-caption")).toHaveTextContent(
      "Nënton i ngrohtë · Lëkurë ezmere → ar i verdhë dhe ar rozë të rrinë më mirë",
    );
    expect(screen.getByRole("slider", { name: /Nëntoni/ })).toHaveAttribute(
      "aria-valuetext",
      "Nënton i ngrohtë",
    );
  });

  it("how it works: three steps and the guide link", () => {
    render(<HowItWorks />);
    const how = screen.getByRole("region", { name: "How it works" });
    expect(within(how).getAllByRole("listitem")).toHaveLength(3);
    expect(within(how).getByRole("link", { name: /guide to metals/ })).toHaveAttribute(
      "href",
      "/guide",
    );
  });
});

describe("site header and footer", () => {
  it("header: skip link, home link with the wordmark, page links, language switch, menu", () => {
    render(<SiteHeader />);
    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#main");
    expect(screen.getByRole("link", { name: "ToneMatch" })).toHaveAttribute("href", "/");
    // The desktop nav; the phone menu's copy is hidden until opened.
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(
      within(nav)
        .getAllByRole("link")
        .map((l) => [l.textContent, l.getAttribute("href")]),
    ).toEqual([
      ["Analyse", "/analyze"],
      ["Guide", "/guide"],
      ["FAQ", "/faq"],
      ["About", "/about"],
    ]);
    expect(screen.getByRole("group", { name: "Language" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "false");
  });

  it("footer: guidance note and links to the content pages and My results (M6d)", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("contentinfo")).toHaveTextContent("not a measurement");
    const nav = screen.getByRole("navigation", { name: "Site" });
    expect(
      within(nav)
        .getAllByRole("link")
        .map((l) => [l.textContent, l.getAttribute("href")]),
    ).toEqual([
      ["About", "/about"],
      ["Guide", "/guide"],
      ["FAQ", "/faq"],
      ["Contact", "/contact"],
      ["My results", "/my-results"],
    ]);
  });

  it("footer and header switch to Albanian", () => {
    render(
      <>
        <SiteHeader />
        <SiteFooter />
      </>,
    );
    act(() => useLocaleStore.getState().setLocale("sq"));
    expect(screen.getByRole("navigation", { name: "Navigimi kryesor" })).toHaveTextContent(
      "Udhëzuesi",
    );
    expect(screen.getByRole("navigation", { name: "Lidhje të sajtit" })).toHaveTextContent(
      "Kontakt",
    );
    expect(screen.getByRole("button", { name: "Menyja" })).toBeInTheDocument();
  });
});
