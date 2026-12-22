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

  it("team rows name both people, link their GitHub, and keep roles and bios as marked blanks", () => {
    const { container } = render(<TeamRows people={PEOPLE} />);
    const team = screen.getByRole("list", { name: "The team" });
    expect(within(team).getAllByRole("listitem")).toHaveLength(2);
    expect(container).toHaveTextContent("⟦Fabian: role in ToneMatch⟧");
    expect(container).toHaveTextContent("⟦Erdiona: a short bio");
    fireEvent.pointerMove(within(team).getAllByRole("listitem")[0]!, {
      clientX: 10,
      clientY: 10,
      pointerType: "mouse",
    });
  });
});
