import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { formatSavedAt } from "@/features/saved/config";
import { MyResultsPage } from "@/features/saved/MyResultsPage";
import { resetSavedStoreForTests } from "@/features/saved/savedStore";
import { loadRecommendData } from "@/lib/recommend";
import { SAVED_STORAGE_KEY, buildSavedView, type SavedResult } from "@/lib/saved";
import { useLocaleStore } from "@/store/locale";
import { ENTRY } from "./helpers";

let search = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useSearchParams: () => search,
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/features/share/drawCard", () => ({ renderCard: () => new Promise(() => {}) }));

// jsdom has <dialog> but not showModal/close; enough of them for these tests.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

const OLDER: SavedResult = {
  ...ENTRY,
  id: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  savedAt: "2026-11-20T09:30:00.000Z",
  undertone: "cool",
  depth: "deep",
  mstApprox: 8,
  confidence: 0.42,
  skin: { L: 38, a: 14, b: 12 },
};

function store(entries: SavedResult[]) {
  localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(entries));
}

const rows = () => screen.queryAllByRole("listitem");

beforeEach(() => {
  localStorage.clear();
  resetSavedStoreForTests();
  search = new URLSearchParams();
  act(() => useLocaleStore.getState().setLocale("en"));
});

describe("/my-results list", () => {
  it("lists saved results newest first: date, undertone · depth, confidence and a swatch", () => {
    store([OLDER, ENTRY]);
    render(<MyResultsPage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("My results");
    expect(rows()).toHaveLength(2);
    const [first, second] = rows();
    expect(first).toHaveTextContent(formatSavedAt(ENTRY.savedAt, "en"));
    expect(first).toHaveTextContent("Warm · Light · Confidence 74%");
    expect(second).toHaveTextContent("Cool · Deep · Confidence 42%");
    expect(within(first!).getByRole("link", { name: /^Open result from / })).toHaveAttribute(
      "href",
      `/my-results#id=${ENTRY.id}`,
    );
    expect(first!.querySelector("time")).toHaveAttribute("dateTime", ENTRY.savedAt);
    expect(screen.getByText(/Stored only in this browser on this device\./)).toHaveTextContent(
      "Clearing your browser data removes them. Your photo is never saved. Keeps your 20 most recent.",
    );
  });

  it("formats dates per language (en-GB, sq-AL) with date and time", () => {
    const en = formatSavedAt(ENTRY.savedAt, "en");
    const sq = formatSavedAt(ENTRY.savedAt, "sq");
    expect(en).toMatch(/November 2026/);
    expect(en).toMatch(/\d{2}:\d{2}/);
    expect(sq).toMatch(/nëntor 2026/);
    expect(sq).toMatch(/\d{1,2}:\d{2}/);

    store([ENTRY]);
    render(<MyResultsPage />);
    act(() => useLocaleStore.getState().setLocale("sq"));
    expect(rows()[0]).toHaveTextContent(sq);
    expect(rows()[0]).toHaveTextContent("I ngrohtë · E çelët · Besueshmëria 74%");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Rezultatet e mia");
  });

  it("deletes one without a dialog, announces it and moves focus to the next row", () => {
    store([ENTRY, OLDER]);
    render(<MyResultsPage />);
    const date = formatSavedAt(ENTRY.savedAt, "en");
    fireEvent.click(screen.getByRole("button", { name: `Delete result from ${date}` }));
    expect(rows()).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent("Result deleted.");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(
      screen.getByRole("button", {
        name: `Delete result from ${formatSavedAt(OLDER.savedAt, "en")}`,
      }),
    ).toHaveFocus();
    expect(JSON.parse(localStorage.getItem(SAVED_STORAGE_KEY)!)).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: /^Delete result from / }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
    expect(screen.getByRole("heading", { name: "No saved results yet" })).toBeInTheDocument();
    expect(localStorage.getItem(SAVED_STORAGE_KEY)).toBeNull();
  });

  it("delete all asks first: Cancel keeps everything", () => {
    store([ENTRY, OLDER]);
    render(<MyResultsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Delete all" }));
    const dialog = screen.getByRole("dialog", { name: "Delete all saved results?" });
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveAccessibleDescription(/can't be undone/);
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(dialog).not.toHaveAttribute("open");
    expect(rows()).toHaveLength(2);
    expect(JSON.parse(localStorage.getItem(SAVED_STORAGE_KEY)!)).toHaveLength(2);
  });

  it("delete all: Escape (the dialog's cancel event) keeps everything", () => {
    store([ENTRY]);
    render(<MyResultsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Delete all" }));
    const dialog = screen.getByRole("dialog");
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(dialog).not.toHaveAttribute("open");
    expect(rows()).toHaveLength(1);
  });

  it("delete all: confirming removes everything and says so", () => {
    store([ENTRY, OLDER]);
    render(<MyResultsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Delete all" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete all" }));
    expect(screen.getByRole("status")).toHaveTextContent("All saved results deleted.");
    expect(localStorage.getItem(SAVED_STORAGE_KEY)).toBeNull();
    expect(screen.getByRole("link", { name: "Start with a photo" })).toHaveAttribute(
      "href",
      "/analyze",
    );
  });

  it("shows the empty state, and skips entries that don't validate", () => {
    localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify([{ ...ENTRY, v: 99 }]));
    render(<MyResultsPage />);
    expect(screen.getByRole("heading", { name: "No saved results yet" })).toBeInTheDocument();
    expect(rows()).toHaveLength(0);
    expect(screen.queryByRole("button", { name: "Delete all" })).toBeNull();
  });

  it("reports a failed delete when the browser blocks storage", () => {
    store([ENTRY]);
    render(<MyResultsPage />);
    const spy = vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    fireEvent.click(screen.getByRole("button", { name: /^Delete result from / }));
    expect(screen.getByRole("status")).toHaveTextContent("This browser didn't allow the change.");
    spy.mockRestore();
  });
});

describe("/my-results#id=… (a saved result opened)", () => {
  afterEach(() => window.history.replaceState(null, "", "/"));

  it("opens the result named after #, and keeps it open on the skip link's anchor", async () => {
    store([ENTRY]);
    window.history.replaceState(null, "", `/my-results#id=${ENTRY.id}`);
    render(<MyResultsPage />);
    expect(screen.getByRole("link", { name: "Back to my results" })).toBeInTheDocument();
    await act(async () => window.history.pushState(null, "", "#main"));
    expect(screen.getByRole("link", { name: "Back to my results" })).toBeInTheDocument();
    await act(async () => window.history.pushState(null, "", "/my-results"));
    expect(rows()).toHaveLength(1);
  });

  it("moves an old ?id= link behind #", () => {
    store([ENTRY]);
    search = new URLSearchParams({ id: ENTRY.id });
    render(<MyResultsPage />);
    expect(window.location.search).toBe("");
    expect(window.location.hash).toBe(`#id=${ENTRY.id}`);
  });

  it("shows the same results view with 'Saved on …' and 'Back to my results'", () => {
    store([ENTRY]);
    search = new URLSearchParams({ id: ENTRY.id });
    render(<MyResultsPage />);
    expect(screen.getByText(`Saved on ${formatSavedAt(ENTRY.savedAt, "en")}`)).toBeInTheDocument();
    const view = buildSavedView(ENTRY, loadRecommendData());
    expect(screen.getByTestId("profile-heading").children[0]).toHaveTextContent("Warm");
    expect(document.querySelectorAll("[data-metal]")).toHaveLength(
      view.metalTiers.flatMap((t) => t.metals).length,
    );
    expect(screen.getByRole("link", { name: "Back to my results" })).toHaveAttribute(
      "href",
      "/my-results",
    );
    expect(screen.queryByRole("button", { name: "Start again" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Remember this result" })).toBeNull();
    expect(screen.getByRole("heading", { name: "Share your result" })).toBeInTheDocument();
  });

  it("says when the result isn't there any more", () => {
    store([ENTRY]);
    search = new URLSearchParams({ id: "ffffffffffffffffffffffffffffffff" });
    render(<MyResultsPage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "This saved result isn't here any more",
    );
    expect(screen.getByRole("link", { name: "Back to my results" })).toBeInTheDocument();
  });
});
