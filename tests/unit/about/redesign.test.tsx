import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { CountUp } from "@/features/about/CountUp";
import { Manifesto } from "@/features/about/Manifesto";
import { StackCards } from "@/features/about/StackCards";
import { TeamRows } from "@/features/about/TeamRows";
import { PEOPLE } from "@/features/content/config";
import { useLocaleStore } from "@/store/locale";

beforeEach(() => act(() => useLocaleStore.getState().setLocale("en")));

describe("about sections (redesign milestone 8)", () => {
  it("count-up shows the final number in the page (no JS animation needed to read it)", () => {
    render(<CountUp end={7} />);
    expect(screen.getByText("7")).toBeInTheDocument();
  });

  it("manifesto keeps the whole statement for readers and splits it into words", () => {
    const { container } = render(<Manifesto id="why" title="Why" text="one two three" />);
    expect(screen.getByRole("region", { name: "Why" })).toBeInTheDocument();
    expect(container.querySelector(".sr-only")).toHaveTextContent("one two three");
    expect(container.querySelectorAll("[aria-hidden] > span")).toHaveLength(3);
  });

  it("stack cards are an ordered list of three steps", () => {
    render(<StackCards />);
    const list = screen.getByRole("list");
    expect(list.tagName).toBe("OL");
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
  });

  it("team rows show both people with their photo, role, bio and links", () => {
    const { container } = render(<TeamRows people={PEOPLE} />);
    const team = screen.getByRole("list", { name: "The team" });
    expect(within(team).getAllByRole("listitem")).toHaveLength(2);
    expect(container).toHaveTextContent("Product, design direction and testing");
    expect(container).toHaveTextContent("Co-developer, machine learning");
    expect(container).not.toHaveTextContent("⟦");
    for (const name of ["Fabian Haxhiaj", "Erdiona Tola"]) {
      expect(within(team).getByRole("img", { name })).toBeInTheDocument();
    }
    expect(
      within(team)
        .getAllByRole("link")
        .map((a) => a.getAttribute("href")),
    ).toEqual([
      "https://github.com/FabianHaxhiaj22",
      "https://github.com/tolaerdiona-commits",
      "https://huggingface.co/erdionatola",
      "https://www.kaggle.com/erdiona",
    ]);
    fireEvent.pointerMove(within(team).getAllByRole("listitem")[0]!, {
      clientX: 10,
      clientY: 10,
      pointerType: "mouse",
    });
  });
});
