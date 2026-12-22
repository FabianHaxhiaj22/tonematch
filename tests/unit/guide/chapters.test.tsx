import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { MetalBars } from "@/features/guide/MetalBars";
import { UndertoneGrid } from "@/features/guide/UndertoneGrid";
import { UndertoneRing } from "@/features/guide/UndertoneRing";
import { useLocaleStore } from "@/store/locale";

beforeEach(() => act(() => useLocaleStore.getState().setLocale("en")));

describe("the undertone grid", () => {
  it("has eighteen labelled cells and reads out the one you point at", () => {
    render(<UndertoneGrid />);
    const cells = screen.getAllByRole("gridcell");
    expect(cells).toHaveLength(18);
    fireEvent.mouseEnter(screen.getByRole("gridcell", { name: "Cool · Very deep" }));
    const readout = document.querySelector("[aria-live=polite]")!;
    expect(readout).toHaveTextContent("Cool · Very deep");
    expect(screen.getByText(/Silver & white gold suit you best/)).toBeInTheDocument();
    fireEvent.mouseEnter(screen.getByRole("gridcell", { name: "Neutral · Tan" }));
    expect(screen.getByText(/Gold and silver tones both suit you/)).toBeInTheDocument();
  });

  it("moves between cells with the arrow keys (one tab stop)", () => {
    render(<UndertoneGrid />);
    const stops = screen.getAllByRole("gridcell").filter((c) => c.tabIndex === 0);
    expect(stops).toHaveLength(1);
    fireEvent.keyDown(stops[0]!, { key: "ArrowDown" });
    expect(document.querySelector("[aria-live=polite]")).toHaveTextContent("Warm · Medium");
    fireEvent.keyDown(document.activeElement ?? stops[0]!, { key: "ArrowRight" });
  });
});

describe("the metal bars", () => {
  it("gives each undertone seven metals with their value in text", () => {
    render(<MetalBars />);
    const warm = screen.getByRole("region", { name: "Warm" });
    expect(within(warm).getAllByRole("listitem")).toHaveLength(7);
    expect(within(warm).getByText("Yellow gold: 100 out of 100")).toBeInTheDocument();
    const cool = screen.getByRole("region", { name: "Cool" });
    expect(within(cool).getByText("Yellow gold: 35 out of 100")).toBeInTheDocument();
  });
});

describe("the pinned ring", () => {
  it("keeps all three undertone texts in the page", () => {
    render(<UndertoneRing />);
    const list = screen.getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expect(list).toHaveTextContent("Cool");
    expect(list).toHaveTextContent("Warm");
  });
});
