import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ResultsPage } from "@/features/results/ResultsPage";
import { resetSavedStoreForTests } from "@/features/saved/savedStore";
import { SAVED_STORAGE_KEY, SavedResultSchema } from "@/lib/saved";
import { useAnalysisStore } from "@/store/analysis";
import { useLocaleStore } from "@/store/locale";
import { useQuizStore } from "@/store/quiz";
import { WARM_SKIN, all } from "../results/fixtures";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
// The share card draws on a canvas, which jsdom lacks; it has its own tests.
vi.mock("@/features/share/drawCard", () => ({ renderCard: () => new Promise(() => {}) }));

function arrive() {
  act(() => {
    useAnalysisStore.setState({
      phase: { status: "done", warnings: [], summary: WARM_SKIN, size: { width: 1, height: 1 } },
    });
    useQuizStore.setState({ answers: all("warm"), step: 4 });
  });
}

const rememberButton = () => screen.queryByRole("button", { name: "Remember this result" });

beforeEach(() => {
  localStorage.clear();
  resetSavedStoreForTests();
  act(() => {
    useAnalysisStore.getState().reset();
    useQuizStore.getState().reset();
    useLocaleStore.getState().setLocale("en");
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Remember this result", () => {
  it("stores nothing before the click", () => {
    arrive();
    render(<ResultsPage />);
    expect(rememberButton()).toBeInTheDocument();
    expect(
      screen.getByText(/Saves the numbers only \(never your photo\) in this browser\./),
    ).toHaveTextContent("Keeps your 20 most recent.");
    expect(localStorage.length).toBe(0);
  });

  it("saves the numbers once, then shows 'Saved in this browser' with a link to /my-results", () => {
    arrive();
    render(<ResultsPage />);
    fireEvent.click(rememberButton()!);

    const raw = JSON.parse(localStorage.getItem(SAVED_STORAGE_KEY)!) as unknown[];
    expect(raw).toHaveLength(1);
    expect(SavedResultSchema.safeParse(raw[0]).success).toBe(true);
    expect([...Array(localStorage.length).keys()].map((i) => localStorage.key(i))).toEqual([
      SAVED_STORAGE_KEY,
    ]);

    expect(within(screen.getByTestId("remember")).getByRole("status")).toHaveTextContent(
      "Saved in this browser",
    );
    const link = screen.getByRole("link", { name: "See my saved results" });
    expect(link).toHaveAttribute("href", "/my-results");
    expect(link).toHaveFocus();
    expect(rememberButton()).toBeNull();
  });

  it("can't save the same result twice, but a changed answer is a new result", () => {
    arrive();
    render(<ResultsPage />);
    fireEvent.click(rememberButton()!);
    expect(rememberButton()).toBeNull();

    act(() => useQuizStore.getState().answer("white", "cool"));
    expect(rememberButton()).toBeInTheDocument();
    fireEvent.click(rememberButton()!);
    expect(JSON.parse(localStorage.getItem(SAVED_STORAGE_KEY)!)).toHaveLength(2);

    // Back to the first answers: that result is already saved.
    act(() => useQuizStore.getState().answer("white", "warm"));
    expect(rememberButton()).toBeNull();
  });

  it("says so when the browser blocks storage, and keeps the result on the page", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    arrive();
    render(<ResultsPage />);
    fireEvent.click(rememberButton()!);
    expect(screen.getByText(/This browser didn't allow saving/)).toBeInTheDocument();
    expect(rememberButton()).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Metals for you" })).toBeInTheDocument();
  });

  it("says so when storage is full", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    arrive();
    render(<ResultsPage />);
    fireEvent.click(rememberButton()!);
    expect(screen.getByText(/storage is full/)).toBeInTheDocument();
  });

  it("follows a save made in another tab (storage event)", () => {
    arrive();
    render(<ResultsPage />);
    fireEvent.click(rememberButton()!);
    expect(rememberButton()).toBeNull();
    // Another tab deletes everything.
    act(() => {
      localStorage.removeItem(SAVED_STORAGE_KEY);
      window.dispatchEvent(new StorageEvent("storage", { key: SAVED_STORAGE_KEY }));
    });
    expect(rememberButton()).toBeInTheDocument();
  });

  it("is in Albanian when the page is", () => {
    arrive();
    act(() => useLocaleStore.getState().setLocale("sq"));
    render(<ResultsPage />);
    expect(screen.getByRole("button", { name: "Ruaje këtë rezultat" })).toBeInTheDocument();
  });
});
