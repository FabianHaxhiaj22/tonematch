import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { FAQ_GROUPS } from "@/features/content/config";
import { FaqPage } from "@/features/content/FaqPage";
import { FAQ_DRAWINGS } from "@/features/content/FaqDrawing";
import { useLocaleStore } from "@/store/locale";

beforeEach(() => act(() => useLocaleStore.getState().setLocale("en")));

describe("/faq topic filters and drawing panel (redesign milestone 7)", () => {
  const total = FAQ_GROUPS.flatMap((g) => g.items).length;

  it("has a filter button per topic plus All, pressed state included", () => {
    render(<FaqPage />);
    const group = screen.getByRole("group", { name: "Filter by topic" });
    const buttons = within(group).getAllByRole("button");
    expect(buttons).toHaveLength(FAQ_GROUPS.length + 1);
    expect(within(group).getByRole("button", { name: "All" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("filters the questions to one topic and back", () => {
    const { container } = render(<FaqPage />);
    const group = screen.getByRole("group", { name: "Filter by topic" });
    const first = FAQ_GROUPS[0];
    fireEvent.click(within(group).getAllByRole("button")[1]!);
    expect(container.querySelectorAll("details")).toHaveLength(first.items.length);
    fireEvent.click(within(group).getByRole("button", { name: "All" }));
    expect(container.querySelectorAll("details")).toHaveLength(total);
  });

  it("every question has a drawing, and the side panel follows the one you open", () => {
    expect(Object.keys(FAQ_DRAWINGS).sort()).toEqual(
      FAQ_GROUPS.flatMap((g) => [...g.items]).sort(),
    );
    const { container } = render(<FaqPage />);
    const panel = screen.getByTestId("faq-drawing");
    expect(panel).toHaveAttribute("aria-hidden", "true");
    expect(panel.querySelector("svg")).not.toBeNull();
    const before = panel.innerHTML;
    fireEvent.mouseEnter(container.querySelector("#faq-heic")!);
    expect(screen.getByTestId("faq-drawing").innerHTML).not.toBe(before);
  });
});
