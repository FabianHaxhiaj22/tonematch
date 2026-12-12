/**
 * PR 4a (M7.5d, D-044): the try-on board, the guess card and "Your guess and the reading".
 */
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GuessCard } from "@/features/guess/GuessCard";
import { GuessCompare } from "@/features/results/GuessCompare";
import { ResultsPage } from "@/features/results/ResultsPage";
import { TryOnBoard } from "@/features/results/TryOnBoard";
import type { PhotoSummary } from "@/lib/analysis/score";
import type { QuizAnswers } from "@/lib/analysis/undertone";
import { loadRecommendData } from "@/lib/recommend";
import { buildResultsView } from "@/lib/results";
import { useAnalysisStore } from "@/store/analysis";
import { useFlowStore } from "@/store/flow";
import { useLocaleStore } from "@/store/locale";
import { useQuizStore } from "@/store/quiz";
import en from "@/i18n/messages/en.json";
import { tryOnPieces } from "@/lib/tryon";
import { all, WARM_SKIN } from "./fixtures";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/features/share/drawCard", () => ({ renderCard: () => new Promise(() => {}) }));

const data = loadRecommendData();
const warmView = buildResultsView(WARM_SKIN, all("warm"), data);

function arrive(summary: PhotoSummary, answers: QuizAnswers) {
  act(() => {
    useAnalysisStore.setState({
      phase: { status: "done", warnings: [], summary, size: { width: 1280, height: 1600 } },
    });
    useQuizStore.setState({ answers, step: 4 });
  });
}

beforeEach(() => {
  act(() => {
    useAnalysisStore.getState().reset();
    useQuizStore.getState().reset();
    useLocaleStore.getState().setLocale("en");
  });
});

describe("TryOnBoard", () => {
  const board = () => screen.getByTestId("tryon-board");
  const onBoard = () =>
    [...board().querySelectorAll("[data-on-board]")].map((n) => n.getAttribute("data-on-board"));
  const status = () => screen.getByRole("status");

  it("starts with the best metals on the skin colour, and says what's on it", () => {
    render(<TryOnBoard view={warmView} />);
    const best = warmView.metalTiers[0]!.metals.slice(0, 2).map((m) => `metal:${m.id}`);
    expect(onBoard()).toEqual(best);
    expect(board()).toHaveStyle({ backgroundColor: warmView.skinHex });
    expect(board()).toHaveAttribute("data-skin", warmView.skinHex);
    expect(status()).toHaveTextContent(/^On the board: .+, .+\.$/);
    for (const key of best) {
      expect(
        screen.getByRole("button", { pressed: true, name: new RegExp(nameOf(key)) }),
      ).toBeInTheDocument();
    }
  });

  it("toggles pieces, keeps at most three (the oldest leaves) and clears", () => {
    render(<TryOnBoard view={warmView} />);
    const buttons = [...document.querySelectorAll<HTMLButtonElement>("[data-piece]")];
    const metals = buttons.filter((b) => b.dataset.piece!.startsWith("metal:"));
    const gems = buttons.filter((b) => b.dataset.piece!.startsWith("gem:"));
    expect(metals).toHaveLength(warmView.metalTiers.flatMap((t) => t.metals).length);
    expect(gems.length).toBeGreaterThan(0);

    const [first, second] = onBoard();
    fireEvent.click(gems[0]!);
    expect(onBoard()).toEqual([first, second, gems[0]!.dataset.piece]);
    fireEvent.click(gems[1]!);
    expect(onBoard()).toEqual([second, gems[0]!.dataset.piece, gems[1]!.dataset.piece]);
    expect(screen.getByRole("button", { name: new RegExp(nameOf(first!)) })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    fireEvent.click(gems[1]!);
    expect(onBoard()).toEqual([second, gems[0]!.dataset.piece]);

    fireEvent.click(screen.getByRole("button", { name: "Clear the board" }));
    expect(onBoard()).toEqual([]);
    expect(status()).toHaveTextContent("The board is empty.");
    expect(screen.getByText("Tap a metal or gemstone below to place it here.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Clear the board" })).toBeDisabled();
  });

  it("labels each piece with its tier, gemstones as such, set in the top metal", () => {
    render(<TryOnBoard view={warmView} />);
    const top = warmView.metalTiers[0]!.metals[0]!;
    const topName = nameOf(`metal:${top.id}`);
    expect(screen.getByText(`Gemstones for you · setting: ${topName}`)).toBeInTheDocument();
    const gem = document.querySelector<HTMLButtonElement>("[data-piece^='gem:']")!;
    fireEvent.click(gem);
    const placed = board().querySelector(`[data-on-board="${gem.dataset.piece}"]`)!;
    expect(within(placed as HTMLElement).getByText("Gemstone")).toBeInTheDocument();
    const firstMetal = board().querySelector("[data-on-board^='metal:']") as HTMLElement;
    expect(within(firstMetal).getByText("Best for you")).toBeInTheDocument();
  });

  it("draws only from the skin colour and the data swatches", () => {
    const { container } = render(<TryOnBoard view={warmView} />);
    // No image of any kind: the board is the skin colour and SVG drawings.
    expect(container.querySelector("img, canvas, image")).toBeNull();
    const swatches = new Set(
      warmView.metalTiers.flatMap((t) =>
        t.metals.flatMap((m) => m.swatch.map((s) => s.toLowerCase())),
      ),
    );
    const stopColours = [...container.querySelectorAll("stop")].map((s) =>
      s.getAttribute("stop-color")!.toLowerCase(),
    );
    // Each metal gradient contains its data colour unchanged.
    expect(stopColours.some((c) => swatches.has(c))).toBe(true);
  });

  it("speaks Albanian", () => {
    act(() => useLocaleStore.getState().setLocale("sq"));
    render(<TryOnBoard view={warmView} />);
    expect(
      screen.getByRole("heading", { name: "Krahasoji mbi ngjyrën tënde" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pastro tabelën" })).toBeInTheDocument();
  });
});

describe("GuessCard", () => {
  it("is optional, stores the guess in memory and confirms it politely", () => {
    render(<GuessCard />);
    const group = screen.getByRole("group", {
      name: "Just for fun: what do you think your undertone is?",
    });
    const radios = within(group).getAllByRole("radio");
    expect(radios.map((r) => r.closest("label")!.textContent)).toEqual([
      "Cool",
      "Neutral",
      "Warm",
      "Not sure",
    ]);
    expect(radios.every((r) => !(r as HTMLInputElement).checked)).toBe(true);
    expect(screen.getByRole("status")).toHaveTextContent("");

    fireEvent.click(within(group).getByRole("radio", { name: "Warm" }));
    expect(useQuizStore.getState().guess).toBe("warm");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Noted. You'll see it next to your result.",
    );
  });

  it("is cleared by Start again, but kept when choosing another photo", () => {
    act(() => useQuizStore.getState().setGuess("cool"));
    act(() => useFlowStore.getState().clearPhoto());
    expect(useQuizStore.getState().guess).toBe("cool");
    act(() => useFlowStore.getState().startOver());
    expect(useQuizStore.getState().guess).toBeNull();
  });

  it("speaks Albanian", () => {
    act(() => useLocaleStore.getState().setLocale("sq"));
    render(<GuessCard />);
    expect(screen.getByRole("radio", { name: "Nuk e di" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "I ngrohtë" })).toBeInTheDocument();
  });
});

describe("GuessCompare", () => {
  const view = (over: Partial<Parameters<typeof GuessCompare>[0]["view"]>) => ({
    undertone: "warm" as const,
    undertoneScore: 0.6,
    uncertain: false,
    ...over,
  });

  it("agrees, with both markers on the line", () => {
    render(<GuessCompare guess="warm" view={view({})} />);
    const card = screen.getByTestId("guess-compare");
    expect(card).toHaveAttribute("data-outcome", "agree");
    expect(screen.getByRole("img")).toHaveAccessibleName(
      "You guessed Warm. ToneMatch's reading: Warm.",
    );
    expect(card.querySelector("[data-marker=guess]")).not.toBeNull();
    expect(card.querySelector("[data-marker=reading]")).toHaveAttribute("data-at", "80");
    expect(screen.getByText("Your guess and the reading agree.")).toBeInTheDocument();
    expect(screen.queryByText(/That's common/)).toBeNull();
  });

  it("is close or apart, with the reason why", () => {
    const { unmount } = render(
      <GuessCompare guess="warm" view={view({ undertone: "neutral-warm", undertoneScore: 0.2 })} />,
    );
    expect(screen.getByText("Close: your guess is one step from the reading.")).toBeInTheDocument();
    expect(screen.getByText(/That's common/)).toBeInTheDocument();
    unmount();
    render(<GuessCompare guess="cool" view={view({})} />);
    expect(
      screen.getByText("Your guess and the reading point different ways."),
    ).toBeInTheDocument();
  });

  it("Not sure: no guess marker, the reading only", () => {
    render(
      <GuessCompare guess="unsure" view={view({ undertone: "neutral", undertoneScore: 0 })} />,
    );
    const card = screen.getByTestId("guess-compare");
    expect(card.querySelector("[data-marker=guess]")).toBeNull();
    expect(screen.getByRole("img")).toHaveAccessibleName(
      "You weren't sure. ToneMatch's reading: Neutral.",
    );
  });

  it("doesn't compare with an uncertain reading", () => {
    render(<GuessCompare guess="warm" view={view({ uncertain: true })} />);
    expect(
      screen.getByText("This time the reading isn't sure enough to compare with your guess."),
    ).toBeInTheDocument();
  });
});

describe("ResultsPage with the extras", () => {
  it("shows the comparison only after a guess, and the board always", () => {
    arrive(WARM_SKIN, all("warm"));
    const { unmount } = render(<ResultsPage />);
    expect(screen.queryByTestId("guess-compare")).toBeNull();
    expect(screen.getByTestId("tryon")).toBeInTheDocument();
    unmount();
    act(() => useQuizStore.getState().setGuess("warm"));
    render(<ResultsPage />);
    expect(screen.getByTestId("guess-compare")).toHaveAttribute("data-outcome", "agree");
  });
});

/** The English name of a piece, from its message key (for accessible-name queries). */
function nameOf(key: string): string {
  const piece = tryOnPieces(warmView).find((p) => p.key === key)!;
  let node: unknown = en;
  for (const part of piece.nameKey.split(".")) node = (node as Record<string, unknown>)[part];
  return node as string;
}
