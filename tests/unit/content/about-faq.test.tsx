import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AboutPage } from "@/features/content/AboutPage";
import { BUILD_STACK, FAQ_GROUPS } from "@/features/content/config";
import { FaqPage } from "@/features/content/FaqPage";
import { Pipeline } from "@/features/pipeline/Pipeline";
import { getMessage, type MessageKey } from "@/i18n/messages";
import { PIPELINE_SOURCES, PIPELINE_STEPS, pipelineValues } from "@/lib/pipeline";
import { pipelineSample } from "@/lib/pipeline/sample";
import { loadRecommendData } from "@/lib/recommend";
import { MAX_SAVED } from "@/lib/saved/config";
import { useLocaleStore } from "@/store/locale";
import pkg from "../../../package.json";

const data = loadRecommendData();
const sample = pipelineSample(data);
const setLocale = (l: "en" | "sq") => act(() => useLocaleStore.getState().setLocale(l));

beforeEach(() => {
  setLocale("en");
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});
afterEach(() => vi.restoreAllMocks());

const renderPipeline = () =>
  render(
    <>
      <h2 id="pipe">Six steps</h2>
      <Pipeline sample={sample} metalCount={data.metals.length} labelledBy="pipe" />
    </>,
  );
const visiblePanel = () => screen.getByRole("tabpanel");
const caption = () => screen.getByTestId("pipeline-visual").querySelector("figcaption");

describe("Pipeline", () => {
  it("is six tabs named by the heading, the first chosen, one panel shown", () => {
    renderPipeline();
    const list = screen.getByRole("tablist", { name: "Six steps" });
    const tabs = within(list).getAllByRole("tab");
    expect(tabs).toHaveLength(PIPELINE_STEPS.length);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(tabs.slice(1).every((t) => t.getAttribute("aria-selected") === "false")).toBe(true);
    expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1, -1, -1, -1, -1]);
    expect(visiblePanel()).toHaveAccessibleName("Your photo");
    expect(visiblePanel()).toHaveTextContent("Step 1 of 6");
    // Every panel is in the HTML; the others are hidden.
    expect(document.querySelectorAll('[role="tabpanel"]')).toHaveLength(6);
    expect(screen.getByTestId("pipeline-visual")).toHaveTextContent("Illustration");
    expect(caption()).toBeNull();
  });

  it("chooses a step on click", () => {
    renderPipeline();
    fireEvent.click(screen.getByRole("tab", { name: /Cheek and forehead areas/ }));
    expect(visiblePanel()).toHaveTextContent("Step 3 of 6");
    expect(screen.getByTestId("pipeline-visual")).toHaveAttribute("data-step", "areas");
  });

  it("moves with the arrow keys, Home and End, wrapping, and moves focus too", () => {
    renderPipeline();
    const tabs = screen.getAllByRole("tab");
    const key = (k: string) => fireEvent.keyDown(document.activeElement!, { key: k });
    act(() => tabs[0]!.focus());
    key("ArrowRight");
    expect(document.activeElement).toBe(tabs[1]);
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
    key("ArrowDown");
    expect(document.activeElement).toBe(tabs[2]);
    key("ArrowUp");
    key("ArrowLeft");
    expect(document.activeElement).toBe(tabs[0]);
    key("ArrowLeft");
    expect(document.activeElement).toBe(tabs[5]);
    key("Home");
    expect(document.activeElement).toBe(tabs[0]);
    key("End");
    expect(document.activeElement).toBe(tabs[5]);
    key("Tab"); // not ours: nothing changes
    expect(tabs[5]).toHaveAttribute("aria-selected", "true");
  });

  it("quotes the config's numbers and names the code in Under the hood", () => {
    renderPipeline();
    const v = pipelineValues();
    expect(screen.getByRole("tab", { name: new RegExp(`${v.points} face points`) })).toBeTruthy();
    const hood = (step: string) => {
      fireEvent.click(screen.getAllByRole("tab")[PIPELINE_STEPS.indexOf(step as never)]!);
      return visiblePanel();
    };
    expect(hood("points")).toHaveTextContent(`limits ${v.yaw}° and ${v.pitch}°`);
    expect(hood("areas")).toHaveTextContent(`darkest ${v.trim}%`);
    expect(hood("areas")).toHaveTextContent(`ΔE ${v.deltaE}`);
    expect(hood("areas")).toHaveTextContent(`fewer than ${v.pixels} pixels`);
    expect(hood("reading")).toHaveTextContent(`${v.cap}% or below`);
    expect(hood("picks")).toHaveTextContent(`ranks ${data.metals.length} metals`);
    for (const step of PIPELINE_STEPS) {
      expect(hood(step).querySelector("details code")).toHaveTextContent(PIPELINE_SOURCES[step]);
      expect(hood(step).querySelector("details")!.open).toBe(false);
    }
    expect(document.body.textContent).not.toMatch(/\{\w+\}/);
  });

  it("captions the colour numbers, the reading and the metals of the illustration", () => {
    renderPipeline();
    const tabs = screen.getAllByRole("tab");
    fireEvent.click(tabs[3]!);
    expect(caption()).toHaveTextContent(`L* ${sample.lab.L.toFixed(1)}`);
    expect(caption()).toHaveTextContent(`b* ${sample.lab.b.toFixed(1)}`);
    fireEvent.click(tabs[4]!);
    expect(caption()).toHaveTextContent(`about MST ${sample.mstApprox}`);
    expect(caption()).toHaveTextContent(
      getMessage("en", `tone.undertone.${sample.undertone}` as MessageKey),
    );
    fireEvent.click(tabs[5]!);
    expect(caption()).toHaveTextContent("Best first");
    const metals = caption()!.querySelectorAll("[data-metal]");
    expect([...metals].map((m) => m.getAttribute("data-metal"))).toEqual(
      sample.metals.map((m) => m.id),
    );
    expect(caption()).toHaveTextContent(
      getMessage("en", `metals.${sample.metals[0]!.id}` as MessageKey),
    );
  });

  it("switches to Albanian", () => {
    renderPipeline();
    setLocale("sq");
    expect(visiblePanel()).toHaveTextContent("Hapi 1 nga 6");
    expect(screen.getByTestId("pipeline-visual")).toHaveTextContent("Ilustrim");
    fireEvent.click(screen.getAllByRole("tab")[4]!);
    expect(caption()).toHaveTextContent(`rreth MST ${sample.mstApprox}`);
  });
});

describe("/about (M7.5e)", () => {
  const about = () =>
    render(
      <AboutPage
        sample={sample}
        metalCount={data.metals.length}
        gemCount={data.gemstones.length}
        versions={{ next: "16", react: "19" }}
      />,
    );

  it("names the pipeline's tabs by its heading and keeps the guide link", () => {
    about();
    expect(
      screen.getByRole("tablist", { name: "Six steps, all in your browser" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Read the full guide" })).toHaveAttribute(
      "href",
      "/guide",
    );
  });

  it("lists the stack, with the versions it is given", () => {
    about();
    const list = screen.getByRole("list", { name: "What it's built with" });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(BUILD_STACK.length);
    expect(items[0]).toHaveTextContent("Next.js 16 · React 19");
  });

  it("is told the real major versions by its server page", () => {
    // The page passes these; check they are what the chips would claim.
    expect(pkg.dependencies.next.split(".")[0]).toBe("16");
    expect(pkg.dependencies.react.split(".")[0]).toBe("19");
  });

  it("keeps privacy to two sentences and links to the FAQ", () => {
    about();
    const privacy = document.getElementById("privacy")!;
    const body = getMessage("en", "about.privacy.body");
    expect(body.split(/(?<=\.) /)).toHaveLength(2);
    expect(privacy).toHaveTextContent(body);
    expect(
      within(privacy).getByRole("link", { name: "Privacy questions in the FAQ" }),
    ).toHaveAttribute("href", "/faq#privacy");
  });
});

describe("/faq search (M7.5e)", () => {
  const search = () => screen.getByRole("searchbox");
  const type = (q: string) => fireEvent.change(search(), { target: { value: q } });
  const count = () => screen.getByRole("status");
  const total = FAQ_GROUPS.flatMap((g) => g.items).length;

  it("starts with every question, closed, and says how many", () => {
    const { container } = render(<FaqPage />);
    expect(search()).toHaveAccessibleName("Search the questions");
    expect(container.querySelectorAll("details")).toHaveLength(total);
    expect(count()).toHaveTextContent(`${total} questions in ${FAQ_GROUPS.length} groups`);
    expect(container.querySelector("mark")).toBeNull();
  });

  it("filters questions and answers, opens and marks the matches", () => {
    const { container } = render(<FaqPage />);
    type("iphone");
    const shown = container.querySelectorAll("details");
    expect(shown).toHaveLength(1);
    expect(shown[0]!.id).toBe("faq-heic");
    expect(shown[0]!.open).toBe(true);
    expect([...container.querySelectorAll("mark")].map((m) => m.textContent)).toEqual([
      "iPhone",
      "iPhone",
    ]);
    expect(count()).toHaveTextContent("1 answer for “iphone”");
    // Only the group with a match keeps its heading.
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
  });

  it("finds words in the answers and counts several", () => {
    const { container } = render(<FaqPage />);
    type("  daylight ");
    const n = container.querySelectorAll("details").length;
    expect(n).toBeGreaterThan(1);
    expect(count()).toHaveTextContent(`${n} answers for “daylight”`);
    type(String(MAX_SAVED));
    expect(container.querySelector("#faq-saved")).not.toBeNull();
  });

  it("says when nothing matches, with a way to ask", () => {
    const { container } = render(<FaqPage />);
    type("zzzz");
    expect(container.querySelectorAll("details")).toHaveLength(0);
    expect(count()).toHaveTextContent("0 answers for “zzzz”");
    expect(screen.getByTestId("faq-none")).toHaveTextContent("No answers match");
    expect(screen.getByRole("link", { name: "Ask us" })).toHaveAttribute("href", "/contact");
  });

  it("goes back to every question, closed, when the search is cleared", () => {
    const { container } = render(<FaqPage />);
    type("photo");
    type("");
    const all = container.querySelectorAll("details");
    expect(all).toHaveLength(total);
    expect([...all].every((d) => !d.open)).toBe(true);
    expect(screen.queryByTestId("faq-none")).toBeNull();
  });

  it("ignores accents in Albanian", () => {
    const { container } = render(<FaqPage />);
    setLocale("sq");
    expect(search()).toHaveAccessibleName("Kërko te pyetjet");
    type("cfare");
    const marks = [...container.querySelectorAll("mark")].map((m) => m.textContent);
    expect(marks.length).toBeGreaterThan(0);
    expect(marks.every((m) => m === "Çfarë" || m === "çfarë")).toBe(true);
    expect(count()).toHaveTextContent("“cfare”");
  });
});
