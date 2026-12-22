import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QuizFlow } from "@/features/quiz/QuizFlow";
import { scoreQuiz } from "@/lib/analysis/undertone";
import { useAnalysisStore } from "@/store/analysis";
import { useFlowStore } from "@/store/flow";
import { useLocaleStore } from "@/store/locale";
import { useQuizStore } from "@/store/quiz";

beforeEach(() => {
  act(() => {
    useQuizStore.getState().reset();
    useAnalysisStore.getState().reset();
    useLocaleStore.getState().setLocale("en");
  });
});

const SUMMARY = {
  skin: { L: 62, a: 13, b: 19 },
  evidence: {
    overriddenIssues: [],
    usedPixels: 5000,
    lowPixelRegionCount: 0,
    cheekImbalance: false,
    cheekChromatic: 1,
    unevenLighting: false,
    cheekRedness: false,
    calibrated: false,
  },
};

const next = () => screen.getByRole("button", { name: /^(Next|See my answers)$/ });

describe("QuizFlow", () => {
  it("shows the first question as a radio group with four answers, Next disabled", () => {
    render(<QuizFlow />);
    const group = screen.getByRole("group", { name: /Question 1 of 4.*veins/ });
    expect(group).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(4);
    expect(screen.getByRole("radio", { name: "Not sure / doesn't apply" })).toBeInTheDocument();
    expect(next()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Back" })).toBeDisabled();
  });

  it("enables Next once an answer is chosen, and advances", () => {
    render(<QuizFlow />);
    fireEvent.click(screen.getByRole("radio", { name: "Green or olive" }));
    expect(useQuizStore.getState().answers.veins).toBe("warm");
    expect(next()).toBeEnabled();
    fireEvent.click(next());
    expect(screen.getByRole("group", { name: /Question 2 of 4/ })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Pink or rosy" })).toBeInTheDocument(); // Q2 (D-009)
  });

  it("moves focus to the new question so screen readers announce it", () => {
    render(<QuizFlow />);
    fireEvent.click(screen.getByRole("radio", { name: "Blue or purple" }));
    fireEvent.click(next());
    expect(document.activeElement?.tagName).toBe("LEGEND");
    expect(document.activeElement).toHaveTextContent("Question 2 of 4");
  });

  it("goes back and keeps the earlier answer", () => {
    render(<QuizFlow />);
    fireEvent.click(screen.getByRole("radio", { name: "Blue or purple" }));
    fireEvent.click(next());
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("radio", { name: "Blue or purple" })).toBeChecked();
  });

  it("submits with Enter (form submit) only when an answer is chosen", () => {
    render(<QuizFlow />);
    const form = screen.getAllByRole("radio")[0]!.closest("form")!;
    fireEvent.submit(form);
    expect(useQuizStore.getState().step).toBe(0);
    fireEvent.click(screen.getByRole("radio", { name: "A mix of both" }));
    fireEvent.submit(form);
    expect(useQuizStore.getState().step).toBe(1);
  });

  it("completes the quiz; 'not sure' is shown as skipped and not scored", () => {
    render(<QuizFlow />);
    for (const name of ["Blue or purple", "Not sure / doesn't apply", "Silver", "Both"]) {
      fireEvent.click(screen.getByRole("radio", { name }));
      fireEvent.click(next());
    }
    expect(screen.getByRole("heading", { name: "Your answers" })).toHaveFocus();
    expect(screen.getByText("Skipped")).toBeInTheDocument();
    const score = scoreQuiz(useQuizStore.getState().answers);
    expect(score).toMatchObject({ q: -2 / 3, answeredCount: 3 });
    expect(score.consistency).toBeCloseTo(1 - 2 / 9, 12); // values −1, −1, 0
  });

  it("lets you change an answer from the summary, and start again", () => {
    act(() => {
      const s = useQuizStore.getState();
      s.answer("veins", "cool");
      s.answer("daylight", "warm");
      s.answer("metal", "neutral");
      s.answer("white", "unsure");
      s.goTo(4);
    });
    render(<QuizFlow />);
    fireEvent.click(screen.getByRole("button", { name: "Change answer to question 3" }));
    expect(screen.getByRole("group", { name: /Question 3 of 4/ })).toBeInTheDocument();
    act(() => useQuizStore.getState().goTo(4));
    fireEvent.click(screen.getByRole("button", { name: "Start again" }));
    expect(useQuizStore.getState().answers).toEqual({});
    expect(screen.getByRole("group", { name: /Question 1 of 4/ })).toBeInTheDocument();
  });

  it("follows the interface language from the header switch (locale store)", () => {
    render(<QuizFlow />);
    act(() => useLocaleStore.getState().setLocale("sq"));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Saktëso rezultatin");
    expect(screen.getByRole("radio", { name: "Nuk e di" })).toBeInTheDocument();
  });

  it("'Start again' also clears the flow's photo", () => {
    const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:photo");
    act(() => {
      useFlowStore.getState().setPhoto(new File(["x"], "me.jpg", { type: "image/jpeg" }));
      useQuizStore.getState().goTo(4);
    });
    render(<QuizFlow />);
    fireEvent.click(screen.getByRole("button", { name: "Start again" }));
    expect(useFlowStore.getState().photo).toBeNull();
    expect(revoke).toHaveBeenCalledWith("blob:photo");
    vi.restoreAllMocks();
  });

  it("clamps steps to the valid range", () => {
    act(() => useQuizStore.getState().goTo(99));
    expect(useQuizStore.getState().step).toBe(4);
    act(() => useQuizStore.getState().goTo(-3));
    expect(useQuizStore.getState().step).toBe(0);
  });

  it("the summary offers 'See my results' once the photo has been analysed", () => {
    act(() => {
      useAnalysisStore.setState({
        phase: { status: "done", warnings: [], summary: SUMMARY, size: { width: 1, height: 1 } },
      });
      useQuizStore.getState().goTo(4);
    });
    render(<QuizFlow />);
    expect(screen.getByRole("link", { name: "See my results" })).toHaveAttribute(
      "href",
      "/results",
    );
    expect(screen.queryByRole("link", { name: "Start with a photo" })).toBeNull();
  });

  it("without an analysis the summary asks for a photo instead", () => {
    act(() => useQuizStore.getState().goTo(4));
    render(<QuizFlow />);
    expect(screen.queryByRole("link", { name: "See my results" })).toBeNull();
    expect(
      screen.getByText("Your results also need a photo. Your answers are kept."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start with a photo" })).toHaveAttribute(
      "href",
      "/analyze",
    );
  });

  it("warnings not yet accepted don't count as an analysis", () => {
    act(() => {
      useAnalysisStore.setState({
        phase: { status: "review", warnings: [], summary: SUMMARY, size: { width: 1, height: 1 } },
      });
      useQuizStore.getState().goTo(4);
    });
    render(<QuizFlow />);
    expect(screen.queryByRole("link", { name: "See my results" })).toBeNull();
  });

  it("keeps 'See my answers' on the last question and shows the step indicator", () => {
    act(() => useQuizStore.getState().goTo(3));
    render(<QuizFlow />);
    fireEvent.click(screen.getByRole("radio", { name: "Both" }));
    expect(screen.getByRole("button", { name: "See my answers" })).toBeEnabled();
    const nav = screen.getByRole("navigation", { name: "Steps" });
    expect(nav.querySelector('[aria-current="step"]')).toHaveTextContent("Refine");
  });

  const analysed = () =>
    act(() =>
      useAnalysisStore.setState({
        phase: { status: "done", warnings: [], summary: SUMMARY, size: { width: 1, height: 1 } },
      }),
    );

  it("choosing an answer never moves on by itself (WCAG 2.2 3.2.2)", () => {
    render(<QuizFlow />);
    fireEvent.click(screen.getByRole("radio", { name: "Blue or purple" }));
    expect(useQuizStore.getState().step).toBe(0);
    expect(screen.getByRole("group", { name: /Question 1 of 4/ })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Blue or purple" })).toBeChecked();
  });

  it("'Reading now' says it appears after the photo when there is no analysis", () => {
    render(<QuizFlow />);
    expect(screen.getByRole("status")).toHaveTextContent("Reading nowAppears after your photo");
  });

  it("'Reading now' shows the result so far and updates with every answer", () => {
    analysed();
    render(<QuizFlow />);
    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-atomic", "true");
    expect(status).toHaveTextContent(/^Reading now.+Confidence \d+%$/);
    const before = status.textContent;
    for (const name of ["Green or olive"]) fireEvent.click(screen.getByRole("radio", { name }));
    act(() => {
      const q = useQuizStore.getState();
      q.answer("daylight", "warm");
      q.answer("metal", "warm");
      q.answer("white", "warm");
    });
    expect(status.textContent).not.toBe(before);
  });

  it("fills one pearl per answered question ('Not sure' included) and rings the current one", () => {
    render(<QuizFlow />);
    const chain = screen.getByTestId("pearl-chain");
    expect(screen.getAllByRole("button", { name: /^Go to question \d$/ })).toHaveLength(4);
    expect(chain.querySelectorAll("[data-done]")).toHaveLength(0);
    fireEvent.click(screen.getByRole("radio", { name: "Not sure / doesn't apply" }));
    expect(chain.querySelectorAll("[data-done]")).toHaveLength(1);
    fireEvent.click(next());
    const pearls = screen.getByTestId("pearl-chain").querySelectorAll(":scope > span[style]");
    expect(pearls).toHaveLength(4);
    expect(pearls[1]).toHaveAttribute("data-current", "true");
  });

  it("goes to any question from its pearl, and never moves on by itself", () => {
    render(<QuizFlow />);
    fireEvent.click(screen.getByRole("button", { name: "Go to question 3" }));
    expect(screen.getByRole("group", { name: /Question 3 of 4/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Silver" }));
    expect(useQuizStore.getState().step).toBe(2);
  });

  it("draws the answer cards with the sampled skin once there is an analysis", () => {
    analysed();
    const { container } = render(<QuizFlow />);
    const art = container.querySelectorAll("label svg[viewBox='0 0 120 90']");
    expect(art).toHaveLength(4);
    // The wrist is filled with a gradient of the user's skin colour (#… from labToSrgb).
    const stops = [...container.querySelectorAll("label stop")].map((s) =>
      s.getAttribute("stop-color"),
    );
    expect(stops.length).toBeGreaterThan(0);
    for (const c of stops) expect(c).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("uses the plain undertone wording and 'Both can work' like the results page", () => {
    act(() =>
      useAnalysisStore.setState({
        phase: {
          status: "done",
          warnings: [],
          summary: { ...SUMMARY, skin: { L: 62, a: 10, b: 24 } },
          size: { width: 1, height: 1 },
        },
      }),
    );
    act(() => {
      const q = useQuizStore.getState();
      for (const k of ["veins", "daylight", "metal", "white"] as const) q.answer(k, "warm");
    });
    render(<QuizFlow />);
    expect(screen.getByRole("status")).toHaveTextContent(/undertone/);
    act(() => {
      const q = useQuizStore.getState();
      q.answer("veins", "warm");
      q.answer("daylight", "cool");
      q.answer("metal", "warm");
      q.answer("white", "cool");
    });
    expect(screen.getByRole("status")).toHaveTextContent("Both can work");
  });
});
